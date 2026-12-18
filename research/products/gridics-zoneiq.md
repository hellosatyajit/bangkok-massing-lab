# Gridics ZoneIQ: product and evidence research

Researched 18 December 2026 for [our Bangkok assignment](../../ASSIGNMENT.md). This is supporting research, not the candidate's submission write-up. Public official pages were fetched with Exa, with direct HTML link extraction to locate related pages and a sample report. No account, interactive app session, or calculation benchmark was used.

## Why it is relevant

ZoneIQ frames the problem as **parcel-specific zoning allowances followed by interactive development-capacity scenarios**. Its documented workflow is particularly close to the developer's question in our brief: select land → understand by-right allowances → test a use/program → share a report. The product supports parcels, assemblages and neighborhoods **within calibrated cities**. This geographic qualification is repeated on the product page and matters more than broad “any parcel” marketing language. [G1]

The inspected sources do not establish Bangkok coverage. ZoneIQ is a commercial proprietary product; no reusable source code or publicly specified zoning algorithm was found in this research. It is most useful as a product/data-model reference.

## Do not merge separate Gridics offerings

| Offering | Publicly described responsibility | Relevance to our scope |
|---|---|---|
| **ZoneIQ** | 3D zoning feasibility, capacity scenarios, interactive use sliders, reports | Core developer workflow and concept comparison |
| **MuniMap** | Public-facing 3D zoning/GIS map, custom layers, parcel attributes, development status | Site context and data layers; not proof of ZoneIQ's exact data pipeline |
| **ZoneCheck** | Address/parcel/use search and parcel-specific zoning facts | Rules panel and searchable site lookup |
| **CodeHUB** | Zoning text authoring, approval, versioning and publishing | Versioned rule provenance and links to source text |
| **Zoning Data API** | Parcel/assemblage characteristics, allowances and detailed calculated zoning values | Separation between source data, calculated values and UI |
| **Professional zoning reports** | Architect-prepared property, feasibility and custom reports | A useful output reference, but not evidence every report feature is self-service automation |

Sources: G1–G6. These products are presented as connected components of the Gridics platform. Capabilities described for one should not automatically be attributed to every other product.

## Documented user workflow

The ZoneIQ page states four steps:

1. **Select:** “Click on any parcel, assemblage, or neighborhood.”
2. **Understand:** “View by-right zoning allowances & calculations.”
3. **Visualize:** “Test scenarios with ZoneIQ’s interactive usage sliders.”
4. **Share:** export zoning reports for presentations. [G1]

Commercial, office, lodging and residential are explicitly listed scenario types. The page advertises real-time 3D and manipulating zoning interactively. It does not specify the sliders' exact units, ranges, interaction latency, or whether every change recomputes a detailed architecturally viable floor plan. [G1]

**Application to our tool:** keep the baseline rules and the chosen building program visibly separate. Let users compare two named concepts under the same rule version and parcel inputs. A capacity slider should have a defined unit—storeys, floor area or use share—and update the actual geometry and ledger. “Real-time 3D” is an experience to implement and measure, not evidence of a particular backend or algorithm.

## Rules, site attributes and scenario assumptions

ZoneIQ explicitly lists overlays, air rights, parking, variances, special permits, setbacks, waivers, frontages, allowed uses, transit-oriented development and building types. These are advertised categories; the public page does not supply an exhaustive rule schema or show exactly how each is resolved. [G1]

The related API page distinguishes:

- **Lot attributes:** frontage length and lot type, including corner/interior.
- **Basic zoning:** overlays, allowed uses, flood zones, parking and setbacks.
- **Calculated allowances:** by-right capacity for parcels and assemblages.
- **Detailed zoning:** parcel-specific values calculated by the engine. [G5]

ZoneCheck additionally names zone, subzone, lot coverage, FAR, allowed density and maximum height, and supports searching by address, parcel number or allowed use. [G3]

**Application to Bangkok:** these support our existing decision to separate `Parcel`, `Frontage`, `RuleSet`, `UseProfile`, `Scenario` and `CheckResult`. A zoning color alone is not an adequate model. A corner/interior classification affects which boundary rules apply. An assemblage should not be modeled as merely summing each lot's independently allowed area without checking the combined geometry and legal status; this is our inference, not a disclosed Gridics algorithm.

