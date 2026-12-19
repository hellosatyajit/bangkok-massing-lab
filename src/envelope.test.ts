import {describe,expect,it} from 'vitest';
import * as turf from '@turf/turf';
import {area,edgeEnvelope,envelopeSlices,evaluateScenario,heightEnvelope,polygon,toLngLat,toMeters,type Option,type Point,type Scenario} from './engine';

const origin=toMeters([100.6374,13.7453]);
const metric=(points:Point[]):Point[]=>points.map(([x,y])=>toLngLat([origin[0]+x,origin[1]+y]));
const square=metric([[0,0],[40,0],[40,40],[0,40]]);
const scenario:Scenario={frontageEdge:0,roadWidth:8,otherClearance:1,openGround:false,officeAllFloors:false,roadNetwork:'unknown',station:'unknown'};
const minY=(sections:Point[][])=>Math.min(...sections.flat().map(p=>toMeters(p)[1]-origin[1]));
const totalArea=(sections:Point[][])=>sections.reduce((sum,p)=>sum+area(p),0);
const roadCheck=(option:Option,plot=square,assumptions=scenario)=>evaluateScenario(plot,option,'residential',assumptions).find(row=>row.name==='Scenario road height');

describe('scenario road-height envelope',()=>{
  it('protects cached envelopes from mutations of returned rings and sections',()=>{
    const first=edgeEnvelope(square,scenario);
    const expected=structuredClone(first);
    first[0][0][0]=0;
    first[0].pop();
    first.push([]);
    expect(edgeEnvelope(square,scenario)).toEqual(expected);
    const cached=edgeEnvelope(square,scenario);
    cached[0][0][1]=0;
    expect(edgeEnvelope(square,scenario)).toEqual(expected);
    const low=heightEnvelope(square,scenario,0);
    low[0][0][1]=0;
    expect(heightEnvelope(square,scenario,0)).toEqual(expected);
    const slices=envelopeSlices(square,scenario);
    (slices.features[0].geometry as GeoJSON.Polygon).coordinates[0][0][0]=0;
    expect(edgeEnvelope(square,scenario)).toEqual(expected);
  });

  it('invalidates the envelope for changed plot coordinates and each geometry assumption',()=>{
    const baseline=edgeEnvelope(square,scenario);
    const changedPlot=square.map(p=>[...p] as Point);
    changedPlot[2]=metric([[45,40]])[0];
    for (const [plot,assumptions] of [
      [changedPlot,scenario],
      [square,{...scenario,frontageEdge:1}],
      [square,{...scenario,roadWidth:12}],
      [square,{...scenario,otherClearance:2}]
    ] as [Point[],Scenario][]) {
      expect(edgeEnvelope(square,scenario)).toEqual(baseline);
      expect(edgeEnvelope(plot,assumptions)).not.toEqual(baseline);
    }
    const mutablePlot=square.map(p=>[...p] as Point),mutableScenario={...scenario};
    expect(edgeEnvelope(mutablePlot,mutableScenario)).toEqual(baseline);
    mutablePlot[2]=changedPlot[2];
    expect(edgeEnvelope(mutablePlot,mutableScenario)).not.toEqual(baseline);
    mutablePlot[2]=square[2];
    mutableScenario.otherClearance=2;
    expect(edgeEnvelope(mutablePlot,mutableScenario)).not.toEqual(baseline);
    expect(edgeEnvelope(square,{...scenario,openGround:true,station:'yes'})).toEqual(baseline);
  });

  it('moves inward by half the elevation increase and outward by the road-width increase',()=>{
    expect(minY(heightEnvelope(square,scenario,40))).toBeCloseTo(12,5);
    expect(minY(heightEnvelope(square,scenario,50))).toBeCloseTo(17,5);
    expect(minY(heightEnvelope(square,{...scenario,roadWidth:12},40))).toBeCloseTo(8,5);
    expect(totalArea(heightEnvelope(square,scenario,0))).toBeCloseTo(totalArea(edgeEnvelope(square,scenario)),3);
  });

  it('uses the same inward side after winding is reversed',()=>{
    const reversed=[...square].reverse(),assumptions={...scenario,frontageEdge:2};
    const normal=heightEnvelope(square,scenario,40),reverse=heightEnvelope(reversed,assumptions,40);
    expect(minY(reverse)).toBeCloseTo(12,5);
    expect(totalArea(reverse)).toBeCloseTo(totalArea(normal),3);
    const option:Option={name:'Reversed',footprint:metric([[5,12],[30,12],[30,30],[5,30]]),floors:10,floorHeight:4};
    expect(roadCheck(option,reversed,assumptions)?.state).toBe('pass');
  });

  it('retains concavity and splits disconnected sections without bridging the notch',()=>{
    const plot=metric([[0,0],[60,0],[60,60],[40,60],[40,15],[20,15],[20,60],[0,60]]);
    const assumptions={...scenario,otherClearance:0};
    const low=heightEnvelope(plot,assumptions,0),high=heightEnvelope(plot,assumptions,56);
    expect(low).toHaveLength(1);
    expect(turf.booleanPointInPolygon(turf.point(metric([[30,30]])[0]),polygon(low[0]))).toBe(false);
    expect(high).toHaveLength(2);
    expect(totalArea(high)).toBeCloseTo(1600,2);
    expect(minY(high)).toBeCloseTo(20,5);
  });

  it('returns empty sections above the plot and for invalid parameters',()=>{
    expect(heightEnvelope(square,scenario,100)).toEqual([]);
    expect(heightEnvelope(square,scenario,Infinity)).toEqual([]);
    expect(heightEnvelope(square,scenario,-1)).toEqual([]);
    expect(heightEnvelope([],scenario,10)).toEqual([]);
    expect(heightEnvelope(square,{...scenario,frontageEdge:99},10)).toEqual([]);
    expect(heightEnvelope(square,{...scenario,roadWidth:NaN},10)).toEqual([]);
    for (const [ceiling,step] of [[Infinity,0.5],[20,0],[20,NaN],[20,Number.MIN_VALUE]])
      expect(envelopeSlices(square,scenario,ceiling,step).features).toEqual([]);
  });

  it('extrudes each conservative top section with the correct base and final ceiling',()=>{
    const slices=envelopeSlices(square,scenario,40.25,10);
    expect(slices.features).toHaveLength(4);
    expect(slices.features.map(f=>f.properties)).toEqual([
      {base:0,height:20},{base:20,height:30},{base:30,height:40},{base:40,height:40.25}
    ]);
    for (const feature of slices.features) {
      const top=feature.properties!.height as number;
      const ring=(feature.geometry as GeoJSON.Polygon).coordinates[0].slice(0,-1) as Point[];
      expect(totalArea([ring])).toBeCloseTo(totalArea(heightEnvelope(square,scenario,top)),3);
      expect(minY([ring])).toBeGreaterThanOrEqual(Math.max(0,top/2-scenario.roadWidth)-1e-6);
    }
    expect(envelopeSlices(square,scenario).features.at(-1)?.properties?.height).toBe(22.9);
  });

  it('merges identical slabs while preserving every original conservative section and vertical range',()=>{
    const concave=metric([[0,0],[60,0],[60,60],[40,60],[40,15],[20,15],[20,60],[0,60]]);
    for (const [plot,assumptions,ceiling,step] of [
      [square,scenario,22.9,0.5],
      [concave,{...scenario,otherClearance:0},56,10]
    ] as [Point[],Scenario,number,number][]) {
      const slices=envelopeSlices(plot,assumptions,ceiling,step).features;
      expect(Math.min(...slices.map(f=>f.properties!.base))).toBe(0);
      expect(Math.max(...slices.map(f=>f.properties!.height))).toBe(ceiling);
      let unmergedCount=0;
      for (let i=0;i<Math.ceil(ceiling/step);i++) {
        const base=i*step,top=Math.min((i+1)*step,ceiling);
        const expected=heightEnvelope(plot,assumptions,top);
        unmergedCount+=expected.length;
        const covering=slices.filter(f=>f.properties!.base<=base && f.properties!.height>=top);
        expect(covering.map(f=>(f.geometry as GeoJSON.Polygon).coordinates[0].slice(0,-1))).toEqual(expected);
        for (const feature of covering) {
          const ring=(feature.geometry as GeoJSON.Polygon).coordinates[0].slice(0,-1) as Point[];
          expect(minY([ring])).toBeGreaterThanOrEqual(Math.max(0,top/2-assumptions.roadWidth)-1e-6);
        }
      }
      expect(slices.length).toBeLessThan(unmergedCount);
    }
  });

  it('independently fails a tall edited stack while keeping legal evidence conditional',()=>{
    const option:Option={name:'Edited',footprint:metric([[30,30],[5,30],[5,5],[30,5]]),floors:8,floorHeight:3};
    expect(roadCheck(option)?.state).toBe('pass');
    option.floors=10;
    const checks=evaluateScenario(square,option,'residential',scenario);
    expect(checks.find(row=>row.name==='Scenario envelope')?.state).toBe('pass');
    expect(checks.find(row=>row.name==='Scenario road height')).toMatchObject({state:'fail',value:'30.0 / 26.0 m'});
    expect(checks.find(row=>row.name==='Roadside setbacks and height')?.state).toBe('conditional');
    expect(roadCheck(option)?.detail).toContain('signed perpendicular distance');
  });

  it('uses signed perpendicular distances at every corner and rejects invalid footprints',()=>{
    const crossing:Option={name:'Crossing road',footprint:metric([[5,-10],[30,-10],[30,10],[5,10]]),floors:1,floorHeight:2};
    expect(roadCheck(crossing)?.state).toBe('fail');
    const invalid={...crossing,footprint:metric([[5,5],[30,30],[5,30],[30,5]])};
    expect(roadCheck(invalid)?.state).toBe('fail');
    const rotatedPlot=metric([[0,0],[40,40],[0,80],[-40,40]]);
    const rotatedFootprint=metric([[0,10],[10,20],[0,30],[-10,20]]);
    expect(roadCheck({...crossing,footprint:rotatedFootprint,floors:10,floorHeight:3},rotatedPlot)?.state).toBe('pass');
    expect(roadCheck({...crossing,footprint:rotatedFootprint,floors:11,floorHeight:3},rotatedPlot)?.state).toBe('fail');
  });
});
