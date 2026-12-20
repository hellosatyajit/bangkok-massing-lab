import {primaryProvenance} from './demo';
import studyMethodUrl from '../research/pass-fail-evidence-spec.md?url';
import contextMethodUrl from '../research/context-demo.md?url&no-inline';

export const demoSite = {
  name: 'Hua Mak illustrative residential plot',
  center: [100.6334, 13.7518] as [number, number],
  description: 'Illustrative seven-corner gap screened within recorded R5-18 and outside recorded BMA building footprints. It is not a cadastral boundary or a verified vacant parcel. The unmatched 8 m road, qualifying open ground and residential program remain study assumptions; edit the corners and inputs to explore.',
  sources: [
    { label: 'OpenStreetMap context — roads and building footprints', url: primaryProvenance.contextUrl },
    { label: 'Context sources, estimated heights and illustrative geometry assumptions', url: contextMethodUrl },
    { label: 'BMA official Suan Luang district planning map', url: 'https://webportal.bangkok.go.th/public/user_files_editor/354/DISTRICT_CPD/2556/1034.pdf' },
    { label: 'BMA zoning polygon catalog — screening evidence', url: 'https://data.bangkok.go.th/dataset/lup_polygon' },
  ] as Array<{ label: string; url: string }>,
};

type RuleSource = { label: string; url: string; inputs: string[] };
const plan = 'https://webportal.bangkok.go.th/public/user_files_editor/76/law/y10.pdf';
const bma = 'https://webportal.bangkok.go.th/public/user_files_editor/75/basic_info/Laws/03_Yota/Legis_Building_2544.pdf';
const mr33 = 'https://download.asa.or.th/03media/04law/cba/mr/mr35-33-upd69.pdf';
const study = (label: string, inputs: string[]): RuleSource => ({ label: `Study method — ${label} (not a legal rule)`, url: studyMethodUrl, inputs });
const source = (label: string, url: string, inputs: string[]): RuleSource => ({ label, url, inputs });

