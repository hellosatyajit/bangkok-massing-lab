# Bangkok Massing Lab

An early R5 (ย.5) feasibility study for user-drawn Bangkok plots. The browser app shows a frontage-specific scenario envelope, up to two uniform-stack 3D massing concepts, per-floor area arithmetic, independent numerical checks, and conditional site requirements.

## Run

```bash
npm install
npm run dev
```

Open the local URL, select **Draw plot**, click at least three plot corners, and select **Finish plot**. Drag green corners to change the plot and orange corners to edit the selected footprint. For the assumption-backed R5 scenario, select the plot frontage edge and assumed clearances, enter separate measured OSR and BMA qualifying open areas, or explicitly assume residual unbuilt ground qualifies, and enter planting, program, and parking quantities. Measured areas override the residual-ground assumption and remain separate because the legal definitions and denominators differ. The default office scenario treats all shown floor area as operating area; uncheck that assumption or enter a measured area to change it. Change road width, use, floors, or floor height to re-evaluate; **Regenerate** discards the edited concepts. The generated office concepts illustrate a larger option that needs a qualifying road or station assumption and a smaller option below the 300 m² operating-area gate. Read **Scenario Pass/Fail** for the entered assumptions separately from the checklist of missing legal evidence. Each rule links to its cited instrument or study method. The field-evidence editor records issuer, reference, source date, URL and notes against the current input; changed inputs make dependent source records stale. **Source recorded** means metadata was supplied, not that it was authenticated. Export the scenario JSON to retain inputs, evidence metadata and evaluation context for review.

## Checks

Invalid number entries remain visibly invalid through reloads and exports; they never activate a blank-input fallback. Exported program values use the string `invalid` for browser number errors, and the JSON includes the study-method text so it remains readable independently of a deployment.

```bash
npm test
npm run build
npm run test:browser
```

The browser check requires Playwright Chromium. Install it with `npx playwright install chromium` after `npm install`.

## Scope and evidence

Calculations use WGS84 coordinates projected to UTM zone 47N for area. The map uses OpenFreeMap vector tiles, including OSM building footprints and its rendered building heights. Those buildings are visual context only; the live visible-context indicator reports the current map view, not citywide completeness, measured height provenance or verified site evidence. The Rama IX demo action centers the map on a research area; it supplies no cadastral parcel. Draw any study boundary explicitly as illustrative geometry.

The inset is an *illustrative study boundary*. Selected frontage and clearances, the qualification of residual unbuilt ground as open space, and entered planting, program, and parking quantities are scenario assumptions, not certified site facts. **Scenario Pass/Fail** evaluates the entered assumptions; it does not resolve missing legal evidence or indicate permit approval. A single assumed road width cannot resolve the legal road boundaries, frontage, pointwise road-height control, openings, or side/rear setbacks. Separate rows keep roadside setbacks/height, openings/boundary clearances, fire/building access, parking layout and legal access unverified because their legal geometry is unsupported. Mixed-size residential parking remains conditional where the complete schedule is unresolved, while a count below a known minimum can still fail. The app does not establish that the drawn parcel lies in R5 or that overlays, legal access, planting, parking, fire access, and EIA requirements pass. The checklist keeps these dependencies conditional. Read [legal research](research/legal-validation.md) before treating a concept as a development decision.

The [Pass/Fail evidence specification](research/pass-fail-evidence-spec.md) lists the measured inputs, authority sources, rule tests, and unresolved parcel evidence needed to replace each conditional row with an evaluated result.

See the [five-point readiness checklist](research/submission-readiness.md) for implemented software, records still needed, the manual real-map check, and publication gates. Source inspection describes functionality; the commands above are validation instructions, not a claim that they passed in this documentation update.
