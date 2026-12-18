# Bangkok building uses and legal classifications

Research date: 18 December 2026. Research method: Exa search and Exa fetch, including Thai legal text hosted by Bangkok Metropolitan Administration (BMA), the Office of the Official Information Commission, ONEP, and the Association of Siamese Architects (ASA). This is a research note, not the candidate's submission one-pager.

## Main finding

“Condo”, “high-rise”, and “reinforced concrete” describe different things. The tool needs separate fields for **use**, **legal size/height class**, and **construction/design assumptions**. A condo can also be a collective residential building, a large building, a high-rise, and an extra-large building simultaneously. Changing geometry can change the applicable legal class even if the selected use stays “condo”.

For a feasible first scope, start with collective residential (condo/apartment) and one materially different use such as office, in a single verified zone. Do not present condo versus apartment as a large geometric difference by itself: unit ownership/registration differs, but both may fall under collective-residential building controls. A hotel is a different use requiring its own zoning, public-building, licensing and environmental checks.

## The categories the user should understand

| Product label | Legal meaning / relevant source | Consequence for the tool |
|---|---|---|
| Detached house | Residential building (อาคารอยู่อาศัย): normally usable for residence day and night, permanent or temporary. BMA §5(112), MR55 §1. | Apply the exact detached-house exceptions only when their conditions are met. A small house is not governed identically to an apartment block. |
| Apartment / rental residential | Collective residential (อาคารอยู่อาศัยรวม): multiple families in separate units; BMA also describes shared or separate sanitation/access/circulation and includes dormitories. BMA §5(113). | Unit count and residential use matter. Residential open-space, EIA and circulation requirements may apply. |
| Condominium | BMA §5(105) references the Condominium Act. Typical residential condos also meet collective-residential definition. | Do not treat ownership form as the sole massing rule. Distinguish residential use from condo registration; condominium-law compliance is a separate workstream. |
| Office | A distinct planning use. The 2013 comprehensive-plan definition of commerce explicitly excludes offices, hotels, markets and certain other activities. | A generic “commercial allowed” flag does not establish that an office is allowed. Check the zone's office clause and size/road conditions. |
| Hotel | Explicit example of a public building in BMA §5(109) and MR55 §1; separately regulated by hotel law and EIA. | Do not reuse apartment rules without checking hotel-specific provisions; room count is an EIA input. |
| Retail / commercial | BMA §5(106) defines commercial buildings; the planning instrument uses its own narrower definition of commercial activity. | Classify against each instrument, not one global English label. |
| Mixed-use | Can contain several uses; large/extra-large definitions expressly accommodate one or multiple activities. | Evaluate every component use and the combined building. Under MR33 §6, inclusion of residential use invokes the residential open-space rule. Mixed-use adds substantial complexity. |
| Public building | Functional gathering/use classification, not government ownership. Includes hotels, hospitals, schools, markets, malls, parking buildings, etc. | A privately owned hotel can be a public building. Do not label this “government building”. |
| Rowhouse / townhouse / shophouse | MR55 distinguishes ห้องแถว (predominantly non-fire-resistant materials), ตึกแถว (predominantly fire-resistant), and บ้านแถว (residential row type, front/rear spaces, no more than three storeys). | These have special dimensional/grouping/setback rules; they are not simply a condo stretched into a row. |

Sources: [BMA 2001 ordinance][BMA], [MR55][MR55], [Bangkok 2013 plan][PLAN].

## Size and height are computed classifications

| Class | Verified trigger | Citation / confidence |
|---|---|---|
| Large building (อาคารขนาดใหญ่) | BMA: total floor area in a building **>2,000 m²**, OR height **≥15 m** AND total floor area **>1,000 m²**. MR55 states the second area band as >1,000 and ≤2,000 m², logically complementing the first trigger. | BMA §5(101); MR55 §1. High confidence in thresholds. |
| High-rise (อาคารสูง) | Occupied/usable building with height **≥23 m**. Measure from construction ground level to roof-deck floor; for gable/hip roofs, to top of wall of highest storey. | BMA §5(110); MR33 §1. High confidence. |
| Extra-large (อาคารขนาดใหญ่พิเศษ) | Floor area **≥10,000 m²** in one building, for one or multiple uses. BMA phrases total all floors; MR33 says combined floors or an individual floor. | BMA §5(102); MR33 §1. High confidence. |
| Special building (อาคารพิเศษ) | A separate class demanding particular structural/safety standards, including examples such as a structure **>15 m**, a structural/roof span **>10 m**, and hazardous-material storage. | BMA §5(107); MR55 §1. Do not confuse with “extra-large”. |

The [legal-validation memo](legal-validation.md) confirms these thresholds and records the current evidenced planning baseline. **General BMA height is a different measurement:** §5(7) uses road level to the highest building part. Keep that separate from the ground-to-roof-deck high-rise measurement.

