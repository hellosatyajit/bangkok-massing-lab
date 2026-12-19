# Bangkok context

`bangkok-context.geojson` contains 20 closed building ways and 72 highway ways
from the [OpenStreetMap API bounding-box response](https://api.openstreetmap.org/api/0.6/map?bbox=100.631188,13.748554,100.635812,13.753046),
retrieved **19 December 2026**. Request bounds are west 100.631188, south
13.748554, east 100.635812, north 13.753046. Source XML filename:
`nearby-northwest-250m-bbox.osm`.

Attribution: [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright).
The data is available under the [Open Database License (ODbL) 1.0](https://opendatacommons.org/licenses/odbl/1-0/).

Conversion preserves each way's OSM ID, node order and original longitude/latitude
coordinates. Closed ways tagged `building` become Polygon features; ways tagged
`highway` become LineString features (including footways and service roads).
Complete ways are retained, including their parts outside the requested bounds.
No geometry was generated, simplified, clipped, or traced. An empty `name` means
the source way has no name tag. Node, relation, and other way features are omitted;
this is a partial context dataset, not a complete building or road survey.

Building extrusion heights use an explicit OSM `height` in metres when present,
otherwise `building:levels × 3 m`, otherwise a **6 m visualization estimate**.
`heightBasis` records `OSM height`, `OSM levels ×3m`, or `Estimated6m` respectively.
All 20 buildings in this extract lack both height and level tags, so all use the
disclosed 6 m estimate. These heights are not measurements. Footprints and road
centre lines do not establish parcel ownership, legal access, road width, zoning,
current conditions, or legal buildability.
