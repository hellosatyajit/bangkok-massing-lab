# Official BMA site data import

The independently written importer in `scripts/import-official-site.mjs` uses Node standard-library modules, our existing Turf dependency for geometry validation, and official Bangkok Metropolitan Administration ArcGIS REST endpoints. No competitor code, assets, or dataset were copied. The checked-in `public/data/official-site.json` is **ready** and contains authentic official features acquired through authorized read-only browser requests: four R5 zones, 8,838 buildings, and 76 roads. All five mandatory layers passed importer replay validation. Synthetic fixtures are confined to tests.

## Run and verify

```sh
npm run data:official
npm run data:official -- --output public/data/official-site.json --bounds 100.625,13.738,100.645,13.758
npm run test:official-import
```

The default WGS84 bounding box is `[100.625, 13.738, 100.645, 13.758]` (west, south, east, north), covering both current demonstration locations. The importer writes a single bundle only after all five mandatory endpoints and their batches pass validation. On any error it exits nonzero and preserves the previous file byte for byte. A successful import writes a temporary file beside the destination and renames it atomically. It does not silently fall back to fixtures, substitute data, or overwrite a usable bundle with an unavailable marker.

## Official endpoints and query protocol

All URLs have the base `https://cpudgiapp.bangkok.go.th/arcgis/rest/services`:

| Bundle group | Official layer path | Queried features | Imported features |
| --- | --- | ---: | ---: |
| Zones | `GI_Platform/BMAGI_Planing/MapServer/1` | 9 | 4 R5 |
| Buildings | `GI_Platform/BMAGI_Basemap/MapServer/3` | 8,838 | 8,838 |
| Roads | `ROAD/ROAD_BMA/FeatureServer/0` | 5 | 5 |
| Roads | `ROAD/ROAD_BMA/FeatureServer/1` | 71 | 71 |
| Roads | `ROAD/ROAD_BMA/FeatureServer/2` | 0 | 0 |

The protocol follows the ArcGIS REST layer and Query operations, including metadata, `returnCountOnly`, `returnIdsOnly`, `objectIds`, `outFields=*`, and `outSR=4326`. Reference: <https://developers.arcgis.com/rest/services-reference/enterprise/query-feature-service-layer/> and <https://developers.arcgis.com/rest/services-reference/enterprise/query-map-service-layer/>.

