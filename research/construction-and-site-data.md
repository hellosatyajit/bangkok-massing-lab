# Construction systems, massing, and real-site data research

Research date: 18 December 2026. Research method: Exa web search, followed by Exa page fetches of BMA building-layer metadata, the canonical OSM copyright page, the Chulalongkorn thesis opening/abstract, and the MahaNakhon engineering paper's opening sections. Exa's search quota was reached, but page fetching remained available. Other cited evidence remains based on extended search excerpts; source URLs below are the evidence trail. This is research supporting the assignment, not the candidate's required personal submission write-up.

## What the assignment actually requires from construction knowledge

The requested product is an early development-feasibility and concept-massing tool. Its core output is the development space allowed by selected rules, then at least two design alternatives inside those constraints. A convincing massing model need not contain engineered columns, beams, foundations, reinforcement, apartments, or mechanical services. The brief does require correct plot geometry, floor-area accounting, live rule effects, real surrounding roads/buildings, and a pass/fail checklist for each option.

Three independent concepts should not be conflated:

- **Use:** condominium, apartment, office, hotel, house, retail, mixed use. This is what a building is used for, and can affect permission, parking, access, open space, and other requirements.
- **Legal size/classification:** high-rise, large, extra-large, public, etc. These classifications can trigger different rules even when use remains unchanged. The other research memo covers their legal thresholds.
- **Construction system:** reinforced concrete frame, concrete shear/core walls, precast components, steel/composite framing. These are structural/material choices. They do not, by themselves, determine zoning permission or create additional FAR entitlement.

**Scope recommendation:** choose a reasonable concrete-building massing assumption for concept geometry; make storey heights and accounting assumptions explicit. Spend implementation time on the regulatory model and correct geometry instead of offering unsupported construction-system controls.

## Construction systems evidenced in Bangkok

### Reinforced concrete frame, flat slabs, and core/shear walls

A Chulalongkorn University thesis (2018) describes four existing 15-, 20-, 31-, and 39-storey Bangkok RC buildings. Their primary lateral-force systems consist of RC core walls and shear walls; gravity systems include RC columns with post-tensioned flat slabs. Several have a podium and tower. This supports RC core/shear-wall plus slab-and-column construction as a credible local reference, without claiming every Bangkok building uses it. [S1]

A 2006 engineering paper studies 9- and 30-storey post-tensioned concrete buildings in Bangkok. It reports that flat-slab/column frames without shear walls have relatively low lateral stiffness/strength in its studied cases, and that adding shear walls and drop panels improves response. A visually thin tower does not establish structural feasibility. [S2]

The engineering case study of MahaNakhon describes a central RC core, surrounding high-strength concrete mega-columns, RC outrigger walls, and post-tensioned band beams with RC flat slabs. This is evidence of the complexity behind a signature high-rise, not a reusable structural template for a small feasibility app. [S3]

**Product implication:** a compact core and repeatable floor plates are sensible conceptual assumptions. A podium and slender tower can be one option where legal controls permit it, but detailed transfer structures or dramatic cantilevers should not be presented as proven constructible.

### Precast concrete: be precise about what is precast

A Chulalongkorn study compares precast external concrete wall/cladding approaches at Bangkok's Lumpini Place (29 storeys) and City Smart Condo (27 storeys). It studies installation, labour, crane use, time, and cost. This verifies use of precast cladding on high-rise projects; it does **not** establish that the entire primary structure is precast or that façade panels are structural shear walls. [S4]

**Product implication:** precast can be a construction/delivery strategy rather than a different zoning shape. Repetition can favour repeated floor plates and façade bays. Do not model reduced setbacks, greater height, or extra FAR solely because a design is labelled precast.

### Steel and composite structures

Steel framing and composite structural systems are valid engineering categories, but the attempted Bangkok-specific supporting search was blocked by the Exa rate limit. This research has not verified a local case or a current Thai rule specific to those systems. Do not claim local prevalence, fixed cost advantages, or regulatory allowances from this memo.

For this assignment, a steel-versus-concrete selector would require additional structural/fire-performance assumptions without directly satisfying a stated deliverable. It can be deferred.

### Low-rise versus high-rise

Low-rise concepts generally offer a simpler initial software scope because fewer floors and simpler shapes are easier to inspect and reconcile. This is an implementation judgment, not an exemption from Thai law. High-rise concepts add scrutiny around legal height definitions, road access, fire access, lifts/escape, size thresholds, and potential EIA obligations. A height just below a legal threshold must still satisfy all applicable rules; it is not a universal safe harbour.

## Bangkok ground and flood context

