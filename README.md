# Bangkok Massing Lab

An early R5 (ย.5) feasibility study for user-drawn Bangkok plots. The browser app shows an indicative inset, up to two uniform-stack massing concepts, per-floor area arithmetic, independent numerical checks, and conditional site requirements.

## Run

```bash
npm install
npm run dev
```

Open the local URL, select **Draw plot**, click at least three plot corners, and select **Finish plot**. Drag green corners to change the plot and orange corners to edit the selected footprint. Change road width, use, floors, or floor height to re-evaluate; **Regenerate** discards the edited concepts.

## Checks

```bash
npm test
npm run build
npm run test:browser
```

The browser check requires Playwright Chromium. Install it with `npx playwright install chromium` after `npm install`.

## Scope and evidence

Calculations use WGS84 coordinates projected to UTM zone 47N for area. The map uses OpenFreeMap vector tiles, including OSM building footprints and its rendered building heights. Those buildings are visual context only; tile coverage and height provenance are not verified site evidence.

The inset is an *illustrative study boundary*. The indicative inset and candidate open space remain conditional even when the arithmetic fits. A single assumed road width cannot resolve the legal road boundaries, frontage, pointwise road-height control, openings, or side/rear setbacks. The app does not establish that the drawn parcel lies in R5 or that overlays, legal access, planting, parking, fire access, and EIA requirements pass. The checklist keeps these dependencies conditional. Read [legal research](research/legal-validation.md) before treating a concept as a development decision.