**Baseline versus discretionary scenarios:** the product simultaneously promotes by-right allowances and what-if zoning changes/variances. Our initial scope should present the verified baseline as one state. Any hypothetical control override should be labeled and should not silently become a compliant entitlement.

## Envelopes, programmed capacity and area accounting

The official reports page distinguishes “property attributes, allowed uses, building envelopes, setbacks, & development scenarios.” Its report matrix separates zoning allowance calculations from programmed use, maximum capacity analysis, building parameters, site plan/elevation and development statistics. [G6]

An official downloadable **2019 sample development-feasibility report** makes that information architecture more concrete. It lists a multi-parcel Miami assemblage, a report date and a dated zoning-code baseline. The extracted table of contents separates **Zoning Allowances** from **Capacity Analysis**. Readable headings include allowed uses, maximum lot capacity, illustrations and statistics. The allowance pages list building intensity, maximum built area, footprint/coverage, residential density, open space, podium/tower levels and heights. [G10]

The sample's allowed-use legend distinguishes **by Right, by Warrant, by Exception, and Not Allowed**. This is useful evidence that a use should not be reduced to one universal permitted/prohibited checkbox. The Miami categories are jurisdiction-specific and must not be transplanted into Bangkok law. [G10]

The sample PDF's OCR is noisy, especially its repeated disclaimer and charts. It is an older output example, not a current specification. No extracted numerical value has been adopted as a rule, benchmark or verified calculation in our research. The public sources do **not** establish:

- Statutory GFA counting/exclusion formulas used by the engine.
- Whether reported floor areas reconcile to individual generated floor polygons.
- The algorithm for concave parcels, holes, disconnected insets or road-dependent height planes.
- How envelope volume, FAR budget, coverage, parking and use mix are jointly optimized.
- Whether ZoneIQ generates two architecturally distinct, independently checked concept typologies automatically.

**Recommendation:** borrow the separation among legal allowance, geometric envelope and programmed design capacity. For our implementation, display the actual floor-plate ledger and separately evaluate each design; those accuracy requirements still need our own implementation and tests.

## Context, maps and surrounding information

MuniMap offers a browser-based public 3D zoning map, parcel-level capacity/setbacks/lot data, custom GIS layers, and development sites marked pending, approved or under construction. Examples include Miami Beach flood/sea-level layers and Fort Lauderdale development status. [G2]

Gridics' platform explanation describes combining “public property data, GIS shapes, transit data, & more,” digitizing municipal zoning text, and creating ordinance-based algorithms before exposing results through applications. [G7]

This supports a general architecture of source layers → interpreted rules → calculated parcel values → visualization. It does not identify a particular basemap provider, building-height dataset, terrain accuracy or data license for our Bangkok site. We still need the BMA/OSM coverage and rights work in [construction-and-site-data.md](../construction-and-site-data.md).

For our UI, distinguish existing context buildings from the legal envelope and proposed concept. Show important contextual restrictions as named layers with source/date information. Do not visually imply that context-building heights are surveyed when they are inferred.

## Provenance and keeping regulations current

CodeHUB documents an Edit → Collaborate → Publish flow, approvals before publication, previous-version storage/reversion, and links/bookmarks to a chapter, section or sentence. It advertises publishing changes across code text, maps and citizen tools. [G4]

This is stronger evidence for a **maintained and versioned rule system** than for a one-time AI extraction of law. The platform page specifically says it digitizes municipal zoning code and creates ordinance-based algorithms. Its “patented” engine and accuracy/superiority language are vendor claims; no independent audit or legal validation was performed here. [G7]

**Our implementation lesson:** each rule should retain instrument, clause, effective/version date, original URL, interpretation and verification status. A source update must invalidate or identify affected results. The existing Bangkok research's 2013-versus-draft-plan distinction must remain visible; copying a newer plan's category into an older rule table is not solved by a polished map.

## Case studies: evidence of usage, not a correctness benchmark

**Port Chester, New York (published 15 January 2020):** Gridics describes a study of 2,000 properties along a two-mile downtown corridor. ZoneIQ was used to view maximum build-out, manipulate code changes, run growth scenarios and illustrate amendments. The page reports adoption of the proposed code changes and continued use of its models for visualization. [G8]

