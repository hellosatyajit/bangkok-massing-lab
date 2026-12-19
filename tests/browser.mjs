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
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.route('https://tiles.openfreemap.org/styles/liberty*', route =>
    route.fulfill({
      contentType: 'application/json',
      body: JSON.stringify({ version: 8, sources: {}, layers: [] }),
    }),
  );
  await page.goto(`http://127.0.0.1:${address.port}/`);
  await page.evaluate(async () => {
    const entry = await (await fetch('/src/main.ts')).text();
    const moduleUrl = entry.match(/from "([^\"]*maplibre-gl[^\"]*)"/)?.[1];
    if (!moduleUrl) throw new Error('MapLibre module URL was not found');
    const maplibre = await import(moduleUrl);
    const source = (maplibre.default ?? maplibre).GeoJSONSource;
    const setData = source.prototype.setData;
    window.envelopeCoordinates = [];
    source.prototype.setData = function (data) {
      if (this.id === 'envelope') {
        window.envelopeCoordinates.push(data.features.map(feature => feature.geometry.coordinates));
      }
      return setData.call(this, data);
    };
  });
  await page.getByRole('button', { name: 'Draw plot' }).click();

  const map = page.locator('#map');
  const box = await map.boundingBox();
  assert(box, 'Map should be visible');
  for (const [x, y] of [[0.3, 0.25], [0.65, 0.25], [0.65, 0.65], [0.3, 0.65]]) {
    await page.mouse.click(box.x + box.width * x, box.y + box.height * y);
  }
  await page.getByRole('button', { name: 'Finish plot' }).click();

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
  await check('Scenario envelope').getByText('Scenario pass', { exact: true }).waitFor();
  await check('Legal site evidence').getByText('Needs verification', { exact: true }).waitFor();
  await check('R5 open space').getByText('Needs verification', { exact: true }).waitFor();

  await setRoadWidth(4);
  const initialEnvelope = await page.evaluate(() => window.envelopeCoordinates.at(-1));
  assert(initialEnvelope?.length, 'Envelope source should contain a polygon');
  await page.locator('#frontage').selectOption('1');
  const changedEnvelope = await page.evaluate(() => window.envelopeCoordinates.at(-1));
  assert.notDeepEqual(changedEnvelope, initialEnvelope, 'Frontage selection should change envelope source coordinates');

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
  await page.locator('#banner').getByText('Plot edges have zero length. Move or remove a corner.').waitFor();

  const single = { ...original, options: [original.options[0]], edited: {} };
  await page.evaluate(state => localStorage.setItem('bangkok-massing-v1', JSON.stringify(state)), single);
  await page.reload();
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
  assert.equal(await page.locator('[data-program="officeOperatingArea"]').inputValue(), '400',
    'Regenerating geometry should preserve entered program inputs');
  await page.locator('#office-all-floors').uncheck();
  await page.locator('#concepts .concept').nth(1).click();
  await check('Office use eligibility').getByText('Needs verification', { exact: true }).waitFor();
  await check('Legal site evidence').getByText('Needs verification', { exact: true }).waitFor();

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
  await page.getByRole('button', { name: 'Regenerate' }).click();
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
  await check('Footprint geometry').getByText('Fail', { exact: true }).waitFor();
  await page.locator('#concepts .concept').first().getByText('Invalid footprint').waitFor();
  assert.equal(await page.locator('#checks .ledger').count(), 0,
    'Invalid footprint must not display a calculated floor ledger');

  const legacy = { ...original, roadWidth: 12 };
  delete legacy.scenario;
  await page.evaluate(state => localStorage.setItem('bangkok-massing-v1', JSON.stringify(state)), legacy);
  await page.reload();
  assert.equal(await page.locator('#road').inputValue(), '12', 'Legacy road width should migrate');
  console.log('Browser smoke test passed');
} finally {
  try {
    await browser?.close();
  } finally {
    await server?.close();
  }
}
