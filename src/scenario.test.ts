import {describe,expect,it} from 'vitest';
import * as turf from '@turf/turf';
import {area,edgeEnvelope,emptyProgram,evaluateScenario,generate,heightEnvelope,polygon,toLngLat,toMeters,type Option,type Point,type Scenario} from './engine';

const origin:Point=[100.6374,13.7453];
const metric=(points:Point[]):Point[]=>{
  const [x,y]=toMeters(origin);
  return points.map(([dx,dy])=>toLngLat([x+dx,y+dy]));
};
const square=(side:number)=>metric([[0,0],[side,0],[side,side],[0,side]]);
const scenario:Scenario={frontageEdge:0,roadWidth:8,otherClearance:1,openGround:false,officeAllFloors:false,roadNetwork:'unknown',station:'unknown'};
const row=(plot:Point[],option:Option,use:'residential'|'office',assumptions:Scenario,name:string)=>
  evaluateScenario(plot,option,use,assumptions).find(check=>check.name===name);

describe('declared scenario',()=>{
  it('moves the road clearance with the selected frontage edge',()=>{
    const plot=square(40);
    const bounds=(frontageEdge:number)=>{
      const envelopes=edgeEnvelope(plot,{...scenario,frontageEdge});
      expect(envelopes).toHaveLength(1);
      const points=envelopes[0].map(toMeters);
      const [x,y]=toMeters(origin);
      return {
        left:Math.min(...points.map(p=>p[0]))-x,
        right:Math.max(...points.map(p=>p[0]))-x,
        bottom:Math.min(...points.map(p=>p[1]))-y,
        top:Math.max(...points.map(p=>p[1]))-y
      };
    };
    expect(bounds(0)).toMatchObject({left:expect.closeTo(1,0),right:expect.closeTo(39,0),bottom:expect.closeTo(3,0),top:expect.closeTo(39,0)});
    expect(bounds(1)).toMatchObject({left:expect.closeTo(1,0),right:expect.closeTo(37,0),bottom:expect.closeTo(1,0),top:expect.closeTo(39,0)});
  });

  it('resolves R5 open space and planting only from supplied ground assumptions',()=>{
    const plot=square(40);
    const option:Option={name:'Residential',footprint:metric([[5,5],[35,5],[35,35],[5,35]]),floors:4,floorHeight:3,program:emptyProgram()};
    const check=(assumptions:Scenario,name:string)=>row(plot,option,'residential',assumptions,name)?.state;
    expect(check(scenario,'R5 open space')).toBe('conditional');
    expect(check(scenario,'R5 planting')).toBe('conditional');
    const openGround={...scenario,openGround:true};
    expect(check(openGround,'R5 open space')).toBe('pass');
    expect(check(openGround,'R5 planting')).toBe('conditional');
    const open=area(plot)-area(option.footprint);
    option.program={...emptyProgram(),plantingArea:open/2};
    expect(check(openGround,'R5 planting')).toBe('pass');
    option.program.plantingArea=open/2-1;
    expect(check(openGround,'R5 planting')).toBe('fail');
    option.floors=11;
    expect(check(openGround,'R5 open space')).toBe('fail');
  });

  it('applies ordinary-office area limits and road or station evidence',()=>{
    const plot=square(60);
    const option:Option={name:'Office',footprint:metric([[10,10],[30,10],[30,30],[10,30]]),floors:3,floorHeight:3,program:emptyProgram()};
    const office=(operating:number,assumptions:Scenario)=>{
      option.program={...emptyProgram(),officeOperatingArea:operating};
      return row(plot,option,'office',assumptions,'Office use eligibility')?.state;
    };
    const wideRoad={...scenario,roadWidth:12};
    expect(office(300,wideRoad)).toBe('pass');
    expect(office(300.01,wideRoad)).toBe('conditional');
    expect(office(300.01,{...wideRoad,roadNetwork:'yes',station:'no'})).toBe('pass');
    expect(office(300.01,{...wideRoad,roadNetwork:'no',station:'yes'})).toBe('pass');
    expect(office(300.01,{...wideRoad,roadNetwork:'no',station:'unknown'})).toBe('conditional');
    expect(office(300.01,{...wideRoad,roadNetwork:'no',station:'no'})).toBe('fail');
    expect(office(300.01,{...scenario,roadNetwork:'yes',station:'no'})).toBe('fail');
    expect(office(1000.01,{...wideRoad,roadNetwork:'yes',station:'yes'})).toBe('fail');
  });
  it('screens R5 hotel room thresholds and EIA independently',()=>{
    const plot=square(50);
    const assumptions:Scenario={...scenario,roadWidth:8,roadNetwork:'no',station:'no',openGround:true};
    const option=generate(plot,assumptions,'hotel','hotel')[0];
    const hotel=(rooms:number,conditions:Scenario,usableArea=1000)=>{
      option.program={...emptyProgram(),hotelRooms:rooms,usableArea};
      return evaluateScenario(plot,option,'hotel',conditions);
    };
    const eligibility=(checks:ReturnType<typeof hotel>)=>checks.find(check=>check.name==='Hotel use eligibility')?.state;
    expect(eligibility(hotel(50,assumptions))).toBe('pass');
    expect(eligibility(hotel(51,assumptions))).toBe('fail');
    expect(eligibility(hotel(51,{...assumptions,roadWidth:16,roadNetwork:'yes'}))).toBe('pass');
    expect(eligibility(hotel(80,{...assumptions,roadWidth:16,roadNetwork:'yes'}))).toBe('pass');
    expect(eligibility(hotel(81,{...assumptions,roadWidth:16,roadNetwork:'yes'}))).toBe('fail');
    expect(eligibility(hotel(81,{...assumptions,station:'yes'}))).toBe('pass');
    expect(hotel(80,assumptions).find(check=>check.name==='Hotel EIA trigger')?.value).toBe('EIA required');
    expect(hotel(50,assumptions,4000).find(check=>check.name==='Hotel EIA trigger')?.value).toBe('EIA required');
  });

  it('triggers residential EIA at 80 units even when usable area is blank',()=>{
    const plot=square(40);
    const option:Option={name:'Residential',footprint:metric([[5,5],[25,5],[25,25],[5,25]]),floors:4,floorHeight:3,program:{...emptyProgram(),residentialUnits:80}};
    expect(row(plot,option,'residential',scenario,'Residential EIA trigger')).toMatchObject({value:'EIA required',state:'na'});
  });

  it('offers offices above 300 m² only with a known qualifying road or station',()=>{
    const assumptions={...scenario,roadWidth:12,roadNetwork:'yes' as const};
    const options=generate(square(60),assumptions,'office');
    expect(options).toHaveLength(2);
    expect(area(options[0].footprint)*options[0].floors).toBeGreaterThan(300);
    expect(area(options[0].footprint)*options[0].floors).toBeLessThanOrEqual(1000);
    expect(area(options[1].footprint)*options[1].floors).toBeLessThanOrEqual(300);
    expect(row(square(60),options[0],'office',{...assumptions,officeAllFloors:true},'Office use eligibility')?.state).toBe('pass');
    expect(row(square(60),options[0],'office',scenario,'Office use eligibility')).toMatchObject({state:'conditional',value:'Operating area needed'});
    expect(row(square(60),options[1],'office',scenario,'Office use eligibility')).toMatchObject({state:'conditional',value:'Operating area needed'});
    expect(row(square(60),options[1],'office',{...scenario,officeAllFloors:true},'Office use eligibility')?.state).toBe('pass');
    for(const evidence of [scenario,{...scenario,roadWidth:12},{...scenario,roadWidth:5,roadNetwork:'yes' as const}]){
      const capped=generate(square(60),evidence,'office');
      expect(capped).toHaveLength(2);
      for(const option of capped){
        expect(area(option.footprint)*option.floors).toBeLessThanOrEqual(300);
        expect(option.program).toEqual(emptyProgram());
      }
    }
    const stationOptions=generate(square(60),{...scenario,station:'yes'},'office');
    expect(area(stationOptions[0].footprint)*4).toBeGreaterThan(300);
    expect(area(stationOptions[1].footprint)*6).toBeLessThanOrEqual(300);
  });

  it('fits distinct stacks independently at their roof on a narrow road',()=>{
    const plot=metric([[0,0],[60,0],[60,14],[0,14]]);
    const assumptions={...scenario,roadWidth:0,otherClearance:0,openGround:true};
    const options=generate(plot,assumptions);
    expect(options).toHaveLength(2);
    expect(options.map(option=>[option.floors,option.floorHeight])).toEqual([[4,3.2],[6,3.2]]);
    expect(area(options[1].footprint)).toBeLessThan(area(options[0].footprint));
    expect(Math.min(...options[1].footprint.map(p=>toMeters(p)[1]))).toBeGreaterThan(Math.min(...options[0].footprint.map(p=>toMeters(p)[1])));
    for(const option of options){
      expect(heightEnvelope(plot,assumptions,option.floors*option.floorHeight).some(section=>turf.booleanWithin(polygon(option.footprint),polygon(section)))).toBe(true);
      for(const name of ['Scenario envelope','Scenario road height','FAR 4:1','R5 open space','BMA ground open','Supported gross area'])
        expect(row(plot,option,'residential',assumptions,name)?.state).toBe('pass');
    }
  });

  it('keeps generated stacks in one roof section of a split concave envelope',()=>{
    const plot=metric([[0,0],[60,0],[60,40],[40,40],[40,8],[20,8],[20,40],[0,40]]);
    const assumptions={...scenario,roadWidth:0,otherClearance:0};
    expect(heightEnvelope(plot,assumptions,19.2)).toHaveLength(2);
    const options=generate(plot,assumptions);
    expect(options).toHaveLength(2);
    for(const option of options){
      const sections=heightEnvelope(plot,assumptions,option.floors*option.floorHeight);
      expect(sections.some(section=>turf.booleanWithin(polygon(option.footprint),polygon(section)))).toBe(true);
      expect(row(plot,option,'residential',assumptions,'Scenario road height')?.state).toBe('pass');
    }
  });

  it('omits a taller stack when its roof cannot hold 30 m²',()=>{
    const plot=metric([[0,0],[20,0],[20,11],[0,11]]);
    const assumptions={...scenario,roadWidth:0,otherClearance:0};
    const options=generate(plot,assumptions);
    expect(options).toHaveLength(1);
    expect(options[0].floors).toBe(4);
    expect(area(options[0].footprint)).toBeGreaterThanOrEqual(30);
    expect(generate(metric([[0,0],[20,0],[20,7],[0,7]]),assumptions)).toEqual([]);
  });

  it('shows the large-building parking lower bound before the use schedule is known',()=>{
    const plot=square(100);
    const option:Option={name:'Large',footprint:metric([[10,10],[40,10],[40,40],[10,40]]),floors:4,floorHeight:3.2,program:emptyProgram()};
    expect(row(plot,option,'residential',scenario,'Parking count')).toMatchObject({state:'conditional',value:'≥30 required'});
    option.program={...emptyProgram(),parkingSpaces:0};
    expect(row(plot,option,'residential',scenario,'Parking count')?.state).toBe('fail');
  });

  it('finds two concepts inside a long rotated parcel',()=>{
    const c=Math.SQRT1_2;
    const rotated:Point[]=([[0,0],[50,0],[50,7],[0,7]] as Point[]).map(([x,y])=>[c*(x-y),c*(x+y)]);
    const plot=metric(rotated);
    const assumptions={...scenario,roadWidth:20,otherClearance:1};
    expect(edgeEnvelope(plot,assumptions).length).toBeGreaterThan(0);
    const options=generate(plot,assumptions);
    expect(options).toHaveLength(2);
    for(const option of options) expect(row(plot,option,'residential',assumptions,'Scenario envelope')?.state).toBe('pass');
  });

  it('finds concepts in a parcel with a narrow but usable envelope',()=>{
    const plot=metric([[0,0],[50,0],[50,7.1],[0,7.1]]);
    const assumptions={...scenario,roadWidth:8,otherClearance:1};
    expect(edgeEnvelope(plot,assumptions).length).toBeGreaterThan(0);
    const options=generate(plot,assumptions);
    expect(options).toHaveLength(2);
    for(const option of options) expect(row(plot,option,'residential',assumptions,'Scenario envelope')?.state).toBe('pass');
  });

  it('finds a plate in a long arm of an L-shaped parcel',()=>{
    const plot=metric([[0,0],[100,0],[100,8],[8,8],[8,100],[0,100]]);
    const envelopes=edgeEnvelope(plot,scenario);
    expect(envelopes.length).toBeGreaterThan(0);
    expect(envelopes.reduce((sum,envelope)=>sum+area(envelope),0)).toBeGreaterThan(900);
    const options=generate(plot,scenario);
    expect(options.length).toBeGreaterThan(0);
    for(const option of options) expect(row(plot,option,'residential',scenario,'Scenario envelope')?.state).toBe('pass');
  });

  it('prefers the usable long arm over a small square pocket',()=>{
    const plot=metric([[0,0],[100,0],[100,8],[20,8],[20,20],[0,20]]);
    const options=generate(plot,scenario);
    expect(options.length).toBeGreaterThan(0);
    expect(area(options[0].footprint)).toBeGreaterThan(150);
    for(const option of options) expect(row(plot,option,'residential',scenario,'Scenario envelope')?.state).toBe('pass');
  });

  it('withholds open and planting passes for a footprint crossing the parcel',()=>{
    const plot=square(40);
    const option:Option={name:'Crossing',footprint:metric([[25,5],[55,5],[55,35],[25,35]]),floors:4,floorHeight:3.2,program:{...emptyProgram(),plantingArea:400}};
    const assumptions={...scenario,openGround:true};
    expect(row(plot,option,'residential',assumptions,'Scenario envelope')?.state).toBe('fail');
    expect(row(plot,option,'residential',assumptions,'R5 open space')?.state).toBe('conditional');
    expect(row(plot,option,'residential',assumptions,'R5 planting')?.state).toBe('conditional');
  });

  it('withholds area-dependent results for a self-crossing edited footprint',()=>{
    const plot=square(40);
    const option:Option={name:'Invalid',footprint:metric([[5,5],[35,35],[5,35],[35,5]]),floors:4,floorHeight:3.2,
      program:{...emptyProgram(),officeOperatingArea:0,officeWorkArea:300,parkingSpaces:5}};
    const checks=evaluateScenario(plot,option,'office',{...scenario,openGround:true});
    expect(checks.find(check=>check.name==='Footprint geometry')?.state).toBe('fail');
    for(const name of ['Scenario envelope','FAR 4:1','Supported gross area','BMA large building','Office use eligibility','Parking count'])
      expect(checks.find(check=>check.name===name)).toMatchObject({state:'conditional',value:'Valid footprint needed'});
    expect(checks.find(check=>check.name==='Supported height')?.state).toBe('pass');
  });

  it('shows office area precision on either side of legal thresholds',()=>{
    const plot=square(60);
    const option:Option={name:'Office',footprint:metric([[10,10],[40,10],[40,30],[10,30]]),floors:2,floorHeight:3.2,program:{...emptyProgram(),officeOperatingArea:300.01}};
    expect(row(plot,option,'office',scenario,'Office use eligibility')?.value).toBe('300.01 m²');
    option.program!.officeOperatingArea=1000.01;
    expect(row(plot,option,'office',scenario,'Office use eligibility')).toMatchObject({state:'fail',value:'1,000.01 / 1,000 m²'});
    option.program!.officeOperatingArea=300.000000001;
    expect(row(plot,option,'office',scenario,'Office use eligibility')?.value).toBe('300.000000001 m²');
  });
});
