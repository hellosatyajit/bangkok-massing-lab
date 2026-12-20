import * as maplibregl from 'maplibre-gl';
import {convertFilter} from '@maplibre/maplibre-gl-style-spec';
import type {FeatureCollection, Geometry, GeoJsonProperties} from 'geojson';
import {contextAttribution, contextBounds, contextDataUrl, contextLicense} from './context';

type ContextData = FeatureCollection<Geometry, GeoJsonProperties> & {
  source?: string; retrieved?: string; attribution?: string; license?: string;
};
type ContextState = {
  visible: boolean;
  visibility: Map<string, 'visible' | 'none'>;
  filtered: Set<string>;
  clickBound: boolean;
};
const states = new WeakMap<maplibregl.Map, ContextState>();
let dataPromise: Promise<ContextData> | undefined;

function stateFor(map: maplibregl.Map): ContextState {
  let state = states.get(map);
  if (!state) {
    state = {visible: true, visibility: new Map(), filtered: new Set(), clickBound: false};
    states.set(map, state);
  }
  return state;
}

function isBasemapBuilding(layer: maplibregl.LayerSpecification): boolean {
  return 'source-layer' in layer && layer['source-layer'] === 'building';
}

export function setLocalContextVisible(map: maplibregl.Map, visible: boolean): void {
  const state = stateFor(map);
  state.visible = visible;
  for (const layer of map.getStyle()?.layers ?? []) {
    if (!isBasemapBuilding(layer) && !('source' in layer && layer.source === 'local-context')) continue;
    if (!state.visibility.has(layer.id)) {
      state.visibility.set(layer.id, layer.layout?.visibility === 'none' ? 'none' : 'visible');
    }
    map.setLayoutProperty(layer.id, 'visibility', visible ? state.visibility.get(layer.id)! : 'none');
  }
}

export async function installLocalContext(map: maplibregl.Map, canInspect: () => boolean = () => true): Promise<void> {
  dataPromise ??= fetch(contextDataUrl).then(async response => {
    if (!response.ok) throw new Error(`Local context request failed (${response.status})`);
    const data = await response.json() as ContextData;
    if (data.type !== 'FeatureCollection' || !Array.isArray(data.features)) {
      throw new Error('Local context is not a GeoJSON FeatureCollection');
    }
    return data;
  });
  const data = await dataPromise;
  const state = stateFor(map);
  if (!map.getSource('local-context')) {
    map.addSource('local-context', {type: 'geojson', data, attribution: contextAttribution});
  }
  const studySources = new Set(['plot', 'envelope', 'envelope-slices', 'massing', 'floor-bands', 'road-guides', 'outline', 'frontage']);
  const before = map.getStyle().layers.find(layer => 'source' in layer && studySources.has(String(layer.source)))?.id;
  if (!map.getLayer('local-context-roads')) {
    map.addLayer({
      id: 'local-context-roads', type: 'line', source: 'local-context',
      filter: ['==', ['get', 'kind'], 'road'],
      paint: {'line-color': '#aaa79e', 'line-width': 1.4, 'line-opacity': 0.55},
    }, before);
  }
  if (!map.getLayer('local-context-buildings')) {
    map.addLayer({
      id: 'local-context-buildings', type: 'fill-extrusion', source: 'local-context',
      filter: ['==', ['get', 'kind'], 'building'],
      paint: {
        'fill-extrusion-color': '#b7b8b1', 'fill-extrusion-opacity': 0.75,
        'fill-extrusion-base': 0, 'fill-extrusion-height': ['coalesce', ['get', 'height'], 6],
      },
    }, before);
  }
  const [[west, south], [east, north]] = contextBounds;
  const outside: maplibregl.ExpressionSpecification = ['!', ['within', {
    type: 'Polygon', coordinates: [[[west, south], [east, south], [east, north], [west, north], [west, south]]],
  }]];
  for (const layer of map.getStyle().layers) {
    if (!isBasemapBuilding(layer) || state.filtered.has(layer.id)) continue;
    const original = map.getFilter(layer.id);
    map.setFilter(layer.id, original ? ['all', convertFilter(original), outside] : outside);
    state.filtered.add(layer.id);
  }
  if (!state.clickBound) {
    map.on('click', 'local-context-buildings', event => {
      if (!canInspect()) return;
      const properties = event.features?.[0]?.properties;
      if (!properties) return;
      // setText escapes all dataset values, including names and provenance URLs.
      const text = [
        String(properties.name || 'OpenStreetMap building'),
        `OSM ID: ${properties.osmId ?? event.features?.[0]?.id ?? 'Unknown'}`,
        `Estimated height: ${properties.height ?? 6} m (not surveyed)`,
        `Height basis: ${properties.heightBasis ?? 'Estimated6m'}`,
        'Unknown building heights use a 6 m estimate.',
        ...Object.entries(properties)
          .filter(([key]) => !['name', 'osmId', 'height', 'heightBasis'].includes(key))
          .map(([key, value]) => `${key}: ${String(value)}`),
        `Source: ${data.source ?? contextDataUrl}`,
        `Retrieved: ${data.retrieved ?? 'Unknown'}`,
        `Attribution: ${data.attribution ?? contextAttribution}`,
        `License: ${data.license ?? contextLicense}`,
      ].join('\n');
      new maplibregl.Popup({maxWidth: '340px'}).setLngLat(event.lngLat).setText(text).addTo(map);
    });
    state.clickBound = true;
  }
  setLocalContextVisible(map, state.visible);
}
