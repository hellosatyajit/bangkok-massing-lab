import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {createServer} from 'vite';
import {mkdir, readFile, writeFile} from 'node:fs/promises';
import {join} from 'node:path';

// Optional snapshots let the same harness measure the pre-change implementation
// without modifying the working tree. Put main.ts and engine.ts in that directory.
const baseline=process.env.PERF_BASELINE_DIR;
const output=process.env.PERF_OUTPUT_DIR;
const server=await createServer({
  server:{host:'127.0.0.1'},
  plugins:baseline?[{name:'performance-baseline',enforce:'pre',async load(id){
    if(['/src/main.ts','/src/engine.ts'].some(suffix=>id.endsWith(suffix)))return readFile(join(baseline,id.split('/').pop()),'utf8');
  }}]:[],
});
let browser;
try {
  await server.listen();
  browser=await chromium.launch();
  const page=await browser.newPage({viewport:{width:1440,height:1000}});
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.route('https://tiles.openfreemap.org/styles/liberty*',r=>r.fulfill({json:{version:8,sources:{},layers:[]}}));
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}`);
  await page.waitForFunction(()=>!document.querySelector('.official-status')?.textContent.includes('Loading'));
  await page.evaluate(async()=>{
    const entry=await(await fetch('/src/main.ts')).text();
    const mod=await import(entry.match(/from "([^\"]*maplibre-gl[^\"]*)"/)[1]);
    const lib=mod.default??mod;
    window.dragMarkers=[];
    window.sourceUpdates=[];
    const addTo=lib.Marker.prototype.addTo;
    lib.Marker.prototype.addTo=function(...args){window.dragMarkers.push(this);return addTo.apply(this,args);};
    const setData=lib.GeoJSONSource.prototype.setData;
    lib.GeoJSONSource.prototype.setData=function(data){
      window.sourceUpdates.push(this.id);
      window.studyMap=this.map;
      return setData.call(this,data);
    };
    const frame=window.requestAnimationFrame;
    window.previewWork=[];
    window.requestAnimationFrame=function(callback){
      return frame.call(window,time=>{
        const start=performance.now();callback(time);
        if(callback.toString().includes('Drag preview'))window.previewWork.push(performance.now()-start);
      });
    };
  });
  await page.locator('#demo').click();
  await page.waitForFunction(()=>window.studyMap?.loaded()&&!window.studyMap.isMoving()&&document.querySelectorAll('.footprint-vertex').length===4);
  const cdp=await page.context().newCDPSession(page);
  if(output){await cdp.send('Profiler.enable');await cdp.send('Profiler.start');}
  const result=await page.evaluate(async({baseline})=>{
    const engine=await import('/src/engine.ts');
    const demo=await import('/src/demo.ts');
    const timings={generate:[],plotDrag:[],footprintDrag:[],plotWork:[],footprintWork:[],commit:[]};
    const generated=[];
    for(let i=0;i<16;i++){
      const plot=demo.primaryPlot.map(p=>[...p]);plot[0][0]+=i*1e-7;
      const start=performance.now();const options=engine.generate(plot,demo.primaryScenario);
      if(i>=4)timings.generate.push(performance.now()-start);
      generated.push(options);
    }
    const saved=()=>JSON.parse(localStorage.getItem('bangkok-massing-v1'));
    const checks=[];
    for(const [kind,work,selector] of [['plotDrag','plotWork','.vertex:not(.footprint-vertex)'],['footprintDrag','footprintWork','.footprint-vertex']]){
      const marker=window.dragMarkers.findLast(m=>m.getElement()===document.querySelector(selector));
      const origin=marker.getLngLat(),before=JSON.stringify(saved());
      const inspector=document.querySelector('#checks .check');
      window.sourceUpdates=[];
      for(let i=0;i<24;i++){
        marker.setLngLat([origin.lng+(i+1)*1e-7,origin.lat]);
        const start=performance.now();marker.fire('drag');
        const synchronous=performance.now()-start;
        window.previewWork=[];
        await new Promise(requestAnimationFrame);
        if(i>=4){timings[kind].push(performance.now()-start);timings[work].push(synchronous+window.previewWork.reduce((a,b)=>a+b,0));}
      }
      if(!baseline){
        checks.push(JSON.stringify(saved())===before,document.querySelector('#checks .check')===inspector,
          document.querySelector('.results-panel').getAttribute('aria-busy')==='true',
          window.sourceUpdates.every(id=>(kind==='plotDrag'?['plot','outline']:['massing','floor-bands']).includes(id)));
      }
      const start=performance.now();marker.fire('dragend');timings.commit.push(performance.now()-start);
      const committed=saved();
      const point=kind==='plotDrag'?committed.plot[0]:committed.options[committed.selected].footprint[0];
      checks.push(point[0]===marker.getLngLat().lng,point[1]===marker.getLngLat().lat,
        !document.querySelector('.results-panel').hasAttribute('aria-busy'));
      if(kind==='footprintDrag')checks.push(committed.edited[committed.options[committed.selected].name]===true);
    }
    // A burst must collapse into one source upload per changed layer, and an
    // immediate release must cancel its queued preview rather than overwrite the commit.
    if(!baseline){
      const marker=window.dragMarkers.findLast(m=>m.getElement()===document.querySelector('.footprint-vertex'));
      window.sourceUpdates=[];
      for(let i=0;i<10;i++)marker.fire('drag');
      await new Promise(requestAnimationFrame);
      checks.push(window.sourceUpdates.length===2);
      marker.fire('drag');marker.fire('dragend');
      await new Promise(requestAnimationFrame);
      checks.push(!document.querySelector('.results-panel').hasAttribute('aria-busy'),!document.querySelector('#banner').textContent.includes('Drag preview'));
    }
    return {timings,generated,checks};
  },{baseline:Boolean(baseline)});
  assert(result.checks.every(Boolean),'Drag previews and final state must stay consistent');
  assert.deepEqual(errors,[],'Drag previews must not throw browser errors');
  if(output){
    const {profile}=await cdp.send('Profiler.stop');await mkdir(output,{recursive:true});
    await writeFile(join(output,`${process.env.PERF_LABEL||'current'}.json`),JSON.stringify({...result,profile}));
  }
  const median=values=>[...values].sort((a,b)=>a-b)[Math.floor(values.length/2)];
  console.log('Median milliseconds (headless Chromium, primary example, local map style):');
  console.log(Object.fromEntries(Object.entries(result.timings).map(([name,values])=>[name,Number(median(values).toFixed(2))])));
  console.log(baseline?'Baseline measured; final coordinates and persistence verified.':'Passed drag preview, persistence, final-coordinate, edited-footprint and frame-coalescing checks.');
} finally {await browser?.close();await server.close();}
