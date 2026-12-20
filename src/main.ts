import {encodeStudy,decodeStudy} from './study-url';
import * as maplibregl from 'maplibre-gl';
import type { GeoJSONSource, MapMouseEvent } from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import './style.css';
import {mountBasemap,satelliteSource} from './basemap';
import {resolveRoadAccess} from './road-access';
import {demoSite,ruleSource} from './sources';
import {primaryPlot,primaryScenario,primaryUse,primaryOptions,plotProvenance} from './demo';
import {installLocalContext,setLocalContextVisible} from './context-layer';
import {mountOfficialSitePanel,installOfficialSiteContext,setOfficialSiteContextVisible} from './official-site-panel';
import {area,buildingUse,displayArea,edgeEnvelope,envelopeSlices,emptyProgram,evaluateScenario,generate,polygon,roadInset,toMeters,toLngLat,validatePlot,type BuildingType,type EvidenceChoice,type Option,type Point,type Program,type Quantity,type Scenario,type Use} from './engine';

type RoadMode='auto'|'manual';
type State={frontageMode:RoadMode;roadWidthMode:RoadMode;plot:Point[];options:Option[];edited:Record<string,boolean>;selected:number;use:Use;buildingType:BuildingType;scenario:Scenario;programsByUse:Record<Use,Record<string,Program>>;draw:boolean;error:string|null};
const initialScenario:Scenario={frontageEdge:0,roadWidth:8,otherClearance:3,openGround:false,officeAllFloors:true,roadNetwork:'unknown',station:'unknown'};
const initial:State={frontageMode:'auto',roadWidthMode:'auto',plot:[],options:[],edited:{},selected:0,use:'residential',buildingType:'condo',scenario:initialScenario,programsByUse:{residential:{},office:{},hotel:{}},draw:false,error:null};
let state:State={...initial};
let legacyType=false;
let linkError=false;
let restoredView:Record<string,unknown>={};
const urlStudy=new URL(location.href).searchParams.get('study');
try { const saved=urlStudy===null?localStorage.getItem('bangkok-massing-v1'):null; if(urlStudy!==null||saved){const loaded=(urlStudy!==null?decodeStudy(urlStudy):JSON.parse(saved!)) as Partial<State>&{view?:Record<string,unknown>;roadWidth?:number};legacyType=!loaded.buildingType;restoredView=loaded.view||{};delete loaded.view;state={...initial,...loaded,buildingType:loaded.buildingType??(loaded.use==='office'?'office':'condo'),frontageMode:loaded.frontageMode==='auto'?'auto':'manual',roadWidthMode:loaded.roadWidthMode==='auto'?'auto':'manual',scenario:{...initialScenario,...(loaded.scenario||{roadWidth:loaded.roadWidth??initialScenario.roadWidth})}};if(!Object.prototype.hasOwnProperty.call(loaded,'edited')&&Array.isArray(loaded.options))state.edited=Object.fromEntries(loaded.options.map((o:Option)=>[o.name,true]));} } catch { linkError=urlStudy!==null; }
// Drop records from older study links and local saves when re-persisting them.
delete (state as State & {evidence?:unknown}).evidence;
if(!Array.isArray(state.plot)||state.plot.some(p=>!Array.isArray(p)||p.length!==2||p.some(n=>typeof n!=='number'||!Number.isFinite(n))))state.plot=[];
if(!['office','residential','hotel'].includes(state.use))state.use='residential';
if(!['condo','apartment','office','hotel'].includes(state.buildingType))state.buildingType=state.use==='office'?'office':state.use==='hotel'?'hotel':'condo';
state.use=buildingUse(state.buildingType);
state.selected=Math.max(0,Math.floor(Number(state.selected)||0));
if(!state.edited||typeof state.edited!=='object'||Array.isArray(state.edited))state.edited={};
if(!Array.isArray(state.options))state.options=[];
// Keep intentional blank inputs distinct from invalid browser number entries.
const finiteQuantity=(value:unknown):Quantity=>value==null?null:typeof value==='number'&&Number.isFinite(value)?value:'invalid';
const cleanProgram=(raw:unknown):Program=>Object.fromEntries(Object.keys(emptyProgram()).map(key=>[key,finiteQuantity((raw as Record<string,unknown>|null)?.[key])])) as Program;
state.options=state.options.filter(option=>option&&typeof option.name==='string'&&Array.isArray(option.footprint)&&option.footprint.every(p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)));
state.options.forEach(option=>{option.floorHeight=Math.max(2.5,Math.min(5,Number(option.floorHeight)||3.2));option.floors=Math.max(1,Math.min(20,Math.round(option.floors)||1));option.program=cleanProgram(option.program);});
state.programsByUse={residential:Object.fromEntries(Object.entries(state.programsByUse?.residential||{}).map(([name,value])=>[name,cleanProgram(value)])),office:Object.fromEntries(Object.entries(state.programsByUse?.office||{}).map(([name,value])=>[name,cleanProgram(value)])),hotel:Object.fromEntries(Object.entries(state.programsByUse?.hotel||{}).map(([name,value])=>[name,cleanProgram(value)]))};
if(legacyType){
  const rename=(name:string,use:Use)=>name==='Wider · lower'?(use==='office'?'Office · broad plate':'Condo · broad block'):
    name==='Narrower · taller'?(use==='office'?'Office · compact plate':'Condo · slim block'):name;
  state.options.forEach(option=>{option.name=rename(option.name,state.use)});
  state.edited=Object.fromEntries(Object.entries(state.edited).map(([name,value])=>[rename(name,state.use),value]));
  for(const use of ['residential','office','hotel'] as Use[])
    state.programsByUse[use]=Object.fromEntries(Object.entries(state.programsByUse[use]).map(([name,value])=>[rename(name,use),value]));
}
state.scenario.frontageEdge=Math.max(0,Math.floor(Number(state.scenario.frontageEdge)||0));
state.scenario.roadWidth=Math.max(3,Math.min(24,Number(state.scenario.roadWidth)||8));
state.scenario.otherClearance=Math.max(0,Math.min(10,Number(state.scenario.otherClearance)||0));
state.scenario.openGround=state.scenario.openGround===true;
state.scenario.officeAllFloors=state.scenario.officeAllFloors!==false;
for(const field of ['roadNetwork','station'] as const)if(!['yes','no','unknown'].includes(state.scenario[field]))state.scenario[field]='unknown';
state.draw=state.draw===true;
const app=document.querySelector<HTMLDivElement>('#app')!;
app.innerHTML=`<header class="workspace-header"><div class="brand"><h1>Bangkok Massing Lab</h1></div><div class="header-actions"><p id="persistence-status" class="note" role="status"></p></div></header>
<main class="workspace"><details class="controls-panel" open><summary class="panel-toggle">Site &amp; building</summary><aside class="sidebar" aria-label="Study inputs">
<div class="panel-heading"><span>Bangkok · ย.5 / R5</span></div><p class="assumption-notice">Study only · legal compliance unverified.</p>
<details class="input-group" open><summary>Site</summary><div class="group-content"><button id="draw" type="button" aria-pressed="false">Draw plot</button><div class="actions"><button id="finish">Finish plot</button><button id="undo">Undo corner</button><button id="clear">Clear</button></div><button id="demo" type="button">Try an example</button><details class="help-details"><summary>Plot &amp; zoning basis</summary><p id="plot-provenance" class="note"></p><p id="demo-description"></p><div id="demo-links"></div><p class="note">Example: residential use, assumed 8 m road, qualifying network, no station exception. Replaces the current study.</p><p class="note">R5 only. Mapped zoning requires authority and overlay verification.</p></details><label hidden>Study zone<select id="zone"><option value="R5">ย.5 · R5 — assumed</option></select></label><div id="frontage-controls"><label>Frontage source<select id="frontage-mode"><option value="auto">Automatic · mapped road</option><option value="manual">Manual · choose edge</option></select></label><label>Frontage edge<select id="frontage" aria-describedby="frontage-basis"></select></label></div><p id="frontage-basis" class="note" role="status"></p><button id="adjust-frontage" type="button" hidden>Adjust frontage</button><label>Road width source<select id="road-width-mode"><option value="auto">Automatic · mapped ROW</option><option value="manual">Manual · entered width</option></select></label><label>Road width <span id="road-value"></span><input id="road" type="range" min="3" max="24" step="0.5" aria-describedby="road-basis"></label><p id="road-basis" class="note" role="status"></p><section id="official-site-evidence" class="official-site-evidence" aria-label="Mapped site evidence" aria-live="polite"></section></div></details>
<details class="input-group" open><summary>Building</summary><div class="group-content"><label>Building type<select id="building-type"><option value="condo">Condominium</option><option value="apartment">Apartment / rental residential</option><option value="office">Ordinary office</option><option value="hotel">Hotel</option></select></label><p class="note">Type sets the starting 3D blocks. Condo and apartment share collective residential rules; their ownership model alone does not change the envelope.</p><label>Regulatory use<select id="use"><option value="residential">Collective residential</option><option value="office">Ordinary office · conditional</option><option value="hotel">Hotel · conditional</option></select></label><label class="check-label"><input id="office-all-floors" type="checkbox">All floors used as office</label><p class="note">Measured operating area overrides this assumption.</p><div id="design-controls"></div></div></details>
<details class="input-group"><summary>Assumptions</summary><div class="group-content"><details id="envelope-note" class="help-details" hidden><summary>Envelope assumptions</summary><p>Straight road aligned to frontage; shared height datum. Envelope uses 0.5 m steps and a 22.9 m display cap, not a legal height limit. Road guides are assumed.</p></details><details class="help-details"><summary>Clearances &amp; open area</summary><p class="note">Road width sets the frontage clearance. Other edges use the value below. Clearances are assumed.</p><p class="note">Unbuilt ground is used only when measured open area is blank and all unbuilt ground qualifies.</p></details><label>Other-edge clearance, m<input id="other-clearance" type="number" min="0" max="10" step="0.5"></label><label class="check-label"><input id="open-ground" type="checkbox">All unbuilt ground is uncovered qualifying open area</label><label>Public road and §36 network conditions<select id="road-network"><option value="unknown">Unknown</option><option value="yes">Assume yes</option><option value="no">Assume no</option></select></label><label>Eligible station within 500 m of platform<select id="station"><option value="unknown">Unknown</option><option value="yes">Assume yes</option><option value="no">Assume no</option></select></label></div></details></aside></details>
<div class="map-wrap" aria-label="Site and building map"><div id="map"></div><div class="map-toolbar" role="group" aria-label="Map display"><button id="view-2d" type="button" aria-pressed="false">2D</button><button id="view-3d" type="button" aria-pressed="true">3D</button><button id="fit-site" type="button">Fit site</button><label><input id="toggle-envelope" type="checkbox" checked>Envelope</label><label><input id="toggle-context" type="checkbox" checked>Context</label></div><div class="context-status"><div class="basemap-switch" role="group" aria-label="Base map"><button id="basemap-map" type="button" aria-pressed="true">Map</button><button id="basemap-satellite" type="button" aria-pressed="false">Satellite</button></div><div id="satellite-status" class="satellite-status" role="status" hidden></div></div><div id="drawing-indicator" class="drawing-indicator" hidden><span>Drawing</span><button id="drawing-done" type="button" aria-label="Finish drawing">Done</button></div><div class="map-banner" id="banner"></div><div class="map-key"><span><i class="key parcel"></i>Plot</span><span><i class="key front"></i>Frontage</span><span><i class="key envelope"></i>Envelope</span><span><i class="key mass"></i>Building</span></div><div class="attribution"><span id="satellite-attribution" hidden>Imagery © <a href="https://www.arcgis.com/home/item.html?id=10df2279f9684e4a9f6a7f08febac2a9" target="_blank" rel="noopener noreferrer">Esri, Maxar, Earthstar Geographics, and the GIS User Community</a> · </span><a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">© OpenStreetMap contributors</a> · <a href="https://opendatacommons.org/licenses/odbl/1-0/" target="_blank" rel="noopener noreferrer">ODbL</a> · <a href="https://openfreemap.org" target="_blank" rel="noopener noreferrer">OpenFreeMap</a></div></div>
<details class="results-panel" open><summary class="panel-toggle">Results</summary><aside class="inspector" aria-label="Study results"><section id="concepts"></section><details class="inspector-disclosure" open><summary>Capacity &amp; open space</summary><section id="summary"></section></details><section id="checks"></section><details class="inspector-disclosure"><summary>Sources &amp; study limits</summary><section class="sources"><div id="context-status" role="status" aria-live="polite">Map context loading</div><details id="context-diagnostics"><summary>Context details</summary><p id="context-counts">Visible feature counts pending.</p></details><p>2013 Bangkok plan with 2026 amendment; BMA building ordinance. Scenario Pass/Fail depends on supplied plot, road and design assumptions. Title boundary, zone, road status, legal setbacks, parking layout and approval remain unverified.</p><a href="https://ratchakitcha.soc.go.th/documents/108120.pdf" target="_blank" rel="noopener">2026 plan amendment ↗</a><a href="https://webportal.bangkok.go.th/public/user_files_editor/75/basic_info/Laws/03_Yota/Legis_Building_2544.pdf" target="_blank" rel="noopener">BMA building ordinance ↗</a></section></details></aside></details></main>`;
const q=<T extends HTMLElement>(id:string)=>document.getElementById(id) as T;
const escapeHtml=(value:unknown)=>String(value).replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]!));
let map:maplibregl.Map|undefined;
let contextError=false;
let officialContextError=false;
let localContextState:'loading'|'loaded'|'failed'='loading';
let unscopedContextError=false;
const failedContextTiles=new Set<string>();
const failedGlyphs=new Set<string>();
// Glyph failures are otherwise swallowed by MapLibre's label loader. Fetch them
// through a protocol handler so missing labels have the same visible error state.
maplibregl.addProtocol('study-glyph',async(request,controller)=>{
  const url=decodeURIComponent(request.url.slice('study-glyph://'.length));
  try {
    const response=await fetch(url,{signal:controller.signal});
    if(!response.ok)throw new Error(`Map labels failed (${response.status})`);
    const data=await response.arrayBuffer();
    failedGlyphs.delete(url);
    contextError=unscopedContextError||failedContextTiles.size>0||failedGlyphs.size>0;
    updateContext();
    return {data};
  } catch(error) {
    if(!controller.signal.aborted){failedGlyphs.add(url);contextError=true;updateContext();}
    throw error;
  }
});
const contextTileKey=(event:unknown):string|undefined=>{
  const data=event as {sourceId?:string;tile?:{tileID?:{key?:string|number}}};
  return data.sourceId&&data.tile?.tileID?.key!==undefined?`${data.sourceId}:${data.tile.tileID.key}`:undefined;
};
try {
  map=new maplibregl.Map({container:'map',style:'https://tiles.openfreemap.org/styles/liberty',center:demoSite.center,zoom:17.7,pitch:55,bearing:-15,attributionControl:false,transformRequest:(url,type)=>({url:type==='Glyphs'?`study-glyph://${encodeURIComponent(url)}`:url})});
  map.addControl(new maplibregl.NavigationControl(),'top-right');
  if(Array.isArray(restoredView.center)&&restoredView.center.length===2&&restoredView.center.every(Number.isFinite)){
    const camera:maplibregl.CameraOptions={center:restoredView.center as Point};
    for(const key of ['zoom','pitch','bearing'] as const)if(typeof restoredView[key]==='number'&&Number.isFinite(restoredView[key]))camera[key]=restoredView[key];
    map.jumpTo(camera);
  }
  q<HTMLInputElement>('toggle-envelope').checked=restoredView.envelope!==false;
  q<HTMLInputElement>('toggle-context').checked=restoredView.context!==false;
  mountBasemap(map,typeof restoredView.satellite==='boolean'?restoredView.satellite:undefined,persistStudy);
} catch { contextError=true;unscopedContextError=true; }
function persistStudy(){
  const view={center:map?.getCenter().toArray(),zoom:map?.getZoom(),pitch:map?.getPitch(),bearing:map?.getBearing(),
    envelope:q<HTMLInputElement>('toggle-envelope').checked,context:q<HTMLInputElement>('toggle-context').checked,
    satellite:q<HTMLElement>('basemap-satellite').getAttribute('aria-pressed')==='true'};
  try {localStorage.setItem('bangkok-massing-v1',JSON.stringify(state));} catch { /* URL is the portable source of truth. */ }
  if(linkError){q<HTMLElement>('persistence-status').textContent='This study link could not be read. Edit the study to start a new link.';return;}
  try {
    const url=new URL(location.href);url.searchParams.set('study',encodeStudy({...state,error:null,view}));
    if(url.href!==location.href)history.replaceState(null,'',url);
    q<HTMLElement>('persistence-status').textContent='';
  } catch {q<HTMLElement>('persistence-status').textContent='Could not update the study URL.';}
}
// An explicit edit replaces an unreadable link; initial rendering preserves it.
app.addEventListener('input',()=>{linkError=false;},true);
app.addEventListener('change',()=>{linkError=false;},true);
app.addEventListener('click',()=>{linkError=false;},true);
window.addEventListener('popstate',()=>location.reload());
function updateContext(){
  const output=q<HTMLElement>('context-status'),diagnostics=q<HTMLElement>('context-counts');
  const failure=`${officialContextError?' · Official map overlay unavailable; see Site screening':''}${contextError?' · Map resources failed; coverage may be partial':''}${localContextState==='failed'?' · Local context failed to load':''}`;
  if(!map){output.textContent='Map context unavailable'+failure;return;}
  if(!map.isStyleLoaded()){output.textContent='Map context loading'+failure;return;}
  try {
    const layers=map.getStyle().layers.filter(layer=>'source' in layer&&layer.source==='openmaptiles'&&['building','transportation'].includes(('source-layer' in layer?layer['source-layer']:'')||''));
    const localLayers=['local-context-buildings','local-context-roads'].filter(id=>map!.getLayer(id));
    const buildings=new Set<string>(),roads=new Set<string>(),localBuildings=new Set<string>(),localRoads=new Set<string>();
    const seenIds=new Set<string>(),seenGeometry=new Set<string>();
    for(const feature of map.queryRenderedFeatures({layers:[...localLayers,...layers.map(layer=>layer.id)]})){
      const local=feature.source==='local-context';
      const kind=local?feature.properties?.kind:feature.sourceLayer==='building'?'building':'road';
      if(!local&&kind==='road'&&['rail','transit','ferry','aerialway'].includes(String(feature.properties?.class)))continue;
      const featureId=local?feature.properties?.osmId??feature.id:feature.id;
      const id=featureId!==undefined?`${feature.source}:${kind}:${featureId}`:undefined;
      const geometry=`${feature.source}:${kind}:${JSON.stringify(feature.geometry)}`;
      if((id&&seenIds.has(id))||seenGeometry.has(geometry))continue;
      if(id)seenIds.add(id);seenGeometry.add(geometry);
      (local?(kind==='building'?localBuildings:localRoads):(kind==='building'?buildings:roads)).add(id??geometry);
    }
    const officialBuildings=map.getLayer('official-buildings-extrusion')?new Set(map.queryRenderedFeatures({layers:['official-buildings-extrusion']}).map(feature=>JSON.stringify([feature.id,feature.geometry]))).size:0;
    const visible=q<HTMLInputElement>('toggle-context').checked;
    const status=!visible?'Building context hidden':officialBuildings?'Official GIS buildings visible · recorded / estimated heights':localBuildings.size?'Local OSM buildings visible · estimated heights':buildings.size?'Basemap buildings visible · Heights unverified':'No building context visible in this view';
    output.textContent=status+(localContextState==='loading'?' · Local context loading':'')+failure;
    diagnostics.textContent=`Visible features: official GIS ${officialBuildings} buildings; local OSM ${localBuildings.size} buildings / ${localRoads.size} roads; OpenFreeMap ${buildings.size} buildings / ${roads.size} roads. Counts are deduplicated within each source, not added across sources. Basemap buildings inside the local dataset extent are suppressed. Local dataset ${localContextState}; ${map.areTilesLoaded()?'map tiles loaded':'map tiles loading'}. Local heights are estimates, not surveyed. Official building height basis is available by clicking a building; estimates are context only. When official building data is present, OSM/basemap duplicates wholly inside its bounds are suppressed.`;
  } catch {output.textContent='Map context unavailable'+failure;}
}
map?.on('error',event=>{if((event as {sourceId?:string}).sourceId===satelliteSource)return;const key=contextTileKey(event);if(key)failedContextTiles.add(key);else unscopedContextError=true;contextError=true;updateContext()});
map?.on('sourcedata',event=>{if((event as {sourceId?:string}).sourceId===satelliteSource)return;if(event.tile?.state==='loaded'){const key=contextTileKey(event);if(key)failedContextTiles.delete(key);contextError=unscopedContextError||failedContextTiles.size>0||failedGlyphs.size>0;updateContext()}});
map?.on('idle',updateContext);
map?.on('moveend',updateContext);
q<HTMLElement>('demo-description').textContent=demoSite.description;
for(const source of demoSite.sources){const link=document.createElement('a');link.href=source.url;link.textContent=source.label;link.target='_blank';link.rel='noopener noreferrer';q<HTMLElement>('demo-links').append(link);}
let roadAccess:ReturnType<typeof resolveRoadAccess>|undefined;
const officialPanel=mountOfficialSitePanel(q<HTMLElement>('official-site-evidence'),()=>({plot:state.plot,frontageEdge:roadAccess?.frontageEdge??-1}),()=>{
  state.roadWidthMode='auto';
  sync('untouched');
},()=>{sync(false);installOfficialContext();updateContext();});
let roadResolutionKey='';
let roadResolutionData:ReturnType<typeof officialPanel.getData>;
function resolveCurrentRoad(){
  const data=officialPanel.getData();
  const key=JSON.stringify([state.plot,state.frontageMode,state.roadWidthMode,state.frontageMode==='manual'?state.scenario.frontageEdge:null,state.roadWidthMode==='manual'?state.scenario.roadWidth:null]);
  if(roadAccess&&key===roadResolutionKey&&data===roadResolutionData)return false;
  const previous=roadAccess;
  roadAccess=resolveRoadAccess(data,state.plot,{frontageMode:state.frontageMode,roadWidthMode:state.roadWidthMode,...state.scenario});
  roadResolutionKey=key;roadResolutionData=data;
  if(roadAccess.frontageEdge!==null)state.scenario.frontageEdge=roadAccess.frontageEdge;
  if(roadAccess.roadWidth!==null)state.scenario.roadWidth=roadAccess.roadWidth;
  return previous!==undefined&&roadAccess.status==='ready'&&(previous.status!=='ready'||previous.frontageEdge!==roadAccess.frontageEdge||previous.roadWidth!==roadAccess.roadWidth);
}
function installOfficialContext(){
  if(!map)return;
  try{installOfficialSiteContext(map,officialPanel.getData(),q<HTMLInputElement>('toggle-context').checked,()=>!state.draw);officialContextError=false;}catch{officialContextError=true;}
  if(officialPanel.getData()?.status==='ready'&&!document.getElementById('bma-attribution')){
    const credit=document.createElement('a');credit.id='bma-attribution';credit.href='https://cpudgiapp.bangkok.go.th/bma-gi/gis-service/home';credit.textContent=' · BMA City Planning GIS';credit.target='_blank';credit.rel='noopener noreferrer';
    document.querySelector('.attribution')?.append(credit);
  }
}
const empty={type:'FeatureCollection',features:[]} as GeoJSON.FeatureCollection;
const fc=(rings:Point[][]):GeoJSON.FeatureCollection=>({type:'FeatureCollection',features:rings.map((ring,i)=>({...polygon(ring),properties:{id:i}}))});
function setSource(id:string,data:GeoJSON.FeatureCollection){(map?.getSource(id) as GeoJSONSource|undefined)?.setData(data);}
let envelopeCacheKey='';
let cachedEnvelope:Point[][]=[];
let cachedSlices:GeoJSON.FeatureCollection=empty;
let cachedRoadGuides:GeoJSON.FeatureCollection=empty;
function assumedRoadGuides():GeoJSON.FeatureCollection {
  const points=state.plot.map(toMeters),a=points[state.scenario.frontageEdge],b=points[(state.scenario.frontageEdge+1)%points.length];
  const dx=b[0]-a[0],dy=b[1]-a[1],length=Math.hypot(dx,dy);
  const winding=Math.sign(points.reduce((sum,p,i)=>{const next=points[(i+1)%points.length];return sum+(p[0]-a[0])*(next[1]-a[1])-(next[0]-a[0])*(p[1]-a[1]);},0));
  const outward:Point=[dy/length*winding,-dx/length*winding];
  return {type:'FeatureCollection',features:[['near',0,'Assumed near road boundary'],['center',state.scenario.roadWidth/2,'Assumed road centerline'],['opposite',state.scenario.roadWidth,'Assumed opposite road boundary']].map(([kind,distance,label])=>({type:'Feature',properties:{kind,label},geometry:{type:'LineString',coordinates:[a,b].map(p=>toLngLat([p[0]+outward[0]*Number(distance),p[1]+outward[1]*Number(distance)]))}}))};
}
function updateMapDisplay(){
  if(!map)return;
  const flat=map.getPitch()<5,envelope=q<HTMLInputElement>('toggle-envelope').checked;
  q<HTMLButtonElement>('view-2d').setAttribute('aria-pressed',String(flat));
  q<HTMLButtonElement>('view-3d').setAttribute('aria-pressed',String(!flat));
  for(const [id,visible] of [['envelope-fill',envelope&&flat],['envelope-extrusion',envelope&&!flat]] as const)if(map.getLayer(id))map.setLayoutProperty(id,'visibility',visible?'visible':'none');
  setLocalContextVisible(map,q<HTMLInputElement>('toggle-context').checked);
  setOfficialSiteContextVisible(map,q<HTMLInputElement>('toggle-context').checked);
}
const numericInput=(field:keyof Program,label:string,value:Quantity|undefined,step='1')=>`<label>${label}<input data-program="${field}" type="number" min="0" step="${step}" value="${typeof value==='number'?value:''}" ${value==='invalid'?'aria-invalid="true"':''} placeholder="Enter value">${value==='invalid'?`<span role="alert">Invalid numeric input. Enter a finite number or clear this field.</span><button type="button" data-clear-program="${field}">Clear invalid input</button>`:''}</label>`;
let dragFrame:number|undefined;
// Pointer movement only previews the edited geometry. GIS screening, concept
// Road search, persistence and inspector rendering commit on dragend.
function previewDrag(kind:'plot'|'footprint'){
  if(dragFrame!==undefined)return;
  dragFrame=requestAnimationFrame(()=>{
    dragFrame=undefined;
    q<HTMLElement>('banner').textContent='Release to update results.';
    document.querySelector('.results-panel')?.setAttribute('aria-busy','true');
    if(kind==='plot'){
      const valid=state.plot.length>=3&&!validatePlot(state.plot);
      setSource('plot',valid?fc([state.plot]):empty);
      setSource('outline',state.plot.length>=2?{type:'FeatureCollection',features:[{type:'Feature',properties:{},geometry:{type:'LineString',coordinates:[...state.plot,...(valid?[state.plot[0]]:[])]}}]}:empty);
    }else{
      const floor=state.options[state.selected];
      const valid=floor&&!validatePlot(floor.footprint);
      setSource('massing',valid?fc([floor.footprint]):empty);
      setSource('floor-bands',valid?floorBands(floor):empty);
    }
  });
}
function floorBands(floor:Option):GeoJSON.FeatureCollection {
  return {type:'FeatureCollection',features:Array.from({length:floor.floors},(_,i)=>({...polygon(floor.footprint),properties:{base:Math.max(0,(i+1)*floor.floorHeight-0.12),height:(i+1)*floor.floorHeight+0.015}}))};
}
function sync(regenerate:'all'|'untouched'|false=false){
  if(dragFrame!==undefined){cancelAnimationFrame(dragFrame);dragFrame=undefined;}
  document.querySelector('.results-panel')?.removeAttribute('aria-busy');
  state.error=state.plot.length>=3?validatePlot(state.plot):null;
  if(state.plot.length) state.scenario.frontageEdge=Math.min(state.scenario.frontageEdge,state.plot.length-1);
  const changedRoad=resolveCurrentRoad();
  if(changedRoad&&!regenerate)regenerate='untouched';
  officialPanel.update();
  const roadReady=roadAccess?.status==='ready';
  if(regenerate && !state.draw && roadReady && state.plot.length>=3 && !state.error){
    if(regenerate==='untouched') state.programsByUse[state.use]={...state.programsByUse[state.use],...Object.fromEntries(state.options.map(o=>[o.name,o.program||emptyProgram()]))};
    const selectedName=state.options[state.selected]?.name;
    const generated=generate(state.plot,state.scenario,state.use,state.buildingType);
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
  persistStudy();
  const plotValid=state.plot.length>=3&&!state.error;
  const valid=plotValid&&roadReady;
  const geometryKey=JSON.stringify([valid?state.plot:[],state.scenario.frontageEdge,state.scenario.roadWidth,state.scenario.otherClearance]);
  if(geometryKey!==envelopeCacheKey){
    envelopeCacheKey=geometryKey;
    cachedEnvelope=valid?edgeEnvelope(state.plot,state.scenario):[];
    cachedSlices=valid?envelopeSlices(state.plot,state.scenario):empty;
    cachedRoadGuides=valid?assumedRoadGuides():empty;
  }
  const env=cachedEnvelope;
  q<HTMLElement>('envelope-note').hidden=!valid;
  const front=plotValid&&roadAccess&&roadAccess.frontageEdge!==null?[state.plot[state.scenario.frontageEdge],state.plot[(state.scenario.frontageEdge+1)%state.plot.length]]:[];
  if(map?.getSource('plot')){
    setSource('plot',plotValid?fc([state.plot]):empty);
    setSource('outline',state.plot.length>=2?{type:'FeatureCollection',features:[{type:'Feature',properties:{},geometry:{type:'LineString',coordinates:[...state.plot,...(plotValid?[state.plot[0]]:[])]}}]}:empty);
    setSource('envelope',fc(env));
    setSource('envelope-slices',cachedSlices);
    setSource('road-guides',cachedRoadGuides);
    setSource('frontage',front.length?{type:'FeatureCollection',features:[{type:'Feature',properties:{},geometry:{type:'LineString',coordinates:front}}]}:empty);
    setSource('massing',valid&&state.options[state.selected]?fc([state.options[state.selected].footprint]):empty);
    const floor=state.options[state.selected];
    setSource('floor-bands',valid&&floor?floorBands(floor):empty);
    map?.setPaintProperty('massing-extrusion','fill-extrusion-height',floor?floor.floors*floor.floorHeight:0);
  }
  {
    for(const marker of markers) marker.remove();markers=[];
    if(map?.getSource('plot')) state.plot.forEach((p,i)=>{const el=document.createElement('button');el.className='vertex';el.title=`Drag plot corner ${i+1}`;const marker=new maplibregl.Marker({element:el,draggable:true}).setLngLat(p).addTo(map!);marker.on('drag',()=>{state.plot[i]=[marker.getLngLat().lng,marker.getLngLat().lat];previewDrag('plot')});marker.on('dragend',()=>{state.plot[i]=[marker.getLngLat().lng,marker.getLngLat().lat];sync('untouched')});markers.push(marker);});
    if(map?.getSource('plot')&&valid&&state.options[state.selected]) state.options[state.selected].footprint.forEach((p,i)=>{const el=document.createElement('button');el.className='vertex footprint-vertex';el.title=`Drag concept corner ${i+1}`;const marker=new maplibregl.Marker({element:el,draggable:true}).setLngLat(p).addTo(map!);marker.on('drag',()=>{state.options[state.selected].footprint[i]=[marker.getLngLat().lng,marker.getLngLat().lat];previewDrag('footprint')});marker.on('dragend',()=>{state.options[state.selected].footprint[i]=[marker.getLngLat().lng,marker.getLngLat().lat];state.edited={...state.edited,[state.options[state.selected].name]:true};sync(false)});markers.push(marker);});
  }
  const drawButton=q<HTMLButtonElement>('draw');
  drawButton.setAttribute('aria-pressed',String(state.draw));
  drawButton.textContent=state.draw?'Drawing':'Draw plot';
  q<HTMLElement>('drawing-indicator').hidden=!state.draw;
  document.querySelector('.map-wrap')!.classList.toggle('is-drawing',state.draw);
  q<HTMLElement>('banner').textContent=state.error|| (state.draw?'':plotValid&&!roadReady?'Choose road inputs · '+roadAccess?.reason:valid?'':'');
  q<HTMLElement>('plot-provenance').textContent=plotValid?plotProvenance(state.plot).label:'';
  q<HTMLSelectElement>('frontage-mode').value=state.frontageMode;
  const mappedFrontage=roadAccess?.frontageSource==='mapped';
  q<HTMLElement>('frontage-controls').hidden=mappedFrontage;
  q<HTMLButtonElement>('adjust-frontage').hidden=!mappedFrontage;
  q<HTMLSelectElement>('road-width-mode').value=state.roadWidthMode;
  q<HTMLElement>('frontage-basis').textContent=roadAccess?.frontageSource==='mapped'?`Mapped frontage · edge ${state.scenario.frontageEdge+1}`:roadAccess?.frontageSource==='manual'?'Manual frontage':`Automatic frontage unresolved. ${roadAccess?.reason||'Draw a valid plot.'} Choose Manual to select an edge.`;
  q<HTMLElement>('road-basis').textContent=roadAccess?.widthSource==='mapped'?'Mapped ROW · legal width unverified.':roadAccess?.widthSource==='manual'?'Manual width · assumed.':`Automatic ROW width unresolved. ${roadAccess?.reason||'Draw a valid plot.'} Choose Manual and enter a width to continue.`;
  const width=roadAccess?.roadWidth??null;
  q<HTMLElement>('road-value').textContent=width===null?'Unknown':`${Number.isInteger(width*2)?width.toFixed(1):width} m`;
  q<HTMLInputElement>('road').step=width!==null&&!Number.isInteger(width*2)?'any':'0.5';
  q<HTMLInputElement>('road').value=String(width??initialScenario.roadWidth);
  q<HTMLInputElement>('road').setAttribute('aria-valuetext',width===null?'Unknown · move slider to enter a manual width':`${width} metres`);
  q<HTMLSelectElement>('building-type').value=state.buildingType;
  q<HTMLSelectElement>('building-type').disabled=plotValid&&!roadReady;
  q<HTMLSelectElement>('use').value=state.use;
  q<HTMLSelectElement>('use').disabled=plotValid&&!roadReady;
  q<HTMLSelectElement>('use').title=plotValid&&!roadReady?'Resolve road inputs before changing building use':'';
  q<HTMLSelectElement>('frontage').innerHTML=(roadAccess?.frontageEdge===null?'<option value="" disabled>Unknown · select an edge manually</option>':'')+(state.plot.map((_,i)=>`<option value="${i}">Edge ${i+1} · corner ${i+1} → ${(i+1)%state.plot.length+1}</option>`).join('')||'<option value="0">Draw a plot first</option>');
  q<HTMLSelectElement>('frontage').value=roadAccess?.frontageEdge===null?'':String(state.scenario.frontageEdge);
  q<HTMLSelectElement>('frontage').disabled=!plotValid;
  q<HTMLInputElement>('other-clearance').value=String(state.scenario.otherClearance);
  q<HTMLInputElement>('open-ground').checked=state.scenario.openGround;
  const officeAllFloors=q<HTMLInputElement>('office-all-floors');
  officeAllFloors.checked=state.scenario.officeAllFloors;
  officeAllFloors.parentElement!.style.display=state.use==='office'?'flex':'none';
  (officeAllFloors.parentElement!.nextElementSibling as HTMLElement).style.display=state.use==='office'?'':'none';
  q<HTMLSelectElement>('road-network').value=state.scenario.roadNetwork;
  q<HTMLSelectElement>('station').value=state.scenario.station;
  const current=valid?state.options[state.selected]:undefined;
  const selected=current;
  const program=current?.program||emptyProgram();
  const evaluations=valid?state.options.map(option=>evaluateScenario(state.plot,option,state.use,state.scenario)):[];
  const selectedChecks=evaluations[state.selected]||[];
  const siteArea=valid?area(state.plot):0;
  const plateArea=current&&!validatePlot(current.footprint)?area(current.footprint):null;
  const grossArea=plateArea===null||!current?null:plateArea*current.floors;
  const precise=(value:number)=>value.toLocaleString(undefined,{minimumFractionDigits:2,maximumFractionDigits:2});
  const openArea=(field:'osrOpenArea'|'bmaOpenArea',checkName:string)=>{
    const check=selectedChecks.find(check=>check.name===checkName);
    if(!check||!['pass','fail'].includes(check.state)||plateArea===null)return null;
    return typeof program[field]==='number'?program[field]:state.scenario.openGround?Math.max(0,siteArea-plateArea):null;
  };
  const osrArea=openArea('osrOpenArea','R5 open space');
  const bmaArea=openArea('bmaOpenArea','BMA ground open');
  const capacityRow=(label:string,value:string)=>`<div class="capacity-row"><span>${label}</span><strong>${value}</strong></div>`;
  q<HTMLElement>('summary').innerHTML=valid?`<div class="metric"><strong>${displayArea(siteArea)}</strong><span>m² plot area</span></div>${current?`<div class="capacity-group"><h3>FAR floor area</h3>${capacityRow('Proposed',grossArea===null?'Unknown':`${precise(grossArea)} m² · ${precise(grossArea/siteArea)}:1`)}${capacityRow('Allowed · FAR 4:1',`${precise(siteArea*4)} m²`)}${capacityRow('Remaining',grossArea===null?'Unknown':`${precise(siteArea*4-grossArea)} m²`)}</div><div class="capacity-group"><h3>OSR open area</h3>${capacityRow('Required · 7.5% of gross',grossArea===null?'Unknown':`${precise(grossArea*.075)} m²`)}${capacityRow('Provided',osrArea===null?'Unknown':`${precise(osrArea)} m²${grossArea?` · ${precise(osrArea/grossArea*100)}% of gross`:''}`)}${numericInput('osrOpenArea','Enter qualifying OSR open area, m²',program.osrOpenArea,'0.1')}<p class="note">Measured value overrides the unbuilt-ground assumption.</p></div><div class="capacity-group"><h3>BMA ground open area</h3>${capacityRow(`Required · ${state.use==='residential'?'30':'10'}% of plot`,`${precise(siteArea*(state.use==='residential'?.3:.1))} m²`)}${capacityRow('Provided',bmaArea===null?'Unknown':`${precise(bmaArea)} m² · ${precise(bmaArea/siteArea*100)}% of plot`)}${numericInput('bmaOpenArea','Enter qualifying BMA ground open area, m²',program.bmaOpenArea,'0.1')}<p class="note">Measured value overrides the unbuilt-ground assumption.</p></div>`:''}<p class="note">Frontage clearance ${roadInset(state.scenario.roadWidth).toFixed(1)} m; other edges ${state.scenario.otherClearance.toFixed(1)} m. The drawn boundary and clearances are scenario inputs.</p>`:'<p class="empty">Draw a valid plot to calculate capacity.</p>';
  q<HTMLElement>('concepts').innerHTML=valid?`<div class="section-title"><h3>${state.options.length===1?'One concept':state.options.length===0?'Concepts':'Compare concepts'}</h3><button id="regenerate">Regenerate</button></div><div class="comparison-grid">${state.options.map((option,i)=>{
    const checks=evaluations[i];
    const count=(status:string)=>checks.filter(check=>check.state===status).length;
    const plate=validatePlot(option.footprint)?null:area(option.footprint);
    const unsupported=checks.some(check=>check.state==='scope'&&['Supported height','Supported gross area'].includes(check.name));
    const headline=unsupported?'Outside supported scope':count('fail')?'Needs changes':'Scenario fits · legal checks unresolved';
    return `<button class="concept ${i===state.selected?'active':''}" data-index="${i}" aria-pressed="${i===state.selected}"><span class="concept-name">${String.fromCharCode(65+i)} · ${escapeHtml(option.name)}</span><span class="concept-status ${unsupported||count('fail')?'needs-changes':''}">${headline}</span><span class="concept-metrics"><span>Floors <strong>${option.floors}</strong></span><span>Height <strong>${(option.floors*option.floorHeight).toFixed(1)} m</strong></span><span>Gross <strong>${plate===null?'Unknown':`${precise(plate*option.floors)} m²`}</strong></span><span>Footprint <strong>${plate===null?'Unknown':`${precise(plate)} m²`}</strong></span><span>FAR <strong>${plate===null?'Unknown':`${precise(plate*option.floors/siteArea)}:1`}</strong></span></span><span class="concept-counts">${count('pass')} pass · ${count('fail')} fail<br>${count('conditional')} unknown · ${count('scope')} outside scope</span></button>`;
  }).join('')}</div>${state.options.length?'':'<p class="empty">No footprint fits the scenario envelope. Try a larger plot or smaller clearances.</p>'}`:'';
  const programOpen=Boolean(document.querySelector<HTMLDetailsElement>('#design-controls .program')?.open);
  q<HTMLElement>('design-controls').innerHTML=current?`<p class="note">Editing ${escapeHtml(current.name)}</p><label>Floors <input id="floors" type="number" min="1" max="20" value="${current.floors}"></label><label>Floor height, m <input id="floor-height" type="number" min="2.5" max="5" step="0.1" value="${current.floorHeight}"></label><details class="program" ${programOpen?'open':''}><summary>Design areas &amp; program</summary><p class="note">Blank values remain unverified unless an assumption applies.</p>${numericInput('plantingArea','Permeable planted area, m²',program.plantingArea,'0.1')}${state.use==='office'?`${numericInput('officeOperatingArea','Office operating area, m² (blank uses floor total)',program.officeOperatingArea,'0.1')}${numericInput('officeWorkArea','Office working-room area, m²',program.officeWorkArea,'0.1')}`:state.use==='hotel'?`${numericInput('hotelRooms','Hotel rooms',program.hotelRooms)}${numericInput('usableArea','EIA usable area, m²',program.usableArea,'0.1')}`:`${numericInput('residentialUnits','Total residential units',program.residentialUnits)}${numericInput('largeUnits','Units ≥60 m²',program.largeUnits)}${numericInput('usableArea','EIA usable area, m²',program.usableArea,'0.1')}`}${numericInput('parkingSpaces','Proposed parking spaces',program.parkingSpaces)}</details>`:'<p class="empty">Generate a concept to adjust its design.</p>';
  q<HTMLElement>('checks').innerHTML=selected?`<h3>Rules &amp; checks</h3>${selectedChecks.map(c=>`<details class="check"><summary class="check-summary"><span class="check-heading"><b>${escapeHtml(c.name)}</b><span class="check-state"><span class="dot ${c.state}" aria-hidden="true"></span>${c.state==='conditional'?'Unknown':c.state==='pass'?'Scenario pass':c.state==='fail'?'Fail':c.state==='scope'?'Outside scope':'Classification / N/A'}</span></span><strong>${escapeHtml(c.value)}</strong></summary><div class="check-details"><small>${escapeHtml(c.detail)}</small><a class="rule-source" href="${escapeHtml(ruleSource(c.name).url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(ruleSource(c.name).label)} ↗</a></div></details>`).join('')}${plateArea===null?'':`<table class="floor-ledger"><caption>Floor ledger · ${escapeHtml(selected.name)}</caption><thead><tr><th scope="col">Floor</th><th scope="col">Area, m²</th></tr></thead><tbody>${Array.from({length:selected.floors},(_,i)=>`<tr><th scope="row">${i+1}</th><td>${precise(plateArea)}</td></tr>`).join('')}</tbody><tfoot><tr><th scope="row">Total</th><td>${precise(Array.from({length:selected.floors},()=>plateArea).reduce((sum,value)=>sum+value,0))}</td></tr></tfoot></table><p class="note">Repeated floors · total calculated before rounding.</p>`}`:'';
  if(plotValid&&!roadReady){
    const prompt=`<div class="road-input-required"><h3>Choose road inputs</h3><p>${escapeHtml(roadAccess?.reason||'Road access is unresolved.')}</p><p class="note">Select a frontage or enter a road width in Site.</p><button type="button" id="choose-road-inputs">Review road inputs</button></div>`;
    q<HTMLElement>('concepts').innerHTML=prompt;
    q<HTMLElement>('summary').innerHTML='<p class="empty">Choose road inputs to calculate capacity.</p>';
    q<HTMLElement>('choose-road-inputs').onclick=()=>{document.querySelector<HTMLDetailsElement>('.controls-panel')!.open=true;q<HTMLElement>('frontage-mode').closest('details.input-group')?.setAttribute('open','');q<HTMLElement>(roadAccess?.frontageSource==='mapped'?'road-width-mode':'frontage-mode').focus();};
  }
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
  for(const id of ['envelope-slices','floor-bands','road-guides'])map?.addSource(id,{type:'geojson',data:empty});
  map?.addLayer({id:'plot-fill',type:'fill',source:'plot',paint:{'fill-color':'#dcebdc','fill-opacity':0.42}});
  map?.addLayer({id:'envelope-fill',type:'fill',source:'envelope',paint:{'fill-color':'#598cca','fill-opacity':0.32}});
  map?.addLayer({id:'massing-extrusion',type:'fill-extrusion',source:'massing',paint:{'fill-extrusion-color':'#0c6558','fill-extrusion-opacity':1,'fill-extrusion-height':0}});
  map?.addLayer({id:'floor-band-extrusion',type:'fill-extrusion',source:'floor-bands',paint:{'fill-extrusion-color':'#dce9df','fill-extrusion-opacity':0.9,'fill-extrusion-base':['get','base'],'fill-extrusion-height':['get','height']}});
  // Transparent extrusions still write depth: draw the enclosing envelope after
  // the building and floor bands so its front faces blend over the visible mass.
  map?.addLayer({id:'envelope-extrusion',type:'fill-extrusion',source:'envelope-slices',paint:{'fill-extrusion-color':'#679ee0','fill-extrusion-opacity':0.12,'fill-extrusion-base':['get','base'],'fill-extrusion-height':['get','height']}});
  map?.addLayer({id:'road-boundary-guides',type:'line',source:'road-guides',filter:['!=',['get','kind'],'center'],paint:{'line-color':'#ac713d','line-width':2,'line-dasharray':[3,2]}});
  map?.addLayer({id:'road-centerline-guide',type:'line',source:'road-guides',filter:['==',['get','kind'],'center'],paint:{'line-color':'#ac713d','line-width':1.5,'line-dasharray':[6,3,1,3]}});
  map?.addLayer({id:'road-guide-labels',type:'symbol',source:'road-guides',layout:{'symbol-placement':'line','text-field':['get','label'],'text-font':['Noto Sans Regular'],'text-size':10,'text-offset':[0,1]},paint:{'text-color':'#805026','text-halo-color':'#fff','text-halo-width':1.5}});
  map?.addLayer({id:'plot-line',type:'line',source:'outline',paint:{'line-color':'#075a4d','line-width':3,'line-dasharray':[2,1]}});
  map?.addLayer({id:'frontage-line',type:'line',source:'frontage',paint:{'line-color':'#d27827','line-width':6}});
  sync(false);
  updateMapDisplay();
  installOfficialContext();
  void installLocalContext(map!,()=>!state.draw).then(()=>{localContextState='loaded';installOfficialContext();updateMapDisplay();updateContext();}).catch(()=>{localContextState='failed';updateContext();});
});
map?.on('pitchend',updateMapDisplay);
map?.on('moveend',persistStudy);
q<HTMLButtonElement>('view-2d').onclick=()=>map?.easeTo({pitch:0});
q<HTMLButtonElement>('view-3d').onclick=()=>map?.easeTo({pitch:55});
q<HTMLButtonElement>('fit-site').onclick=()=>{
  if(!map||!state.plot.length)return;
  const bounds=new maplibregl.LngLatBounds(state.plot[0],state.plot[0]);
  state.plot.forEach(p=>bounds.extend(p));
  map.fitBounds(bounds,{padding:70,maxZoom:20,pitch:map.getPitch(),bearing:map.getBearing()});
};
q<HTMLInputElement>('toggle-envelope').onchange=()=>{updateMapDisplay();persistStudy();};
q<HTMLInputElement>('toggle-context').onchange=()=>{updateMapDisplay();updateContext();persistStudy();};
const mapResizeObserver=new ResizeObserver(()=>map?.resize());
mapResizeObserver.observe(document.querySelector('.map-wrap')!);
const compactInspector=window.matchMedia('(min-width:901px) and (max-width:1100px)');
const arrangeInspector=()=>{const panel=document.querySelector<HTMLDetailsElement>('.results-panel')!;panel.open=!compactInspector.matches;};
compactInspector.addEventListener('change',arrangeInspector);
arrangeInspector();
map?.on('click',(e:MapMouseEvent)=>{if(!state.draw)return;state.plot.push([e.lngLat.lng,e.lngLat.lat]);sync(false)});
q<HTMLButtonElement>('draw').onclick=()=>{if(state.draw){finishDrawing();return;}map?.getContainer().querySelectorAll<HTMLButtonElement>('.maplibregl-popup-close-button').forEach(button=>button.click());state.draw=true;state.frontageMode='auto';state.roadWidthMode='auto';state.plot=[];state.options=[];state.edited={};state.programsByUse={residential:{},office:{},hotel:{}};state.scenario={...initialScenario};sync(false)};
function finishDrawing(){const wasDrawing=state.draw;state.draw=false;if(!validatePlot(state.plot))sync(wasDrawing||state.options.length===0?'all':false);else sync(false)}
q<HTMLButtonElement>('finish').onclick=finishDrawing;
q<HTMLButtonElement>('drawing-done').onclick=finishDrawing;
document.addEventListener('keydown',event=>{if(event.key==='Escape'&&state.draw){event.preventDefault();finishDrawing();}});
q<HTMLButtonElement>('undo').onclick=()=>{state.plot.pop();sync(state.draw?false:'untouched')};
q<HTMLButtonElement>('clear').onclick=()=>{state={...initial,scenario:{...initialScenario},programsByUse:{residential:{},office:{},hotel:{}},edited:{}};sync(false)};
q<HTMLSelectElement>('building-type').onchange=e=>{state.programsByUse[state.use]={...state.programsByUse[state.use],...Object.fromEntries(state.options.map(o=>[o.name,o.program||emptyProgram()]))};state.buildingType=(e.target as HTMLSelectElement).value as BuildingType;state.use=buildingUse(state.buildingType);sync('all')};
q<HTMLSelectElement>('use').onchange=e=>{state.programsByUse[state.use]={...state.programsByUse[state.use],...Object.fromEntries(state.options.map(o=>[o.name,o.program||emptyProgram()]))};state.use=(e.target as HTMLSelectElement).value as Use;state.buildingType=state.use==='office'?'office':state.use==='hotel'?'hotel':'condo';sync('all')};
q<HTMLButtonElement>('adjust-frontage').onclick=()=>{state.frontageMode='manual';sync('untouched');q<HTMLSelectElement>('frontage').focus();};
q<HTMLSelectElement>('frontage-mode').onchange=e=>{state.frontageMode=(e.target as HTMLSelectElement).value as RoadMode;sync('untouched')};
q<HTMLSelectElement>('road-width-mode').onchange=e=>{state.roadWidthMode=(e.target as HTMLSelectElement).value as RoadMode;sync('untouched')};
q<HTMLInputElement>('road').oninput=e=>{state.roadWidthMode='manual';state.scenario.roadWidth=Number((e.target as HTMLInputElement).value);sync('untouched')};
q<HTMLSelectElement>('frontage').onchange=e=>{state.frontageMode='manual';state.scenario.frontageEdge=Number((e.target as HTMLSelectElement).value);sync('untouched')};
q<HTMLInputElement>('other-clearance').onchange=e=>{state.scenario.otherClearance=Math.max(0,Math.min(10,Number((e.target as HTMLInputElement).value)||0));sync('untouched')};
q<HTMLInputElement>('open-ground').onchange=e=>{state.scenario.openGround=(e.target as HTMLInputElement).checked;sync(false)};
q<HTMLInputElement>('office-all-floors').onchange=e=>{state.scenario.officeAllFloors=(e.target as HTMLInputElement).checked;sync(false)};
q<HTMLSelectElement>('road-network').onchange=e=>{state.scenario.roadNetwork=(e.target as HTMLSelectElement).value as EvidenceChoice;sync(false)};
q<HTMLSelectElement>('station').onchange=e=>{state.scenario.station=(e.target as HTMLSelectElement).value as EvidenceChoice;sync(false)};

function loadExample(){
  if(state.plot.length&&!window.confirm(`Replace the current plot, concepts and inputs with the residential example? Copy the current URL first if you want to keep this study.`))return;
  const plot=primaryPlot.map(p=>[...p] as Point);
  const options=primaryOptions();
  const use=primaryUse;
  const programsByUse:State['programsByUse']={residential:{},office:{},hotel:{}};
  programsByUse[use]=Object.fromEntries(options.map(option=>[option.name,option.program||emptyProgram()]));
  state={...initial,frontageMode:'manual',roadWidthMode:'manual',plot,options,scenario:{...primaryScenario},use,buildingType:'condo',programsByUse,edited:{}};
  sync(false);
  const bounds=new maplibregl.LngLatBounds(plot[0],plot[0]);
  plot.forEach(point=>bounds.extend(point));
  map?.flyTo({center:bounds.getCenter(),zoom:19.0,pitch:55,bearing:-15});
}
q<HTMLButtonElement>('demo').onclick=loadExample;

sync(false);
updateContext();
void officialPanel.load();
