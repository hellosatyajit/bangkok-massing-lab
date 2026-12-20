import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { buildBundle, createReplayFetch, DEFAULT_BOUNDS, importOfficialSite, isR5, LAYERS, parseArgs, validateGeometry, zoneWhere } from './import-official-site.mjs'

// Deliberately synthetic transport/geometry fixtures. These are never written to
// public data, presented as BMA records, or used as a network fallback.
const syntheticPolygon = { type: 'Polygon', coordinates: [[[100.63, 13.74], [100.64, 13.74], [100.64, 13.75], [100.63, 13.74]]] }
const syntheticLine = { type: 'LineString', coordinates: [[100.63, 13.74], [100.64, 13.75]] }
const response = body => ({ ok: true, status: 200, json: async () => structuredClone(body) })
function mockOfficial({ transform = (_, body) => body } = {}) {
  const calls = []
  const fetchImpl = async input => {
    const url = new URL(input)
    calls.push(url)
    const layer = LAYERS.find(candidate => url.href.startsWith(candidate.url))
    assert.ok(layer, 'only configured official hosts/layers are requested')
    let body
    if (!url.pathname.endsWith('/query')) body = { maxRecordCount: 1, objectIdField: 'OBJECTID', fields: [{ name: 'OBJECTID', type: 'esriFieldTypeOID' }, { name: 'LUP_ZONE', type: 'esriFieldTypeString' }] }
    else if (url.searchParams.has('returnCountOnly')) body = { count: 2 }
    else if (url.searchParams.has('returnIdsOnly')) body = { objectIdFieldName: 'OBJECTID', objectIds: [12, 11] }
    else {
      assert.equal(url.searchParams.get('outSR'), '4326')
      assert.equal(url.searchParams.get('outFields'), '*')
      assert.equal(url.searchParams.get('f'), 'geojson')
      body = { type: 'FeatureCollection', features: url.searchParams.get('objectIds').split(',').map(id => ({ type: 'Feature', geometry: structuredClone(layer.group === 'roads' ? syntheticLine : syntheticPolygon), properties: { OBJECTID: Number(id), LUP_ZONE: Number(id) === 11 ? 'ย.๕' : 'ย.5', UPDATE_YEAR: '2566', WIDTH: 12.5, ORIGINAL_NULL: null } })) }
    }
    return response(transform(url, body))
  }
  return { fetchImpl, calls }
}

test('complete ID batches preserve original attributes and official per-layer provenance', async () => {
  const { fetchImpl, calls } = mockOfficial()
  const bundle = await buildBundle({ fetchImpl, now: () => new Date('2026-01-01T00:00:00Z') })
  assert.equal(bundle.status, 'ready')
  assert.equal(bundle.retrievedAt, '2026-01-01T00:00:00.000Z')
  assert.deepEqual(bundle.bounds, DEFAULT_BOUNDS)
  assert.deepEqual([bundle.zones.features.length, bundle.buildings.features.length, bundle.roads.features.length], [2, 2, 6])
  assert.equal(calls.filter(url => url.searchParams.has('objectIds')).length, 10)
  assert.deepEqual(bundle.roads.features[0].properties, { OBJECTID: 11, LUP_ZONE: 'ย.๕', UPDATE_YEAR: '2566', WIDTH: 12.5, ORIGINAL_NULL: null, sourceLayer: LAYERS[2].url })
  assert.ok(bundle.sources.every(source => source.featureCount === 2 && /^[a-f0-9]{64}$/.test(source.sha256)))
  const spatialRequests = calls.filter(url => url.searchParams.has('returnIdsOnly') || url.searchParams.has('returnCountOnly'))
  assert.ok(spatialRequests.every(url => url.searchParams.get('where') === '1=1' && url.searchParams.get('geometry') === DEFAULT_BOUNDS.join(',')))
})

test('normalizes Thai digits without accepting a different category', () => {
  for (const category of ['ย.๕', 'ย.5', 'R5']) assert.equal(isR5({ LUP_ZONE: category }), true)
  for (const category of ['ย.๕๐', 'ย.50', 'ย.๔', 'ย.๕-๒๐', 'synthetic ย.5']) assert.equal(isR5({ LUP_ZONE: category }), false)
})

