import * as turf from '@turf/turf';
import proj4 from 'proj4';

export type Point = [number, number];
export type Use = 'residential' | 'office';
export type EvidenceChoice = 'yes' | 'no' | 'unknown';
export type Program = {
  plantingArea: number | null;
  officeOperatingArea: number | null;
  officeWorkArea: number | null;
  residentialUnits: number | null;
  largeUnits: number | null;
  usableArea: number | null;
  parkingSpaces: number | null;
};
export type Scenario = {
  frontageEdge: number;
  roadWidth: number;
  otherClearance: number;
  openGround: boolean;
  officeAllFloors: boolean;
  roadNetwork: EvidenceChoice;
  station: EvidenceChoice;
};
export type Option = { name: string; footprint: Point[]; floors: number; floorHeight: number; program?: Program };
export type Check = { name: string; value: string; state: 'pass' | 'fail' | 'conditional' | 'na' | 'scope'; detail: string };
export const emptyProgram = (): Program => ({plantingArea:null,officeOperatingArea:null,officeWorkArea:null,residentialUnits:null,largeUnits:null,usableArea:null,parkingSpaces:null});
const utm = '+proj=utm +zone=47 +datum=WGS84 +units=m +no_defs';
export const toMeters = (p: Point): Point => proj4('EPSG:4326', utm, p) as Point;
export const toLngLat = (p: Point): Point => proj4(utm, 'EPSG:4326', p) as Point;
const close = (ring: Point[]) => [...ring, ring[0]];
export const polygon = (ring: Point[]) => turf.polygon([close(ring)]);
export const area = (ring: Point[]) => {
  const points=ring.map(toMeters);
  return Math.abs(points.reduce((sum,p,i)=>{
    const next=points[(i+1)%points.length];
    return sum+p[0]*next[1]-next[0]*p[1];
  },0))/2;
};
export const displayArea = (value: number) =>
  value < 10000 && value >= 9999.5 ? '<10,000' : Math.round(value).toLocaleString();

