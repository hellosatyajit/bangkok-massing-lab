# Assignment research pack

Prepared 18 December 2026 using Exa search/fetch and three research agents. Supporting research only; the assignment's personal submission write-up remains the candidate's own work.

## Read this first

The product is an early **development-feasibility and 3D massing tool**. It must answer how much development a real Bangkok parcel can support and show at least two buildable concepts under the supported rules. The difficult part is making legal conditions, map geometry, floor-area arithmetic and the displayed designs agree as inputs change.

The assignment explicitly allows one zone. **Confirmed by the user on 18 December 2026: ย.5 (R5, medium-density residential) is the selected zone category; users choose their location and draw their plot in the app.** No team-selected subzone or fixed demo parcel is required. Support collective residential and a separately verified small-office use. The category's baseline FAR is 4, OSR is at least 7.5% of total floor area, and permeable planting is at least 50% of its open area. The app must check the selected plot against available R5 coverage and overlays, load actual surrounding roads/buildings, and distinguish verified site facts from user assumptions. Missing coverage is explicit, not a verified R5 result.

## Documents

| File | Contents |
|---|---|
| [Submission readiness](submission-readiness.md) | Five-point checklist: implemented scenario software, external legal evidence, manual real-map verification and publication gates |
| [System design (HTML)](system-design.html) | Confirmed product decisions; Mindset, First Principle, From Principles to Data and Architecture Assembled; TypeScript/Vercel/Supabase architecture, footprint editing, conditional checks and immutable sharing |
| [Illustrative demo and local context](context-demo.md) | Primary fitting residential scenario, illustrative gap, assumed program and road inputs; local OSM context and estimated heights |
| [Context data provenance](../public/data/README.md) | Bundled snapshot of 20 actual OSM buildings and mapped roads, estimated 6 m heights, conversion and ODbL attribution |
| [Reference product review](reference-product-review.md) | Historical reference findings and an appended implementation follow-up; current verification remains separate |
| [Representative plot](representative-plot.md) | Seven-corner imagery trace, coordinates/provenance, road-rule recheck and task 1 verification |
| [Demo parcel and road evidence](demo-site-evidence.md) | Rama IX Soi 57/2 candidate, seller claims versus official evidence, unresolved cadastral/road/zone gates and context-coverage limitations |
| [Problem and expected behavior](problem-and-regulatory-geometry.md) | Interpretation of the brief; observable acceptance behavior; Bangkok road/setback/height/open-space provisions; geometry and checklist design |
| [Zoning across Bangkok](bangkok-zoning.md) | 2013 plan + 2026 amendment versus draft fourth revision; category/color taxonomy; residential FAR/OSR table; detailed ย.5 rules and source references |
| [Bangkok legal validation](legal-validation.md) | Primary-law review, missed 2026 amendment, corrected station/road/height measurements, validation cases and unresolved site gates |
| [Building uses and legal classes](building-types.md) | Residential, office, hotel, mixed use; large/high-rise/extra-large thresholds; fire/road access, EIA, area accounting and parking |
| [Construction and real-site data](construction-and-site-data.md) | Concrete/core/slab/precast evidence; geotechnical context; BMA/OSM map data, licensing, heights and geometry implications |
| [Primary BMA law excerpts](sources/bma-building-ordinance-excerpts.md) | Exa OCR from official ordinance, with gaps identified; original linked PDF remains authoritative |
| [Product and implementation references](products/README.md) | Official-document research on Archistar, Giraffe, TestFit and Gridics ZoneIQ; source-code inspection of Forma Zoning Check; transferable decisions and coverage limits |

## Key conclusions

1. **The plan version is a dependency.** Use the 2013 plan **with its 2013 corrigendum and enacted March 2026 partial amendment**, supported by the 2015/2019 continuation provisions. The amendment changes factories and specified public-health uses, leaving the reviewed ย.5 residential/ordinary-office ratios and gates unchanged. The fourth revision remains a separate draft in the latest retrieved BMA report. A complete current-law/site-overlay audit remains outstanding.
2. **Colors and districts are insufficient.** Orange contains ย.5, ย.6 and ย.7 with different rules. Resolve mapped coverage and overlays for the user's selected plot; do not require a preselected subzone.
3. **Zoning alone does not determine a shape.** Use permission, FAR, OSR, local building rules, national classification rules, roads and site overlays interact.
4. **FAR is an area budget.** It is not maximum height or building volume. Sum the actual floor plates of each generated option.
5. **Open-space percentages differ.** Zone OSR uses total floor area; the BMA residential minimum uses 30% of plot area. Permeable planting is another condition.
6. **Access needs more than a width.** Plan §36 includes qualifying frontage/network conditions; §37 measures station distance from the platform boundary. BMA §§52–53 assess whether the building itself qualifies as roadside. Road width needs a legal meaning. A visual road/OSM centerline is not proof of the legal right-of-way or public-road access. Setbacks may be measured from centerline or boundary, and height can depend on distance to the opposite boundary.
7. **Use, size class and construction are separate.** Condo/apartment ownership labels may share a massing rule; office can have different use limits. Geometry crossing 23 m or 10,000 m² can trigger another rule family. Concrete versus precast does not grant more FAR.
8. **Real context data is achievable but incomplete.** BMA has footprint and road layers; the inspected footprint layer lacks height. OSM offers footprints/height tags, with attribution and uncertainty requirements. Load and check context coverage for the user's selected location; show missing data explicitly.
9. **Two concepts must be evaluated independently.** A wider/lower scheme and a narrower/taller or stepped scheme illustrate useful tradeoffs, provided both fit the same verified rule set. Narrow or impossible plots must produce a reasoned infeasibility state.
10. **A massing pass is narrower than permit approval.** EIA, parking, fire access and unknown site facts need explicit states. Never turn an unimplemented or unverified condition into a pass.

