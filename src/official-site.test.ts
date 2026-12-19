import {describe, expect, it} from 'vitest';
import * as turf from '@turf/turf';
import {toLngLat, toMeters, type Point} from './engine';
import {detectOfficialFrontage, officialBuildingContext, parseOfficialSiteData, screenOfficialSite, type OfficialSiteData} from './official-site';

// Synthetic metre-grid fixtures near Bangkok. These are geometry tests, not official records.
const origin = toMeters([100.6335, 13.7508]);
const p = (x: number, y: number): Point => toLngLat([origin[0] + x, origin[1] + y]);
const rectangle = (x: number, y: number, w: number, h: number): Point[] => [p(x,y), p(x+w,y), p(x+w,y+h), p(x,y+h)];
const closed = (points: Point[]) => [...points, points[0]];
const zoneUrl = 'https://official.example.test/MapServer/1';
const roadUrl = 'https://official.example.test/MapServer/2';
const buildingUrl = 'https://official.example.test/MapServer/3';
const zone = (points: Point[], subzone='ย.5-1', holes: Point[][]=[]) => turf.polygon([closed(points), ...holes.map(closed)], {sourceLayer: zoneUrl, LUP_ZONE: 'ย.๕', LUP_SUBZON: subzone});
const road = (y: number, props: Record<string, unknown>={}, points=[p(-100,y), p(100,y)]) => turf.lineString(points, {sourceLayer: roadUrl, ROAD_NAME: `Synthetic road ${y}`, ...props});
function bundle(overrides: Partial<OfficialSiteData>={}): OfficialSiteData {
  return {
    schemaVersion: 1, status: 'ready', retrievedAt: '2026-12-20T04:00:00Z',
    bounds: [100.62, 13.74, 100.65, 13.77],
    sources: [{id: 'zone', url: zoneUrl}, {id: 'road', url: roadUrl}, {id: 'building', url: buildingUrl}],
    zones: turf.featureCollection([zone(rectangle(-200,-200,400,400))]),
    roads: turf.featureCollection([]), buildings: turf.featureCollection([]), ...overrides,
  };
}
const plot = rectangle(-10, 0, 20, 20);

