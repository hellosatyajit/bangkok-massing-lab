# Evidence and input specification for the conditional checks

Research date: 18 December 2026. This is an implementation specification for the current R5 (ย.5) collective-residential and ordinary-office study, not a certification of any parcel or building. Thai legal text controls. The legal baseline documented in [legal-validation.md](legal-validation.md) is the 2013 Bangkok plan, its 2013 corrigendum, and the enacted 2026 partial amendment, together with applicable building-control instruments. Recheck instrument currency and site ordinances before producing a site verdict.

**Internet/source check:** Web search on 18 December 2026 surfaced the BMA map-download service, DOL LandsMaps, BangkokRoad and BMA local-highway registry as official evidence routes. Direct network checks returned HTTP 200/PDF for the [2026 Gazette amendment](https://ratchakitcha.soc.go.th/documents/108120.pdf) and [ONEP 2023 EIA notification](https://www.onep.go.th/wp-content/uploads/2024/01/2567-01-05-p240-mnre-announcement.pdf). Direct retrieval of the BMA GIS page, LandsMaps and BMA road dataset timed out or reset; the BangkokRoad page returned 403. Their search-index content and service descriptions identify where to obtain records, but are **not** parcel-specific evidence. The already saved legal PDFs and [source register](sources/legal-validation/README.md) provide the clause-level basis below. Exa's free web-search endpoint then reached its rate limit, so no successful live parcel/road data retrieval is claimed.

## What a result means

Use **Pass** only when (1) the rule applies, (2) every required input has adequate evidence, and (3) the measured design satisfies it. Use **Fail** when the same evidence proves a breach. Use **Needs verification** when a required fact or interpretation is missing. Use **Not applicable** when an evidenced classification excludes the rule. Use **Outside supported scope** when the rule applies but the evaluator has not implemented it. A class such as “large building: triggered” is an outcome that activates more tests, not a Pass/Fail permit check. An EIA trigger means an assessment process is required, not that construction is forbidden.

Store, for **each** field: value and units; geometry/CRS where relevant; source document or dataset URL/file, issuer, date, document/reference number and page/clause; method of measurement; evidence status (`authority-certified`, `professional-survey/design`, `official-GIS-screening`, `seller-claimed`, `user-assumed`, `unknown`); and the rule/version against which it was evaluated. Source-backed law does not verify site input. Changing parcel, use, road, floor plan or legal version invalidates dependent results.

## Evidence to collect once per site

| Record | Exact inputs | Preferred source and practical route | Enables |
|---|---|---|---|
| Parcel/title | Title number, land-office district, title/subdivision history, legal site area, cadastral/survey corner coordinates, boundary monument/CRS, existing buildings and area rights already used | Owner's title deed plus certified survey from the relevant [Department of Lands](https://www.dol.go.th/) land office. [LandsMaps](https://landsmaps.dol.go.th/) can locate a parcel and area for screening; do not treat its display or an OSM trace as a certified boundary | FAR/OSR denominator, all setbacks, frontage, zone containment, existing-rights accounting |
| Operative zoning | Full parcel polygon, ย.5 subzone ID, land-use map, legal boundary description, open-space map, transport reservations, utility map, later amendments and site-specific ordinances | [BMA GIS map-download portal](https://cityplangis.bangkok.go.th/cpdPortal/index.php/map-download/), [BMA Check ผังเมือง](https://cityplangis.bangkok.go.th/cpdPortal/index.php/news_220223-002/), and operative Gazette PDFs. Official [LUP_POLYGON catalog](https://gdcc.data.go.th/dataset/lup_polygon) is a lead; its 2013 data and unspecified license require checking | Eligibility for using R5 rules and overlay-specific envelope constraints |
| Legal road | Public-road status/dedication; legal ROW edges and centerline; width along frontage and through applicable network; qualifying continuous parcel-side length; junctions/distances; road level; opposite ROW edge; adopted widening/reservation lines; actual access easement | District/BMA road and works offices, certified road plan/ROW records, and survey tied to the parcel. [BangkokRoad](https://webportal.bangkok.go.th/cpud/page/sub/24994/BangkokRoad) and BMA [local-highway registry](https://data.bangkok.go.th/dataset/dpw002) are discovery/screening sources; an entry alone does not prove exact boundaries, width or public status for the parcel | Road setbacks/height, office road exception, access and parking |
| Station alternative, if used | Eligible station/line, platform-boundary polygon, parcel distance measurement, treatment of partial parcel overlap | BMA planning determination and transit authority's as-built platform geometry, checked against plan §37 | 500 m transit alternative. Do not use an entrance/centroid/walking time |
| Designed building | Every building and floor polygon/void; use of each room; roof deck and highest part elevations; construction ground and road datum; openings and their storeys; external perimeter and roadside face; ground structures, covered areas, planting, parking, circulation and access | Architect's dimensioned site/ground/floor/elevation/section plans, coordinated to the certified survey; use schedule and measurement ledger | All design-side tests. `floors × identical footprint` is a study estimate only |

The current possible Rama IX Soi 57/2 lead supplies a seller pin, claimed 776 m² area and claimed 5 m road, but no certified parcel or road geometry. Its approximate 25 × 29 m dimensions disagree with the stated area. [Candidate evidence memo](demo-site-evidence.md). It must remain conditional until the site records above are obtained.

## 1. Inset envelope: split into measured geometry tests

**Inputs:** certified parcel, road/ROW centerline and both boundaries, mapped widening line, waterfront/overlay lines, public-road classification, building use and class, storeys, two legal height measurements, each floor/roof outline, openings by wall/storey, and any consent/exception relied upon. Determine which parcel edges are front, side, rear and road-facing. A single setback number is insufficient.

**Rule sources and tests:**

1. BMA ordinance §§49–51: compute pointwise general height from road level to highest building part, with the perpendicular distance to the opposite boundary of the nearest public road; test the applicable piecewise roadside setback from the specified centerline or boundary reference. Apply §51 corner cut when its road-width/angle conditions hold. A simple `2 × road width` or uniform parcel buffer is not equivalent. [BMA ordinance](sources/legal-validation/bma-ordinance-2544-asa.pdf); [clause review](legal-validation.md#3-road-and-station-rules-that-a-simple-width-input-misses).
2. BMA §§52–53: classify roadside versus non-roadside from the **building face** (more than 1/8 of external perimeter and within 20 m of the public way), then apply qualifying front clear space, contiguous-length and internal-road tests if relevant; assess the specified rear route where relevant. The office's classification needs confirmation. [BMA ordinance](sources/legal-validation/bma-ordinance-2544-asa.pdf).
3. BMA §§54–56 and applicable MR55: test distances from each opening/wall at each storey and the surrounding-clear-space requirement (1 m up to 15 m; 2 m above 15 m, subject to applicability). Do not apply the small-house exception to collective housing. Resolve overlapping local/ministerial exceptions with a Thai architect or district office before coding a final rule. [MR55](sources/legal-validation/mr55-asa-through68.pdf).
4. If the concept reaches high-rise or extra-large class, apply MR33 site-side, road, building access and fire-road geometry before any envelope Pass. [MR33](sources/legal-validation/mr33-asa-through69.pdf). Check plan §40 waterway/road/open-space overlays from official maps separately.

**Pass/Fail:** For each applicable clearance and height plane, compare the actual 3D design geometry to the measured legal reference line/plane; breach is Fail. The overall inset is Pass only if every applicable spatial subcheck passes. If a rule is unimplemented, report **Outside supported scope** rather than a green inset.

### Implemented scenario road-height volume

The engine's `heightEnvelope(plot, scenario, elevation)` intersects the declared edge-clearance envelope with a road-height half-plane. Its bounded interpretation of BMA §§49 and 5(7) assumes a straight public-road boundary aligned with the selected frontage and a shared height datum. With declared road width `W` and signed perpendicular distance `s` inward from that frontage, each point must satisfy `h ≤ 2(W + s)`. The `Scenario road height` row checks the proposed uniform-stack height at every footprint corner. Its evidence dependencies are `plot`, `floorPlan`, `height`, `roadWidth` and `roadNetwork`; the citation supplies a legal basis for the interpretation, not verification of those inputs.

The displayed volume uses conservative 0.5 m slices: each slab takes the cross-section at its top elevation so it stays within the assumed slope. The 22.9 m ceiling bounds the display to the current study scope; it is **not a universal legal height cap**. Road boundary and opposite-edge guides are assumed geometry derived from the selected frontage and road width. Corner roads, multiple roads, curved roads and actual road/building elevation datums are unsupported and require separate legal and survey interpretation.

Only road and clearance geometry shapes this volume. FAR, R5 OSR and BMA open-space requirements remain separate area-budget checks; the volume does not allocate their budgets or prove that a proposed floor-area or ground-area schedule satisfies them.

## 2. R5 OSR and BMA open area: two denominators and two definitions

**Inputs:** title/site area including entitlement history; counted combined floor area for every floor/building, with a documented inclusion/exclusion ledger; georeferenced ground plan showing building coverage, canopies/covered portions, paving, parking, ramps and all proposed uncovered areas; polygon of land qualifying under the zoning OSR definition and separately under BMA §5(36)/§52; use classification, including any residential component.

**Rules:** Plan §12 requires qualifying uncovered area `A_OSR ≥ 0.075 × A_FAR`. BMA §52(1) requires applicable residential open area `A_BMA ≥ 0.30 × A_site`; §52(2) gives `≥ 0.10 × A_site` for the listed nonresidential classes/other nonresidential buildings, subject to classification. Mixed uses containing residential return to the residential provision. [2013 plan](sources/legal-validation/bangkok-plan-2556-asa.pdf); [BMA ordinance](sources/legal-validation/bma-ordinance-2544-asa.pdf). Do not assume `site − footprint` qualifies under either definition, or that the two qualifying-area polygons are identical.

**Pass/Fail:** Show actual/required area for each provision and report separately. An OSR Pass does not override a BMA open-area Fail. Check the floor-area and open-area boundary cases at exact thresholds without premature rounding.

## 3. BMA large-building classification and consequences

**Inputs:** all counted building area by floor/building under the applicable large-building definition, legal height measurement and datum, roof geometry, and whether buildings are legally one structure. The current `plate × floors` and `floors × floorHeight` do not establish those legal values.

**Rule:** BMA §5(101)/MR55 §1: **area >2,000 m²**, or **height ≥15 m and area >1,000 m²**. Separately, high-rise starts at **≥23 m** under its own ground-to-roof-deck definition; extra-large is **≥10,000 m²** in one building. [BMA ordinance](sources/legal-validation/bma-ordinance-2544-asa.pdf), [MR55](sources/legal-validation/mr55-asa-through68.pdf), [MR33](sources/legal-validation/mr33-asa-through69.pdf).

**Result:** Display `Triggered` or `Not triggered` only after evidence-based classification. If triggered, evaluate applicable large-building parking, access and other building-control requirements as individual Pass/Fail checks. Do not make “not triggered” a permit Pass. Exact `2,000` is below the area-only trigger; exact `15 m` satisfies the height limb only when area is **over** `1,000`.

## 4. Road and zoning evidence: separate map, ROW and access results

**Inputs:** all site-record fields above, exact whole-parcel/zone geometry, subzone ID, overlays, project-reservation status, public road evidence, measured continuous frontage, ROW widths along each relevant segment, road-network continuity and connection distances. For §49, also road level and opposite boundary. For station use, the platform boundary and 500 m distance.

**Rules:** Confirm the parcel falls wholly in the operative R5 area and apply every intersecting official plan map. Plan §36 road exceptions require more than width: the applicable branch's one continuous qualifying parcel side, connected road widths and distance limit must pass. The §36 table in [legal-validation.md](legal-validation.md#plan-36-the-road-exception-includes-network-and-frontage-conditions) is a transcription aid pending mapped-network interpretation. Plan §37 measures from the platform boundary. Roadside building/access rules under BMA and MR33 are independent. [2013 plan](sources/legal-validation/bangkok-plan-2556-asa.pdf), [corrigendum noted in the source register](sources/legal-validation/README.md), [2026 amendment](sources/legal-validation/bangkok-plan-amendment-2569-gazette.pdf).

**Pass/Fail:** `R5 containment`, `overlay restrictions`, `public-road status`, `road-based use exception`, `station-based use exception`, `building-roadside/access`, and `road-height plane` are separate results. A site crossing zones or an unmodeled overlay should be Outside supported scope until its rule is implemented. A verified sub-threshold road is a Fail for a road exception, although a separately verified station alternative may still pass the use gate.

## 5. Ordinary-office use gate

**Inputs:** exact legal use class (ordinary office versus separately regulated specialized office), office **operating-area** schedule by room/floor and total, parcel R5 status, and either §36 road evidence or §37 station evidence. Keep operating area distinct from FAR-counted floor area and parking working-room area.

**Rule:** Plan §12(13)(ก): at `A_operating ≤300 m²`, this specific prohibition is not triggered; `300 < A_operating ≤1,000 m²` needs either the **qualifying ≥12 m road** with applicable §36 network/frontage conditions or an eligible station distance under §37; `A_operating >1,000 m²` cannot use this ordinary-office exception even beside a station. [2013 plan](sources/legal-validation/bangkok-plan-2556-asa.pdf); [legal-validation.md](legal-validation.md#2-rules-ready-for-a-bounded-implementation-specification).

**Pass/Fail:** With evidenced R5 and use/area classification, ≤300 is Pass for this use gate; >1,000 is Fail for this ordinary-office path; the middle interval Passes if at least one fully evidenced alternative passes, Fails if both are evidenced false, otherwise Needs verification. A Pass here does not cover parking, access, setbacks or permit approval.

## 6. Planting, parking and EIA: three independent checks

### Planting

**Inputs:** measured **actual qualifying open-area polygon** and measured qualifying water-permeable planting polygon, accounting for ground construction/paving/cover and plan §40 mapped strips. **Rule:** R5 plan §12 requires `A_permeable_planting ≥ 0.50 × A_actual_qualifying_open`. A 600 m² actual qualifying open area needs 300 m² planting even if only 480 m² open area was required. [2013 plan](sources/legal-validation/bangkok-plan-2556-asa.pdf). Pass/Fail after both polygons are measured.

### Parking and parking access

**Inputs:** legal use schedule; number and floor area of each residential unit (including mixed-size-unit interpretation); office working-room area; area counted for the large-building parking formula; applicable exemptions; proposed number of stalls by use; dimensioned stalls, aisles, ramps, turning, entrance, internal circulation; road width/status and onward connection; accessible/loading/other use-specific spaces as applicable.

**Rules:** BMA §§83–85: office parking applicability begins at **working-room area ≥300 m²** (different from the office zoning **>300 m²** trigger), then ordinarily one car per **60 m²** of applicable office area. Collective residential/condominium provision refers to units **≥60 m²** and one car per unit under §84(3); mixed-size-unit treatment requires an authoritative interpretation. Large-building parking uses one per **120 m²** or applicable component-use requirement, whichever is larger, subject to stated exceptions. Round fractions up within each use category. BMA §90 adds road requirements where parking for **15 or more cars** applies, including a road **≥6 m** continuing to a wider public way. [BMA ordinance](sources/legal-validation/bma-ordinance-2544-asa.pdf); [review](legal-validation.md#4-eia-and-parking-validation).

**Pass/Fail:** Split `required stall count`, `physical layout`, and `parking access`; a numerical allowance such as 30 m²/car is not a layout Pass. If mixed-unit legal treatment is unresolved, keep only that subcheck conditional rather than guessing.

### EIA

**Inputs:** legally classified use(s), unit/room count, **usable area** under the EIA notice (not FAR area), building height/extra-large class, location/overlays and any mixed-use/office condition relevant to amended item 27. **Rule:** 2023 official EIA notification Annex 4 items 30–31: collective residential or hotel/resort reaches the stated EIA threshold at **≥80 units/rooms OR ≥4,000 m² usable area**. The 2025 amendment changes item 27 with use/location conditions; it does not replace items 30–31. [ONEP 2023 notification](sources/legal-validation/eia-2566-onep.pdf); [2025 Gazette amendment](sources/legal-validation/eia-amendment-2568-gazette.pdf); [review](legal-validation.md#4-eia-and-parking-validation).

**Result:** `EIA required` or `not triggered by evaluated provisions`, with evidence; then, if required, track submission/approval as a separate workflow. Do not output “EIA Fail” merely because the threshold is reached, and do not mark a general office proposal as clear until item 27/site conditions are interpreted.

## Path from scenario results to evidence-backed results

The current [app](../src/main.ts) evaluates declared scenario inputs through separate rows in `evaluateScenario()`. Its green results are explicitly scenario results. The older `evaluate()` function remains for compatibility; its conditional rows are not the active interface.

1. Add a per-field evidence model with issuer, record reference, measurement method and legal version. Keep user assumptions separate from verified site facts.
2. Import or enter a certified parcel and road plan, confirm zone and overlays, then collect dimensioned ground, floor, use and parking plans. Replace assumed qualifying open ground with measured polygons and model the applicable edge-specific and height-dependent controls.
3. Promote a scenario row to evidence-backed Pass/Fail only when every input for that rule is supported. Keep unknown legal-site inputs visible and do not infer them from the road-width slider or map trace.
4. Verify boundaries: office operating area `300`, `300.01`, `1,000`, `1,000.01`; parking office area `299.99`, `300`; large-building area `1,000`, `2,000`, `2,000.01` with heights around `15`; EIA `79/80` units and `3,999.99/4,000` usable m²; frontage face exactly `1/8` versus more than `1/8`; road width `11.99/12` with and without network evidence; actual open area larger than its minimum. See [legal-validation.md](legal-validation.md#5-implementation-validation-cases).

No exact parcel, legal road plan, platform polygon or measured design has been supplied in this workspace. Therefore the specification can make the checks executable once those inputs exist, but cannot truthfully turn the current arbitrary drawn plot into a verified Pass/Fail site today.
