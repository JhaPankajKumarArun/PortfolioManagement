# Test execution and coverage

Baseline PortfolioManagement `59501adc6c5c12a439086ce3dbb821da3695d9a2` and MutualFundDataHub `4922ef65971fbcd8eab124b2e0e0be6a91a9c406`. Browser and financial checks used synthetic portfolios. Local runtimes were Node 24.22.3 and Python 3.12.14. The CI release used its pinned runtime. No failing tests were removed or disabled.

| Suite | Result |
| --- | --- |
| App JavaScript syntax | `find js -type f \( -name '*.js' -o -name '*.mjs' \) -print0 \| xargs -0 -n1 node --check` executed across the JS source tree. |
| App top-level Node suites | 40/40 files passed, including FIFO, valuation, fund history, tax, storage, duplicate/folio logic, provider contracts, overlap and risk. |
| Local Playwright | 28 failed, 28 passed. WebKit projects failed to launch locally because the host lacks GTK4, Graphene, WOFF2, HarfBuzz ICU, Manette and GLES libraries. No application's WebKit assertion failure was observed locally. |
| DataHub source fixtures | Initial run failed due undeclared-in-environment Python packages. Rerun with declared packages in a temporary install: Ran 81 tests in 0.866s OK |
| DataHub financial dependency tests | Ran 6 tests in 0.002s OK |
| DataHub local API build | Exit 0 for build into temporary output. |
| HTTP production | HTML, manifest and worker returned 200 and matched baseline byte-for-byte. |
| Independent production Chromium | Passed HTTP 200 startup, all four tabs at 390px, active v399 worker, offline reload and preservation of the synthetic ledger. Observed requests remained on the production origin for this stock-only smoke. |
| Repository live checker rerun | Exit 1. The local checker could not discover the expected worker through its fetch path. Independent HTTP and browser checks succeeded through the configured proxy. See the exact-commit live CI result below. |

## GitHub Actions on the exact PortfolioManagement baseline

- Live PWA validation: success. [Run](https://github.com/JhaPankajKumarArun/PortfolioManagement/actions/runs/49204122307)
- Browser regression tests: success. [Run](https://github.com/JhaPankajKumarArun/PortfolioManagement/actions/runs/49204122233)
- Portfolio integration tests: success. [Run](https://github.com/JhaPankajKumarArun/PortfolioManagement/actions/runs/49204122222)
- pages build and deployment: success. [Run](https://github.com/JhaPankajKumarArun/PortfolioManagement/actions/runs/49204120564)

## Independent probes

```text
FIFO, full exit and exact 365-day XIRR: [780,606,72,174,534,246,0]
Modified Dietz: 1000 1650 500 150 12
Stale quote XIRR vs quote-date XIRR: stale 4.880884817015154 10
Five-day 1D result: {"abs":100,"pct":10.000000000000009,"since":"2026-12-06"}
CAS payout rows: [{"type":"mf","side":"buy","name":"Synthetic Fund Direct Growth","date":"2026-01-01","units":10,"price":100,"casNav":100,"folio":"0001","sip":false}]
Disclosures cross-plan fallback: Synthetic Fund Direct Growth
One unmatched holding, simulated Aerie fallback: 300 requests; 609 ms at 5ms artificial request delay
calculatePortfolio CPU, holdings=100, rows=1000 15,16,16 ms
calculatePortfolio CPU, holdings=100, rows=10000 107,450,104 ms
calculatePortfolio CPU, holdings=100, rows=50000 828,805,466 ms
```

Additional independent checks passed:

- Ran the actual holding-removal handler in a JavaScript VM using three synthetic in-memory records and a stubbed save. Selecting the shared name removed both asset types.
- Two-folio FIFO loss fixture returned −₹60 realized, ₹1,360 remaining cost and ₹1,430 value.
- Two-fund exposure was ₹32,000 or 16% of ₹2,00,000. The pairwise minimum overlap was 10%.
- Four monthly returns of +10%, −10%, +10%, −10% gave 40% annualized sample volatility and −10.90% sampled maximum drawdown.

The financial reference values are calculated independently and explained in [Financial Accuracy](FINANCIAL_ACCURACY.md). The line-level CAS payout probe supplies synthetic ISIN, folio and data, and does not establish PDF extraction behavior. WebKit CI evidence is distinct from local execution and physical iOS standalone. Actual registrar PDF, touch/safe-area hardware, real portfolio provider comparison and a legal tax review remain unverified.