// Every scenario below is synthetic; no containment or width assertion concerns an actual site.
describe('synthetic official-bundle validation', () => {
  it('rejects overlapping MultiPolygon component interiors',()=>{
    const raw=bundle();
    raw.zones.features[0].geometry=turf.multiPolygon([[closed(rectangle(-20,-20,40,40))],[closed(rectangle(-10,-10,40,40))]]).geometry;
    expect(parseOfficialSiteData(raw)).toBeNull();
  });
  it('rejects feature loss when a source provides an expected count', () => {
    const raw = bundle({roads:turf.featureCollection([road(-5,{ROAD_WIDTH:8})])});
    raw.sources.find(source=>source.url===roadUrl)!.featureCount=1;
    expect(parseOfficialSiteData(raw)).not.toBeNull();
    raw.roads.features=[];
    expect(parseOfficialSiteData(raw)).toBeNull();
  });
  it('does not render perimeter-like or undated source heights as measured height', () => {
    const building = (properties:Record<string,unknown>)=>turf.polygon([closed(rectangle(0,0,10,10))],{sourceLayer:buildingUrl,...properties});
    const data=bundle({buildings:turf.featureCollection([
      building({BL_HEIGHT:40,PERIMETER:40,BL_NSTOREY:3,UPDATE_YEAR:2560}),
      building({BL_HEIGHT:90,PERIMETER:91,BL_NSTOREY:0,UPDATE_YEAR:0}),
    ])});
    const result=officialBuildingContext(data).features;
    expect(result[0].properties).toMatchObject({height:9.600000000000001,heightBasis:'storeys-estimate',BL_HEIGHT:40});
    expect(result[1].properties).toMatchObject({height:6,heightBasis:'fallback-estimate',BL_HEIGHT:90});
    expect(result.every(feature=>feature.properties?.heightWarning)).toBe(true);
  });
  it('accepts tagged polygons, multipolygons, multiline roads and preserves source properties', () => {
    const raw = bundle({roads: turf.featureCollection([turf.multiLineString([[p(-30,-6),p(30,-6)]], {sourceLayer: roadUrl, ROAD_WIDTH: 12})])});
    const parsed = parseOfficialSiteData(raw)!;
    expect(parsed).not.toBeNull();
    expect(parsed.zones.features[0].properties?.LUP_ZONE).toBe('ย.๕');
    expect(parsed.roads.features[0].properties?.ROAD_WIDTH).toBe(12);
    raw.zones.features[0].properties!.LUP_ZONE = 'changed';
    expect(parsed.zones.features[0].properties?.LUP_ZONE).toBe('ย.๕');
  });

  it.each(['ย.๕', 'ย.5', 'R5', 'R.5', ' ย . ๕ '])('recognizes exact R5 category %s', category => {
    const raw = bundle(); raw.zones.features[0].properties!.LUP_ZONE = category;
    expect(parseOfficialSiteData(raw)).not.toBeNull();
  });

  it.each(['ย.50', 'ย.๕๐', 'R50', 'R5-1', 'ย.5-1'])('does not confuse %s with R5 category', category => {
    const raw = bundle(); raw.zones.features[0].properties!.LUP_ZONE = category;
    expect(parseOfficialSiteData(raw)).toBeNull();
  });

  it('uses a subzone category only when LUP_ZONE is absent, never when conflicting', () => {
    for (const absent of [undefined, null, '']) {
      const raw = bundle();
      raw.zones.features[0].properties!.LUP_ZONE = absent;
      raw.zones.features[0].properties!.LUP_SUBZON = 'ย.๕-๒';
      expect(parseOfficialSiteData(raw)).not.toBeNull();
      expect(screenOfficialSite(raw, plot, 0).zone.status).toBe('inside');
    }
    for (const conflicting of ['ย.50', 'ย.4', 'R50', 5]) {
      const raw = bundle(); raw.zones.features[0].properties!.LUP_ZONE = conflicting;
      expect(parseOfficialSiteData(raw)).toBeNull();
    }
    const raw = bundle();
    delete raw.zones.features[0].properties!.LUP_ZONE;
    raw.zones.features[0].properties!.LUP_SUBZON = 'ย.๕๐-๑';
    expect(parseOfficialSiteData(raw)).toBeNull();
  });

  it('rejects missing provenance, invalid dates, bounds and empty R5 coverage', () => {
    expect(parseOfficialSiteData({...bundle(), retrievedAt: null})).toBeNull();
    expect(parseOfficialSiteData({...bundle(), retrievedAt: '2026-02-30T00:00:00Z'})).toBeNull();
    expect(parseOfficialSiteData({...bundle(), retrievedAt: 'yesterday'})).toBeNull();
    expect(parseOfficialSiteData({...bundle(), sources: []})).toBeNull();
    expect(parseOfficialSiteData({...bundle(), bounds: [101,14,100,13]})).toBeNull();
    expect(parseOfficialSiteData({...bundle(), zones: turf.featureCollection([])})).toBeNull();
    const raw = bundle(); raw.zones.features[0].properties!.sourceLayer = 'unrecorded-layer';
    expect(parseOfficialSiteData(raw)).toBeNull();
  });

  it('rejects open, nonfinite, out-of-range, self-crossing and wrong-kind geometries', () => {
    for (const coordinates of [
      [plot],
      [[[NaN,13], [100,13], [100,14], [NaN,13]]],
      [[[181,13], [100,13], [100,14], [181,13]]],
      [closed([p(0,0),p(20,20),p(0,20),p(20,0)])],
    ]) {
      const raw = bundle(); raw.zones.features[0].geometry = {type:'Polygon', coordinates};
      expect(parseOfficialSiteData(raw)).toBeNull();
    }
    const raw = bundle() as unknown as Record<string,unknown>;
    raw.roads = turf.featureCollection([turf.point(p(0,0), {sourceLayer:roadUrl})]);
    expect(parseOfficialSiteData(raw)).toBeNull();
    expect(parseOfficialSiteData(null)).toBeNull();
  });

  it('never produces data-backed results for an unavailable bundle containing features', () => {
    const data = parseOfficialSiteData(bundle({status:'unavailable', retrievedAt:null, roads:turf.featureCollection([road(-5,{ROAD_WIDTH:10})])}))!;
    expect(data).not.toBeNull();
    expect(screenOfficialSite(data,plot,0)).toMatchObject({zone:{status:'unavailable'},road:{status:'unavailable',width:null}});
    expect(officialBuildingContext(data).features).toEqual([]);
  });
});