// Clause mappings follow the legal-validation memo and evidence specification.
// Citing the instrument does not verify a scenario's site or design inputs.
const sources: Record<string, RuleSource> = {
  'Footprint geometry': study('polygon validity and minimum study area', ['plot', 'floorPlan']),
  'Scenario envelope': study('declared frontage and clearance geometry; legal tests remain separate', ['plot', 'roadWidth', 'otherClearance', 'floorPlan', 'height']),
  'Scenario road height': source('BMA ordinance 2001 §§49, 5(7) — scenario interpretation for straight aligned public-road frontage and a shared height datum; not verified legal compliance', bma, ['plot', 'floorPlan', 'height', 'roadWidth', 'roadNetwork']),
  'FAR 4:1': source('Bangkok plan 2013 §12 — R5 FAR', plan, ['plot', 'zoning', 'floorPlan']),
  'R5 open space': source('Bangkok plan 2013 §§4, 12 — qualifying OSR open area', plan, ['plot', 'zoning', 'floorPlan', 'osrOpenArea']),
  'BMA ground open': source('BMA ordinance 2001 §§5(36), 52(1)–(2) — qualifying plot open area', bma, ['plot', 'floorPlan', 'bmaOpenArea']),
  'Supported height': source('Product scope boundary; BMA §5(110) defines high-rise classification, not a zoning height cap', bma, ['floorPlan', 'height']),
  'Supported gross area': source('Product scope boundary; BMA §5(102) defines extra-large classification, not an area prohibition', bma, ['floorPlan']),
  'BMA large building': source('BMA ordinance 2001 §5(101) — large-building classification', bma, ['floorPlan', 'height']),
  'Legal site evidence': study('certified parcel, operative zone, overlays and legal road records', ['plot', 'zoning', 'roadWidth', 'roadNetwork', 'height']),
  'Ground area inputs': study('measured qualifying-area consistency', ['plot', 'floorPlan', 'osrOpenArea', 'bmaOpenArea']),
  'Program inputs': study('separate legal area ledgers and unit or room counts', ['floorPlan', 'officeOperatingArea', 'officeWorkArea', 'residentialUnits', 'hotelRooms', 'largeUnits', 'usableArea', 'parkingSpaces', 'plantingArea']),
  'Office use eligibility': source('Bangkok plan 2013 §12(13)(ก), corrected §36, §37 — ordinary office and road/platform alternatives', plan, ['plot', 'zoning', 'floorPlan', 'officeOperatingArea', 'roadWidth', 'roadNetwork', 'station']),
  'Hotel use eligibility': source('Bangkok plan 2013 §12(8), corrected §36, §37 — hotel room thresholds and road/platform alternatives', plan, ['plot', 'zoning', 'floorPlan', 'hotelRooms', 'roadWidth', 'roadNetwork', 'station']),
  'Hotel licensing and public-building review': source('BMA ordinance 2001 §5(79), §5(109), §60 — hotel/public-building classification and room sanitation; licensing needs separate review', bma, ['floorPlan', 'hotelRooms', 'height']),
  'R5 planting': source('Bangkok plan 2013 §12 — permeable planting ≥50% of actual qualifying open area; §40 mapped strips', plan, ['plot', 'zoning', 'osrOpenArea', 'plantingArea']),
  'Parking count': source('BMA ordinance 2001 §§83–85, including §84(3) — applicable use counts and rounding', bma, ['floorPlan', 'height', 'officeWorkArea', 'residentialUnits', 'hotelRooms', 'largeUnits', 'parkingSpaces']),
  'Parking layout and access': study('dimensioned parking layout and separate BMA §90 access review', ['floorPlan', 'parkingSpaces', 'roadWidth', 'roadNetwork', 'plot']),
  'Parking layout': study('dimensioned stalls, aisles, ramps and turning; a count does not establish layout compliance', ['plot', 'floorPlan', 'parkingSpaces']),
  'Parking access': source('BMA ordinance 2001 §90 — road access for parking of 15 or more cars', bma, ['plot', 'floorPlan', 'parkingSpaces', 'roadWidth', 'roadNetwork']),
  'Roadside setbacks and height': source('BMA ordinance 2001 §§5(7), 49–51 — road-level height plane, roadside setbacks and corner cuts', bma, ['plot', 'floorPlan', 'height', 'roadWidth', 'roadNetwork']),
  'Openings and boundary clearances': source('BMA ordinance 2001 §§54–56 — storey/opening and surrounding clearances; applicable MR55 exceptions require review', bma, ['plot', 'floorPlan', 'height', 'otherClearance']),
  'Fire and building access': source('MR33 §§2–4 — qualifying site side, road continuity, building access and fire road (ASA consolidation)', mr33, ['plot', 'floorPlan', 'height', 'roadWidth', 'roadNetwork', 'otherClearance']),
  'Residential EIA trigger': source('ONEP 2023 EIA notification, Annex 4 items 30–31 — residential/hotel thresholds; use classification governs', 'https://www.onep.go.th/wp-content/uploads/2024/01/2567-01-05-p240-mnre-announcement.pdf', ['residentialUnits', 'usableArea']),
  'Hotel EIA trigger': source('ONEP 2023 EIA notification, Annex 4 item 30 — hotel room or usable-area threshold', 'https://www.onep.go.th/wp-content/uploads/2024/01/2567-01-05-p240-mnre-announcement.pdf', ['hotelRooms', 'usableArea']),
  'Office EIA review': source('EIA notification 2025 amendment — Annex item 27 use/location conditions', 'https://ratchakitcha.soc.go.th/documents/77555.pdf', ['plot', 'zoning', 'floorPlan', 'height', 'officeOperatingArea', 'usableArea']),
};

export function ruleSource(name: string): { label: string; url: string; inputs: string[] } {
  return Object.hasOwn(sources, name) ? sources[name] : study('evidence and evaluation specification; no mapped legal citation', []);
}
