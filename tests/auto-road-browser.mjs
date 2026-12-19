import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {createServer} from 'vite';

// All road fixtures are intercepted responses. Never replace production data.
const storageKey='bangkok-massing-v1';
const source='https://example.test/automatic-road-browser-fixture';
const fc=features=>({type:'FeatureCollection',features});
const plotA=[[100.63,13.74],[100.6304,13.74],[100.6304,13.7404],[100.63,13.7404]];
const plotB=plotA.map(([x,y])=>[x+0.0012,y]);
const road=(name,width,coordinates)=>({type:'Feature',properties:{sourceLayer:source,ROAD_NAME:name,ROAD_WIDTH:width},geometry:{type:'LineString',coordinates}});
const ready=()=>({schemaVersion:1,status:'ready',retrievedAt:'2026-12-19T00:00:00Z',bounds:[100.62,13.73,100.65,13.76],sources:[{id:'synthetic-auto-road-test',url:source,sha256:'b'.repeat(64),featureCount:3}],zones:fc([{type:'Feature',properties:{sourceLayer:source,LUP_ZONE:'R5'},geometry:{type:'Polygon',coordinates:[[[100.62,13.73],[100.65,13.73],[100.65,13.76],[100.62,13.76],[100.62,13.73]]]}}]),roads:fc([
  road('South Road',10.37,[[100.62995,13.73998],[100.63045,13.73998]]),
  road('East Road',14.63,[[100.63162,13.7399],[100.63162,13.7405]]),
]),buildings:fc([])});
let fixture=ready(), responseGate=null, server,browser;
try{
  server=await createServer({server:{host:'127.0.0.1',port:0}});await server.listen();
  browser=await chromium.launch();
  const page=await browser.newPage({viewport:{width:1600,height:1050}});
  const errors=[];page.on('pageerror',error=>errors.push(error.message));
  await page.route('https://tiles.openfreemap.org/styles/liberty*',route=>route.fulfill({json:{version:8,sources:{},layers:[]}}));
  await page.route('**/data/official-site.json',async route=>{const response=structuredClone(fixture);if(responseGate)await responseGate;await route.fulfill({json:response});});
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}`);
  const saved=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),storageKey);
  const loaded=()=>page.waitForFunction(()=>!document.querySelector('#official-site-evidence')?.textContent.includes('Loading official mapped evidence'));
  const instrument=async()=>{
    await page.evaluate(async()=>{
      const entry=await(await fetch('/src/main.ts')).text();
      const moduleUrl=entry.match(/from "([^\"]*maplibre-gl[^\"]*)"/)?.[1];
      if(!moduleUrl)throw new Error('MapLibre module URL missing');
      const module=await import(moduleUrl),Source=(module.default??module).GeoJSONSource,original=Source.prototype.setData;
      Source.prototype.setData=function(data){window.autoRoadMap=this.map;return original.call(this,data);};
    });
    await page.locator('#finish').click();
    await page.waitForFunction(()=>window.autoRoadMap?.getSource('frontage'));
  };
  const reload=async(state,wait=true)=>{
    if(state)await page.evaluate(({key,state})=>localStorage.setItem(key,JSON.stringify(state)),{key:storageKey,state});
    await page.reload();await instrument();if(wait)await loaded();
  };
  const sources=()=>page.evaluate(async()=>Object.fromEntries(await Promise.all(['plot','frontage','envelope','envelope-slices','massing','road-guides'].map(async id=>[id,await window.autoRoadMap.getSource(id).getData()]))));
  const waitRoad=async(edge,width)=>{
    await page.waitForFunction(({edge,width,key})=>{const state=JSON.parse(localStorage.getItem(key));return state.scenario.frontageEdge===edge&&state.scenario.roadWidth===width&&!document.querySelector('#export').disabled;},{edge,width,key:storageKey});
    assert.equal(await page.locator('#frontage').inputValue(),String(edge));
    assert.equal(await page.locator('#road').inputValue(),String(width));
    assert(await page.locator('#use').isEnabled(),'Building use becomes editable after road access resolves');
    const state=await saved(),front=(await sources()).frontage.features[0]?.geometry.coordinates;
    assert.deepEqual(front,[state.plot[edge],state.plot[(edge+1)%state.plot.length]],'Actual frontage source must follow the selected edge coordinates');
    assert.equal(state.scenario.roadNetwork,'unknown');assert.equal(state.scenario.station,'unknown');
  };
  const exportStudy=async()=>{
    const pending=page.waitForEvent('download');await page.locator('#export').click();
    const chunks=[];for await(const chunk of await(await pending).createReadStream())chunks.push(chunk);
    return JSON.parse(Buffer.concat(chunks).toString('utf8'));
  };
  const setWidth=width=>page.locator('#road').evaluate((input,width)=>{input.value=String(width);input.dispatchEvent(new Event('input',{bubbles:true}));},width);
  const camera=async()=>{
    await page.evaluate(()=>window.autoRoadMap.jumpTo({center:[100.6308,13.7403],zoom:18,pitch:0,bearing:0}));
    await page.waitForFunction(()=>!window.autoRoadMap.isMoving());
  };
  const dragCorner=async(index,target)=>{
    const before=(await saved()).plot;
    const marker=await page.locator(`.vertex[title="Drag plot corner ${index+1}"]`).boundingBox();assert(marker,'Plot corner marker must be visible');
    const to=await page.evaluate(point=>{const p=window.autoRoadMap.project(point),box=document.querySelector('#map').getBoundingClientRect();return{x:box.x+p.x,y:box.y+p.y};},target);
    const box=await page.locator('#map').boundingBox();assert(to.x>box.x&&to.x<box.x+box.width&&to.y>box.y&&to.y<box.y+box.height,'Drag destination must be inside the map');
    await page.mouse.move(marker.x+marker.width/2,marker.y+marker.height/2);await page.mouse.down();
    await page.mouse.move(to.x,to.y,{steps:6});await page.mouse.up();
    const after=(await saved()).plot;assert.notDeepEqual(after,before,'A real pointer drag must edit the saved plot');
    assert(Math.hypot(after[index][0]-target[0],after[index][1]-target[1])<0.000005,'Dragged corner must reach the requested map coordinate');
  };
  const movePlot=async target=>{await camera();for(const i of [1,2,0,3])await dragCorner(i,target[i]);};
  const needsInputs=async(frontageUnknown=true)=>{
    await page.locator('#choose-road-inputs').waitFor();assert(await page.locator('#export').isDisabled());
    assert(await page.locator('#use').isDisabled(),'Retain the current building use and its programs while road inputs are unresolved');
    assert.equal(await page.locator('#concepts .concept').count(),0);assert.equal(await page.locator('#checks .check').count(),0);
    assert.equal(await page.locator('.footprint-vertex').count(),0);assert.equal(await page.locator('.vertex:not(.footprint-vertex)').count(),4);
    const mapSources=await sources();assert.equal(mapSources.plot.features.length,1);
    for(const id of ['envelope','envelope-slices','massing','road-guides'])assert.equal(mapSources[id].features.length,0,`${id} must clear stale geometry`);
    if(frontageUnknown){assert.equal(mapSources.frontage.features.length,0);assert.equal(await page.locator('#frontage').inputValue(),'');}
    assert.match(await page.locator('#road-basis').innerText(),/unresolved|Manual width/);
  };

  assert.equal(await page.locator('#frontage-mode').inputValue(),'auto');assert.equal(await page.locator('#road-width-mode').inputValue(),'auto');
  await reload({plot:plotA,frontageMode:'auto',roadWidthMode:'auto',scenario:{frontageEdge:3,roadWidth:23}});
  await waitRoad(0,10.37);
  assert.match(await page.locator('#frontage-basis').innerText(),/Mapped frontage/);assert.match(await page.locator('#road-basis').innerText(),/Mapped ROW/);
  let report=await exportStudy();const record=report.evidence['site:roadWidth'];
  assert.equal(record.kind,'official-GIS-screening');assert.equal(record.url,source);assert.equal(record.date,'2026-12-19');
  assert.deepEqual(JSON.parse(record.binding),{plot:report.plot,frontage:0,value:10.37});
  assert.equal(report.frontageMode,'auto');assert.equal(report.roadWidthMode,'auto');assert.equal(report.roadAccess.roadWidth,10.37);
  assert.equal((await saved()).evidence['site:roadWidth'],undefined,'Derived GIS records must not overwrite persisted user evidence');
  const initialFront=(await sources()).frontage;
  await movePlot(plotB);await waitRoad(1,14.63);
  assert.notDeepEqual((await sources()).frontage,initialFront,'Dragging all corners to another road must change frontage geometry');
  report=await exportStudy();assert.match(report.evidence['site:roadWidth'].reference,/East Road/);
  assert.equal(JSON.parse(report.evidence['site:roadWidth'].binding).frontage,1);

  // Width can be pinned while frontage continues to follow geometry.
  await setWidth(9.5);assert.equal((await saved()).frontageMode,'auto');assert.equal((await saved()).roadWidthMode,'manual');
  await movePlot(plotA);await waitRoad(0,9.5);assert.match(await page.locator('#road-basis').innerText(),/Manual width/);
  await page.locator('#road-width-mode').selectOption('auto');await waitRoad(0,10.37);
  // Frontage can be pinned independently, even when its automatic ROW disappears.
  await page.locator('#frontage').selectOption('0');assert.equal((await saved()).frontageMode,'manual');assert.equal((await saved()).roadWidthMode,'auto');
  await movePlot(plotB);await needsInputs(false);
  assert.equal((await saved()).scenario.frontageEdge,0);assert.equal((await saved()).frontageMode,'manual');
  await setWidth(8.5);await waitRoad(0,8.5);
  await dragCorner(3,[plotB[3][0]-0.00003,plotB[3][1]+0.00002]);await waitRoad(0,8.5);
  await page.locator('#frontage-mode').selectOption('auto');await waitRoad(1,8.5);
  await page.locator('#road-width-mode').selectOption('auto');await waitRoad(1,14.63);
  const resolved=await saved();
  await movePlot(plotB.map(([x,y])=>[x,y+0.0008]));await needsInputs();
  assert.equal((await saved()).frontageMode,'auto');assert.equal((await saved()).roadWidthMode,'auto');

  // Reload recomputes mapped values, preserves edited designs and user records.
  const retained=structuredClone(resolved);retained.scenario.frontageEdge=3;retained.scenario.roadWidth=23;
  retained.edited={[retained.options[0].name]:true};retained.options[0].program.residentialUnits=12;
  retained.evidence={'site:roadWidth':{...record,kind:'user-assumed',notes:'User record retained independently'}};
  fixture=ready();fixture.roads.features[1].properties.ROAD_WIDTH=18.25;
  await reload(retained);await waitRoad(1,18.25);
  assert.deepEqual((await saved()).options[0],retained.options[0]);assert.deepEqual((await saved()).evidence,retained.evidence);
  report=await exportStudy();assert.equal(report.generatedRoadEvidence['site:roadWidth'].kind,'official-GIS-screening');
  assert.equal(JSON.parse(report.generatedRoadEvidence['site:roadWidth'].binding).value,18.25);
  assert.deepEqual(report.userEvidence,retained.evidence);

  for(const testCase of ['missing','conflict','surface','outside','unavailable']){
    fixture=ready();let unknownFront=true;
    if(testCase==='missing')fixture.roads=fc([]);
    if(testCase==='conflict')fixture.roads.features.push({...structuredClone(fixture.roads.features[1]),properties:{sourceLayer:source,ROAD_NAME:'East Road',ROAD_WIDTH:15.63}});
    if(testCase==='surface'){const props=fixture.roads.features[1].properties;props.SURFACE_WIDTH=props.ROAD_WIDTH;delete props.ROAD_WIDTH;unknownFront=false;}
    if(testCase==='outside')fixture.bounds=[100.62,13.73,100.631,13.76];
    if(testCase==='unavailable')fixture={...fixture,status:'unavailable',message:'Synthetic unavailable road evidence',sources:[],roads:fc([]),zones:fc([])};
    await reload(retained);await needsInputs(unknownFront);
    assert.deepEqual((await saved()).options,retained.options,`${testCase} must preserve retained designs`);
    assert.deepEqual((await saved()).evidence,retained.evidence,`${testCase} must preserve user records`);
  }

  // Late data arrival must generate untouched concepts without a second user edit.
  fixture=ready();let release;responseGate=new Promise(resolve=>{release=resolve;});
  await reload({plot:plotA,frontageMode:'auto',roadWidthMode:'auto',scenario:{frontageEdge:2,roadWidth:22},options:[]},false);
  await needsInputs();assert.match(await page.locator('#official-site-evidence').innerText(),/Loading/);
  responseGate=null;release();await loaded();await waitRoad(0,10.37);assert.equal((await saved()).options.length,2);

  // Mode migration preserves historical explicit scenarios; corrupt values are safe manual modes.
  for(const modes of [{},{frontageMode:'corrupt',roadWidthMode:42}]){
    await reload({plot:plotA,...modes,scenario:{frontageEdge:2,roadWidth:7.5}});
    await waitRoad(2,7.5);assert.equal((await saved()).frontageMode,'manual');assert.equal((await saved()).roadWidthMode,'manual');
  }
  await page.locator('#clear').click();assert.equal((await saved()).frontageMode,'auto');assert.equal((await saved()).roadWidthMode,'auto');
  assert.equal((await saved()).plot.length,0);assert(await page.locator('#export').isDisabled());
  await page.locator('#frontage-mode').selectOption('manual');await page.locator('#road-width-mode').selectOption('manual');
  await page.locator('#draw').click();assert.equal((await saved()).frontageMode,'auto');assert.equal((await saved()).roadWidthMode,'auto');
  assert.deepEqual(errors,[]);
  console.log('Automatic road browser regression passed: real corner drags, independent pins, exact mapped evidence, unresolved-source clearing, delayed data generation, reload and mode migration.');
}finally{await browser?.close();await server?.close();}