The Southeast Asian Geotechnical Society/AIT-hosted paper on Bangkok piled foundations describes upper soft clay with low strength and high compressibility, low-lying flood-prone land, land filling, settlement, groundwater-related subsidence, and negative skin friction. This explains why subsurface conditions and foundation design matter to actual development. Its historic subsidence figures should not be presented as current rates. [S5]

The MahaNakhon case provides an extreme, project-specific example: a thick mat and barrette piles founded roughly 65 m down. It does not justify estimating every site's pile depth as 65 m. [S3]

**Product consequence:** geometry and zoning feasibility cannot establish foundation feasibility, flood safety, seismic safety, cost, or permit approval. Mark those as outside the tool's evaluated scope. If the site is near a canal, the relevant waterfront/setback rule is a regulatory geometry issue and must be checked; it should not be confused with a generic flood model. No flood elevation, soil profile, allowable bearing capacity, foundation depth, or cost number has been verified for the eventual selected parcel.

## Sources for real surrounding buildings and roads

### Official BMA ArcGIS services

The Bangkok Metropolitan Administration publishes an ArcGIS MapServer with medium- and large-scale basemap layers. The observed service is:

https://district.bangkok.go.th/arcgis/rest/services/bma/SEDBasemap/MapServer

Its listed layers include buildings (18, 29), building outlines (28), road centre lines (19, 30), road lines (20, 31), canals/water, and administrative boundaries. Service metadata advertises JSON/GeoJSON query formats and EPSG:32647 (WGS 84 / UTM zone 47N), with a 1,000-record maximum. [S6]

Important limitations from **building layer 18**:

- It is a polygon layer, `HasZ: false`, with no height or floor-count attribute among the listed fields.
- Fields include building IDs, subtype/tag, house number/name, area, and perimeter.
- Its reported extent is much smaller than all Bangkok. The server's overall extent must not be mistaken for each layer's coverage.
- `Supports Pagination: true` is advertised. Query availability, CORS, actual parcel coverage, and data freshness have not been tested.
- Presence of buildings in this layer does not establish survey or cadastral accuracy.

The official national catalog links BMA City Data Sharing, but explicitly shows **“License not specified”** and update frequency unknown in its metadata. Public viewing does not establish unrestricted redistribution rights. Validate the selected dataset's terms before bundling it into a public repository. [S7]

The national catalog also lists district road datasets with length/width/maintaining authority fields. Those are useful leads, but the meaning and currency of each width must be checked: carriageway width and legally relevant public-road/right-of-way width can differ. [S8]

### OpenStreetMap

OSM's Simple 3D Buildings scheme supports:

- `building=*` polygon outlines;
- `building:part=*` parts with different heights;
- `height=*` and `min_height=*` in metres;
- `building:levels=*` and `building:min_level=*`;
- roof tags and optional material/colour.

Where building parts exist, rendering the entire outline as another solid can double-render the same building. `min_height` is the lower offset, while `height` is still measured from ground to the top. `building:levels` excludes roof and underground levels; skipped levels in raised parts need separate treatment. [S9–S11]

**Confidence hierarchy for context geometry:** explicit height tag → floor count converted with a disclosed floor-height assumption → conspicuously labelled fallback estimate → missing data. None is a surveyed-height guarantee. OSM documentation discusses a typical 3 m-per-level rendering default, but that is not a Thai legal storey-height rule. Offices, retail, podiums, roofs, and mechanical floors may differ substantially.

Use real footprint geometry for real buildings. Do not fabricate a tidy ring of generic blocks around the subject parcel. If height is estimated, distinguish it visually or in the feature inspector. Keep ground truth and estimation provenance per feature.

The fetched canonical OSM copyright page confirms that OSM data is licensed under **ODbL**. It requires credit to OpenStreetMap and contributors and a clear indication that the data is available under ODbL; an interactive map can link its attribution to that copyright page. When distributing OSM data, name and link directly to the license. Modified/derived database distribution has share-alike obligations; keep the distinction between the data/database and application source code clear rather than assuming the entire app must use ODbL. The full legal code and attribution guidelines govern the exact obligations. [S12]

That page also explicitly distinguishes open data from hosted services: OpenStreetMap does not promise a free third-party map API or tile service, and API/tile/Nominatim usage policies apply. A production demo must use a suitable provider or appropriately serve its own prepared data instead of treating the public OSM tile server as an unrestricted backend. [S12]

### Recommended data delivery for this time-boxed task

This is an engineering recommendation, not a legal rule:

1. Select the zone and a demo neighbourhood with credible footprint/road coverage.
2. Obtain a bounded context extract, preserve source/date/license/provenance metadata, and prepare compact GeoJSON or vector tiles.
3. Show actual roads/buildings around each allowed drawn plot; make the supported geographic extent explicit.
4. Avoid making the demo depend on a live public Overpass query for every vertex drag. Load context once and cache it; recompute only the subject plot geometry while editing.
5. Use a map rendering library capable of vector-map context and extruded buildings, with an integrated custom layer if needed for the regulatory envelope and floor plates.
6. Validate the geospatial data over the chosen neighbourhood before deciding the data problem is solved.

