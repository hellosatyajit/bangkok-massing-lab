import * as maplibregl from 'maplibre-gl';
import type { GeoJSONSource, MapMouseEvent } from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import './style.css';
import {area,displayArea,edgeEnvelope,emptyProgram,evaluateScenario,generate,polygon,roadInset,validatePlot,type EvidenceChoice,type Option,type Point,type Program,type Scenario,type Use} from './engine';

type State={plot:Point[];options:Option[];edited:Record<string,boolean>;selected:number;use:Use;scenario:Scenario;programsByUse:Record<Use,Record<string,Program>>;draw:boolean;error:string|null};
const initialScenario:Scenario={frontageEdge:0,roadWidth:8,otherClearance:3,openGround:false,officeAllFloors:true,roadNetwork:'unknown',station:'unknown'};
const initial:State={plot:[],options:[],edited:{},selected:0,use:'residential',scenario:initialScenario,programsByUse:{residential:{},office:{}},draw:false,error:null};
let state:State={...initial};
try { const saved=localStorage.getItem('bangkok-massing-v1'); if(saved){const loaded=JSON.parse(saved);state={...initial,...loaded,scenario:{...initialScenario,...(loaded.scenario||{roadWidth:loaded.roadWidth})}};if(!Object.prototype.hasOwnProperty.call(loaded,'edited')&&Array.isArray(loaded.options))state.edited=Object.fromEntries(loaded.options.map((o:Option)=>[o.name,true]));} } catch { localStorage.removeItem('bangkok-massing-v1'); }
if(!state.edited||typeof state.edited!=='object'||Array.isArray(state.edited))state.edited={};
if(!Array.isArray(state.options))state.options=[];
const nonnegative=(value:unknown):number|null=>typeof value==='number'&&Number.isFinite(value)&&value>=0?value:null;
const cleanProgram=(raw:unknown):Program=>Object.fromEntries(Object.keys(emptyProgram()).map(key=>[key,nonnegative((raw as Record<string,unknown>|null)?.[key])])) as Program;
state.options.forEach(option=>{option.floors=Math.max(1,Math.min(20,Math.round(option.floors)||1));option.program=cleanProgram(option.program);});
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
<main><aside class="sidebar"><section class="hero"><div class="eyebrow">01 / SITE</div><h2>What could fit here?</h2><p>Draw a plot on the map. Explore building shapes and see how each number is derived.</p></section>
<section><div class="section-title"><h3>Plot &amp; access</h3><button id="draw">Draw plot</button></div><p class="hint">Click corners on the map, then finish. Drag a corner to adjust the plot.</p><div class="actions"><button id="finish">Finish plot</button><button id="undo">Undo corner</button><button id="clear">Clear</button></div>
<label>Building use<select id="use"><option value="residential">Collective residential</option><option value="office">Ordinary office · conditional</option></select></label>
<label>Assumed road width <span id="road-value"></span><input id="road" type="range" min="3" max="24" step="0.5"></label><p class="note">Road width is an exploration input, not verified right of way.</p></section>
<section><div class="eyebrow">SCENARIO / SITE</div><h3>Declared assumptions</h3><p class="note">Choose the frontage segment. Road width sets its study clearance; other edges use the clearance below. These are editable assumptions, not certified setbacks.</p><label>Frontage edge<select id="frontage"></select></label><label>Other-edge clearance, m<input id="other-clearance" type="number" min="0" max="10" step="0.5"></label><label class="check-label"><input id="open-ground" type="checkbox">All unbuilt ground is uncovered qualifying open area</label><p class="note">Use only if the ground layout has no covered or disqualifying area outside the footprint.</p><label class="check-label"><input id="office-all-floors" type="checkbox">All shown floor area operates as office</label><p class="note">A measured office operating area entered below overrides this assumption.</p><label>Public road and §36 network conditions<select id="road-network"><option value="unknown">Unknown</option><option value="yes">Assume yes</option><option value="no">Assume no</option></select></label><label>Eligible station within 500 m of platform<select id="station"><option value="unknown">Unknown</option><option value="yes">Assume yes</option><option value="no">Assume no</option></select></label></section>
<section id="summary"></section><section id="concepts"></section><section id="checks"></section>
<section class="sources"><h3>Basis &amp; limits</h3><p>2013 Bangkok plan with 2026 amendment; BMA building ordinance. Scenario Pass/Fail depends on supplied plot, road and design assumptions. Title boundary, zone, road status, legal setbacks, parking layout and approval remain unverified.</p><a href="https://ratchakitcha.soc.go.th/documents/108120.pdf" target="_blank" rel="noopener">2026 plan amendment ↗</a><a href="https://webportal.bangkok.go.th/public/user_files_editor/75/basic_info/Laws/03_Yota/Legis_Building_2544.pdf" target="_blank" rel="noopener">BMA building ordinance ↗</a></section></aside>
<div class="map-wrap"><div id="map"></div><div class="map-banner" id="banner">Choose Draw plot to begin</div><div class="map-key"><span class="key parcel"></span>Plot <span class="key front"></span>Assumed frontage <span class="key envelope"></span>Scenario envelope <span class="key mass"></span>Selected concept</div><div class="attribution">© OpenStreetMap contributors · OpenFreeMap</div></div></main>`;
const q=<T extends HTMLElement>(id:string)=>document.getElementById(id) as T;
const map=new maplibregl.Map({container:'map',style:'https://tiles.openfreemap.org/styles/liberty',center:[100.6374,13.7453],zoom:17.7,pitch:55,bearing:-15,attributionControl:false});
map.on('error',()=>{if(!map.getSource('plot'))q<HTMLElement>('banner').textContent='Map data unavailable. Check your connection and reload.'});
map.addControl(new maplibregl.NavigationControl(),'top-right');
const empty={type:'FeatureCollection',features:[]} as GeoJSON.FeatureCollection;
const fc=(rings:Point[][]):GeoJSON.FeatureCollection=>({type:'FeatureCollection',features:rings.map((ring,i)=>({...polygon(ring),properties:{id:i}}))});
function setSource(id:string,data:GeoJSON.FeatureCollection){(map.getSource(id) as GeoJSONSource)?.setData(data);}
const numericInput=(field:keyof Program,label:string,value:number|null|undefined,step='1')=>`<label>${label}<input data-program="${field}" type="number" min="0" step="${step}" value="${value??''}" placeholder="Enter value"></label>`;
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
  localStorage.setItem('bangkok-massing-v1',JSON.stringify({...state,draw:false}));
  const valid=state.plot.length>=3&&!state.error;
  const env=valid?edgeEnvelope(state.plot,state.scenario):[];
  const front=valid?[state.plot[state.scenario.frontageEdge],state.plot[(state.scenario.frontageEdge+1)%state.plot.length]]:[];
  if(map.getSource('plot')){
    setSource('plot',valid?fc([state.plot]):empty);
    setSource('outline',state.plot.length>=2?{type:'FeatureCollection',features:[{type:'Feature',properties:{},geometry:{type:'LineString',coordinates:[...state.plot,...(valid?[state.plot[0]]:[])]}}]}:empty);
    setSource('envelope',fc(env));
    setSource('frontage',front.length?{type:'FeatureCollection',features:[{type:'Feature',properties:{},geometry:{type:'LineString',coordinates:front}}]}:empty);
    setSource('massing',valid&&state.options[state.selected]?fc([state.options[state.selected].footprint]):empty);
    const floor=state.options[state.selected];
    map.setPaintProperty('massing-extrusion','fill-extrusion-height',floor?floor.floors*floor.floorHeight:0);
  }
  if(!preserveMarkers){
    for(const marker of markers) marker.remove();markers=[];
    if(map.getSource('plot')) state.plot.forEach((p,i)=>{const el=document.createElement('button');el.className='vertex';el.title=`Drag plot corner ${i+1}`;const marker=new maplibregl.Marker({element:el,draggable:true}).setLngLat(p).addTo(map);marker.on('drag',()=>{state.plot[i]=[marker.getLngLat().lng,marker.getLngLat().lat];sync('untouched',true)});marker.on('dragend',()=>{state.plot[i]=[marker.getLngLat().lng,marker.getLngLat().lat];sync('untouched')});markers.push(marker);});
    if(map.getSource('plot')&&valid&&state.options[state.selected]) state.options[state.selected].footprint.forEach((p,i)=>{const el=document.createElement('button');el.className='vertex footprint-vertex';el.title=`Drag concept corner ${i+1}`;const marker=new maplibregl.Marker({element:el,draggable:true}).setLngLat(p).addTo(map);marker.on('drag',()=>{state.options[state.selected].footprint[i]=[marker.getLngLat().lng,marker.getLngLat().lat];sync(false,true)});marker.on('dragend',()=>{state.options[state.selected].footprint[i]=[marker.getLngLat().lng,marker.getLngLat().lat];state.edited={...state.edited,[state.options[state.selected].name]:true};sync(false)});markers.push(marker);});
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
  q<HTMLElement>('concepts').innerHTML=valid?`<div class="section-title"><h3>${state.options.length===1?'One concept':state.options.length===0?'Concepts':'Two concepts'}</h3><button id="regenerate">Regenerate</button></div><p class="hint">Drag orange corners to edit the selected footprint. Failing edits remain visible.</p>${state.options.length?state.options.map((o,i)=>`<button class="concept ${i===state.selected?'active':''}" data-index="${i}"><span>${o.name}</span><strong>${validatePlot(o.footprint)?'Invalid footprint':`${o.floors} floors · ${displayArea(area(o.footprint)*o.floors)} m²`}</strong></button>`).join(''):'<p class="empty">No footprint fits the scenario envelope. Try a larger plot or smaller clearances.</p>'}${current?`<label>Floors <input id="floors" type="number" min="1" max="20" value="${current.floors}"></label><label>Floor height, m <input id="floor-height" type="number" min="2.5" max="5" step="0.1" value="${current.floorHeight}"></label><div class="program"><div class="eyebrow">DESIGN INPUTS / SELECTED CONCEPT</div><p class="note">Enter areas and counts from your proposed plan. Blank fields remain unverified except office operating area when the all-floors assumption is on. Values belong to this concept.</p>${numericInput('plantingArea','Permeable planted area, m²',program.plantingArea,'0.1')}${state.use==='office'?`${numericInput('officeOperatingArea','Office operating area, m² (blank uses floor total)',program.officeOperatingArea,'0.1')}${numericInput('officeWorkArea','Office working-room area, m²',program.officeWorkArea,'0.1')}`:`${numericInput('residentialUnits','Total residential units',program.residentialUnits)}${numericInput('largeUnits','Units ≥60 m²',program.largeUnits)}${numericInput('usableArea','EIA usable area, m²',program.usableArea,'0.1')}`}${numericInput('parkingSpaces','Proposed parking spaces',program.parkingSpaces)}</div>`:''}`:'';
  const selected=valid?state.options[state.selected]:null;
  q<HTMLElement>('checks').innerHTML=selected?`<div class="eyebrow">03 / CHECKLIST</div><h3>Scenario evaluation</h3><p class="note">Pass/Fail is conditional on the drawn plot and declared inputs. The legal site-evidence row remains unverified.</p>${evaluateScenario(state.plot,selected,state.use,state.scenario).map(c=>`<div class="check"><div><div class="check-heading"><b>${c.name}</b><span class="check-state"><span class="dot ${c.state}" aria-hidden="true"></span>${c.state==='conditional'?'Needs verification':c.state==='pass'?'Scenario pass':c.state==='fail'?'Fail':c.state==='scope'?'Outside scope':'Classification'}</span></div><small>${c.detail}</small></div><strong>${c.value}</strong></div>`).join('')}${validatePlot(selected.footprint)?'':`<div class="ledger"><b>Floor ledger</b><span>${selected.floors} × ${Math.round(area(selected.footprint)).toLocaleString()} m² ≈ ${displayArea(selected.floors*area(selected.footprint))} m²</span></div>`}`:'';
  q<HTMLElement>('regenerate')?.addEventListener('click',()=>{state.programsByUse[state.use]={...state.programsByUse[state.use],...Object.fromEntries(state.options.map(o=>[o.name,o.program||emptyProgram()]))};sync('all')});
  document.querySelectorAll<HTMLButtonElement>('.concept').forEach(b=>b.onclick=()=>{state.selected=Number(b.dataset.index);sync(false)});
  q<HTMLInputElement>('floors')?.addEventListener('change',e=>{if(selected){selected.floors=Math.max(1,Math.min(20,Math.round(Number((e.target as HTMLInputElement).value))||1));state.edited={...state.edited,[selected.name]:true};sync(false)}});
  q<HTMLInputElement>('floor-height')?.addEventListener('change',e=>{if(selected){selected.floorHeight=Math.round(Math.max(2.5,Math.min(5,Number((e.target as HTMLInputElement).value)||3.2))*10)/10;state.edited={...state.edited,[selected.name]:true};sync(false)}});
  document.querySelectorAll<HTMLInputElement>('[data-program]').forEach(input=>input.addEventListener('change',()=>{
    if(!selected)return;
    const field=input.dataset.program as keyof Program;
    const value=input.value.trim()===''?null:nonnegative(Number(input.value));
    const integer=['residentialUnits','largeUnits','parkingSpaces'].includes(field);
    selected.program={...emptyProgram(),...selected.program,[field]:value===null?null:integer?Math.floor(value):value};
    state.programsByUse[state.use][selected.name]=selected.program;
    sync(false);
  }));
}
let markers:maplibregl.Marker[]=[];
map.on('load',()=>{
  map.addSource('plot',{type:'geojson',data:empty});map.addSource('outline',{type:'geojson',data:empty});map.addSource('frontage',{type:'geojson',data:empty});map.addSource('envelope',{type:'geojson',data:empty});map.addSource('massing',{type:'geojson',data:empty});
  map.addLayer({id:'plot-fill',type:'fill',source:'plot',paint:{'fill-color':'#dcebdc','fill-opacity':0.42}});
  map.addLayer({id:'envelope-fill',type:'fill',source:'envelope',paint:{'fill-color':'#4b9c83','fill-opacity':0.32}});
  map.addLayer({id:'massing-extrusion',type:'fill-extrusion',source:'massing',paint:{'fill-extrusion-color':'#0c6558','fill-extrusion-opacity':0.85,'fill-extrusion-height':0}});
  map.addLayer({id:'plot-line',type:'line',source:'outline',paint:{'line-color':'#075a4d','line-width':3,'line-dasharray':[2,1]}});
  map.addLayer({id:'frontage-line',type:'line',source:'frontage',paint:{'line-color':'#d27827','line-width':6}});
  sync(false);
});
map.on('click',(e:MapMouseEvent)=>{if(!state.draw)return;state.plot.push([e.lngLat.lng,e.lngLat.lat]);sync(false)});
q<HTMLButtonElement>('draw').onclick=()=>{state.draw=true;state.plot=[];state.options=[];state.edited={};state.programsByUse={residential:{},office:{}};state.scenario={...initialScenario};sync(false)};
q<HTMLButtonElement>('finish').onclick=()=>{const wasDrawing=state.draw;state.draw=false;if(!validatePlot(state.plot))sync(wasDrawing||state.options.length===0?'all':false);else sync(false)};
q<HTMLButtonElement>('undo').onclick=()=>{state.plot.pop();sync(state.draw?false:'untouched')};
q<HTMLButtonElement>('clear').onclick=()=>{state={...initial,scenario:{...initialScenario},programsByUse:{residential:{},office:{}},edited:{}};sync(false)};
q<HTMLSelectElement>('use').onchange=e=>{state.programsByUse[state.use]={...state.programsByUse[state.use],...Object.fromEntries(state.options.map(o=>[o.name,o.program||emptyProgram()]))};state.use=(e.target as HTMLSelectElement).value as Use;sync('all')};
q<HTMLInputElement>('road').oninput=e=>{state.scenario.roadWidth=Number((e.target as HTMLInputElement).value);sync('untouched')};
q<HTMLSelectElement>('frontage').onchange=e=>{state.scenario.frontageEdge=Number((e.target as HTMLSelectElement).value);sync('untouched')};
q<HTMLInputElement>('other-clearance').onchange=e=>{state.scenario.otherClearance=Math.max(0,Math.min(10,Number((e.target as HTMLInputElement).value)||0));sync('untouched')};
q<HTMLInputElement>('open-ground').onchange=e=>{state.scenario.openGround=(e.target as HTMLInputElement).checked;sync(false)};
q<HTMLInputElement>('office-all-floors').onchange=e=>{state.scenario.officeAllFloors=(e.target as HTMLInputElement).checked;sync(false)};
q<HTMLSelectElement>('road-network').onchange=e=>{state.scenario.roadNetwork=(e.target as HTMLSelectElement).value as EvidenceChoice;sync(false)};
q<HTMLSelectElement>('station').onchange=e=>{state.scenario.station=(e.target as HTMLSelectElement).value as EvidenceChoice;sync(false)};
