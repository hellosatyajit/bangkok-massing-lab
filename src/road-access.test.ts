import {describe, expect, it} from 'vitest';
import * as turf from '@turf/turf';
import raw from '../public/data/official-site.json?raw';
import {primaryPlot, representativePlot} from './demo';
import {toLngLat, toMeters, type Point} from './engine';
import {detectOfficialFrontage, type OfficialSiteData} from './official-site';
import {resolveRoadAccess, type RoadSelection} from './road-access';

const origin = toMeters([100.6335, 13.7508]);
const p = (x:number,y:number):Point => toLngLat([origin[0]+x,origin[1]+y]);
const plot = [p(-10,0),p(10,0),p(10,20),p(-10,20)];
const zoneUrl = 'https://official.example.test/zones';
const roadUrl = 'https://official.example.test/roads';
const road = (y:number,props:Record<string,unknown>={}) => turf.lineString([p(-100,y),p(100,y)],{sourceLayer:roadUrl,ROAD_NAME:`Road ${y}`,...props});
const bundle = (roads = [road(-5,{ROAD_WIDTH:8}),road(50,{ROAD_WIDTH:12})]):OfficialSiteData => ({
  schemaVersion:1,status:'ready',retrievedAt:'2026-12-20T04:00:00Z',bounds:[100.62,13.74,100.65,13.77],
  sources:[{id:'zones',url:zoneUrl},{id:'roads',url:roadUrl}],
  zones:turf.featureCollection([turf.polygon([[p(-200,-200),p(200,-200),p(200,200),p(-200,200),p(-200,-200)]],{sourceLayer:zoneUrl,LUP_ZONE:'R5'})]),
  roads:turf.featureCollection(roads),buildings:turf.featureCollection([]),
});
const automatic:RoadSelection = {frontageMode:'auto',roadWidthMode:'auto',frontageEdge:3,roadWidth:24};
const move = (y:number) => plot.map(point => {const [x0,y0]=toMeters(point);return toLngLat([x0,y0+y]);});

