# TestFit: constraint-driven site planning and scheme comparison

Researched **18 December 2026**. Supporting product research for [the assignment](../../ASSIGNMENT.md); not the candidate's submission write-up. Read alongside [regulatory geometry](../problem-and-regulatory-geometry.md) and [building types](../building-types.md).

## Why it is relevant

TestFit is a strong reference for the interaction between a parcel, building parameters, zoning constraints, generated alternatives, and a live numerical comparison. Its public materials describe more architectural detail than our required massing tool: units, circulation, parking, cores, and financial feasibility. Those capabilities help explain how the product works but do not belong automatically in our 48-hour scope.

The most transferable idea is **generate from explicit building rules, measure the resulting geometry, then filter and compare schemes against declared goals**. A second useful pattern is separating imported zoning data from the editable zoning profile used by the solver. Neither establishes that TestFit implements Bangkok law.

## Evidence and source register

All URLs below were fetched on 18 December 2026. Product pages are vendor statements, not independent tests. Historical releases establish a feature existed at a date; they do not establish its exact current UI. Source IDs are used throughout this note.

| ID | Primary source | Evidence and why it matters |
|---|---|---|
| T1 | [Site Solver product page](https://www.testfit.io/product/site-solver) | “Select your sites from parcel data, APN or draw from metes and bounds”; “Save each option ... as a Scheme.” Documents the current marketed end-to-end workflow, filters, presets, context, outputs and typologies. |
| T2 | [Site Intelligence product page](https://www.testfit.io/product/site-intelligence) | “Get a pass/fail score with each scheme”; lists permitted uses, maximum FAR, coverage, setbacks and height, plus environmental/context layers. |
| T3 | [TestFit–Zoneomics integration and FAQ](https://www.testfit.io/integrations-zoneomics) | “Create a zoning profile from the built-in zoning data and TestFit generates site plans against it.” Identifies the zoning data integration and distinguishes source data from the profile. |
| T4 | [TestFit 5.2: Better Data Brings Better Generative Design](https://www.testfit.io/blog/testfit-5-2-better-data-brings-better-generative-design), 1 October 2024 | Zoning imports create filters for building height, FAR, building coverage, impervious coverage and dwelling units/acre. Also documents unit/parking mix goals and context buildings on 3D terrain. |
| T5 | [TestFit 2.20: Massing Mode & Beyond](https://www.testfit.io/blog/testfit-2-20-massing-mode-and-beyond), 21 July 2021 | “Intersections of Geometry are Handled and Tabulated”; documents custom shapes, voids, height-dependent setbacks, space types, layer order and live area/parking updates. Some original videos are marked unavailable. |
| T6 | [TestFit, Generative Design, and AI](https://www.testfit.io/harness-architecture/testfit-generative-design-ai), Clifton Harness; dated 17 May 2024, revised 3 November 2026 | Explicitly describes procedural typologies and search: “Nothing in that loop predicts a building from examples.” Contains a Generate → Edit workflow and numerical definitions/examples. Treat retrospective statements as the revised essay, not necessarily text published in May 2024. |
| T7 | [Integrations and data connections](https://www.testfit.io/product/integrations) | Documents Revit handoff, DXF coordinate options, SketchUp grouping, CSV/glTF/PDF exports, ESRI and Zoneomics connections. |
| T8 | [Developer product one-pager, PDF](https://support.testfit.io/hubfs/MKT-One-Pagers/TestFit-One-Pager-Developers.pdf), undated | Explicitly labels parcel data “US & Canada”; describes site planning → iteration → evaluation → handoff. The PDF's performance claims are marketing evidence only. |

**Access limitation:** the official [exporting-data help page](https://support.testfit.io/knowledge/getting-started/exporting-data), [map-data-layers help page](https://support.testfit.io/knowledge/map-data-layers), and [Parking Solver overview](https://support.testfit.io/knowledge/testfit-parking-solver-overview) redirected to a member sign-in page. Their contents were not available and are not used as evidence. No account was created and no authenticated app session was tested.

## Documented workflow

1. **Define the site.** T1 supports parcel/APN selection and metes-and-bounds drawing, massing mode, and custom roads. T5 supports simple and complex custom spaces, site-filled masses, offsets, exclusion zones, and voids. This is evidence of nonrectangular modeling, not proof that every polygon topology succeeds.
2. **Inspect data and constraints.** T2/T3 put parcel zoning beside the plan and show surrounding land-use colors. Environmental layers include US FEMA flood data, wetlands, soil and utilities. Exclusions can remove unsuitable portions of the site.
3. **Create the design controls.** A zoning profile supplies constraints; unit mix, sizes, parking, circulation and typology parameters supply building assumptions. Imported zoning fields can become search filters (T3/T4). This workflow uses professional input; public evidence does not show an autonomous legal opinion derived from arbitrary ordinance text.
4. **Generate, edit, regenerate.** T6 describes locally generated procedural buildings followed by direct editing. Saved presets seed the search. T1 permits choosing a preferred solution, regenerating similar options and changing goals. This gives the user a repeatable refinement loop instead of only a one-shot output.
5. **Save and compare schemes.** T1 describes saved design/financial scenarios and comparisons using net rentable area, efficiency and yield on cost; min/max filters include height, coverage, unit count and parking ratio.
6. **Handoff.** T7 supports data/model export and professional documentation tools. T1 describes PDF reports whose model/data stay synchronized, annotations, and live sharing links.

## What shapes geometry, and what filters a scheme

The public evidence supports several distinct mechanisms. Keeping them distinct matters for our implementation.

| Mechanism | TestFit evidence | Implication for our Bangkok tool — our inference |
|---|---|---|
| Boundary and spatial exclusions | Custom/site-filled shapes, exclusion zones and voids in T5 | Represent the real parcel and subtract actual exclusion geometry. An area percentage alone does not describe where a building can go. |
| Height-dependent setbacks | “Setback at Height” carves both site-filled and custom spaces in T5; setback profiles in T6 | Store controls by height/level where required. A constant footprint extrusion cannot represent every envelope. These controls are analogous implementation concepts, not Thai legal formulas. |
| Zoning caps | Height, FAR, coverage, impervious coverage and DU/AC filters in T4 | Treat floor-area budgets and coverage tests separately from the geometric envelope. Do not turn FAR directly into a maximum extrusion height. |
| Typology grammar | T6 describes stairs, corridors, parking ramps and named building configurations | Start with a small number of explicitly generated massing families. A named typology should have real geometric differences and supported assumptions. |
| Program goals | Unit-size/mix and parking dimensions/ratios in T4 | Separate user objectives from legal limits. A desired floor area is not an entitlement. |
| Evaluation | Per-scheme pass/fail in T2/T3; numeric filters in T1/T4 | Recompute checks from each scheme. Preserve actual, limit and margin instead of a single unexplained compliance score. Public pages do not establish TestFit's exact per-rule traceability UI. |

**Do not overread the marketing:** “ensure compliance,” “accurate zoning,” “best buildable solutions,” “every possible scenario,” and speed claims on product pages are vendor claims. We did not audit the solver, legal coverage or search completeness. In particular, a profile pass is not evidence that parking layout, all building-code clauses, land rights and permit approvals are satisfied.

## Generation and building types

T6 is unusually helpful because it explains the generator at a conceptual level. It describes hand-written rules for building types and a search that varies trusted presets. The essay distinguishes this from a neural model predicting a building from examples. It lists high-density multifamily/hotel arrangements such as tower, podium, wrap and courtyard/donut; lower-density garden apartments, townhomes and villas; industrial loading configurations; parking; office; retail; and manual massing for other cases. T1 currently markets multifamily, industrial, retail, single-family, data center, hotel and parking configurators.

This supports a procedural approach for our assignment without claiming TestFit's proprietary implementation details. A broad/lower block and a narrower/taller or stepped block can be generated deterministically from the supported envelope, then assessed. Importing a large model or adding image generation is not a prerequisite for useful concept alternatives.

The essay also describes C implementation and local Generate → Edit as historical engineering decisions. **This is not evidence that we must use C, or that TestFit itself satisfies the assignment's browser-runtime requirement.** We have not established the runtime or deployment architecture of every current TestFit product surface.

## Area arithmetic and scheme metrics

- **Spatial tabulation:** T5 describes layer order, shape style, space type and automatic tabulation. Overlapping geometry and voids are part of that model. It lists area, acreage, FAR, unit counts derived from size factors and net rentable area as live outputs. This is useful evidence for coupling the visual model to one quantity ledger.
- **Metric definitions:** T6 defines building efficiency in its example as unit area divided by gross building area. Its example gives 320 × 875 ft² = 280,000 ft² of units and an 82% efficiency threshold, implying gross building area no greater than approximately 341,500 ft². This explains that example; it is not a Thai statutory GFA definition.
- **Discrete counts:** the same example computes 320 × 1.73 = 553.6 parking stalls, requiring rounding to 554. This is a useful reminder to distinguish continuous design metrics from integer counts. We must derive Bangkok parking requirements independently.
- **Scheme comparison:** T1 includes NRSF, efficiency, unit/parking counts, FAR, height and coverage as decision variables. It also includes financial metrics, which are outside our core brief.

Our inference: maintain separate values for geometric gross area, the statutory counted floor area, footprint, qualifying open/permeable area and any estimated usable area. Sum actual floor polygons; never silently apply a TestFit metric definition to Bangkok law. A per-floor ledger and source-linked rules will make our much smaller tool easier to audit.

## Context, live interaction and exports

T1/T2 explicitly market existing 3D building context; T4 adds context buildings on 3D terrain. Public sources inspected here do not disclose a globally complete building-height source, Bangkok coverage, update cadence or precision. Context quality must be checked locally. US FEMA/SSURGO layers and the US/Canada parcel label in T8 are positive evidence of those datasets' scope, not evidence of worldwide zoning coverage.

T5 documents real-time parking updates while expanding/moving masses in 2D or 3D. Its release fixes include complex boundary/setback crashes, overly large setbacks, easements fully surrounded by sites, context clipping, stale shadows and amenities missing from lot coverage. These historical fixes are useful adversarial test ideas; they are not allegations that those bugs persist today.

T7 lists `.csv`, `.dxf`, `.glTF`, `.pdf` and `.skp`. DXF can use WGS84 geolocation or the file coordinate system/units; SketchUp exports can group buildings and stacked elements. Our initial useful export could be a small scheme report and floor-area CSV. Revit handoff, detailed BIM and a financial pro forma would consume time without resolving the brief's main accuracy risks.

## Concrete design lessons for our scope

1. **One control panel, one computed model.** Plot, frontage, building use and rule controls should drive the same geometry and area ledger that the checklist displays. Cancel or mark stale calculations when inputs change.
2. **Generate → inspect → edit.** Let users switch between two genuinely different concepts while retaining the shared parcel and legal assumptions. Regeneration must not silently change those assumptions.
3. **Separate spatial constraints, budgets and preferences.** Draw setbacks/height controls; show FAR/open-space budgets numerically; identify the binding constraint. Display a target floor area separately.
4. **Make comparison compact.** Show height, storeys, counted GFA, FAR, footprint, qualifying open area and check status side by side. Defer investment metrics because they are not required.
5. **Use a small explicit rule grammar.** The deterministic generator and evaluator should handle the supported zone/use family consistently. An LLM can help research or explain a sourced clause but should not invent the measured result.
6. **Treat unusable geometry as a result.** Test thin necks, nested exclusions, very large offsets, intersecting masses, height steps and empty solutions. Never force an attractive mass after the legal buildable set disappears.
7. **Keep provenance visible.** Imported data, verified legal values, user overrides and inferred context heights need distinct states. TestFit's data/profile separation is a useful pattern; our source citation and uncertainty behavior is our own required design work.

## What remains unknown

- Bangkok zoning/parcel/context availability and correctness; none is established by these sources.
- Exact handling of concave multipolygons, holes, disconnected offsets, road-boundary geometry and multiple frontages in the current solver.
- Full per-floor accounting, jurisdiction-specific area exclusions and clause-level explanations behind a scheme's pass/fail.
- Whether every profile constraint is enforced during generation, checked after generation, used as a search filter, or some combination.
- Current hardware performance, browser deployment possibilities, API access and offline behavior. No live app benchmark or functional test was performed.
- Current plan entitlements: T1 presents Site Intelligence as included with Site Solver, while T3 calls it an add-on. Treat commercial packaging as plan/version-dependent and confirm before procurement; it has no bearing on our own feature design.

These notes provide product patterns and implementation questions. They do not replace the Bangkok primary-law work or certify any product's legal compliance.