export function validatePlot(ring: Point[]): string | null {
  if (ring.length < 3 || ring.length > 200) return 'Draw 3–200 corners.';
  if (ring.some(([x,y]) => !Number.isFinite(x) || !Number.isFinite(y) || x < 100 || x > 101 || y < 13 || y > 14)) return 'This release supports Bangkok plots near the R5 study area.';
  const lines = close(ring).map(toMeters);
  const cross = (a: Point,b: Point,c: Point) => (b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
  const onSegment = (a: Point,b: Point,p: Point) => {
    const length=Math.hypot(b[0]-a[0],b[1]-a[1]);
    return Math.abs(cross(a,b,p))<=1e-8*length &&
      p[0]>=Math.min(a[0],b[0])-1e-8 && p[0]<=Math.max(a[0],b[0])+1e-8 &&
      p[1]>=Math.min(a[1],b[1])-1e-8 && p[1]<=Math.max(a[1],b[1])+1e-8;
  };
  for (let i=0;i<ring.length;i++) {
    if (Math.hypot(lines[i+1][0]-lines[i][0],lines[i+1][1]-lines[i][1])<=1e-8) return 'Plot edges have zero length. Move or remove a corner.';
  }
  for (let i=0;i<ring.length;i++) {
    const a=lines[i], b=lines[i+1], c=lines[(i+2)%ring.length];
    const abx=b[0]-a[0], aby=b[1]-a[1], bcx=c[0]-b[0], bcy=c[1]-b[1];
    if (Math.abs(cross(a,b,c))<=1e-8*Math.hypot(abx,aby) && abx*bcx+aby*bcy<0) return 'Plot edges overlap. Move a corner to remove the overlap.';
  }
  for (let i=0;i<ring.length;i++) for (let j=i+1;j<ring.length;j++) {
    if (Math.abs(i-j)<=1 || (i===0 && j===ring.length-1)) continue;
    const a=lines[i], b=lines[i+1], c=lines[j], d=lines[j+1];
    const abc=cross(a,b,c), abd=cross(a,b,d), cda=cross(c,d,a), cdb=cross(c,d,b);
    if ((abc>0 && abd<0 || abc<0 && abd>0) && (cda>0 && cdb<0 || cda<0 && cdb>0) ||
      onSegment(a,b,c) || onSegment(a,b,d) || onSegment(c,d,a) || onSegment(c,d,b)) return 'Plot edges cross or touch. Move a corner to remove the intersection.';
  }
  if (area(ring)<30) return 'Plot is smaller than 30 m².';
  return null;
}

export function inset(ring: Point[], meters: number): Point[][] {
  const buffered = turf.buffer(polygon(ring), -meters, {units:'meters',steps:8});
  if (!buffered) return [];
  const polys = buffered.geometry.type==='Polygon' ? [buffered.geometry.coordinates] : buffered.geometry.coordinates;
  return polys.map(poly => poly[0].slice(0,-1) as Point[]).filter(p => p.length>=3);
}

export function roadInset(width: number): number {
  return width<10?Math.max(3,6-width/2):width<=20?Math.max(2,width/10):2;
}

// Removes the clearance strip of each actual segment, so concave plots may split
// into multiple envelopes. This is user-supplied scenario geometry, not a legal setback.
export function edgeEnvelope(ring: Point[], scenario: Scenario): Point[][] {
  if (validatePlot(ring)) return [];
  let remaining: GeoJSON.Feature<GeoJSON.Polygon | GeoJSON.MultiPolygon> | null = polygon(ring);
  for (let i=0;i<ring.length && remaining;i++) {
    const distance=i===scenario.frontageEdge?roadInset(scenario.roadWidth):scenario.otherClearance;
    if (!Number.isFinite(distance) || distance<0) return [];
    if (distance===0) continue;
    const edge=turf.lineString([ring[i],ring[(i+1)%ring.length]]);
    const strip=turf.buffer(edge,distance,{units:'meters',steps:8});
    if (!strip) return [];
    remaining=turf.difference(turf.featureCollection([remaining,strip]));
  }
  if (!remaining) return [];
  const polys=remaining.geometry.type==='Polygon'?[remaining.geometry.coordinates]:remaining.geometry.coordinates;
  return polys.map(poly=>poly[0].slice(0,-1) as Point[]).filter(p=>p.length>=3 && area(p)>=30);
}

function candidate(envelopes: Point[][], scale: number, independent=false, seed:Point[]|null=null): Point[] | null {
  let best: Point[] | null = seed, bestArea=seed?area(seed):0;
  const ratios=[0.95,0.85,0.7,0.55,0.4,0.25,0.12];
  // A long, narrow arm can hold a larger plate than a square-like pocket.
  // The independent pass prunes pairs smaller than the fast pass result.
  const pairs=independent?
    [0.95,0.85,0.7,0.55,0.4,0.25,0.12,0.08,0.04].flatMap(x=>[0.95,0.85,0.7,0.55,0.4,0.25,0.12,0.08,0.04].map(y=>[x,y] as Point)).sort((a,b)=>b[0]*b[1]-a[0]*a[1]):
    ratios.map(ratio=>[ratio,ratio] as Point);
  for (const env of envelopes) {
    const metric=env.map(toMeters);
    const edges=metric.map((p,i)=>[metric[(i+1)%metric.length][0]-p[0],metric[(i+1)%metric.length][1]-p[1]] as Point);
    const normalize=(angle:number)=>(angle%(Math.PI/2)+Math.PI/2)%(Math.PI/2);
    const orientations=[0,...edges.map(([dx,dy])=>({angle:normalize(Math.atan2(dy,dx)),length:Math.hypot(dx,dy)})).sort((a,b)=>b.length-a.length).map(e=>e.angle)]
      .filter((angle,i,all)=>all.findIndex(other=>Math.abs(other-angle)<0.02||Math.abs(other-angle)>Math.PI/2-0.02)===i).slice(0,12);
    const shape=polygon(env);
    for(const angle of orientations){
      const c=Math.cos(angle),s=Math.sin(angle);
      const local=metric.map(([x,y])=>[x*c+y*s,-x*s+y*c] as Point);
      const xs=local.map(p=>p[0]),ys=local.map(p=>p[1]);
      const minX=Math.min(...xs),maxX=Math.max(...xs),minY=Math.min(...ys),maxY=Math.max(...ys);
      const w=maxX-minX,h=maxY-minY;
      for(const [widthRatio,heightRatio] of pairs){
        const rw=w*widthRatio*scale,rh=h*heightRatio*scale;
        if(rw<0.5||rh<0.5||rw*rh<30||rw*rh<=bestArea)continue;
        let found=false;
        for(let ix=0;ix<7&&!found;ix++)for(let iy=0;iy<7;iy++){
          const x=minX+(w-rw)*ix/6,y=minY+(h-rh)*iy/6;
          const rect:Point[]=([[x,y],[x+rw,y],[x+rw,y+rh],[x,y+rh]] as Point[])
            .map(([u,v])=>toLngLat([u*c-v*s,u*s+v*c]));
          if(!turf.booleanWithin(polygon(rect),shape))continue;
          best=rect;bestArea=area(rect);found=true;break;
        }
        if(found)break;
      }
    }
  }
  return independent?best:candidate(envelopes,scale,true,best);
}

export function generate(ring: Point[], setback: number | Scenario, use: Use='residential'): Option[] {
  const envelopes=typeof setback==='number'?inset(ring,setback):edgeEnvelope(ring,setback);
  const wide=candidate(envelopes,1);
  if(!wide)return [];
  const metric=wide.map(toMeters);
  const center:Point=[metric.reduce((n,p)=>n+p[0],0)/metric.length,metric.reduce((n,p)=>n+p[1],0)/metric.length];
  const maxPlate=Math.min(0.7*area(ring),(use==='office'?999.9:9999)/4);
  const scale=area(wide)>maxPlate?Math.sqrt((maxPlate-0.001)/area(wide)):1;
  const wider=scale===1?wide:metric.map(([x,y])=>toLngLat([center[0]+(x-center[0])*scale,center[1]+(y-center[1])*scale]));
  const wideArea=area(wider);
  const preferredNarrowArea=Math.min(wideArea*0.72**2,use==='office'?299.9/6:Infinity);
  const narrowArea=preferredNarrowArea>=30?preferredNarrowArea:30+(wideArea-30)*0.5;
  const narrowScale=wideArea>30&&narrowArea<wideArea?Math.sqrt(narrowArea/wideArea):0;
  const narrow=narrowScale?wider.map(toMeters).map(([x,y])=>toLngLat([center[0]+(x-center[0])*narrowScale,center[1]+(y-center[1])*narrowScale])):[];
  if(validatePlot(wider))return [];
  const options:Option[]=[{name:'Wider · lower',footprint:wider,floors:4,floorHeight:3.2,program:emptyProgram()}];
  if(narrow.length&&!validatePlot(narrow))options.push({name:'Narrower · taller',footprint:narrow,floors:6,floorHeight:3.2,program:emptyProgram()});
  return options;
}

export function evaluate(plot: Point[], option: Option, use: Use, setback: number): Check[] {
  const site=area(plot), plate=area(option.footprint), gross=plate*option.floors;
  const open=site-plate, height=option.floors*option.floorHeight;
  const largeBuilding=gross>2000||(height>=15&&gross>1000);
  const envelopes=inset(plot,setback);
  const validFootprint=!validatePlot(option.footprint);
  const inside=validFootprint&&envelopes.some(p=>turf.booleanWithin(polygon(option.footprint),polygon(p)));
  const check=(name:string,ok:boolean,value:string,detail:string,conditionalOnPass=false): Check=>({name,value,state:ok?(conditionalOnPass?'conditional':'pass'):'fail',detail});
  return [
    check('Footprint geometry',validFootprint,'', 'Corners must form a simple polygon of at least 30 m².'),
    check('Inset envelope',inside,`${setback.toFixed(1)} m`, 'A surveyed plot boundary and applicable legal setback dimensions are needed to verify this indicative inset.',true),
    check('FAR 4:1',gross<=4*site,`${displayArea(gross)} / ${Math.round(site*4).toLocaleString()} m²`,'All repeated floor plates are counted; exclusions are not assumed.'),
    check('R5 open space',open>=0.075*gross,`${Math.round(open)} / ${Math.round(0.075*gross)} m²`,'A measured ground plan and qualifying open-space area are needed; residual unbuilt ground is only a candidate.',true),
    ...(use==='residential'?[check('Residential ground open',open>=0.3*site,`${Math.round(open)} / ${Math.round(0.3*site)} m²`,'A measured plot and ground-level layout are needed to verify qualifying open area under the BMA residential rule.',true)]:[]),
    check('Supported height',height<23,`${height.toFixed(1)} / 23 m`,'Generation scope is below the high-rise classification threshold.'),
    check('Supported gross area',gross<10000,`${displayArea(gross)} / 10,000 m²`,'Generation scope is below the extra-large-building threshold.'),
    {name:'BMA large building',value:largeBuilding?'Triggered':'Not triggered',state:'conditional',detail:largeBuilding?'Additional large-building requirements remain unchecked.':'The concept does not trigger the BMA large-building class by gross area and height; this is not an approval.'},
    {name:'Road and zoning evidence',value:'Unverified',state:'conditional',detail:'Legal road width, public status, opposite boundary, R5 parcel containment and overlays need authoritative evidence.'},
    ...(use==='office'?[{name:'Office use eligibility',value:'Unverified',state:'conditional' as const,detail:'Operating area over 300 m² requires qualifying road or station evidence; the ordinary-office exception ends at 1,000 m².'}]:[]),
    {name:'Planting, parking, EIA',value:'Requires design',state:'conditional',detail:'Planting must cover at least half of actual qualifying open area. Parking layout and EIA triggers need program details.'}
  ];
}

// A separate ledger for the declared scenario. Its green checks are explicitly
// conditional on the drawn parcel and user-supplied program being correct.
export function evaluateScenario(plot: Point[], option: Option, use: Use, scenario: Scenario): Check[] {
  const site=area(plot),plate=area(option.footprint),gross=plate*option.floors;
  const height=option.floors*option.floorHeight;
  const largeBuilding=gross>2000||(height>=15&&gross>1000);
  const program={...emptyProgram(),...option.program};
  const validFootprint=!validatePlot(option.footprint);
  const envelopes=edgeEnvelope(plot,scenario);
  const inside=validFootprint&&envelopes.some(p=>turf.booleanWithin(polygon(option.footprint),polygon(p)));
  const withinPlot=validFootprint&&turf.booleanWithin(polygon(option.footprint),polygon(plot));
  const open=scenario.openGround&&withinPlot?Math.max(0,site-plate):null;
  const known=(n:number|null):n is number=>n!==null&&Number.isFinite(n)&&n>=0;
  const check=(name:string,ok:boolean,value:string,detail:string):Check=>({name,value,state:ok?'pass':'fail',detail});
  const scopeCheck=(name:string,supported:boolean,value:string,detail:string):Check=>({name,value,state:supported?'pass':'scope',detail});
  const missing=(name:string,value:string,detail:string):Check=>({name,value,state:'conditional',detail});
  const notApplicable=(name:string,detail:string):Check=>({name,value:'—',state:'na',detail});
  const checks:Check[]=[
    check('Footprint geometry',validFootprint,'','Corners must form a simple polygon of at least 30 m².'),
    check('Scenario envelope',inside,`front ${roadInset(scenario.roadWidth).toFixed(1)} · other ${scenario.otherClearance.toFixed(1)} m`,'Pass/Fail uses the selected frontage edge and assumed clearances; legal setbacks and openings still require a survey and classification.'),
    check('FAR 4:1',gross<=4*site,`${displayArea(gross)} / ${Math.round(4*site).toLocaleString()} m²`,'Scenario floor area counts every repeated plate with no exclusions.'),
    open===null?missing('R5 open space','No valid ground area',withinPlot?'Declare that all residual ground is uncovered and qualifies, or provide a measured ground plan.':'The footprint must be inside the parcel before residual open area can be evaluated.'):
      check('R5 open space',open>=0.075*gross,`${Math.round(open)} / ${Math.round(0.075*gross)} m²`,'Scenario assumes every square metre outside the footprint qualifies as uncovered open area. This area test is independent of a setback failure.'),
    open===null?missing('BMA ground open','No ground plan','A ground layout and qualifying area are needed.'):
      check('BMA ground open',open>=(use==='residential'?0.3:0.1)*site,`${Math.round(open)} / ${Math.round((use==='residential'?0.3:0.1)*site)} m²`,'Residential uses 30% of plot area; the scenario assumes 10% applies to this ordinary office.'),
    scopeCheck('Supported height',height<23,`${height.toFixed(1)} / 23 m`,'At or above 23 m is outside this product’s evaluated scope, not automatically unlawful.'),
    scopeCheck('Supported gross area',gross<10000,`${displayArea(gross)} / 10,000 m²`,'At or above 10,000 m² is outside this product’s evaluated scope, not automatically unlawful.'),
    {name:'BMA large building',value:largeBuilding?'Triggered':'Not triggered',state:'na',detail:'Scenario classification from repeated plates and floor height. Legal area and height definitions need measured plans; a trigger activates additional requirements.'},
    missing('Legal site evidence','Unverified','Title/survey boundary, R5 containment and overlays, public road status, ROW edges and legal height datum require authoritative records.')
  ];
  if(use==='office'){
    const measuredOperating=known(program.officeOperatingArea);
    const operating=measuredOperating?program.officeOperatingArea:scenario.officeAllFloors?gross:null;
    const operatingLabel=operating===null?'':operating.toLocaleString('en-US',{maximumFractionDigits:measuredOperating?20:1});
    let office:Check;
    if(operating===null) office=missing('Office use eligibility','Operating area needed','Enter office operating area; it is separate from FAR and parking working-room area.');
    else if(operating>gross+0.01) office=check('Office use eligibility',false,`${operatingLabel} m²`,'Operating area exceeds the shown floor total; correct the program input.');
    else if(operating<=300) office=check('Office use eligibility',true,`${operatingLabel} / 300 m²`,'The R5 ordinary-office road/station exception is not needed at or below 300 m² operating area. Blank operating area uses the floor total when that assumption is enabled.');
    else if(operating>1000) office=check('Office use eligibility',false,`${operatingLabel} / 1,000 m²`,'The ordinary-office exception ends at 1,000 m² operating area.');
    else {
      const road=scenario.roadWidth>=12&&scenario.roadNetwork==='yes';
      const station=scenario.station==='yes';
      const roadUnknown=scenario.roadWidth>=12&&scenario.roadNetwork==='unknown';
      const stationUnknown=scenario.station==='unknown';
      office=road||station?check('Office use eligibility',true,`${operatingLabel} m²`,'Scenario uses a declared qualifying ≥12 m public-road network or eligible station within 500 m of its platform.'):
        roadUnknown||stationUnknown?missing('Office use eligibility',`${operatingLabel} m²`,'The road-network or station alternative has not been declared.'):
        check('Office use eligibility',false,`${operatingLabel} m²`,'Neither qualifying road nor station alternative is present in the supplied scenario.');
    }
    checks.push(office);
  }
  checks.push(open===null||!known(program.plantingArea)?missing('R5 planting','Area needed','Enter planted permeable area after declaring the qualifying open-area scenario.'):
    check('R5 planting',program.plantingArea>=0.5*open&&program.plantingArea<=open,`${Math.round(program.plantingArea)} / ${Math.round(0.5*open)} m²`,'Planting must cover at least half of actual qualifying open area and cannot exceed it.'));
  let requiredParking:number|null=null;
  if(use==='office'){
    if(known(program.officeWorkArea)) requiredParking=program.officeWorkArea>=300?Math.ceil(program.officeWorkArea/60):0;
  }else if(known(program.largeUnits)&&known(program.residentialUnits)&&program.largeUnits<=program.residentialUnits){
    requiredParking=program.largeUnits;
  }
  const largeMinimum=largeBuilding?Math.ceil(gross/120):null;
  if(largeMinimum!==null&&requiredParking!==null) requiredParking=Math.max(requiredParking,largeMinimum);
  checks.push(requiredParking===null&&largeMinimum!==null?
    known(program.parkingSpaces)&&program.parkingSpaces<largeMinimum?check('Parking count',false,`${program.parkingSpaces} / ≥${largeMinimum} spaces`,'Provided spaces are below the large-building minimum; component-use requirements may increase it.'):
      missing('Parking count',`≥${largeMinimum} required`,'The large-building minimum is known; enter component-use areas or qualifying units to establish the full requirement.'):
    requiredParking===null?missing('Parking count','Program needed',use==='office'?'Enter office working-room area and proposed spaces.':'Enter total residential units, units ≥60 m² and proposed spaces.'):
    !known(program.parkingSpaces)?missing('Parking count',`${requiredParking} required`,'Enter the number of proposed car spaces.'):
    check('Parking count',program.parkingSpaces>=requiredParking,`${program.parkingSpaces} / ${requiredParking} spaces`,'Indicative count only; applicable exclusions and mixed-unit interpretation require review.'));
  checks.push(missing('Parking layout and access','Unverified','Dimensioned stalls, aisles, ramps, entry and legal road access are not represented by a space count.'));
  if(use==='residential'){
    const unitsKnown=known(program.residentialUnits),usableKnown=known(program.usableArea);
    const trigger=(unitsKnown&&program.residentialUnits!==null&&program.residentialUnits>=80)||(usableKnown&&program.usableArea!==null&&program.usableArea>=4000);
    if(trigger||unitsKnown&&usableKnown) checks.push({name:'Residential EIA trigger',value:trigger?'EIA required':'Not triggered',state:'na',detail:'Scenario classification: ≥80 units or ≥4,000 m² usable area requires EIA. Approval is a separate process.'});
    else checks.push(missing('Residential EIA trigger','Program needed','Enter total units and EIA usable area; either threshold can trigger EIA.'));
  }else checks.push({name:'Office EIA review',value:'Outside scope',state:'scope',detail:'The location/use conditions of amended EIA item 27 require separate review.'});
  if(validFootprint) return checks;
  const dependsOnFootprint=new Set(['Scenario envelope','FAR 4:1','Supported gross area','BMA large building','Office use eligibility','Parking count']);
  return checks.map(result=>dependsOnFootprint.has(result.name)?
    missing(result.name,'Valid footprint needed','Correct the crossing or degenerate footprint before evaluating its area-dependent result.'):
    result);
}
