import {describe,expect,it} from 'vitest';
import {area,emptyProgram,evaluateScenario,toLngLat,toMeters,type Point,type Program,type Scenario,type Use} from './engine';

const [x,y]=toMeters([100.6374,13.7453]);
const metric=(points:Point[]):Point[]=>points.map(([dx,dy])=>toLngLat([x+dx,y+dy]));
const plot=metric([[0,0],[100,0],[100,100],[0,100]]);
const footprint=metric([[10,10],[40,10],[40,50],[10,50]]);
const scenario:Scenario={frontageEdge:0,roadWidth:12,otherClearance:1,openGround:false,officeAllFloors:false,roadNetwork:'yes',station:'no'};
const evaluate=(program:Partial<Program>,use:Use='office',overrides:Partial<Scenario>={},floors=1)=>{
  const checks=evaluateScenario(plot,{name:'Program',footprint,floors,floorHeight:3,program:{...emptyProgram(),...program}},use,{...scenario,...overrides});
  return (name:string)=>{
    const result=checks.find(check=>check.name===name);
    expect(result,`Missing check: ${name}`).toBeDefined();
    return result!;
  };
};

describe('program validity and legal screens',()=>{
  it.each([[300,'pass'],[300.01,'fail'],[1000,'fail'],[1000.01,'fail']] as const)('screens office operating area %s without qualifying alternatives', (officeOperatingArea,state)=>{
    expect(evaluate({officeOperatingArea},'office',{roadNetwork:'no'})('Office use eligibility').state).toBe(state);
  });

  it.each([[300,'pass'],[1000,'pass'],[1000.01,'fail']] as const)('screens office operating area %s with qualifying road evidence',(officeOperatingArea,state)=>{
    expect(evaluate({officeOperatingArea})('Office use eligibility').state).toBe(state);
  });

  it.each([[299.99,0,'pass'],[300,0,'fail'],[300,5,'pass']] as const)('screens parking at working-room area %s with %s spaces',(officeWorkArea,parkingSpaces,state)=>{
    expect(evaluate({officeWorkArea,parkingSpaces})('Parking count').state).toBe(state);
  });

  it.each([[79,3999.99,'Not triggered'],[80,3999.99,'EIA required'],[79,4000,'EIA required']] as const)('classifies EIA for %s units and %s usable area',(residentialUnits,usableArea,value)=>{
    const check=evaluate({residentialUnits,usableArea},'residential',{},5);
    expect(check('Program inputs').state).toBe('pass');
    expect(check('Residential EIA trigger')).toMatchObject({state:'na',value});
  });

  it('keeps mixed small and large units conditional except for known shortfalls',()=>{
    const program={residentialUnits:10,largeUnits:5};
    expect(evaluate({...program,parkingSpaces:4},'residential')('Parking count').state).toBe('fail');
    expect(evaluate({...program,parkingSpaces:5},'residential')('Parking count').state).toBe('conditional');
    expect(evaluate({...program,parkingSpaces:100},'residential')('Parking count').state).toBe('conditional');
    expect(evaluate({residentialUnits:10,largeUnits:0,parkingSpaces:100},'residential')('Parking count').state).toBe('conditional');
    expect(evaluate({residentialUnits:5,largeUnits:5,parkingSpaces:5},'residential')('Parking count').state).toBe('pass');
  });

  it('detects a large-building lower-bound shortfall with mixed units',()=>{
    const required=Math.ceil(area(footprint)*5/120);
    const program={residentialUnits:10,largeUnits:5};
    expect(evaluate({...program,parkingSpaces:required-1},'residential',{},5)('Parking count').state).toBe('fail');
    expect(evaluate({...program,parkingSpaces:required},'residential',{},5)('Parking count').state).toBe('conditional');
  });

  it.each([-1,NaN,Infinity,-Infinity])('rejects nonfinite or negative supplied quantities %s',invalid=>{
    for(const field of Object.keys(emptyProgram()) as (keyof Program)[])
      expect(evaluate({[field]:invalid})('Program inputs').state).toBe('fail');
    const office=evaluate({officeOperatingArea:invalid,officeWorkArea:300,parkingSpaces:5},'office',{officeAllFloors:true});
    expect(office('Office use eligibility').state).toBe('conditional');
    expect(office('Parking count').state).toBe('conditional');
    const residential=evaluate({residentialUnits:invalid,largeUnits:0,usableArea:100,parkingSpaces:5},'residential');
    expect(residential('Residential EIA trigger').state).toBe('conditional');
    expect(residential('Parking count').state).toBe('conditional');
  });

  it.each(['residentialUnits','largeUnits','parkingSpaces'] as const)('requires integer %s',field=>{
    const check=evaluate({residentialUnits:10,largeUnits:5,parkingSpaces:10,[field]:5.5},'residential');
    expect(check('Program inputs').state).toBe('fail');
    expect(check('Parking count').state).toBe('conditional');
    if(field!=='parkingSpaces') expect(check('Residential EIA trigger').state).toBe('conditional');
  });

  it.each([
    {officeOperatingArea:area(footprint)+1},
    {officeWorkArea:area(footprint)+1},
    {officeOperatingArea:300,officeWorkArea:301},
  ])('withholds office and parking results for inconsistent office areas %j',program=>{
    const check=evaluate({...program,parkingSpaces:100});
    expect(check('Program inputs').state).toBe('fail');
    expect(check('Office use eligibility').state).toBe('conditional');
    expect(check('Parking count').state).toBe('conditional');
  });

  it.each([
    {residentialUnits:5,largeUnits:6},
    {residentialUnits:30,largeUnits:30},
    {residentialUnits:80,usableArea:area(footprint)+1},
  ])('withholds residential results for inconsistent areas or units %j',program=>{
    const check=evaluate({...program,parkingSpaces:100},'residential');
    expect(check('Program inputs').state).toBe('fail');
    expect(check('Residential EIA trigger').state).toBe('conditional');
    expect(check('Parking count').state).toBe('conditional');
  });

  it.each([[14,5.99,'conditional'],[15,5.99,'fail'],[15,6,'conditional'],[15,6.01,'conditional']] as const)('screens access for %s proposed spaces and a %s m road',(parkingSpaces,roadWidth,state)=>{
    expect(evaluate({officeWorkArea:299.99,parkingSpaces},'office',{roadWidth})('Parking access').state).toBe(state);
  });

  it('uses required parking as well as proposed parking for access',()=>{
    expect(evaluate({officeWorkArea:900,parkingSpaces:14},'office',{roadWidth:5.99})('Parking access').state).toBe('fail');
    expect(evaluate({officeWorkArea:900,parkingSpaces:14},'office',{roadWidth:6})('Parking access').state).toBe('conditional');
  });

  it('retains separate legal geometry and fire-access gaps below 23 m',()=>{
    const check=evaluate({},'residential',{},7);
    expect(check('Supported height').state).toBe('pass');
    for(const name of ['Legal site evidence','Roadside setbacks and height','Openings and boundary clearances','Fire and building access','Parking layout','Parking access'])
      expect(check(name).state).toBe('conditional');
  });
});
