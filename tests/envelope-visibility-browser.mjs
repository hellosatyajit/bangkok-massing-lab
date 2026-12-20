import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {createServer} from 'vite';

let server, browser;
try {
  server = await createServer({server: {host: '127.0.0.1'}});
  await server.listen();
  browser = await chromium.launch();
  const page = await browser.newPage({viewport: {width: 1440, height: 1000}});
  await page.route('https://tiles.openfreemap.org/styles/liberty*', route => route.fulfill({
    json: {version: 8, sources: {}, layers: [{id: 'background', type: 'background', paint: {'background-color': '#e8ede8'}}]},
  }));
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}`);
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
  await page.waitForFunction(() => window.studyMap?.loaded() && !window.studyMap.isMoving());
  await page.locator('#toggle-context').uncheck();
  // Read the actual rendered pixels, not just layer order. The dark green mass
  // must survive the transparent envelope's depth pass at multiple bearings.
  const buildingPixels = () => page.evaluate(() => new Promise(resolve => {
    const map = window.studyMap;
    map.once('idle', () => {
      map.once('render', () => {
      const gl = map.getCanvas().getContext('webgl2');
      const pixels = new Uint8Array(gl.drawingBufferWidth * gl.drawingBufferHeight * 4);
      gl.readPixels(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
      let count = 0;
      for (let i = 0; i < pixels.length; i += 4) {
        if (pixels[i] < 110 && pixels[i + 1] > pixels[i] * 1.25 && pixels[i + 1] > pixels[i + 2] * 0.95) count++;
      }
      resolve(count);
      });
      map.triggerRepaint();
    });
    map.triggerRepaint();
  }));
  for (const bearing of [-15, 90, 180]) {
    await page.evaluate(bearing => window.studyMap.jumpTo({bearing}), bearing);
    await page.locator('#toggle-envelope').uncheck();
    const withoutEnvelope = await buildingPixels();
    await page.locator('#toggle-envelope').check();
    const withEnvelope = await buildingPixels();
    console.log({bearing, withoutEnvelope, withEnvelope});
    assert(withoutEnvelope > 1000, `Building renders at bearing ${bearing}`);
    assert(withEnvelope > withoutEnvelope * 0.7, `Envelope obscures building at bearing ${bearing}: ${withEnvelope}/${withoutEnvelope}`);
  }
  console.log('Envelope visibility passed: building pixels remain visible at three camera bearings.');
} finally {
  await browser?.close();
  await server?.close();
}
