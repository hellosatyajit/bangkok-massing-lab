# Problem interpretation and regulatory geometry

Research notes, 18 December 2026. This is supporting research, not the candidate-authored submission one-pager. Primary assignment: [ASSIGNMENT.md](../ASSIGNMENT.md).

## The actual decision

A developer wants an early, evidence-backed answer to: “Given this land, this road access and this intended use, what development capacity is plausible, and what are two physical ways to use it?”

The deliverable combines a small legal rules engine, a computational-geometry engine, a live map/3D interface, and explainable design comparison. It is upstream of detailed architectural design, structural design, geotechnical investigation and permit approval. The brief does not request photorealistic AI images, construction drawings, a structural solver or a financial appraisal. A working massing tool is a defensible interpretation of “concept designs,” provided its floor areas and checks correspond to the visible geometry.

## Explicit requirements and observable acceptance behavior

| Brief requirement | What a reviewer should be able to do |
|---|---|
| Plot drawn on a map; any shape | Draw and edit convex/concave valid polygons; narrow or unbuildable shapes yield an explanation, not a crash. Invalid self-intersections receive a clear validation error. |
| Location or zone | See the applicable mapped subzone and dated rule source; an unsupported zone or crossing of a boundary must be identified. |
| Road faced by plot | Select the relevant frontage and enter/confirm legal right-of-way width; distinguish public road from private access. |
| Building type | Change intended use and see actual rule/classification/check changes where applicable. |
| Rules that apply | View the threshold, measured value, units, reason, source clause and applicability conditions. |
| Allowed space | See setbacks and height controls affect the actual parcel geometry; distinguish spatial envelope from total floor-area budget. |
| At least two fitting designs | Compare genuinely different massing strategies; recalculate every floor and every supported rule separately for each. |
| Actual surroundings | Locate recognizable existing roads and building footprints in the correct place. Disclose heights inferred from floor counts or assumptions. |
| Live updates | Plot edits, frontage/width changes and use changes recompute geometry and metrics without a reload. |
| Finished and smooth | Coherent units, readable 3D, useful defaults, clear error states, responsive editing, and a public deployment. |

The brief does not specify a minimum number of use types. Since it explicitly expects building-type changes to update the result, a defensible implementation supports at least two meaningful use profiles in the chosen zone. Two labels that execute identical assumptions without explanation would be weak evidence of this requirement.

## Legal layers to resolve

1. Effective comprehensive plan: precise zone/subzone, permitted/conditional/prohibited uses, FAR, OSR, use-specific road or area conditions and any bonuses.
2. National Building Control Act and ministerial regulations: building classes and construction/building-control requirements.
3. Bangkok local building-control ordinance: locally applicable provisions; do not assume a generic national explainer exhausts Bangkok's rules.
4. Site-specific controls: waterways, special control/heritage areas, airport/other height restrictions, proposed road lines, access rights and other overlays if applicable.
5. Additional approvals and technical reviews: environmental assessment, fire access, parking, accessibility, structural and geotechnical design.

The [legal-validation review](legal-validation.md) establishes the evidenced planning version as 2013 + corrigendum + 2026 partial amendment, with continuation provisions. Building Control Act §§9–10 allow specified local supplementation/differences. Applicability and legal precedence must be resolved before combining rules. “Take the stricter number from every source” is not a substitute for knowing whether both provisions apply.

## Source-backed Bangkok geometry findings

