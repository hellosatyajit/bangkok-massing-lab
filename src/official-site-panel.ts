import * as maplibregl from 'maplibre-gl';
import {convertFilter} from '@maplibre/maplibre-gl-style-spec';
import officialSiteDataUrl from '/data/official-site.json?url';
import {officialBuildingContext,parseOfficialSiteData,screenOfficialSite,type OfficialSiteData} from './official-site';
import type {Point} from './engine';

type Screening=ReturnType<typeof screenOfficialSite>;
type SiteInput={plot:Point[];frontageEdge:number};
const safeUrl=(value:unknown):string|null=>{try{const url=new URL(String(value));return ['https:','http:'].includes(url.protocol)?url.href:null;}catch{return null;}};
const paragraph=(parent:HTMLElement,text:string,className='note')=>{const node=document.createElement('p');node.className=className;node.textContent=text;parent.append(node);return node;};
function sourceLink(parent:HTMLElement,url:string,label:string){const href=safeUrl(url);if(!href){paragraph(parent,label);return;}const link=document.createElement('a');link.href=href;link.textContent=label;link.target='_blank';link.rel='noopener noreferrer';parent.append(link);}

/** Derived screening stays separate from the user's scenario and evidence records. */
export function mountOfficialSitePanel(root:HTMLElement,getInput:()=>SiteInput,apply:(screening:Screening,data:OfficialSiteData)=>void,onLoad:()=>void){
  let data:OfficialSiteData|null=null;
  let loadStatus:'loading'|'loaded'|'failed'='loading';
  let error='';
  let renderKey='';
  const derive=()=>data?screenOfficialSite(data,getInput().plot,getInput().frontageEdge):null;
  function update(){
    const input=getInput(),key=JSON.stringify([input,loadStatus,error]);
    if(key===renderKey)return;
    renderKey=key;
    root.replaceChildren();
    const title=document.createElement('h3');title.textContent='Mapped site evidence';root.append(title);
    paragraph(root,'Automatic frontage and ROW width follow mapped road access where unambiguous. Official GIS screening supports a study; it does not authenticate title boundaries, legal right of way or authority approval.');
    if(loadStatus==='loading'){paragraph(root,'Loading official mapped evidence…','note official-status');return;}
    if(loadStatus==='failed'||!data){paragraph(root,`Official mapped evidence unavailable. ${error} OSM map context remains independent.`,'note official-status');return;}
    const screening=derive()!;
    if(data.status!=='ready')paragraph(root,`Official mapped evidence unavailable. ${data.message||'No official features were retrieved.'} OSM map context remains independent.`,'note official-status');
    paragraph(root,`Zone: ${screening.zone.label}`,'note official-zone');
    if(screening.zone.subzones.length)paragraph(root,`Mapped subzones: ${screening.zone.subzones.join(', ')}`);
    if(['outside','crossing'].includes(screening.zone.status))paragraph(root,'R5 results hypothetical — the whole plot is not contained in the supported mapped zone.','official-warning');
    paragraph(root,`Selected frontage: ${screening.road.label}`,'note official-road');
    const road=screening.road;
    if(road.name)paragraph(root,`Road: ${road.name}`);
    if(road.width!==null)paragraph(root,`Mapped ${road.status==='surface'?'surface width':'width'}: ${road.width} m${road.status==='surface'?' — display only; surface width is not right-of-way width.':''}`);
    if(road.sourceUrl)sourceLink(root,road.sourceUrl,'Road layer source ↗');
    const canApply=road.status==='row'&&road.width!==null&&Number.isFinite(road.width)&&road.width>=3&&road.width<=24;
    if(canApply){
      const button=document.createElement('button');button.type='button';button.id='apply-official-road';button.textContent=`Use mapped ROW · ${road.width} m`;
      button.onclick=()=>{
        // A click may arrive after an edit or asynchronous data load. Re-derive and
        // compare against the displayed input before applying its exact value.
        if(JSON.stringify([getInput(),loadStatus,error])!==key){update();return;}
        const current=derive();
        if(data&&current?.road.status==='row'&&current.road.width===road.width)apply(current,data);
      };
      root.append(button);
      paragraph(root,'Automatic width follows the selected frontage using mapped ROW evidence. Use this button to restore Automatic width. Public-road/network conditions and station eligibility remain separate assumptions.');
    }else if(road.status==='row'&&road.width!==null)paragraph(root,'Mapped width is outside the study input range of 3–24 m; it cannot be applied.');
    paragraph(root,`Retrieved: ${data.retrievedAt||'No successful retrieval'}`);
    const details=document.createElement('details');details.className='help-details';const summary=document.createElement('summary');summary.textContent='Official layer sources';details.append(summary);
    for(const source of data.sources){sourceLink(details,source.url,`${source.id} · ${source.featureCount===undefined?'feature count unavailable':`${source.featureCount} features`} ↗`);if(source.sha256)paragraph(details,`SHA-256: ${source.sha256}`);}
    root.append(details);
  }
  async function load(){
    try{
      const response=await fetch(officialSiteDataUrl);
      if(!response.ok)throw new Error(`Bundle request failed (${response.status}).`);
      data=parseOfficialSiteData(await response.json());
      if(!data)throw new Error('The official bundle could not be validated.');
      loadStatus='loaded';
    }catch(reason){data=null;loadStatus='failed';error=reason instanceof Error?reason.message:'Bundle could not be loaded.';}
    update();onLoad();
  }
  update();
  return {update,load,getData:()=>data,export:()=>({loadStatus,error:error||null,screening:derive(),sources:data?.sources??[],bundleStatus:data?.status??'unavailable',retrievedAt:data?.retrievedAt??null})};
}

