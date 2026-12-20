import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {createServer} from 'vite';
let server, browser;
try {
  server = await createServer({server: {host: '127.0.0.1'}});
  await server.listen();
  browser = await chromium.launch();
  const page = await browser.newPage({viewport: {width: 1440, height: 1000}});
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.route('https://tiles.openfreemap.org/styles/liberty*', route => route.fulfill({
    json: {version: 8, sources: {}, layers: [{id: 'background', type: 'background', paint: {'background-color': '#e8ede8'}}]},
  }));
  const tile = Buffer.from(await page.evaluate(() => {
    const canvas = document.createElement('canvas'); canvas.width = canvas.height = 256;
    const context = canvas.getContext('2d'); context.fillStyle = '#9ba998'; context.fillRect(0, 0, 256, 256);
    return canvas.toDataURL('image/png').split(',')[1];
  }), 'base64');
  let failTiles = false;
  let requests = 0;
  await page.route('https://server.arcgisonline.com/**', route => {
    requests++;
    return failTiles ? route.abort() : route.fulfill({contentType: 'image/png',
      body: tile});
  });
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}`);
  const instrument = async () => {
    await page.evaluate(async () => {
      const entry = await (await fetch('/src/main.ts')).text();
      const url = entry.match(/from "([^\"]*maplibre-gl[^\"]*)"/)?.[1];
      const module = await import(url);
      const Source = (module.default ?? module).GeoJSONSource;
      const original = Source.prototype.setData;
      Source.prototype.setData = function(data) {
        if (this.id === 'envelope') window.studyMap = this.map;
        return original.call(this, data);
      };
    });
    await page.locator('#demo').click();
    await page.waitForFunction(() => window.studyMap?.getSource('plot') && !window.studyMap.isMoving());
  };
  await instrument();
  assert.equal(requests, 0, 'Default map must not request satellite tiles');
  const original = await page.evaluate(() => ({study: localStorage.getItem('bangkok-massing-v1'), center: window.studyMap.getCenter(), zoom: window.studyMap.getZoom()}));
  await page.locator('#basemap-satellite').click();
  await page.waitForFunction(() => document.querySelector('#basemap-satellite').getAttribute('aria-busy') === 'false');
  assert.equal(await page.locator('#satellite-status').isVisible(), false);
  assert(requests > 0);
  const switched = await page.evaluate(() => ({study: localStorage.getItem('bangkok-massing-v1'), center: window.studyMap.getCenter(), zoom: window.studyMap.getZoom()}));
  assert.deepEqual(switched, original, 'Switching must preserve the study and camera');
  assert(await page.locator('#satellite-attribution').isVisible());
  assert(await page.evaluate(() => {
    const ids = window.studyMap.getStyle().layers.map(l => l.id);
    return ids.indexOf('satellite-imagery') < ids.indexOf('plot-fill') && ids.indexOf('satellite-imagery') < ids.indexOf('official-buildings-extrusion');
  }), 'Imagery belongs below study and GIS overlays');
  await page.locator('#toggle-context').uncheck();
  assert.equal(await page.evaluate(() => window.studyMap.getLayoutProperty('satellite-imagery', 'visibility')), 'visible');
  await page.locator('#view-2d').click();
  await page.waitForFunction(() => window.studyMap.getPitch() === 0);
  assert.equal(await page.locator('#basemap-satellite').getAttribute('aria-pressed'), 'true');
  await page.reload();
  await page.waitForFunction(() => document.querySelector('#basemap-satellite').getAttribute('aria-busy') === 'false');
  assert.equal(await page.locator('#satellite-status').isVisible(), false);
  assert.equal(await page.locator('#basemap-satellite').getAttribute('aria-pressed'), 'true', 'Preference survives reload');
  await page.locator('#basemap-map').click();
  assert(!await page.locator('#satellite-attribution').isVisible());
  // Reload discards the cached raster source, exercising an actual failed tile request.
  await page.reload();
  failTiles = true;
  await page.locator('#basemap-satellite').click();
  await page.locator('#satellite-status').getByText(/Satellite unavailable/).waitFor();
  assert.doesNotMatch(await page.locator('#context-status').innerText(), /Map resources failed/);
  failTiles = false;
  await page.locator('#basemap-satellite').click();
  await page.waitForFunction(() => document.querySelector('#basemap-satellite').getAttribute('aria-busy') === 'false');
  assert.equal(await page.locator('#satellite-status').isVisible(), false);
  await page.setViewportSize({width: 390, height: 844});
  await page.locator('#basemap-map').click();
  await page.locator('#basemap-satellite').click();
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  assert.deepEqual(errors, []);
  console.log('Satellite browser checks passed: layer order, study/camera preservation, independent context, 2D, persistence, failed tiles, retry, mobile controls.');
} finally { await browser?.close(); await server?.close(); }
