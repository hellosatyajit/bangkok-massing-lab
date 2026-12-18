# Product references and implementation lessons

Research added 18 December 2026 for the [Bangkok assignment](../../ASSIGNMENT.md). Four delegated agents researched official product/help sources; the parent inspected the Forma Zoning Check repository. These notes enrich the implementation research and do not author the candidate's submission one-pager.

## Detailed notes

| Reference | Most useful evidence | Read for |
|---|---|---|
| [Archistar](archistar.md) | Official Property Platform feature table and Autodesk extension usage help | Site-to-concept workflow, use-dependent rules, estimated inputs, choosing/publishing alternatives |
| [Giraffe](giraffe.md) | Eight official knowledgebase articles | Per-edge height/setback controls, source quotations, overlap accounting, area definitions and stale research |
| [TestFit](testfit.md) | Official product/integration pages, technical explanation and historical releases | Procedural typologies, editable zoning profiles, generated-scheme checks, comparison and adversarial geometry cases |
| [Gridics ZoneIQ](gridics-zoneiq.md) | Official product/help pages and sample report | By-right capacity, parcel assemblages, use permissions, scenario assumptions and calibrated-market scope |
| [Forma Zoning Check](forma-zoning-check.md) | MIT-licensed repository, pinned code and documentation | Domain modules, polygon insets, actual/limit/margin reports, incomplete states, implementation limitations |

Each memo has a source register, evidence snippets or code observations, transferable lessons, and unresolved questions. Vendor statements establish documented or advertised behavior; they do not independently establish correctness. No authenticated product walkthrough, laptop performance benchmark, Thai legal audit or remote-repository test run was performed in this pass.

## Decisions the evidence supports

These are our recommendations, not commitments already implemented in the application.

### 1. Maintain three distinct results

**Spatial envelope:** the space allowed by supported setbacks and height controls. **Area budget:** FAR, footprint/open-space and other quantities that constrain occupation of that space. **Candidate design:** actual floor plates placed inside the envelope and checked against the budgets.

Giraffe explicitly limits its simple envelope's shape controls to setbacks and height; other caps travel with the design. Forma Zoning Check explicitly leaves an over-coverage footprint unchanged and warns that the shape must shrink. This is direct evidence that visualizing the envelope does not itself solve the design. See Giraffe G2–G4 and Forma F3/F6.

For Bangkok, keep the spatial road-height relation separate from FAR and OSR. Generate and evaluate two candidates with their own real floor polygons. A candidate can leave unused space inside the envelope because its floor-area budget is exhausted.

### 2. Build a small procedural generator

TestFit's founder describes procedural building types and parameter search; Archistar's help exposes building-type selection and generation parameters. Useful alternatives do not require neural 3D generation. See TestFit T6 and Archistar A2.

Start with a broader/lower arrangement and a narrower/taller or stepped arrangement where the supported rules permit them. On small or awkward plots, choose forms that actually fit; report infeasibility when two valid alternatives cannot exist. Do not add many labels whose generated geometry is identical.

### 3. Explain both evidence and arithmetic

Giraffe's zoning research can show the page and sentence behind a value, or explain why it is unclear/not found. Forma Zoning Check shows value, limit, margin and missing-data actions. Combine these patterns in a rule card:

`rule → applicability → source clause/version → measured value → limit → margin → result → assumptions`

Keep verified law, source-derived site facts, inferred context, design assumptions and user overrides distinct. An overridden road width should not acquire the confidence of an official survey simply because it is numeric.

### 4. Use our own legal area definitions

Giraffe documents a configurable GFA convention using efficiency; TestFit discusses gross area, unit area and rentable area; Forma sums actual plates when available but estimates from footprint × floors otherwise. These are useful accounting patterns, not interchangeable statutory definitions. See Giraffe G6/G7, TestFit T5/T6 and Forma F6.

Maintain a per-floor ledger and separate physical area, Thai statutory counted area, footprint, qualifying open space, permeable area and estimated saleable area. Tie every displayed total to the model and applicable local definition. Keep context buildings out of proposal totals.

### 5. Make uncertainty and stale results visible

Giraffe distinguishes local geometry updates from saved research that can become stale after a boundary change. Forma preserves known failure even when other measurements are incomplete. See Giraffe G1/G5 and Forma F6/F7.

On every input edit, mark the prior result stale or replace it atomically with a complete new revision. Use pass/fail for supported known checks, with separate needs-data, not-applicable and unsupported states. Missing geometry must not become zero area; a failed layer fetch must not become evidence of no restriction.

### 6. Treat the real site as data with provenance

Archistar documents commercial Australian context sources, Giraffe documents OSM context and visual-only imports, and TestFit documents region-specific parcel and environmental integrations. This reinforces the need to test and attribute our selected Bangkok neighborhood rather than assuming worldwide coverage. See Archistar A1, Giraffe G7/G8 and TestFit T2/T8.

Keep the original road/parcel geometry and measurement meaning. Display inferred neighboring heights honestly. Favor lightweight footprint extrusions over detailed imported models unless more detail changes the developer's decision.

### 7. Preserve a useful client handoff

Archistar, TestFit and Gridics all document report/handoff workflows; Forma exposes CSV values and sources. For our scope, a report or share view should preserve parcel, frontage, building use, rule version, assumptions, candidate metrics, checks and unresolved conditions. Financial underwriting and detailed BIM export are secondary to the assignment's geometry and legal-accounting requirements.

## Validation cases suggested by the research

These cases are our test recommendations, not claims that current commercial products fail them:

- Concave parcel, thin neck, split inset and completely vanished buildable area.
- Reversed winding, repeated points, invalid self-intersection and boundary edits that change edge identities.
- Courtyard holes preserved in both area calculations and mesh triangulation.
- Overlapping exclusions subtracted once, overlapping footprints counted once for coverage.
- Height-dependent setbacks and the road-height plane applied at the correct elevations.
- A design inside the spatial envelope that exceeds FAR, coverage or qualifying-open-space limits.
- A changed parcel or road width with no stale pass or old model surviving beside new inputs.
- Missing context heights, missing legal road width and unavailable geometry producing explicit uncertainty.
- Known failure retained when another check is incomplete.
- Exact totals for stepped floor plates and conservative, visible rounding policies.

The reference implementations do not remove our need to establish the exact Bangkok subzone, current legal instruments, road references and area definitions. Continue to use the [main research index](../README.md) for those verification gates.

## Scope boundaries

- Archistar's Australian Property Platform, globally available Forma generator, and AI PreCheck are distinct offerings.
- Giraffe's Site Intelligence explicitly researches US sites; generic geometry capability does not establish Thai rules.
- TestFit's cited parcel/data integrations have regional scope; Bangkok support was not established.
- Gridics ZoneIQ advertises selected calibrated cities, not arbitrary global coverage.
- Forma Zoning Check is an extension with foreign reference presets, not a standalone Bangkok solution.

The actionable outcome is a clearer architecture and more testable user experience for our one-zone tool, not a claim that any reference supplies its legal engine unchanged.
