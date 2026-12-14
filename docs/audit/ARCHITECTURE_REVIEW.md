# Architecture and source inventory

Baseline PortfolioManagement `59501adc6c5c12a439086ce3dbb821da3695d9a2` and MutualFundDataHub `4922ef65971fbcd8eab124b2e0e0be6a91a9c406`.

- **PM-009 (P2)** Global initialization and calculation ownership. 12 injected scripts. analytics.js, fund-analysis.js, controller.js and performance.js are each approximately 50–68 KB before compression. Inventory records references and roles.
- **PM-013 (P1)** PWA version consistency during install and activation. Source accepts any successful nonopaque asset response for each shell URL. No mixed-release incident was observed.
- **PM-014 (P1)** Overlap fallback request fan-out. 300 requests and about 0.61 s at synthetic 5 ms delay in Node. This is a controlled test, not a production timing.

The financial domain modules are separated from browser interaction, and market adapters are separate from storage. Significant classic-script coupling remains. Static and dynamic reference review found a candidate legacy portfolio benchmark UI path (`portfolioBenchmarkTile`, `#pbmw`, delegated handlers in performance.js) with no ordinary route found at baseline. It shares risk and provider helpers, so remove only the UI shell after proving runtime reachability and retaining engine tests. The constant-null benchmark branch is covered by PM-008. No blanket dead CSS, unused asset or circular-dependency finding is made without executing selector/asset paths. The service worker shell, lazy PDF worker, inline templates, recovery page and delegated events are dynamic references.

The source inventory is complete for tracked files at the pinned baselines. Role classification is not a claim that every line or historical data row was independently verified. App files: 190. DataHub files: 71. Embedded graphics and large catalog data are classified as assets. Upstream extractors, sources, schema, normalizers, merge jobs and builders stay in DataHub. PortfolioManagement provider probes and sync tooling are separately owned integration tooling.

## PortfolioManagement inventory

### Browser presentation and orchestration

- `css/app.css`
- `js/analytics.js`
- `js/app.js`
- `js/appearance.js`
- `js/bootstrap.mjs`
- `js/controller.js`
- `js/core.js`
- `js/fund-analysis.js`
- `js/market-data.js`
- `js/performance.js`
- `js/planning.js`
- `js/privacy.js`
- `js/register-sw.js`
- `js/tax-prices.js`
- `js/ui/events.js`
- `js/ui/views.mjs`

### CI, publication and automation

- `.github/workflows/amfi-refresh.yml`
- `.github/workflows/browser-regression.yml`
- `.github/workflows/disclosures.yml`
- `.github/workflows/holdings-api-sync.yml`
- `.github/workflows/live-pwa-validation.yml`
- `.github/workflows/portfolio-tests.yml`
- `.github/workflows/refresh-ter.yml`

### Configuration

- `playwright.config.mjs`

### Documentation

- `ACCOUNT_AGGREGATOR.md`
- `OVERLAP_SETUP.md`
- `README.md`
- `docs/benchmark-local-refresh.md`

### Feature rendering and bindings

- `js/features/allocation-ui.mjs`
- `js/features/app-health.mjs`
- `js/features/financial.mjs`
- `js/features/recovery-ui.mjs`
- `js/features/wealth-ui.mjs`

### Financial domain engine

- `js/engines/allocation.mjs`
- `js/engines/attribution.mjs`
- `js/engines/benchmark.mjs`
- `js/engines/goals.mjs`
- `js/engines/ledger.mjs`
- `js/engines/overlap.mjs`
- `js/engines/performance.mjs`
- `js/engines/planning.mjs`
- `js/engines/portfolio.mjs`
- `js/engines/risk.mjs`
- `js/engines/sip-optimization.mjs`
- `js/engines/sip.mjs`
- `js/engines/tax.mjs`
- `js/engines/valuation.mjs`
- `js/engines/wealth.mjs`

### Maintenance, extraction or publication tooling

- `scripts/amfi-registry.mjs`
- `scripts/audit-holdings-providers.mjs`
- `scripts/probe_nse_tri.py`
- `scripts/refresh-ter.mjs`
- `scripts/scheme-identity.mjs`
- `scripts/sync-holdings-api.mjs`

