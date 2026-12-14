# Data integrity and reliability

Baseline PortfolioManagement `59501adc6c5c12a439086ce3dbb821da3695d9a2` and MutualFundDataHub `4922ef65971fbcd8eab124b2e0e0be6a91a9c406`.

- **PM-003 (P1)** CAS payout income and lifetime gain completeness. Synthetic line-level fixture returns one buy. js/engines/ledger.mjs:10 accepts only buy/sell, and recognized values reconcile without the ₹50.
- **PM-004 (P1)** CAS reversal and correction reconciliation. Source uses lastIndexOf on equal-unit prior buys and lacks an explicit reference check. Production registrar layout and interpretation were not verified.
- **PM-005 (P1)** Factsheet coverage and data freshness. 86 extracted document entries, 8 unavailable in replay, 6 historical entries, 7,290 factsheet codes and 8,753 expense codes. See DATA_INTEGRITY.
- **PM-006 (P1)** DataHub provenance and field status in Fund Intelligence. Published sample contains fieldQuality, conflictingMetrics, metricSources, metricPages and benchmarkStatus. The display assignment stores metrics and benchmark name without these fields.

## Published DataHub evidence

Audit snapshot verified via HTTP 200 for `api/v1/index.json`, `expenses-index.json`, `amcs.json`, `coverage.json`, `funds/130503.json`, `api/nav/latest.json` and sampled TRI endpoints. These are mutable snapshots retrieved on 14 Dec 2026. Upstream source was inspected separately.

| Denominator | Observation |
| --- | --- |
| AMCs | 56 discovered, 55 configured, 52 with metrics, 55 with expenses. Coverage file reports 4 missing and 22 stale at the November 2026 target. |
| Documents | 94 document entries, 86 extracted, 8 unavailable in replay. Six entries marked historical. These are processing outcomes, not a completeness ratio against all expected monthly documents. |
| Scheme families | 3,405 inventory entries across AMC arrays. The underlying AMFI universe includes inactive and duplicate-plan codes. |
| Scheme codes | 14,537 reported AMFI codes, 7,290 published factsheet codes, 8,753 expense-index codes and 9,023 union codes. The distinct codes are not distinct funds. |
| Freshness | 4,001 factsheet codes dated November 2026, 3,154 October, 126 August, 5 June and 4 August 2023. Expense-index dates span 23 Nov–12 Dec 2026. |
| Field census | Unique inventory codes with a field listed: AUM 5,986, average AUM 5,370, beta 2,103, standard deviation 2,173, Sharpe 459, fund managers 159, inception date 505, published performance 123, direct TER 488, regular TER 476, direct BER 500, regular BER 874, equity turnover 200, equity turnover multiple 90, gross turnover multiple 98, large-cap 79, mid-cap 83, small-cap 83. Factsheet field counts exclude expense-only rows. |

Coverage census deduplicates each field per AMFI code across the `amcSchemeInventory[].fieldCoverage` maps. Applicable-field denominators and all historical snapshots are not available in the public indexes. Do not interpret these as applicable extraction percentages. The sampled HDFC record had one snapshot dated 31 Oct and includes status metadata, benchmark status, source pages and six metrics. Holdings publication is checked separately below. Sector and holdings weights are not implied by discovery, plan or factsheet counts.

## Import and NAV workflow

- PDF reader is local and sets worker options, password, disabled eval and disabled XFA. The parser groups PDF items by page coordinates and reads two pages at a time. Password failure passes through local error handling. Synthetic text tests cover folio reconciliation and repeat identities. Registrar PDF layout fidelity, statement-scale timings, OCR/scanned PDFs and encrypted CAMS/KFintech compatibility remain open.
- Repeated CAS matching consumes existing occurrences by scheme name, side, date, rounded units/NAV and folio. Legacy unknown folios, amount updates and unresolved FIFO entries use preview/repair paths. Unmatched opening balances require review. Stable AMC reference identity, duplicate-vs-correction collision and cross-folio migration need redacted cases.
- NAV sources are direct AMFI, DataHub backup and MFAPI fallback. Inspect `services/providers/amfi.mjs` and `nav-identity.mjs` for source merge and identity guards; timeout, stale, cache and partial recovery have local fixtures. Latest public snapshots are not verified against registrar account statements or an independently licensed trading calendar.
- The application consumes published per-fund factsheets and TRI. DataHub owns discovery, extraction, mapping, validation and publication. PortfolioManagement still has older holdings provider and sync surfaces. Move remaining overlap ingestion behind the authorized DataHub contract and preserve source traceability. Do not move extraction into the app.

## Additional published contracts

- `latest.json` returned 14,296 records, 01-Aug-2016 to 31-Oct-2025.
- `smallcap250.json` returned 1,492 rows, 2020-11-23 to 2026-11-30.
- `nifty500.json` returned 1,492 rows, 2020-11-23 to 2026-11-30.
- The published holdings coverage returns **0 codes**, with status `no_authorized_data`. That is a publication limitation. It does not imply that AMCs publish no holdings.
- `holdings-index.json` returned 0 records.

Holdings availability denotes published codes, not AMC or underlying equity-universe coverage.
