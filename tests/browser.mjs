import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { createServer } from 'vite';

let server;
let browser;

try {
  server = await createServer({ server: { host: '127.0.0.1' } });
  await server.listen();
  const address = server.httpServer.address();
  assert(address && typeof address !== 'string');

  browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  await page.route('https://tiles.openfreemap.org/styles/liberty*', route =>
    route.fulfill({
      contentType: 'application/json',
      body: JSON.stringify({ version: 8, sources: {}, layers: [] }),
    }),
  );
  await page.goto(`http://127.0.0.1:${address.port}/`);
  const instrumentMap = () => page.evaluate(async () => {
    const entry = await (await fetch('/src/main.ts')).text();
    const moduleUrl = entry.match(/from "([^\"]*maplibre-gl[^\"]*)"/)?.[1];
    if (!moduleUrl) throw new Error('MapLibre module URL was not found');
    const maplibre = await import(moduleUrl);
    const source = (maplibre.default ?? maplibre).GeoJSONSource;
    const setData = source.prototype.setData;
    window.envelopeCoordinates = [];
    source.prototype.setData = function (data) {
      if (this.id === 'envelope') {
        window.studyMap = this.map;
        window.envelopeCoordinates.push(data.features.map(feature => feature.geometry.coordinates));
      }
      return setData.call(this, data);
    };
  });
  await instrumentMap();
  await page.getByRole('button', { name: 'Draw plot' }).click();

  const map = page.locator('#map');
  const box = await map.boundingBox();
  assert(box, 'Map should be visible');
  for (const [x, y] of [[0.3, 0.25], [0.65, 0.25], [0.65, 0.65], [0.3, 0.65]]) {
    await page.mouse.click(box.x + box.width * x, box.y + box.height * y);
  }
  await page.getByRole('button', { name: 'Finish plot' }).click();
  // This suite exercises explicit scenario inputs; automatic resolution has its own suite.
  await page.locator('#frontage-mode').selectOption('manual');
  await page.locator('#road-width-mode').selectOption('manual');

  await page.waitForFunction(() =>
    document.querySelectorAll('#concepts .concept').length === 2 &&
    document.querySelectorAll('.footprint-vertex').length === 4,
  );
  assert.equal(await page.locator('#concepts .concept').count(), 2);
  assert.equal(await page.locator('.footprint-vertex').count(), 4);

  const savedState = () => page.evaluate(() => JSON.parse(localStorage.getItem('bangkok-massing-v1')));
  const setRoadWidth = width => page.locator('#road').evaluate((slider, value) => {
    slider.value = String(value);
    slider.dispatchEvent(new Event('input', { bubbles: true }));
  }, width);
  const check = name => page.locator('#checks .check').filter({ has: page.getByText(name, { exact: true }) });
  const openEditors = async () => {
    for (const selector of ['.controls-panel', '.results-panel', '.input-group', '#design-controls .program', '.inspector-disclosure', '#context-diagnostics']) {
      for (const disclosure of await page.locator(selector).all()) {
        if (!await disclosure.evaluate(element => element.open)) await disclosure.locator(':scope > summary').click();
      }
    }
  };
  await openEditors();
  const setProgram = async (field, value) => {
    await openEditors();
    const input = page.locator(`[data-program="${field}"]`);
    await input.fill(String(value));
    await input.dispatchEvent('change');
  };
  await page.waitForFunction(() => /local OSM \d+ buildings.*OpenFreeMap 0 buildings \/ 0 roads/.test(document.querySelector('#context-diagnostics')?.textContent));
  const contextCoverage = await page.locator('#context-diagnostics').innerText();
  assert.match(contextCoverage, /Local heights are estimates, not surveyed/);
  await page.evaluate(() => window.studyMap.fire('error', {
    error: new Error('Transient tile failure'), sourceId: 'openmaptiles', tile: { tileID: { key: 'tile-A' } },
  }));
  await page.locator('#context-status').getByText(/Map resources failed/).waitFor();
  assert.equal(await page.locator('#context-diagnostics').innerText(), contextCoverage,
    'A resource error must preserve observable partial coverage');
  await page.evaluate(() => window.studyMap.fire('sourcedata', {
    sourceId: 'openmaptiles', tile: { state: 'loaded', tileID: { key: 'tile-B' } },
  }));
  assert.match(await page.locator('#context-status').innerText(), /resources failed/,
    'An unrelated successful tile must not hide the unresolved failed tile');
  await page.evaluate(() => window.studyMap.fire('sourcedata', {
    sourceId: 'openmaptiles', tile: { state: 'loaded', tileID: { key: 'tile-A' } },
  }));
  assert.doesNotMatch(await page.locator('#context-status').innerText(), /resources failed|error \/ unavailable/,
    'A subsequent successful vector tile event must restore coverage reporting');
  await check('Scenario envelope').getByText('Scenario pass', { exact: true }).waitFor();
  await check('Legal site evidence').getByText('Unknown', { exact: true }).waitFor();
  await check('R5 open space').getByText('Unknown', { exact: true }).waitFor();

  await setRoadWidth(4);
  const initialEnvelope = await page.evaluate(() => window.envelopeCoordinates.at(-1));
  assert(initialEnvelope?.length, 'Envelope source should contain a polygon');
  await page.locator('#frontage').selectOption('1');
  const changedEnvelope = await page.evaluate(() => window.envelopeCoordinates.at(-1));
  assert.notDeepEqual(changedEnvelope, initialEnvelope, 'Frontage selection should change envelope source coordinates');

  await setProgram('osrOpenArea', 0);
  await check('R5 open space').getByText('Fail', { exact: true }).waitFor();
  await check('BMA ground open').getByText('Unknown', { exact: true }).waitFor();
  const osrValue = await check('R5 open space').locator('strong').innerText();
  await setProgram('bmaOpenArea', 1);
  await check('BMA ground open').getByText('Fail', { exact: true }).waitFor();
  assert.equal(await check('R5 open space').locator('strong').innerText(), osrValue,
    'Measured BMA area must not replace the independently measured OSR area');
  await setProgram('osrOpenArea', 1e12);
  await check('Ground area inputs').getByText('Fail', { exact: true }).waitFor();
  await check('R5 open space').getByText('Unknown', { exact: true }).waitFor();
  await check('BMA ground open').getByText('Fail', { exact: true }).waitFor();
  await setProgram('osrOpenArea', 0);
  await setProgram('bmaOpenArea', 1e12);
  await check('BMA ground open').getByText('Unknown', { exact: true }).waitFor();
  await check('R5 open space').getByText('Fail', { exact: true }).waitFor();
  await setProgram('bmaOpenArea', 1);

  await page.locator('#open-ground').check();
  await setProgram('osrOpenArea', '1e309');
  await check('Program inputs').getByText('Fail', { exact: true }).waitFor();
  await check('R5 open space').getByText('Unknown', { exact: true }).waitFor();
  assert.equal((await savedState()).options[0].program.osrOpenArea, 'invalid',
    'Browser badInput must remain distinct from intentionally blank input');
  await page.reload();
  await openEditors();
  await page.locator('[data-program="osrOpenArea"][aria-invalid="true"]').waitFor();
  await check('R5 open space').getByText('Unknown', { exact: true }).waitFor();
  await page.locator('[data-clear-program="osrOpenArea"]').click();
  assert.equal((await savedState()).options[0].program.osrOpenArea, null);
  await setProgram('osrOpenArea', -1);
  await check('Program inputs').getByText('Fail', { exact: true }).waitFor();
  await check('R5 open space').getByText('Unknown', { exact: true }).waitFor();
  await page.reload();
  await openEditors();
  assert.equal(await page.locator('[data-program="osrOpenArea"]').inputValue(), '-1',
    'Invalid negative measurements must survive reload instead of enabling residual fallback');
  await check('R5 open space').getByText('Unknown', { exact: true }).waitFor();
  await setProgram('osrOpenArea', 0);
  await setProgram('residentialUnits', 79.9);
  await setProgram('usableArea', 100);
  await check('Program inputs').getByText('Fail', { exact: true }).waitFor();
  await check('Residential EIA trigger').getByText('Unknown', { exact: true }).waitFor();
  await page.reload();
  await openEditors();
  assert.equal(await page.locator('[data-program="residentialUnits"]').inputValue(), '79.9',
    'Fractional unit counts must remain invalid instead of rounding below a threshold');
  await check('Residential EIA trigger').getByText('Unknown', { exact: true }).waitFor();
  await setProgram('residentialUnits', '');
  await setProgram('usableArea', '');
  await page.locator('#open-ground').uncheck();

  const osrField = await page.locator('#evidence-field option').filter({ hasText: 'Measured qualifying OSR open area' }).getAttribute('value');
  assert(osrField, 'The evidence editor must expose the measured OSR input');
  await page.locator('#evidence-field').selectOption(osrField);
  await page.locator('#evidence-kind').selectOption('professional-survey-design');
  await page.locator('#evidence-save').click();
  await page.locator('#evidence-feedback').getByText(/Enter an issuer or author/).waitFor();
  assert.equal((await savedState()).evidence[osrField], undefined,
    'Incomplete source metadata must not be saved');
  const sourceMetadata = {
    issuer: 'Browser regression surveyor', reference: 'PLAN-42', date: '2026-01-15',
    url: 'https://example.com/survey/42', notes: 'Measured qualifying ground area from plan.',
  };
  for (const [field, value] of Object.entries(sourceMetadata)) {
    await page.locator(`#evidence-${field}`).fill(value);
  }
  await page.locator('#evidence-save').click();
  await page.locator('#evidence-status[data-state="source-recorded"]').waitFor();
  const sourceRecord = (await savedState()).evidence[osrField];
  for (const [field, value] of Object.entries(sourceMetadata)) assert.equal(sourceRecord[field], value);
  assert(sourceRecord.binding, 'The source record must bind to the current input');
  await page.reload();
  await openEditors();
  await page.locator('#evidence-field').selectOption(osrField);
  await page.locator('#evidence-status[data-state="source-recorded"]').waitFor();
  for (const [field, value] of Object.entries(sourceMetadata)) {
    assert.equal(await page.locator(`#evidence-${field}`).inputValue(), value,
      `${field} metadata must survive a reload`);
  }
  await setProgram('osrOpenArea', 1);
  await page.locator('#evidence-status[data-state="stale"]').waitFor();
  assert.deepEqual((await savedState()).evidence[osrField], sourceRecord,
    'Changing a bound input must preserve the original record as stale');

  await page.locator('#evidence-field').selectOption('site:roadWidth');
  await page.locator('#evidence-kind').selectOption('user-assumed');
  await page.locator('#evidence-save').click();
  await page.locator('#evidence-status[data-state="assumed"]').waitFor();
  for (const name of ['Legal site evidence', 'Roadside setbacks and height',
    'Openings and boundary clearances', 'Fire and building access']) {
    await check(name).getByText('Unknown', { exact: true }).waitFor();
  }
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export study', exact: true }).click();
  const download = await downloadPromise;
  assert.match(download.suggestedFilename(), /^bangkok-massing-study-.*\.json$/);
  const stream = await download.createReadStream();
  assert(stream, 'Study export must create a readable JSON download');
  const chunks = [];
  for await (const chunk of stream) chunks.push(chunk);
  const report = JSON.parse(Buffer.concat(chunks).toString('utf8'));
  assert.equal(report.concepts.length, 2, 'The export must contain both concepts');
  assert.equal(report.studyMethod.document, 'research/pass-fail-evidence-spec.md');
  assert.match(report.studyMethod.text, /What a result means/,
    'The exported methodology must remain readable without resolving deployed asset URLs');
  assert.deepEqual(report.evidence[osrField], sourceRecord);
  assert.equal(report.evidence['site:roadWidth'].kind, 'user-assumed');
  assert(report.sources.length > 0 && report.sources.every(source => source.label && source.url) &&
    report.sources.every(source => /^https?:\/\//.test(source.url)),
    'Exported studies must include absolute legal and study-method source references');
  for (const concept of report.concepts) {
    assert(concept.checks.length > 0 && concept.checks.every(check => check.source?.url));
    assert.equal(concept.checks.find(check => check.name === 'Legal site evidence').state, 'conditional');
  }
  assert(report.limits.some(limit => /no legal approval/i.test(limit)));
  assert(report.limits.some(limit => /tile heights.*unverified/i.test(limit)));
  await page.locator('#evidence-remove').click();
  await page.locator('#evidence-status[data-state="missing"]').waitFor();
  assert.equal((await savedState()).evidence['site:roadWidth'], undefined);
  await setProgram('osrOpenArea', '');
  await setProgram('bmaOpenArea', '');

  await page.locator('#open-ground').check();
  await check('R5 open space').locator('.dot.pass, .dot.fail').waitFor();
  await page.locator('[data-program="plantingArea"]').fill('0');
  await page.locator('[data-program="plantingArea"]').dispatchEvent('change');
  await check('R5 planting').getByText('Fail', { exact: true }).waitFor();

  const original = await savedState();
  await setRoadWidth(12);
  const afterRoadChange = await savedState();
  assert.notDeepEqual(afterRoadChange.options[0].footprint, original.options[0].footprint,
    'Road width should refresh an untouched concept footprint');

  await page.locator('#floors').fill('4.5');
  await page.locator('#floors').dispatchEvent('change');
  assert.equal((await savedState()).options[0].floors, 5, 'Floor count must be a whole number');
  await page.locator('#floors').fill('20');
  await page.locator('#floors').dispatchEvent('change');
  const scope = page.locator('#checks .check').filter({ hasText: 'Supported gross area' });
  await scope.locator('.dot.scope').waitFor();
  assert.equal(await scope.count(), 1);

  const edited = await savedState();
  await setRoadWidth(3);
  const afterSecondRoadChange = await savedState();
  assert.equal(afterSecondRoadChange.options[0].floors, 20);
  assert.deepEqual(afterSecondRoadChange.options[0].footprint, edited.options[0].footprint,
    'Road width should preserve the edited concept');
  assert.notDeepEqual(afterSecondRoadChange.options[1].footprint, edited.options[1].footprint,
    'Road width should refresh the other concept');

  await page.locator('#context-diagnostics > summary').click();
  const corner = await page.locator('.vertex:not(.footprint-vertex)').first().boundingBox();
  assert(corner, 'Plot corner should be visible');
  const startX = corner.x + corner.width / 2;
  const startY = corner.y + corner.height / 2;
  await page.mouse.move(startX, startY);
  await page.mouse.down();
  await page.mouse.move(startX + 30, startY + 20, { steps: 8 });
  await page.waitForFunction(({ plot, footprint }) => {
    const current = JSON.parse(localStorage.getItem('bangkok-massing-v1'));
    return JSON.stringify(current.plot) !== JSON.stringify(plot) &&
      JSON.stringify(current.options[1].footprint) !== JSON.stringify(footprint);
  }, { plot: afterSecondRoadChange.plot, footprint: afterSecondRoadChange.options[1].footprint });
  await page.mouse.up();

  const invalid = await savedState();
  invalid.plot[1] = invalid.plot[0];
  await page.evaluate(state => localStorage.setItem('bangkok-massing-v1', JSON.stringify(state)), invalid);
  await page.reload();
  await openEditors();
  await page.locator('#banner').getByText('Plot edges have zero length. Move or remove a corner.').waitFor();

  const single = { ...original, options: [original.options[0]], edited: {} };
  await page.evaluate(state => localStorage.setItem('bangkok-massing-v1', JSON.stringify(state)), single);
  await page.reload();
  await openEditors();
  await page.getByRole('heading', { name: 'One concept' }).waitFor();
  await page.locator('[data-program="residentialUnits"]').fill('24');
  await page.locator('[data-program="residentialUnits"]').dispatchEvent('change');
  await page.getByRole('button', { name: 'Finish plot' }).click();
  assert.equal(await page.locator('[data-program="residentialUnits"]').inputValue(), '24',
    'Finishing an already completed plot must keep program inputs');
  await page.locator('#use').selectOption('office');
  await check('Office use eligibility').waitFor();
  await page.locator('[data-program="officeOperatingArea"]').fill('400');
  await page.locator('[data-program="officeOperatingArea"]').dispatchEvent('change');
  await page.locator('#use').selectOption('residential');
  assert.equal(await page.locator('[data-program="residentialUnits"]').inputValue(), '24',
    'Residential program should survive a use switch');
  await page.locator('#use').selectOption('office');
  assert.equal(await page.locator('[data-program="officeOperatingArea"]').inputValue(), '400',
    'Office program should survive a use switch');
  await page.getByRole('button', { name: 'Regenerate' }).click();
  await openEditors();
  assert.equal(await page.locator('[data-program="officeOperatingArea"]').inputValue(), '400',
    'Regenerating geometry should preserve entered program inputs');
  await page.locator('#office-all-floors').uncheck();
  await page.locator('#concepts .concept').nth(1).click();
  await check('Office use eligibility').getByText('Unknown', { exact: true }).waitFor();
  await check('Legal site evidence').getByText('Unknown', { exact: true }).waitFor();

  const tight = await page.evaluate(async state => {
    const { toMeters, toLngLat } = await import('/src/engine.ts');
    const [x, y] = toMeters([100.6374, 13.7453]);
    const plot = [[0, 0], [20, 0], [20, 20], [0, 20]].map(([dx, dy]) => toLngLat([x + dx, y + dy]));
    return { ...state, plot, options: [], selected: 0, edited: {}, use: 'residential',
      scenario: { ...state.scenario, frontageEdge: 0, roadWidth: 8, otherClearance: 1 },
      programsByUse: { residential: {}, office: {} } };
  }, original);
  await page.evaluate(state => localStorage.setItem('bangkok-massing-v1', JSON.stringify(state)), tight);
  await page.reload();
  await openEditors();
  await page.getByRole('button', { name: 'Regenerate' }).click();
  await openEditors();
  await page.locator('[data-program="residentialUnits"]').fill('24');
  await page.locator('[data-program="residentialUnits"]').dispatchEvent('change');
  await page.locator('#other-clearance').fill('10');
  await page.locator('#other-clearance').dispatchEvent('change');
  await page.getByText('No footprint fits the scenario envelope.').waitFor();
  await page.locator('#other-clearance').fill('1');
  await page.locator('#other-clearance').dispatchEvent('change');
  assert.equal(await page.locator('[data-program="residentialUnits"]').inputValue(), '24',
    'Program inputs should survive a temporary no-fit scenario');

  const invalidConcept = await savedState();
  const corners = invalidConcept.options[0].footprint;
  invalidConcept.options[0].footprint = [corners[0], corners[2], corners[1], corners[3]];
  await page.evaluate(state => localStorage.setItem('bangkok-massing-v1', JSON.stringify(state)), invalidConcept);
  await page.reload();
  await openEditors();
  await check('Footprint geometry').getByText('Fail', { exact: true }).waitFor();
  assert.equal(await page.locator('#concepts .concept').first().locator('.concept-metrics').getByText('Unknown', { exact: true }).count(), 3,
    'Invalid footprint must show unknown gross area, footprint area and FAR');
  assert.equal(await page.locator('#checks .floor-ledger').count(), 0,
    'Invalid footprint must not display a calculated floor ledger');

  const legacy = { ...original, roadWidth: 12 };
  delete legacy.scenario;
  await page.evaluate(state => localStorage.setItem('bangkok-massing-v1', JSON.stringify(state)), legacy);
  await page.reload();
  await openEditors();
  assert.equal(await page.locator('#road').inputValue(), '12', 'Legacy road width should migrate');
  // Primary fitting study loads with a safe replacement prompt.
  await instrumentMap();
  const beforeDemo = await savedState();
  page.once('dialog', dialog => dialog.dismiss());
  await page.locator('#demo').click();
  assert.deepEqual((await savedState()).plot, beforeDemo.plot);
  page.once('dialog', dialog => dialog.accept());
  await page.locator('#demo').click();
  await page.waitForFunction(() => document.querySelectorAll('.vertex:not(.footprint-vertex)').length === 7);
  const primary = await savedState();
  assert.equal(primary.plot.length, 7);
  assert.equal(primary.scenario.frontageEdge, 0);
  assert.equal(primary.scenario.roadWidth, 8);
  assert.equal(primary.use, 'residential');
  assert.equal(primary.options.length, 2);
  assert.deepEqual(primary.evidence, {}, 'Replacing the study must not reuse source records');
  await openEditors();
  await page.waitForFunction(() => !window.studyMap.isMoving());
  const camera = () => page.evaluate(() => ({ center: window.studyMap.getCenter().toArray(), zoom: window.studyMap.getZoom(), pitch: window.studyMap.getPitch(), bearing: window.studyMap.getBearing() }));
  const primaryCamera = await camera();
  for (const index of [1, 0]) {
    await page.locator('#concepts .concept').nth(index).click();
    assert.deepEqual(await camera(), primaryCamera, 'A/B selection must preserve the map camera');
    assert.equal(await page.locator('#checks .dot.fail').count(), 0, 'Primary concepts must have no known failures');
    const passCount = await page.locator('#checks .dot.pass').count();
    const unknownCount = await page.locator('#checks .dot.conditional').count();
    const scopeCount = await page.locator('#checks .dot.scope').count();
    assert.equal((await page.locator('#concepts .concept').nth(index).locator('.concept-counts').innerText()).replace(/\s+/g, ' '),
      `${passCount} pass · 0 fail ${unknownCount} unknown · ${scopeCount} outside scope`, 'Each concept card must match its own checklist counts');
    await check('Legal site evidence').getByText('Unknown', { exact: true }).waitFor();
    await check('Legal site evidence').locator('summary').click();
    await check('Legal site evidence').locator('.evidence-counts').waitFor();
    assert.equal(await page.locator('.floor-ledger tbody tr').count(), primary.options[index].floors);
    const values = await page.locator('.floor-ledger tbody td').allTextContents();
    const total = Number((await page.locator('.floor-ledger tfoot td').innerText()).replaceAll(',', ''));
    assert(Math.abs(values.reduce((sum, value) => sum + Number(value.replaceAll(',', '')), 0) - total) <= primary.options[index].floors * 0.01,
      'Floor ledger total must agree with the displayed repeated plates within rounding');
  }
  const bCounts = await page.locator('#concepts .concept').nth(1).locator('.concept-counts').innerText();
  await setProgram('plantingArea', 0);
  await check('R5 planting').getByText('Fail', { exact: true }).waitFor();
  assert.match(await page.locator('#concepts .concept').first().locator('.concept-counts').innerText(), /[1-9]\d* fail/);
  assert.equal(await page.locator('#concepts .concept').nth(1).locator('.concept-counts').innerText(), bCounts,
    'Editing A must not change the pass/fail counts of B');
  await setProgram('plantingArea', primary.options[0].program.plantingArea);
  await setProgram('residentialUnits', 7);
  await page.locator('#concepts .concept').nth(1).click();
  await openEditors();
  assert.equal(await page.locator('[data-program="residentialUnits"]').inputValue(), String(primary.options[1].program.residentialUnits), 'Concept B counts must remain independent of A');
  await page.locator('#concepts .concept').first().click();
  assert.equal(await page.locator('[data-program="residentialUnits"]').inputValue(), '7');
  const layers = await page.evaluate(async () => ({
    slices: await window.studyMap.getSource('envelope-slices').getData(),
    roads: await window.studyMap.getSource('road-guides').getData(),
    local: await window.studyMap.getSource('local-context').getData(),
  }));
  assert(layers.slices.features.length > 1, '3D envelope must contain stepped height slices');
  assert(layers.slices.features.every(feature => feature.properties.height > feature.properties.base && feature.properties.base >= 0 && feature.properties.height <= 22.9), 'Envelope slices must have positive height within the stated study cap');
  assert(layers.slices.features.some(feature => feature.properties.base === 0));
  assert.deepEqual(layers.roads.features.map(feature => feature.properties.kind).sort(), ['center', 'near', 'opposite']);
  assert.equal(layers.local.features.filter(feature => feature.properties.kind === 'building').length, 20);
  await page.locator('#view-2d').click();
  await page.waitForFunction(() => window.studyMap.getPitch() === 0);
  assert.equal(await page.evaluate(() => window.studyMap.getLayoutProperty('envelope-fill', 'visibility')), 'visible');
  assert.equal(await page.evaluate(() => window.studyMap.getLayoutProperty('envelope-extrusion', 'visibility')), 'none');
  await page.locator('#toggle-envelope').uncheck();
  assert.equal(await page.evaluate(() => window.studyMap.getLayoutProperty('envelope-fill', 'visibility')), 'none');
  await page.locator('#toggle-envelope').check();
  await page.locator('#view-3d').click();
  await page.waitForFunction(() => !window.studyMap.isMoving() && Math.abs(window.studyMap.getPitch() - 55) < 0.001);
  assert.equal(await page.evaluate(() => window.studyMap.getLayoutProperty('envelope-extrusion', 'visibility')), 'visible');
  await page.locator('#toggle-context').uncheck();
  await page.locator('#context-status').getByText(/Building context hidden/).waitFor();
  assert.equal(await page.evaluate(() => window.studyMap.getLayoutProperty('local-context-buildings', 'visibility')), 'none');
  await page.locator('#toggle-context').check();
  await page.locator('#context-status').getByText(/Official GIS buildings visible/).waitFor();
  assert.equal(await page.evaluate(() => window.studyMap.getLayoutProperty('official-buildings-extrusion', 'visibility')), 'visible');
  const primaryDownloadPromise = page.waitForEvent('download');
  await page.locator('#export').click();
  const primaryDownload = await primaryDownloadPromise;
  const primaryChunks = [];
  for await (const chunk of await primaryDownload.createReadStream()) primaryChunks.push(chunk);
  const primaryReport = JSON.parse(Buffer.concat(primaryChunks).toString('utf8'));
  assert.equal(primaryReport.concepts.length, 2);
  assert.equal(primaryReport.concepts[0].program.residentialUnits, 7);
  assert.equal(primaryReport.concepts[1].program.residentialUnits, primary.options[1].program.residentialUnits);
  assert.equal(primaryReport.context.heightEstimate.meters, 6);
  await page.locator('#concepts .concept').nth(1).click();
  await page.locator('#floor-height').fill('4');
  await page.locator('#floor-height').dispatchEvent('change');
  await setRoadWidth(24);
  await check('Supported height').getByText('Outside scope', { exact: true }).waitFor();
  assert.equal(await page.locator('#concepts .concept').nth(1).locator('.concept-status').innerText(), 'Outside supported scope',
    'A design beyond the evaluated height scope must not claim that it fits');
  assert.match(primaryReport.context.license, /odbl/);
  assert.equal(primaryReport.plotProvenance.geometryStatus, 'Original illustrative user-drawn gap');
  await page.locator('#concepts .concept').first().click();
  const primarySaved = await savedState();
  await page.reload();
  await openEditors();
  assert.deepEqual(await savedState(), primarySaved, 'Primary study edits must survive reload');
  assert.equal(await page.locator('[data-program="residentialUnits"]').inputValue(), '7');
  await instrumentMap();
  page.once('dialog', dialog => dialog.accept());
  await page.locator('#narrow-demo').click();
  assert.equal((await savedState()).frontageMode, 'auto');
  assert.equal((await savedState()).roadWidthMode, 'auto');
  await page.locator('#frontage').selectOption('6');
  await setRoadWidth(5);
  const demoState = await savedState();
  assert.equal(demoState.plot.length, 7);
  assert.equal(demoState.scenario.frontageEdge, 6);
  assert.equal(demoState.scenario.roadWidth, 5);
  assert.equal(demoState.use, 'office');
  assert.equal(demoState.options.length, 2);
  assert.deepEqual(demoState.evidence, {}, 'Replacing the study must not reuse source records');
  assert.equal(await page.locator('#zone').inputValue(), 'R5');
  assert.match(await page.locator('#plot-provenance').innerText(), /Representative plot, not a verified cadastral boundary/);
  await check('Office use eligibility').getByText('Fail', { exact: true }).waitFor();
  const demoEnvelope = await page.evaluate(() => window.envelopeCoordinates.at(-1));
  await setRoadWidth(12);
  await check('Office use eligibility').getByText('Scenario pass', { exact: true }).waitFor();
  assert.notDeepEqual(await page.evaluate(() => window.envelopeCoordinates.at(-1)), demoEnvelope);
  await check('Legal site evidence').getByText('Unknown', { exact: true }).waitFor();
  await page.locator('#road-network').selectOption('unknown');
  await check('Office use eligibility').getByText('Unknown', { exact: true }).waitFor();
  const demoDownloadPromise = page.waitForEvent('download');
  await page.locator('#export').click();
  const demoDownload = await demoDownloadPromise;
  const demoChunks = [];
  for await (const chunk of await demoDownload.createReadStream()) demoChunks.push(chunk);
  const demoReport = JSON.parse(Buffer.concat(demoChunks).toString('utf8'));
  assert.equal(demoReport.zone, 'R5');
  assert.equal(demoReport.plotProvenance.geometryStatus, 'Original representative trace');
  assert.match(demoReport.plotProvenance.method, /No claim that this matches listing 1406767/);
  await page.reload();
  await openEditors();
  assert.equal((await savedState()).plot.length, 7);
  assert.equal(await page.locator('#road').inputValue(), '12');
  console.log('Browser smoke test passed');
} finally {
  try {
    await browser?.close();
  } finally {
    await server?.close();
  }
}