For each layer the importer requests `?f=json` metadata to identify its actual object-ID field, documented category fields, and record limit. At `<layer>/query`, both count and ID requests use `f=json`, `where=1=1`, `geometryType=esriGeometryEnvelope`, `inSR=4326`, `spatialRel=esriSpatialRelIntersects`, and `geometry=100.625,13.738,100.645,13.758` (ArcGIS's comma-separated envelope syntax). Count requests add `returnCountOnly=true`; ID requests add `returnIdsOnly=true`.

The importer retrieves **all intersecting zones** and verifies every returned ID before locally selecting R5 features. The local classifier uses only the documented category fields `LUP_ZONE` and `LUP_SUBZON` confirmed as string fields in the official layer metadata. It fails if neither field exists; unrelated labels or notes cannot classify a feature as R5. Digit-normalized validation keeps ย.๕ / ย.5 and their subdivisions and excludes other categories such as ย.๕๐. This imports the intersecting R5 category, rather than a guessed single subdivision. The retained `zoneWhere` helper is tested but is not sent by the importer; spatial queries intentionally use the simpler public REST syntax.

The ID list must match the independently returned count and contain no duplicate IDs. An ArcGIS `objectIds: null` response is accepted only when the independent count is zero and the response still names the metadata-confirmed object-ID field. Individual road layers may be empty, but the combined roads collection must be nonempty. The importer sorts and fetches every ID in batches no larger than the advertised `maxRecordCount` or 200, whichever is smaller. Each batch uses `objectIds=<comma-separated IDs>&outFields=*&returnGeometry=true&outSR=4326&f=geojson`. Every requested ID must appear exactly once in its batch. The importer rejects HTTP errors, ArcGIS error objects, transfer-limit flags, malformed feature collections, missing or unexpected object IDs, empty required aggregate collections, non-finite or non-WGS84 coordinates, incorrect geometry types, and unclosed polygon rings. Roads must be LineString/MultiLineString; zones and buildings must be Polygon/MultiPolygon. Counts/IDs/features are separate live requests; a changing upstream dataset can cause validation to fail and should be retried. This is not a transactional server snapshot.

## Observed access result

On 2026-12-20 (Asia/Kolkata), this exact read-only probe returned **HTTP 403**, header `cf-mitigated: challenge`, and an HTML page titled `Just a moment...` rather than ArcGIS metadata:

```sh
curl -sS --max-time 30 -D /tmp/official-bma-headers.txt \
  'https://cpudgiapp.bangkok.go.th/arcgis/rest/services/GI_Platform/BMAGI_Planing/MapServer/1?f=pjson' \
  -o /tmp/official-bma-metadata.txt
```

This is an observed Cloudflare access block affecting the direct command-line transport. That request retrieved no official geometry. An authorized browser session subsequently obtained HTTP 200 responses for all required requests, and its captured public response bodies produced the ready bundle through the same importer validation. The importer still fails closed on a blocked direct request; a CLI failure does not erase the successful browser acquisition.

The implemented CLI was also run as `node scripts/import-official-site.mjs --output /tmp/bma-official-live-verification.json`. Its first request, `https://cpudgiapp.bangkok.go.th/arcgis/rest/services/GI_Platform/BMAGI_Planing/MapServer/1?f=json`, returned HTTP 403. The CLI exited with status 1 and reported `Import failed; prior bundle preserved`; no feature bundle was produced. Thirteen synthetic automated checks passed via `npm run test:official-import`.

## Authorized browser capture and offline replay

The authorized read-only browser session acquired 63 successful same-origin public ArcGIS GET response bodies, covering metadata, count queries, object-ID queries, and all geometry batches for all five layers. The all-zone query returned nine features; local category validation retained four R5 features. Roads contained five, 71, and zero features across layers 0, 1, and 2, and buildings contained 8,838 features. The importer replay completed at `2026-12-19T20:27:05.369Z` (2026-12-20 in Asia/Kolkata) and produced the checked-in ready bundle.

The complete compressed URL-to-response capture is [`sources/official-site/responses.json.gz`](sources/official-site/responses.json.gz). Its companion [`manifest.json`](sources/official-site/manifest.json) records the exact layer URLs, bounds, queried/imported counts, normalized collection hashes, archive SHA-256, byte length, source year distribution, and retrieval mode. The archive was registered at `2026-12-19T20:28:03Z`; this timestamp follows the completed browser acquisition and is not a per-request timestamp. The gzip file is 1,290,441 bytes and has SHA-256 `6860ed2a6c941a6cff8419760031cd7039c15827373cf3d67c07d2630162c770`.

Reproduce the import from the checked-in capture without authentication state or network access:

```sh
shasum -a 256 research/sources/official-site/responses.json.gz
gzip -dc research/sources/official-site/responses.json.gz > /tmp/bma-official-responses.json
npm run data:official -- --responses /tmp/bma-official-responses.json --output public/data/official-site.json
```

The replay regenerates the same source feature content and per-layer hashes; `retrievedAt` changes to the replay completion time. A category-specific preliminary query also returned four R5 IDs. Complex SQL with a JSON-encoded geometry envelope encountered HTTP 403, so the completed acquisition used the importer's simpler `where=1=1` query with comma-separated bounds and local category filtering.

The response file is a JSON object mapping **exact complete request URLs** to their captured successful public JSON response bodies (either objects or raw JSON strings). Capture metadata, count queries, ID queries, and every geometry batch. This is an offline transport for the same importer, not permission to fabricate records: only actual public official responses should be used. Request URLs must match exactly, including query parameters and encoding. Any missing URL fails immediately; the replay never falls back to the network. HTTP-error pages are not successful response captures, and malformed JSON, ArcGIS errors, incomplete ID batches, invalid geometry, and missing mandatory layers are still rejected. No cookies, authentication tokens, authorization headers, or browser-session data belong in this file or are read by the replay transport. Replayed `retrievedAt` records validation/import completion; retain the capture's separate acquisition time when reporting source freshness.

Synthetic replay checks verify an identical validated bundle, rejection of a missing URL and truncated batch, and preservation of an existing good output after a replay failure. `npm run test:official-browser` invokes the independent browser scenario checks in `tests/official-site-browser.mjs`.

## Bundle and field semantics

- `schemaVersion: 1`; `status: 'ready'` only after complete validation; `retrievedAt` is the import completion time in ISO UTC, not the source survey/update date.
- `bounds` records the requested spatial filter. Features preserve full official geometry rather than clipping it to the box, so coordinates may extend beyond the requested region. The import supplies intersecting R5 features; it does not claim the entire rectangle is zoned R5.
- `sources` has one entry per official layer with `id`, exact layer `url`, `featureCount`, and `sha256`. Each hash is SHA-256 over UTF-8 `JSON.stringify` of that layer's imported FeatureCollection, after source tagging and (for zones) R5 filtering. It is an integrity checksum of normalized output features (including the collection structure), not authentication of a raw HTTP response or an official signature. Original feature properties and coordinates remain unchanged.
- `zones`, `roads`, and `buildings` are GeoJSON FeatureCollections in longitude/latitude WGS84. Each feature's `properties.sourceLayer` equals its exact official layer URL in `sources[].url`.
- All original feature properties are retained, including original object-ID fields such as `OBJECTID`, `UPDATE_YEAR`, and any road-width fields. The importer does not rename them, convert their units, infer missing values, or reinterpret a year as a Gregorian date. `UPDATE_YEAR` is upstream metadata, not confirmation that a feature remains current. Road width fields need their official definitions and units checked before legal use; geometric line width or rendered styling is not a legal road width.
- The building source retains original `UPDATE_YEAR` values: 5,099 records contain `2560` and 3,739 contain `0`. These have not been converted, corrected, or replaced with acquisition dates. Zones and roads do not have this field in the captured records. A successful December 2026 acquisition does not establish a December 2026 source survey or current building inventory.

Public availability does not establish a reuse licence. A public licence for these endpoint datasets has **not been stated or verified**. This import establishes retrieval provenance and structural completeness only. It does not establish cadastral accuracy, legal road width, building legality, current plan applicability, title boundaries, or full legal verification of a site; official documents and qualified review remain necessary for those conclusions.

## Source-quality handling

The real extract contains 3,739 positive BL_HEIGHT values, all in records with UPDATE_YEAR=0; 3,719 match PERIMETER within 0.001 m. This strongly suggests a field-quality problem, not actual building heights. Rendering excludes perimeter-like heights and the remaining undated height cohort. It uses valid storeys × 3.2 m where available, otherwise the explicit 6 m fallback; original height/year/perimeter fields remain unchanged in the bundle and archive. Popups disclose excluded height values through a quality warning. The 5,099 storey records are estimates of height, not direct measurements.

New, drawn and cleared studies default to independent Automatic frontage and Automatic ROW width. Automatic frontage searches all exterior plot edges, and a clear, unique mapped ROW match supplies a width within the supported **3–24 m** range. Resolution runs again after plot edits or official-data arrival. Surface width is never substituted for ROW. Surface-only, missing, conflicting, outside-coverage or out-of-range mapped widths require manual input; unresolved frontage requires a manual edge. Some road features share a name and identical geometry but disagree on width. Equally plausible conflicting width records remain ambiguous, regardless of input order; they cannot automatically supply a scenario width.

Selecting a frontage edge or entering a width independently pins that input to Manual; either input can return to Automatic. Legacy saved studies migrate to Manual frontage and Manual width, preserving their entered assumptions. When required road inputs are unresolved, the plot and concepts remain available but results, the scenario envelope and export are withheld to prevent stale mapped values from being used. Generated mapped-road evidence stays separate from user evidence records. Study exports include both source modes, current road resolution and provenance, and separate generated and user evidence. Automatic resolution is GIS screening, not legal right-of-way proof; public-road/network conditions and station eligibility remain separate assumptions.

The importer validates polygon topology with the same Turf primitives as the runtime (including collapsed rings, self intersections and invalid holes) before replacing a prior bundle. Runtime validation also checks any supplied source feature counts.

## Demo validation against the acquired data

The original fitting example crossed the recorded R5 boundary and intersected recorded buildings. The illustrative shape was translated 20 m east and 36 m south in UTM47, preserving its area and seven corners. The replacement lies wholly in ย.๕-๑๘ and has zero area overlap with this snapshot's building footprints. It still has no eligible BMA road match: frontage and width both use Manual, and the 8 m road/frontage remain explicit scenario assumptions, not mapped findings. Both residential concepts retain passing scenario budgets.

The retained narrow-road example lies within ย.๕-๑๙. Automatic frontage and ROW width resolve displayed edge 7 (zero-based index 6) and the BMA record for ซอยพระรามเก้า 57/2 (ซอยวิเศษสุข 1), with recorded ROW width 5 m. It overlaps 160.79 m² of recorded building footprints; the trace is illustrative and does not establish vacant land or demolition permission. The office concepts generated with a 12 m road are retained as edited concepts, keeping the wider-road failure visible at the resolved 5 m width. Selecting Manual width and entering 12 m rechecks those same designs. Neither sample boundary is cadastral.
