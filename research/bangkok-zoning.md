# Bangkok zoning research

Research date: 18 December 2026. This is working research, not the candidate's submission write-up. Search and document retrieval used Exa. Thai legal passages below are paraphrased in English; the Thai text controls. Confidence labels distinguish an exact source finding from an implementation recommendation.

## The most consequential finding: do not mix the existing and draft plans

The evidenced implementation baseline is the **Bangkok Comprehensive Plan B.E.2556 (2013), its 9 October 2013 corrigendum, and the enacted 2026 partial amendment**. The **fourth revision remains a separate draft** in the latest retrieved official status. The [legal-validation memo](legal-validation.md) records the source checks, corrections and limits of the currency review.

- Official BMA notice dated **3 August 2026** describes a 90-day public inspection of the **draft fourth revision**, from **10 August to 9 November 2026**. The search engine's indexing date is later; use the date in the page body. [BMA notice](https://webportal.bangkok.go.th/cpud/page/sub/18974/-/0/info/541078)
- The official BMA project tracker describes drafting a Bangkok ordinance in FY **2570 / 2027** for subsequent consideration and enactment. Its **22 October 2026** progress entry still describes objections being received during the 90-day inspection. [BMA tracker](https://policy.bangkok.go.th/monitor/tbproject/view?ID=65335)
- Reporting on 3 February 2026 said the replacement plan was expected around mid-2027. The planned March public review in that report was superseded by the later BMA notice above. [The Nation](https://www.nationthailand.com/news/general/40062056)
- A **17 December 2026** property-industry article expressly calls the inspection materials proposed provisions, not confirmation of enactment. This is corroboration, not an official legal instrument. [Cushman & Wakefield](https://www.cushmanwakefield.com/en/thailand/insights/what-would-stop-bangkok-from-building-the-worlds-tallest-tower)

The 2013 plan has residential codes **ย.1–ย.10** and commercial codes **พ.1–พ.5**. Draft reporting includes codes such as **ย.15 and พ.8**. Copying a modern-looking draft map and applying the 2013 table would silently produce wrong results.

**Enacted amendment found during legal validation:** the [Bangkok ordinance B.E.2569](https://ratchakitcha.soc.go.th/documents/108120.pdf) was gazetted **13 March 2026**, effective **14 March 2026**. It changes factory permissions (including ย.5 §12(1)), adds a specified public-health-use exemption as §33/1, and changes factory annex entries. It does not change the ordinary residential/office gates or ย.5 FAR/OSR/planting figures below. The 2013 corrigendum also corrects §36 road-exception wording and §40's open-space-map reference. Continuation is supported by **2015 Town Planning Act No.4 §14 and 2019 Town Planning Act §111**; the original five-year clause does not alone establish expiry. The [BMA November 2026 report](https://policy.bangkok.go.th/watch/tbprojkpireport/view?ID=545541) still records the fourth-revision objection process and a 2027 enactment target. These findings improve the version record but do not establish an exhaustive latest-Gazette or site-overlay audit.

## What a zone actually means

A Bangkok administrative district (เขต), a neighborhood, a color, a land-use category, and a particular mapped land-use area are different things.

For example, **ย.5** is a medium-density residential category; **ย.5-1** is one mapped area in that category. Section 7 lists ย.5-1 through ย.5-37. A district can intersect multiple colors and categories. Orange alone does not identify the FAR: it includes ย.5, ย.6, and ย.7.

The official instrument also includes maps for **open spaces, transport projects, and utilities**, not just the colored land-use map. Section 6 makes these part of the applicable plan. A tool that reads only a color misses relevant restrictions.

### 2013 land-use taxonomy

Source: section 7, Gazette pages 4–7 of the official [2013 regulation](https://webportal.bangkok.go.th/public/user_files_editor/76/law/y10.pdf). High confidence for category mapping.

| Codes | Color | Category |
|---|---|---|
| ย.1–ย.4 | Yellow | Low-density residential |
| ย.5–ย.7 | Orange | Medium-density residential |
| ย.8–ย.10 | Brown | High-density residential |
| พ.1–พ.5 | Red | Commercial |
| อ.1–อ.2 | Purple | Industrial |
| อ.3 | Plum / med-maparang | Warehousing |
| ก.1–ก.3 | White with green border/diagonal stripes | Rural/agricultural conservation |
| ก.4–ก.5 | Green | Rural/agricultural |
| ศ.1–ศ.2 | Light brown | Thai cultural-identity conservation |
| ส. | Blue | Government institutions, public utilities and facilities |

Each category's main purpose is not a complete list of permitted uses. The legal text commonly defines **prohibited uses with exceptions**. A residential category may allow a hotel or office under precise size/road conditions; treating all nonresidential uses as prohibited is wrong.

### Residential base FAR and OSR reference

This table is a research index, not a full rules engine. Values were cross-referenced against the [Association of Siamese Architects summary table](https://download.asa.or.th/03media/04law/cpa/BMA_LandUse_2556.pdf). ย.1 and ย.5 were directly read in the official regulation; ย.6's ending was also retrieved. Before implementing other categories, read their complete original sections. The summary's extracted OSR label appears to say “not exceeding”; the regulation itself says **not less than**. Prefer the regulation.

| Category | Base maximum FAR | Minimum OSR (% of total floor area) |
|---|---:|---:|
| ย.1 | 1 | 40 |
| ย.2 | 1.5 | 20 |
| ย.3 | 2.5 | 12.5 |
| ย.4 | 3 | 10 |
| ย.5 | 4 | 7.5 |
| ย.6 | 4.5 | 6.5 |
| ย.7 | 5 | 6 |
| ย.8 | 6 | 5 |
| ย.9 | 7 | 4.5 |
| ย.10 | 8 | 4 |

## A manageable choice: a verified polygon in ย.5

**Recommendation, not a claim of completed parcel verification:** implement one actual mapped **ย.5** area, with condominium/apartment as the principal use and a genuinely different use such as a small office as a secondary supported case. The rule family is now sourced; the exact geographic polygon must still be selected and checked on the official map. Do not label all of Lat Phrao, Huai Khwang, or any other district ย.5. I have not verified a particular “ย.5-N” polygon or land parcel and do not recommend inventing one.

Why ย.5 is useful: meaningful urban residential density, a clear FAR/OSR pair, and visibly different rules for residential, office, hotel, and commercial uses. It can demonstrate real regulatory reasoning without attempting the citywide matrix.

### Exact rules found for ย.5

Source: **section 12**, Gazette pages **20–23**, [official PDF](https://webportal.bangkok.go.th/public/user_files_editor/76/law/y10.pdf). These are high-confidence readings of the text, but still need to be combined with the other legal layers.

| Rule | What the source says | Implementation implication |
|---|---|---|
| FAR | Total floor area / site area ≤ **4:1** | Sum actual qualifying areas of every floor and every building. FAR is a budget, not a height. |
| OSR | Uncovered open space / total floor area ≥ **7.5%** | Required open area = 0.075 × actual total floor area. Do not use 7.5% of plot area. |
| Building-control open space | The above cannot be below the minimum uncovered-open-space requirement under building-control law | Apply both constraints; satisfying the zoning OSR alone is not a legal pass. |
| Permeable planting | At least **50% of the open area** must be water-permeable for planting | Calculate from the actual qualifying open area provided, not merely the minimum required by the OSR formula. Separate uncovered space from permeable planting space in metrics and geometry. |
| Subdivision | Aggregate FAR/OSR constraints continue across subdivisions/transfers of already-used land | Drawing a smaller polygon is not necessarily a fresh development entitlement. Flag existing-development/title-history assumptions. |
| Multi-residential use | Floor area **over 10,000 m²** prohibited unless adjoining public road **ROW ≥30 m**, or within **500 m** measured from the mass-transit station **platform boundary** under §37; separate public low-income-housing exception | This is a use-permission gate. The road alternative also needs §36 checks; the station alternative uses §37. Neither erases building-control road/access requirements. |
| Ordinary office | Operating area **over 300 m²** prohibited except **>300 to ≤1,000 m²** adjoining public road **ROW ≥12 m**, or within the station-distance condition | Apply §36 to the road alternative and §37 to station distance. The ordinary-office exception stops at 1,000m² even near a station. Specialized research/design offices have separate exceptions. |
| Hotel | More than **50 rooms** prohibited, with exceptions: **51–80** rooms on **ROW ≥16 m** or station-distance condition; **>80** rooms on **ROW ≥30 m** or station-distance condition | Room count matters, not only floor area. Hotel brings additional regulatory work; avoid adding it casually. |
| Ordinary commerce | Operating area **>2,000 m²** prohibited, except **>2,000–5,000** on **ROW ≥16 m** or station-distance condition; **>5,000–10,000** on **ROW ≥30 m** or station-distance condition | “Commerce” is defined separately from office/hotel. Do not collapse all into one commercial selector. |

Section 4 defines “commerce” to exclude hotels, entertainment venues, offices, markets, fuel/gas stations and scrap trading. It defines FAR using the combined floor area of every storey of every building, and OSR using **uncovered** open land divided by that combined floor area.

**No blanket ย.5 height cap was found in section 12.** It would be incorrect to infer unlimited height. The height and setbacks must come from building-control regulations, road geometry, overlays and the building's legal class. A convenient 23m design ceiling can be an explicitly chosen product scope for avoiding high-rise classification; it must not be presented as the ย.5 zoning height limit.

### Worked interpretation (not a full compliant design)

For a 1,600m² plot in ย.5, the base FAR budget is 6,400m². If a residential candidate actually has 4,800m² qualifying floor area, zoning OSR gives a 360m² minimum uncovered open area. However, **BMA Building Control Ordinance §52(1)** requires residential open space of at least **30% of plot area**, or **480m²** here. Both tests apply. Subject to confirming the qualifying-space definitions and any other applicable rules, the governing minimum in this example is therefore max(360,480) = **480m²**, not 360m². At full FAR of 6,400m², the zoning OSR minimum is also 480m². [BMA ordinance](https://webportal.bangkok.go.th/public/user_files_editor/75/basic_info/Laws/03_Yota/Legis_Building_2544.pdf); see the separately researched [regulatory geometry memo](problem-and-regulatory-geometry.md).

The planting denominator is **the actual qualifying open area provided**: if the candidate provides exactly 480m², at least 240m² must be permeable for planting; if the setbacks/design leave 600m² of qualifying open area, the corresponding planting minimum is 300m². Do not freeze planting at 50% of the OSR-only minimum. Report actual open area, each applicable required minimum, and actual permeable planting area as separate metrics. These checks still do not determine a unique footprint or building height, and the plan's uncovered-space definition must be checked independently of what counts under the building-control ordinance.

Exa cross-reading location: fetching the official plan PDF with **offset=40400, maxCharacters=8500** starts just before **§12 (ย.5)** and includes its office exceptions in §12(13)(ก)–(ค). The later fetch **offset=42000, maxCharacters=30000** includes the office paragraph, the FAR/OSR/planting conclusion on Gazette page 23, and proceeds into ย.6. These are character offsets in Exa's extracted text, not PDF byte offsets.

## Legal and geometry traps to carry into implementation

- **Road width means legal right-of-way (เขตทาง)** in these clauses, not the apparent paved carriageway, OSM `lanes`, or distance between rendered curb lines.
- **§37 specifies the station platform boundary** (แนวเขตชานชาลาสถานีรถไฟฟ้าขนส่งมวลชน), refining the use clauses' general station wording. A station centroid, entrance, property perimeter or walking time cannot silently replace it. Platform geometry and treatment of partly intersecting parcels must be verified.
- **Corrected §36 adds frontage and continuous road-network conditions** to road-based use exceptions; `roadWidth >= threshold` alone is insufficient. Its branches include qualifying parcel-side lengths, connecting roads, distance limits and planned widening lines. See the [legal validation](legal-validation.md) before implementing the road alternative.
- Do not automatically claim every modern BTS/MRT stop is eligible under the relevant operative definition/map. Establish which station and plan dataset is being used.
- **Bonuses are conditional entitlements**, not a free global FAR multiplier. Specific bonus clauses, evidence and caps were not completed in this pass; Exa hit its free MCP rate limit on that follow-up search. A defensible first implementation uses base FAR and explicitly reports bonuses as excluded/not assessed.
- Check **watercourse setbacks, protected/historic areas, airport/aviation surfaces, road-widening reservations, and other site-specific controls** before choosing the example site. This research identifies the need; it does not establish each overlay's boundary or numeric rule.
- A plot crossing categories should be detected and reported unsupported initially, rather than assigned solely from its centroid.
- Distinguish a geometrically possible envelope from permission to fill it all: FAR and open-space budgets constrain total development, not just a single polygon extrusion.
- A negative use-rule result should stop generation or label the concept ineligible. A visually attractive mass inside setbacks is not sufficient.

## Official map/data routes

1. [BMA GIS download portal](https://cityplangis.bangkok.go.th/cpdPortal/index.php/map-download/) lists the 2013 land-use, open-space, transport-project and utility maps, district maps, and accompanying boundary descriptions. Page says data updated 16 August 2018. The accompanying legal descriptions matter if map boundaries are ambiguous.
2. [BMA zoning ArcGIS application](https://gidapp.bangkok.go.th/bmaZoning/) is an official candidate for checking specific coordinates. Exa retrieved the application shell, not underlying feature geometry. No API/export license or dataset completeness was verified here.
3. Official district PDFs found by Exa include [Lat Phrao](https://webportal.bangkok.go.th/public/user_files_editor/354/DISTRICT_CPD/2556/1038.pdf), [Huai Khwang](https://webportal.bangkok.go.th/public/user_files_editor/354/DISTRICT_CPD/2556/1017.pdf), and [Bang Kapi](https://webportal.bangkok.go.th/public/user_files_editor/354/DISTRICT_CPD/2556/1006.pdf). Text extraction cannot establish which colored polygon contains an exact site; inspect the actual map and its legal boundary description.
4. BMA's official planning-check portal says its web content cannot replace official documents. That aligns with presenting the tool as sourced early feasibility, not a permit approval.

## Remaining decisions and verification

1. Version the rules as 2013 + corrigendum + 2026 partial amendment, with the verified continuation provisions. Complete any remaining official currency/overlay checks for the selected site; keep the fourth-revision draft separate.
2. Select and record one exact ย.5 mapped area, an example plot entirely inside it, coordinates, official map reference and all intersecting overlays.
3. Verify legal public-road status/ROW and the plot's frontage relationship. Keep any user-supplied assumption visible.
4. Read the applicable building-control clauses and BMA ordinance together with section 12. Rules are cumulative.
5. Encode the source date, clause, applicability conditions, inputs, numeric result and confidence with each rule. Separate “pass”, “fail”, and “not assessed” so missing data cannot become a green check.
6. Keep the source Thai text alongside English summaries for critical thresholds; translation and OCR errors can reverse conditions.

The narrow and well-supported deliverable is a transparent **one-zone development-feasibility engine**. It is not necessary to encode every Bangkok zone, but it is necessary to know why the chosen zone's numbers are correct and what other laws still apply.
