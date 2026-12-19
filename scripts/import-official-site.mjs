import { createHash, randomUUID } from 'node:crypto'
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import * as turf from '@turf/turf'

export const DEFAULT_BOUNDS = [100.625, 13.738, 100.645, 13.758]
const BASE = 'https://cpudgiapp.bangkok.go.th/arcgis/rest/services'
export const LAYERS = [
  { id: 'zones', group: 'zones', url: `${BASE}/GI_Platform/BMAGI_Planing/MapServer/1` },
  { id: 'buildings', group: 'buildings', url: `${BASE}/GI_Platform/BMAGI_Basemap/MapServer/3` },
  ...[0, 1, 2].map(id => ({ id: `roads-${id}`, group: 'roads', url: `${BASE}/ROAD/ROAD_BMA/FeatureServer/${id}` })),
]
const collection = features => ({ type: 'FeatureCollection', features })
const assert = (condition, message) => { if (!condition) throw new Error(message) }
const plainObject = value => value !== null && typeof value === 'object' && !Array.isArray(value)

export function validateBounds(bounds) {
  assert(Array.isArray(bounds) && bounds.length === 4 && bounds.every(Number.isFinite), 'Bounds must contain four finite numbers')
  const [west, south, east, north] = bounds
  assert(west >= -180 && east <= 180 && south >= -90 && north <= 90 && west < east && south < north, 'Invalid WGS84 bounds')
  return bounds
}

export function normalizeThaiDigits(value) {
  return String(value).replace(/[๐-๙]/g, digit => String(digit.charCodeAt(0) - 0x0e50))
}

const CATEGORY_FIELDS = ['LUP_ZONE', 'LUP_SUBZON']

export function isR5(properties, confirmedFields = CATEGORY_FIELDS) {
  const normalize = value => typeof value === 'string' ? normalizeThaiDigits(value).replace(/\s+/g, '').toUpperCase() : ''
  const category = confirmedFields.includes('LUP_ZONE') ? properties.LUP_ZONE : undefined
  if (category != null && !(typeof category === 'string' && !category.trim())) return /^(?:R\.?5|ย\.5)$/.test(normalize(category))
  return confirmedFields.includes('LUP_SUBZON') && /^(?:R\.?5|ย\.5)(?:-\d+)?$/.test(normalize(properties.LUP_SUBZON))
}

export function zoneFields(metadata) {
  const fields = metadata.fields.filter(field => field.type === 'esriFieldTypeString' && CATEGORY_FIELDS.includes(field.name)).map(field => field.name)
  assert(fields.length > 0, 'Zone metadata has neither LUP_ZONE nor LUP_SUBZON string category fields')
  return fields
}

export function zoneWhere(metadata) {
  return zoneFields(metadata).map(name => `(${name} LIKE 'ย.๕%' OR ${name} LIKE 'ย.5%')`).join(' OR ')
}

export function validateGeometry(geometry, allowedTypes) {
  assert(plainObject(geometry) && allowedTypes.includes(geometry.type), 'Unexpected or missing geometry type')
  const position = coordinate => {
    assert(Array.isArray(coordinate) && coordinate.length === 2 && coordinate.every(Number.isFinite), 'Geometry requires two finite coordinates')
    assert(Math.abs(coordinate[0]) <= 180 && Math.abs(coordinate[1]) <= 90, 'Geometry is not WGS84')
  }
  const line = (coordinates, minimum) => {
    assert(Array.isArray(coordinates) && coordinates.length >= minimum, 'Geometry has insufficient coordinates')
    coordinates.forEach(position)
    assert(coordinates.some(point => point[0] !== coordinates[0][0] || point[1] !== coordinates[0][1]), 'Geometry is degenerate')
  }
  const polygon = rings => {
    assert(Array.isArray(rings) && rings.length > 0, 'Polygon has no rings')
    rings.forEach(ring => {
      line(ring, 4)
      assert(ring[0].length === ring.at(-1).length && ring[0].every((value, index) => value === ring.at(-1)[index]), 'Polygon ring is not closed')
      assert(new Set(ring.slice(0, -1).map(point => point.join(','))).size >= 3, 'Polygon is degenerate')
    })
    const feature = turf.polygon(rings)
    assert(turf.booleanValid(feature) && turf.kinks(feature).features.length === 0 && turf.area(feature) > 0, 'Invalid polygon topology')
    const shell = turf.polygon([rings[0]])
    for (let index = 1; index < rings.length; index++) {
      const hole = turf.polygon([rings[index]])
      assert(!turf.difference(turf.featureCollection([hole, shell])), 'Polygon hole leaves shell')
      for (let previous = 1; previous < index; previous++) assert(!turf.intersect(turf.featureCollection([hole, turf.polygon([rings[previous]])])), 'Polygon holes overlap')
    }
  }
  const multi = (coordinates, validate) => {
    assert(Array.isArray(coordinates) && coordinates.length > 0, 'Geometry is empty')
    coordinates.forEach(validate)
  }
  if (geometry.type === 'Polygon') polygon(geometry.coordinates)
  else if (geometry.type === 'MultiPolygon') {
    multi(geometry.coordinates, polygon)
    assert(turf.booleanValid(turf.multiPolygon(geometry.coordinates)), 'Invalid MultiPolygon topology')
    for(let index=0;index<geometry.coordinates.length;index++)for(let previous=0;previous<index;previous++)
      assert(!turf.intersect(turf.featureCollection([turf.polygon(geometry.coordinates[index]),turf.polygon(geometry.coordinates[previous])])), 'MultiPolygon interiors overlap')
  }
  else if (geometry.type === 'LineString') line(geometry.coordinates, 2)
  else if (geometry.type === 'MultiLineString') multi(geometry.coordinates, coordinates => line(coordinates, 2))
  else throw new Error('Unsupported geometry type')
  return geometry
}

