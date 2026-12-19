import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {chromium} from 'playwright';
import {createServer} from 'vite';

// Synthetic geometry lives only in intercepted browser responses. Production
// bundles and source records are never replaced or written by this test.
const fc=features=>({type:'FeatureCollection',features});
const source='https://example.test/official-browser-fixture';
const plot=[[100.63,13.74],[100.6304,13.74],[100.6304,13.7404],[100.63,13.7404]];
const poly=(coords,properties)=>({type:'Feature',properties:{sourceLayer:source,...properties},geometry:{type:'Polygon',coordinates:[[...coords,coords[0]]]}});
const ready=()=>({schemaVersion:1,status:'ready',retrievedAt:'2026-12-19T00:00:00Z',bounds:[100.62,13.73,100.65,13.76],sources:[{id:'synthetic-browser-test',url:source,sha256:'a'.repeat(64),featureCount:3}],zones:fc([poly([[100.629,13.739],[100.632,13.739],[100.632,13.742],[100.629,13.742]],{LUP_ZONE:'R5',LUP_SUBZON:'synthetic-test-zone'})]),roads:fc([{type:'Feature',properties:{sourceLayer:source,ROAD_WIDTH:10.37,ROAD_NAME:'<img src=x onerror=alert(1)>'},geometry:{type:'LineString',coordinates:[[100.629,13.73998],[100.632,13.73998]]}}]),buildings:fc([poly([[100.631,13.741],[100.6312,13.741],[100.6312,13.7412],[100.631,13.7412]],{BL_NSTOREY:3})])});
let server,browser;
try{
  server=await createServer({server:{host:'127.0.0.1',port:0}});await server.listen();
  browser=await chromium.launch();
  const page=await browser.newPage({viewport:{width:1440,height:1000}});
  const errors=[];page.on('pageerror',error=>errors.push(error.message));
  await page.route('https://tiles.openfreemap.org/styles/liberty*',route=>route.fulfill({json:{version:8,sources:{},layers:[]}}));
  const url=`http://127.0.0.1:${server.httpServer.address().port}`;
  const panel=page.locator('#official-site-evidence');
  // Baseline uses the checked-in official bundle as-is, without authenticating
  // to the GIS service or replacing it with a successful synthetic response.
  if(!process.argv.includes('--fixtures-only')){
    const bundle=JSON.parse(await readFile(new URL('../public/data/official-site.json',import.meta.url),'utf8'));
    await page.goto(url);
    await page.waitForFunction(()=>!document.querySelector('#official-site-evidence')?.textContent.includes('Loading official mapped evidence'));
    assert.doesNotMatch(await panel.innerText(),/could not be validated|Bundle could not be loaded/);
    if(bundle.status==='unavailable')assert.match(await panel.innerText(),/Official mapped evidence unavailable/);
    else assert.match(await panel.innerText(),/valid simple plot|Zone:/);
    assert.equal(await page.locator('#apply-official-road').count(),0);
  }else await page.goto(url);

  let fixture=ready();
  await page.route('**/data/official-site.json',route=>route.fulfill({json:fixture}));
  await page.addInitScript(plot=>localStorage.setItem('bangkok-massing-v1',JSON.stringify({plot,frontageMode:'manual',roadWidthMode:'manual',scenario:{frontageEdge:0,roadWidth:8}})),plot);
  await page.reload();
  await page.locator('#apply-official-road').waitFor();
  assert.equal(await panel.locator('img').count(),0,'Source strings must render as text');
  assert.equal(await page.locator('#road').inputValue(),'8','A suggestion must not apply itself');
  await page.locator('#apply-official-road').click();
  assert.equal(await page.locator('#road').inputValue(),'10.37','Mapped ROW must retain its exact value');
  let saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('bangkok-massing-v1')));
  assert.equal(saved.scenario.roadWidth,10.37);assert.equal(saved.roadWidthMode,'auto','Applying mapped ROW restores automatic width');
  assert.equal(saved.scenario.roadNetwork,'unknown');assert.equal(saved.scenario.station,'unknown');
  const downloadPromise=page.waitForEvent('download');await page.locator('#export').click();
  const download=await downloadPromise;const stream=await download.createReadStream();let json='';for await(const chunk of stream)json+=chunk;const report=JSON.parse(json);
  assert.equal(report.evidence['site:roadWidth'].kind,'official-GIS-screening');
  assert.equal(report.evidence['site:roadWidth'].url,source);assert.equal(report.evidence['site:roadWidth'].date,'2026-12-19');
  assert.equal(report.officialSite.screening.road.width,10.37);assert.equal(report.officialSite.screening.zone.status,'inside');assert.equal(report.officialSite.sources[0].url,source);
  assert(report.sources.some(item=>item.url===source));

  // User-authored records are retained as stale when their binding changes.
  await page.locator('.inspector-disclosure').filter({hasText:'Evidence records'}).locator(':scope > summary').click();
  await page.locator('#evidence-field').selectOption('site:roadWidth');
  await page.locator('#evidence-kind').selectOption('user-assumed');
  await page.locator('#evidence-save').click();

  // Capture the actual app map through its existing GeoJSON updates.
  await page.evaluate(async()=>{
    const entry=await(await fetch('/src/main.ts')).text();
    const moduleUrl=entry.match(/from "([^\"]*maplibre-gl[^\"]*)"/)?.[1];
    if(!moduleUrl)throw new Error('MapLibre module URL missing');
    const module=await import(moduleUrl);const Source=(module.default??module).GeoJSONSource;const original=Source.prototype.setData;
    Source.prototype.setData=function(data){if(this.id==='envelope')window.officialTestMap=this.map;return original.call(this,data);};
  });
  await page.locator('#apply-official-road').evaluate(button=>{window.staleOfficialApply=button;});
  await page.locator('#road').evaluate(slider=>{slider.value='8';slider.dispatchEvent(new Event('input',{bubbles:true}));});
  await page.locator('#frontage').selectOption('1');
  await page.evaluate(()=>window.staleOfficialApply.click());
  assert.equal(await page.locator('#road').inputValue(),'8','Detached stale apply actions must not change the scenario');
  assert.equal(await page.locator('#apply-official-road').count(),0,'Frontage edits must replace the previous suggestion');
  saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('bangkok-massing-v1')));assert.notEqual(JSON.parse(saved.evidence['site:roadWidth'].binding).frontage,saved.scenario.frontageEdge,'Existing evidence must become stale after frontage edits');
  await page.waitForFunction(()=>window.officialTestMap?.getLayer('official-buildings-extrusion')&&window.officialTestMap?.getLayer('local-context-buildings'));
  assert(await page.evaluate(()=>JSON.stringify(window.officialTestMap.getFilter('local-context-buildings')).includes('within')),'OSM duplicate suppression must be bounded');
  const layerOrder=await page.evaluate(()=>window.officialTestMap.getStyle().layers.map(layer=>layer.id));
  assert(layerOrder.indexOf('official-buildings-extrusion')<layerOrder.indexOf('plot-fill'));
  await page.locator('#toggle-context').uncheck();
  assert.equal(await page.evaluate(()=>window.officialTestMap.getLayoutProperty('official-buildings-extrusion','visibility')),'none');
  assert.equal(await page.evaluate(()=>window.officialTestMap.getLayoutProperty('official-coverage-line','visibility')),'none');
  await page.locator('#toggle-context').check();
  assert.equal(await page.evaluate(()=>window.officialTestMap.getLayoutProperty('official-buildings-extrusion','visibility')),'visible');

  fixture.roads.features[0].properties={sourceLayer:source,SURFACE_WIDTH:10.37,ROAD_NAME:'surface'};
  await page.reload();await page.getByText('Mapped surface width: 10.37 m',{exact:false}).waitFor();assert.equal(await page.locator('#apply-official-road').count(),0);
  fixture=ready();fixture.roads.features.push({...structuredClone(fixture.roads.features[0]),properties:{sourceLayer:source,ROAD_WIDTH:11,ROAD_NAME:'Other equally near road'}});
  fixture.sources[0].featureCount=4;
  await page.reload();await page.getByText(/Multiple roads (?:or conflicting width records )?are similarly close/).waitFor();assert.equal(await page.locator('#apply-official-road').count(),0);
  fixture=ready();fixture.roads.features[0].properties.ROAD_WIDTH=24.1;
  await page.reload();await page.getByText(/outside the study input range/).waitFor();assert.equal(await page.locator('#apply-official-road').count(),0);
  fixture=ready();fixture.zones.features=[poly([[100.629,13.739],[100.6302,13.739],[100.6302,13.742],[100.629,13.742]],{LUP_ZONE:'R5'})];
  await page.reload();await page.getByText(/R5 results hypothetical/).waitFor();
  fixture.zones.features=[poly([[100.631,13.739],[100.632,13.739],[100.632,13.742],[100.631,13.742]],{LUP_ZONE:'R5'})];
  await page.reload();await page.getByText(/R5 results hypothetical/).waitFor();await page.getByText(/Outside recorded R5 zoning/).waitFor();
  fixture={schemaVersion:1,status:'unavailable',message:'Synthetic unavailable fixture: official access denied (403).',retrievedAt:null,bounds:[100.62,13.73,100.65,13.76],sources:[],zones:fc([]),roads:fc([]),buildings:fc([])};
  await page.reload();await page.getByText(/Official mapped evidence unavailable/).waitFor();assert.match(await panel.innerText(),/403/);assert.equal(await page.locator('#apply-official-road').count(),0);
  fixture={bad:true};await page.reload();await page.getByText(/official bundle could not be validated/).waitFor();assert.equal(await page.locator('#apply-official-road').count(),0);
  assert.deepEqual(errors,[]);
  console.log(`Official site browser regression passed: ${process.argv.includes('--fixtures-only')?'isolated fixtures':'bundle baseline and isolated fixtures'}; exact ROW evidence/export, source escaping, fresh frontage, map/context layers, surface/ambiguous/range guards, zone warnings, unavailable/malformed data.`);
}finally{await browser?.close();await server?.close();}
