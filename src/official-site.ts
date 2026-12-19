import * as turf from '@turf/turf';
import {polygon, toMeters, validatePlot, type Point} from './engine';

type AreaGeometry = GeoJSON.Polygon | GeoJSON.MultiPolygon;
type RoadGeometry = GeoJSON.LineString | GeoJSON.MultiLineString;
type Source = {id: string; url: string; sha256?: string; featureCount?: number};
export type OfficialSiteData = {
  schemaVersion: 1;
  status: 'ready' | 'unavailable';
  retrievedAt: string | null;
  message?: string;
  bounds: [number, number, number, number];
  sources: Source[];
  zones: GeoJSON.FeatureCollection<AreaGeometry>;
  roads: GeoJSON.FeatureCollection<RoadGeometry>;
  buildings: GeoJSON.FeatureCollection<AreaGeometry>;
};
export type OfficialSiteScreening = {
  zone: {status: 'unavailable' | 'outside-coverage' | 'inside' | 'crossing' | 'outside' | 'invalid'; label: string; subzones: string[]};
  road: {status: 'unavailable' | 'outside-coverage' | 'none' | 'ambiguous' | 'row' | 'surface' | 'missing-width'; label: string; width: number | null; name: string; sourceUrl: string; distanceMeters?: number};
  retrievedAt: string | null;
};

const object = (value: unknown): value is Record<string, unknown> => value !== null && typeof value === 'object' && !Array.isArray(value);
const finite = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value);
const position = (value: unknown): value is Point => Array.isArray(value) && value.length === 2 && value.every(finite) && Math.abs(value[0]) <= 180 && Math.abs(value[1]) <= 90;
const same = (a: Point, b: Point) => a[0] === b[0] && a[1] === b[1];
const line = (value: unknown): value is Point[] => Array.isArray(value) && value.length >= 2 && value.every(position) && value.some(p => !same(p, value[0]));
const ring = (value: unknown): value is Point[] => line(value) && value.length >= 4 && same(value[0], value[value.length - 1]) && new Set(value.slice(0, -1).map(p => p.join(','))).size >= 3;
const rings = (value: unknown): value is Point[][] => Array.isArray(value) && value.length > 0 && value.every(ring);
const text = (value: unknown): string => typeof value === 'string' ? value.trim() : '';
const normalized = (value: unknown) => text(value).replace(/[๐-๙]/g, c => String(c.charCodeAt(0) - 0x0e50)).replace(/\s+/g, '').toUpperCase();
const isR5 = (feature: GeoJSON.Feature) => {
  const category = feature.properties?.LUP_ZONE;
  if (category != null && !(typeof category === 'string' && !category.trim())) return /^(?:R\.?5|ย\.5)$/.test(normalized(category));
  // Some published layers omit LUP_ZONE and retain the category in LUP_SUBZON
  // (for example ย.5-1). Never override a present, conflicting category.
  return /^(?:R\.?5|ย\.5)(?:-\d+)?$/.test(normalized(feature.properties?.LUP_SUBZON));
};
const httpUrl = (value: unknown): value is string => {
  if (typeof value !== 'string') return false;
  try { const url = new URL(value); return ['http:', 'https:'].includes(url.protocol) && !url.username && !url.password; } catch { return false; }
};
const isoDate = (value: unknown): value is string => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/.test(value) && Number.isFinite(Date.parse(value)) && Number(value.slice(8, 10)) <= new Date(Date.UTC(Number(value.slice(0, 4)), Number(value.slice(5, 7)), 0)).getUTCDate();