test('only metadata-confirmed category fields determine R5; unrelated notes never reclassify a zone', async () => {
  assert.equal(isR5({ LUP_ZONE: 'ย.๔', NOTE: 'ย.5' }), false)
  assert.equal(isR5({ NOTE: 'ย.๕' }), false)
  assert.equal(isR5({ LUP_SUBZON: 'ย.๕-๒' }), true)
  assert.equal(isR5({ LUP_ZONE: 'ย.๔', LUP_SUBZON: 'ย.๕-๒' }, ['LUP_ZONE']), false)
  assert.equal(isR5({ LUP_ZONE: 'ย.๔', LUP_SUBZON: 'ย.๕-๒' }), false)
  const metadata = { fields: [{ name: 'NOTE', type: 'esriFieldTypeString' }, { name: 'LUP_ZONE', type: 'esriFieldTypeString' }] }
  assert.equal(zoneWhere(metadata), "(LUP_ZONE LIKE 'ย.๕%' OR LUP_ZONE LIKE 'ย.5%')")
  assert.throws(() => zoneWhere({ fields: metadata.fields.slice(0, 1) }), /neither LUP_ZONE nor LUP_SUBZON/)
  const { fetchImpl } = mockOfficial({ transform: (url, body) => url.href.startsWith(LAYERS[0].url) && body.features ? { ...body, features: body.features.map(feature => ({ ...feature, properties: { ...feature.properties, LUP_ZONE: 'ย.๔', NOTE: 'ย.5' } })) } : body })
  await assert.rejects(buildBundle({ fetchImpl }), /Required zones collection is empty/)
})

test('accepts null IDs only for an independently verified empty layer, with matching object-ID metadata', async () => {
  const emptyRoadLayer = LAYERS.at(-1).url
  const transformEmpty = (url, body) => {
    if (!url.href.startsWith(emptyRoadLayer)) return body
    if (url.searchParams.has('returnCountOnly')) return { count: 0 }
    if (url.searchParams.has('returnIdsOnly')) return { objectIdFieldName: 'OBJECTID', objectIds: null }
    return body
  }
  const empty = mockOfficial({ transform: transformEmpty })
  const bundle = await buildBundle(empty)
  assert.equal(bundle.sources.at(-1).featureCount, 0)
  assert.equal(bundle.roads.features.length, 4)
  assert.equal(empty.calls.filter(url => url.href.startsWith(emptyRoadLayer) && url.searchParams.has('objectIds')).length, 0)
  const missing = mockOfficial({ transform: (url, body) => url.searchParams.has('returnIdsOnly') ? { ...body, objectIds: null } : body })
  await assert.rejects(buildBundle(missing), /Invalid ID response/)
  const wrongField = mockOfficial({ transform: (url, body) => {
    const result = transformEmpty(url, body)
    return url.href.startsWith(emptyRoadLayer) && url.searchParams.has('returnIdsOnly') ? { ...result, objectIdFieldName: 'WRONG_ID' } : result
  } })
  await assert.rejects(buildBundle(wrongField), /Invalid ID response/)
})

test('roads require line geometry accepted by the road resolver', async () => {
  const { fetchImpl } = mockOfficial({ transform: (url, body) => url.href.startsWith(LAYERS[2].url) && body.features ? { ...body, features: body.features.map(feature => ({ ...feature, geometry: syntheticPolygon })) } : body })
  await assert.rejects(buildBundle({ fetchImpl }), /Unexpected or missing geometry type/)
})

test('network errors, HTTP blocks, non-JSON responses and ArcGIS errors reject the import', async () => {
  await assert.rejects(buildBundle({ fetchImpl: async () => { throw new Error('synthetic network failure') } }), /Official request failed.*synthetic network failure/)
  await assert.rejects(buildBundle({ fetchImpl: async () => ({ ok: false, status: 403 }) }), /HTTP 403/)
  await assert.rejects(buildBundle({ fetchImpl: async () => ({ ok: true, json: async () => { throw new Error('HTML') } }) }), /not JSON/)
  const { fetchImpl } = mockOfficial({ transform: (url, body) => url.searchParams.has('objectIds') ? { error: { code: 400, message: 'synthetic ArcGIS failure' } } : body })
  await assert.rejects(buildBundle({ fetchImpl }), /ArcGIS error.*synthetic ArcGIS failure/)
})