export async function requestJSON(url, params, fetchImpl = globalThis.fetch) {
  const request = new URL(url)
  Object.entries(params).forEach(([key, value]) => request.searchParams.set(key, String(value)))
  let response
  try {
    response = await fetchImpl(request, { signal: AbortSignal.timeout(60_000), headers: { Accept: 'application/json' } })
  } catch (error) {
    throw new Error(`Official request failed: ${url}: ${error.message}`, { cause: error })
  }
  assert(response.ok, `Official request failed: HTTP ${response.status} at ${url}`)
  let body
  try { body = await response.json() } catch { throw new Error(`Official response is not JSON: ${url}`) }
  assert(plainObject(body), `Invalid official response: ${url}`)
  assert(!body.error, `ArcGIS error at ${url}: ${JSON.stringify(body.error)}`)
  assert(!body.exceededTransferLimit && !body.properties?.exceededTransferLimit, `ArcGIS transfer limit exceeded: ${url}`)
  return body
}

// Replays only explicitly captured public response bodies. There is no network
// fallback and no cookie, token, header, or browser-session import.
export function createReplayFetch(responses) {
  assert(plainObject(responses), 'Replay responses must be a URL-to-response object')
  return async input => {
    const url = String(input)
    assert(Object.hasOwn(responses, url), `Missing captured response for exact URL: ${url}`)
    const body = responses[url]
    return { ok: true, status: 200, json: async () => typeof body === 'string' ? JSON.parse(body) : structuredClone(body) }
  }
}

export function validateBatch(body, expectedIds, oidField, layer) {
  assert(body.type === 'FeatureCollection' && Array.isArray(body.features), `Missing FeatureCollection: ${layer.id}`)
  assert(!body.crs || body.crs.properties?.name === 'urn:ogc:def:crs:OGC:1.3:CRS84' || body.crs.properties?.name === 'EPSG:4326', 'Unexpected GeoJSON CRS')
  const expected = new Set(expectedIds.map(String))
  const seen = new Set()
  const allowed = layer.group === 'roads' ? ['LineString', 'MultiLineString'] : ['Polygon', 'MultiPolygon']
  for (const feature of body.features) {
    assert(feature.type === 'Feature' && plainObject(feature.properties), 'Invalid feature or properties')
    const id = feature.properties[oidField]
    assert(Number.isSafeInteger(id) && expected.has(String(id)) && !seen.has(String(id)), `Unexpected, missing, or duplicate object ID: ${id}`)
    seen.add(String(id))
    validateGeometry(feature.geometry, allowed)
    assert(feature.properties.sourceLayer === undefined || feature.properties.sourceLayer === layer.url, 'Official sourceLayer property conflicts with provenance')
  }
  assert(seen.size === expected.size, `Incomplete batch: expected ${expected.size}, received ${seen.size}`)
  return body.features.map(feature => ({ ...feature, properties: { ...feature.properties, sourceLayer: layer.url } }))
}

