# Bangkok legal validation for the proposed ย.5 product

Reviewed 18 December 2026. Scope: the proposed collective-residential and ordinary-office massing tool in one **ย.5** area. This is a source-validation and implementation memo, not a site-specific legal opinion or permit approval. No exact ย.5-N polygon, title parcel, public-road record or platform geometry has been verified. Implementation follow-up, 19 December 2026: a scenario rules engine now exists in this workspace. Its results depend on entered assumptions and measured quantities; no legal site verdict or authentication of evidence is claimed.

The review found a **previously missed, enacted 2026 plan amendment**, a more precise station-distance reference, and building/access conditions that would otherwise produce false passes. It confirms the proposed ย.5 FAR/OSR numbers, while narrowing what the product can accurately claim.

## 1. Legal baseline and amendment findings

Use the **2013 comprehensive plan + 9 October 2013 corrigendum + 2026 partial amendment** as the evidenced planning baseline. Do not describe this as “2013 alone” or confuse the enacted amendment with the draft fourth revision.

| Instrument / evidence | Verified finding | Consequence |
|---|---|---|
| 2013 comprehensive plan, Gazette 16 May 2013 | Contains ย.5 §12, common definitions, §§36–37 access/distance provisions and map overlays | Base rules must include cross-cutting clauses, not just the ย.5 table |
| Corrigendum, Gazette 9 October 2013, p 65 | Corrects references on p 12, the opening of §36, and §40(1)'s map reference to the **open-space plan** | Apply these corrections before interpreting road exceptions and overlays |
| Town Planning Act No.4 (2015), §14 | Continues existing comprehensive-plan regulations until replacement | The original plan's five-year wording does not alone establish expiry |
| Town Planning Act 2019, **§111** | Continues existing plan regulations and provides for partial changes by ministerial notification/local ordinance | §111 is the relevant continuation provision; §110 concerns plans being prepared |
| **Bangkok ordinance B.E.2569**, Gazette vol 143, special 66 ง, 13 March 2026, pp 40–44 and annex | Effective **14 March 2026**. Changes factory permissions; clause 6 replaces ย.5 §12(1). Clause 19 inserts §33/1 for specified government/government-supervised/government-subsidized medical/public-health uses. Annex entries are also changed | Does **not** change the ordinary residential/office gates, FAR 4, OSR 7.5% or planting 50% reviewed here. Do not apply the public-health exemption to ordinary private residential/office proposals |
| Official BMA fourth-revision progress report, 24 November 2026, updated 26 November | Records 5,371 objections after the 10 August–9 November inspection and a 2027 enactment target | Fourth revision remains draft in the latest retrieved official progress evidence. A completed consultation milestone is not enactment |
| BMA repeal ordinance B.E.2566 (2023) | Repeals 11 named older area-specific building ordinances | Does not blanket-repeal the 2001 general building ordinance. Check whether a particular historical overlay survives |

