# Bangkok Massing Lab

An early R5 (ย.5) feasibility study for user-drawn Bangkok plots. The browser app shows a frontage-specific scenario envelope, up to two uniform-stack 3D massing concepts, per-floor area arithmetic, independent numerical checks, and conditional site requirements.

## Run

```bash
npm install
npm run dev
```

Select **Try an example** for the primary residential study: a seven-corner illustrative gap near Hua Mak, an assumed 8 m road, and two concepts generated to fit the supported scenario checks. Its frontage and road width both use **Manual** because the road has no eligible BMA match. The example leaves qualifying OSR and BMA open area unknown and supplies illustrative planting, unit, usable-area and parking quantities. Legal checks remain unresolved. The gap is not a surveyed parcel or a verified vacant site; the shape is screened within recorded R5-18; overlays and authority verification remain unresolved. See [official-data acquisition and demo validation](research/official-site-data.md).

The narrow-road office scenario remains an automated test fixture: concepts generated for a 12 m road are evaluated at 5 m to verify the office eligibility failure. It is not exposed as a client-facing example. The original [trace provenance and historical verification](research/representative-plot.md) remain available.

To start your own study, select **Draw plot**, click at least three corners, and select **Finish plot**. Drag green plot corners or orange corners on the selected footprint. New, drawn and cleared studies default to independent **Automatic** frontage and ROW width. Automatic frontage searches all exterior plot edges; a clear, unique mapped ROW match supplies the width. Both resolve again after plot edits or official-data arrival. Use **Study controls** to choose frontage and road width sources, use, floors and floor height. When mapped frontage resolves, its edge is shown as a summary and the source/edge selectors are hidden. **Adjust frontage** reveals the manual override; unresolved frontage shows the fallback controls automatically. Choosing an edge or entering a width pins that input to **Manual** independently; select **Automatic** again to restore mapped resolution. Legacy saved studies retain their existing inputs as Manual frontage and Manual width.

**Building type** now offers condominium, apartment, ordinary office and hotel. Each starts with two distinct uniform 3D blocks fitted within the scenario envelope: condo 4/6 floors, apartment 3/5, office 2/4 and hotel 3/6, where the site permits both. Condo and apartment share collective-residential rules. Office has an operating-area use screen; hotel uses room-count thresholds (50/80), a separate EIA trigger (80 rooms or 4,000 m² usable area), and a conditional licensing/public-building review. Hotel parking remains conditional unless a known large-building minimum is already failed; no hotel-specific parking sufficiency is claimed. Switching types recalculates the generated concepts and relevant checks.

Supported ROW widths are **3–24 m**. Surface-only, missing, conflicting, outside-coverage or out-of-range mapped widths require manual input; unresolved frontage requires a manual edge. Until the required inputs resolve, the app retains the plot and concepts but withholds results, the scenario envelope so stale mapped values cannot drive them. Expand **Assumptions** for other-edge clearance, qualifying open-ground and road/station assumptions. Use **Capacity & open space** in Results to enter separate measured OSR and BMA qualifying open areas. Expand **Design areas & program** for planting, program and parking quantities. Measured open areas override the residual-ground assumption; their legal definitions and denominators differ. The office all-floors assumption can be disabled or overridden by a measured operating area. **Regenerate** discards edited concepts.

The **Results** inspector compares A/B floors, height, gross area, footprint, FAR and check counts; selecting A or B keeps the camera in place and updates its capacity, checks and floor ledger. Uniform floor plates are summed before rounding. “Scenario fits” means no known supported-rule failure for the supplied inputs; unknown legal checks remain visible. Expand each rule for its explanation and source link, or open **Sources & study limits** for unresolved site requirements. The URL retains study inputs; mapped site data and results are recalculated on load.

Use **Map / Satellite** to switch the ground layer. Satellite uses Esri World Imagery with reduced saturation and contrast so plot boundaries, study envelopes and proposed buildings remain prominent. Labels and building context stay visible in both modes; the choice is saved in this browser. Imagery requires network access and is for orientation, not surveyed boundaries or current site conditions. If imagery fails, the map remains visible and selecting Satellite retries the request.

