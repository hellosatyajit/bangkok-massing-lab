import {validatePlot, type Point} from './engine';
import {detectOfficialFrontage, screenOfficialSite, type OfficialSiteData, type OfficialSiteScreening} from './official-site';

export type RoadMode = 'auto' | 'manual';
export type RoadAccess = {
  frontageEdge: number | null;
  roadWidth: number | null;
  frontageSource: 'mapped' | 'manual' | 'unresolved';
  widthSource: 'mapped' | 'manual' | 'unresolved';
  status: 'ready' | 'needs-input';
  reason: string;
  road: OfficialSiteScreening['road'] | null;
};
export type RoadSelection = {frontageMode: RoadMode; roadWidthMode: RoadMode; frontageEdge: number; roadWidth: number};
const validWidth = (width: number | null): width is number => width !== null && Number.isFinite(width) && width >= 3 && width <= 24;

/** Stateless resolution prevents mapped values surviving a moved or edited plot. */
export function resolveRoadAccess(data: OfficialSiteData | null, plot: Point[], selection: RoadSelection): RoadAccess {
  const result: RoadAccess = {frontageEdge: null, roadWidth: null, frontageSource: 'unresolved', widthSource: 'unresolved', status: 'needs-input', reason: '', road: null};
  const validPlot = Array.isArray(plot) && plot.every(point => Array.isArray(point) && point.length === 2 && point.every(Number.isFinite)) && !validatePlot(plot);
  let frontageReason = '';
  if (selection.frontageMode === 'manual') {
    if (Number.isInteger(selection.frontageEdge) && selection.frontageEdge >= 0 && selection.frontageEdge < plot.length) {
      result.frontageEdge = selection.frontageEdge;
      result.frontageSource = 'manual';
      if (data && validPlot) result.road = screenOfficialSite(data, plot, selection.frontageEdge).road;
    } else frontageReason = 'Choose a valid frontage edge';
  } else if (data) {
    const detected = detectOfficialFrontage(data, plot);
    result.road = detected.road;
    if (detected.status === 'matched') {
      result.frontageEdge = detected.edge;
      result.frontageSource = 'mapped';
    } else frontageReason = detected.label;
  } else frontageReason = 'Official road data unavailable; choose a frontage edge manually';

  if (selection.roadWidthMode === 'manual') {
    if (validWidth(selection.roadWidth)) {
      result.roadWidth = selection.roadWidth;
      result.widthSource = 'manual';
    }
  } else if (result.frontageEdge !== null && result.road?.status === 'row' && validWidth(result.road.width)) {
    result.roadWidth = result.road.width;
    result.widthSource = 'mapped';
  }
  if (!validPlot) result.reason = 'Draw a valid simple plot to resolve road access';
  else if (result.frontageEdge === null) result.reason = frontageReason;
  else if (result.roadWidth === null) {
    result.reason = selection.roadWidthMode === 'manual' ? 'Enter a road width from 3 to 24 m' :
      result.road?.status === 'surface' ? 'Only road surface width is recorded; enter a right-of-way width manually' :
      result.road?.status === 'row' ? 'Mapped right-of-way width is outside the supported 3–24 m range; enter a width manually' :
      result.road?.status === 'ambiguous' ? 'Mapped road width is ambiguous; enter a right-of-way width manually' :
      'No usable mapped right-of-way width for this frontage; enter a width manually';
  } else {
    result.status = 'ready';
    result.reason = result.frontageSource === 'mapped' || result.widthSource === 'mapped' ? 'Mapped road access resolved · confirm legal frontage and right-of-way' : 'Manual frontage and road width selected';
  }
  return result;
}
