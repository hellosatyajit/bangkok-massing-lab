import * as maplibregl from 'maplibre-gl';
import type { GeoJSONSource, MapMouseEvent } from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import './style.css';
import {area,displayArea,evaluate,generate,inset,polygon,validatePlot,type Option,type Point,type Use} from './engine';

type State={plot:Point[];options:Option[];edited:Record<string,boolean>;selected:number;use:Use;roadWidth:number;draw:boolean;error:string|null};
const initial:State={plot:[],options:[],edited:{},selected:0,use:'residential',roadWidth:8,draw:false,error:null};
let state:State={...initial};
try { const saved=localStorage.getItem('bangkok-massing-v1'); if(saved){const loaded=JSON.parse(saved);state={...initial,...loaded};if(!Object.prototype.hasOwnProperty.call(loaded,'edited')&&Array.isArray(loaded.options))state.edited=Object.fromEntries(loaded.options.map((o:Option)=>[o.name,true]));} } catch { localStorage.removeItem('bangkok-massing-v1'); }
if(!state.edited||typeof state.edited!=='object'||Array.isArray(state.edited))state.edited={};
state.options?.forEach(option=>{option.floors=Math.max(1,Math.min(20,Math.round(option.floors)||1));});
state.draw=false;
const app=document.querySelector<HTMLDivElement>('#app')!;
app.innerHTML=`<header><div><small>GENERAL MACHINES / FEASIBILITY STUDY</small><h1>Bangkok Massing Lab</h1></div><span class="tag">ย.5 · R5 study</span></header>
<main><aside class="sidebar"><section class="hero"><div class="eyebrow">01 / SITE</div><h2>What could fit here?</h2><p>Draw a plot on the map. Explore building shapes and see how each number is derived.</p></section>
<section><div class="section-title"><h3>Plot &amp; access</h3><button id="draw">Draw plot</button></div><p class="hint">Click corners on the map, then finish. Drag a corner to adjust the plot.</p><div class="actions"><button id="finish">Finish plot</button><button id="undo">Undo corner</button><button id="clear">Clear</button></div>
<label>Building use<select id="use"><option value="residential">Collective residential</option><option value="office">Ordinary office · conditional</option></select></label>
<label>Assumed road width <span id="road-value"></span><input id="road" type="range" min="3" max="24" step="0.5"></label><p class="note">Road width is an exploration input, not verified right of way.</p></section>
<section id="summary"></section><section id="concepts"></section><section id="checks"></section>
<section class="sources"><h3>Basis &amp; limits</h3><p>2013 Bangkok plan with 2026 amendment; BMA building ordinance. Zone and road facts for this plot are unverified. The boundary inset is indicative; opening, height, roadside and access rules need site evidence.</p><a href="https://ratchakitcha.soc.go.th/documents/108120.pdf" target="_blank" rel="noopener">2026 plan amendment ↗</a><a href="https://webportal.bangkok.go.th/public/user_files_editor/75/basic_info/Laws/03_Yota/Legis_Building_2544.pdf" target="_blank" rel="noopener">BMA building ordinance ↗</a></section></aside>
<div class="map-wrap"><div id="map"></div><div class="map-banner" id="banner">Choose Draw plot to begin</div><div class="map-key"><span class="key parcel"></span>Plot <span class="key envelope"></span>Indicative inset <span class="key mass"></span>Selected concept</div><div class="attribution">© OpenStreetMap contributors · OpenFreeMap</div></div></main>`;
const q=<T extends HTMLElement>(id:string)=>document.getElementById(id) as T;
const map=new maplibregl.Map({container:'map',style:'https://tiles.openfreemap.org/styles/liberty',center:[100.6374,13.7453],zoom:17.7,pitch:55,bearing:-15,attributionControl:false});
map.on('error',()=>{if(!map.getSource('plot'))q<HTMLElement>('banner').textContent='Map data unavailable. Check your connection and reload.'});
map.addControl(new maplibregl.NavigationControl(),'top-right');
const empty={type:'FeatureCollection',features:[]} as GeoJSON.FeatureCollection;
const fc=(rings:Point[][]):GeoJSON.FeatureCollection=>({type:'FeatureCollection',features:rings.map((ring,i)=>({...polygon(ring),properties:{id:i}}))});
function setSource(id:string,data:GeoJSON.FeatureCollection){(map.getSource(id) as GeoJSONSource)?.setData(data);}
function roadInset(width:number){return width<10?Math.max(3,6-width/2):width<=20?Math.max(2,width/10):2;}
function sync(regenerate:'all'|'untouched'|false=false,preserveMarkers=false){
  state.error=state.plot.length>=3?validatePlot(state.plot):null;
  if(regenerate && state.plot.length>=3 && !state.error){
    const selectedName=state.options[state.selected]?.name;
    const generated=generate(state.plot,roadInset(state.roadWidth));
    if(regenerate==='all'){
      state.options=generated;
      state.edited={};
    }else{
      const editedOptions=state.options.filter(o=>state.edited[o.name]);
      state.options=[...generated.map(o=>editedOptions.find(edited=>edited.name===o.name)||o),...editedOptions.filter(o=>!generated.some(g=>g.name===o.name))];
    }
    const selectedIndex=state.options.findIndex(o=>o.name===selectedName);
    if(selectedIndex>=0)state.selected=selectedIndex;
  }
  if(state.selected>=state.options.length) state.selected=0;
  localStorage.setItem('bangkok-massing-v1',JSON.stringify({...state,draw:false}));
  const valid=state.plot.length>=3&&!state.error;
  const env=valid?inset(state.plot,roadInset(state.roadWidth)):[];
  if(map.getSource('plot')){
    setSource('plot',valid?fc([state.plot]):empty);
    setSource('outline',state.plot.length>=2?{type:'FeatureCollection',features:[{type:'Feature',properties:{},geometry:{type:'LineString',coordinates:[...state.plot,...(valid?[state.plot[0]]:[])]}}]}:empty);
    setSource('envelope',fc(env));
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
  q<HTMLElement>('banner').textContent=state.error|| (state.draw?'Click map to place corners':valid?'Concept massing · site facts need verification':'Choose Draw plot to begin');
  q<HTMLElement>('road-value').textContent=`${state.roadWidth.toFixed(1)} m`;
  q<HTMLInputElement>('road').value=String(state.roadWidth);q<HTMLSelectElement>('use').value=state.use;
  q<HTMLElement>('summary').innerHTML=valid?`<div class="eyebrow">02 / CAPACITY</div><div class="metric"><strong>${Math.round(area(state.plot)).toLocaleString()}</strong><span>m² plot area</span></div><p class="note">Indicative inset: ${roadInset(state.roadWidth).toFixed(1)} m. Drawn geometry is an assumption, not a surveyed boundary.</p>`:'<div class="eyebrow">02 / CAPACITY</div><p class="empty">Draw a valid plot to calculate capacity.</p>';
  q<HTMLElement>('concepts').innerHTML=valid?`<div class="section-title"><h3>${state.options.length===1?'One concept':state.options.length===0?'Concepts':'Two concepts'}</h3><button id="regenerate">Regenerate</button></div><p class="hint">Drag orange corners to edit the selected footprint. Failing edits remain visible.</p>${state.options.length?state.options.map((o,i)=>`<button class="concept ${i===state.selected?'active':''}" data-index="${i}"><span>${o.name}</span><strong>${o.floors} floors · ${displayArea(area(o.footprint)*o.floors)} m²</strong></button>`).join(''):'<p class="empty">No footprint fits this inset. Try a larger plot or inspect the road assumption.</p>'}<label>Floors <input id="floors" type="number" min="1" max="20" value="${state.options[state.selected]?.floors||1}" ${state.options.length?'':'disabled'}></label><label>Floor height, m <input id="floor-height" type="number" min="2.5" max="5" step="0.1" value="${state.options[state.selected]?.floorHeight||3.2}" ${state.options.length?'':'disabled'}></label>`:'';
  const selected=valid?state.options[state.selected]:null;
  q<HTMLElement>('checks').innerHTML=selected?`<div class="eyebrow">03 / CHECKLIST</div><h3>Evaluated massing</h3><p class="note">Conditional site facts prevent a permit verdict.</p>${evaluate(state.plot,selected,state.use,roadInset(state.roadWidth)).map(c=>`<div class="check"><div><div class="check-heading"><b>${c.name}</b><span class="check-state"><span class="dot ${c.state}" aria-hidden="true"></span>${c.state==='conditional'?'Needs verification':c.state==='pass'?'Pass':'Fail'}</span></div><small>${c.detail}</small></div><strong>${c.value}</strong></div>`).join('')}<div class="ledger"><b>Floor ledger</b><span>${selected.floors} × ${Math.round(area(selected.footprint)).toLocaleString()} m² ≈ ${displayArea(selected.floors*area(selected.footprint))} m²</span></div>`:'';
  q<HTMLElement>('regenerate')?.addEventListener('click',()=>sync('all'));
  document.querySelectorAll<HTMLButtonElement>('.concept').forEach(b=>b.onclick=()=>{state.selected=Number(b.dataset.index);sync(false)});
  q<HTMLInputElement>('floors')?.addEventListener('change',e=>{if(selected){selected.floors=Math.max(1,Math.min(20,Math.round(Number((e.target as HTMLInputElement).value))||1));state.edited={...state.edited,[selected.name]:true};sync(false)}});
  q<HTMLInputElement>('floor-height')?.addEventListener('change',e=>{if(selected){selected.floorHeight=Math.round(Math.max(2.5,Math.min(5,Number((e.target as HTMLInputElement).value)||3.2))*10)/10;state.edited={...state.edited,[selected.name]:true};sync(false)}});
}
let markers:maplibregl.Marker[]=[];
map.on('load',()=>{
  map.addSource('plot',{type:'geojson',data:empty});map.addSource('outline',{type:'geojson',data:empty});map.addSource('envelope',{type:'geojson',data:empty});map.addSource('massing',{type:'geojson',data:empty});
  map.addLayer({id:'plot-fill',type:'fill',source:'plot',paint:{'fill-color':'#dcebdc','fill-opacity':0.42}});
  map.addLayer({id:'envelope-fill',type:'fill',source:'envelope',paint:{'fill-color':'#4b9c83','fill-opacity':0.32}});
  map.addLayer({id:'massing-extrusion',type:'fill-extrusion',source:'massing',paint:{'fill-extrusion-color':'#0c6558','fill-extrusion-opacity':0.85,'fill-extrusion-height':0}});
  map.addLayer({id:'plot-line',type:'line',source:'outline',paint:{'line-color':'#075a4d','line-width':3,'line-dasharray':[2,1]}});
  sync(false);
});
map.on('click',(e:MapMouseEvent)=>{if(!state.draw)return;state.plot.push([e.lngLat.lng,e.lngLat.lat]);sync(false)});
q<HTMLButtonElement>('draw').onclick=()=>{state.draw=true;state.plot=[];state.options=[];state.edited={};sync(false)};
q<HTMLButtonElement>('finish').onclick=()=>{state.draw=false;if(!validatePlot(state.plot))sync('all');else sync(false)};
q<HTMLButtonElement>('undo').onclick=()=>{state.plot.pop();sync(state.draw?false:'untouched')};
q<HTMLButtonElement>('clear').onclick=()=>{state={...initial,edited:{}};sync(false)};
q<HTMLSelectElement>('use').onchange=e=>{state.use=(e.target as HTMLSelectElement).value as Use;sync(false)};
q<HTMLInputElement>('road').oninput=e=>{state.roadWidth=Number((e.target as HTMLInputElement).value);sync('untouched')};