test('rejects truncated ID lists, missing/duplicate/wrong batch IDs and transfer limits', async () => {
  const transformations = [
    (url, body) => url.searchParams.has('returnIdsOnly') ? { ...body, objectIds: [11] } : body,
    (url, body) => url.searchParams.has('returnIdsOnly') ? { ...body, objectIds: [11, 11] } : body,
    (url, body) => url.searchParams.has('objectIds') ? { ...body, features: [] } : body,
    (url, body) => url.searchParams.has('objectIds') ? { ...body, features: [...body.features, ...body.features] } : body,
    (url, body) => url.searchParams.has('objectIds') ? { ...body, features: body.features.map(feature => ({ ...feature, properties: { ...feature.properties, OBJECTID: 999 } })) } : body,
    (url, body) => url.searchParams.has('objectIds') ? { ...body, exceededTransferLimit: true } : body,
  ]
  for (const transform of transformations) await assert.rejects(buildBundle(mockOfficial({ transform })), /Incomplete|duplicate|transfer limit/)
})

test('requires R5 zones and nonempty mandatory aggregate collections', async () => {
  const { fetchImpl } = mockOfficial({ transform: (url, body) => url.href.startsWith(LAYERS[0].url) && body.features ? { ...body, features: body.features.map(feature => ({ ...feature, properties: { ...feature.properties, LUP_ZONE: 'ย.๕๐' } })) } : body })
  await assert.rejects(buildBundle({ fetchImpl }), /Required zones collection is empty/)
})

test('rejects nonfinite/projected coordinates, invalid rings, and missing FeatureCollections', async () => {
  for (const invalid of [
    null,
    { type: 'Polygon', coordinates: [] },
    { type: 'Polygon', coordinates: [[[100, 13], [101, 13], [101, 14], [102, 15]]] },
    { type: 'LineString', coordinates: [[NaN, 13], [100, 14]] },
    { type: 'LineString', coordinates: [[670000, 1500000], [670010, 1500010]] },
  ]) assert.throws(() => validateGeometry(invalid, ['Polygon', 'LineString']))
  const badShape = mockOfficial({ transform: (url, body) => url.searchParams.has('objectIds') ? { features: body.features } : body })
  await assert.rejects(buildBundle(badShape), /Missing FeatureCollection/)
})

test('a late mandatory-layer failure preserves prior good file byte for byte with no partial artifacts', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'synthetic-official-import-'))
  const output = join(directory, 'bundle.json')
  const goodFile = '{"syntheticPriorGoodBundle":true}\n'
  try {
    await writeFile(output, goodFile)
    const { fetchImpl } = mockOfficial({ transform: (url, body) => url.href.startsWith(LAYERS.at(-1).url) ? { error: { code: 503, message: 'synthetic final layer failure' } } : body })
    await assert.rejects(importOfficialSite({ output, fetchImpl }), /ArcGIS error/)
    assert.equal(await readFile(output, 'utf8'), goodFile)
    assert.deepEqual(await readdir(directory), ['bundle.json'])
  } finally { await rm(directory, { recursive: true, force: true }) }
})

test('overlapping MultiPolygon components cannot replace a prior good bundle', async () => {
  const directory=await mkdtemp(join(tmpdir(),'synthetic-multipolygon-import-'))
  const output=join(directory,'bundle.json'),previous='prior good bundle'
  try {
    await writeFile(output,previous)
    const coordinates=[[[[100,13],[101,13],[101,14],[100,14],[100,13]]],[[[100.5,13.5],[101.5,13.5],[101.5,14.5],[100.5,14.5],[100.5,13.5]]]]
    const mock=mockOfficial({transform:(url,body)=>url.href.startsWith(LAYERS[1].url)&&body.features?{...body,features:body.features.map(feature=>({...feature,geometry:{type:'MultiPolygon',coordinates}}))}:body})
    await assert.rejects(importOfficialSite({output,...mock}),/MultiPolygon/)
    assert.equal(await readFile(output,'utf8'),previous)
  } finally {await rm(directory,{recursive:true,force:true})}
})

