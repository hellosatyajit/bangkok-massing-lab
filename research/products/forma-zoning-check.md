# Forma Zoning Check: repository and implementation research

Inspected 18 December 2026. Repository: [sharafutdinovdi/forma-zoning-check](https://github.com/sharafutdinovdi/forma-zoning-check). This note is supporting research for [our assignment](../../ASSIGNMENT.md), not the candidate's submission write-up.

Source snapshot: commit [`0ed0cd01920feb5b92ca9c57763a04e422974836`](https://github.com/sharafutdinovdi/forma-zoning-check/tree/0ed0cd01920feb5b92ca9c57763a04e422974836). Findings below come from fetched README, documentation, package metadata, and selected TypeScript source. We did not install dependencies, run its tests, or operate a live Forma project. Static inspection establishes implementation choices, not geometric correctness or legal validity.

## Fit to our problem

This is a **proposal checker and permitted-envelope generator inside Autodesk Forma**, rather than a standalone parcel-to-multiple-designs product. A user draws a site limit, adds proposal buildings, selects or enters controls, classifies edges, and reads measured values, limits, margins, and a 3D result. It can also generate an envelope without authored buildings. [F1, F3]

The README lists Dubai, Riyadh, Serbia, Germany, the Netherlands, and Spain presets. Several are expressly reference/fallback examples rather than parcel entitlements. There is no Bangkok rule family, Thai OSR definition, or automatic coordinate-to-regulation lookup in the inspected material. Its architecture is useful; its numerical presets do not supply our law research. [F1, F5]

**License:** MIT, copyright 2026 Dinar Sharafutdinov. Reuse is possible subject to retaining the license notice; the Forma SDK/host and legal/source data have separate dependencies and terms. [F2]

## Workflow and UI patterns

The documented workflow is site limit → proposal geometry → Controls → Results/Envelope → CSV or save envelope to the Forma library. The three main panels are Results, Controls, and Envelope. Existing buildings are excluded by default unless explicitly included. [F1]

Results contain a measured value and limit, a remaining/over-limit margin, and a method explanation. Missing values render as a dash; missing controls have an explicit “Set in Controls” action. An insufficient result can say “Check data and controls.” The parking row asks for unit counts and parking inventory rather than passing an unimplemented check. [F6, F7]

The setback summary identifies the worst edge, such as E3, and the shortage in metres. Boundary warnings explain that the current implementation counts whole-building GFA but clips coverage to the parcel. This is an example of disclosing a calculation policy, not evidence that that policy is suitable for Bangkok. [F6, F7]

**Recommendation for us:** every checklist row should carry `actual`, `limit`, `unit`, `margin`, `status`, `source`, and `method/assumption`. Make the unresolved item actionable: missing road width should direct the user to frontage controls. Keep rule provenance visible even when the numeric parameter is edited.

## Separation of responsibilities

| Module | Observed responsibility | Lesson for our tool |
|---|---|---|
| `rules.ts` | Typed controls, presets, reusable setback functions, validation, preset import/export | Separate law data and applicability from rendering |
| `geometry.ts` | Ring validation, polygon booleans/areas, edge distances, simple-ring triangulation | Keep geometry independent of map UI and rule labels |
| `envelope.ts` | Per-edge inset, buildable footprint, storey/GFA budget, limiting constraint, mesh | Return warnings and infeasibility alongside geometry |
| `metrics.ts` | Proposal measurements, per-edge checks, report aggregation, missing-data propagation | Independently evaluate the actual proposal |
| `forma.ts` | Host geometry acquisition, coordinate/representation handling | Isolate a host or GIS adapter from domain logic |
| `ui/results.ts`, `csv.ts` | Display/export measured values and caveats | Export the same report data shown in the UI |

Source: F3–F9. The package is TypeScript/Vite, with `polygon-clipping` 0.15.7 and Forma Embedded View SDK 0.96.0. It is a relatively small domain implementation, but deployment still requires a Forma extension setup; standalone fixtures are synthetic. [F1, F10]

## Envelope algorithm: what it actually computes

### Polygon inset

`insetPerEdge` computes the parcel minus the union of exclusion zones around its boundary segments. Each exclusion zone uses a rectangular strip plus end discs. The discs are approximated with circumscribed 16-sided polygons so the approximation widens rather than narrows the setback. Polygon difference preserves disconnected output. This avoids replacing a concave parcel with a bounding rectangle or convex hull. [F3, F4]

This is a **distance-to-segment geometry convention**. Whether end-cap treatment and each reference segment represent the legally required Bangkok setback still needs legal interpretation. Algorithm reuse cannot establish the correct road boundary or measurement direction.

### Height, FAR, floors and iteration

The generator requires a height or floor cap and a positive assumed floor height; the default floor height is 3.5 m. It derives a floor-area budget from `maxFar × plotArea`. For its current uniform footprint, permitted whole storeys are the minimum of:

1. Height cap divided by floor height, rounded down.
2. FAR floor-area budget divided by footprint area, rounded down.
3. An explicit floor-count cap, when set.

Height-dependent setbacks make footprint and allowable floor count interdependent. The code iterates at most five times. If it fails to converge, it returns the footprint at the height cap with a warning describing that fallback as conservative. `binding` records which storey constraint is active. [F3]

The output is **one extruded footprint with identical plates**, not a stack of independently derived stepped floor plates. Its `grossFloorAreaM2` is footprint area multiplied by storeys. It therefore should not be copied as our general Bangkok road-height-plane solution: our proposed sloping road control may change the allowable cross-section at each elevation. [F3; application inference]

### Coverage does not change the shape

The source explicitly warns: “displayed footprint is not a compliant building shape” when its inset footprint exceeds coverage. It calculates the required footprint area but leaves the displayed footprint unchanged. This is an especially useful distinction for our product: a spatial envelope and area budgets do not automatically produce a compliant concept. [F3]

### Rendering limit

`envelopeMesh` throws when a footprint polygon contains holes: “Envelope with holes cannot be triangulated.” The geometry utilities can represent holes and multipolygons, but that does not imply the mesh path can render all of them. Courtyard concepts in our app need a hole-capable triangulator and explicit tests. [F3, F4]

## Measurement and checking details

- **Floor area:** where real floor plates are available, `buildingGfa` sums their polygon areas. Otherwise it estimates footprint × floors. FAR records estimation status when floor plates or exact floors are missing. [F6]
- **Coverage:** it unions building footprints, intersects that union with the plot, and divides by parcel area. This avoids double-counting overlapping footprints. The method note excludes separate checks of upper-floor projections and annex coverage. [F6]
- **Height:** measurements use model stack/mesh extent, with the explicit caveat that a regulatory road datum is not established. Model height and legal height are different concepts. [F6, F7]
- **Setbacks:** edge-to-building geometry distances are compared with a shared rule evaluator. The implementation uses a 0.05 m tolerance and displays that fact in the method note. That is its numerical policy, not a Thai legal tolerance. [F6]
- **Boundary crossing:** membership uses more than 1 m² of overlap; a building can be included but flagged as crossing. Whole-building GFA is then counted. Our generated concepts should instead be contained by construction and independently checked. [F6]
- **Known failure survives missing data:** a known height/floor exceedance stays failed even when another building is unmeasurable. Missing data prevents other rows becoming passes. [F6]

The report uses `pass | fail | insufficient`. Parking remains insufficient. The aggregate status prefers known failure, then incomplete information, then pass. For our app we likely also need `not applicable` and `outside supported scope`, because an absent statutory cap differs from an unknown one. [F6; recommendation]

## Rules and provenance

`RuleForm` supports a fixed setback, a maximum of height factor and minimum distance, and a maximum of street-width fraction and minimum distance. `requiredSetback` is shared between envelope generation and proposal checks. This reduces drift, but shared rule errors can affect both; independent numerical examples remain necessary. [F5]

Controls contain source labels/URLs and caveats. Manual edits preserve attribution with a “based on” source label. Import clears parcel-edge classifications because a preset does not identify the destination plot. This prevents one site's frontage indices silently applying to another. [F5]

**Documentation drift found:** `docs/preset-schema.md` still describes schema `@1` and only Dubai/Riyadh. Current `rules.ts` emits `@2`, accepts additional jurisdictions, and the preset-validation script expects `@2`. Both versions are accepted by the current parser. Prefer pinned source for implementation details and record this inconsistency when using the docs. [F5, F11, F12]

## Verification limits and engineering debt

The README reports live Forma captures from September 2026 and explicitly limits European-preset verification to shipped fixtures. `NOTES.md` mixes historical implementation stages, synthetic assertion reports, and limitations from different stages; it is not a current, independently reproduced test result. [F1, F13]

The inspected package scripts expose build, typecheck, and preset validation, but no general geometry test command. The tracked preset script verifies JSON files against built-in controls and parsing. Historical notes report geometry assertions, including throwaway scripts, which should not be treated as a reproducible shipped regression suite. We ran none of these checks. [F10, F12, F13]

For our implementation, retain regression cases for concave plots, split/empty insets, holes, reversed winding, individual frontage roles, missing widths, stepped floor areas, rule thresholds and nonconvergence. Keep tests for correctness rather than claiming a generated envelope is compliant because the generator returned successfully.

## What to adopt, adapt, and leave out

**Adopt as patterns:** pure geometry/rule/report modules; explicit missing-data states; margins and limiting constraints; floor-plate summation; footprint union; separate context/proposal geometry; invalid-input handling; sources in exports; clear overrides.

**Adapt carefully:** per-edge exclusion geometry, metric tolerances, frontage roles, height datum, and imported presets. Our Bangkok source clauses and real road geometry must determine these.

**Do not treat as solved:** Bangkok law, OSR/permeability, road-height planes, two generated alternatives, automatic parcel zoning, hole-aware mesh output, parking/fire/EIA, or a standalone public browser deployment.

## Source register

All accessed 18 December 2026; source links are pinned to the inspected commit where possible.

- **F1 — README:** https://github.com/sharafutdinovdi/forma-zoning-check/blob/0ed0cd01920feb5b92ca9c57763a04e422974836/README.md — workflow, presets, installation, scope, author-reported verification.
- **F2 — License:** https://github.com/sharafutdinovdi/forma-zoning-check/blob/0ed0cd01920feb5b92ca9c57763a04e422974836/LICENSE — MIT terms.
- **F3 — Envelope:** https://github.com/sharafutdinovdi/forma-zoning-check/blob/0ed0cd01920feb5b92ca9c57763a04e422974836/src/envelope.ts — inset, iteration, budgets, warnings, mesh limitation.
- **F4 — Geometry:** https://github.com/sharafutdinovdi/forma-zoning-check/blob/0ed0cd01920feb5b92ca9c57763a04e422974836/src/geometry.ts — ring validation, boolean geometry, area, distance, triangulation.
- **F5 — Rules:** https://github.com/sharafutdinovdi/forma-zoning-check/blob/0ed0cd01920feb5b92ca9c57763a04e422974836/src/rules.ts — rule forms, sources, current schema and import handling.
- **F6 — Metrics:** https://github.com/sharafutdinovdi/forma-zoning-check/blob/0ed0cd01920feb5b92ca9c57763a04e422974836/src/metrics.ts — calculations, states, tolerance, boundary handling.
- **F7 — Results UI:** https://github.com/sharafutdinovdi/forma-zoning-check/blob/0ed0cd01920feb5b92ca9c57763a04e422974836/src/ui/results.ts — actionable incomplete states, warnings and margins.
- **F8 — Host adapter:** https://github.com/sharafutdinovdi/forma-zoning-check/blob/0ed0cd01920feb5b92ca9c57763a04e422974836/src/forma.ts — representation acquisition and host integration.
- **F9 — CSV:** https://github.com/sharafutdinovdi/forma-zoning-check/blob/0ed0cd01920feb5b92ca9c57763a04e422974836/src/csv.ts — report/export fields and source metadata.
- **F10 — Package:** https://github.com/sharafutdinovdi/forma-zoning-check/blob/0ed0cd01920feb5b92ca9c57763a04e422974836/package.json — dependencies and checked-in commands.
- **F11 — Preset docs:** https://github.com/sharafutdinovdi/forma-zoning-check/blob/0ed0cd01920feb5b92ca9c57763a04e422974836/docs/preset-schema.md — older schema documentation.
- **F12 — Preset validation:** https://github.com/sharafutdinovdi/forma-zoning-check/blob/0ed0cd01920feb5b92ca9c57763a04e422974836/scripts/preset-validate.mjs — reproducible validation scope.
- **F13 — Development notes:** https://github.com/sharafutdinovdi/forma-zoning-check/blob/0ed0cd01920feb5b92ca9c57763a04e422974836/NOTES.md — historical author claims and limitations; not our verification.