const filtered=new WeakMap<maplibregl.Map,Set<string>>();
const popupBound=new WeakSet<maplibregl.Map>();
/** Independent layers; absent or unavailable official data never suppresses OSM. */
export function installOfficialSiteContext(map:maplibregl.Map,data:OfficialSiteData|null,visible:boolean){
  if(data?.status!=='ready'||!map.getSource('plot'))return;
  const before=map.getLayer('plot-fill')?'plot-fill':undefined;
  if(!map.getSource('official-coverage'))map.addSource('official-coverage',{type:'geojson',data:data.zones});
  if(!map.getLayer('official-coverage-line'))map.addLayer({id:'official-coverage-line',type:'line',source:'official-coverage',paint:{'line-color':'#8d78a5','line-width':2,'line-dasharray':[4,3],'line-opacity':0.7}},before);
  const buildings=officialBuildingContext(data);
  if(buildings.features.length){
    if(!map.getSource('official-buildings'))map.addSource('official-buildings',{type:'geojson',data:buildings});
    if(!map.getLayer('official-buildings-extrusion'))map.addLayer({id:'official-buildings-extrusion',type:'fill-extrusion',source:'official-buildings',paint:{'fill-extrusion-color':'#a9b5af','fill-extrusion-opacity':0.8,'fill-extrusion-base':0,'fill-extrusion-height':['coalesce',['get','height'],6]}},before);
    const [w,s,e,n]=data.bounds;
    const outside:maplibregl.ExpressionSpecification=['!',['within',{type:'Polygon',coordinates:[[[w,s],[e,s],[e,n],[w,n],[w,s]]]}]];
    let done=filtered.get(map);if(!done){done=new Set();filtered.set(map,done);}
    for(const layer of map.getStyle().layers){
      if(done.has(layer.id)||!((('source-layer' in layer)&&layer['source-layer']==='building')||layer.id==='local-context-buildings'))continue;
      const original=map.getFilter(layer.id);map.setFilter(layer.id,original?['all',convertFilter(original),outside]:outside);done.add(layer.id);
    }
    if(!popupBound.has(map)){
      map.on('click','official-buildings-extrusion',event=>{
        const properties=event.features?.[0]?.properties;if(!properties)return;
        new maplibregl.Popup({maxWidth:'300px',className:'official-building-popup'}).setLngLat(event.lngLat).setText([
          String(properties.BL_NAME||'BMA building footprint'),`Record: ${properties.OBJECTID ?? 'Unknown'}`,
          `Shown height: ${properties.height} m · ${properties.heightBasis}`,`Recorded storeys: ${properties.BL_NSTOREY ?? 'Unknown'}`,
          ...(properties.heightWarning?[String(properties.heightWarning)]:[]),
          `Source survey year: ${properties.UPDATE_YEAR||'Unspecified'}`,`Retrieved: ${data.retrievedAt}`,
          `Source: ${properties.sourceLayer}`,'Estimates use storeys × 3.2 m, or 6 m fallback. Original attributes are retained in the downloadable data bundle.',
        ].join('\n')).addTo(map);
      });popupBound.add(map);
    }
  }
  setOfficialSiteContextVisible(map,visible);
}
export function setOfficialSiteContextVisible(map:maplibregl.Map,visible:boolean){
  for(const id of ['official-coverage-line','official-buildings-extrusion'])if(map.getLayer(id))map.setLayoutProperty(id,'visibility',visible?'visible':'none');
}
