import * as turf from '@turf/turf';
import proj4 from 'proj4';

export type Point = [number, number];
export type Use = 'residential' | 'office' | 'hotel';
export type BuildingType = 'condo' | 'apartment' | 'office' | 'hotel';
export const buildingUse = (type: BuildingType): Use => type === 'office' || type === 'hotel' ? type : 'residential';
export type EvidenceChoice = 'yes' | 'no' | 'unknown';
export type Quantity = number | null | 'invalid';
export type Program = {
  osrOpenArea?: Quantity;
  bmaOpenArea?: Quantity;
  plantingArea: Quantity;
  officeOperatingArea: Quantity;
  officeWorkArea: Quantity;
  residentialUnits: Quantity;
  hotelRooms: Quantity;
  largeUnits: Quantity;
  usableArea: Quantity;
  parkingSpaces: Quantity;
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
export const emptyProgram = (): Program => ({osrOpenArea:null,bmaOpenArea:null,plantingArea:null,officeOperatingArea:null,officeWorkArea:null,residentialUnits:null,hotelRooms:null,largeUnits:null,usableArea:null,parkingSpaces:null});
const utm = '+proj=utm +zone=47 +datum=WGS84 +units=m +no_defs';
// Compile the fixed projection once. Passing definition strings for every point
// reparses both coordinate systems throughout the footprint search and GIS checks.
const projection = proj4('EPSG:4326', utm);
export const toMeters = (p: Point): Point => projection.forward(p) as Point;
export const toLngLat = (p: Point): Point => projection.inverse(p) as Point;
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

const cloneRings=(rings:Point[][]):Point[][]=>rings.map(ring=>ring.map(([x,y])=>[x,y]));
const sameRing=(a:Point[],b:Point[])=>a.length===b.length && a.every((p,i)=>Object.is(p[0],b[i][0]) && Object.is(p[1],b[i][1]));
let lastEdgeEnvelope:{plot:Point[];frontageEdge:number;roadWidth:number;otherClearance:number;sections:Point[][]}|undefined;

// Removes the clearance strip of each actual segment, so concave plots may split
// into multiple envelopes. This is user-supplied scenario geometry, not a legal setback.
export function edgeEnvelope(ring: Point[], scenario: Scenario): Point[][] {
  if (lastEdgeEnvelope && sameRing(ring,lastEdgeEnvelope.plot) &&
    Object.is(scenario.frontageEdge,lastEdgeEnvelope.frontageEdge) && Object.is(scenario.roadWidth,lastEdgeEnvelope.roadWidth) &&
    Object.is(scenario.otherClearance,lastEdgeEnvelope.otherClearance)) return cloneRings(lastEdgeEnvelope.sections);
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
  const polys=!remaining?[]:remaining.geometry.type==='Polygon'?[remaining.geometry.coordinates]:remaining.geometry.coordinates;
  const sections=polys.map(poly=>poly[0].slice(0,-1) as Point[]).filter(p=>p.length>=3 && area(p)>=30);
  lastEdgeEnvelope={plot:cloneRings([ring])[0],frontageEdge:scenario.frontageEdge,roadWidth:scenario.roadWidth,otherClearance:scenario.otherClearance,sections:cloneRings(sections)};
  return cloneRings(sections);
}

function frontageFrame(plot: Point[], scenario: Scenario) {
  if (validatePlot(plot) || !Number.isInteger(scenario.frontageEdge) || scenario.frontageEdge<0 || scenario.frontageEdge>=plot.length || !Number.isFinite(scenario.roadWidth) || scenario.roadWidth<0) return null;
  const metric=plot.map(toMeters),a=metric[scenario.frontageEdge],b=metric[(scenario.frontageEdge+1)%metric.length];
  const length=Math.hypot(b[0]-a[0],b[1]-a[1]),tx=(b[0]-a[0])/length,ty=(b[1]-a[1])/length;
  const winding=Math.sign(metric.reduce((sum,p,i)=>{
    const next=metric[(i+1)%metric.length];
    return sum+(p[0]-a[0])*(next[1]-a[1])-(next[0]-a[0])*(p[1]-a[1]);
  },0));
  const nx=-ty*winding,ny=tx*winding;
  return {
    local:(p:Point):Point=>{const [x,y]=toMeters(p);return [(x-a[0])*tx+(y-a[1])*ty,(x-a[0])*nx+(y-a[1])*ny];},
    geographic:([t,s]:Point):Point=>toLngLat([a[0]+t*tx+s*nx,a[1]+t*ty+s*ny])
  };
}

function clipHeight(envelopes:Point[][],frame:NonNullable<ReturnType<typeof frontageFrame>>,threshold:number):Point[][] {
  const sections:Point[][]=[];
  for (const envelope of envelopes) {
    const local=envelope.map(frame.local),ts=local.map(p=>p[0]),ss=local.map(p=>p[1]);
    const minT=Math.min(...ts)-1,maxT=Math.max(...ts)+1,maxS=Math.max(...ss);
    if (threshold>=maxS) continue;
    if (threshold<=Math.min(...ss)) {
      sections.push(...cloneRings([envelope]));
      continue;
    }
    const halfPlane=polygon([[minT,threshold],[maxT,threshold],[maxT,maxS+1],[minT,maxS+1]]);
    const clipped=turf.intersect(turf.featureCollection([polygon(local),halfPlane]));
    if (!clipped) continue;
    const polys=clipped.geometry.type==='Polygon'?[clipped.geometry.coordinates]:clipped.geometry.coordinates;
    for (const poly of polys) {
      const section=(poly[0].slice(0,-1) as Point[]).map(frame.geographic);
      if (section.length>=3 && area(section)>1e-6) sections.push(section);
    }
  }
  return sections;
}

// Scenario only: assume a straight public-road boundary aligned with the selected
// frontage, a common height datum, and h <= 2(W+s). This is not legal compliance.
export function heightEnvelope(plot: Point[], scenario: Scenario, elevation: number): Point[][] {
  const frame=frontageFrame(plot,scenario);
  if (!frame || !Number.isFinite(elevation) || elevation<0) return [];
  return clipHeight(edgeEnvelope(plot,scenario),frame,Math.max(0,elevation/2-scenario.roadWidth));
}

// Each slab uses its top section, so the stepped display stays inside the slope.
export function envelopeSlices(plot: Point[], scenario: Scenario, ceiling=22.9, step=0.5): GeoJSON.FeatureCollection {
  const features:GeoJSON.Feature<GeoJSON.Polygon>[]=[];
  if (!Number.isFinite(ceiling) || ceiling<=0 || !Number.isFinite(step) || step<=0) return turf.featureCollection(features);
  const count=Math.ceil(ceiling/step),frame=frontageFrame(plot,scenario);
  if (!Number.isSafeInteger(count) || !frame) return turf.featureCollection(features);
  const envelopes=edgeEnvelope(plot,scenario);
  let previousThreshold:number|undefined,previousSections:Point[][]=[];
  let slab:GeoJSON.Feature<GeoJSON.Polygon>[]=[];
  for (let i=0;i<count;i++) {
    const base=i*step,height=Math.min((i+1)*step,ceiling);
    const threshold=Math.max(0,height/2-scenario.roadWidth);
    const sections=threshold===previousThreshold?previousSections:clipHeight(envelopes,frame,threshold);
    if (!sections.length) break;
    if (sections.length===previousSections.length && sections.every((section,j)=>sameRing(section,previousSections[j]))) {
      for (const feature of slab) feature.properties!.height=height;
    } else {
      slab=sections.map(section=>turf.polygon([close(section)],{base,height}));
      features.push(...slab);
    }
    previousThreshold=threshold;
    previousSections=sections;
  }
  return turf.featureCollection(features);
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

export function generate(ring: Point[], setback: number | Scenario, use: Use='residential', buildingType?: BuildingType): Option[] {
  if(typeof setback!=='number'){
    const site=area(ring),options:Option[]=[];
    const officeException=setback.station==='yes'||setback.roadWidth>=12&&setback.roadNetwork==='yes';
    const presets=buildingType==='apartment'?[{floors:3,scale:1,name:'Apartment · broad block'},{floors:5,scale:0.78,name:'Apartment · compact block'}]:
      buildingType==='condo'?[{floors:4,scale:1,name:'Condo · broad block'},{floors:6,scale:0.68,name:'Condo · slim block'}]:
      buildingType==='office'?[{floors:2,scale:1,name:'Office · broad plate'},{floors:4,scale:0.72,name:'Office · compact plate'}]:
      buildingType==='hotel'?[{floors:3,scale:1,name:'Hotel · broad block'},{floors:6,scale:0.66,name:'Hotel · slim block'}]:
      [{floors:4,scale:1,name:'Wider · lower'},{floors:6,scale:0.72,name:'Narrower · taller'}];
    for(const [index,preset] of presets.entries()){
      const {floors}=preset;
      // Fit each uniform stack to its own roof section, including disconnected
      // pieces of concave plots, before applying the floor-area budgets.
      const rectangle=candidate(heightEnvelope(ring,setback,floors*3.2),1);
      if(!rectangle)continue;
      const available=area(rectangle);
      const maxPlate=Math.min(0.7*site,4*site/floors,site/(1+0.075*floors),9999/floors,
        use==='office'?((buildingType?officeException:floors===4&&officeException)?999.9:299.9)/floors:Infinity);
      const limit=Math.min(available,maxPlate);
      if(limit<30)continue;
      const wideArea=options[0]?area(options[0].footprint):available;
      const preferred=wideArea*preset.scale**2;
      const narrowTarget=preferred>=30?preferred:30+(Math.min(wideArea,limit)-30)*0.5;
      const target=index===0?limit:Math.min(limit,narrowTarget);
      const metric=rectangle.map(toMeters);
      const center:Point=[metric.reduce((n,p)=>n+p[0],0)/4,metric.reduce((n,p)=>n+p[1],0)/4];
      const scale=target<available?Math.sqrt(Math.max(30,target-0.001)/available):1;
      const footprint=scale===1?rectangle:metric.map(([x,y])=>toLngLat([center[0]+(x-center[0])*scale,center[1]+(y-center[1])*scale]));
      if(validatePlot(footprint))continue;
      options.push({name:preset.name,footprint,floors,floorHeight:3.2,program:emptyProgram()});
    }
    return options;
  }
  const envelopes=inset(ring,setback);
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
  const withinPlot=validFootprint&&!validatePlot(plot)&&turf.booleanWithin(polygon(option.footprint),polygon(plot));
  const frontage=frontageFrame(plot,scenario);
  const roadHeightLimit=validFootprint&&frontage?Math.min(...option.footprint.map(p=>2*(scenario.roadWidth+frontage.local(p)[1]))):null;
  const roadHeightOk=roadHeightLimit!==null&&Number.isFinite(height)&&height>=0&&height<=roadHeightLimit+1e-7;
  const known=(n:unknown):n is number=>typeof n==='number'&&Number.isFinite(n)&&n>=0;
  const invalidFields=new Set<keyof Program>();
  const inputErrors:string[]=[];
  const invalid=(fields:(keyof Program)[],message:string)=>{
    fields.forEach(field=>invalidFields.add(field));
    inputErrors.push(message);
  };
  for(const [field,value] of Object.entries(program)) if(value!=null&&!known(value))
    invalid([field as keyof Program],`${field} must be finite and nonnegative.`);
  for(const field of ['residentialUnits','hotelRooms','largeUnits','parkingSpaces'] as const)
    if(known(program[field])&&!Number.isInteger(program[field])) invalid([field],`${field} must be a whole number.`);
  if(known(program.largeUnits)&&known(program.residentialUnits)&&program.largeUnits>program.residentialUnits)
    invalid(['largeUnits','residentialUnits'],'Units ≥60 m² cannot exceed total residential units.');
  for(const field of ['officeOperatingArea','officeWorkArea','usableArea'] as const)
    if(known(program[field])&&program[field]>gross) invalid([field],`${field} cannot exceed the shown gross floor area, which counts all areas.`);
  if(known(program.officeWorkArea)&&known(program.officeOperatingArea)&&program.officeWorkArea>program.officeOperatingArea)
    invalid(['officeWorkArea','officeOperatingArea'],'Office working-room area cannot exceed explicit office operating area.');
  if(known(program.largeUnits)&&program.largeUnits*60>gross)
    invalid(['largeUnits'],'Units ≥60 m² require at least 60 m² each within the shown gross floor area.');
  const officeInvalid=['officeOperatingArea','officeWorkArea'].some(field=>invalidFields.has(field as keyof Program));
  const residentialInvalid=['residentialUnits','largeUnits','usableArea'].some(field=>invalidFields.has(field as keyof Program));
  const hotelInvalid=['hotelRooms','usableArea'].some(field=>invalidFields.has(field as keyof Program));
  const parkingInvalid=invalidFields.has('parkingSpaces')||(use==='office'?officeInvalid:use==='hotel'?hotelInvalid:residentialInvalid);
  const residual=withinPlot?Math.max(0,site-plate):null;
  const validMeasured=(n:Quantity|undefined)=>n==null||residual!==null&&known(n)&&n<=residual;
  const osrValid=validMeasured(program.osrOpenArea),bmaValid=validMeasured(program.bmaOpenArea);
  const osrOpen=osrValid?(known(program.osrOpenArea)?program.osrOpenArea:scenario.openGround?residual:null):null;
  const bmaOpen=bmaValid?(known(program.bmaOpenArea)?program.bmaOpenArea:scenario.openGround?residual:null):null;
  const check=(name:string,ok:boolean,value:string,detail:string):Check=>({name,value,state:ok?'pass':'fail',detail});
  const scopeCheck=(name:string,supported:boolean,value:string,detail:string):Check=>({name,value,state:supported?'pass':'scope',detail});
  const missing=(name:string,value:string,detail:string):Check=>({name,value,state:'conditional',detail});
  const notApplicable=(name:string,detail:string):Check=>({name,value:'—',state:'na',detail});
  const checks:Check[]=[
    check('Footprint geometry',validFootprint,'','Corners must form a simple polygon of at least 30 m².'),
    check('Program inputs',inputErrors.length===0,inputErrors.length?'Invalid':'Valid supplied inputs',inputErrors.length?inputErrors.join(' '):'Supplied quantities are finite and nonnegative; unit and space counts are integers and supplied areas fit the shown gross floor total. Blank quantities remain unknown.'),
    check('Scenario envelope',inside,`front ${roadInset(scenario.roadWidth).toFixed(1)} · other ${scenario.otherClearance.toFixed(1)} m`,'Pass/Fail uses the selected frontage edge and assumed clearances; legal setbacks and openings still require a survey and classification.'),
    check('Scenario road height',roadHeightOk,roadHeightLimit===null?'Valid geometry needed':`${height.toFixed(1)} / ${roadHeightLimit.toFixed(1)} m`,'Conditional on a straight public-road boundary aligned with the selected frontage and a common height datum: the maximum uniform-stack height must satisfy h ≤ 2(W+s) at every footprint corner, using signed perpendicular distance s. This scenario test does not establish legal compliance.'),
    check('FAR 4:1',gross<=4*site,`${displayArea(gross)} / ${Math.round(4*site).toLocaleString()} m²`,'Scenario floor area counts every repeated plate with no exclusions.'),
    osrOpen===null?missing('R5 open space','No valid ground area',!osrValid?'Correct the measured OSR open area before evaluating this check.':withinPlot?'Declare that all residual ground is uncovered and qualifies, or provide a measured OSR open area.':'A valid footprint must be inside a valid parcel before open area can be evaluated.'):
      check('R5 open space',osrOpen>=0.075*gross,`${Math.round(osrOpen)} / ${Math.round(0.075*gross)} m²`,program.osrOpenArea!=null?'Uses the measured OSR qualifying open area against 7.5% of gross floor area.':'Scenario assumes every square metre outside the footprint qualifies as uncovered open area. This area test is independent of a setback failure.'),
    bmaOpen===null?missing('BMA ground open','No ground plan',!bmaValid?'Correct the measured BMA open area before evaluating this check.':'A ground layout and qualifying area are needed.'):
      check('BMA ground open',bmaOpen>=(use==='residential'?0.3:0.1)*site,`${Math.round(bmaOpen)} / ${Math.round((use==='residential'?0.3:0.1)*site)} m²`,'Residential uses 30% of plot area; the scenario uses 10% for this nonresidential building. '+(program.bmaOpenArea!=null?'Uses the measured BMA qualifying open area.':'Uses the declared residual-ground assumption.')),
    scopeCheck('Supported height',height<23,`${height.toFixed(1)} / 23 m`,'At or above 23 m is outside this product’s evaluated scope, not automatically unlawful.'),
    scopeCheck('Supported gross area',gross<10000,`${displayArea(gross)} / 10,000 m²`,'At or above 10,000 m² is outside this product’s evaluated scope, not automatically unlawful.'),
    {name:'BMA large building',value:largeBuilding?'Triggered':'Not triggered',state:'na',detail:'Scenario classification from repeated plates and floor height. Legal area and height definitions need measured plans; a trigger activates additional requirements.'},
    missing('Legal site evidence','Unverified','Title/survey boundary, R5 containment and overlays, public road status, ROW edges and legal height datum require authoritative records.'),
    missing('Roadside setbacks and height','Survey needed','Locate the legal road centerline, both ROW boundaries and opposite road boundary; measure building distance and legal height from the applicable datum. Confirm the road-width setback and road-related height interpretation for this building class.'),
    missing('Openings and boundary clearances','Elevation plans needed','Locate windows, doors, vents, balconies and blank walls on each elevation; measure their perpendicular distances to surveyed boundaries and confirm height-dependent clearance rules and any adjoining-owner conditions.'),
    missing('Fire and building access','Access plan needed','Show continuous fire-appliance routes, clear widths and heights, turning areas, building-side access and exits. Confirm requirements for the use and large-building class; being below 23 m does not establish fire-access compliance.')
  ];
  if(program.osrOpenArea!=null||program.bmaOpenArea!=null) checks.push(
    check('Ground area inputs',osrValid&&bmaValid,osrValid&&bmaValid?'Valid':'Invalid',
      'Measured OSR and BMA areas must each be finite, nonnegative and no greater than parcel area minus footprint area, with a valid footprint contained in a valid parcel.'));
  if(use==='office'){
    const measuredOperating=known(program.officeOperatingArea);
    const operating=known(program.officeOperatingArea)?program.officeOperatingArea:scenario.officeAllFloors?gross:null;
    const operatingLabel=operating===null?'':operating.toLocaleString('en-US',{maximumFractionDigits:measuredOperating?20:1});
    let office:Check;
    if(officeInvalid) office=missing('Office use eligibility','Correct program inputs','Correct invalid or inconsistent office areas before evaluating office eligibility.');
    else if(operating===null) office=missing('Office use eligibility','Operating area needed','Enter office operating area; it is separate from FAR and parking working-room area.');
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
  if(use==='hotel'){
    const rooms=program.hotelRooms;
    let eligibility:Check;
    if(hotelInvalid) eligibility=missing('Hotel use eligibility','Correct program inputs','Enter a valid hotel room count and usable area.');
    else if(!known(rooms)) eligibility=missing('Hotel use eligibility','Room count needed','Enter hotel rooms. The R5 hotel exception depends on room count and verified road or station conditions.');
    else if(rooms<=50) eligibility=check('Hotel use eligibility',true,`${rooms} / 50 rooms`,'R5 hotel room-count exception is not needed at 50 rooms or fewer; hotel licensing and public-building requirements remain separate.');
    else {
      const threshold=rooms<=80?16:30;
      const road=scenario.roadWidth>=threshold&&scenario.roadNetwork==='yes';
      const station=scenario.station==='yes';
      eligibility=road||station?check('Hotel use eligibility',true,`${rooms} rooms`,'Scenario uses a declared qualifying public-road network or eligible station within 500 m of its platform. Legal frontage and station evidence remain unverified.'):
        scenario.station==='unknown'||scenario.roadWidth>=threshold&&scenario.roadNetwork==='unknown'?missing('Hotel use eligibility',`${rooms} rooms`,'The qualifying road-network or station alternative has not been established.'):
        check('Hotel use eligibility',false,`${rooms} rooms · ≥${threshold} m ROW or station`,'R5 hotel use above this room threshold needs the stated public-road exception, including §36 conditions, or the eligible station alternative.');
    }
    checks.push(eligibility,missing('Hotel licensing and public-building review','Separate review needed','Confirm hotel-law classification and licensing, public-building requirements, room plans, sanitation and fire access with the authority.'));
  }
  checks.push(osrOpen===null||!known(program.plantingArea)?missing('R5 planting','Area needed','Enter planted permeable area after declaring a valid OSR qualifying open area.'):
    check('R5 planting',program.plantingArea>=0.5*osrOpen&&program.plantingArea<=osrOpen,`${Math.round(program.plantingArea)} / ${Math.round(0.5*osrOpen)} m²`,'Planting must cover at least half of actual OSR qualifying open area and cannot exceed it.'));
  let requiredParking:number|null=null;
  let parkingScheduleKnown=false;
  if(!parkingInvalid&&use==='office'){
    if(known(program.officeWorkArea)) requiredParking=program.officeWorkArea>=300?Math.ceil(program.officeWorkArea/60):0;
    parkingScheduleKnown=requiredParking!==null;
  }else if(!parkingInvalid&&known(program.largeUnits)){
    requiredParking=program.largeUnits;
    parkingScheduleKnown=known(program.residentialUnits)&&program.largeUnits===program.residentialUnits;
  }
  const largeMinimum=largeBuilding?Math.ceil(gross/120):null;
  if(!parkingInvalid&&largeMinimum!==null) requiredParking=Math.max(requiredParking??0,largeMinimum);
  checks.push(parkingInvalid?missing('Parking count','Correct program inputs','Correct invalid or inconsistent use areas, unit counts or proposed parking spaces before evaluating parking.'):
    requiredParking===null?missing('Parking count','Program needed',use==='office'?'Enter office working-room area and proposed spaces.':use==='hotel'?'Hotel parking schedule needs review; enter proposed spaces to screen access.':'Enter total residential units, units ≥60 m² and proposed spaces.'):
    known(program.parkingSpaces)&&program.parkingSpaces<requiredParking?check('Parking count',false,`${program.parkingSpaces} / ${parkingScheduleKnown?'':'≥'}${requiredParking} spaces`,'Provided spaces are below the known use or large-building minimum; unresolved component-use requirements may increase it.'):
    !parkingScheduleKnown?missing('Parking count',`≥${requiredParking} required`,use==='residential'?'The ≥60 m² unit and large-building minima are lower bounds. The schedule for smaller units and mixed-unit interpretation remains unresolved; confirm the full residential schedule before concluding sufficiency.':use==='hotel'?'This is only the large-building lower bound. Confirm the hotel-specific parking schedule and layout before concluding sufficiency.':'The large-building minimum is known; enter office working-room area to establish the full requirement.'):
    !known(program.parkingSpaces)?missing('Parking count',`${requiredParking} required`,'Enter the number of proposed car spaces.'):
    check('Parking count',true,`${program.parkingSpaces} / ${requiredParking} spaces`,'Scenario count meets the supplied use schedule and any large-building minimum; layout and access require separate review.'));
  checks.push(missing('Parking layout','Dimensioned plan needed','Dimensioned stalls, aisle widths, ramp slopes and widths, turning paths and entry geometry are not represented by a space count.'));
  const accessSpaces=parkingInvalid?null:Math.max(requiredParking??0,known(program.parkingSpaces)?program.parkingSpaces:0);
  checks.push(accessSpaces!==null&&accessSpaces>=15&&scenario.roadWidth<6?
    check('Parking access',false,`${accessSpaces} spaces · ${scenario.roadWidth} m road`,'At least 15 proposed or required spaces trigger the 6 m access-road screen; the supplied road width is below 6 m. Legal public-road connectivity still requires evidence.'):
    missing('Parking access','Legal network unverified','Confirm the surveyed access-road width and continuous legal public-road connection, entry location and access rights. At least 15 proposed or required spaces require the 6 m road screen; a supplied width alone cannot verify the network.'));
  if(use==='residential'){
    const unitsKnown=known(program.residentialUnits),usableKnown=known(program.usableArea);
    const trigger=(known(program.residentialUnits)&&program.residentialUnits>=80)||(known(program.usableArea)&&program.usableArea>=4000);
    if(residentialInvalid) checks.push(missing('Residential EIA trigger','Correct program inputs','Correct invalid or inconsistent residential unit counts and areas before classifying the EIA trigger.'));
    else if(trigger||unitsKnown&&usableKnown) checks.push({name:'Residential EIA trigger',value:trigger?'EIA required':'Not triggered',state:'na',detail:'Scenario classification: ≥80 units or ≥4,000 m² usable area requires EIA. Approval is a separate process.'});
    else checks.push(missing('Residential EIA trigger','Program needed','Enter total units and EIA usable area; either threshold can trigger EIA.'));
  }else if(use==='hotel'){
    const roomsKnown=known(program.hotelRooms),usableKnown=known(program.usableArea);
    const trigger=(known(program.hotelRooms)&&program.hotelRooms>=80)||(known(program.usableArea)&&program.usableArea>=4000);
    if(hotelInvalid) checks.push(missing('Hotel EIA trigger','Correct program inputs','Correct invalid hotel room count or usable area before classifying the EIA trigger.'));
    else if(trigger||roomsKnown&&usableKnown) checks.push({name:'Hotel EIA trigger',value:trigger?'EIA required':'Not triggered',state:'na',detail:'Scenario classification: ≥80 rooms or ≥4,000 m² usable area requires EIA. Approval is a separate process.'});
    else checks.push(missing('Hotel EIA trigger','Program needed','Enter room count and EIA usable area; either threshold can trigger EIA.'));
  }else checks.push({name:'Office EIA review',value:'Outside scope',state:'scope',detail:'The location/use conditions of amended EIA item 27 require separate review.'});
  if(validFootprint) return checks;
  const dependsOnFootprint=new Set(['Scenario envelope','FAR 4:1','Supported gross area','BMA large building','Office use eligibility','Parking count']);
  return checks.map(result=>dependsOnFootprint.has(result.name)?
    missing(result.name,'Valid footprint needed','Correct the crossing or degenerate footprint before evaluating its area-dependent result.'):
    result);
}