Use **2D**, **3D** and **Fit site** to inspect the plan and massing; **Envelope** and **Context** control layer visibility. The blue 3D road-height scenario envelope uses stepped 0.5 m slices and an assumed straight road aligned with one selected frontage, with a common road/building height datum. Its **22.9 m display cap is product scope, not a legal maximum**. The rule checks the uniform stack against `h ≤ 2(W + s)`, where `W` is the resolved mapped ROW or manually entered width and `s` is signed perpendicular distance from the frontage. The visual envelope is separate from the FAR area budget. Curved roads, corner/multiple-road interactions and surveyed legal road geometry are unsupported.

Corner drags preview the plot boundary or selected building footprint once per animation frame. The banner marks the other study results as belonging to the previous position; release the corner to resolve mapped roads, regenerate untouched concepts, refresh checks and save the study.

## Checks

Invalid number entries remain visibly invalid through reloads and shared URLs; they never activate a blank-input fallback. Saved program values use the string `invalid` for browser number errors.

```bash
npm test
npm run build
npm run test:browser
npm run test:basemap-browser
npm run test:official-import
npm run test:official-browser
npm run test:auto-road-browser
node tests/drag-performance.mjs
```

Optional live-tile demo check: `node tests/demo-real-map.mjs` (requires network access; writes inspection artifacts to `/tmp/bangkok-task1`).

The browser check requires Playwright Chromium. Install it with `npx playwright install chromium` after `npm install`.

## Scope and evidence

Calculations use WGS84 coordinates projected to UTM zone 47N for area. The app bundles official BMA GIS data for the study region: **four R5 zone polygons, 8,838 building footprints and 76 road records**, acquired 19 December 2026 UTC. Whole-plot screening distinguishes containment, crossings, and areas outside the downloaded coverage. Automatic road resolution preserves right-of-way versus surface-width provenance and applies a clear, unique mapped ROW value within the supported 3–24 m range. Conflicting width records remain ambiguous and require manual input. The narrow-road example is within recorded R5-19 and its automatically resolved 5 m width is corroborated by the road dataset. Mapped ROW is GIS screening, not proof of legal right of way; road-network and station conditions remain separate assumptions.

Building heights use recorded storeys × 3.2 m or an explicit 6 m fallback. The acquired height field contains a perimeter-related anomaly in its undated records, so those values are excluded from rendering while originals remain in the source bundle. Click a building for its source and height basis. The previous [OSM snapshot](public/data/README.md) remains fallback context; duplicates within BMA coverage are suppressed when official buildings load. OpenFreeMap supplies the surrounding basemap, so remote style/tiles still require network access. [Acquisition records, validation, limitations and replay instructions](research/official-site-data.md) document the independently written importer. No competitor code, assets or dataset were copied.

The visible context status reports missing buildings, hidden context and loading/resource failures; expand **Context details** for per-source counts and loading state. Counts describe the current view, are not added across sources, and do not prove coverage or measured heights. Drawing, editing, or loading either example never verifies ownership, cadastral boundaries, authority-confirmed zoning or legal access. GIS screening is separate from those legal determinations. No deed data is required.

The inset is an *illustrative study boundary*. Selected frontage and clearances, the qualification of residual unbuilt ground as open space, and entered planting, program, and parking quantities are scenario assumptions, not certified site facts. **Scenario Pass/Fail** evaluates the entered assumptions; it does not resolve missing legal evidence or indicate permit approval. The implemented straight-road scenario height check cannot resolve legal road boundaries, frontage, height datum, applicability, openings, or side/rear setbacks. Separate rows keep roadside setbacks/height, openings/boundary clearances, fire/building access, parking layout and legal access unverified because their legal geometry is unsupported. Mixed-size residential parking remains conditional where the complete schedule is unresolved, while a count below a known minimum can still fail. Mapped R5 containment is a GIS screening result; it does not establish that overlays, legal access, planting, parking, fire access, and EIA requirements pass. The checklist keeps these dependencies conditional. Read [legal research](research/legal-validation.md) before treating a concept as a development decision.

The [Pass/Fail evidence specification](research/pass-fail-evidence-spec.md) lists the measured inputs, authority sources, rule tests, and unresolved parcel evidence needed to replace each conditional row with an evaluated result.

See the [five-point readiness checklist](research/submission-readiness.md) for implemented software, records still needed, the manual real-map check, and publication gates. Source inspection describes functionality; the commands above are validation instructions, not a claim that they passed in this documentation update.

Study configuration is saved automatically in the compressed `study` URL parameter. Copy the address bar to share or reopen the plot, concepts, program, evidence, assumptions and map view. URL state takes precedence over browser autosave; results are recalculated when opened. The app no longer offers JSON export.