Primary source: Bangkok Building Control Ordinance B.E.2544 (2001), [BMA-hosted PDF](https://webportal.bangkok.go.th/public/user_files_editor/75/basic_info/Laws/03_Yota/Legis_Building_2544.pdf). Relevant text retrieved through Exa; OCR excerpts saved in `sources/bma-building-ordinance-excerpts.md`. These are findings from this instrument, not a claim that every amendment and overlay has been cleared as of December 2026.

### Road width is not simply carriageway width

Definition 5(4) describes right-of-way width as the width between the land boundaries on both sides, including the carriageway, footpaths, tree space, drains and other components. Definition 5(23) identifies a public road; private and public ways have separate definitions. An OSM road centerline, lanes count or guessed asphalt width is insufficient evidence of a legal road boundary.

For an initial single-frontage scenario, show both road boundaries and the centerline, the chosen frontage edge, the source of width and a manual override. Mark width as user-supplied when it is not verified. Flag corner sites and private access for their separate rule paths.

### Height can vary over the parcel

**Use separate height measurements.** BMA §5(7) measures general height from road level to the highest building part. High-rise classification under §5(110)/MR33 measures from construction ground to roof-deck floor (with its special roof cases). A single height field or storey count cannot serve both.

Clause 49 limits height at each point to twice the perpendicular horizontal distance to the opposite boundary of the nearest public road, with a specified exception involving very wide roads and access. Therefore a single `height = 2 × road width` constant is generally an inadequate model. For a straight road and building point set back distance `s` from the near boundary, the basic geometric expression becomes `h ≤ 2 × (w + s)`, subject to the clause's applicability and other limits. This is a sloping spatial control: stepping a building back may permit more height.

Do not automatically apply this simple straight-frontage formula to curved roads, corner plots, special wide-road cases or multiple-road provisions without resolving their legal geometry.

### Front setbacks are piecewise and measured from different references

Clause 50 includes a baseline for roads narrower than 6 m: at least 3 m from the centerline. A specified class of taller/larger/commercial/public and other buildings has the following conditions, including a residential exception stated in the clause:

| Road right-of-way | Required reference distance for that class |
|---|---|
| Under 10 m | At least 6 m from road centerline |
| 10–20 m inclusive | At least one tenth of road width from road boundary |
| Over 20 m | At least 2 m from road boundary |

For a symmetric 8 m public right-of-way in the applicable class, 6 m from its centerline means 2 m inward from its near boundary, **not** 6 m inward from the parcel boundary. Exact frontage alignment still matters. The residential exception in §50 uses ≤3 storeys **or** ≤10m and area≤1,000m²; resolve its scope and interaction with MR55 before coding an exemption. §51 also adds a corner cut for the stated 3–8m roads and angle<135°; exclude unmodeled corner cases explicitly.

### Open space has more than one denominator

Clause 52(1) requires residential open space of at least 30% of land area. Clause 52(2) gives 10% of land area for listed nonresidential types/other nonresidential buildings, and returns mixed residential use to the residential provision. Definition 5(36) addresses what qualifies as open space; it is not synonymous with planted landscape.

The comprehensive plan's OSR is a separate ratio to total floor area. For a simplified scenario where the same actual open area qualifies for both tests:

`required open area = max(local fraction × plot area, zone OSR / 100 × countable floor area)`

This formula is only a bookkeeping illustration. Check each law's definitions before treating qualifying areas as interchangeable. Do not substitute “OSR 7.5% means leave 7.5% of the plot empty.”

### Roadside building status is independent of parcel frontage

Under BMA §53, the building face adjoining the public way must be **more than 1/8 of its external perimeter** and within 20 m of that way to avoid the relevant non-roadside conditions in §52(3)/(6); row buildings have a separate condition. A long plot frontage does not prove the generated building qualifies.

For applicable non-roadside buildings, §52(6) requires front clear space≥6m, increasing to≥12m above 3 storeys, with contiguous length≥1/6 building perimeter and an internal road≥6m connecting to the public way. An under-building passage needs≥5m clear height. Preserve the listed building classes and residential ≤3 storey exception. §52(7) adds a rear walking route for specified classes. See the [clause-level review](legal-validation.md) before turning either into a universal offset.

Zoning road exceptions separately require corrected plan §36 frontage/network/widening checks. Station exceptions use §37's **platform boundary**, not a transit point. None of these conditions is established merely by selecting a rendered road edge.

### Boundary offsets depend on height, storey and openings

Clause 54 sets distances for openings/balconies on the private-boundary side: 2 m for its lower-storey/height category, and 3 m for its upper-storey/height category. The wording includes storey criteria (second storey and below versus third and above) as well as the 9 m threshold. A national summary keyed only to height can miss the local detail.

Clause 55 separately requires surrounding open space of at least 1 m for buildings up to 15 m and at least 2 m above 15 m, with an exception for residential houses up to 300 m² and restrictions on shared open space. Clause 56 addresses blank walls for those small houses. This is why a universal “3 m on every edge” cannot be presented as the complete legal rule.

For a limited massing model, treating all habitable façades as having openings can be a transparent conservative design assumption. It is not the same as implementing every legally possible blank-wall condition.

## Geometric reasoning that the product must preserve

- Work in a suitable local metric coordinate system for area and offset calculations; do not buffer longitude/latitude degrees by meters.
- Keep parcel geometry separate from road boundary geometry, planned widening, platform boundaries and frontage labels. Separate plot frontage from the building-face/perimeter test.
- Use polygon intersection/difference/offset operations on the actual polygon. Concave offsets may split into disconnected components or vanish.
- Compute permissible cross-sections at each height where the controls change; a footprint extrusion may miss height-dependent setbacks and the road-height plane.
- Count actual storey polygons and their areas. `footprint × storeys` is valid only for identical plates; stepped designs require a sum.
- Keep gross built floor area, statutory countable floor area, footprint/open area and estimated usable/saleable floor area separate.
- FAR is a total floor-area budget, not a standalone height rule. A spatial envelope is not an entitlement to fill every cubic meter with floors.
- Re-evaluate building classifications and threshold-triggered obligations after generating a candidate design; the proposed design changes its regulatory category.
- Evaluate candidates independently of the generation algorithm. A shape being successfully generated does not prove it passes.

## Suggested scope and rule status

Choose one verified subzone polygon and a real example site inside it. Start with a bounded, documented set of low/mid-rise use profiles, baseline FAR (no discretionary bonuses), a verified public frontage, and sites clear of known special overlays. This is a scope proposal; the final zone/use decision depends on the zoning research and source verification.

For implemented numeric checks, display pass/fail. Also permit “needs verification” and “outside supported scope,” so unverified access, missing road widths or unimplemented EIA/parking requirements do not become green ticks. A design can pass the implemented massing checks while still requiring those reviews; do not label that as full legal approval.

If an edited parcel cannot fit two compliant alternatives, explain why. Do not force two false passes to satisfy a presentation target. Provide at least one well-chosen feasible demo where both alternatives actually satisfy the supported checks.

Candidate comparison strategies: a broader lower block versus a narrower taller/stepped block; courtyard or L-shaped schemes where width and access make them plausible. Select alternatives by site conditions rather than forcing a courtyard on every tiny or narrow parcel.

## What a strong evaluator is likely to probe

These are inferred test cases, not additional requirements from the company: concave/L-shaped parcels; a thin neck; an empty inset; reversed ring winding; moving frontage; width changes at 6/10/20 m; height near 9/15/23 m; GFA near 2,000/10,000 m²; mixed residential/nonresidential use; floor areas in stepped forms; unsupported zone/cross-zone parcels; missing context heights; and edits that leave an old pass result visible beside new geometry.

## Lessons from existing implementations

See the [product research index](products/README.md) for evidence and individual source registers. These are implementation precedents, not additional Bangkok legal authorities.

- **Envelope, budget, and concept are different outputs.** [Forma Zoning Check](products/forma-zoning-check.md) computes a setback footprint and floor-count budget, but explicitly warns when coverage requires a smaller footprint without shrinking the displayed envelope. Our concept generator must resolve area caps and independently check the final geometry; fitting inside the envelope alone is insufficient.
- **A useful geometry representation can exceed the renderer's capabilities.** Forma Zoning Check preserves multipolygons and holes in numeric operations, yet its envelope mesh function rejects holes. A courtyard/concave concept needs both valid polygon arithmetic and a renderer that preserves voids and disconnected parts.
- **Unknown is not pass, and failure remains failure.** Forma Zoning Check propagates missing geometry and limits as `insufficient`, while retaining a known exceedance. Adopt this behavior and also distinguish not-applicable and unsupported cases.
- **Rules and generation need separate UI stages.** [Archistar's official extension help](products/archistar.md) separates site selection, use, parameters, generation, option selection and publishing. Preserve these concepts while meeting our stricter requirement that edits refresh the model, arithmetic and verdict together.
- **Pin provenance and expose overrides.** Source-linked presets are useful, but numeric control changes and imported edge indices can invalidate site-specific meaning. Forma Zoning Check resets imported edge classifications and labels edited presets as based on the original source. Our rule version and user-supplied frontage assumptions should remain inspectable.
- **Separate baseline allowances from hypothetical scenarios.** [Gridics ZoneIQ](products/gridics-zoneiq.md) presents by-right allowances alongside what-if zoning/capacity scenarios and limits its analysis to calibrated cities. Our one-zone scope should be equally explicit: a changed control or assumed approval cannot silently become an unconditional pass.
- **Local recalculation and research validity have different lifetimes.** [Giraffe](products/giraffe.md) documents immediate geometry changes but warns when saved research is stale after a boundary edit. Our current-input revision must cover the zone match, frontage, geometry, metrics and checks together.
- **Keep generation deterministic and candidates comparable.** [TestFit](products/testfit.md) describes procedural typologies, parameter search and scheme comparison. Two explicit geometric strategies with independently reconciled floor areas are a justified starting point; neural generation is not required by the product precedent or brief.

## Submission implications

The assignment requires a live link, public repo, candidate-written one-pager, 2–3 raw initial AI transcripts covering connection/research/planning, setup answers, best project and personal background. Keep this research conversation intact. This memo supplies research and implementation reasoning; it is not authored as the candidate's one-page submission.