Primary 2026 amendment: [Royal Gazette PDF](https://ratchakitcha.soc.go.th/documents/108120.pdf), [saved copy](sources/legal-validation/bangkok-plan-amendment-2569-gazette.pdf). Its bytes match the ASA mirror. Official corroboration: [BMA amendment project record](https://policy.bangkok.go.th/watch/pub-project/legacy?id=56802). Draft status: [BMA November report](https://policy.bangkok.go.th/watch/tbprojkpireport/view?ID=545541).

Building Control Act §§9–10 distinguish ministerial rules from supplemental or specially approved local provisions. Combining every number with `max()` does not resolve conflicts in applicability or exceptions. The [ASA planning register](https://asa.or.th/laws-and-regulations/cpa/) and [building-control register](https://asa.or.th/laws-and-regulations/cba/) helped identify amendments; they are secondary indexes, not guarantees of exhaustive currency. This review does not certify that every later instrument, agency interpretation or site overlay has been located.

## 2. Rules ready for a bounded implementation specification

“Confirmed” below means the cited text supports the rule. It does not establish that a drawn parcel satisfies the rule or that all other law has been checked. Thai originals control over these English paraphrases.

| Rule / source | Confirmed reading | Required product behavior |
|---|---|---|
| ย.5 FAR, plan §12 | Combined qualifying floor area ≤4 × site area | Count all relevant floors/buildings; preserve title/subdivision history rather than assuming a drawn polygon creates new entitlement |
| ย.5 OSR, §§4/12 | Qualifying uncovered area ≥0.075 × combined floor area | Separate from the BMA plot-area minimum and verify what qualifies under each definition |
| ย.5 planting, §12 | Permeable planting area ≥50% of **actual qualifying open area** | Do not use half of the OSR minimum if more qualifying open area is supplied |
| Collective residential, §12(11) | Restriction begins **over 10,000 m²**; road ≥30 m or eligible station-distance exception; separate public low-income exception | At exactly 10,000 m² this particular restriction is not triggered, but extra-large building controls are |
| Ordinary office, §12(13)(ก) | Restriction above 300 m² operating area; exception only for >300 to ≤1,000 m² with qualifying road ≥12 m or station condition | A nearby station does not remove the ordinary-office 1,000 m² ceiling. Specialized research/design office exceptions are different use paths |
| General building height, BMA §5(7), §49 | General height uses **road level to highest building part**; pointwise height limited by twice perpendicular distance to opposite boundary of nearest public road | Retain height datum and highest point; straight-road `h ≤2(W+s)` is conditional geometry, not a universal parcel-height constant |
| High-rise classification, BMA §5(110), MR33 §1 | ≥23 m, construction ground to roof-deck floor; special gable/hip measurement | Store separately from general road-level height. Roof equipment/parapet and differing ground/road levels can make the values differ |
| Large building, BMA §5(101), MR55 §1 | >2,000 m², or height ≥15 m and area>1,000 m² | Reclassify every generated design; below 23 m is not an exemption from large-building rules |
| Extra-large, BMA §5(102), MR33 §1 | ≥10,000 m² in one building | Inclusive threshold differs from ย.5's residential “over 10,000” gate |
| Open space, BMA §52(1)–(2) | Residential ≥30% of plot area; specified nonresidential ≥10% of plot area; containing residential invokes residential minimum | Compare applicable minima only after confirming qualifying-area definitions |
| Private-side openings, BMA §54 | 2 m for second storey/down or ≤9 m; 3 m for third storey/up or>9 m | Store floor/opening elevation and storey. Do not flatten this to a height-only switch; resolve overlapping wording for unusual forms |
| Surrounding space, BMA §§55–56 | ≤15 m:1 m;>15 m:2 m; small-house exception ≤300 m²; special blank-wall/consent conditions for those houses | Do not grant apartment buildings the small-house blank-wall exception |
| MR33 §§2–4 | Qualifying site side ≥12 m; public road ≥10 m for total floor area ≤30,000 m²,≥18 m above that; continuing qualifying road connection and 12 m clear access to building; 6 m fire road and outermost building clearance | A sum of disjoint frontage segments or a 6 m inset alone is insufficient. Road-widening lines affect the fire-road starting reference |

No blanket ย.5 maximum height appears in §12. A product ceiling below 23 m is a supported-scope choice, not a statutory zoning height limit. FAR bonuses, special offices, hospitals and exceptional public housing remain outside the proposed implementation.

## 3. Road and station rules that a simple width input misses

### Plan §36: the road exception includes network and frontage conditions

Read the corrected opening of §36 and its entire relevant subclause. The following is a source transcription aid, **not an executable access test**; the two connection sides and distance reference need mapped road evidence and a settled interpretation for the chosen site.

| §36 branch | Access-road ROW minimum | One qualifying parcel side minimum | Connecting-road minima stated for the two sides | Parcel distance limit in clause |
|---|---:|---:|---|---:|
| (1) |10 m|12 m|10 m and 8 m|200 m|
| (2) |12 m|12 m|12 m and 8 m|200 m|
| (3) |16 m|16 m|16 m and 12 m|300 m|
| (4) |30 m|30 m|30 m and 16 m|500 m|

The access width continues through the connection; a short wide frontage on a narrow/dead-end network is not proved eligible by the width alone. §36 also includes specified existing roads to be widened (สาย ก/ข) and uses their planned ROW for building lines/distances. Record the road-plan reference rather than measuring only today's asphalt.

### Plan §37: station distance starts at the platform boundary

The critical wording is **“ให้วัดระยะจากแนวเขตชานชาลาสถานีรถไฟฟ้าขนส่งมวลชน”**: measure from the mass-transit station **platform boundary**. It is more precise than the “around the station” wording in the use clauses.

Do not substitute a station entrance, point centroid, walking-distance catchment or the whole station property's perimeter. §37 itself does not add the §36 road-network test to the station alternative; independent BMA/MR33 access requirements still apply. The relevant platform geometry, station eligibility and treatment of a parcel only partly inside the 500 m area remain site-verification inputs. Until resolved, return **needs verification**, not a transit-exception pass.

### BMA §§50–53: the building's roadside relationship matters

- §50: baseline roads<6 m require 3 m from centerline. The specified taller/larger/commercial/public class uses 6 m from centerline for roads<10 m, W/10 from boundary for 10–20 m, and 2 m for>20 m. The local residential exception says ≤3 storeys **or**≤10 m and area ≤1,000 m²; its interaction with MR55 and overlapping cases requires interpretation. Avoid claiming a universal setback formula.
- §51: qualifying corner roads 3–8 m with angle<135° require a ≥4 m equal-angle corner cut; fences/buildings cannot intrude. Corner parcels are unsupported unless this is modeled.
- §52(6): listed non-roadside buildings include commercial/industrial/warehouse/public and buildings>2 storeys or>8 m, with the stated residential ≤3-storey exception. Where applicable, front clear space is ≥6 m, or ≥12 m above 3 storeys. Its contiguous length is ≥1/6 external building perimeter, potentially including connected side space. It connects to an internal road ≥6 m to a public way; an under-building passage needs ≥5 m clear height.
- §53: to avoid §52(3)/(6) on the roadside basis, the building's adjoining face must be **more than 1/8** its external perimeter and within 20 m of the public way; row buildings have a separate all-bays condition. A parcel touching a road does not establish this building-level fact.
- §52(7) adds a 2 m uncovered rear walking route for the listed commercial/industrial/public buildings. Classify the intended office under the BMA definitions before declaring that an outer envelope captures all required clearances.

Plan §40 also contains mapped roadside planting/open-space and waterway controls (including 3 m/6 m planting strips for the stated waterway-width cases, with exceptions). These are not universal replacements for building-control water setbacks. The corrected open-space map, road-project reservations and remaining site ordinances must be checked for the actual parcel.

## 4. EIA and parking validation

The [official 2023 EIA notification](https://www.onep.go.th/wp-content/uploads/2024/01/2567-01-05-p240-mnre-announcement.pdf), published 5 January 2024, Annex 4 items 30–31, confirms hotel/resort and collective-residential thresholds of **≥80 rooms/units OR ≥4,000 m² usable area**. PDF page 24 was visually checked. This is an approval dependency at the relevant construction-permit/notification stage, not an automatic prohibition.

The [official 2025 amendment](https://ratchakitcha.soc.go.th/documents/77555.pdf), published 31 July 2025 and effective 1 August 2025, changes annex entries 20 and 27 and removes older retail definitions; it does **not** replace items 30–31. Item 27 has location/use conditions for high-rise/extra-large projects, including private offices and specified retail/mixed uses, as well as transitional wording. Do not simplify it to “all ≥23 m buildings require EIA.” The selected small ordinary-office profile cannot substitute for a fully interpreted general office-EIA rule.

BMA parking §§83–85 were visually checked on pages 27–28. Collective residential/condominium applicability references units ≥60 m², with one space/unit under §84(3); mixed small/large-unit interpretation remains unresolved. Office applicability starts at working-room area **≥300 m²**, whereas the zoning exception starts **over 300 m²**. Office parking is 1/60 m² under the applicable area definition. Large-building parking uses 1/120 m² or component-use requirements, whichever is larger, with the stated exceptions. Fractions round up within each use category.

Counts, stalls, circulation, entry location and legal road access are separate checks. An area allowance such as 30 m²/car is a design assumption. It cannot support a parking-layout pass. Keep usable EIA area, zoning operating area, FAR area and parking-counted area in separate ledgers.

## 5. Implementation validation cases

These are expected outcomes for independent evaluator tests. The scenario engine now implements a bounded subset; this historical table is not a test-run report or evidence that every legal case is implemented. They assume the stated legal definitions and other applicability facts are established.

| Input / change | Expected result |
|---|---|
| Residential plot 1,600 m²; FAR-counted area 4,800 m² | FAR budget 6,400; OSR minimum 360; BMA open minimum 480. If actual qualifying open area 600, planting minimum 300, not 180 or 240 |
| Collective-residential floor area 9,999.99→10,000→10,000.01 m² | Extra-large starts at 10,000; ย.5 >10,000 residential exception starts only at 10,000.01. Apply each instrument's area definition |
| Classification height 22.99→23.00 m | High-rise switches on at 23.00, even if the display rounds both to 23 |
| MR33 floor area 30,000→30,000.01 m² | Road minimum 10→18 m, with the qualifying side/access/network conditions still required |
| Ordinary-office operating area 300→300.01→1,000→1,000.01 m² | §12 ordinary-office exception needed in the middle two cases; last case cannot use that exception, even beside a station. Parking's separate ≥300 trigger can already apply at 300 |
| Station point distance 450 m; platform geometry unknown | Transit eligibility needs verification; do not pass using the point |
| Qualifying road width 12 m; public status/network/frontage unverified | Road-based zoning exception needs verification |
| Two noncontiguous 6 m parcel edges touch a road | Does not prove MR33's one ≥12 m qualifying side |
| Applicable §50 class; symmetric 8 m road; aligned plot/road boundary | 6 m from centerline translates to 2 m from near boundary; verify other setbacks separately |
| Building perimeter 160 m; roadside face 20 m, distance ≤20 m | Exactly 1/8 is insufficient for §53's **more than** 1/8 test; consider §52 applicability |
| Roof deck below 23 m but a higher rooftop structure and lower road datum | Classification and general height checks use different measurements; one global height field is insufficient |
| Collective residential 79 units, usable area 4,000 m² | EIA required by area; 80 units also triggers independently of area |
| Geometry/road/use changes after a prior pass | Recompute classifications, eligibility and check results together; invalidate prior-source/site assumptions where affected |

## 6. What remains before calling a demo accurate

1. For any site-specific accuracy claim, establish the user-selected parcel and exact ย.5-N containment; reconcile official map, legal boundary descriptions, overlays and title/existing-development facts. A fixed team-selected demo parcel is not required.
2. Obtain or explicitly label verified assumptions for public-road status, legal ROW, frontage, planned widening and continuous access. Choose a site that does not depend on a disputed station or road exception if possible.
3. Resolve applicable BMA/MR55 exceptions and area/open-space definitions for the supported two uses. Have the relevant district building authority or qualified Thai architect/legal reviewer settle the identified interpretive questions before representing them as definitive rules.
4. Specify separate height/area measurements, source version, clause, effective date and input provenance for each rule. Use **pass, fail, needs verification, not applicable, outside supported scope**.
5. Independently verify the implemented scenario evaluator and both concepts against the supported rules; preserve unsupported parking/fire/EIA/site checks visibly. A model's successful generation is not a legal validation result.

The source-level review is complete for the findings documented here. Parcel validation, a comprehensive current-law opinion, detailed design checks and implementation verification remain separate work.

## Evidence register

See [saved sources and visual-check record](sources/legal-validation/README.md) and [download manifest](sources/legal-validation/manifest.json) for official versus mirror origins, exact URLs, retrieval date, byte counts and SHA256 hashes. Critical PDF pages were rendered and read visually to check OCR, Thai numerals and operators. Retrieval failures are retained rather than represented as successful primary-source downloads.

## Implementation follow-up, 19 December 2026

The active scenario evaluator accepts separate measured OSR and BMA open areas, validates them against the available unbuilt ground, and uses them ahead of an explicitly declared residual-ground assumption. Planting uses actual qualifying OSR area. It keeps office operating area, parking working-room area and EIA usable area separate. Mixed-size residential parking has a known-minimum screen but remains conditional when the full schedule is unresolved; an established shortfall is still a failure.

Per-rule citations identify the legal instrument or a nonlegal study method. Field evidence records issuer, reference, date, URL and notes bound to current scenario values. A changed input makes its prior record stale. A complete record is **source-recorded, not authenticated**; saving metadata cannot turn an unsupported geometry check into a verified result. The JSON export is a review snapshot, not a permit certificate.

Roadside setbacks/height, openings/boundary clearances, fire/building access, parking layout and complete road access remain explicitly unevaluated legal geometry. The [readiness checklist](submission-readiness.md) gives the exact records needed for each row. An assumed inset, repeated floor plates and one height value do not implement those controls.

Today's source-access follow-up recovered official Suan Luang district-map text and official zoning catalog metadata. Direct district-PDF access returned HTTP 403; neither a zoning geometry payload nor its license was verified. No certified site records were obtained. These retrieval outcomes preserve the original legal and parcel caveats.