These classifications overlap. A 24 m residential block with 3,000 m² can be large and high-rise without being extra-large. An 11,000 m² low building can be extra-large without being high-rise. An “eight-storey” preset does not prove that a building is below 23 m; calculate actual height using the applicable legal measurement.

Boundary tests to preserve: 22.99 versus 23.00 m; 1,000 versus 1,000.01 m² at 15 m; 2,000 versus 2,000.01 m² below 15 m; 9,999.99 versus 10,000 m². Store input/derived precision separately from rounded display.

## What the high-rise / extra-large boundary changes

[MR33][MR33], as consolidated with amendments through No.69 (2021), provides these substantial spatial requirements:

- **§2 road access:** when total building floor area is ≤30,000 m², **one qualifying site side at least 12 m wide** on a public road with right-of-way ≥10 m, continuously connecting to another public road with right-of-way ≥10 m. Above 30,000 m², the required public-road right-of-way is ≥18 m. The qualifying 12 m width must continue into the site to the building area, unobstructed for fire access.
- **§3 fire access:** an uncovered road with traffic surface ≥6 m wide around the building; where applicable, measure its starting line from the planned road-widening boundary. Disjoint frontage segments do not prove §2's qualifying side.
- **§4 boundary clearance:** outermost building extent, above or below ground, ≥6 m from another owner's land or public road; foundations excluded.
- **§5 floor area ratio:** maximum total floor area of all buildings on the site / site area = 10:1. A lower zoning limit still matters; this does not grant FAR 10 everywhere.
- **§6 open space:** residential ≥30% of site area; nonresidential commercial/factory/public/other ≥10%; a building containing residential use follows the residential requirement.

These are additional legal tests, not interchangeable names for a single 6 m buffer. Fire-access continuity, corner turning/accessibility and road connectivity require more information than a plot polygon. A massing model can check dimensions it knows and flag unverified access conditions explicitly.

## Area accounting: do not use one number for everything

1. **Site area:** area of the land used as the building site; MR33 allows one or multiple contiguous title parcels. The user's drawn polygon is a modelling boundary, not evidence of title ownership.
2. **FAR counted floor area:** the Bangkok 2013 plan defines FAR as all floors of all buildings divided by site area. Resolve any permitted exclusions under the applicable instrument; do not casually exclude parking, balconies or cores.
3. **MR33 building area:** occupiable/usable floor within outer beam/floor/wall boundaries, including verandas/balconies; excludes uncovered roof-deck floor and external stairs under its own definition. Do not assume the same exclusions automatically govern every instrument.
4. **EIA usable area:** the EIA residential/hotel threshold says พื้นที่ใช้สอย (“usable area”), not saleable apartment area. Maintain a separate metric or explicitly state the conservative approximation until its detailed interpretation is verified.
5. **Open space ratio (OSR):** Bangkok-plan uncovered open area divided by total building floor area, not plot area. BMA/MR33 minimum open-space percentages use plot area. These are different constraints, and the applicable minimums must all be satisfied.
6. **Saleable/rentable area:** a design/business estimate after cores, circulation, services, etc.; it is not FAR area. Never advertise gross massing area as sellable condo area.

The BMA 2001 ordinance must be read with national regulations. In particular, do not blindly implement the national MR55 open-space denominator where BMA imposes its own local rule. The parent research examines BMA §§49–56 in detail.

Sources: MR33 §1, §§5–6; Bangkok-plan §4 and BMA English explanation [PLAN-EN].

## EIA is an approval requirement, not a blanket height prohibition

The official ONEP-hosted **2023 notification published 5 January 2024**, Annex 4, gives:

| Use | Trigger | Citation |
|---|---|---|
| Hotel or resort under hotel law | **≥80 rooms OR ≥4,000 m² usable area** | Annex 4, item 30 |
| Collective residential under building-control law | **≥80 dwelling units/rooms OR ≥4,000 m² usable area** | Annex 4, item 31 |

The report is required at the construction-permit / applicable building-notification stage. “79 units” does not avoid EIA if usable area is 4,000 m² or more. Neither threshold requires that the building be a high-rise.