describe('synthetic polygon area screening', () => {
  it('detects a zoning hole completely enclosed by the plot', () => {
    const data = bundle({zones:turf.featureCollection([zone(rectangle(-100,-100,200,200),'hole-zone',[rectangle(-2,5,4,4)])])});
    expect(parseOfficialSiteData(data)).not.toBeNull();
    expect(screenOfficialSite(data,plot,0).zone).toMatchObject({status:'crossing',subzones:['hole-zone']});
  });

  it('detects a concave notch crossing the plot even with all plot corners in R5', () => {
    const notched = [p(-100,-100),p(100,-100),p(100,100),p(2,100),p(2,10),p(-2,10),p(-2,100),p(-100,100)];
    expect(screenOfficialSite(bundle({zones:turf.featureCollection([zone(notched)])}),plot,0).zone.status).toBe('crossing');
  });

  it('unions adjacent zones and reports all intersected subzones', () => {
    const data = bundle({zones:turf.featureCollection([
      zone(rectangle(-100,-100,100,200),'west'), zone(rectangle(0,-100,100,200),'east'),
    ])});
    expect(screenOfficialSite(data,plot,0).zone).toMatchObject({status:'inside',subzones:['east','west']});
  });

  it('supports disconnected multipolygons and detects a gap between split zones', () => {
    const feature = turf.multiPolygon([[closed(rectangle(-100,-100,98,200))],[closed(rectangle(2,-100,98,200))]], {sourceLayer:zoneUrl,LUP_ZONE:'R5',LUP_SUBZON:'split'});
    const data = bundle({zones:turf.featureCollection([feature])});
    expect(parseOfficialSiteData(data)).not.toBeNull();
    expect(screenOfficialSite(data,plot,0).zone.status).toBe('crossing');
    expect(screenOfficialSite(data,rectangle(-20,0,10,20),0).zone.status).toBe('inside');
    expect(screenOfficialSite(data,rectangle(-1,0,2,20),0).zone.status).toBe('outside');
  });

  it('distinguishes outside zoning from outside downloaded coverage, checking the whole plot', () => {
    const data = bundle({zones:turf.featureCollection([zone(rectangle(40,40,40,40))])});
    expect(screenOfficialSite(data,plot,0).zone.status).toBe('outside');
    const covered = bundle({bounds:[100.6334,13.7507,100.6336,13.7509]});
    expect(screenOfficialSite(covered,rectangle(-20,0,40,20),0)).toMatchObject({zone:{status:'outside-coverage'},road:{status:'outside-coverage',width:null}});
  });

  it('does not pass a self-crossing, degenerate or malformed plot', () => {
    for (const invalid of [[p(0,0),p(20,20),p(0,20),p(20,0)], [p(0,0),p(1,0),p(2,0)], [], [[NaN,13],p(10,0),p(0,10)] as Point[]]) {
      expect(screenOfficialSite(bundle(),invalid,0).zone.status).toBe('invalid');
    }
  });
});

