import contextDataUrl from '../public/data/bangkok-context.geojson?url';

export {contextDataUrl};
// OSM request extent, not the extent of complete ways returned by the API.
export const contextBounds: [[number, number], [number, number]] = [
  [100.631188, 13.748554],
  [100.635812, 13.753046],
];
export const contextCenter: [number, number] = [100.6335, 13.7508];
export const contextAttribution = '© OpenStreetMap contributors';
export const contextLicense = 'https://opendatacommons.org/licenses/odbl/1-0/';
