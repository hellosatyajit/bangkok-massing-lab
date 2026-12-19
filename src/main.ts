import * as maplibregl from 'maplibre-gl';
import type { GeoJSONSource, MapMouseEvent } from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import './style.css';
import {evidenceBinding,evidenceStatus,sanitizeEvidence,type EvidenceStore} from './evidence';
import {mountEvidencePanel,type EvidenceField} from './evidence-panel';
import {demoSite,ruleSource} from './sources';
import studyMethodText from '../research/pass-fail-evidence-spec.md?raw';
import {area,displayArea,edgeEnvelope,emptyProgram,evaluateScenario,generate,polygon,roadInset,validatePlot,type EvidenceChoice,type Option,type Point,type Program,type Quantity,type Scenario,type Use} from './engine';

type State={evidence:EvidenceStore;plot:Point[];options:Option[];edited:Record<string,boolean>;selected:number;use:Use;scenario:Scenario;programsByUse:Record<Use,Record<string,Program>>;draw:boolean;error:string|null};
const initialScenario:Scenario={frontageEdge:0,roadWidth:8,otherClearance:3,openGround:false,officeAllFloors:true,roadNetwork:'unknown',station:'unknown'};
const initial:State={evidence:{},plot:[],options:[],edited:{},selected:0,use:'residential',scenario:initialScenario,programsByUse:{residential:{},office:{}},draw:false,error:null};
let state:State={...initial};
try { const saved=localStorage.getItem('bangkok-massing-v1'); if(saved){const loaded=JSON.parse(saved);state={...initial,...loaded,scenario:{...initialScenario,...(loaded.scenario||{roadWidth:loaded.roadWidth})}};if(!Object.prototype.hasOwnProperty.call(loaded,'edited')&&Array.isArray(loaded.options))state.edited=Object.fromEntries(loaded.options.map((o:Option)=>[o.name,true]));} } catch { /* Storage can be unavailable; the study remains editable. */ }
state.evidence=sanitizeEvidence(state.evidence);
if(!Array.isArray(state.plot)||state.plot.some(p=>!Array.isArray(p)||p.length!==2||p.some(n=>typeof n!=='number'||!Number.isFinite(n))))state.plot=[];
if(!['office','residential'].includes(state.use))state.use='residential';
state.selected=Math.max(0,Math.floor(Number(state.selected)||0));
if(!state.edited||typeof state.edited!=='object'||Array.isArray(state.edited))state.edited={};
if(!Array.isArray(state.options))state.options=[];
// Keep intentional blank inputs distinct from invalid browser number entries.
const finiteQuantity=(value:unknown):Quantity=>value==null?null:typeof value==='number'&&Number.isFinite(value)?value:'invalid';
const cleanProgram=(raw:unknown):Program=>Object.fromEntries(Object.keys(emptyProgram()).map(key=>[key,finiteQuantity((raw as Record<string,unknown>|null)?.[key])])) as Program;
state.options=state.options.filter(option=>option&&typeof option.name==='string'&&Array.isArray(option.footprint)&&option.footprint.every(p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)));
state.options.forEach(option=>{option.floorHeight=Math.max(2.5,Math.min(5,Number(option.floorHeight)||3.2));option.floors=Math.max(1,Math.min(20,Math.round(option.floors)||1));option.program=cleanProgram(option.program);});
state.programsByUse={residential:Object.fromEntries(Object.entries(state.programsByUse?.residential||{}).map(([name,value])=>[name,cleanProgram(value)])),office:Object.fromEntries(Object.entries(state.programsByUse?.office||{}).map(([name,value])=>[name,cleanProgram(value)]))};
state.scenario.frontageEdge=Math.max(0,Math.floor(Number(state.scenario.frontageEdge)||0));
state.scenario.roadWidth=Math.max(3,Math.min(24,Number(state.scenario.roadWidth)||8));
state.scenario.otherClearance=Math.max(0,Math.min(10,Number(state.scenario.otherClearance)||0));
state.scenario.openGround=state.scenario.openGround===true;
state.scenario.officeAllFloors=state.scenario.officeAllFloors!==false;
for(const field of ['roadNetwork','station'] as const)if(!['yes','no','unknown'].includes(state.scenario[field]))state.scenario[field]='unknown';
state.draw=false;
const app=document.querySelector<HTMLDivElement>('#app')!;
app.innerHTML=`<header><div><small>GENERAL MACHINES / FEASIBILITY STUDY</small><h1>Bangkok Massing Lab</h1></div><span class="tag">ย.5 · R5 study</span></header>
<main><aside class="sidebar"><section class="hero"><div class="eyebrow">01 / SITE</div><h2>What could fit here?</h2><p>Draw a plot on the map. Explore building shapes and see how each number is derived.</p><button id="demo">Explore demo area</button><p id="demo-description"></p><div id="demo-links"></div></section>
<section><div class="section-title"><h3>Plot &amp; access</h3><button id="draw">Draw plot</button></div><p class="hint">Click corners on the map, then finish. Drag a corner to adjust the plot.</p><div class="actions"><button id="finish">Finish plot</button><button id="undo">Undo corner</button><button id="clear">Clear</button></div>
<label>Building use<select id="use"><option value="residential">Collective residential</option><option value="office">Ordinary office · conditional</option></select></label>
<label>Assumed road width <span id="road-value"></span><input id="road" type="range" min="3" max="24" step="0.5"></label><p class="note">Road width is an exploration input, not verified right of way.</p></section>
<section><div class="eyebrow">SCENARIO / SITE</div><h3>Declared assumptions</h3><p class="note">Choose the frontage segment. Road width sets its study clearance; other edges use the clearance below. These are editable assumptions, not certified setbacks.</p><label>Frontage edge<select id="frontage"></select></label><label>Other-edge clearance, m<input id="other-clearance" type="number" min="0" max="10" step="0.5"></label><label class="check-label"><input id="open-ground" type="checkbox">All unbuilt ground is uncovered qualifying open area</label><p class="note">Fallback only when measured OSR or BMA open area is blank. Use only if all unbuilt ground qualifies.</p><label class="check-label"><input id="office-all-floors" type="checkbox">All shown floor area operates as office</label><p class="note">A measured office operating area entered below overrides this assumption.</p><label>Public road and §36 network conditions<select id="road-network"><option value="unknown">Unknown</option><option value="yes">Assume yes</option><option value="no">Assume no</option></select></label><label>Eligible station within 500 m of platform<select id="station"><option value="unknown">Unknown</option><option value="yes">Assume yes</option><option value="no">Assume no</option></select></label></section>
<section id="summary"></section><section id="concepts"></section><section id="checks"></section><section id="evidence"></section><section><button id="export" disabled>Export study</button><p id="persistence-status" class="note" role="status"></p></section>
<section class="sources"><h3>Basis &amp; limits</h3><p>2013 Bangkok plan with 2026 amendment; BMA building ordinance. Scenario Pass/Fail depends on supplied plot, road and design assumptions. Title boundary, zone, road status, legal setbacks, parking layout and approval remain unverified.</p><a href="https://ratchakitcha.soc.go.th/documents/108120.pdf" target="_blank" rel="noopener">2026 plan amendment ↗</a><a href="https://webportal.bangkok.go.th/public/user_files_editor/75/basic_info/Laws/03_Yota/Legis_Building_2544.pdf" target="_blank" rel="noopener">BMA building ordinance ↗</a></section></aside>
<div class="map-wrap"><div id="map"></div><div id="context-status" class="context-status" role="status" aria-live="polite">OpenFreeMap context loading · tile heights unverified</div><div class="map-banner" id="banner">Choose Draw plot to begin</div><div class="map-key"><span class="key parcel"></span>Plot <span class="key front"></span>Assumed frontage <span class="key envelope"></span>Scenario envelope <span class="key mass"></span>Selected concept</div><div class="attribution">© OpenStreetMap contributors · OpenFreeMap</div></div></main>`;
const q=<T extends HTMLElement>(id:string)=>document.getElementById(id) as T;
const escapeHtml=(value:unknown)=>String(value).replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]!));
let map:maplibregl.Map|undefined;
let contextError=false;
let unscopedContextError=false;
const failedContextTiles=new Set<string>();
const contextTileKey=(event:unknown):string|undefined=>{
  const data=event as {sourceId?:string;tile?:{tileID?:{key?:string|number}}};
  return data.sourceId&&data.tile?.tileID?.key!==undefined?`${data.sourceId}:${data.tile.tileID.key}`:undefined;
};
try {
  map=new maplibregl.Map({container:'map',style:'https://tiles.openfreemap.org/styles/liberty',center:demoSite.center,zoom:17.7,pitch:55,bearing:-15,attributionControl:false});
  map.addControl(new maplibregl.NavigationControl(),'top-right');
} catch { contextError=true;unscopedContextError=true; }
function updateContext(){
  const output=q<HTMLElement>('context-status');
  if(!map){output.textContent='OpenFreeMap context error / unavailable · tile heights unverified';return;}
  if(!map.isStyleLoaded()){output.textContent=contextError?'OpenFreeMap context error / unavailable · tile heights unverified':'OpenFreeMap context loading · tile heights unverified';return;}
  try {
    const layers=map.getStyle().layers.filter(layer=>'source' in layer&&layer.source==='openmaptiles'&&['building','transportation'].includes(('source-layer' in layer?layer['source-layer']:'')||''));
    const buildings=new Set<string>(),roads=new Set<string>();
    const seenIds=new Set<string>(),seenGeometry=new Set<string>();
    for(const feature of map.queryRenderedFeatures({layers:layers.map(layer=>layer.id)})){
      const sourceLayer=feature.sourceLayer;
      if(sourceLayer==='transportation'&&['rail','transit','ferry','aerialway'].includes(String(feature.properties?.class)))continue;
      const id=feature.id!==undefined?`${feature.source}:${sourceLayer}:${feature.id}`:undefined;
      const geometry=`${sourceLayer}:${JSON.stringify(feature.geometry)}`;
      if((id&&seenIds.has(id))||seenGeometry.has(geometry))continue;
      if(id)seenIds.add(id);seenGeometry.add(geometry);
      (sourceLayer==='building'?buildings:roads).add(id??geometry);
    }
    output.textContent=`Rendered OpenFreeMap context: ${buildings.size} building features · ${roads.size} road features${!buildings.size||!roads.size?' · missing context in this view':''}${!map.areTilesLoaded()?' · loading':''}${contextError?' · some map resources failed; coverage may be partial':''}. Tile heights unverified; counts cover visible tiles only.`;
  } catch {output.textContent='OpenFreeMap context error / unavailable · tile heights unverified';}
}
map?.on('error',event=>{const key=contextTileKey(event);if(key)failedContextTiles.add(key);else unscopedContextError=true;contextError=true;updateContext()});
map?.on('sourcedata',event=>{if(event.tile?.state==='loaded'){const key=contextTileKey(event);if(key)failedContextTiles.delete(key);contextError=unscopedContextError||failedContextTiles.size>0;updateContext()}});
map?.on('idle',updateContext);
map?.on('moveend',updateContext);
q<HTMLElement>('demo-description').textContent=demoSite.description+' Explore the context, then draw your own plot.';
for(const source of demoSite.sources){const link=document.createElement('a');link.href=source.url;link.textContent=source.label;link.target='_blank';link.rel='noopener noreferrer';q<HTMLElement>('demo-links').append(link);}
const evidencePanel=mountEvidencePanel(q<HTMLElement>('evidence'),(key,record)=>{if(record)state.evidence[key]=record;else delete state.evidence[key];sync(false)});
const programLabels:Record<keyof Program,string>={osrOpenArea:'Measured qualifying OSR open area',bmaOpenArea:'Measured qualifying BMA open area',plantingArea:'Permeable planted area',officeOperatingArea:'Office operating area',officeWorkArea:'Office working-room area',residentialUnits:'Residential units',largeUnits:'Units ≥60 m²',usableArea:'EIA usable area',parkingSpaces:'Proposed parking spaces'};
const siteKeys=new Set(['plot','zoning','roadWidth','roadNetwork','station','otherClearance']);
const conceptId=(name:string)=>Array.from(name).map(char=>char.codePointAt(0)!.toString(16)).join('-');
const fieldKey=(key:string,option:Option)=>siteKeys.has(key)?`site:${key}`:`${state.use}:${conceptId(option.name)}:${key}`;
function evidenceFields(option?:Option):EvidenceField[]{
  const fields:EvidenceField[]=[];
  const add=(key:string,label:string,value:unknown,binding:unknown)=>fields.push({key,label,value:typeof value==='string'?value:JSON.stringify(value),binding:evidenceBinding(binding)});
  add('site:plot','Site · drawn plot',state.plot,{plot:state.plot});
  add('site:zoning','Site · assumed R5 zoning','R5 assumption; containment and overlays unverified',{plot:state.plot,zoning:'R5'});
  for(const key of ['roadWidth','roadNetwork','station','otherClearance'] as const)add(`site:${key}`,`Site · ${key}`,state.scenario[key],{plot:state.plot,frontage:state.scenario.frontageEdge,value:state.scenario[key]});
  if(option){
    const identity={plot:state.plot,use:state.use,name:option.name,footprint:option.footprint,floors:option.floors,floorHeight:option.floorHeight,height:option.floors*option.floorHeight};
    add(fieldKey('floorPlan',option),`${option.name} · floor plan`,`${option.floors} repeated floors`,{...identity,option});
    add(fieldKey('height',option),`${option.name} · height`,`${option.floors*option.floorHeight} m`,identity);
    for(const key of Object.keys(emptyProgram()) as (keyof Program)[]){
      const value=option.program?.[key]??null;
      add(fieldKey(key,option),`${option.name} · ${programLabels[key]}`,value??'Not entered',{...identity,value,...(['osrOpenArea','bmaOpenArea'].includes(key)?{openGround:state.scenario.openGround}:{}),...(key==='officeOperatingArea'?{officeAllFloors:state.scenario.officeAllFloors}:{})});
    }
  }
  return fields;
}
function evidenceSummary(inputs:string[],option:Option):string{
  const fields=evidenceFields(option);
  const counts:Record<string,number>={missing:0,assumed:0,stale:0,incomplete:0,'source-recorded':0};
  for(const key of new Set(inputs)){
    const field=fields.find(field=>field.key===fieldKey(key,option));
    const record=field?state.evidence[field.key]:undefined;
    const status=field&&record&&record.binding!==field.binding?'stale':evidenceStatus(record,field?.binding??'');
    counts[status]++;
  }
  return Object.entries(counts).map(([status,count])=>`${count} ${status}`).join(' · ');
}
const empty={type:'FeatureCollection',features:[]} as GeoJSON.FeatureCollection;
const fc=(rings:Point[][]):GeoJSON.FeatureCollection=>({type:'FeatureCollection',features:rings.map((ring,i)=>({...polygon(ring),properties:{id:i}}))});
function setSource(id:string,data:GeoJSON.FeatureCollection){(map?.getSource(id) as GeoJSONSource|undefined)?.setData(data);}
const numericInput=(field:keyof Program,label:string,value:Quantity|undefined,step='1')=>`<label>${label}<input data-program="${field}" type="number" min="0" step="${step}" value="${typeof value==='number'?value:''}" ${value==='invalid'?'aria-invalid="true"':''} placeholder="Enter value">${value==='invalid'?`<span role="alert">Invalid numeric input. Enter a finite number or clear this field.</span><button type="button" data-clear-program="${field}">Clear invalid input</button>`:''}</label>`;
function sync(regenerate:'all'|'untouched'|false=false,preserveMarkers=false){
  state.error=state.plot.length>=3?validatePlot(state.plot):null;
  if(state.plot.length) state.scenario.frontageEdge=Math.min(state.scenario.frontageEdge,state.plot.length-1);
  if(regenerate && state.plot.length>=3 && !state.error){
    if(regenerate==='untouched') state.programsByUse[state.use]={...state.programsByUse[state.use],...Object.fromEntries(state.options.map(o=>[o.name,o.program||emptyProgram()]))};
    const selectedName=state.options[state.selected]?.name;
    const generated=generate(state.plot,state.scenario,state.use);
    if(regenerate==='all'){
      state.options=generated.map(o=>({...o,program:state.programsByUse[state.use][o.name]||emptyProgram()}));
      state.edited={};
    }else{
      const editedOptions=state.options.filter(o=>state.edited[o.name]);
      state.options=[...generated.map(o=>editedOptions.find(edited=>edited.name===o.name)||{...o,program:state.options.find(old=>old.name===o.name)?.program||state.programsByUse[state.use][o.name]||emptyProgram()}),...editedOptions.filter(o=>!generated.some(g=>g.name===o.name))];
    }
    const selectedIndex=state.options.findIndex(o=>o.name===selectedName);
    if(selectedIndex>=0)state.selected=selectedIndex;
  }
  if(state.selected>=state.options.length) state.selected=0;
  try {localStorage.setItem('bangkok-massing-v1',JSON.stringify({...state,draw:false}));q<HTMLElement>('persistence-status').textContent='Saved in this browser. Export a study to keep a portable record.';} catch {q<HTMLElement>('persistence-status').textContent='Browser storage unavailable. Export to keep this study.';}
  const valid=state.plot.length>=3&&!state.error;
  const env=valid?edgeEnvelope(state.plot,state.scenario):[];
  const front=valid?[state.plot[state.scenario.frontageEdge],state.plot[(state.scenario.frontageEdge+1)%state.plot.length]]:[];
  if(map?.getSource('plot')){
    setSource('plot',valid?fc([state.plot]):empty);
    setSource('outline',state.plot.length>=2?{type:'FeatureCollection',features:[{type:'Feature',properties:{},geometry:{type:'LineString',coordinates:[...state.plot,...(valid?[state.plot[0]]:[])]}}]}:empty);
    setSource('envelope',fc(env));
    setSource('frontage',front.length?{type:'FeatureCollection',features:[{type:'Feature',properties:{},geometry:{type:'LineString',coordinates:front}}]}:empty);
    setSource('massing',valid&&state.options[state.selected]?fc([state.options[state.selected].footprint]):empty);
    const floor=state.options[state.selected];
    map?.setPaintProperty('massing-extrusion','fill-extrusion-height',floor?floor.floors*floor.floorHeight:0);
  }
  if(!preserveMarkers){
    for(const marker of markers) marker.remove();markers=[];
    if(map?.getSource('plot')) state.plot.forEach((p,i)=>{const el=document.createElement('button');el.className='vertex';el.title=`Drag plot corner ${i+1}`;const marker=new maplibregl.Marker({element:el,draggable:true}).setLngLat(p).addTo(map!);marker.on('drag',()=>{state.plot[i]=[marker.getLngLat().lng,marker.getLngLat().lat];sync('untouched',true)});marker.on('dragend',()=>{state.plot[i]=[marker.getLngLat().lng,marker.getLngLat().lat];sync('untouched')});markers.push(marker);});
    if(map?.getSource('plot')&&valid&&state.options[state.selected]) state.options[state.selected].footprint.forEach((p,i)=>{const el=document.createElement('button');el.className='vertex footprint-vertex';el.title=`Drag concept corner ${i+1}`;const marker=new maplibregl.Marker({element:el,draggable:true}).setLngLat(p).addTo(map!);marker.on('drag',()=>{state.options[state.selected].footprint[i]=[marker.getLngLat().lng,marker.getLngLat().lat];sync(false,true)});marker.on('dragend',()=>{state.options[state.selected].footprint[i]=[marker.getLngLat().lng,marker.getLngLat().lat];state.edited={...state.edited,[state.options[state.selected].name]:true};sync(false)});markers.push(marker);});
  }else {
    const footprint=valid?state.options[state.selected]?.footprint:undefined;
    markers.slice(state.plot.length).forEach((marker,i)=>{marker.getElement().style.display=footprint?'':'none';if(regenerate==='untouched'&&footprint?.[i])marker.setLngLat(footprint[i]);});
  }
  q<HTMLElement>('banner').textContent=state.error|| (state.draw?'Click map to place corners':valid?'Scenario massing · legal site facts need verification':'Choose Draw plot to begin');
  q<HTMLElement>('road-value').textContent=`${state.scenario.roadWidth.toFixed(1)} m`;
  q<HTMLInputElement>('road').value=String(state.scenario.roadWidth);q<HTMLSelectElement>('use').value=state.use;
  q<HTMLSelectElement>('frontage').innerHTML=state.plot.map((_,i)=>`<option value="${i}">Edge ${i+1} · corner ${i+1} → ${(i+1)%state.plot.length+1}</option>`).join('')||'<option value="0">Draw a plot first</option>';
  q<HTMLSelectElement>('frontage').value=String(state.scenario.frontageEdge);
  q<HTMLSelectElement>('frontage').disabled=!valid;
  q<HTMLInputElement>('other-clearance').value=String(state.scenario.otherClearance);
  q<HTMLInputElement>('open-ground').checked=state.scenario.openGround;
  const officeAllFloors=q<HTMLInputElement>('office-all-floors');
  officeAllFloors.checked=state.scenario.officeAllFloors;
  officeAllFloors.parentElement!.style.display=state.use==='office'?'flex':'none';
  (officeAllFloors.parentElement!.nextElementSibling as HTMLElement).style.display=state.use==='office'?'':'none';
  q<HTMLSelectElement>('road-network').value=state.scenario.roadNetwork;
  q<HTMLSelectElement>('station').value=state.scenario.station;
  q<HTMLElement>('summary').innerHTML=valid?`<div class="eyebrow">02 / CAPACITY</div><div class="metric"><strong>${Math.round(area(state.plot)).toLocaleString()}</strong><span>m² plot area</span></div><p class="note">Frontage clearance ${roadInset(state.scenario.roadWidth).toFixed(1)} m; other edges ${state.scenario.otherClearance.toFixed(1)} m. The drawn boundary and clearances are scenario inputs.</p>`:'<div class="eyebrow">02 / CAPACITY</div><p class="empty">Draw a valid plot to calculate capacity.</p>';
  const current=state.options[state.selected];
  const program=current?.program||emptyProgram();
  q<HTMLElement>('concepts').innerHTML=valid?`<div class="section-title"><h3>${state.options.length===1?'One concept':state.options.length===0?'Concepts':'Two concepts'}</h3><button id="regenerate">Regenerate</button></div><p class="hint">Drag orange corners to edit the selected footprint. Failing edits remain visible.</p>${state.options.length?state.options.map((o,i)=>`<button class="concept ${i===state.selected?'active':''}" data-index="${i}"><span>${escapeHtml(o.name)}</span><strong>${validatePlot(o.footprint)?'Invalid footprint':`${o.floors} floors · ${displayArea(area(o.footprint)*o.floors)} m²`}</strong></button>`).join(''):'<p class="empty">No footprint fits the scenario envelope. Try a larger plot or smaller clearances.</p>'}${current?`<label>Floors <input id="floors" type="number" min="1" max="20" value="${current.floors}"></label><label>Floor height, m <input id="floor-height" type="number" min="2.5" max="5" step="0.1" value="${current.floorHeight}"></label><div class="program"><div class="eyebrow">DESIGN INPUTS / SELECTED CONCEPT</div><p class="note">Enter areas and counts from your proposed plan. Blank fields remain unverified except office operating area when the all-floors assumption is on. Values belong to this concept.</p>${numericInput('osrOpenArea','Measured qualifying OSR open area, m²',program.osrOpenArea,'0.1')}${numericInput('bmaOpenArea','Measured qualifying BMA open area, m²',program.bmaOpenArea,'0.1')}${numericInput('plantingArea','Permeable planted area, m²',program.plantingArea,'0.1')}${state.use==='office'?`${numericInput('officeOperatingArea','Office operating area, m² (blank uses floor total)',program.officeOperatingArea,'0.1')}${numericInput('officeWorkArea','Office working-room area, m²',program.officeWorkArea,'0.1')}`:`${numericInput('residentialUnits','Total residential units',program.residentialUnits)}${numericInput('largeUnits','Units ≥60 m²',program.largeUnits)}${numericInput('usableArea','EIA usable area, m²',program.usableArea,'0.1')}`}${numericInput('parkingSpaces','Proposed parking spaces',program.parkingSpaces)}</div>`:''}`:'';
  evidencePanel.update(evidenceFields(current),state.evidence);
  q<HTMLButtonElement>('export').disabled=!valid;
  const selected=valid?state.options[state.selected]:null;
  q<HTMLElement>('checks').innerHTML=selected?`<div class="eyebrow">03 / CHECKLIST</div><h3>Scenario evaluation</h3><p class="note">Pass/Fail is conditional on the drawn plot and declared inputs. The legal site-evidence row remains unverified. Source-recorded metadata is not authenticated or legal verification.</p>${evaluateScenario(state.plot,selected,state.use,state.scenario).map(c=>`<div class="check"><div><div class="check-heading"><b>${escapeHtml(c.name)}</b><span class="check-state"><span class="dot ${c.state}" aria-hidden="true"></span>${c.state==='conditional'?'Needs verification':c.state==='pass'?'Scenario pass':c.state==='fail'?'Fail':c.state==='scope'?'Outside scope':'Classification'}</span></div><small>${escapeHtml(c.detail)}</small><a class="rule-source" href="${escapeHtml(ruleSource(c.name).url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(ruleSource(c.name).label)} ↗</a><small class="evidence-counts">Evidence: ${escapeHtml(evidenceSummary(ruleSource(c.name).inputs,selected))}</small></div><strong>${escapeHtml(c.value)}</strong></div>`).join('')}${validatePlot(selected.footprint)?'':`<div class="ledger"><b>Floor ledger</b><span>${selected.floors} × ${Math.round(area(selected.footprint)).toLocaleString()} m² ≈ ${displayArea(selected.floors*area(selected.footprint))} m²</span></div>`}`:'';
  q<HTMLElement>('regenerate')?.addEventListener('click',()=>{state.programsByUse[state.use]={...state.programsByUse[state.use],...Object.fromEntries(state.options.map(o=>[o.name,o.program||emptyProgram()]))};sync('all')});
  document.querySelectorAll<HTMLButtonElement>('.concept').forEach(b=>b.onclick=()=>{state.selected=Number(b.dataset.index);sync(false)});
  q<HTMLInputElement>('floors')?.addEventListener('change',e=>{if(selected){selected.floors=Math.max(1,Math.min(20,Math.round(Number((e.target as HTMLInputElement).value))||1));state.edited={...state.edited,[selected.name]:true};sync(false)}});
  q<HTMLInputElement>('floor-height')?.addEventListener('change',e=>{if(selected){selected.floorHeight=Math.round(Math.max(2.5,Math.min(5,Number((e.target as HTMLInputElement).value)||3.2))*10)/10;state.edited={...state.edited,[selected.name]:true};sync(false)}});
  document.querySelectorAll<HTMLInputElement>('[data-program]').forEach(input=>input.addEventListener('change',()=>{
    if(!selected)return;
    const field=input.dataset.program as keyof Program;
    const value=input.validity.badInput?'invalid':input.value.trim()===''?null:finiteQuantity(Number(input.value));
    selected.program={...emptyProgram(),...selected.program,[field]:value};
    state.programsByUse[state.use][selected.name]=selected.program;
    sync(false);
  }));
  document.querySelectorAll<HTMLButtonElement>('[data-clear-program]').forEach(button=>button.onclick=()=>{
    if(!selected)return;
    selected.program={...emptyProgram(),...selected.program,[button.dataset.clearProgram as keyof Program]:null};
    state.programsByUse[state.use][selected.name]=selected.program;
    sync(false);
  });
}
let markers:maplibregl.Marker[]=[];
map?.on('load',()=>{
  map?.addSource('plot',{type:'geojson',data:empty});map?.addSource('outline',{type:'geojson',data:empty});map?.addSource('frontage',{type:'geojson',data:empty});map?.addSource('envelope',{type:'geojson',data:empty});map?.addSource('massing',{type:'geojson',data:empty});
  map?.addLayer({id:'plot-fill',type:'fill',source:'plot',paint:{'fill-color':'#dcebdc','fill-opacity':0.42}});
  map?.addLayer({id:'envelope-fill',type:'fill',source:'envelope',paint:{'fill-color':'#4b9c83','fill-opacity':0.32}});
  map?.addLayer({id:'massing-extrusion',type:'fill-extrusion',source:'massing',paint:{'fill-extrusion-color':'#0c6558','fill-extrusion-opacity':0.85,'fill-extrusion-height':0}});
  map?.addLayer({id:'plot-line',type:'line',source:'outline',paint:{'line-color':'#075a4d','line-width':3,'line-dasharray':[2,1]}});
  map?.addLayer({id:'frontage-line',type:'line',source:'frontage',paint:{'line-color':'#d27827','line-width':6}});
  sync(false);
});
map?.on('click',(e:MapMouseEvent)=>{if(!state.draw)return;state.plot.push([e.lngLat.lng,e.lngLat.lat]);sync(false)});
q<HTMLButtonElement>('draw').onclick=()=>{state.draw=true;state.plot=[];state.options=[];state.edited={};state.programsByUse={residential:{},office:{}};state.scenario={...initialScenario};sync(false)};
q<HTMLButtonElement>('finish').onclick=()=>{const wasDrawing=state.draw;state.draw=false;if(!validatePlot(state.plot))sync(wasDrawing||state.options.length===0?'all':false);else sync(false)};
q<HTMLButtonElement>('undo').onclick=()=>{state.plot.pop();sync(state.draw?false:'untouched')};
q<HTMLButtonElement>('clear').onclick=()=>{state={...initial,evidence:state.evidence,scenario:{...initialScenario},programsByUse:{residential:{},office:{}},edited:{}};sync(false)};
q<HTMLSelectElement>('use').onchange=e=>{state.programsByUse[state.use]={...state.programsByUse[state.use],...Object.fromEntries(state.options.map(o=>[o.name,o.program||emptyProgram()]))};state.use=(e.target as HTMLSelectElement).value as Use;sync('all')};
q<HTMLInputElement>('road').oninput=e=>{state.scenario.roadWidth=Number((e.target as HTMLInputElement).value);sync('untouched')};
q<HTMLSelectElement>('frontage').onchange=e=>{state.scenario.frontageEdge=Number((e.target as HTMLSelectElement).value);sync('untouched')};
q<HTMLInputElement>('other-clearance').onchange=e=>{state.scenario.otherClearance=Math.max(0,Math.min(10,Number((e.target as HTMLInputElement).value)||0));sync('untouched')};
q<HTMLInputElement>('open-ground').onchange=e=>{state.scenario.openGround=(e.target as HTMLInputElement).checked;sync(false)};
q<HTMLInputElement>('office-all-floors').onchange=e=>{state.scenario.officeAllFloors=(e.target as HTMLInputElement).checked;sync(false)};
q<HTMLSelectElement>('road-network').onchange=e=>{state.scenario.roadNetwork=(e.target as HTMLSelectElement).value as EvidenceChoice;sync(false)};
q<HTMLSelectElement>('station').onchange=e=>{state.scenario.station=(e.target as HTMLSelectElement).value as EvidenceChoice;sync(false)};

