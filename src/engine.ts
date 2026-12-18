import * as turf from '@turf/turf';
import proj4 from 'proj4';

export type Point = [number, number];
export type Use = 'residential' | 'office';
export type Option = { name: string; footprint: Point[]; floors: number; floorHeight: number };
export type Check = { name: string; value: string; state: 'pass' | 'fail' | 'conditional'; detail: string };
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

export function validatePlot(ring: Point[]): string | null {
  if (ring.length < 3 || ring.length > 200) return 'Draw 3–200 corners.';
  if (ring.some(([x,y]) => !Number.isFinite(x) || !Number.isFinite(y) || x < 100 || x > 101 || y < 13 || y > 14)) return 'This release supports Bangkok plots near the R5 study area.';
  const lines = close(ring).map(toMeters);
  const cross = (a: Point,b: Point,c: Point) => (b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
  for (let i=0;i<ring.length;i++) for (let j=i+1;j<ring.length;j++) {
    if (Math.abs(i-j)<=1 || (i===0 && j===ring.length-1)) continue;
    const a=lines[i], b=lines[i+1], c=lines[j], d=lines[j+1];
    if (cross(a,b,c)*cross(a,b,d)<0 && cross(c,d,a)*cross(c,d,b)<0) return 'Plot edges cross. Move a corner to remove the intersection.';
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

function candidate(envelopes: Point[][], scale: number): Point[] | null {
  let best: Point[] | null = null, bestArea=0;
  for (const env of envelopes) {
    const metric = env.map(toMeters), xs=metric.map(p=>p[0]), ys=metric.map(p=>p[1]);
    const minX=Math.min(...xs), maxX=Math.max(...xs), minY=Math.min(...ys), maxY=Math.max(...ys);
    const w=maxX-minX,h=maxY-minY;
    for (const ratio of [0.3,0.45,0.6,0.75,0.9]) for(let ix=0;ix<9;ix++) for(let iy=0;iy<9;iy++) {
      const rw=w*ratio*scale,rh=h*ratio*scale;
      if(rw<3||rh<3) continue;
      const x=minX+(w-rw)*ix/8,y=minY+(h-rh)*iy/8;
      const rect: Point[]=([[x,y],[x+rw,y],[x+rw,y+rh],[x,y+rh]] as Point[]).map(toLngLat);
      if(!turf.booleanWithin(polygon(rect),polygon(env))) continue;
      const a=area(rect);
      if(a>bestArea){best=rect;bestArea=a;}
    }
  }
  return best;
}

export function generate(ring: Point[], setback: number): Option[] {
  const envelopes=inset(ring,setback), output: Option[]=[];
  const wide=candidate(envelopes,1);
  if(!wide)return output;
  output.push({name:'Wider · lower',footprint:wide,floors:4,floorHeight:3.2});
  const metric=wide.map(toMeters);
  const center:Point=[metric.reduce((n,p)=>n+p[0],0)/metric.length,metric.reduce((n,p)=>n+p[1],0)/metric.length];
  const narrow=metric.map(([x,y])=>toLngLat([center[0]+(x-center[0])*0.72,center[1]+(y-center[1])*0.72]));
  output.push({name:'Narrower · taller',footprint:narrow,floors:6,floorHeight:3.2});
  return output;
}

export function evaluate(plot: Point[], option: Option, use: Use, setback: number): Check[] {
  const site=area(plot), plate=area(option.footprint), gross=plate*option.floors;
  const open=site-plate, height=option.floors*option.floorHeight;
  const envelopes=inset(plot,setback);
  const validFootprint=!validatePlot(option.footprint);
  const inside=validFootprint&&envelopes.some(p=>turf.booleanWithin(polygon(option.footprint),polygon(p)));
  const check=(name:string,ok:boolean,value:string,detail:string): Check=>({name,value,state:ok?'pass':'fail',detail});
  return [
    check('Footprint geometry',validFootprint,'', 'Corners must form a simple polygon of at least 30 m².'),
    check('Inset envelope',inside,`${setback.toFixed(1)} m`, 'Concept footprint must remain inside the indicative boundary inset.'),
    check('FAR 4:1',gross<=4*site,`${Math.round(gross).toLocaleString()} / ${Math.round(site*4).toLocaleString()} m²`,'All repeated floor plates are counted; exclusions are not assumed.'),
    check('R5 open space',open>=0.075*gross,`${Math.round(open)} / ${Math.round(0.075*gross)} m²`,'Unbuilt ground is a candidate area only; qualifying open space needs verification.'),
    ...(use==='residential'?[check('Residential ground open',open>=0.3*site,`${Math.round(open)} / ${Math.round(0.3*site)} m²`,'30% of plot area under the BMA residential rule.')]:[]),
    check('Supported height',height<23,`${height.toFixed(1)} / 23 m`,'Generation scope is below the high-rise classification threshold.'),
    check('Supported gross area',gross<10000,`${Math.round(gross)} / 10,000 m²`,'Generation scope is below the extra-large-building threshold.'),
    {name:'Road and zoning evidence',value:'Unverified',state:'conditional',detail:'Legal road width, public status, opposite boundary, R5 parcel containment and overlays need authoritative evidence.'},
    ...(use==='office'?[{name:'Office use eligibility',value:'Unverified',state:'conditional' as const,detail:'Operating area over 300 m² requires qualifying road or station evidence; the ordinary-office exception ends at 1,000 m².'}]:[]),
    {name:'Planting, parking, EIA',value:'Requires design',state:'conditional',detail:'Planting must cover at least half of actual qualifying open area. Parking layout and EIA triggers need program details.'}
  ];
}
