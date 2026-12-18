# Archistar: product and implementation research

Researched 18 December 2026. Supporting research for the [Bangkok assignment](../../ASSIGNMENT.md), not the candidate's submission write-up. Sources below were read through Exa search/fetch; no authenticated product session or performance test was run.

## Why this product matters

Archistar is a close commercial reference for the complete sequence of **site research → planning constraints → feasibility → alternative 3D concepts → client report**. Its public material provides stronger evidence for the workflow and available controls than for the internal geometry algorithm or legal completeness. The most useful detailed source is the official Autodesk-hosted extension help, rather than promotional claims about “compliant” designs.

Three products should remain distinct:

- **Property Platform:** Australian property research, planning information, feasibility and generative concepts. The official page explicitly states Australian coverage [A1].
- **Archistar 3D Generative Design extension for Autodesk Forma:** offers the generator outside Australia, accepts site limits and presets/custom parameters, and publishes selected designs into Forma [A2–A4]. Global generator availability does **not** establish a global legal-rules database or Bangkok compliance.
- **AI PreCheck:** the separate plan-review product, described as operating in Australia, Canada and the United States [A1, A4]. Its permitting partnerships must not be presented as coverage of the Property Platform's generator.

## Source register

All sources accessed **2026-12-18**. “Documented” means the vendor or official distribution page describes the feature, not that we independently verified it.