OSM roads normally provide centrelines, not authoritative surveyed road boundaries or legal widths. A user-entered verified road width may be necessary. Label its source and distinguish it from a width estimated for map rendering.

## Geometry requirements that make this task difficult

The following are direct engineering deductions from the brief, not Bangkok legal interpretations:

- **Calculate in metres.** Use a suitable local metric projection (for Bangkok, UTM 47N is a practical candidate) or a well-defined local coordinate frame. Do not apply metre offsets directly to longitude/latitude degrees or treat map screen pixels as ground metres.
- **Preserve topology.** Concave plots, narrow necks, small parcels, collinear vertices, and invalid self-intersections need explicit handling. An inward setback can split a polygon into several components or erase it entirely.
- **Associate frontage with an edge or boundary segment.** The road-facing edge can have different constraints from other boundaries. Uniformly shrinking every side by one number cannot model every legal case.
- **Keep boundary references explicit.** Road centreline, road edge, plot edge, and opposite road boundary are different geometries. A legal formula using one cannot silently use another.
- **Treat a height-dependent envelope as 3D.** Where a verified rule makes allowed height depend on horizontal distance, the envelope may slope or step. A single flat-topped extrusion cannot fully express it.
- **Separate footprint, total floor area, open space, and volume.** FAR is an area budget, not a 3D volume multiplier. Setbacks can define space that could potentially be occupied, while FAR can prevent filling all of that space with floor plates.
- **Keep an area ledger.** Sum polygon areas for each actual floor/part, with clear treatment of voids, cores, parking, roof areas, balconies and any verified exclusions. Never derive the displayed total from an unrelated slider while rendering different geometry.
- **Use consistent numerics.** Polygon boolean tolerance and area rounding must not turn a small violation into a green pass. Show the tested value, applicable limit, and units.
- **Regenerate on each input change.** The checklist and model must be computed from the same result. A failed or impossible case should show why; it must not retain the last successful green building.

## Two useful design alternatives

Generate candidates from the same actual plot, legal constraints, and floor-area budget:

1. **Broader, lower building:** more footprint, fewer storeys; e.g., an L/bar form or courtyard form where site geometry permits.
2. **Smaller footprint, taller building:** more open ground and fewer occupied square metres per storey, with added storeys only up to the verified legal envelope and total-area cap.

These are distinct development tradeoffs a user can understand. Where a high-rise/podium option is not legal or is outside implemented scope, use two different low-rise arrangements/orientations instead. A courtyard, two wings, or a tower must still satisfy verified inter-building distances, open-space definitions, fire access and every other applicable implemented rule. A courtyard hole is not automatically qualifying open space.

Options should report floor count, height, footprint, counted floor area, residual FAR capacity, required/provided qualifying open space, and all tested constraints. Where an input parcel cannot physically support two compliant options, report infeasibility rather than inventing compliance. Checklists should distinguish **pass**, **fail**, and **not evaluated / missing evidence**; overall permit compliance is not established by passing the limited implemented checks.

## Product research implications for context and geometry

The [product research](products/README.md) adds useful implementation precedents, without verifying any Bangkok dataset:

- **Context and proposal stay separate.** Giraffe documents OSM 3D context and visual-only imported GLTF/GLB assets; Forma Zoning Check explicitly controls whether existing buildings count in proposal metrics. Surrounding buildings in our scene should never silently consume our proposed development's FAR.
- **Model origin and units matter.** Giraffe's import documentation discusses metre scale and remote BIM origins. Keep map coordinates, local metric geometry and rendered positions consistent, and verify alignment on the actual site.
- **Choose lightweight context.** Giraffe recommends simplifying imported geometry. Recognizable footprint extrusions with height provenance are more appropriate to the brief's normal-laptop target than detailed building interiors. No product documentation supplies a measured performance guarantee for our app.
- **Check the renderer as well as polygon math.** Forma Zoning Check can preserve polygon holes numerically but rejects them in its envelope mesh path. Courtyards, disconnected inset pieces and empty results need explicit rendering behavior.
- **Historical fixes suggest edge cases.** TestFit's massing release documents fixes involving complex boundaries, oversized setbacks and nested exclusions. These are useful regression cases, not evidence of present TestFit defects.

Evidence and exact source URLs are in the [Giraffe](products/giraffe.md), [TestFit](products/testfit.md), [Archistar](products/archistar.md) and [Forma](products/forma-zoning-check.md) memos. Region-specific commercial context integrations do not establish Bangkok coverage or redistribution rights.