### Market provider and caching

- `js/services/cache.js`
- `js/services/cache.mjs`
- `js/services/http.mjs`
- `js/services/market-data.mjs`
- `js/services/providers/amfi.mjs`
- `js/services/providers/benchmark.mjs`
- `js/services/providers/disclosures.mjs`
- `js/services/providers/mfapi.mjs`
- `js/services/providers/nav-identity.mjs`
- `js/services/providers/stocks.mjs`
- `js/services/refresh.mjs`

### Persistence, validation and shared state

- `js/core/errors.mjs`
- `js/core/format.mjs`
- `js/core/indexed-storage.mjs`
- `js/core/integrity.mjs`
- `js/core/state.mjs`
- `js/core/storage.mjs`

### Published or source market data

- `data/amfi-registry.json`
- `data/api-sync-report.json`
- `data/api-sync-state.json`
- `data/benchmarks/.gitkeep`
- `data/disclosure-diagnostics.json`
- `data/disclosures.json`
- `data/scheme-identities.json`
- `data/smallcap250-tri-2018-2020.json`
- `data/ter/13.json`
- `data/ter/16.json`
- `data/ter/17.json`
- `data/ter/18.json`
- `data/ter/20.json`
- `data/ter/21.json`
- `data/ter/22.json`
- `data/ter/25.json`
- `data/ter/26.json`
- `data/ter/27.json`
- `data/ter/28.json`
- `data/ter/3.json`
- `data/ter/32.json`
- `data/ter/33.json`
- `data/ter/37.json`
- `data/ter/4.json`
- `data/ter/41.json`
- `data/ter/42.json`
- `data/ter/45.json`
- `data/ter/46.json`
- `data/ter/47.json`
- `data/ter/48.json`
- `data/ter/53.json`
- `data/ter/54.json`
- `data/ter/55.json`
- `data/ter/58.json`
- `data/ter/6.json`
- `data/ter/61.json`
- `data/ter/62.json`
- `data/ter/63.json`
- `data/ter/64.json`
- `data/ter/67.json`
- `data/ter/69.json`
- `data/ter/70.json`
- `data/ter/71.json`
- `data/ter/72.json`
- `data/ter/73.json`
- `data/ter/74.json`
- `data/ter/75.json`
- `data/ter/76.json`
- `data/ter/77.json`
- `data/ter/78.json`
- `data/ter/79.json`
- `data/ter/80.json`
- `data/ter/81.json`
- `data/ter/82.json`
- `data/ter/83.json`
- `data/ter/84.json`
- `data/ter/85.json`
- `data/ter/86.json`
- `data/ter/87.json`
- `data/ter/88.json`
- `data/ter/89.json`
- `data/ter/9.json`
- `data/ter/91.json`
- `data/ter/directory.json`

### Static app, PWA or recovery asset

- `.nojekyll`
- `icon-180.png`
- `icon-192.png`
- `icon-512-maskable.png`
- `icon-512.png`
- `index.html`
- `manifest.webmanifest`
- `recovery.html`
- `sw.js`

### Synthetic tests and fixtures

- `tests/allocation.mjs`
- `tests/amfi-registry.mjs`
- `tests/amfi.mjs`
- `tests/assets.mjs`
- `tests/benchmark-cache.mjs`
- `tests/benchmark-replay.mjs`
- `tests/browser/app.spec.mjs`
- `tests/browser/live-pwa-check.mjs`
- `tests/browser/pdf.spec.mjs`
- `tests/core.mjs`
- `tests/csv-folio.mjs`
- `tests/elss-ledger.mjs`
- `tests/engines.mjs`
- `tests/errors.mjs`
- `tests/financial-accuracy.mjs`
- `tests/folio-reconciliation.mjs`
- `tests/fund-history.mjs`
- `tests/fund-requests.mjs`
- `tests/goal-funding.mjs`
- `tests/goals.mjs`
- `tests/holding-values.mjs`
- `tests/integrity.mjs`
- `tests/ledger.mjs`
- `tests/nav-identity.mjs`
- `tests/nav-recovery.mjs`
- `tests/overlap.mjs`
- `tests/peer-ranking.mjs`
- `tests/period-capital.mjs`
- `tests/phase1-audit.mjs`
- `tests/providers.mjs`
- `tests/redemption.mjs`
- `tests/refresh.mjs`
- `tests/risk-history.mjs`
- `tests/scheme-identity.mjs`
- `tests/sip-folios.mjs`
- `tests/sip-optimization.mjs`
- `tests/state.mjs`
- `tests/storage-safety.mjs`
- `tests/tax-exemption-display.mjs`
- `tests/tax-lot-rules.mjs`
- `tests/tax-year-validation.mjs`
- `tests/ui.mjs`
- `tests/wealth.mjs`

