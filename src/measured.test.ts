import {describe,expect,it} from 'vitest';
import {area,emptyProgram,evaluateScenario,toLngLat,toMeters,type Point,type Program,type Scenario,type Use} from './engine';

const origin:Point=[100.6374,13.7453];
const metric=(points:Point[]):Point[]=>{
  const [x,y]=toMeters(origin);
  return points.map(([dx,dy])=>toLngLat([x+dx,y+dy]));
};
const plot=metric([[0,0],[40,0],[40,40],[0,40]]);
const footprint=metric([[5,5],[25,5],[25,25],[5,25]]);
const scenario:Scenario={frontageEdge:0,roadWidth:8,otherClearance:1,openGround:false,officeAllFloors:false,roadNetwork:'unknown',station:'unknown'};
const evaluate=(program:Partial<Program>,overrides:Partial<Scenario>={},use:Use='residential',ring=footprint,parcel=plot)=>{
  const checks=evaluateScenario(parcel,{name:'Measured ground',footprint:ring,floors:4,floorHeight:3,program:{...emptyProgram(),...program}},use,{...scenario,...overrides});
  return (name:string)=>{
    const check=checks.find(result=>result.name===name);
    expect(check,`Missing check: ${name}`).toBeDefined();
    return check!;
  };
};

describe('measured qualifying ground areas',()=>{
  it('initializes optional measurements as unknown',()=>{
    expect(emptyProgram()).toMatchObject({osrOpenArea:null,bmaOpenArea:null});
  });

  it('uses separate OSR gross-floor and BMA parcel-area denominators',()=>{
    const check=evaluate({osrOpenArea:125,bmaOpenArea:470});
    expect(check('Ground area inputs').state).toBe('pass');
    expect(check('R5 open space')).toMatchObject({state:'pass',value:'125 / 120 m²'});
    expect(check('BMA ground open')).toMatchObject({state:'fail',value:'470 / 480 m²'});
    const reverse=evaluate({osrOpenArea:115,bmaOpenArea:490});
    expect(reverse('R5 open space').state).toBe('fail');
    expect(reverse('BMA ground open').state).toBe('pass');
    expect(evaluate({osrOpenArea:125,bmaOpenArea:150},{},'office')('BMA ground open'))
      .toMatchObject({state:'fail',value:'150 / 160 m²'});
  });

  it('falls back independently only for measurements that are absent',()=>{
    expect(evaluate({osrOpenArea:125})('BMA ground open').state).toBe('conditional');
    expect(evaluate({bmaOpenArea:490})('R5 open space').state).toBe('conditional');
    const osrMeasured=evaluate({osrOpenArea:125},{openGround:true});
    expect(osrMeasured('R5 open space').value).toBe('125 / 120 m²');
    expect(osrMeasured('BMA ground open')).toMatchObject({state:'pass',value:'1200 / 480 m²'});
    const bmaMeasured=evaluate({bmaOpenArea:490},{openGround:true});
    expect(bmaMeasured('R5 open space')).toMatchObject({state:'pass',value:'1200 / 120 m²'});
    expect(bmaMeasured('BMA ground open').value).toBe('490 / 480 m²');
  });

  it('lets explicit zero override residual ground independently',()=>{
    const osrZero=evaluate({osrOpenArea:0,plantingArea:1},{openGround:true});
    expect(osrZero('Ground area inputs').state).toBe('pass');
    expect(osrZero('R5 open space')).toMatchObject({state:'fail',value:'0 / 120 m²'});
    expect(osrZero('BMA ground open').state).toBe('pass');
    expect(osrZero('R5 planting').state).toBe('fail');
    const bmaZero=evaluate({bmaOpenArea:0},{openGround:true});
    expect(bmaZero('R5 open space').state).toBe('pass');
    expect(bmaZero('BMA ground open')).toMatchObject({state:'fail',value:'0 / 480 m²'});
  });

  it.each([-1,NaN,Infinity,-Infinity,area(plot)-area(footprint)+1])('rejects impossible OSR area %s without disabling valid BMA area',invalid=>{
    const check=evaluate({osrOpenArea:invalid,bmaOpenArea:500,plantingArea:300},{openGround:true});
    expect(check('Ground area inputs').state).toBe('fail');
    expect(check('R5 open space').state).toBe('conditional');
    expect(check('R5 planting').state).toBe('conditional');
    expect(check('BMA ground open').state).toBe('pass');
  });

  it.each([-1,NaN,Infinity,-Infinity,area(plot)-area(footprint)+1])('rejects impossible BMA area %s without disabling valid OSR area',invalid=>{
    const check=evaluate({osrOpenArea:200,bmaOpenArea:invalid,plantingArea:100},{openGround:true});
    expect(check('Ground area inputs').state).toBe('fail');
    expect(check('BMA ground open').state).toBe('conditional');
    expect(check('R5 open space').state).toBe('pass');
    expect(check('R5 planting').state).toBe('pass');
  });

  it('accepts measurements equal to the available unbuilt ground',()=>{
    const residual=area(plot)-area(footprint);
    expect(evaluate({osrOpenArea:residual,bmaOpenArea:residual})('Ground area inputs').state).toBe('pass');
  });

  it('requires half of actual OSR area for planting, with OSR as its upper bound',()=>{
    const program={osrOpenArea:200,bmaOpenArea:600};
    expect(evaluate({...program,plantingArea:75})('R5 planting')).toMatchObject({state:'fail',value:'75 / 100 m²'});
    expect(evaluate({...program,plantingArea:100})('R5 planting').state).toBe('pass');
    expect(evaluate({...program,plantingArea:201})('R5 planting').state).toBe('fail');
    expect(evaluate({bmaOpenArea:600,plantingArea:300})('R5 planting').state).toBe('conditional');
  });

  it.each([
    ['self-crossing footprint',metric([[5,5],[25,25],[5,25],[25,5]]),plot],
    ['footprint outside parcel',metric([[25,5],[45,5],[45,25],[25,25]]),plot],
    ['self-crossing parcel',footprint,metric([[0,0],[40,40],[0,40],[40,0]])],
    ['empty parcel',footprint,[]],
  ] as [string,Point[],Point[]][])('withholds measured-area passes for %s',(_label,ring,parcel)=>{
    const check=evaluate({osrOpenArea:200,bmaOpenArea:600,plantingArea:100},{openGround:true},'residential',ring,parcel);
    expect(check('Ground area inputs').state).toBe('fail');
    for(const name of ['R5 open space','BMA ground open','R5 planting']) expect(check(name).state).toBe('conditional');
  });
});