q<HTMLButtonElement>('demo').onclick=()=>map?.flyTo({center:demoSite.center,zoom:17.7,pitch:55,bearing:-15});
q<HTMLButtonElement>('export').onclick=()=>{
  if(validatePlot(state.plot))return;
  const concepts=state.options.map(option=>({...option,checks:evaluateScenario(state.plot,option,state.use,state.scenario).map(check=>{const source=ruleSource(check.name);return {...check,source:{...source,url:new URL(source.url,window.location.href).href},evidenceSummary:evidenceSummary(source.inputs,option)};})}));
  const report={schemaVersion:1,timestamp:new Date().toISOString(),plot:state.plot,use:state.use,scenario:state.scenario,selectedConcept:state.selected,concepts,programs:state.programsByUse,evidence:state.evidence,currentEvidenceFields:state.options.map(option=>({concept:option.name,fields:evidenceFields(option)})),sources:[...demoSite.sources,...Array.from(new Map(concepts.flatMap(option=>option.checks.map(check=>[check.source.url,check.source] as const))).values())],studyMethod:{document:'research/pass-fail-evidence-spec.md',text:studyMethodText},limits:['Scenario screening only; no legal approval or authenticated evidence.','Drawn plots are not surveyed title boundaries; R5 containment and overlays require verification.','Source-recorded means metadata supplied, not source authentication or legal verification.','OpenFreeMap context covers rendered features only; tile heights are unverified.','Repeated floor plates and declared heights are study assumptions; legal area, height, setbacks, access, parking layout and applicable authority review remain necessary.']};
  const url=URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:'application/json'}));
  const link=document.createElement('a');link.href=url;link.download=`bangkok-massing-study-${new Date().toISOString().slice(0,10)}.json`;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
};
sync(false);
updateContext();
