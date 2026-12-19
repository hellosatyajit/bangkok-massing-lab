# Illustrative residential demo and mapped context

The primary demo is a seven-corner illustrative user-drawn gap near Hua Mak, centered at 100.63322° E, 13.75212° N. The polygon is not a cadastral boundary, surveyed parcel, verified vacant site or ownership record. R5 is a study selection; containment and overlays have not been verified.

The local context file, `public/data/bangkok-context.geojson`, contains 20 real building footprints mapped by OpenStreetMap contributors, plus mapped roads. The context was retrieved on 2026-12-19 from [the OpenStreetMap map API](https://api.openstreetmap.org/api/0.6/map?bbox=100.631188,13.748554,100.635812,13.753046). Geometry is contributed mapping, not an actual survey. Every displayed building height is an estimated 6 m, recorded as `heightBasis: Estimated6m`; the heights are not measured or verified building heights.

Context attribution: © OpenStreetMap contributors. The source is licensed under the [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/). [View the context on OpenStreetMap](https://www.openstreetmap.org/#map=19/13.75212/100.63322).

The primary frontage is edge 0, from [100.6330876, 13.7519782] to [100.6333618, 13.7520066], facing nearby [OSM way 1201405674](https://www.openstreetmap.org/way/1201405674). Its midpoint is about 6.9 m from that mapped centerline. This proximity does not establish legal frontage, a road boundary or access rights. The assumed road width is 8 m, other clearances are 3 m, a qualifying road network is assumed, and an eligible station is assumed absent.

Both residential concepts are generated within the scenario envelope. All residual ground is assumed to qualify as open area; measured OSR and BMA open-area fields remain null. Illustrative planting equals half the residual ground. Total units and units of at least 60 m² both equal floor(gross area / 100), with a minimum of one. Usable area equals 80% of gross area, and parking spaces equal the greater of unit count and ceil(gross area / 120). These quantities are examples, not measured plans or a parking layout. Legal-site, road, opening, fire-access and parking-layout evidence remains unresolved.

The original imagery-traced representative plot and its provenance remain available as a separate narrow-road office example. Its concepts are generated using a 12 m road, then evaluated against the original 5 m assumption to demonstrate an office-use failure without moving or shrinking the concept.
