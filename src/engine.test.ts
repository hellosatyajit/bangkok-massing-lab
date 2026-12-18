import {describe,expect,it} from 'vitest';
import {area,evaluate,generate,inset,toLngLat,toMeters,validatePlot,type Point} from './engine';

const origin:Point=[100.6374,13.7453];
const metric=(points:Point[]):Point[]=>{
  const [x,y]=toMeters(origin);
  return points.map(([dx,dy])=>toLngLat([x+dx,y+dy]));
};
describe('parcel and massing',()=>{
  it('rejects a crossing plot',()=>{
    expect(validatePlot(metric([[0,0],[30,30],[0,30],[30,0]]))).toMatch(/cross/);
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
      expect(checks.find(c=>c.name==='Inset envelope')?.state).toBe('pass');
      expect(checks.find(c=>c.name==='FAR 4:1')?.state).toBe('pass');
      expect(checks.find(c=>c.name==='Road and zoning evidence')?.state).toBe('conditional');
    }
  });
  it('marks an edited floor count over FAR as failed',()=>{
    const plot=metric([[0,0],[40,0],[40,40],[0,40]]);
    const option=generate(plot,3)[0];
    option.floors=20;
    expect(evaluate(plot,option,'residential',3).find(c=>c.name==='FAR 4:1')?.state).toBe('fail');
  });
});
