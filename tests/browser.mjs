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
  for (const name of ['Inset envelope', 'R5 open space']) {
    const check = page.locator('#checks .check').filter({ has: page.getByText(name, { exact: true }) });
    await check.locator('.dot.conditional').waitFor();
    assert.equal(await check.locator('.dot.pass').count(), 0, `${name} must not be a pass`);
    await check.getByText('Needs verification', { exact: true }).waitFor();
  }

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
  await scope.locator('.dot.fail').waitFor();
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
  console.log('Browser smoke test passed');
} finally {
  try {
    await browser?.close();
  } finally {
    await server?.close();
  }
}