The legal-validation pass visually checked Annex 4 items 30/31 in the official ONEP PDF (page24), and all pages of the [official 2025 amendment](https://ratchakitcha.soc.go.th/documents/77555.pdf), published 31 July 2025, effective 1 August 2025. The amendment replaces entries 20 and 27 and removes older retail definitions; it does **not** replace entries 30/31. The [ONEP current index][EIA-INDEX] and [ASA consolidated extract][EIA-ASA] corroborate this baseline. Confidence is high in the cited thresholds; this is not an exhaustive later-enactment audit.

Annex 4 item 27 also covers specified high-rise / extra-large buildings according to location or use, including certain commercial, office and mixed-use cases. Its compound wording needs exact interpretation before implementing an office EIA predicate. Do not simplify it to “every building ≥23 m requires EIA” or “only condos require EIA”.

The app should show “EIA required” as an approval dependency. A passing geometric checklist does not mean EIA approval has been obtained. If a proposed design exceeds these thresholds, identify the dependency rather than labelling the geometry automatically illegal.

## Parking: verified BMA clauses and remaining interpretation work

Additional Exa fetch examined **BMA 2001 ordinance, chapter 9, §§83–90**, printed pages 27–29. These are materially different residential/office requirements; they should not be replaced by an arbitrary parking percentage.

| Provision | Verified text / implication |
|---|---|
| §83(3): residential applicability | Lists collective residential or condominium buildings “ที่มีพื้นที่ห้องชุดแต่ละห้องชุดตั้งแต่ 60 ตารางเมตรขึ้นไป” — units with floor area from **60 m² upward**. The application to a building containing a mixture of smaller and larger units should be checked against official interpretation before coding a per-unit rule. |
| §84(3): residential count | **One car space per dwelling unit**, read together with §83 applicability. Do not report this as an unconditional one-space-per-unit rule for every small apartment. |
| §83(6): office applicability | Offices with combined working-room area **≥300 m²**. |
| §84(6): office count | **One car space per 60 m²** of building area under the parking provision's applicable area calculation. |
| §83(16), §84(16): large buildings | Large buildings are a separate applicable category. Require **one space per 120 m²**, or the total required by component uses, **whichever is greater**; the clause states exceptions for factories/warehouses. Small residential units do not establish zero parking if the building is large. |
| §85: combined uses and rounding | Compare total by uses versus building category and use the larger required count. **Round a fractional space up within each use category.** |
| §83 final paragraph: counting areas | For the listed use categories including offices, combine same-use rooms in the building, excluding toilets, lifts, vaults and document-storage rooms not entered/used by people. A generic “GFA” input without category-specific area definitions is insufficient for exact calculations. |

Parking is a layout and access problem as well as a count:

- **§86:** perpendicular stalls at least **2.40 × 5.00 m**; parallel or angle <30° at least **2.40 × 6.00 m**; angled ≥30° at least **2.40 × 5.50 m** (perpendicular has its explicit first case). Stalls must connect directly through circulation to access/turning areas.
- **§88:** vehicle entrance/exit at least **6 m** wide, or **3.50 m** for one-way traffic. Aisles vary with parking angle: **3.50 m** below 30°, **5.50 m** for 30°–60°, **6 m** above 60°.
- **§90:** parking/access serving **15 or more cars** must connect to a public way **at least 6 m wide**, continuing to a wider public way. This is distinct from MR33's high-rise/extra-large road rule.
- **§89:** entry centreline must avoid intersections and be at least **20 m** from the start of the public-intersection curve/corner. Site frontage alone therefore does not prove an access point works.
- **§99:** ramps and intermediate landings impose additional geometry; a parked-car rectangle area sum does not demonstrate usable parking capacity.

Consequently, an office/residential switch can legitimately alter required parking, circulation allocation and feasible development area even where FAR and outer setbacks are unchanged. For the assignment, reserve and display parking capacity/area transparently; claim a parking pass only when actual capacity and access are checked, otherwise identify an unresolved layout requirement. A “30 m² per car” allowance, if used, is an explicit design estimate, not the statutory stall dimension.

Confidence: high in the ratios and thresholds transcribed from the linked BMA text; incomplete as a current-law implementation specification. Still verify mixed-unit residential interpretation, exact area exclusions for each comparison, amendments/exemptions, accessible parking, and any project-specific EIA parking conditions. This note does not establish that the 2001 PDF includes every subsequent amendment.

## Practical implementation implications

- Data model: `use`, `heightMeasuredForClassification`, `heightFromRoadToHighestPart`, road/ground datum, per-floor gross polygons/areas, total area by legal definition, units/rooms, plot/site area, road right-of-way, frontage length, and legal class flags.
- Apply rule families by condition: zone/use controls; BMA general building controls; MR33 when height/area thresholds trigger; EIA; parking/fire/access overlays.
- Recompute classification after generating a design. A geometry optimizer must not quietly cross 23 m or 10,000 m² without applying the resulting requirements.
- For a 48-hour assignment, a fully sourced residential path with a clear office alternative is more defensible than many unsupported use labels. Validate office-specific provisions before claiming office support.
- Distinguish checked, failed, and unresolved conditions in addition to the requested pass/fail checks. A missing frontage/network survey must not become an automatic green tick.
- Store rule provenance beside the number: instrument, year, section, applicability, measurement definition, source link and unresolved amendment status.
- Separate minimum legal vertical dimensions from chosen design assumptions. MR55 §22 lists 2.60 m for residential/hotel rooms and 3.00 m for offices in its defined vertical measurement; the BMA provision and actual floor build-up must be checked before using these as generation defaults. A realistic 3.0–3.2 m residential floor-to-floor assumption is a design choice, not a verified universal legal rule.
- MR55 §19 requires at least 20 m² inside each residential unit; this does not justify estimating unit count as gross floor area / 20. Cores, corridors, service spaces and the BMA rule still need accounting.

## Product research implications for uses and area accounting

[Archistar](products/archistar.md) documents separate site-wide and building-type-dependent planning rules. [TestFit](products/testfit.md) describes procedural building types plus unit, parking and circulation assumptions. These support a model that distinguishes intended use, statutory building class and geometric typology: an office label, high-rise threshold and courtyard footprint are different dimensions.

[Giraffe's area documentation](products/giraffe.md) uses an efficiency-based GFA convention and separate saleable efficiency. [Forma Zoning Check](products/forma-zoning-check.md) sums actual floor plates when available, otherwise estimates from footprint and floors. Neither supplies Bangkok's legal area definitions. Preserve separate physical, countable, parking-relevant and saleable ledgers, and label any estimated unit count or net area.

Forma Zoning Check also keeps parking explicitly incomplete without unit counts and inventory. That is a useful precedent for our limited massing scope: the use switch may change parking requirements, but an area allowance alone cannot justify a parking-layout pass. The primary-law provisions above remain the authority.

## Sources and limitations

| Source | Date / status | What was checked |
|---|---|---|
| [BMA Building Control Ordinance][BMA] | B.E.2544 / 2001, hosted by BMA | §5 definitions, including (101)–(113); not a verified complete current amendment consolidation |
| [Ministerial Regulation 55][MR55] | B.E.2543 / 2000; gazette 7 August 2000, government-hosted Council of State text with amendment footnotes | §1 definitions, §§19/21/22 and relevant measurements; local BMA rules may differ |
| [Ministerial Regulation 33 consolidated][MR33] | B.E.2535 / 1992; gazette 17 February 1992; ASA consolidation includes No.50 (1997) and No.69 (2021) | §§1–6 definitions, access, clearances, FAR and open space |
| [Bangkok Comprehensive Plan][PLAN] | B.E.2556 / 2013; gazette 16 May 2013, BMA-hosted official text | §4 definitions; current plan status handled in parallel zoning research |
| [BMA plan English explanation][PLAN-EN] | 2013 plan explanatory document | FAR/OSR/biotope explanatory definitions; explanation is not controlling Thai text |
| [ONEP EIA notification][EIA-2024] | B.E.2566 / 2023; gazette 5 January 2024 | Annex 4 items 30/31 residential/hotel thresholds |
| [ONEP legislation index][EIA-INDEX] | Lists amendment gazetted 31 July 2025 | Establishes need to consider newer amendment |
| [ASA consolidated EIA extract][EIA-ASA] | 2023 notification + 2025 amendment | Items 27–31; same 80-room / 4,000 m² values |

Exa's Thai OCR contains obvious spelling errors. The follow-up [legal-validation pass](legal-validation.md) rendered and visually checked critical geometry, parking, classification-access and EIA pages; the [source register](sources/legal-validation/README.md) identifies those pages. Remaining interpretation questions are explicit, and Thai originals control. One Exa search returned a free-MCP rate-limit error; Exa fetch continued to work. No unsupported claim that the amendment inventory is complete through 18 December 2026 is made.

[BMA]: https://webportal.bangkok.go.th/public/user_files_editor/75/basic_info/Laws/03_Yota/Legis_Building_2544.pdf
[MR55]: https://infocenter.oic.go.th/FILEWEB/CABINFOCENTER71/DRAWER055/GENERAL/DATA0000/00000019.PDF
[MR33]: https://download.asa.or.th/03media/04law/cba/mr/mr35-33-upd69.pdf
[PLAN]: https://webportal.bangkok.go.th/public/user_files_editor/76/law/y10.pdf
[PLAN-EN]: http://cpd.bangkok.go.th:90/web2/NEWCPD2556/The%20Bangkok%20Comprehensive%20Plan%202013_a4_pdf.pdf
[EIA-2024]: https://www.onep.go.th/wp-content/uploads/2024/01/2567-01-05-p240-mnre-announcement.pdf
[EIA-INDEX]: https://eiathailand.onep.go.th/Editor_Page.aspx?MenuId=30
[EIA-ASA]: https://download.asa.or.th/03media/04law/fubr/b5_eqma66-68t.pdf