describe('road access resolution with independent manual pins', () => {
  it('keeps nearest missing-width frontage unresolved instead of taking farther mapped ROW', () => {
    const roads=[road(-16),road(-20,{ROAD_WIDTH:24})];
    for (const features of [roads,[...roads].reverse()]) {
      const data=bundle(features);
      for (const selection of [automatic,{...automatic,frontageMode:'manual' as const,frontageEdge:0}])
        expect(resolveRoadAccess(data,plot,selection)).toMatchObject({status:'needs-input',frontageEdge:0,roadWidth:null,widthSource:'unresolved',road:{status:'missing-width'}});
    }
  });

  it('does not infer automatic width from a crossing road at manually pinned frontage', () => {
    const data=bundle([road(5,{ROAD_WIDTH:8})]);
    const selection:RoadSelection={...automatic,frontageMode:'manual',frontageEdge:0};
    expect(resolveRoadAccess(data,plot,selection)).toMatchObject({status:'needs-input',frontageEdge:0,roadWidth:null,frontageSource:'manual',widthSource:'unresolved',road:{status:'none'}});
    expect(resolveRoadAccess(data,[...plot].reverse(),{...selection,frontageEdge:2})).toMatchObject({status:'needs-input',frontageEdge:2,roadWidth:null});
    expect(resolveRoadAccess(data,plot,{...selection,roadWidthMode:'manual',roadWidth:8})).toMatchObject({status:'ready',roadWidth:8,widthSource:'manual'});
  });

  it('updates both automatic values on moves and clears them when no road is available', () => {
    const data=bundle();
    expect(resolveRoadAccess(data,plot,automatic)).toMatchObject({status:'ready',frontageEdge:0,roadWidth:8,frontageSource:'mapped',widthSource:'mapped'});
    expect(resolveRoadAccess(data,move(25),automatic)).toMatchObject({status:'ready',frontageEdge:2,roadWidth:12});
    expect(resolveRoadAccess(data,move(100),automatic)).toMatchObject({status:'needs-input',frontageEdge:null,roadWidth:null,frontageSource:'unresolved',widthSource:'unresolved'});
  });

  it('keeps a manual width as automatic frontage changes or becomes unresolved', () => {
    const selection:RoadSelection={...automatic,roadWidthMode:'manual',roadWidth:7};
    expect(resolveRoadAccess(bundle(),plot,selection)).toMatchObject({frontageEdge:0,roadWidth:7,widthSource:'manual'});
    expect(resolveRoadAccess(bundle(),move(25),selection)).toMatchObject({frontageEdge:2,roadWidth:7,widthSource:'manual'});
    expect(resolveRoadAccess(null,plot,selection)).toMatchObject({status:'needs-input',frontageEdge:null,roadWidth:7});
  });

  it('keeps manual frontage while its automatic width follows the selected edge and plot', () => {
    const data=bundle();
    const selection:RoadSelection={...automatic,frontageMode:'manual',frontageEdge:0};
    expect(resolveRoadAccess(data,plot,selection)).toMatchObject({status:'ready',frontageEdge:0,roadWidth:8,frontageSource:'manual',widthSource:'mapped'});
    expect(resolveRoadAccess(data,move(25),selection)).toMatchObject({status:'needs-input',frontageEdge:0,roadWidth:null});
    expect(resolveRoadAccess(data,move(25),{...selection,frontageEdge:2})).toMatchObject({status:'ready',frontageEdge:2,roadWidth:12});
  });

  it('allows both manual inputs without available data or any road match', () => {
    const selection:RoadSelection={...automatic,frontageMode:'manual',frontageEdge:1,roadWidthMode:'manual',roadWidth:9};
    for (const data of [null,{...bundle(),status:'unavailable' as const},bundle([])]) {
      expect(resolveRoadAccess(data,plot,selection)).toMatchObject({status:'ready',frontageEdge:1,roadWidth:9,frontageSource:'manual',widthSource:'manual'});
      expect(resolveRoadAccess(data,plot,automatic)).toMatchObject({status:'needs-input',frontageEdge:null,roadWidth:null});
      expect(resolveRoadAccess(data,plot,{...selection,roadWidthMode:'auto'})).toMatchObject({status:'needs-input',frontageEdge:1,roadWidth:null});
    }
  });

  it('keeps frontage but requires width input for surface, missing, or unsupported ROW widths', () => {
    for (const props of [{SURFACE_WIDTH:8},{},{ROAD_WIDTH:2},{ROAD_WIDTH:25}]) {
      const result=resolveRoadAccess(bundle([road(-5,props)]),plot,automatic);
      expect(result).toMatchObject({status:'needs-input',frontageEdge:0,roadWidth:null,frontageSource:'mapped',widthSource:'unresolved'});
      expect(result.reason).toBeTruthy();
    }
    for (const width of [3,24]) expect(resolveRoadAccess(bundle([road(-5,{ROAD_WIDTH:width})]),plot,automatic)).toMatchObject({status:'ready',roadWidth:width});
  });

  it('never resolves ambiguous width even with manually selected frontage', () => {
    const data=bundle([road(-5,{ROAD_WIDTH:8}),road(-6,{ROAD_WIDTH:12})]);
    expect(resolveRoadAccess(data,plot,automatic)).toMatchObject({status:'needs-input',frontageEdge:null,roadWidth:null});
    expect(resolveRoadAccess(data,plot,{...automatic,frontageMode:'manual',frontageEdge:0})).toMatchObject({status:'needs-input',frontageEdge:0,roadWidth:null,road:{status:'ambiguous'}});
  });

  it('rejects invalid manual values, invalid plots, and automatic values outside coverage', () => {
    for (const roadWidth of [NaN,Infinity,2,25]) {
      expect(resolveRoadAccess(null,plot,{...automatic,frontageMode:'manual',frontageEdge:0,roadWidthMode:'manual',roadWidth})).toMatchObject({status:'needs-input',roadWidth:null});
    }
    for (const frontageEdge of [-1,4,0.5,NaN]) {
      expect(resolveRoadAccess(bundle(),plot,{...automatic,frontageMode:'manual',frontageEdge})).toMatchObject({status:'needs-input',frontageEdge:null,roadWidth:null});
    }
    expect(resolveRoadAccess(bundle(),[],automatic)).toMatchObject({status:'needs-input',frontageEdge:null,roadWidth:null});
    const data={...bundle(),bounds:[...p(-5,-5),...p(30,30)] as [number,number,number,number]};
    expect(resolveRoadAccess(data,plot,automatic)).toMatchObject({status:'needs-input',frontageEdge:null,roadWidth:null});
    expect(resolveRoadAccess(data,plot,{...automatic,frontageMode:'manual',frontageEdge:0})).toMatchObject({status:'needs-input',frontageEdge:0,roadWidth:null});
  });
});

describe('acquired BMA demo road resolution', () => {
  // Snapshot validation and source counts are covered in official-site-data.test.ts.
  const data = JSON.parse(raw) as OfficialSiteData;
  it('resolves the narrow-road demo to edge 6 and recorded 5 m ROW', () => {
    expect(detectOfficialFrontage(data,representativePlot)).toMatchObject({status:'matched',edge:6,road:{status:'row',width:5}});
    expect(resolveRoadAccess(data,representativePlot,automatic)).toMatchObject({status:'ready',frontageEdge:6,roadWidth:5});
  });
  it('leaves the primary demo width unresolved', () => {
    expect(resolveRoadAccess(data,primaryPlot,automatic)).toMatchObject({status:'needs-input',roadWidth:null,widthSource:'unresolved'});
  });
});
