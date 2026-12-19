import {area, emptyProgram, generate, type Point, type Scenario, type Use} from './engine';

// Illustrative user-drawn gap among mapped context features, not a parcel survey.
export const primaryPlot: Point[] = [
  [100.6330876,13.7519782],
  [100.6333618,13.7520066],
  [100.6333902,13.7520822],
  [100.6333524,13.7522145],
  [100.6332578,13.7522618],
  [100.6330876,13.752224],
  [100.6330498,13.75212],
];
export const primaryUse: Use = 'residential';
export const primaryScenario: Scenario = {
  // Edge 0 faces the nearest mapped vehicular road, OSM way/1201405674.
  frontageEdge:0, roadWidth:8, otherClearance:3, openGround:true,
  officeAllFloors:true, roadNetwork:'yes', station:'no',
};
export const primaryProvenance = {
  label:'Illustrative user-drawn gap, not a verified cadastral boundary',
  method:'Seven illustrative corners placed in a gap among OpenStreetMap context features; no cadastral, ownership or survey verification.',
  contextUrl:'https://www.openstreetmap.org/#map=19/13.75212/100.63322',
  contextAttribution:'© OpenStreetMap contributors; ODbL. Context geometry retrieved 2026-12-19; building heights are estimated at 6 m.',
  zone:'R5 selected for this study; containment and overlays unverified',
  road:'8 m width and edge 0 frontage are scenario assumptions. The nearby OSM road centerline is not a measured legal ROW.',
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
  zone:'R5 selected for this study; claimed Y5-19 containment and overlays unverified',
  road:'5 m starting width is a nearby seller claim adopted as a scenario assumption, not a measured legal ROW.',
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