function geometry(value: unknown, kind: 'area' | 'road'): value is AreaGeometry | RoadGeometry {
  if (!object(value)) return false;
  const coordinates = value.coordinates;
  if (kind === 'road') return value.type === 'LineString' ? line(coordinates) : value.type === 'MultiLineString' && Array.isArray(coordinates) && coordinates.length > 0 && coordinates.every(line);
  if (!(value.type === 'Polygon' ? rings(coordinates) : value.type === 'MultiPolygon' && Array.isArray(coordinates) && coordinates.length > 0 && coordinates.every(rings))) return false;
  try {
    const polys = value.type === 'Polygon' ? [coordinates as Point[][]] : coordinates as Point[][][];
    if(value.type==='MultiPolygon'){
      if(!turf.booleanValid(turf.multiPolygon(polys)))return false;
      for(let i=0;i<polys.length;i++)for(let j=0;j<i;j++)
        if(turf.intersect(turf.featureCollection([turf.polygon(polys[i]),turf.polygon(polys[j])])))return false;
    }
    return polys.every(poly => {
      const feature = turf.polygon(poly);
      if (!turf.booleanValid(feature) || turf.kinks(feature).features.length > 0 || turf.area(feature) <= 0) return false;
      const shell = turf.polygon([poly[0]]);
      // Holes must belong to this shell, and cannot overlap one another.
      for (let i = 1; i < poly.length; i++) {
        const hole = turf.polygon([poly[i]]);
        if (turf.difference(turf.featureCollection([hole, shell]))) return false;
        for (let j = 1; j < i; j++) if (turf.intersect(turf.featureCollection([hole, turf.polygon([poly[j]])]))) return false;
      }
      return true;
    });
  } catch { return false; }
}

function collection(value: unknown, kind: 'area' | 'road', sourceUrls: Set<string>): boolean {
  return object(value) && value.type === 'FeatureCollection' && Array.isArray(value.features) && value.features.every(feature =>
    object(feature) && feature.type === 'Feature' && object(feature.properties) &&
    typeof feature.properties.sourceLayer === 'string' && sourceUrls.has(feature.properties.sourceLayer) && geometry(feature.geometry, kind));
}

/** Reject malformed input atomically; callers must keep an explicit unavailable state. */
export function parseOfficialSiteData(raw: unknown): OfficialSiteData | null {
  if (!object(raw) || raw.schemaVersion !== 1 || (raw.status !== 'ready' && raw.status !== 'unavailable')) return null;
  if (raw.retrievedAt !== null && !isoDate(raw.retrievedAt) || raw.message !== undefined && typeof raw.message !== 'string') return null;
  const bounds = raw.bounds;
  if (!Array.isArray(bounds) || bounds.length !== 4 || !position(bounds.slice(0, 2)) || !position(bounds.slice(2)) || bounds[0] >= bounds[2] || bounds[1] >= bounds[3]) return null;
  if (!Array.isArray(raw.sources) || !raw.sources.every(source => object(source) && text(source.id) && httpUrl(source.url) &&
    (source.sha256 === undefined || typeof source.sha256 === 'string' && /^[a-f\d]{64}$/i.test(source.sha256)) &&
    (source.featureCount === undefined || finite(source.featureCount) && Number.isInteger(source.featureCount) && source.featureCount >= 0))) return null;
  const sources = raw.sources as Source[];
  if (new Set(sources.map(s => s.id)).size !== sources.length || new Set(sources.map(s => s.url)).size !== sources.length) return null;
  const urls = new Set(sources.map(source => source.url));
  if (!collection(raw.zones, 'area', urls) || !collection(raw.roads, 'road', urls) || !collection(raw.buildings, 'area', urls)) return null;
  const data = raw as OfficialSiteData;
  if (data.status === 'ready' && (!data.retrievedAt || sources.length === 0 || !data.zones.features.some(isR5))) return null;
  const counts = new Map<string, number>();
  for (const feature of [...data.zones.features, ...data.roads.features, ...data.buildings.features]) {
    const url = feature.properties!.sourceLayer as string;
    counts.set(url, (counts.get(url) ?? 0) + 1);
  }
  if (sources.some(source => source.featureCount !== undefined && source.featureCount !== (counts.get(source.url) ?? 0))) return null;
  // Clone so mutation of an untrusted input cannot silently change validated geometry.
  try { return structuredClone(data); } catch { return null; }
}

const validWidth = (value: unknown): value is number => finite(value) && value > 0 && value <= 100;
function roadWidth(feature: GeoJSON.Feature): {width: number | null; status: 'row' | 'surface' | 'missing-width'} {
  if (validWidth(feature.properties?.ROAD_WIDTH)) return {width: feature.properties.ROAD_WIDTH, status: 'row'};
  if (validWidth(feature.properties?.SURFACE_WIDTH)) return {width: feature.properties.SURFACE_WIDTH, status: 'surface'};
  return {width: null, status: 'missing-width'};
}