## Legal validation added

The [legal-validation memo](legal-validation.md) checks the intended ย.5 rule family against primary legal text and rendered PDF pages. It corrects the planning version, platform-distance reference and height datum, adds road-network and building-level roadside conditions, confirms EIA thresholds, and supplies boundary cases for the rules evaluator. The [source register](sources/legal-validation/README.md) preserves downloaded PDFs and checksums. This validates the documented source findings; no exact parcel has been validated. The app now has a scenario evaluator, editable concepts, separate measured OSR/BMA inputs, source metadata bound to inputs, per-rule citations and JSON export. Implementation does not authenticate the recorded sources or settle the unresolved legal geometry; see the [current readiness record](submission-readiness.md).

## Product research added

The [product research pack](products/README.md) contains official-document findings for Archistar, Giraffe, TestFit and Gridics ZoneIQ, plus a commit-pinned inspection of the MIT-licensed Forma Zoning Check repository. It separates documented behavior, marketing claims, code observations and our recommendations. Findings are also incorporated into the geometry, building-use/area-accounting and site-data notes.

The strongest transferable decisions are to separate spatial envelopes from area budgets and proposed floor plates; preserve source/override provenance; show missing and stale states; generate a small set of procedural alternatives; and compare independently measured results. No researched product establishes Bangkok legal coverage for us. Product conventions for GFA or assumed floor heights do not replace Thai legal definitions.

## Proposed scope decisions

These are recommendations, not additional company requirements:

- Confirmed R5 category with user-selected locations and drawn plots; mapped coverage checks and actual surrounding road/building data. No fixed subzone or demo parcel selection gate.
- Collective residential as the principal use; small office only after its category-specific limits and parking are wired correctly.
- Baseline FAR without bonuses; transparent assumptions about openings, floor heights and counted areas.
- A low/mid-rise initial generation range below the high-rise threshold, explicitly described as supported product scope. This does not remove large-building, parking or EIA checks.
- Arbitrary valid plot polygons within the supported geography, with invalid geometry, cross-zone and unsupported-site cases handled visibly.
- Two genuine massing alternatives, per-floor area ledger, source-linked rule cards, and live updates.
- Context buildings with per-feature measured/tagged/inferred height provenance.

## Verification gates before calling the tool accurate

| Gap | Why it matters | Evidence needed |
|---|---|---|
| Remaining legal currency and interpretation | The primary-law review found a missed 2026 amendment; site overlays and conflicts still matter | Use the [validated baseline and sources](legal-validation.md), then complete site-specific amendment/interpretation checks |
| Exact zone and overlays | Category lookup can be wrong even with the right FAR table | Official polygon/map plus legal boundary descriptions and site coordinates |
| Road boundary, width and public status | Drives use eligibility, setbacks, height and access | Authoritative record or explicit user-provided verified assumption |
| Area definitions | FAR, EIA, parking and saleable area may count different things | Clause-specific definitions and supported exclusions |
| Planting/open-space accounting | A bare setback is not automatically qualifying landscaped/permeable area | Geometry of qualifying open/permeable areas and source interpretation |
| Parking, fire and EIA | Can invalidate a superficially plausible development | Exact applicability predicates, layouts where checked, explicit approval dependencies |
| Site data coverage and rights | A public demo needs both recognizable context and a legitimate data source | Neighborhood sample, attribution/license, source dates and height provenance |

Exa search hit a free-MCP rate limit during follow-up research; known-source Exa fetch continued working. The source notes distinguish fetched primary law, academic case evidence, summary tables, and remaining uncertainties. No exact parcel, complete citywide law engine, structural design or permit compliance has been claimed.

## Implementation and source-access follow-up, 19 December 2026

The original research above was prepared on 18 December. The current implementation evaluates assumption-based numerical checks and displays unsupported legal checks explicitly. Mixed-size residential parking remains conditional unless its full schedule is established; known shortfalls still fail. Field metadata can be missing, assumed, incomplete, stale or source-recorded; source-recorded is not authenticated.

The official Suan Luang district map text was accessible in the follow-up, but direct PDF retrieval returned HTTP 403. The official zoning catalog metadata was accessible; no geometry payload or license was verified. No certified parcel, road, platform or site-design records were obtained. Live visible map-context reporting does not resolve those evidence gaps or prove complete neighborhood coverage.

## Workspace implementation follow-up, 19 December 2026

The current [workspace](../src/main.ts) separates **Load fitting example**, an illustrative residential gap with an 8 m assumed road, from **Narrow-road test**, which preserves the original representative trace and retains office concepts generated at 12 m while evaluating them at 5 m. Neither example supplies a cadastral boundary or verified R5 coverage. [Demo assumptions](context-demo.md) and the original [trace provenance](representative-plot.md) remain separate records.

The workspace exposes A/B metrics and independent checks in a results inspector, a uniform-floor ledger, 2D/3D and fit-site controls, envelope/context toggles, and expandable explanations, sources and evidence metadata. The [engine](../src/engine.ts) renders a road-height scenario envelope in 0.5 m slices under one assumed straight frontage and a common road/building datum. Its 22.9 m display cap is a product scope choice, not a legal maximum or FAR volume. Curved roads, multiple-road interactions and legal roadside applicability remain unsupported or unverified; each rule keeps its own legal uncertainties.

The [local snapshot](../public/data/README.md) supplies 20 actual OSM building footprints and mapped roads, with all building heights estimated at 6 m. Live OpenFreeMap context continues outside its extent, with loading, missing-context and resource failures visible and per-source counts in diagnostics. Network access is still needed for the remote map style/tiles. This source follow-up records functionality, not completed tests, browser verification, readiness or deployment; use the updated [readiness procedure](submission-readiness.md).
