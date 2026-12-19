import {describe,expect,it} from 'vitest';
import * as turf from '@turf/turf';
import raw from '../public/data/official-site.json?raw';
import {primaryPlot,primaryScenario,representativePlot,representativeScenario} from './demo';
import {polygon} from './engine';
import {parseOfficialSiteData,screenOfficialSite,officialBuildingContext} from './official-site';

// These tests use the acquired BMA snapshot, unlike the synthetic geometry suite.
const data=parseOfficialSiteData(JSON.parse(raw));
describe('acquired R5 site data',()=>{
  it('loads complete source-tagged records with the observed counts',()=>{
    expect(data).not.toBeNull();
    expect(data!.zones.features).toHaveLength(4);
    expect(data!.buildings.features).toHaveLength(8838);
    expect(data!.roads.features).toHaveLength(76);
  });
  it('keeps the fitting example inside R5 and free of recorded building overlap',()=>{
    const result=screenOfficialSite(data!,primaryPlot,primaryScenario.frontageEdge);
    expect(result.zone).toMatchObject({status:'inside',subzones:['ย.๕-๑๘']});
    expect(result.road.status).toBe('none');
    const shape=polygon(primaryPlot),[w,s,e,n]=turf.bbox(shape);
    for(const building of data!.buildings.features){
      const [bw,bs,be,bn]=turf.bbox(building);
      if(be<w||bw>e||bn<s||bs>n)continue;
      const overlap=turf.intersect(turf.featureCollection([shape,building]));
      expect(overlap?turf.area(overlap):0).toBeLessThan(0.001);
    }
  });
  it('corroborates the narrow-road study without inferring legal approval',()=>{
    const result=screenOfficialSite(data!,representativePlot,representativeScenario.frontageEdge);
    expect(result.zone).toMatchObject({status:'inside',subzones:['ย.๕-๑๙']});
    expect(result.road).toMatchObject({status:'row',width:5});
    expect(result.road.name).toContain('57/2');
  });
  it('excludes the observed undated height cohort while preserving source attributes',()=>{
    const features=officialBuildingContext(data!).features;
    expect(features.filter(feature=>feature.properties?.heightBasis==='storeys-estimate')).toHaveLength(5099);
    expect(features.filter(feature=>feature.properties?.heightBasis==='fallback-estimate')).toHaveLength(3739);
    const suspect=features.find(feature=>feature.properties?.OBJECTID===1300164)!;
    expect(suspect.properties).toMatchObject({height:6,UPDATE_YEAR:0,heightBasis:'fallback-estimate'});
    expect(suspect.properties!.BL_HEIGHT).toBeGreaterThan(80);
    expect(suspect.properties!.heightWarning).toBeTruthy();
  });
});
