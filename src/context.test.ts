import {describe, expect, it} from 'vitest';
import rawContext from '../public/data/bangkok-context.geojson?raw';
import {contextAttribution, contextBounds, contextCenter, contextDataUrl, contextLicense} from './context';

type ContextFeature = {
  id: string;
  properties: {osmId: string; kind: string; height?: number; heightBasis?: string};
  geometry: {type: string; coordinates: number[][] | number[][][]};
};
const context = JSON.parse(rawContext) as {
  type: string; source: string; retrieved: string; attribution: string; license: string;
  features: ContextFeature[];
};

describe('recorded OpenStreetMap context fixture', () => {
  it('preserves known real way IDs and source coordinates', () => {
    expect(context.type).toBe('FeatureCollection');
    expect(context.features).toHaveLength(92);
    expect(new Set(context.features.map(f => f.id)).size).toBe(92);
    const building = context.features.find(f => f.id === 'way/604432159')!;
    expect(building.properties.osmId).toBe(building.id);
    expect(building.geometry.coordinates).toEqual([[
      [100.6329353, 13.7510619], [100.6333088, 13.751102],
      [100.6333214, 13.7509915], [100.6329478, 13.7509514],
      [100.6329353, 13.7510619],
    ]]);
    const road = context.features.find(f => f.id === 'way/61750904')!;
    expect(road.geometry.type).toBe('LineString');
    expect(road.geometry.coordinates).toEqual([
      [100.6360523, 13.7537013], [100.63565, 13.7527408],
      [100.6356226, 13.7526766], [100.6354437, 13.7522739],
    ]);
  });

  it('has closed building rings and discloses every unmeasured height', () => {
    const buildings = context.features.filter(f => f.properties.kind === 'building');
    expect(buildings).toHaveLength(20);
    expect(context.features.filter(f => f.properties.kind === 'road')).toHaveLength(72);
    for (const feature of context.features) {
      expect(feature.id).toMatch(/^way\/\d+$/);
      expect(feature.properties.osmId).toBe(feature.id);
      expect(feature.geometry.coordinates.flat(2).every(Number.isFinite)).toBe(true);
    }
    for (const building of buildings) {
      expect(building.geometry.type).toBe('Polygon');
      const ring = building.geometry.coordinates[0] as number[][];
      expect(ring.length).toBeGreaterThanOrEqual(4);
      expect(ring[0]).toEqual(ring.at(-1));
      expect(Number.isFinite(building.properties.height)).toBe(true);
      expect(building.properties.height).toBe(6);
      expect(building.properties.heightBasis).toBe('Estimated6m');
    }
  });

  it('ships its retrieval provenance, attribution and reusable data URL', () => {
    expect(context.source).toBe('https://api.openstreetmap.org/api/0.6/map?bbox=100.631188,13.748554,100.635812,13.753046');
    expect(context.retrieved).toBe('2026-12-19');
    expect(context.attribution).toBe(contextAttribution);
    expect(context.license).toBe(contextLicense);
    expect(contextLicense).toBe('https://opendatacommons.org/licenses/odbl/1-0/');
    expect(contextDataUrl).toContain('bangkok-context.geojson');
    expect(contextBounds).toEqual([[100.631188, 13.748554], [100.635812, 13.753046]]);
    expect(contextCenter).toEqual([100.6335, 13.7508]);
  });
});