function screenRoad(data: OfficialSiteData, plot: Point[], frontageEdge: number): OfficialSiteScreening['road'] {
  const empty: OfficialSiteScreening['road'] = {status: 'none', label: 'No nearby parallel road found for the selected frontage', width: null, name: '', sourceUrl: ''};
  if (!Number.isInteger(frontageEdge) || frontageEdge < 0 || frontageEdge >= plot.length) return {...empty, label: 'Select a valid frontage edge'};
  const a = toMeters(plot[frontageEdge]), b = toMeters(plot[(frontageEdge + 1) % plot.length]);
  const dx = b[0] - a[0], dy = b[1] - a[1], length = Math.hypot(dx, dy);
  const midpoint: Point = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const candidates = new Map<string, OfficialSiteScreening['road'] & {distanceMeters: number}>();
  data.roads.features.forEach((feature, index) => {
    const {width, status} = roadWidth(feature);
    const sourceUrl = text(feature.properties?.sourceLayer), name = text(feature.properties?.ROAD_NAME);
    const parts = feature.geometry.type === 'LineString' ? [feature.geometry.coordinates] : feature.geometry.coordinates;
    let nearest = Infinity;
    for (const part of parts) {
      const metric = (part as Point[]).map(toMeters);
      for (let i = 1; i < metric.length; i++) {
        const c = metric[i - 1], d = metric[i], ex = d[0] - c[0], ey = d[1] - c[1], edgeLength = Math.hypot(ex, ey);
        if (!edgeLength || Math.abs((dx * ex + dy * ey) / (length * edgeLength)) < Math.cos(20 * Math.PI / 180)) continue;
        const t = Math.max(0, Math.min(1, ((midpoint[0] - c[0]) * ex + (midpoint[1] - c[1]) * ey) / edgeLength ** 2));
        nearest = Math.min(nearest, Math.hypot(midpoint[0] - c[0] - t * ex, midpoint[1] - c[1] - t * ey));
      }
    }
    if (!Number.isFinite(nearest)) return;
    // Combine segments only when their width evidence agrees. BMA contains
    // identical named geometries with conflicting widths; order must not pick one.
    const key = JSON.stringify([sourceUrl, name || `feature:${feature.properties?.OBJECTID ?? feature.id ?? index}`, status, width]);
    const previous = candidates.get(key);
    if (!previous || nearest < previous.distanceMeters) candidates.set(key, {
      status, width, name, sourceUrl, distanceMeters: nearest,
      label: status === 'row' ? 'Recorded road right-of-way width · confirm legal frontage' : status === 'surface' ? 'Recorded surface width · not legal right-of-way' : 'Nearby road has no usable recorded width',
    });
  });
  const all = [...candidates.values()];
  const eligible = (candidate:typeof all[number])=>candidate.distanceMeters <= (candidate.width ?? 0)/2 + 15;
  const ordered = all.filter(eligible).sort((a, b) => a.distanceMeters - b.distanceMeters);
  if (!ordered.length) return empty;
  const best=ordered[0];
  // Do not discard a narrower conflicting record merely because its own width
  // yields a smaller search radius. Retain the evidence for this same road.
  if (all.some(candidate=>candidate!==best&&Math.abs(candidate.distanceMeters-best.distanceMeters)<=3&&
    (eligible(candidate)||!!best.name&&candidate.name===best.name&&candidate.sourceUrl===best.sourceUrl))) return {
    ...empty, status: 'ambiguous', label: 'Multiple roads are similarly close to the selected frontage', distanceMeters: ordered[0].distanceMeters,
  };
  return ordered[0];
}