describe('synthetic selected-frontage road screening', () => {
  it('rejects crossing roads and roads behind the selected edge for either winding', () => {
    for (const feature of [road(5,{ROAD_WIDTH:8}),road(0,{ROAD_WIDTH:8},[p(-100,-17),p(100,13)])]) {
      const data=bundle({roads:turf.featureCollection([feature])});
      const wide=rectangle(-20,0,40,20);
      expect(screenOfficialSite(data,wide,0).road.status).toBe('none');
      expect(screenOfficialSite(data,[...wide].reverse(),2).road.status).toBe('none');
    }
    const data=bundle({roads:turf.featureCollection([road(-5,{ROAD_WIDTH:40})])});
    expect(screenOfficialSite(data,plot,2).road.status).toBe('none');
    expect(screenOfficialSite(data,plot,0).road).toMatchObject({status:'row',width:40});
  });

  it('does not skip nearer missing or surface width evidence outside its own radius', () => {
    for (const props of [{},{SURFACE_WIDTH:1}]) {
      const roads=[road(-16,props),road(-20,{ROAD_WIDTH:24})];
      for (const features of [roads,[...roads].reverse()]) {
        const data=bundle({roads:turf.featureCollection(features)});
        const expected={status:'SURFACE_WIDTH' in props?'surface':'missing-width',name:'Synthetic road -16'};
        expect(screenOfficialSite(data,plot,0).road).toMatchObject(expected);
        expect(detectOfficialFrontage(data,plot)).toMatchObject({status:'matched',edge:0,road:expected});
      }
    }
  });

  it('keeps conflicting widths for identical named road geometry ambiguous regardless of order', () => {
    const roads = [road(-5,{ROAD_NAME:'Same road',ROAD_WIDTH:8}),road(-5,{ROAD_NAME:'Same road',ROAD_WIDTH:12})];
    for (const features of [roads, [...roads].reverse()])
      expect(screenOfficialSite(bundle({roads:turf.featureCollection(features)}),plot,0).road).toMatchObject({status:'ambiguous',width:null});
  });
  it('retains narrower conflicting evidence outside its own width-dependent search radius',()=>{
    const roads=[road(-22,{ROAD_NAME:'Same road',ROAD_WIDTH:8}),road(-22,{ROAD_NAME:'Same road',ROAD_WIDTH:20})];
    for(const features of [roads,[...roads].reverse()])
      expect(screenOfficialSite(bundle({roads:turf.featureCollection(features)}),plot,0).road).toMatchObject({status:'ambiguous',width:null});
  });
  it('chooses the nearest plausible road rather than the widest road', () => {
    const data = bundle({roads:turf.featureCollection([road(-15,{ROAD_WIDTH:40}),road(-5,{ROAD_WIDTH:8})])});
    const result = screenOfficialSite(data,plot,0).road;
    expect(result).toMatchObject({status:'row',width:8,name:'Synthetic road -5',sourceUrl:roadUrl});
    expect(result.distanceMeters).toBeCloseTo(5,5);
  });

  it('flags different roads within a 3 metre nearest-distance gap as ambiguous', () => {
    const data = bundle({roads:turf.featureCollection([road(-5,{ROAD_WIDTH:8}),road(-7,{ROAD_WIDTH:50})])});
    expect(screenOfficialSite(data,plot,0).road).toMatchObject({status:'ambiguous',width:null,name:'',sourceUrl:''});
  });

  it('groups separate segments of the same named road', () => {
    const data = bundle({roads:turf.featureCollection([road(-5,{ROAD_NAME:'Same road',ROAD_WIDTH:8}),road(-6,{ROAD_NAME:'Same road',ROAD_WIDTH:8})])});
    expect(screenOfficialSite(data,plot,0).road.status).toBe('row');
  });

  it('uses only parallel segments beside the selected frontage', () => {
    const data = bundle({roads:turf.featureCollection([road(-5,{ROAD_WIDTH:8}),road(0,{ROAD_WIDTH:12,ROAD_NAME:'Vertical'},[p(15,-100),p(15,100)])])});
    expect(screenOfficialSite(data,plot,0).road.name).toBe('Synthetic road -5');
    expect(screenOfficialSite(data,plot,1).road.name).toBe('Vertical');
    expect(screenOfficialSite(data,plot,2).road.status).toBe('none');
    expect(screenOfficialSite(data,plot,100).road.status).toBe('none');
  });

  it('rejects oblique roads and distant finite segments, even if their infinite line is near', () => {
    const roads = [road(0,{ROAD_WIDTH:10},[p(-50,-30),p(50,30)]), road(-5,{ROAD_WIDTH:10},[p(50,-5),p(80,-5)])];
    expect(screenOfficialSite(bundle({roads:turf.featureCollection(roads)}),plot,0).road.status).toBe('none');
  });

  it('preserves surface width provenance when ROW is unknown', () => {
    expect(screenOfficialSite(bundle({roads:turf.featureCollection([road(-5,{ROAD_WIDTH:999,SURFACE_WIDTH:6})])}),plot,0).road)
      .toMatchObject({status:'surface',width:6});
    expect(screenOfficialSite(bundle({roads:turf.featureCollection([road(-5,{ROAD_WIDTH:12,SURFACE_WIDTH:6})])}),plot,0).road)
      .toMatchObject({status:'row',width:12});
  });

  it.each([999, 101, 0, -1, '12', '๑๒', null, Infinity, NaN])('keeps unusable width %s unknown', width => {
    expect(screenOfficialSite(bundle({roads:turf.featureCollection([road(-5,{ROAD_WIDTH:width,SURFACE_WIDTH:width})])}),plot,0).road)
      .toMatchObject({status:'missing-width',width:null});
  });

  it('uses a 15 metre search margin plus half of a known width', () => {
    expect(screenOfficialSite(bundle({roads:turf.featureCollection([road(-18)])}),plot,0).road.status).toBe('none');
    expect(screenOfficialSite(bundle({roads:turf.featureCollection([road(-18,{SURFACE_WIDTH:8})])}),plot,0).road.status).toBe('surface');
  });
});