## Evidence register

| ID | Source | What it supports | Evidence strength / limitation |
|---|---|---|---|
| S1 | Kimleng Khy, Chulalongkorn thesis, 2018: https://doi.org/10.58837/chula.the.2018.129 | Existing Bangkok RC core/shear-wall, PT slab buildings and podium/tower typology | Opening and abstract fetched, verifying thesis/year and six 15–39-storey shear-wall cases; detailed local descriptions came from search excerpts. Not a current code or citywide prevalence survey |
| S2 | Boonyapinyo, Warnitchai and Intaboot, Songklanakarin J. Sci. Technol. 2006, 28(5), 1033–1048: https://sjst.psu.ac.th/article/609/PaperPDF/download | Bangkok slab-column/shear-wall structural response examples | Academic engineering evidence; historical cases, not a permit standard |
| S3 | Chanvaivit, Clair and Ly, “Design and construction of the Mahanakhon tower in Bangkok,” IABSE Congress Stockholm 2016, AFGC-hosted engineering paper: https://www.afgc.asso.fr/app/uploads/2016/10/09-Design-and-construction-of-the-Mahanakhon-tower-in-Bangkok.pdf | RC core, mega-columns, outriggers, PT floors, deep foundations | Opening sections fetched; author names, 2016 congress context and cited structural/foundation details verified. Project-specific, not a generic Bangkok design |
| S4 | Chulalongkorn thesis on precast external RC wall construction: https://digital.car.chula.ac.th/chulaetd/14178/ | Precast cladding in two Bangkok high-rises | Local academic case evidence; source date not retrieved, historical costs must not be reused |
| S5 | “Piled Foundations and Basement Excavations for Tall Buildings in Bangkok Subsoils”: https://seags.ait.asia/wp-content/uploads/105-Piled-Foundations-and-Basement-Excavations-for-Tall-Buuldings-pdf.pdf | Soft clay, settlement, subsidence, piled foundations, flood context | Credible engineering context; historic observations, no parcel-specific investigation |
| S6 | BMA ArcGIS service: https://district.bangkok.go.th/arcgis/rest/services/bma/SEDBasemap/MapServer ; layer 18: https://district.bangkok.go.th/arcgis/rest/services/bma/SEDBasemap/MapServer/18 | Official footprint/road layer inventory, CRS, fields and query metadata | Layer-18 metadata fetched and verified: no height field, HasZ false, EPSG:32647, limited extent, 1,000 records, pagination and GeoJSON advertised. Feature query/data coverage/license not verified |
| S7 | National open-data catalog BMA GIS: https://data.go.th/dataset/bmagis | Official BMA GIS portal, public access, license unspecified | Strong catalog evidence; dated metadata and unknown update frequency |
| S8 | National catalog BMA map/transport datasets: https://data.go.th/en/dataset/?_organization_limit=0&_res_format_limit=0&_tags_limit=0&groups=logistic&groups=map&organization=bangkok_metropolitan_administration | Road-width dataset leads | Discovery only; no specific street's legal width verified |
| S9 | OSM Simple 3D Buildings: https://wiki.openstreetmap.org/wiki/Simple_3D_Buildings | Building outline/part/height semantics | Canonical community schema; not surveyed accuracy |
| S10 | OSM height: https://wiki.openstreetmap.org/wiki/Key%3Aheight | Roof-inclusive maximum physical height convention | Canonical tagging convention; not Thai statutory height definition |
| S11 | OSM building levels: https://wiki.openstreetmap.org/wiki/Key%3Abuilding%3Alevels | Above-ground levels, roof/underground exclusions, inference limitations | Canonical tagging convention; inferred metre height is approximate |
| S12 | OpenStreetMap Copyright and License: https://www.openstreetmap.org/copyright | ODbL, attribution, licensing notice, distinction between data and hosted API/tile services | Canonical page fetched and read; specific deployment must follow full license and relevant service policies |

## Open issues before implementation

- Pick the exact zone/neighbourhood and test actual surrounding-data coverage; the assignment does not require all Bangkok.
- Confirm the applicable legal hierarchy, effective plan, building-use definitions, frontage/road geometry and all selected rule clauses with the regulations researcher.
- Verify rights to redistribute the chosen official dataset, or choose clearly licensed OSM-derived context with correct attribution.
- Inspect measured/tagged heights for the demo surroundings; determine and disclose the fraction estimated.
- Verify whether a chosen road-width field represents legal right-of-way, carriageway, or another width.
- Decide what legal floor-area exclusions can actually be represented. State a conservative explicit scope where evidence is unresolved.
- Establish feasible alternatives on concave, narrow, tiny, and boundary-adjacent plots before investing in polished façades.
