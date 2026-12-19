import {describe,it,expect} from 'vitest';
import {area,edgeEnvelope,evaluateScenario,generate,validatePlot} from './engine';
import {representativePlot as plot,representativeScenario as scenario,plotProvenance,primaryPlot,primaryScenario,primaryUse,primaryOptions,narrowRoadOptions} from './demo';

describe('illustrative residential gap',()=>{
  it('offers two concepts with passing scenario budgets and unresolved legal evidence',()=>{
    expect(validatePlot(primaryPlot)).toBeNull();
    expect(primaryPlot).toHaveLength(7);
    expect(primaryScenario.frontageEdge).toBe(0);
    const options=primaryOptions();
    expect(options).toHaveLength(2);
    for(const option of options){
      const checks=evaluateScenario(primaryPlot,option,primaryUse,primaryScenario);
      expect(checks.filter(c=>c.state==='fail'||c.state==='scope')).toEqual([]);
      for(const name of ['Scenario envelope','Scenario road height','FAR 4:1','R5 open space','BMA ground open','R5 planting','Parking count'])
        expect(checks.find(c=>c.name===name)?.state,name).toBe('pass');
      for(const name of ['Legal site evidence','Roadside setbacks and height','Openings and boundary clearances','Fire and building access','Parking layout'])
        expect(checks.find(c=>c.name===name)?.state,name).toBe('conditional');
      expect(option.program.osrOpenArea).toBeNull();
      expect(option.program.bmaOpenArea).toBeNull();
    }
  });

  it('attaches primary context provenance only to the exact illustrative geometry',()=>{
    expect(plotProvenance(primaryPlot).label).toContain('Illustrative user-drawn gap');
    expect(plotProvenance(primaryPlot)).toHaveProperty('contextUrl');
    const edited=primaryPlot.map(p=>[...p] as [number,number]);edited[0][0]+=0.00001;
    expect(plotProvenance(edited).label).toContain('User-drawn or edited');
    expect(plotProvenance(edited)).not.toHaveProperty('contextUrl');
  });

  it('retains two narrow-road office concepts and the intended eligibility failure',()=>{
    const options=narrowRoadOptions();
    expect(options).toHaveLength(2);
    expect(evaluateScenario(plot,options[0],'office',scenario).find(c=>c.name==='Office use eligibility')?.state).toBe('fail');
    expect(evaluateScenario(plot,options[1],'office',scenario).find(c=>c.name==='Office use eligibility')?.state).toBe('pass');
  });
});

describe('imagery-traced representative site',()=>{
  it('fits two independently checked office concepts inside the irregular plot',()=>{
    expect(validatePlot(plot)).toBeNull();
    expect(plot).toHaveLength(7);
    expect(area(plot)).toBeGreaterThan(700);
    expect(area(plot)).toBeLessThan(1400);
    const options=generate(plot,scenario,'office');
    expect(options).toHaveLength(2);
    for(const option of options){
      const checks=evaluateScenario(plot,option,'office',scenario);
      expect(checks.find(c=>c.name==='Scenario envelope')?.state).toBe('pass');
      expect(checks.find(c=>c.name==='Scenario road height')?.state).toBe('pass');
      expect(checks.find(c=>c.name==='Office use eligibility')?.state).toBe('pass');
      expect(checks.find(c=>c.name==='Legal site evidence')?.state).toBe('conditional');
    }
    expect(area(options[0].footprint)*options[0].floors).toBeLessThanOrEqual(300);
    expect(area(options[1].footprint)*options[1].floors).toBeLessThanOrEqual(300);
  });

  it('retains an oversized office and changes eligibility at 12 m without granting a legal-site pass',()=>{
    const options=generate(plot,{...scenario,roadWidth:12},'office');
    expect(area(options[0].footprint)*options[0].floors).toBeGreaterThan(300);
    const result=(width:number,index=0,network=scenario.roadNetwork)=>evaluateScenario(plot,options[index],'office',{...scenario,roadWidth:width,roadNetwork:network}).find(c=>c.name==='Office use eligibility')?.state;
    expect(result(5)).toBe('fail');
    expect(result(11.5)).toBe('fail');
    expect(result(12)).toBe('pass');
    expect(result(12,0,'unknown')).toBe('conditional');
    expect(result(5,1)).toBe('pass');
    expect(evaluateScenario(plot,options[0],'office',{...scenario,roadWidth:12}).find(c=>c.name==='Legal site evidence')?.state).toBe('conditional');
    expect(edgeEnvelope(plot,scenario)).not.toEqual(edgeEnvelope(plot,{...scenario,roadWidth:12}));
  });

  it('does not attach original trace provenance to edited geometry',()=>{
    expect(plotProvenance(plot).label).toBe('Representative plot, not a verified cadastral boundary');
    const edited=plot.map(p=>[...p] as [number,number]);edited[0][0]+=0.00001;
    expect(plotProvenance(edited).label).toContain('User-drawn or edited');
    expect(plotProvenance(edited)).not.toHaveProperty('imageryUrl');
  });
});