describe('synthetic building height provenance', () => {
  it('preserves authentic polygons and records height, storey estimates and fallback estimates distinctly', () => {
    const footprints = [
      {BL_HEIGHT:15,BL_NSTOREY:20,BL_NAME:'Recorded'},
      {BL_HEIGHT:999,BL_NSTOREY:5,BL_NAME:'Storeys'},
      {BL_HEIGHT:0,BL_NSTOREY:null,BL_NAME:'Fallback'},
      {BL_HEIGHT:'12',BL_NSTOREY:'4',BL_NAME:'Nonnumeric'},
    ].map((props,i) => turf.polygon([closed(rectangle(i*15,0,10,10))], {sourceLayer:buildingUrl,...props}));
    const data = parseOfficialSiteData(bundle({buildings:turf.featureCollection(footprints)}))!;
    const context = officialBuildingContext(data);
    expect(context.features.map(f => [f.properties?.height,f.properties?.heightBasis])).toEqual([
      [15,'recorded-height'],[16,'storeys-estimate'],[6,'fallback-estimate'],[6,'fallback-estimate'],
    ]);
    expect(context.features.map(f => f.geometry)).toEqual(footprints.map(f => f.geometry));
    expect(context.features[0].properties).toMatchObject({kind:'building',sourceLayer:buildingUrl,BL_NAME:'Recorded',BL_HEIGHT:15});
    expect(JSON.stringify(context)).not.toContain('surveyed');
  });
});


