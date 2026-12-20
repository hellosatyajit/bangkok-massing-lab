import { loadNarrowRoadFixture } from './narrow-road-fixture.mjs';
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {chromium} from 'playwright';
import {createServer} from 'vite';
const output='/tmp/bangkok-task1';
let server,browser;
try {
  await mkdir(output,{recursive:true});
  server=await createServer({server:{host:'127.0.0.1'}});await server.listen();
  browser=await chromium.launch();
  const page=await browser.newPage({viewport:{width:1440,height:1000}});
  const errors=[];page.on('pageerror',error=>errors.push(error.message));
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}`);
  const instrumentMap=()=>page.evaluate(async()=>{
    const entry=await(await fetch('/src/main.ts')).text();
    const url=entry.match(/from "([^\"]*maplibre-gl[^\"]*)"/)?.[1];
    const module=await import(url);const source=(module.default??module).GeoJSONSource;
    const original=source.prototype.setData;
    source.prototype.setData=function(data){if(this.id==='envelope')window.demoMap=this.map;return original.call(this,data)};
  });
  await instrumentMap();
  const reveal=async selector=>{
    for(const detail of await page.locator(selector).locator('xpath=ancestor::details').all()) {
      if(!await detail.evaluate(el=>el.open))await detail.locator(':scope > summary').click();
    }
  };
  await page.locator('#demo').click();
  await page.waitForFunction(()=>window.demoMap?.isStyleLoaded()&&document.querySelectorAll('.vertex:not(.footprint-vertex)').length===7,{},{timeout:45000});
  await page.waitForFunction(()=>!window.demoMap.isMoving());
  await page.waitForFunction(()=>window.demoMap.areTilesLoaded(),{},{timeout:45000});
  const row=name=>page.locator('#checks .check').filter({has:page.getByText(name,{exact:true})});
  await row('Legal site evidence').getByText('Unknown',{exact:true}).waitFor();
  for(const index of [0,1]){
    await page.locator('#concepts .concept').nth(index).click();
    assert.equal(await page.locator('#checks .dot.fail').count(),0,'Primary concepts must have no known failures');
  }
  await page.locator('#concepts .concept').first().click();
  await page.waitForFunction(()=>window.demoMap.queryRenderedFeatures({layers:['local-context-buildings']}).length>0);
  const geometry=await page.evaluate(async()=>({
    height:window.demoMap.getPaintProperty('massing-extrusion','fill-extrusion-height'),
    plot:await window.demoMap.getSource('plot').getData(),
    localBuildings:window.demoMap.queryRenderedFeatures({layers:['local-context-buildings']}).map(feature=>({id:feature.properties.osmId,geometry:feature.geometry,height:feature.properties.height})),
    localSource:await window.demoMap.getSource('local-context').getData(),
    context:document.querySelector('#context-diagnostics').textContent,
  }));
  assert(geometry.height>0);assert.equal(geometry.plot.features[0].geometry.coordinates[0].length,8);
  assert.equal(geometry.localSource.features.filter(feature=>feature.properties.kind==='building').length,20);
  assert(geometry.localBuildings.length>0&&geometry.localBuildings.every(feature=>feature.id&&feature.geometry.type==='Polygon'),'Actual OSM building polygons must render');
  assert(await page.evaluate(()=>document.documentElement.scrollHeight<=innerHeight+1&&document.querySelector('#map').getBoundingClientRect().height<=innerHeight), 'Desktop workspace and map must fit viewport');
  await page.screenshot({path:`${output}/demo-desktop.png`});
  // Broaden the view to independently verify remote road context.
  await page.evaluate(()=>window.demoMap.jumpTo({zoom:17.7}));
  await page.waitForFunction(()=>window.demoMap.areTilesLoaded(),{},{timeout:45000});
  await page.waitForFunction(()=>{
    const layers=window.demoMap.getStyle().layers.filter(layer=>layer.source==='openmaptiles'&&layer['source-layer']==='transportation').map(layer=>layer.id);
    return window.demoMap.queryRenderedFeatures({layers}).some(feature=>!['rail','transit','ferry','aerialway'].includes(feature.properties.class));
  },{},{timeout:45000});
  await page.getByText('Sources & study limits', {exact: true}).click();
  await page.locator('#context-diagnostics > summary').click();
  const widerContext=await page.locator('#context-diagnostics').innerText();
  assert.match(widerContext,/OpenFreeMap \d+ buildings \/ [1-9]\d* roads/);
  await page.locator('#fit-site').click();
  await page.waitForFunction(()=>!window.demoMap.isMoving());
  await page.setViewportSize({width:390,height:844});
  // Exercise both native drawers and retain a map-first mobile screenshot.
  for(const selector of ['.controls-panel','.results-panel']){
    const drawer=page.locator(selector);
    if(await drawer.evaluate(el=>el.open))await drawer.locator(':scope > summary').click();
    await drawer.locator(':scope > summary').click();
    assert(await drawer.evaluate(el=>el.open));
    await drawer.locator('aside').waitFor();
    await drawer.locator(':scope > summary').click();
  }
  await page.locator('#map').scrollIntoViewIfNeeded();
  await page.screenshot({path:`${output}/demo-mobile.png`});
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth));
  for(const selector of ['.controls-panel','.results-panel'])await page.locator(`${selector} > summary`).click();
  await page.setViewportSize({width:1440,height:1000});
  await loadNarrowRoadFixture(page);
  await instrumentMap();
  await reveal('#road-width-mode');
  await page.locator('#road-width-mode').selectOption('manual');
  await reveal('#checks');
  await row('Office use eligibility').getByText('Fail',{exact:true}).waitFor();
  await page.locator('#road').evaluate(el=>{el.value='12';el.dispatchEvent(new Event('input',{bubbles:true}))});
  await row('Office use eligibility').getByText('Scenario pass',{exact:true}).waitFor();
  await page.waitForFunction(()=>!window.demoMap.isMoving());
  await page.locator('#fit-site').click();
  await page.waitForFunction(()=>!window.demoMap.isMoving());
  assert(await page.evaluate(()=>document.documentElement.scrollHeight<=innerHeight+1&&document.querySelector('#map').getBoundingClientRect().height<=innerHeight), 'Desktop workspace and map must fit viewport after mobile resize');
  await page.screenshot({path:`${output}/narrow-road-desktop.png`});
  // Exercise a real draggable plot corner, rather than altering stored geometry.
  const corner=page.locator('.vertex:not(.footprint-vertex)').first();
  const box=await corner.boundingBox();assert(box);
  await page.mouse.move(box.x+box.width/2,box.y+box.height/2);await page.mouse.down();
  await page.mouse.move(box.x+box.width/2+8,box.y+box.height/2+6,{steps:5});await page.mouse.up();
  await page.locator('#plot-provenance').getByText(/User-drawn or edited plot/).waitFor();
  assert.deepEqual(errors,[]);
  const results={checkedAt:new Date().toISOString(),geometry,widerContext,desktop:'1440×1000',mobile:'390×844',checks:['actual local OSM building features','live remote road tiles','seven draggable corners','positive 3D extrusion','primary A/B no known failures','legal unknown preserved','separate 5m fail / 12m scenario pass','drag changes provenance','both mobile drawers accessible','no horizontal overflow','no page errors']};
  await writeFile(`${output}/real-map-results.json`,JSON.stringify(results,null,2));
  console.log(JSON.stringify({...results,geometry:{...geometry,localSource:undefined,localBuildings:geometry.localBuildings.length}},null,2));
} finally {await browser?.close();await server?.close()}