| ID | Primary page and evidence | Evidence type / qualification |
|---|---|---|
| A1 | [Property Platform](https://www.archistar.ai/property-platform/): “yield, GFA, and site coverage for every option”; feature table separates “Basic planning rules” from “Advanced planning rules per building type.” | Current product page and detailed feature table; feature claims, not a technical specification. |
| A2 | [Autodesk App Store: Archistar help](https://apps.autodesk.com/SPCMKR/en/Detail/HelpDoc?appId=7234144517857392249&appLang=en&os=Web): “Create Site Limit(s)”; choose a preset or parameters such as “building height, setbacks, and density”; “Publish to Create Forma Buildings.” | Concrete step-by-step usage instructions. The page lists version 1.14.18 as an initial release; not evidence that it is the latest installed version. |
| A3 | [Autodesk Marketplace: Archistar](https://marketplace.autodesk.com/apps/9e224400-a48c-4236-a969-945c9f19a489): “Customisable Design Rules”; parameters include zoning, setbacks, building heights and environmental constraints. | Official distribution listing with broad capability claims. |
| A4 | [Archistar 3D Generative Design with Autodesk Forma](https://www.archistar.ai/blog/archistar-3d-generative-design/): “outside of Australia” through the Forma add-on; apply templates; publish options as Forma buildings; transition to Revit. | Vendor integration explanation, published September 14, 2025 and displayed as updated March 18, 2026. Claims of city compliance are not independently established. |
| A5 | [Training & Help](https://www.archistar.ai/training/): in-platform tours require login; recommended browsers are Chrome and Firefox; alternative browsers may have performance issues. | Public help/FAQ. It uses older plan names than A1, so do not use it to establish current pricing or entitlements. |
| A6 | [How Do I Figure Out the Floor Space Ratio for My Property?](https://www.archistar.ai/blog/figure-out-the-floor-space-ratio-for-my-property/): “the inclusion and exclusion of areas ... complicates things”; exclusions vary by state/council. | Vendor educational article, June 16, 2023, displayed as updated December 31, 2025. Australian context, not Thai law or proof of the engine's area accounting. |
| A7 | [New design/drawing tools announcement](https://www.archistar.ai/blog/archistar-unveils-new-design-tools-to-take-home-builders-into-new-era-of-property-development/): draw/edit shapes, view surrounding context, export to Rhino, include compliance details in a due-diligence report. | Historical December 2020 announcement. Useful design precedent; exact present-day UI and export format remain unverified. |

## Documented workflow and inputs

### Property Platform

A1 describes selecting an address or dropping a pin to see a site summary with zoning, setbacks, overlays and risk. It then offers a feasibility calculator, generated options, and a due-diligence report. Its feature table includes:

- **Site inputs/context:** site measurement, a distance/area tool, zoning, terrain, 10 m contours, higher-detail 1 m contours on certain plans, imagery and known easements.
- **Use permissions:** permitted without consent, permitted with consent, or not permitted. These are richer states than a single generic buildability score.
- **Two rule layers:** site-wide planning rules and advanced rules dependent on building type.
- **Estimated outputs:** street frontage and dwelling count are explicitly described as estimates. This is a useful precedent for distinguishing inferred data from verified measurements.
- **Concept types:** duplexes, terraces, townhouses, subdivisions, apartments/condominiums, commercial and mixed use. The page's headline says “10+” types, while the exposed feature table groups them into broader families; do not treat the headline as a published exhaustive taxonomy.

The public material does not specify the standalone platform's arbitrary-polygon drawing limits, treatment of holes/self-intersections, classification of front/side/rear edges, or recalculation behavior while dragging a boundary.

### Forma extension: a concrete interaction sequence

The help page [A2] documents this sequence:

1. Create an Archistar account, add the extension to a Forma project and sign in.
2. Draw or define site limits in the Forma proposal. The extension detects those limits.
3. Select which site limit to use.
4. Choose townhouses, apartments, commercial or mixed-use buildings.
5. Select a preset or customize parameters such as height, setbacks and density.
6. Press **Generate** to obtain multiple designs.
7. Browse options, then **Save** the preferred option to the proposal.
8. **Publish** converts it into Forma buildings for further work.

This is evidence of an explicit generation/selection workflow. It is **not evidence of our assignment's required continuous regeneration on every input edit**. A3 advertises real-time feedback inside Forma, but gives no edit latency or invalidation specification.

## Rules, envelopes and area accounting

| Topic | What the sources support | What remains unverified |
|---|---|---|
| Zoning and building use | Government zoning visualization; permitted/conditional/prohibited use information; site-wide and type-dependent rules [A1]. | Clause-level provenance UI, rule effective dates, amendment reconciliation and coverage completeness. |
| Setbacks, height and density | Customizable generator inputs [A2–A3]; maximum-height visualization in the Property Platform [A1]. | Exact parcel-offset algorithm, concave/split envelopes, road-width height planes, stepped setbacks and corner-lot logic. |
| Design alternatives | Multiple designs from one selected site/preset; templates and selection before publishing [A2, A4]. | Guarantees of diversity, number of valid options on constrained sites, behavior when no option fits. |
| Floor areas and yield | GFA, yield and site coverage are advertised for each option [A1]. | Whether output is computed from every displayed floor polygon; deductions, podium/basement accounting and independent checks. |
| Compliance | “Code-aware” or “compliant” concept claims [A1, A3–A4]; historical downloadable compliance details [A7]. | A current rule-by-rule pass/fail/missing-data checklist, actual/limit/margin fields, and which rules were independently checked. |

A6 explains that FSR relates countable floor area to site area and that counting exclusions differ by jurisdiction. Its examples mention Australian treatment of circulation, parking and balconies. **Do not copy those exclusions into Bangkok rules.** The transferable lesson is to model statutory countable area separately from total physical floor area and estimated saleable area, then cite the applicable local definition. A6 is educational prose, not documentation of Archistar's actual computation.

## Real site, environmental analysis and presentation

- A1 explicitly describes **existing 3D building massings powered by PSMA**, plus terrain and imagery. A1 also identifies Nearmap for higher-resolution imagery. These are commercial Australian data integrations, not ready-to-use Bangkok sources.
- Zoning, flood, bushfire, heritage, known easements and environmental overlays appear as separate map/data layers [A1]. Layered site constraints are a useful interface pattern; these specific Australian overlays should not be transplanted mechanically.
- A1 advertises sunlight, ventilation and overshadowing analysis. A4 describes sunlight, wind and noise insights when combined with Forma. Do not attribute every Forma analysis to Archistar's own engine.
- A7 describes viewing drawn or generated proposals in their surrounding context, including solar access and ground shadows. Its age means it establishes a design precedent, not current interaction details.
- No retrieved source establishes scene-size limits, data recency per building, height-confidence labels or measured performance on a normal laptop. A5's browser recommendation is a support statement, not a benchmark.

## Exports and handoff

- A1 says due-diligence PDF reports include site data and any AI designs or feasibilities conducted on that site; it also advertises branded reports and CAD export.
- A7 specifically names Rhino export, but is historical. Current exact CAD formats, preservation of georeferencing, per-storey attributes and legal-source metadata were not established.
- A2 distinguishes saving an option from publishing it as editable Forma buildings. A4 describes further handoff from Forma to Revit. This preserves a useful separation between generated candidates and a selected proposal.
- Pricing/entitlements are not a project requirement. A1 distinguishes research/site-size limits from an unlimited site-size allowance for generative design; these should not be conflated into an engine geometry limit.

## Lessons for our 48-hour Bangkok tool

The following are **our proposed implementation decisions**, informed by the sources, not documented Archistar internals.

1. **Keep the workflow legible:** site and frontage → applicable rules → allowed space → two alternatives → selected concept and checks. Archistar demonstrates the value of a continuous decision journey even where the individual generator uses a button [A1–A2]. Our brief still requires live updates.
2. **Separate site facts from proposed design facts.** Zone, road source and applicable overlays belong to the site; floor count, height, floor plates and use belong to the candidate. Site-wide versus type-specific rule organization in A1 supports this separation.
3. **Make estimates visibly different from authoritative inputs.** Label inferred surrounding-building heights and user-entered road width, and retain their source. A1's “estimated street frontage” and “estimated dwellings” demonstrate that useful tools can expose uncertainty without hiding the result.
4. **Show the same compact metrics for every option:** total physical floor area, statutory countable area/FAR, footprint, qualifying open area, height and storeys. A1's yield/GFA/coverage summary is a starting point; our Thai definitions and per-floor ledger must supply the accuracy.
5. **Keep selected and generated options distinct.** A2's browse → save → publish workflow suggests a stable selected option and a comparable candidate set. If inputs change, invalidate/recompute metrics and checklist together so a stale pass never remains beside new geometry.
6. **Use two meaningful typologies before adding dozens.** The source confirms the value of type-specific generators; it does not show that a large library is necessary. A broad low-rise block and a taller/narrower or stepped option can serve the assignment if both are independently evaluated.
7. **Offer traceable reporting after core correctness.** A1's PDF handoff suggests a useful client deliverable. For our scope, a concise export/share view should retain the rule-set version, site/frontage assumptions, metrics and unresolved conditions. A photorealistic render is lower priority than a reproducible result.

## What these sources do not let us claim

- Archistar automatically retrieves current Bangkok/Thai regulations or verifies Thai legal compliance.
- Its user-facing “compliant” marketing language proves exhaustive checks, permit approval, or an independent validator.
- The product handles every arbitrary polygon, multipolygon or boundary edit correctly.
- An exact 3D legal envelope, including Thailand's road-height relation, is implemented by the same mechanism as our proposed engine.
- GFA displayed on a concept has been audited against its rendered geometry or statutory exclusions.
- Browser interactivity meets a specific latency or laptop performance target.

To go further, an authenticated walkthrough or technical documentation would need to establish these behaviors. For this research pass, the concrete lessons are the workflow, layered rule inputs, option metrics, clear estimates and report handoff. Bangkok law and computational correctness remain grounded in our separate [regulatory geometry notes](../problem-and-regulatory-geometry.md), [building-class notes](../building-types.md) and [site-data research](../construction-and-site-data.md).
