import type {Map} from 'maplibre-gl';

export const satelliteSource = 'satellite-imagery';
const preferenceKey = 'bangkok-massing-basemap';

/** Keep imagery in the existing style so camera, editing and GIS layers survive switches. */
export function mountBasemap(map: Map, initialSatellite?: boolean, onChange?: () => void): void {
  const mapButton = document.querySelector<HTMLButtonElement>('#basemap-map')!;
  const satelliteButton = document.querySelector<HTMLButtonElement>('#basemap-satellite')!;
  const status = document.querySelector<HTMLElement>('#satellite-status')!;
  const attribution = document.querySelector<HTMLElement>('#satellite-attribution')!;
  let satellite = false;
  let ready = false;
  let failed = false;
  try { satellite = localStorage.getItem(preferenceKey) === 'satellite'; } catch { /* Optional preference. */ }

  if(initialSatellite!==undefined)satellite=initialSatellite;

  function update() {
    mapButton.setAttribute('aria-pressed', String(!satellite));
    satelliteButton.setAttribute('aria-pressed', String(satellite));
    status.hidden = !satellite || !failed;
    attribution.hidden = !satellite;
    satelliteButton.setAttribute('aria-busy', String(satellite && !failed && (!ready || !map.getSource(satelliteSource) || !map.isSourceLoaded(satelliteSource))));
    status.textContent = failed ? 'Satellite unavailable. Select to retry.' : '';
  }

  function apply() {
    if (ready) {
      if (satellite && !map.getSource(satelliteSource)) {
        map.addSource(satelliteSource, {
          type: 'raster', tileSize: 256, maxzoom: 19,
          tiles: ['https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'],
          attribution: 'Imagery © Esri, Maxar, Earthstar Geographics, and the GIS User Community',
        });
        // Cover the cartographic ground, retaining building context and place labels above it.
        const before = map.getStyle().layers.find(layer =>
          ('source-layer' in layer && layer['source-layer'] === 'building') ||
          ('source' in layer && ['local-context', 'official-coverage', 'official-buildings', 'plot'].includes(String(layer.source))))?.id
          ?? map.getStyle().layers.find(layer => layer.type === 'symbol' || layer.id === 'plot-fill')?.id;
        map.addLayer({
          id: satelliteSource, type: 'raster', source: satelliteSource,
          paint: {
            'raster-opacity': 0.88, 'raster-saturation': -0.7,
            'raster-contrast': -0.22, 'raster-brightness-min': 0.28,
            'raster-brightness-max': 0.96, 'raster-fade-duration': 250,
          },
        }, before);
      }
      if (map.getLayer(satelliteSource)) {
        map.setLayoutProperty(satelliteSource, 'visibility', satellite && !failed ? 'visible' : 'none');
      }
    }
    update();
  }

  function select(value: boolean) {
    satellite = value;
    // Recreate a failed source on explicit retry, without disturbing the study.
    if (failed && ready) {
      if (map.getLayer(satelliteSource)) map.removeLayer(satelliteSource);
      if (map.getSource(satelliteSource)) map.removeSource(satelliteSource);
    }
    failed = false;
    try { localStorage.setItem(preferenceKey, value ? 'satellite' : 'map'); } catch { /* Optional preference. */ }
    apply();
    onChange?.();
  }
  mapButton.onclick = () => select(false);
  satelliteButton.onclick = () => select(true);
  map.on('load', () => { ready = true; apply(); });
  map.on('sourcedata', event => { if (event.sourceId === satelliteSource) update(); });
  map.on('error', event => {
    if ((event as {sourceId?: string}).sourceId !== satelliteSource || !satellite) return;
    failed = true;
    apply();
  });
  update();
}
