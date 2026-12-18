# Bangkok legal-validation source register

Retrieved **18 December 2026** for the [validation memo](../../legal-validation.md). These files preserve the actual documents consulted, not an assertion that every Bangkok law or amendment has been collected. Thai text controls.

The [manifest](manifest.json) records URLs, byte counts, SHA256 and unsuccessful direct downloads. Government BMA PDF requests returned 403 and the DPT download failed; Exa could retrieve relevant government-hosted text, and ASA copies supported PDF inspection. An ASA consolidation is distinguished from a direct Gazette download below.

| Document | Origin | Inspection / scope |
|---|---|---|
| [MR33 consolidated throughNo.69](mr33-asa-through69.pdf) · [source URL](https://download.asa.or.th/03media/04law/cba/mr/mr35-33-upd69.pdf) | ASA consolidation | PDF2 visually checked for §§2–6; definitions read as text. |
| [MR55 government-hosted text](mr55-oic.pdf) · [source URL](https://infocenter.oic.go.th/FILEWEB/CABINFOCENTER71/DRAWER055/GENERAL/DATA0000/00000019.PDF) | Official Information Center / Council of State text | Definitions and relevant clauses read; consolidation currency not independently guaranteed. |
| [BMA Building Control Ordinance 2001](bma-ordinance-2544-asa.pdf) · [source URL](https://download.asa.or.th/03media/04law/cba/bb/bb44-03.pdf) | ASA transcription/publication; BMA-hosted text also consulted via Exa | PDF14–16 and 27–28 visually checked. §5 definitions and other cited provisions read as text. Not a complete amendment consolidation. |
| [BMA2023 repeal ordinance](bma-repeal-2566.pdf) · [source URL](https://download.asa.or.th/03media/04law/cba/bb/bb66.pdf) | ASA copy of Gazette instrument | Both pages read as text; named repeals, not general 2001 repeal. |
| [MR55 consolidated throughNo.68](mr55-asa-through68.pdf) · [source URL](https://download.asa.or.th/03media/04law/cba/mr/mr43-55-upd68(bm).pdf) | ASA consolidation | Used for comparison and amendment inventory; unresolved BMA/local exceptions remain flagged. |
| [2015 Town Planning Act No.4](planning-act-2558-senate.pdf) · [source URL](https://web.senate.go.th/bill/bk_data/121-6.PDF) | Government Senate-hosted Gazette copy | PDF6 / Gazette 81, §14 visually checked. |
| [2013 plan and 9 October corrigendum](bangkok-plan-2556-asa.pdf) · [source URL](https://download.asa.or.th/03media/04law/cpa/mr56-bma.pdf) | ASA copy of Gazette instrument | PDF21,23 (ย.5);72–73 (§§36–37);82 (corrigendum), visually checked. Definitions/remaining cited clauses also read as text. |
| [2026 amendment mirror](bangkok-plan-amendment-2569-asa.pdf) · [source URL](https://download.asa.or.th/03media/04law/cpa/bb69-bma.pdf) | ASA copy, identical hash | Duplicate retained to document independent source match. |
| [2019 Town Planning Act](planning-act-2562-asa.pdf) · [source URL](https://download.asa.or.th/03media/04law/cpa/cpa62.pdf) | ASA copy of Gazette instrument | PDF43 / Gazette 69, §111 visually checked; DPT/BMA web text also consulted. |
| [Building Control Act consolidated through 2017](building-control-act-asa.pdf) · [source URL](https://download.asa.or.th/03media/04law/cba/cba22-upd60.pdf) | ASA consolidation | §§9–10 read as text; used for hierarchy, not as certification of all current law. |
| [EIA2023 notification, gazetted 2024](eia-2566-onep.pdf) · [source URL](https://www.onep.go.th/wp-content/uploads/2024/01/2567-01-05-p240-mnre-announcement.pdf) | Direct ONEP-hosted Gazette PDF | PDF24 visually checked, Annex 4 items 30–31. |
| [2026 plan partial amendment](bangkok-plan-amendment-2569-gazette.pdf) · [source URL](https://ratchakitcha.soc.go.th/documents/108120.pdf) | Direct Royal Gazette | All 6 PDF pages visually checked; Gazette pp 40–44 plus annex. |
| [EIA2025 amendment](eia-amendment-2568-gazette.pdf) · [source URL](https://ratchakitcha.soc.go.th/documents/77555.pdf) | Direct Royal Gazette | All 4 PDF pages visually checked; §4 establishes next-day commencement. |

## Other consulted official/status sources

- [2019 Act, official DPT URL](https://www.dpt.go.th/dpt_law_download/law-2562.pdf) and [BMA legal transcript](https://gov.bangkok.go.th/LegalDetail?id=da385b9a-0a61-4c8e-9efc-9fa303717b20). Direct-download failure does not change the manifest into a successful download.
- [BMA 2013 plan PDF](https://webportal.bangkok.go.th/public/user_files_editor/76/law/y10.pdf) and [BMA 2001 ordinance PDF](https://webportal.bangkok.go.th/public/user_files_editor/75/basic_info/Laws/03_Yota/Legis_Building_2544.pdf), consulted through Exa text retrieval.
- [BMA2026 amendment project entry](https://policy.bangkok.go.th/watch/pub-project/legacy?id=56802), including the 24 April entry confirming 13 March Gazette publication.
- [BMA fourth-revision progress](https://policy.bangkok.go.th/watch/tbprojkpireport/view?ID=545541),24 November report /26 November update 2026. This is process evidence, not a legal instrument.
- [ONEP EIA legislation index](https://eiathailand.onep.go.th/Editor_Page.aspx?MenuId=30), listing the 2025 amendment.
- [ASA planning register](https://asa.or.th/laws-and-regulations/cpa/), [plan instrument register](https://asa.or.th/mr-cp/), and [building-control register](https://asa.or.th/laws-and-regulations/cba/). These are discovery aids; the instrument itself governs if index labels conflict.

## Critical Thai wording and measurement checks

- Plan §37: “ให้วัดระยะจากแนวเขตชานชาลาสถานีรถไฟฟ้าขนส่งมวลชน” — measure from the station **platform boundary**.
- BMA §5(7): “จากระดับถนนขึ้นไปถึงส่วนของอาคารที่สูงที่สุด” — general height from road level to the highest building part. This differs from the high-rise definition.
- BMA §53: “มากกว่า 1 ใน 8” — **more than**one eighth, not at least one eighth; building-face length, not parcel frontage.
- Plan §12 residential threshold: “เกิน ๑๐,๐๐๐” — **over**10,000. MR33 extra-large definition is inclusive at 10,000.
- EIA Annex 4 items 30/31 use “ตั้งแต่ ... ขึ้นไป” and “หรือ”: inclusive 80 rooms/units **or**4,000 m² usable area.

PDF images were inspected alongside extracted text; intermediate renders are in the task temporary directory, not the authority for the rule. The retained PDFs, clause/page references and hashes permit reproduction. No comprehensive site-map, title, road-record or administrative-interpretation review is represented here.
