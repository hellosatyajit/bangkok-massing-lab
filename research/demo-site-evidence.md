# Demo parcel and road evidence

**Task 1 scope resolved, 19 December 2026:** the app now loads an editable seven-corner [representative imagery trace](representative-plot.md), explicitly not a verified cadastral boundary. Deed and survey retrieval is not an assignment blocker.

**Earlier follow-up, 19 December 2026:** [Task 1 evidence investigation](site-evidence-followup.md) adds the official written R5-19 boundary reference, the published planning GIS endpoint and the DOL API access prerequisites. Exact parcel geometry, whole-parcel containment/overlays and legal frontage-road conditions remain unverified.

**Scope update, 18 December 2026:** users choose locations and draw plots in the app. No fixed demo parcel or team-selected subzone is required. This memo preserves historical evidence and an optional failure-case fixture; its promotion gates apply only if this candidate is presented as verified, not as release prerequisites.

Research date: 18 December 2026. Bounded follow-up for the agreed one-zone, low/mid-rise residential and small-office product. **A concrete candidate was found; an exact cadastral parcel and its legal road access have not been verified.** This memo must not be used to upgrade the candidate to a verified demo site.

## Best concrete lead: Rama IX Soi 57/2, Suan Luang

An [evidence-rich property listing][listing], published 2 May 2025, supplies a specific location and several measurable claims. The page was fetched in full. These are seller claims, not a land-office survey or district planning determination.