export async function importLayer(layer, bounds, fetchImpl) {
  const metadata = await requestJSON(layer.url, { f: 'json' }, fetchImpl)
  assert(Array.isArray(metadata.fields), `Missing field metadata: ${layer.id}`)
  const oidField = metadata.objectIdField || metadata.objectIdFieldName || metadata.fields.find(field => field.type === 'esriFieldTypeOID')?.name
  assert(typeof oidField === 'string' && metadata.fields.some(field => field.name === oidField && field.type === 'esriFieldTypeOID'), `Missing object ID metadata: ${layer.id}`)
  assert(Number.isSafeInteger(metadata.maxRecordCount) && metadata.maxRecordCount > 0, `Missing record limit: ${layer.id}`)
  const confirmedZoneFields = layer.group === 'zones' ? zoneFields(metadata) : []
  const query = `${layer.url}/query`
  const spatial = {
    where: '1=1',
    geometry: bounds.join(','),
    geometryType: 'esriGeometryEnvelope', inSR: 4326, spatialRel: 'esriSpatialRelIntersects',
  }
  const countResult = await requestJSON(query, { ...spatial, returnCountOnly: true, f: 'json' }, fetchImpl)
  assert(Number.isSafeInteger(countResult.count) && countResult.count >= 0, `Invalid count: ${layer.id}`)
  const idsResult = await requestJSON(query, { ...spatial, returnIdsOnly: true, f: 'json' }, fetchImpl)
  const verifiedEmpty = idsResult.objectIds === null && countResult.count === 0
  assert(idsResult.objectIdFieldName === oidField && (Array.isArray(idsResult.objectIds) || verifiedEmpty), `Invalid ID response: ${layer.id}`)
  const ids = verifiedEmpty ? [] : idsResult.objectIds
  assert(ids.every(Number.isSafeInteger) && new Set(ids).size === ids.length, `Invalid or duplicate IDs: ${layer.id}`)
  assert(ids.length === countResult.count, `Incomplete ID list: ${layer.id}`)
  assert(ids.length <= 250_000, `Safety limit exceeded; narrow bounds: ${layer.id}`)
  ids.sort((a, b) => a - b)
  const size = Math.min(metadata.maxRecordCount, 200)
  const features = []
  for (let offset = 0; offset < ids.length; offset += size) {
    const batch = ids.slice(offset, offset + size)
    const body = await requestJSON(query, { objectIds: batch.join(','), outFields: '*', returnGeometry: true, outSR: 4326, f: 'geojson' }, fetchImpl)
    features.push(...validateBatch(body, batch, oidField, layer))
  }
  // Retrieve every intersecting zone before local category filtering, so the
  // spatial query remains simple and every upstream object ID is accounted for.
  return collection(layer.group === 'zones' ? features.filter(feature => isR5(feature.properties, confirmedZoneFields)) : features)
}

export async function buildBundle({ bounds = DEFAULT_BOUNDS, fetchImpl = globalThis.fetch, now = () => new Date() } = {}) {
  validateBounds(bounds)
  const bundle = { schemaVersion: 1, status: 'ready', retrievedAt: null, bounds: [...bounds], sources: [], zones: collection([]), roads: collection([]), buildings: collection([]) }
  for (const layer of LAYERS) {
    const data = await importLayer(layer, bounds, fetchImpl)
    bundle[layer.group].features.push(...data.features)
    bundle.sources.push({ id: layer.id, url: layer.url, sha256: createHash('sha256').update(JSON.stringify(data)).digest('hex'), featureCount: data.features.length })
  }
  for (const group of ['zones', 'roads', 'buildings']) assert(bundle[group].features.length > 0, `Required ${group} collection is empty; refusing ready bundle`)
  bundle.retrievedAt = now().toISOString()
  return bundle
}

export async function importOfficialSite({ output = 'public/data/official-site.json', responses, ...options } = {}) {
  if (responses !== undefined) {
    assert(options.fetchImpl === undefined, 'Choose captured responses or fetchImpl, not both')
    options.fetchImpl = createReplayFetch(JSON.parse(await readFile(responses, 'utf8')))
  }
  // All fetches and validation precede any write, including directory creation.
  const bundle = await buildBundle(options)
  const target = resolve(output)
  const temporary = `${target}.${randomUUID()}.tmp`
  await mkdir(dirname(target), { recursive: true })
  try {
    await writeFile(temporary, `${JSON.stringify(bundle)}\n`, { flag: 'wx' })
    await rename(temporary, target)
  } finally { await rm(temporary, { force: true }) }
  return bundle
}

export function parseArgs(args) {
  const options = {}
  for (let index = 0; index < args.length; index += 2) {
    const flag = args[index]
    const value = args[index + 1]
    assert(value !== undefined && !value.startsWith('--'), `Missing value for ${flag}`)
    if (flag === '--output') options.output = value
    else if (flag === '--responses') options.responses = value
    else if (flag === '--bounds') options.bounds = validateBounds(value.split(',').map(part => part.trim() === '' ? NaN : Number(part)))
    else throw new Error(`Unknown option: ${flag}`)
  }
  return options
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const options = parseArgs(process.argv.slice(2))
    const bundle = await importOfficialSite(options)
    console.log(`Saved official bundle: ${options.output ?? 'public/data/official-site.json'} (${bundle.sources.map(source => `${source.id}: ${source.featureCount}`).join(', ')})`)
  } catch (error) {
    console.error(`Import failed; prior bundle preserved. ${error.message}`)
    process.exitCode = 1
  }
}