**Albuquerque, New Mexico (published 3 May 2019):** the page describes proposed zoning around BRT stations, covering 10,000+ properties. ZoneIQ data supported infrastructure/tax/financial forecasting. The case explicitly says the study identified unwanted outcomes, including noncompliance of empty parcels, and tested alternatives in real-time public workshops. [G9]

These are vendor-authored historical case studies, not evidence of current Bangkok support or precise solver accuracy. They do show why infeasible or unexpectedly constrained parcels must be first-class outputs. Our tool should explain an empty envelope or failure to produce two alternatives rather than fabricate a plausible-looking mass.

## Reports and handoff

The official report matrix includes zoning calculations, overlays and 3D scenarios; higher-detail reports add programmed use, capacity, site/elevation views, development statistics, existing building information, frontage/setback requirements and discretionary approvals. Reports are described as architect-prepared, rather than purely automatic. [G6]

The ZoneIQ page and report page display inconsistent pricing ($650 expert report language versus $999/$1,499 report tiers). Do not use that discrepancy to infer current commercial terms; pricing is not needed for our build. It illustrates why a product page and a professional-service offering should not be conflated. [G1, G6]

Our lightweight handoff can include parcel and rule-set identity, assumptions, selected concept, metrics, checklist, sources and a map view. Full branding, pro formas, municipal publishing and citywide forecasts are unnecessary for the 48-hour assignment.

## Prioritized lessons for our build

1. **Make legal allowances, envelope and actual concept three distinct views of the same site.** Keep their area/height numbers explicitly related.
2. **Treat applicability as data.** Use, subzone, frontage type, overlay and source version belong in the rules model.
3. **Separate baseline and hypothetical controls.** A scenario that relies on a changed rule or approval is not an unconditional pass.
4. **Explain infeasibility.** Empty envelopes, impossible use mixes and insufficient access are valid outcomes.
5. **Preserve source/version provenance through sharing.** The exported result should explain which inputs and rules produced it.
6. **Calibrate the supported geography.** One verified Bangkok subzone is a defensible product boundary; unsupported sites should be flagged.

## Source register and evidence status

All accessed 18 December 2026. Short excerpts are evidence anchors; the surrounding notes distinguish vendor documentation/claims from recommendations.

| ID | Official source | Evidence anchor / status |
|---|---|---|
| G1 | [ZoneIQ](https://gridics.com/zoneiq/) | “within our calibrated cities”; “interactive usage sliders”; current public product claims, not runtime-tested |
| G2 | [MuniMap](https://gridics.com/munimap/) | “public-facing, 3D zoning map”; custom GIS and development-status layers; adjacent product |
| G3 | [ZoneCheck](https://gridics.com/zonecheck/) | address/parcel/use search; FAR, coverage, height, overlays; adjacent product |
| G4 | [CodeHUB](https://gridics.com/codehub/) | “Store previous code versions & revert”; approval and source-link workflow; adjacent product |
| G5 | [Zoning Data API](https://gridics.com/zoning-data-api/) | “frontage length & lot type (corner, interior...)”; calculated parcel/assemblage allowances; no endpoint/schema documentation inspected |
| G6 | [Property zoning and feasibility reports](https://gridics.com/property-zoning-reports/) | architect-prepared reports; concrete deliverable matrix; service scope, not proof of full automation |
| G7 | [Gridics platform overview](https://gridics.com/) | “digitize municipal zoning code text & create algorithms based on the ordinances”; high-level vendor architecture |
| G8 | [Port Chester rezoning case](https://gridics.com/case-study/rezoning-proposing-modeling-zoning-code-changes-growing-suburban-municipality/) | dated 2020; maximum build-out, code modifications and adopted rezoning; vendor-reported history |
| G9 | [Albuquerque TOD case](https://gridics.com/case-study/tod-analyzing-proposed-zoning-changes-bordering-new-transit-line/) | dated 2019; unwanted outcomes and real-time alternative testing; vendor-reported history |
| G10 | [Sample development-feasibility report PDF](https://gridics.com/wp-content/themes/gridics2020/dist/files/sample-development-feasibility-report.pdf) | report dated 2019-02-12; allowances versus capacity, use-permission legend, dated code baseline; partial text extraction with noisy OCR, not numerically validated |

Public developer/help material specifying ZoneIQ's solver, exact metric formulas, geometry tolerances, update latency and compliance verification was not found in the inspected pages. Those remain open questions, rather than assumed capabilities.
