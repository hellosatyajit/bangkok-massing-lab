import {describe,expect,it} from 'vitest';
import proj4 from 'proj4';
import {area,buildingUse,displayArea,emptyProgram,evaluate,evaluateScenario,generate,inset,toLngLat,toMeters,validatePlot,type BuildingType,type Point,type Scenario} from './engine';

const origin:Point=[100.6374,13.7453];
const metric=(points:Point[]):Point[]=>{
  const [x,y]=toMeters(origin);
  return points.map(([dx,dy])=>toLngLat([x+dx,y+dy]));
};
describe('parcel and massing',()=>{
  it('reuses the projection without changing coordinates or mutating inputs',()=>{
    const utm='+proj=utm +zone=47 +datum=WGS84 +units=m +no_defs';
    for(const point of [[100,13],[100.6374,13.7453],[101,14]] as Point[]){
      const original=[...point];
      const metric=proj4('EPSG:4326',utm,point) as Point;
      expect(toMeters(point)).toEqual(metric);
      expect(toLngLat(metric)).toEqual(proj4(utm,'EPSG:4326',metric));
      expect(toMeters(point)).toEqual(metric);
      expect(point).toEqual(original);
    }
  });
  it('does not round a strict-scope pass up to its excluded threshold',()=>{
    expect(displayArea(9999.52)).toBe('<10,000');
    expect(displayArea(10000)).toBe('10,000');
    const plot=metric([[0,0],[100,0],[100,100],[0,100]]);
    const side=Math.sqrt(9999.6/4);
    const option={name:'Near threshold',footprint:metric([[10,10],[10+side,10],[10+side,10+side],[10,10+side]]),floors:4,floorHeight:3.2};
    const gross=area(option.footprint)*option.floors;
    expect(gross).toBeGreaterThan(9999.5);
    expect(gross).toBeLessThan(10000);
    expect(evaluate(plot,option,'residential',0).find(c=>c.name==='FAR 4:1')?.value).toMatch(/^<10,000/);
  });
  it('rejects a crossing plot',()=>{
    expect(validatePlot(metric([[0,0],[30,30],[0,30],[30,0]]))).toMatch(/cross/);
  });
  it('rejects a repeated corner that creates a zero-length edge',()=>{
    expect(validatePlot(metric([[0,0],[40,0],[40,0],[40,40],[0,40]]))).toMatch(/zero length/);
  });
  it('rejects a plot with overlapping non-adjacent edges',()=>{
    expect(validatePlot(metric([[0,0],[40,0],[40,40],[0,40],[0,20],[20,20],[20,0],[10,0],[10,10],[0,10]]))).toMatch(/cross or touch/);
  });
  it('rejects adjacent backtracking while accepting a straight-through corner',()=>{
    expect(validatePlot(metric([[0,0],[40,0],[20,0],[40,40],[0,40]]))).toMatch(/overlap/);
    expect(validatePlot(metric([[0,0],[20,0],[40,0],[40,40],[0,40]]))).toBeNull();
  });
  it('measures a concave plot and keeps generated concepts within the inset',()=>{
    const plot=metric([[0,0],[45,0],[45,20],[25,20],[25,40],[0,40]]);
    expect(validatePlot(plot)).toBeNull();
    expect(area(plot)).toBeCloseTo(1400,-1);
    expect(inset(plot,3).length).toBeGreaterThan(0);
    const options=generate(plot,3);
    expect(options).toHaveLength(2);
    expect(area(options[1].footprint)).toBeLessThan(area(options[0].footprint));
    for(const option of options) {
      const checks=evaluate(plot,option,'residential',3);
      expect(['Inset envelope','R5 open space','Residential ground open'].map(name=>checks.find(c=>c.name===name)?.state)).toEqual(['conditional','conditional','conditional']);
      expect(checks.find(c=>c.name==='FAR 4:1')?.state).toBe('pass');
      expect(checks.find(c=>c.name==='Road and zoning evidence')?.state).toBe('conditional');
    }
  });
  it('keeps two distinct valid concepts when a small plot can fit both',()=>{
    const plot=metric([[0,0],[8,0],[8,8],[0,8]]);
    const options=generate(plot,0);
    expect(options).toHaveLength(2);
    expect(options[0].name).toBe('Wider · lower');
    expect(validatePlot(options[0].footprint)).toBeNull();
    expect(validatePlot(options[1].footprint)).toBeNull();
    expect(area(options[1].footprint)).toBeGreaterThanOrEqual(30);
    expect(area(options[1].footprint)).toBeLessThan(area(options[0].footprint));
  });
  it('caps generated concepts on larger plots to the gross and residential ground budgets',()=>{
    for(const side of [55,100]) {
      const plot=metric([[0,0],[side,0],[side,side],[0,side]]);
      const site=area(plot);
      expect(validatePlot(plot)).toBeNull();
      const options=generate(plot,0);
      expect(options).toHaveLength(2);
      expect(area(options[0].footprint)).toBeCloseTo(Math.min(0.7*site,10000/4),0);
      expect(area(options[1].footprint)).toBeLessThan(area(options[0].footprint));
      for(const option of options) {
        const plate=area(option.footprint), gross=plate*option.floors, ground=site-plate;
        expect(validatePlot(option.footprint)).toBeNull();
        expect(gross).toBeLessThanOrEqual(4*site);
        expect(gross).toBeLessThan(10000);
        expect(ground).toBeGreaterThanOrEqual(0.3*site);
        expect(ground).toBeGreaterThanOrEqual(0.075*gross);
        const checks=evaluate(plot,option,'residential',0);
        expect(checks.find(c=>c.name==='FAR 4:1')?.state).toBe('pass');
        expect(checks.find(c=>c.name==='Supported gross area')?.state).toBe('pass');
        expect(checks.find(c=>c.name==='R5 open space')?.state).toBe('conditional');
        expect(checks.find(c=>c.name==='Residential ground open')?.state).toBe('conditional');
      }
    }
  });
  it('keeps scenario alternatives within floor-area and residual-ground budgets without measuring program areas',()=>{
    const scenario:Scenario={frontageEdge:0,roadWidth:20,otherClearance:0,openGround:false,officeAllFloors:false,roadNetwork:'unknown',station:'unknown'};
    for(const side of [8,55,100]){
      const plot=metric([[0,0],[side,0],[side,side],[0,side]]),site=area(plot);
      const options=generate(plot,scenario);
      expect(options).toHaveLength(2);
      expect(area(options[1].footprint)).toBeLessThan(area(options[0].footprint));
      for(const option of options){
        const plate=area(option.footprint),gross=plate*option.floors;
        expect(plate).toBeGreaterThanOrEqual(30);
        expect(plate).toBeLessThanOrEqual(0.7*site);
        expect(gross).toBeLessThanOrEqual(4*site);
        expect(gross).toBeLessThan(10000);
        expect(site-plate).toBeGreaterThanOrEqual(0.075*gross);
        expect(option.program).toEqual(emptyProgram());
      }
    }
  });
  it('generates distinct in-envelope blocks for each supported building type',()=>{
    const plot=metric([[0,0],[50,0],[50,50],[0,50]]);
    const scenario:Scenario={frontageEdge:0,roadWidth:12,otherClearance:3,openGround:true,officeAllFloors:true,roadNetwork:'yes',station:'no'};
    const expected:Record<BuildingType,number[]>={condo:[4,6],apartment:[3,5],office:[2,4],hotel:[3,6]};
    for(const type of ['condo','apartment','office','hotel'] as BuildingType[]){
      const use=buildingUse(type),options=generate(plot,scenario,use,type);
      expect(options.map(option=>option.floors)).toEqual(expected[type]);
      expect(area(options[1].footprint)).toBeLessThan(area(options[0].footprint));
      for(const option of options){
        const checks=evaluateScenario(plot,option,use,scenario);
        for(const name of ['Footprint geometry','Scenario envelope','Scenario road height','FAR 4:1','Supported height','Supported gross area'])
          expect(checks.find(check=>check.name===name)?.state,`${type}: ${name}`).toBe('pass');
      }
    }
  });
  it('marks an edited floor count over FAR as failed',()=>{
    const plot=metric([[0,0],[40,0],[40,40],[0,40]]);
    const option=generate(plot,3)[0];
    option.floors=20;
    expect(evaluate(plot,option,'residential',3).find(c=>c.name==='FAR 4:1')?.state).toBe('fail');
  });
  it('flags the BMA large-building gross-area or combined height threshold',()=>{
    const plot=metric([[0,0],[100,0],[100,100],[0,100]]);
    const footprint=metric([[10,10],[30,10],[30,40],[10,40]]);
    const largeBuilding=(floors:number,floorHeight:number)=>evaluate(plot,{name:'Threshold concept',footprint,floors,floorHeight},'residential',0)
      .find(c=>c.name==='BMA large building');
    expect(largeBuilding(4,3)?.value).toBe('Triggered'); // 2,400 m² below 15 m
    expect(largeBuilding(2,7.5)?.value).toBe('Triggered'); // 1,200 m² at 15 m
    expect(largeBuilding(2,7.45)).toMatchObject({value:'Not triggered',state:'conditional'});
    expect(largeBuilding(1,15)?.value).toBe('Not triggered'); // 600 m² at 15 m
    expect(largeBuilding(2,7.5)?.detail).toMatch(/requirements remain unchecked/);
  });
});
