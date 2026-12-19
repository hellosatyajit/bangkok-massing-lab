import {area, emptyProgram, generate, type Point, type Scenario, type Use} from './engine';

// Illustrative gap within recorded R5-18, not a parcel survey. Shifted in UTM
// from the original example after official zoning exposed a boundary crossing.
export const primaryPlot: Point[] = [
  [100.63327027243223,13.751651589307048],
  [100.63354447204561,13.75167998914433],
  [100.6335728720502,13.751755589123048],
  [100.63353507218721,13.751887889137173],
  [100.63344047235566,13.751935189189833],
  [100.63327027258326,13.751897389292067],
  [100.63323247257506,13.751793389320596],
];
export const primaryUse: Use = 'residential';
export const primaryScenario: Scenario = {
  // No eligible BMA road match at this edge; width/frontage remain assumptions.
  frontageEdge:0, roadWidth:8, otherClearance:3, openGround:true,
  officeAllFloors:true, roadNetwork:'yes', station:'no',
};
export const primaryProvenance = {
  label:'Illustrative user-drawn gap, not a verified cadastral boundary',
  method:'Seven illustrative corners positioned within recorded R5-18, without overlap with recorded BMA building footprints. No cadastral, ownership or survey verification.',
  contextUrl:'https://www.openstreetmap.org/#map=19/13.7518/100.6334',
  contextAttribution:'BMA City Planning GIS acquired 2026-12-19; height estimates and source-quality exclusions disclosed. OpenStreetMap / OpenFreeMap provide fallback context.',
  zone:'Within recorded ย.๕-๑๘ (R5-18) in the acquired GIS snapshot; overlays and authority verification remain unresolved',
  road:'8 m width and edge 0 frontage are scenario assumptions; no eligible BMA road match was found. Legal frontage and ROW remain unverified.',
  access:'Qualifying road network assumed yes and eligible station assumed no; neither is a verified site fact.',
  program:'Unit counts, usable area, planting and parking counts are illustrative. Residual ground is assumed to qualify as open area; measured open-area fields remain blank.',
};

export function primaryOptions() {
  const site=area(primaryPlot);
  return generate(primaryPlot,primaryScenario,primaryUse).map(option=>{
    const plate=area(option.footprint),gross=plate*option.floors;
    const units=Math.max(1,Math.floor(gross/100));
    return {...option,program:{...emptyProgram(),plantingArea:(site-plate)/2,
      residentialUnits:units,largeUnits:units,usableArea:0.8*gross,
      parkingSpaces:Math.max(units,Math.ceil(gross/120))}};
  });
}

// Manually traced from the visible wooded patch and adjoining building edges.
// Coordinates came from the map's context menu, not a cadastral service.
export const representativePlot: Point[] = [
  [100.637268,13.745320],
  [100.637394,13.745343],
  [100.637392,13.745364],
  [100.637531,13.745388],
  [100.637550,13.745281],
  [100.637569,13.745059],
  [100.637338,13.745015],
];
export const representativeScenario: Scenario = {
  frontageEdge:6, roadWidth:5, otherClearance:3, openGround:false,
  officeAllFloors:true, roadNetwork:'yes', station:'no',
};
export const representativeProvenance = {
  label:'Representative plot, not a verified cadastral boundary',
  tracedAt:'2026-12-19',
  method:'Manual visual trace of a wooded patch east of Rama IX Soi 57/2; WGS84 map context-menu coordinates. No claim that this matches listing 1406767.',
  imageryUrl:'https://www.google.com/maps/@13.745312,100.637432,232m/data=!3m1!1e3',
  imageryAttribution:'Google Maps; imagery ©2026 Airbus, CNES / Airbus, Maxar Technologies. Capture date is not imagery acquisition date.',
  zone:'Within recorded ย.๕-๑๙ (R5-19) in the acquired GIS snapshot; overlays and authority verification remain unresolved',
  road:'The 5 m starting scenario is corroborated by the BMA road-width record for Soi 57/2; this does not certify legal frontage or ROW.',
  access:'Qualifying road network assumed yes and eligible station assumed no to isolate the width test. Neither is a verified site fact.',
};

// Retain the 12 m concepts while evaluating against representativeScenario's
// original 5 m road: the wider office intentionally fails the use exception.
export function narrowRoadOptions() {
  return generate(representativePlot,{...representativeScenario,roadWidth:12},'office');
}

export function plotProvenance(plot:Point[]) {
  if(JSON.stringify(plot)===JSON.stringify(primaryPlot))
    return {...primaryProvenance,geometryStatus:'Original illustrative user-drawn gap'};
  return JSON.stringify(plot)===JSON.stringify(representativePlot)
    ? {...representativeProvenance, geometryStatus:'Original representative trace'}
    : {label:'User-drawn or edited plot, not a verified cadastral boundary',geometryStatus:'User geometry; no automatic site or ownership verification'};
}
