# Task 1: site-evidence follow-up

Checked 19 December 2026. Target: the optional Rama IX Soi 57/2 candidate near 13.745312 N, 100.637432 E. **Superseded completion criterion: deed data is not required for the assignment. Task 1 uses the editable representative imagery trace documented in [representative-plot.md](representative-plot.md). No cadastral polygon, whole-parcel zoning/overlay result or legal frontage-road determination is claimed.** This is a local evidence update; no repository, PR, publication or outreach action was performed for this follow-up.

## New evidence and its exact limits

| Item | Finding | What it establishes / does not establish |
| --- | --- | --- |
| Official written R5-19 boundary | BMA's 2013 land-use-plan accompanying description, printed page 25, was retrieved as extracted text. It names Khlong Kacha's south bank to the north, Khlong Bueng Ban Ma's west bank to the east, and Motorway 7 / Rama IX Road's north side to the south. | An official textual description of the zone exists. The extraction did not expose a separate western clause; do not invent one or close a polygon from this text alone. No PDF image inspection, surveyed reference lines or parcel-containment computation was completed. |
| Official planning GIS endpoint | BMA's TRANSP_POLYGON catalog publishes `https://cpudgiapp.bangkok.go.th/arcgis/rest/services/GI_Platform/BMAGI_Planing/MapServer/5`. | Identifies an official transport-plan layer/service. Direct service metadata retrieval returned HTTP 403, and remote extraction timed out. It supplies no retrieved overlay geometry or absence-of-overlay result. |
| DOL cadastral API access | The national government catalog's Department of Lands dataset says API use requires written permission and issued Consumer-Key / Consumer Secret credentials. | Establishes an access prerequisite for that API. It does not mean the public LandsMaps viewer has the same credential requirement. The public viewer separately timed out during direct retrieval. No credentials were obtained or access controls bypassed. |
| Original candidate identifiers | Duplicate property advertisements repeat 194 sq wah, approximately 25 × 29 m and 5 m frontage road; references include listing 1406767, ERA L082797 and DDProperty 11857125 / L26930. | These are advertisement identifiers, not verified title-deed numbers. The 776 m² versus 725 m² dimensional mismatch remains unresolved. |
| Alternate documented site | A public B-WORK appraisal's extracted 2023 text identifies True Tower 2, title deeds 2923 and 90760, map sheet 5136 III 7418-12, R5-20 and approximately 30 m Phatthanakan ROW. It reports its own land-office inspection. | A stronger professional-document lead, but it is a different, already developed property. Neither the 2023 nor 2025 PDF could be downloaded as PDF (HTTP 202 HTML responses). Survey/map attachments were not visually inspected and current overlays were not resolved. It was **not** substituted for the demo or marked verified. |

The app now loads a seven-corner representative trace in this neighborhood; original seller claims remain unverified. The 2026 plan amendment in the existing legal research remains part of the legal baseline; a 2013 map or older appraisal alone is not a complete current-site audit.

## Optional future site-certification work — not assignment blockers

1. **Identify the actual land.** Obtain the candidate's title-deed number, land-office district and title-plan/survey record, including all titles if there is more than one. Listing IDs and a pin are insufficient.
2. **Establish its geometry and zoning/overlays.** Obtain survey corner coordinates/CRS or a dimensioned certified plan, then compare the entire parcel against operative land-use, open-space, transport and utility plans and applicable site ordinances. No authoritative polygon payload was retrieved here.
3. **Establish the frontage road.** Obtain the district/road authority's public-status and ROW record for the relevant Soi 57/2 segment, legal near/opposite boundaries and widening/access records. A main-road width or an OSM road centerline does not verify this frontage.

A future certified-site audit would require records absent from the workspace and not recovered through the accessible public sources. No code change, guessed polygon or source-metadata entry can supply those facts.

## Historical prepared document request — not sent or required

For the owner/broker of listing 1406767 (Rama IX Soi 57/2, advertised 194 sq wah):

> Please provide the title-deed number(s), a redacted title-plan copy and a recent certified boundary survey with corner coordinates, CRS and area. Please also provide any district/road-authority record establishing the frontage road's public status, legal right-of-way boundaries and width, access rights and planned widening. Is the site one title or several, and are there existing buildings or previously used development rights? The advertised 25 × 29 m dimensions equal 725 m², whereas 194 sq wah equals 776 m²; please identify the authoritative area.

The Suan Luang district public-works page identifies that office's responsibilities for roads, public places, building control and land use. Its published central contact is 02 322 7293. No message or call was made.

## Sources and retrieval record

- [BMA 2013 legal boundary description](https://webportal.bangkok.go.th/public/user_files_editor/354/aboutcpud/2556/2556%20detial/002_cpd56.pdf) — saved [extracted text](sources/site-followup/r5-boundary-extract.txt), not a visually checked PDF.
- [BMA transport-plan polygon catalog](https://data.bangkok.go.th/dataset/transp_polygon) and [DOL parcel API catalog](https://data.go.th/dataset/mapland-parcel) — saved [official access extracts](sources/site-followup/official-access-records.txt).
- [BMA land-use catalog](https://data.bangkok.go.th/dataset/lup_polygon) — advertises Database/Shapefile and 2013 source data; no downloaded geometry or specified license verified.
- [BMA local-highway register catalog](https://data.bangkok.go.th/dataset/dpw002) — no matching Soi 57/2 record retrieved.
- [Suan Luang public works](https://webportal.bangkok.go.th/suanluang/page/sub/1707) — responsible-office discovery, not a road-status certificate.
- [B-WORK 2023 appraisal](https://b-work.listedcompany.com/misc/appraisal-report/appraisal-report-project-true-tower-2-2023.pdf) and [2025 appraisal](https://b-work.listedcompany.com/misc/appraisal-report/appraisal-report-project-true-tower-2-2025.pdf) — saved [search extraction](sources/site-followup/appraisal-search-extract.txt); binary retrieval unsuccessful.
- [Direct retrieval log](sources/site-followup/retrievals.json) — timestamps and actual failures retained. Failed downloads are not represented as source PDFs.

This follow-up does not promote the candidate to a verified site. No deed or survey input is required to use or finish the representative assignment demo.