| Field | Retrieved claim | Evidence status |
|---|---|---|
| Location | Rama IX Soi 57/2, Suan Luang, Bangkok | Listing location; independently recognizable neighborhood on official district map |
| Coordinate | **13.745312° N, 100.637432° E** | Listing pin; not a surveyed corner or proven parcel centroid |
| Map link | [Seller's map pin](https://maps.app.goo.gl/T6KXR5tUHU97TzrT6) | Link reproduced from listing; destination not independently surveyed |
| Subzone | **ย.5-19** / ย๕-๑๙ | Seller claim; exact point/whole-parcel containment not verified |
| Area | **194 sq wah = 776 m²** | Seller claim; unit conversion is arithmetic |
| Dimensions | Approximately **25 m frontage × 29 m depth** | Seller estimate; multiplication gives **725 m²**, 51 m² below stated area |
| Orientation | Front faces west | Seller claim |
| Front road | **5 m**, described as two lanes including ROW: “ถนนหน้าที่ดิน 5 เมตร (2 ช่องจราจรรวมเขตทาง)” | Explicit ROW wording, but not authoritative legal boundary evidence |
| Access location | About 290 m into the soi | Seller claim; not a verified statutory network-distance measurement |
| Elevation | Land about 5 cm below road | Seller claim; cannot establish the legal height datum |

**Do not create a supposedly surveyed 25×29 m rectangle, scale it to 776 m², or infer boundary vertices from this pin.** The conflicting approximate dimensions are precisely why the data model needs separate observed evidence, assumptions and drawn study geometry. A manually drawn study boundary around this location must say “illustrative study boundary; cadastral boundary unverified.” The later representative trace is supplied separately; it is not inferred from the listing pin or scaled to the advertised area.

## Official zoning evidence obtained

The official [BMA Suan Luang 2013 district map][district] was retrieved through Exa text extraction. Its text identifies Suan Luang, the Rama IX road neighborhood (including Soi 57, 59 and 61), subzone **ย.๕-๑๙**, neighboring ย.5-20/21 and other categories, and a **1:16,000** scale. It also contains transport-project annotations including ก11 and ข40/42/43/51. This corroborates the existence of the claimed subzone in the relevant district, **not the candidate's exact containment or freedom from overlays**.

The [official map-download index][maps] provides land-use, open-space, transport-project and utility maps plus their accompanying descriptions. Those layers and legal boundary descriptions must be reconciled, not just the district map's orange color. The existing [legal-validation memo](legal-validation.md) supplies the 2013 + corrigendum + enacted 2026-amendment baseline.

The [official LUP_POLYGON catalog][lup] explicitly describes 2013 land-use polygons and lists Database/Shapefile formats, WGS 84 / UTM zone 47N coordinates, and **“License not specified.”** Its portal metadata was updated 10 November 2026, but the underlying data date remains 16 May 2013; the metadata update is not proof of a replacement plan or a current overlay audit. No downloadable polygon payload or usage license was recovered in this pass.

Retrieval limits: the official zoning app yielded its application shell only; direct `config.json` retrieval failed with a connection reset. Catalog API fetches timed out. A direct district-PDF download returned an HTML protection/error page, preserved as [download response](sources/demo-site/suan-luang-download-block.html), rather than a PDF. Therefore **no visual inspection or georeferenced point-in-polygon test was completed**. Exa's district-PDF text is evidence of map contents only.

## Road evidence and suitability implications

No authoritative road register entry, cadastral road boundary, public-road dedication/status record, or current widening line for Soi 57/2 was located. The official [BangkokRoad landing page][roads] identifies a system for roads/sois under BMA responsibility. The [BMA road/soi catalog][road-catalog] is another lead, but catalog presence does not prove this road's public status or width. A search also found a Bang Khen district road dataset; it is not evidence for Suan Luang and was not substituted.

Even **if** the seller's 5 m ROW claim is accurate:

- It cannot satisfy the **≥12 m** road-width branch for ordinary-office operating area **>300 to ≤1,000 m²** in ย.5. The road exception also requires the plan §36 frontage/network conditions. No station-platform exception has been established.
- An office profile of **≤300 m² operating area** avoids that particular zoning exception, but does not waive independent BMA access, setbacks, parking or building-classification checks. Exactly 300 m² can already trigger the office parking applicability threshold under its separate area definition.
- Where BMA §90 applies to parking for **15 or more cars**, the access road must be at least **6 m** and continue to a wider public way. A verified 5 m width would fail that condition, not merely make it unknown.
- Road level, opposite boundary and centerline remain different inputs. Do not infer them by uniformly buffering an OSM centerline and call the result surveyed.

This makes the location a useful **conditional small-site or failure-case candidate**, but a weak choice for the main “two viable concepts” demonstration until residential access and actual parking demand are resolved. A wider, authoritatively documented road may be a better final demo selection.

## Real-context coverage

The inspected official BMA SEDBasemap building layers [18][bma18] and [29][bma29] both report a restricted extent around **E 660,419–663,620 / N 1,518,912–1,523,525**, EPSG:32647. The listing pin converts approximately to **E 677,042 / N 1,520,161** using the standard WGS84 UTM47N forward calculation. It is about 13.4 km east of the layers' maximum easting. **These particular layers do not advertise coverage at this candidate.** Layer 18 has no height field; layer 29 also provides no usable building-height attribute in the inspected schema.

[OpenStreetMap at the candidate][osm] is a possible alternative, but the fetched page exposed only attribution, not a neighborhood feature inventory. This pass did not verify nearby footprint density, height-tag availability or road topology. Obtain a bounded extract and inspect it before selecting this as the demo. Preserve per-feature measured/tagged/inferred height provenance and ODbL attribution, as described in [construction-and-site-data.md](construction-and-site-data.md). A map link is not evidence of adequate 3D coverage.

## Gates before promotion to a verified demo

1. Obtain a cadastral/title reference or survey polygon with CRS and date; reconcile area, frontage and existing-development/title-history assumptions.
2. Establish whole-polygon containment in the operative ย.5-19 boundary, using the official map and legal boundary description; check all site overlays and planned roads.
3. Obtain road authority/district evidence for public status, legal ROW boundaries and widths, connection conditions and widening; identify the actual frontage segment.
4. Resolve applicable use, building-roadside status, parking/access and height-datum conditions for both generated concepts. Preserve known failures even when other evidence remains missing.
5. Verify actual nearby context coverage and redistribution rights. Package a bounded context dataset only after this check.

Until these gates are complete, this site remains a candidate. The current field-evidence UI distinguishes missing, assumed, incomplete, stale and source-recorded metadata; source-recorded does not authenticate the underlying document or mean the site is verified. A source-backed rule is not a source-backed site input. Drawn geometry should never silently change the legal status of the underlying parcel.

## Browser follow-up, 19 December 2026

The [Tperty listing][listing] loaded in the browser. Its full visible text contains **listing number #1406767**, not a title-deed number; no title-deed or survey reference appears. It currently shows **฿25,000,000**, says it was posted 2 May 2025, and repeats the seller's **194 sq wah**, **approximately 25 × 29 m**, **5 m road**, and **ย.5-19** claims. These remain seller statements. The advertised 25 × 29 m rectangle is 725 m² while 194 sq wah is 776 m². Listing price/date are time-varying and irrelevant to the legal checks.

All five listing photographs were inspected. [Photo 4](https://www.tperty.com/pic/publishPic/202505/202505022109221746194962712.jpg) depicts satellite imagery with red parcel-like lines and a yellow dashed candidate outline. It has **no readable title number, boundary coordinates, survey scale or issuing authority**; it cannot certify the parcel shape. The other four are road/ground photographs, not survey or road-right-of-way plans. The listing names broker ปาณชญา ศรีนวล and publicly gives **063-589-7422** / Line `paan.erathai` as contact details. No contact was made.

The official BMA zoning app timed out in the shared browser; the Suan Luang district PDF returned a Cloudflare interstitial; DOL LandsMaps did not finish loading. Google searches for the listing plus `โฉนด` found duplicate advertisements but no deed number, and an exact-soi search restricted to `data.bangkok.go.th` found no indexed road record. Search-generated AI summaries were **not** accepted as evidence. These access limits do not establish absence of a government record.

Historical optional certification request, not sent and not needed for submission: “For listing #1406767, please provide the title-deed number and redacted title-plan image, a recent certified boundary survey with corner coordinates and area, and any official document establishing the frontage road's public status and legal right-of-way width. Is the land one title or several, and are there existing buildings or prior FAR rights tied to it?” With those records, the exact parcel and road can be checked at DOL/BMA; without them this candidate cannot receive site-specific Pass/Fail results.

## Current app and source-access follow-up, 19 December 2026

The app's Rama IX demo action centers the map near **100.6374, 13.7453**. It does not create a parcel from the listing pin, dimensions or advertised area. Any user-drawn boundary remains an illustrative study polygon. Live visible-context reporting describes the buildings/roads available in the current rendered view; it does not establish completeness, surveyed heights or legal road geometry. The manual verification procedure is in [submission-readiness.md](submission-readiness.md).

Official district-map text remained accessible, while direct PDF retrieval returned **HTTP 403**. Official zoning catalog metadata was accessible, but no geometry payload or license was verified. No certified site records were obtained. No georeferenced containment or new visual-map verification is claimed by this documentation update.

## Sources

- [Property listing][listing]: fetched full text, including coordinate, area, dimensions, road wording and claimed subzone. Marketing use claims were not accepted as legal permission.
- [BMA Suan Luang district map][district]: official PDF content retrieved as text only; no exact containment established.
- [BMA map download index][maps]: official list of 2013 maps and accompanying descriptions.
- [BMA LUP_POLYGON catalog][lup]: official dataset metadata, CRS, dates and unspecified license.
- [BMA zoning app][zoning]: shell accessible; underlying geometry not recovered.
- [BangkokRoad landing page][roads] and [road/soi catalog][road-catalog]: official routes for further road verification, no parcel-specific record obtained.
- [BMA building layer 18][bma18] and [layer 29][bma29]: fetched schemas/extents; candidate outside advertised coverage.
- [OSM location][osm]: navigational reference only; context completeness unverified.

[listing]: https://www.tperty.com/ประกาศ/ขายที่ดินพระราม-9-ซ572-พื้นที่-194-ตรว-ถ-1406767
[district]: https://webportal.bangkok.go.th/public/user_files_editor/354/DISTRICT_CPD/2556/1034.pdf
[maps]: https://cityplangis.bangkok.go.th/cpdPortal/index.php/map-download/
[lup]: https://data.bangkok.go.th/dataset/lup_polygon
[zoning]: https://gidapp.bangkok.go.th/bmaZoning/
[roads]: https://webportal.bangkok.go.th/cpud/page/sub/24994/คู่มือผู้ใช้งานระบบหลังบ้าน_Bangkok-PORTAL.pdf
[road-catalog]: https://data.bangkok.go.th/dataset/ard25652
[bma18]: https://district.bangkok.go.th/arcgis/rest/services/bma/SEDBasemap/MapServer/18
[bma29]: https://district.bangkok.go.th/arcgis/rest/services/bma/SEDBasemap/MapServer/29
[osm]: https://www.openstreetmap.org/?mlat=13.745312&mlon=100.637432#map=18/13.745312/100.637432