describe('synthetic automatic exterior frontage detection', () => {
  it('searches every edge and follows the nearest road after the plot moves', () => {
    const data = bundle({roads:turf.featureCollection([road(-5,{ROAD_WIDTH:8}), road(50,{ROAD_WIDTH:12})])});
    expect(detectOfficialFrontage(data, plot)).toMatchObject({status:'matched', edge:0, road:{width:8}});
    expect(detectOfficialFrontage(data, rectangle(-10,25,20,20))).toMatchObject({status:'matched', edge:2, road:{width:12}});
    expect(detectOfficialFrontage(data, rectangle(-10,100,20,20))).toMatchObject({status:'none', edge:null, road:null});
  });

  it('uses winding-aware exterior geometry instead of the opposite back edge', () => {
    const thin = rectangle(-15,0,30,5);
    const data = bundle({roads:turf.featureCollection([road(-5,{ROAD_WIDTH:30})])});
    expect(detectOfficialFrontage(data, thin)).toMatchObject({status:'matched', edge:0});
    expect(detectOfficialFrontage(data, [...thin].reverse())).toMatchObject({status:'matched', edge:2});
  });

  it('does not treat an interior or crossing road as exterior access', () => {
    const widePlot = rectangle(-20,0,40,20);
    for (const feature of [road(10,{ROAD_WIDTH:12}), road(0,{ROAD_WIDTH:12},[p(-100,-17),p(100,13)])]) {
      expect(detectOfficialFrontage(bundle({roads:turf.featureCollection([feature])}), widePlot)).toMatchObject({status:'none', edge:null});
    }
  });

  it('reports similarly close roads on different sides of a corner as ambiguous', () => {
    const roads = [road(-5,{ROAD_WIDTH:8}), road(0,{ROAD_WIDTH:10,ROAD_NAME:'East'},[p(17,-100),p(17,100)])];
    for (const features of [roads,[...roads].reverse()])
      expect(detectOfficialFrontage(bundle({roads:turf.featureCollection(features)}),plot)).toMatchObject({status:'ambiguous', edge:null, road:{status:'ambiguous',width:null}});
  });

  it('retains nearest missing and surface width evidence instead of using a farther ROW', () => {
    for (const properties of [{}, {SURFACE_WIDTH:6}]) {
      const data = bundle({roads:turf.featureCollection([road(-4,properties),road(-11,{ROAD_WIDTH:12})])});
      expect(detectOfficialFrontage(data,plot)).toMatchObject({status:'matched',edge:0,road:{status:'SURFACE_WIDTH' in properties?'surface':'missing-width'}});
    }
    const data = bundle({roads:turf.featureCollection([road(-4,{ROAD_WIDTH:8}),road(-6,{ROAD_WIDTH:12}),road(30,{ROAD_WIDTH:12})])});
    expect(detectOfficialFrontage(data,plot).status).toBe('ambiguous');
  });

  it('combines equivalent same-road segments and chooses the longest split frontage then its index', () => {
    const roads = [road(-5,{ROAD_NAME:'Same',ROAD_WIDTH:8},[p(-100,-5),p(15,-5)]), road(-5,{ROAD_NAME:'Same',ROAD_WIDTH:8},[p(15,-5),p(100,-5)])];
    const data = bundle({roads:turf.featureCollection(roads)});
    expect(detectOfficialFrontage(data,[p(0,0),p(10,0),p(30,0),p(30,20),p(0,20)])).toMatchObject({status:'matched',edge:1,road:{width:8}});
    expect(detectOfficialFrontage(data,[p(0,0),p(15,0),p(30,0),p(30,20),p(0,20)])).toMatchObject({status:'matched',edge:0});
  });

  it('preserves width and source conflicts, including narrower records outside their own radius', () => {
    for (const roads of [
      [road(-5,{ROAD_NAME:'Same',ROAD_WIDTH:8}),road(-5,{ROAD_NAME:'Same',ROAD_WIDTH:12})],
      [road(-22,{ROAD_NAME:'Same',ROAD_WIDTH:8}),road(-22,{ROAD_NAME:'Same',ROAD_WIDTH:20})],
      [road(-5,{ROAD_NAME:'Same',ROAD_WIDTH:8}),road(-5,{ROAD_NAME:'Same',ROAD_WIDTH:8,sourceLayer:zoneUrl})],
      [road(-5,{ROAD_NAME:'Same',ROAD_WIDTH:8}),road(-5,{ROAD_NAME:'Same',SURFACE_WIDTH:8})],
    ]) for (const features of [roads,[...roads].reverse()]) {
      expect(detectOfficialFrontage(bundle({roads:turf.featureCollection(features)}),plot)).toMatchObject({status:'ambiguous',edge:null,road:{width:null}});
    }
  });

  it('requires valid geometry, the whole plot in coverage, and an available source', () => {
    const data = bundle({roads:turf.featureCollection([road(-5,{ROAD_WIDTH:8})])});
    expect(detectOfficialFrontage({...data,status:'unavailable'},plot)).toMatchObject({status:'unavailable',edge:null});
    expect(detectOfficialFrontage({...data,bounds:[...p(-5,-5),...p(30,30)]},plot)).toMatchObject({status:'outside-coverage',edge:null});
    for (const invalid of [[],[p(0,0),p(20,20),p(0,20),p(20,0)]])
      expect(detectOfficialFrontage(data,invalid)).toMatchObject({status:'invalid',edge:null});
  });
});