/** GIS screening only: road suggestions never modify the user's scenario. */
export function screenOfficialSite(data: OfficialSiteData, plot: Point[], frontageEdge: number): OfficialSiteScreening {
  const result: OfficialSiteScreening = {
    zone: {status: 'unavailable', label: data.message || 'Official zoning data unavailable', subzones: []},
    road: {status: 'unavailable', label: data.message || 'Official road data unavailable', width: null, name: '', sourceUrl: ''},
    retrievedAt: data.retrievedAt,
  };
  if (data.status !== 'ready') return result;
  if (!Array.isArray(plot) || !plot.every(position) || validatePlot(plot)) return {
    ...result, zone: {status: 'invalid', label: 'A valid simple plot is needed for zoning screening', subzones: []},
    road: {...result.road, label: 'A valid simple plot is needed for frontage screening'},
  };
  const [west, south, east, north] = data.bounds;
  if (!plot.every(([x, y]) => x >= west && x <= east && y >= south && y <= north)) return {
    ...result, zone: {status: 'outside-coverage', label: 'Part or all of this plot is outside the downloaded coverage', subzones: []},
    road: {...result.road, status: 'outside-coverage', label: 'Plot is outside the downloaded road coverage'},
  };
  try {
    const zones = data.zones.features.filter(isR5), shape = polygon(plot);
    const merged = zones.length === 1 ? zones[0] : zones.length > 1 ? turf.union(turf.featureCollection(zones)) : null;
    if (!merged) return result;
    const overlap = turf.intersect(turf.featureCollection([shape, merged]));
    const remainder = turf.difference(turf.featureCollection([shape, merged]));
    const epsilon = Math.max(1e-6, turf.area(shape) * 1e-9);
    const insideArea = overlap ? turf.area(overlap) : 0, outsideArea = remainder ? turf.area(remainder) : 0;
    const status = insideArea <= epsilon ? 'outside' : outsideArea <= epsilon ? 'inside' : 'crossing';
    const subzones = [...new Set(zones.filter(zone => {
      const intersection = turf.intersect(turf.featureCollection([shape, zone]));
      return intersection && turf.area(intersection) > epsilon;
    }).map(zone => text(zone.properties?.LUP_SUBZON)).filter(Boolean))].sort();
    result.zone = {status, subzones, label: status === 'inside' ? 'Within recorded R5 zoning · GIS screening only' : status === 'crossing' ? 'Plot crosses the recorded R5 boundary' : 'Outside recorded R5 zoning'};
    result.road = screenRoad(data, plot, frontageEdge);
    return result;
  } catch {
    return {...result, zone: {status: 'invalid', label: 'Geometry could not be screened reliably', subzones: []}};
  }
}

/** Authentic footprints with disclosed recorded or estimated height provenance. */
export function officialBuildingContext(data: OfficialSiteData): GeoJSON.FeatureCollection {
  if (data.status !== 'ready') return turf.featureCollection([]);
  return turf.featureCollection(data.buildings.features.map(feature => {
    const properties = feature.properties ?? {};
    const recorded = properties.BL_HEIGHT, storeys = properties.BL_NSTOREY;
    // The acquired BMA extract has BL_HEIGHT values copied from PERIMETER.
    // Preserve the original fields, but do not render that anomaly as height.
    const perimeter = properties.PERIMETER;
    const perimeterHeight = finite(recorded) && finite(perimeter) && perimeter > 0 && Math.abs(recorded - perimeter) < 0.001;
    const undatedHeight = finite(recorded) && recorded > 0 && properties.UPDATE_YEAR === 0;
    const hasHeight = finite(recorded) && recorded > 0 && recorded <= 1000 && recorded !== 999 && !perimeterHeight && !undatedHeight;
    const hasStoreys = finite(storeys) && Number.isInteger(storeys) && storeys > 0 && storeys <= 200;
    const height = hasHeight ? recorded : hasStoreys ? storeys * 3.2 : 6;
    return {...structuredClone(feature), properties: {...properties, kind: 'building', height,
      heightBasis: hasHeight ? 'recorded-height' : hasStoreys ? 'storeys-estimate' : 'fallback-estimate',
      heightWarning: perimeterHeight ? 'Source height matches footprint perimeter; excluded from rendering' : undatedHeight ? 'Height belongs to the undated source cohort with inconsistent height fields; excluded from rendering' : ''}};
  }));
}
