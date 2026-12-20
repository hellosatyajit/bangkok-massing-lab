# Task 1 — representative plot and narrow-road scenario

19 December 2026. Engineering/research notes, not the candidate's assignment one-pager.

**Task 1's representative-site work is complete locally.** The input is a user-drawn polygon. A deed number, verified cadastral parcel or ownership search is not required for this assignment demo. The earlier deed-retrieval completion gate is superseded. No submission, deployment or site certification is claimed.

## Trace and provenance

The **Load representative plot** action loads seven editable corners around a visibly wooded patch east of Rama IX Soi 57/2, between neighboring developed sites. Its northwest notch and unequal edges follow visible changes in the patch/building edges. Vegetation obscures some edges: this is an approximate visual trace, not proof of a single legal parcel. It is not asserted to be the property advertised as listing 1406767. The calculated study area is approximately **993 m²**; it was not adjusted to the seller's 776 m² or approximate 725 m² rectangle.

Required label in the app/export: **Representative plot, not a verified cadastral boundary**.

- [Imagery view](https://www.google.com/maps/@13.745312,100.637432,232m/data=!3m1!1e3), inspected 19 December 2026. North-up, 1280 × 800 browser viewport. Coordinates were read individually from Google Maps' right-click menu, in WGS84 latitude/longitude, then stored longitude first.
- Visible imagery attribution: Google Maps; ©2026 Airbus, CNES / Airbus, Maxar Technologies. The capture date/copyright year does not establish acquisition date. No imagery tiles or screenshot are bundled into the app.
- Local inspection screenshot: `/Users/satyajit/.t3/userdata/browser-artifacts/browser-screenshot-www-google-com-mxumojxd-76c6ec40.png`.
- [GeoJSON trace](sources/representative-plot/trace.geojson) and [runtime fixture](../src/demo.ts). The closing edge, corner 7 → 1, is the assumed frontage beside Soi 57/2. A traced edge is not an established legal road boundary.

| Corner | Screen x,y | Longitude | Latitude |
|---|---|---|---|
| 1 | 579,397 | 100.637268 | 13.745320 |
| 2 | 626,388 | 100.637394 | 13.745343 |
| 3 | 625,380 | 100.637392 | 13.745364 |
| 4 | 677,371 | 100.637531 | 13.745388 |
| 5 | 684,412 | 100.637550 | 13.745281 |
| 6 | 691,497 | 100.637569 | 13.745059 |
| 7 | 605,514 | 100.637338 | 13.745015 |

The zone selector explicitly selects **R5**, the sole supported category. Y5-19 is a seller/neighborhood lead, not verified whole-plot containment. The initial **5 m road** comes from a nearby seller statement; neither paved width nor legal ROW was surveyed. To isolate the road-width example, the demo explicitly assumes a qualifying public-road network and no eligible station exception. These editable assumptions are not site findings. Qualifying open area and measured design inputs are not invented.

## Primary-source road checks

Rechecked the retained legal instruments, rather than treating a listing or generalized “narrow road” claim as law. Source provenance, hashes, the plan corrigendum and 2026 amendment are in the [source register](sources/legal-validation/README.md) and [legal memo](legal-validation.md). Gazette text hosted by ASA is a copy of the primary instrument; consolidated ASA text is distinguished from an official-host download.

| Rule | Checked basis | Effect in this demo |
|---|---|---|
| Ordinary office ≤300 m² operating area | Plan §12(13), Gazette/PDF p21, visually rechecked | No R5 office road/station exception needed. This does not waive building-control or parking rules. |
| Office >300 to ≤1,000 m² | Plan §12(13)(ก), p21; corrected §36 and §37 | ≥12 m qualifying public-road/network branch OR eligible station within 500 m of platform boundary. With network assumed yes and station no, larger option fails at 5 and 11.5 m, and passes this scenario row at 12 m. At 12 m with network unknown, it returns Needs verification. Ordinary office >1,000 m² is not authorized by this exception. |
| Parking ≥15 cars | BMA ordinance §90, PDF p29, visually rechecked | Requires ≥6 m public access road continuing to a wider public road. Existing evaluator fails a width shortfall; width alone cannot prove full access. |
| High-rise/extra-large buildings | MR33 §2, consolidated PDF p2, visually rechecked; definitions §1 | ≥12 m continuous qualifying site side; public ROW ≥10 m through 30,000 m² and ≥18 m above, plus required network/access. MR33 §§3–4 add fire access and clearances. The low-rise demo does not treat these as a blanket road rule for every building. |
| Legal hierarchy | Building Control Act §§9–10, consolidated PDF p5, text rechecked | Ministerial rules and applicable local ordinances interact; the Act itself does not supply a universal 5/6/12 m threshold. Existing unresolved BMA/MR55 interpretations remain flagged. |

The green polygon remains a **scenario envelope**, using declared frontage and other-edge clearances. It is not renamed a complete statutory allowed envelope. BMA roadside heights/setbacks, openings, fire access and parking layout still require separate geometry and applicability work. Changing width updates the study envelope and office-use row; it does not automatically make all residential use prohibited on a 5 m soi.

## Working behavior and verification

- **95 unit tests passed**, including the seven-corner fixture, two fitting concepts, the 12 m boundary and unknown-network case, and removal of original-trace provenance after editing. `npm run build` passed, with the existing Vite bundle-size warning.
- `npm run test:browser` passed: load/replacement cancellation and confirmation, input reset without reusing old evidence, seven draggable vertices, both concepts, 5 → 12 m result/envelope change, unverified legal-site row, JSON provenance and reload persistence.
- `node tests/demo-real-map.mjs` passed with real OpenFreeMap requests at **2026-12-19 16:30 UTC**. Desktop 1440×1000 and mobile 390×844 inspected. Selected concept extrusion was **12.8 m**. Dragging a real marker changed the provenance label. No JavaScript page errors or horizontal overflow occurred.
- Remote context is sparse: at the close demo view, **0 building features / 3 roads**, explicitly reported as missing context; at zoom 17.7, **2 building features / 23 roads**. These are visible-feature counts, not coverage or surveyed-height guarantees. The new design is rendered in 3D even where surrounding building data is absent.

Live-check result: [JSON record](sources/representative-plot/real-map-results.json). Temporary inspection images: `/tmp/bangkok-task1/demo-desktop.png` and `/tmp/bangkok-task1/demo-mobile.png`. Reproduce with the commands above; remote coverage can change. The browser script serves the local app solely for testing and closes its browser/server afterward.

## Remaining limitation for the candidate to address in their own section 4

No authoritative boundary/ownership data was obtained. Plots are user-drawn, and the tool does not verify ownership, cadastral boundaries, zone containment or site overlays. This is a declared product limitation, not a missing deed field or a task 1 blocker. Do not claim that all deed data is categorically unavailable: the public retrievals here failed or required access, and that is narrower than proving no public search exists.

The candidate must write their own one-pager. It was not authored or changed in this work; raw transcripts were not edited. The hiring MCP's `time_left` tool was not exposed in the available tool inventory. Deadline calculations use the supplied 20 December 2026 11:56 UTC deadline and local UTC clock, not a fabricated server response.