test('invalid polygon topology cannot replace a prior good bundle', async () => {
  const directory=await mkdtemp(join(tmpdir(),'synthetic-topology-import-'))
  const output=join(directory,'bundle.json'), previous='previous good bundle'
  try {
    await writeFile(output,previous)
    for(const coordinates of [
      [[[100,13],[100,13],[100,13],[100,13]]],
      [[[100,13],[101,14],[100,14],[101,13],[100,13]]],
      [[[100,13],[101,13],[101,14],[100,13]],[[102,15],[103,15],[103,16],[102,15]]],
    ]) {
      const mock=mockOfficial({transform:(url,body)=>url.href.startsWith(LAYERS[1].url)&&body.features?{...body,features:body.features.map(feature=>({...feature,geometry:{type:'Polygon',coordinates}}))}:body})
      await assert.rejects(importOfficialSite({output,...mock}),/degenerate|topology|hole/)
      assert.equal(await readFile(output,'utf8'),previous)
    }
  } finally {await rm(directory,{recursive:true,force:true})}
})

test('successful validated bundle replaces output atomically', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'synthetic-official-import-'))
  try {
    const output = join(directory, 'bundle.json')
    await importOfficialSite({ output, ...mockOfficial() })
    assert.equal(JSON.parse(await readFile(output, 'utf8')).status, 'ready')
    assert.deepEqual(await readdir(directory), ['bundle.json'])
  } finally { await rm(directory, { recursive: true, force: true }) }
})

test('captured public response replay uses exact URLs, retains validation, and fails closed without a matching capture', async () => {
  const captured = {}
  const mock = mockOfficial()
  const now = () => new Date('2026-01-01T00:00:00Z')
  const original = await buildBundle({ now, fetchImpl: async input => {
    const result = await mock.fetchImpl(input)
    captured[String(input)] = await result.json()
    return response(captured[String(input)])
  } })
  const replayed = await buildBundle({ now, fetchImpl: createReplayFetch(captured) })
  assert.deepEqual(replayed, original)
  const missing = { ...captured }
  delete missing[Object.keys(missing)[0]]
  await assert.rejects(buildBundle({ fetchImpl: createReplayFetch(missing) }), /Missing captured response for exact URL/)
  const corrupt = structuredClone(captured)
  const batchUrl = Object.keys(corrupt).find(url => new URL(url).searchParams.has('objectIds'))
  corrupt[batchUrl].features = []
  await assert.rejects(buildBundle({ fetchImpl: createReplayFetch(corrupt) }), /Incomplete batch/)
  const directory = await mkdtemp(join(tmpdir(), 'synthetic-official-replay-'))
  try {
    const capturesFile = join(directory, 'responses.json')
    const output = join(directory, 'bundle.json')
    await writeFile(capturesFile, JSON.stringify(captured))
    await importOfficialSite({ output, responses: capturesFile, now })
    assert.deepEqual(JSON.parse(await readFile(output, 'utf8')), original)
    await writeFile(capturesFile, JSON.stringify(missing))
    await assert.rejects(importOfficialSite({ output, responses: capturesFile }), /Missing captured response/)
    assert.deepEqual(JSON.parse(await readFile(output, 'utf8')), original)
  } finally { await rm(directory, { recursive: true, force: true }) }
})

test('validates CLI bounds and output arguments', () => {
  assert.deepEqual(parseArgs(['--output', 'elsewhere.json', '--bounds', DEFAULT_BOUNDS.join(',')]), { output: 'elsewhere.json', bounds: DEFAULT_BOUNDS })
  assert.deepEqual(parseArgs(['--responses', 'capture.json']), { responses: 'capture.json' })
  for (const args of [['--bounds', '100,,101,14'], ['--bounds', '101,14,100,13'], ['--output'], ['--wrong', 'x']]) assert.throws(() => parseArgs(args))
})
