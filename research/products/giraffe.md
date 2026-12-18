# Giraffe: source-backed product and implementation research

Researched 18 December 2026. Supporting research for the Bangkok feasibility assignment, not the candidate's submission one-pager. Read alongside [regulatory geometry](../problem-and-regulatory-geometry.md), [building types](../building-types.md), and [site data](../construction-and-site-data.md).

## Why it is relevant

Giraffe provides unusually useful documentation for the chain we need: a site boundary, sourced controls, a developable footprint, a 3D envelope, generated building usages, and live area reporting. It also documents the failure states between those steps. The transferable reference is its separation of spatial geometry, numeric capacity, source confidence, and design assumptions.

**Jurisdiction boundary:** the current Site Intelligence overview explicitly says it researches sites in the **United States** [G1]. The broader modeling platform and configurable Envelope flow are separate capabilities. Neither a configurable geometry tool nor the ability to display Bangkok on a map establishes Bangkok regulatory coverage.

## Source register

All eight pages below are official Giraffe Knowledgebase articles, read through Exa fetch on 18 December 2026. Short quotations preserve the critical wording. Dates stated by the articles are included where concrete; relative labels such as “updated this week” are not treated as precise publication dates.

| ID | Source and date shown | Evidence snippet | Why it matters |
|---|---|---|---|
| G1 | [Site Intelligence Overview](https://help.giraffe.build/en/articles/18231894-site-intelligence-overview), relative update label | “Site Intelligence researches sites in the United States.” | Establishes coverage and separates research from geometric editing. |
| G2 | [Zoning in Site Intelligence](https://help.giraffe.build/en/articles/18231902-zoning-in-site-intelligence), relative update label | “Only the setbacks and max height change the envelope's shape.” | Prevents conflating FAR with a spatial envelope. |
| G3 | [Envelope](https://help.giraffe.build/en/articles/12551802-envelope), 20 October 2026 | “The floors will honor setbacks and slopes.” | Documents the advanced polygon envelope and usage-fill workflow. |
| G4 | [Developable Area and Constraints](https://help.giraffe.build/en/articles/18231897-developable-area-and-constraints), relative update label | “Where two constraints overlap, the overlap only comes off once.” | Establishes correct constraint-area accounting and a useful explanation UI. |
| G5 | [Troubleshooting Site Intelligence](https://help.giraffe.build/en/articles/18231905-troubleshooting-site-intelligence), relative update label | “The boundary changed after the site was researched.” | Documents stale results, missing layers, incomplete inputs, and empty envelopes. |
| G6 | [Building Area Values](https://help.giraffe.build/en/articles/12314079-building-area-values), 3 November 2026 | GFA is calculated as “`area` * `levels` * `efficiency`.” | Reveals product-specific area semantics that cannot be copied into Thai law. |
| G7 | [Giraffe Glossary](https://help.giraffe.build/en/articles/18179808-giraffe-glossary), no precise date captured | “The 3D Buildings layer shows existing buildings from OpenStreetMap as 3D context.” | Covers context, scenarios, usages, and model-linked reporting. |
| G8 | [Uploading 3D Models](https://help.giraffe.build/en/articles/12533219-uploading-3d-models), fetch metadata dated 1 December 2026 | “GLTF/GLB imports in Giraffe are not editable.” | Distinguishes visual context from analytically meaningful model geometry. |

## 1. Workflow and provenance

Documented behavior [G1, G2]:

1. Draw the project boundary, including every parcel intended for assembly.
2. Site Intelligence can initiate research the first time a project receives a boundary, subject to credits. Nine agents cover site/developable area, zoning, utilities, environmental issues, flood/wetlands/terrain, access/transit, incentives, historic/overlays, and the zoning ordinance.
3. The result is a saved site story with findings, sources, confidence, a summary, and a Developable Area layer. PDF download is documented.
4. The zoning ordinance agent can populate setbacks when it finds and checks all three values. It guesses front/side/rear edge roles, which the user can inspect and change.
5. A first-pass board compares garden, wrap, and townhome yield against researched zoning limits. The Multifamily app can lay out products on the Developable Area layer.

The useful pattern is more specific than “AI researches zoning.” Each found value can expose the **page and sentence** it came from, or **Unclear / Not found with a reason** [G2]. Research does not overwrite a manually entered value, and does not re-enable zoning after the user removes it. If all three setbacks cannot be quoted, the product offers partial findings rather than silently completing the missing controls.

**Our inference:** represent each Bangkok control as a value plus units, applicability, legal source/clause, evidence status, and any user override. Preserve the researched value separately from an override so the difference stays reviewable. The assignment does not require an autonomous research agent inside the shipped tool; curated, verified rules for one zone can support the same transparent interaction.

## 2. Two envelope mechanisms, with different scope

### Site Intelligence zoning envelope

The simpler setup records front, side, and rear setbacks, plus optional maximum height, stories, FAR, lot coverage, and density [G2]. **Only setbacks and maximum height shape this envelope.** Other caps are recorded and carried into the design; the documentation does not say that setting FAR automatically cuts the envelope into a uniquely valid building.

Edges are labeled F/S/R, can be selected in groups, and can be inspected on the map. Corner editing can split or join edges. Changing setbacks updates net area, the yield board, and the displayed Developable Area without rerunning research or consuming research credits. An envelope still being computed produces a visible “Updating” state.

### Advanced Envelope flow

The generative Envelope operation accepts a polygon feature plus an Envelope Transform settings object [G3]. It has separate outputs for:

- The 3D envelope.
- The initial setback footprint.
- Usage-fill geometries.

The settings support named edge conditions, maximum height, multiple height/inset points, stepped controls, and angled setbacks. A user can create more edge-condition groups beyond front/rear/side and split a polygon edge when different conditions apply to its segments. The setback footprint output represents the **initial** inset; upper stepbacks appear in the 3D envelope output.

The height/inset editor exposes a useful small section diagram: height on the vertical axis and distance inward from the edge on the horizontal axis. Exact numeric editing accompanies dragging points. JSON settings use **meters, square meters, and cubic meters**, even when the interface displays different project units. A Transform node must be connected to control these values; otherwise the operation uses built-in defaults.

Usage fills specify a use mix, each use's floor-to-floor height, and minimum/maximum area overrides. The leftmost usage becomes the bottom usage in the stack. The documentation says generated floors honor setbacks and slopes and count toward site coverage and area totals. Missing floor-to-floor information is an explicit error [G3].

**Our inference:** a height-dependent cross-section or equivalent half-space/polygon method suits Bangkok's road-height relationship better than a single extrusion. The editor is a useful explanatory reference, but Giraffe's closed implementation does not prove a particular polygon-offset algorithm, precision, or support for every concave/disconnected case. Its defaults are examples, not Thai legal controls.

## 3. Geometry exclusions and numeric capacity are distinct

The Developable Area subtracts applicable constraint geometry, with overlaps counted only once [G4]. Its accounting table starts with site area, lists constraint deductions, adds back overlap, and ends with net developable area and percentage. Users can buffer constraints and toggle whether they count; the map and totals update immediately.

The distinction between informative and exclusionary layers is explicit: historic districts and some overlays can be findings without subtracting land automatically. Research findings with unconfirmed source quotations start unticked. Zoning setbacks count only when their envelope is ready. A site with no remaining land gets no Developable Area, rather than a fallback rectangle.

**Our implementation lessons:**

- Subtract the union of excluded regions rather than adding each excluded area's size independently.
- Explain which rule removed which part of the parcel, and distinguish overlapping deductions.
- Do not treat every overlay as a total building prohibition.
- Keep the permitted spatial envelope separate from FAR/open-space budgets and candidate geometry.
- If we offer rule toggles for explanation, label the resulting model hypothetical and retain the real-rule checklist. Toggling a law off cannot make the real proposal compliant. This last policy is our recommendation, not a documented Giraffe compliance guarantee.

## 4. Area accounting: useful structure, nontransferable legal definitions

Giraffe documents these calculations for building sections [G6]:

| Metric | Documented calculation/condition | Implication for our tool |
|---|---|---|
| GBA | Footprint `area × levels`, for Building/Dwelling/Basement usages with Levels and Floor to Floor | Count actual floor geometry; use this shortcut only for repeated equal plates. |
| GFA / net area | `area × levels × efficiency` | This is a configurable product convention, not an established Bangkok statutory definition. |
| Saleable area / NRA | `area × levels × sellEfficiency` | Keep saleable estimates separate from legal counted area. |
| Generic height-only mass | No building-area contribution when Height is used instead of Levels/Floor to Floor | A visible 3D mass alone does not establish counted floor area. |
| Imported/generic 3D, landscape, paving, roads | Not included in GBA | Context must not inflate proposal metrics. |

The glossary states that Urban uses GFA for FAR unless the user selects GBA or NSA, and metric projects call the ratio FSR [G7]. Site area normally follows the project boundary but can be manually overridden. These are configurable analysis choices, not universal legal identities.

**Our inference:** use separate fields for geometric gross area, statutory counted area, footprint, qualifying open space, permeable area, and estimated saleable area. Tie the Thai FAR numerator and denominator to verified legal definitions. Show per-floor arithmetic so stepped plates reconcile with the model. Do not equate a tunable efficiency factor with a legally supported exclusion.

## 5. Live updates have a boundary

Giraffe distinguishes cheap local recomputation from paid research [G1, G2, G4, G5]:

- Setback and constraint edits update developable geometry and associated numbers immediately.
- Flows rerun when the source shape changes, according to the glossary [G7].
- A changed project boundary can leave the **saved site research stale**. The user must explicitly re-run research.
- Failed or stopped research does not automatically retry because it consumes credits.

This matters for our brief: “everything updates at once” requires geometry and supported-rule results to refer to the current input revision. Copying a persisted research story without a stale marker would violate the intended interaction. Our one-zone static rules can avoid expensive research on each edit, while invalidating zone coverage, road matches, geometry, and checks deterministically.

Useful documented error states [G5] include:

- No site boundary.
- Missing front/side/rear setbacks.
- Edges without roles.
- Setbacks leaving no buildable area.
- Envelope out of date or unable to build, with a reason.
- Constraint layer not checked because its server failed.
- Net area still including setback land while the envelope is not ready.
- Missing elevation coverage or a site too large to measure.

**Our inference:** an unread layer is unknown, not a pass. Invalidate old green results as soon as inputs change; report incomplete coverage explicitly. Giraffe documents not deducting unchecked layers, so its displayed net area may remain optimistic while the missing-data warning is active.

## 6. Real context, presentation, and scenarios

Giraffe's glossary documents an OpenStreetMap 3D Buildings layer, real-scale 2D/3D maps, external parcel/zoning data layers, and scenarios within one project [G7]. Urban provides standard metrics updated as users draw; Analytics provides custom model-linked formulas, filters, grouping, and roll-ups. This supports a useful separation between shared site context and alternative proposals.

For custom surrounding models, Giraffe accepts GLTF/GLB. Its documented upload limit is under 10 MB per model; imported models are visual context rather than editable building sections [G8]. Origin/basepoint and meter-scale handling are essential: a BIM model with a remote origin can appear far from its placed map point. The help explicitly recommends simplifying geometry and removing interiors or unnecessary ground planes.

**Our inference:** lightweight extruded footprints are a good first choice for Bangkok context. Keep surrounding buildings on a separate non-counted layer, attach height provenance, and use simple masses for generated alternatives. A contextual model should not be mistaken for measured geometry or a detailed construction proposal. Giraffe's file limit is a product-specific number, not a performance target for our app.

## Highest-value adaptations for the 48-hour build

1. **Source-linked rule cards:** current value, units, source clause, applicability, evidence status, override indicator.
2. **Visible edge roles and reference geometry:** select the frontage on the map; show road boundary/centerline separately. Giraffe's front/side/rear selection is a UI reference, while Bangkok's legal measurement basis must come from our research.
3. **Separate envelope, budget, and design:** show allowed spatial volume alongside FAR/open-space headroom and each option's independently computed checks.
4. **Height/inset explanation:** use a small section or highlighted cut to explain why a setback/road-height rule changes the allowed shape.
5. **Constraint-area ledger:** show deductions and overlap correctly, including a clear empty-site state.
6. **Per-floor metrics and separate context:** only proposed floor plates contribute to counted area; keep saleable estimates labeled.
7. **Revision-aware results:** stale, computing, needs-data, infeasible, and unsupported states prevent misleading retained passes.

Avoid spending this assignment on nine research agents, a general visual flow editor, extensive financial modeling, or arbitrary global zoning coverage. These are observations about scope suitability, not shortcomings of Giraffe.

## What this research does not establish

- No signed-in application or interactive demo was exercised; these are official documented behaviors, not independently measured results.
- No Bangkok support is established. Site Intelligence's documented US scope is explicit.
- No numerical robustness guarantee was found for arbitrary concave polygons, thin necks, split offset components, or near-degenerate geometry.
- No frame-rate or recomputation benchmark was verified.
- Advanced usage fills being inside an envelope does not by itself establish compliance with every legal FAR, parking, fire-access, or open-space definition.
- OSM context is documented, but Bangkok neighborhood completeness and height accuracy were not tested here.
- Source access used Exa fetch; a direct HTTP fetch of the help pages returned 403. No authenticated or private documentation was accessed. The fetched Glossary was long/truncated after later sections; only the visible area, geometry, flow, map, and scenario definitions support these notes.

Open follow-up questions, if we evaluate the product itself: how it handles split/vanished insets; whether all candidate checks are independent of generation; how irregular stepped plates contribute to its section-based area ledger; and how manual site-area overrides are reconciled with geometric site coverage.