### Vendored dependencies

- `js/vendor/README.md`
- `js/vendor/pdf.min.js`
- `js/vendor/pdf.worker.min.js`


## MutualFundDataHub inventory

### CI, publication and automation

- `.github/workflows/check-daily-nav.yml`
- `.github/workflows/discover-official-holdings.yml`
- `.github/workflows/hsbc-reference-parser.yml`
- `.github/workflows/publish-api.yml`
- `.github/workflows/refresh-amc-factsheets.yml`
- `.github/workflows/refresh-benchmark-tri.yml`
- `.github/workflows/refresh-holdings.yml`
- `.github/workflows/refresh-latest-tri.yml`

### Configuration

- `.gitignore`
- `requirements.txt`

### Documentation

- `README.md`

### Generated diagnostics

- `diagnostics/hsbc-reference/audit.json`
- `diagnostics/hsbc-reference/coverage.json`
- `diagnostics/hsbc-reference/job-status.txt`
- `diagnostics/hsbc-reference/normalization-samples.json`
- `diagnostics/hsbc-reference/source-commit.txt`

### Maintenance, extraction or publication tooling

- `nav-worker/README.md`
- `nav-worker/src/index.mjs`
- `nav-worker/wrangler.toml`
- `scripts/amfi-registry.mjs`
- `scripts/amfi_expenses.py`
- `scripts/audit_reference.py`
- `scripts/build_amc_registry.py`
- `scripts/build_api.py`
- `scripts/check_daily_nav.mjs`
- `scripts/extract_document.py`
- `scripts/extract_observations.py`
- `scripts/factsheet_adapters.py`
- `scripts/factsheet_browser.py`
- `scripts/factsheet_catalog.py`
- `scripts/factsheet_feeds.py`
- `scripts/factsheet_merge.py`
- `scripts/factsheet_metrics.py`
- `scripts/factsheet_schema.py`
- `scripts/factsheet_sources.py`
- `scripts/financial_dependencies.py`
- `scripts/hsbc_sections.py`
- `scripts/ingest_reference_history.py`
- `scripts/map_amfi_identity.py`
- `scripts/normalize_observations.py`
- `scripts/official_holdings.py`
- `scripts/portfolio_movements.py`
- `scripts/publish_tri_api.py`
- `scripts/query_observations.py`
- `scripts/refresh_amc_factsheets.py`
- `scripts/refresh_benchmark_tri.py`
- `scripts/refresh_latest_tri.py`
- `scripts/sync-holdings-api.mjs`
- `scripts/validate-disclosure.mjs`

### Published or source market data

- `data/amc-sources.json`
- `data/benchmarks/latest.json`
- `data/benchmarks/midcap150.json`
- `data/benchmarks/nifty50.json`
- `data/benchmarks/nifty500.json`
- `data/benchmarks/smallcap250.json`
- `data/factsheets/amfi-nav-catalog.txt`
- `data/factsheets/benchmarks.json`
- `data/factsheets/coverage.json`
- `data/factsheets/expenses.json`
- `data/factsheets/fund-intelligence.json`
- `data/nav/latest.json`
- `data/nav/status.json`

### Synthetic tests and fixtures

- `scripts/test_amc_registry.py`
- `scripts/test_extract_document.py`
- `scripts/test_factsheet_assets.py`
- `scripts/test_factsheet_discovery.py`
- `scripts/test_factsheet_feeds.py`
- `scripts/test_factsheet_merge.py`
- `scripts/test_factsheet_metrics.py`
- `scripts/test_reference_pipeline.py`
- `tests/test_financial_dependencies.py`
