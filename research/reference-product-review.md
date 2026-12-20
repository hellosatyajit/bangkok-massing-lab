# Reference product review and assignment alignment

19 December 2026. Product and engineering recommendations based on the seven supplied screenshots, sampled frames from the [Giraffe reel](https://www.giraffe.build/heroreel.mp4), the current working tree, and [ASSIGNMENT.md](../ASSIGNMENT.md). This is supporting analysis, not the candidate-authored submission one-pager. No application changes were made for this review.

## Recommendation

Build a focused Bangkok feasibility workspace: draw a site, identify frontage and use, inspect its rule-driven 3D envelope, and compare two evaluated concepts. Borrow the references' visual hierarchy, contextual modeling and immediate feedback. Keep the release to the researched R5 use profiles.

The current foundation is useful: arbitrary simple plot drawing, editable footprints, separate residential/office rules, metric area calculations, live scenario evaluation, sources, stale-evidence handling, persistence and JSON export. The main deficiencies are a flat envelope, incomplete spatial rule modeling, a default example with a known failing alternative, sparse surrounding buildings, and results buried below inputs.

## What to borrow from each reference

| Reference, in attachment order | Keep or add | Leave out of this release |
|---|---|---|
| 1–2: zoning data/building controls, translucent masses, right metrics panel | Separate sourced rules from editable design inputs; show plot and frontage; keep proposal metrics visible beside the model; link each control to its source | Subscription/help banners, oversized icon rails, numerous environmental tools, editable legal limits presented as ordinary design controls, a mandatory Generate button after every change |
| 3: four sites with colored plans and roads | Clear 2D footprint view, coherent legend, recognizable roads; compare alternatives for the same site | Multi-parcel masterplanning, road design, detailed apartment layouts and parking-space layout generation |
| 4: transparent volumes around a detailed building | Distinguish the constraint volume from the proposal, with selectable layers and consistent colors | Facade modeling, balconies, detailed trees/cars and ornamental geometry |
| 5: blue proposal within neutral city massing | The strongest visual precedent: actual nearby building footprints, neutral context, a clearly highlighted proposal and a useful oblique camera | A citywide digital twin or decorative imported buildings without site provenance |
| 6–7: ZoneIQ use sliders, allowances, notifications and summary | Live numeric inputs; used/allowed/remaining capacity; readable alerts tied to the active concept; explicit area accounting | Hotel/retail/mixed-use programs, calibration modules, municipal plan review, accounts and submission workflows |
| Giraffe reel, sampled at five-second intervals | Smooth transitions between plan and 3D, direct geometry editing, model-linked controls and a concise report | Broad parcel search, chatbot/financial appraisal, facade detail and an autonomous research/report platform |

Screenshots and sampled promotional frames demonstrate presentation patterns. They do not prove competitor solver correctness, update latency, or Bangkok regulatory coverage. Existing [Giraffe](products/giraffe.md) and [ZoneIQ](products/gridics-zoneiq.md) research provides the separately sourced product descriptions.

## Assignment gaps, in implementation order

### 1. A real 3D envelope and visible effects of rules

**Current:** `src/main.ts` renders `envelope-fill` as a flat fill. Only the selected concept has a fill-extrusion. `edgeEnvelope()` applies an assumed frontage strip and a uniform clearance on other edges. Roadside height, openings and other legal geometry remain conditional checks.

**Add:** a translucent 3D scenario envelope derived from the actual polygon and supported spatial controls. For an explicitly supported straight-frontage case, model near/opposite road boundaries and the researched pointwise road-height constraint after confirming applicability. Use elevation slices or equivalent geometry so the upper boundary can slope or step. Preserve concavity and disconnected allowable pieces. Keep unsupported corner/multiple-road conditions visible.

**Do not substitute:** extruding everything to 23 m. That is the product's high-rise scope threshold, not a universal R5 permitted height. Likewise, FAR is a total floor-area budget, not a unique spatial volume. FAR, open-area and planting controls should affect candidate generation and their own metrics/ground overlays; they should not be illustrated as arbitrary height cuts.

**Acceptance:** changing frontage/road assumptions visibly changes the supported envelope; a candidate is checked against all its occupied elevations; selecting a rule highlights the affected geometry or budget. Unknown site data stays explicitly assumed. Source basis: [regulatory geometry](problem-and-regulatory-geometry.md) and [legal validation](legal-validation.md).

### 2. Two fitting concepts as the primary experience

**Current:** the seven-corner demo generates two footprints inside the scenario inset, but its larger office fails office eligibility at the initial 5 m road. `src/demo.test.ts` intentionally asserts that failure. Ground/open-area inputs are also initially unknown. `generate()` does not solve every check returned by `evaluateScenario()`.

**Add:** a primary example where both distinct concepts pass the supported numerical/geometric rules under plainly stated, internally consistent scenario inputs. Make generation respect the selected use, known road eligibility, floor-area and open-space constraints. Preserve legal unknowns separately. Retain the current narrow-road office case as a named failure example.

Show both options' floor area, floors, height, footprint, FAR usage and pass/fail/unknown counts together. A/B switching must preserve the camera. A known-failing option must never be labeled as fitting merely because its footprint fits.

**Acceptance:** the primary example has two independently evaluated options with no known supported-rule failures. Narrow/empty plots explain why two alternatives cannot fit; they do not fabricate a second pass. Edited failing concepts remain visible and correctly marked. A broad/lower versus narrow/taller pair is sufficient initially; courtyard and podium/tower generation are optional later work.

### 3. Actual surrounding buildings at the working zoom

**Current:** the retained [live-map result](sources/representative-plot/real-map-results.json) recorded **0 building features and 3 road features** at the close demo view, versus **2 buildings and 23 roads** farther out. These are a previous run's visible-feature counts, not a new coverage survey. The current map styling cannot create footprints that the source lacks.

**Add:** reliable immediate-neighbor context using a suitable licensed dataset or a small attributed local context extract. If footprints must be traced, establish reuse rights, describe the method and label any estimated heights. Alternatively, choose a better-covered representative site within the researched scope. Confirm the street/site relationship at both working and neighborhood zooms.

**Acceptance:** recognizable nearby real buildings and roads surround the proposal in the default view. A visible coverage warning remains for absent data. Random context blocks and count badges alone do not meet this requirement. A deed/ownership lookup is not required by the brief.

### 4. A workspace that exposes the answer

**Current:** a 410 px scrolling sidebar holds introduction, site, assumptions, capacity, concepts, design quantities, checks, evidence and sources. The first screen gives considerable space to explanation; the concept comparison and checklist are far below it.

**Add:** a compact header, a roughly 280–320 px input panel, a large center map, and a collapsible roughly 300–340 px results inspector on wide displays. Collapse the inspector to a drawer on laptop widths where three columns would squeeze the map. On mobile, use a map with tabbed/bottom-sheet controls.

- Header: product/site name, R5 scope badge, saved status and Export.
- Left: Site / Building / Assumptions tabs; plot tools, frontage, road width, use and active design parameters.
- Center: parcel, selected frontage/road guides, translucent envelope and solid concept; neutral existing buildings; 2D/3D, fit-site and context/envelope visibility controls.
- Right: A/B cards, used/allowed values, supported-rule failures and unknowns; expandable floor ledger and rule/source details.
- Advanced drawer: input evidence metadata and full sources, preserving all current stale/missing states.

Keep one concise assumptions summary visible and expose detail next to the relevant rule. Move raw rendered-feature counts to diagnostics; show a plain context warning when it matters. Replace the one-option zone dropdown with a scope badge. Use metres/m² and Thai rule terminology, with short explanations of FAR and OSR. Keep the current green identity if desired, but distinguish envelope and proposal more clearly than two similar green fills.

**Acceptance:** at a normal laptop viewport, a reviewer can see the active model, both option summaries and critical results without scrolling through evidence forms. Empty, invalid and outside-scope states remain accessible.

### 5. Live, accurate, finished behavior

Preserve existing automatic updates and independent checking. Add per-floor visual bands and a matching ledger; repeated-floor multiplication remains valid for the current uniform stacks. If stepbacks are introduced, replace it with the sum of actual floor polygons.

Measure drag and road-slider responsiveness on ordinary hardware before selecting a latency target. The current `sync()` recalculates geometry, rebuilds several DOM sections, refreshes evidence and writes storage during drag events. Cache repeated envelope results, schedule drawing work per animation frame, defer storage writes, or use a worker if profiling shows a need. Do not change frameworks to obtain this.

Provide an optional concise printable study containing the site, assumptions, both options, quantities and source-linked checks. JSON export already exists; PDF/report automation comes after the core requirements. Confirm public deployment, accessible repo links and the assignment's seven-part submission package separately. The candidate must write their own one-pager and preserve the required raw initial AI transcripts.

## Explicit scope cuts

- No additional zones, multi-city coverage or arbitrary zoning-rule editor.
- No hotels, retail or mixed-use engine without completed local rule research.
- No accounts, teams, permissions, subscriptions, billing or project administration.
- No AI chat, speculative zoning agent, investment underwriting or financial dashboard.
- No facade/window/structural/detail modeling, photorealistic renders or BIM import/export.
- No sunlight, wind, thermal, acoustic, solar or carbon analysis.
- No municipal approval submission, certificate or blanket compliance claim.
- No removal of real source uncertainty, independent checks or area accounting to make the UI look cleaner.

These are scope recommendations, not assertions that every deferred feature appears in every reference.

## Verification and basis

Reviewed current `src/main.ts`, `src/style.css`, `src/engine.ts`, the demo fixture/tests, source/evidence integration, existing product/legal research, the retained live-map results and local inspection screenshots. Older screenshots were used only for layout context where current source agrees; the representative demo image and current source establish the updated starting state. Downloaded the supplied 34.93-second reel and inspected frames at 0, 5, 10, 15, 20, 25 and 30 seconds; did not infer continuous interactions from sampled frames.

Ran `npm test` during this review: **6 files, 95 tests passed**. No new browser, deployment, performance or legal-certification check was performed. Passing existing tests does not close the assignment gaps above.

## Implementation follow-up, 19 December 2026

The review above is a historical assessment of the earlier working tree. Its findings, recommendations and reported test run remain unchanged; they are not current verification results. The subsequent implementation can be inspected in [the workspace](../src/main.ts), [scenario engine](../src/engine.ts), [demo fixtures](../src/demo.ts) and [local context layer](../src/context-layer.ts).

The workspace now includes a translucent road-height scenario envelope in 0.5 m slices, an A/B results inspector with independent checks and a uniform-floor ledger, 2D/3D and fit-site controls, envelope/context visibility controls, and expandable rule explanations and evidence records. The envelope assumes one straight road aligned with the selected frontage and a common height datum. Its 22.9 m cap limits display scope; it is not a legal maximum. Curved roads, multiple-road interactions and legal roadside applicability remain unresolved, alongside each rule's site/evidence uncertainties.

**Load fitting example** supplies the primary illustrative residential gap and program at an assumed 8 m road. **Narrow-road test** preserves the original imagery-traced plot and office concepts generated at 12 m but evaluated at 5 m, keeping the known failure demonstrable. [Current demo assumptions](context-demo.md) supplement rather than replace [the original trace/provenance](representative-plot.md). Neither plot is a cadastral boundary or certified R5 site.

A [bundled OSM snapshot](../public/data/README.md) provides 20 actual building footprints and mapped roads near the primary example. Every building height is an explicitly estimated 6 m. Live OpenFreeMap context continues outside the local extent; the UI exposes resource/loading failures, absent context and per-source diagnostics. The snapshot does not eliminate remote style/tile dependencies or prove complete coverage. Current test/build/browser checks and publication remain to be assessed separately using [submission readiness](submission-readiness.md); this follow-up does not claim the earlier acceptance recommendations are fully verified or author the candidate's personal write-up.
