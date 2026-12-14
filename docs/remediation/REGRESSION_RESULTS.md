# Regression results

- Baseline main `59501adc6c5c12a439086ce3dbb821da3695d9a2`. All 40 baseline Node files passed before editing. Baseline GitHub integration, Playwright and public PWA validation runs succeeded. [Audit evidence](https://github.com/JhaPankajKumarArun/PortfolioManagement/pull/2)
- Recorded red failures include a five-day value labeled 1D, 4.8809% stale XIRR, silent IDCW payout, both rows removed on a simulated quota error, cross-plan disclosures, a conflicting benchmark returned as valid, missing patched PDF assets and a mixed release accepted by the old worker.
- Independent green cases are retained in the tracker. Existing assertions were not weakened. The Node suite asserts release asset hashes, inline script policy, encrypted reader versions and peer/overlap contracts.
- Final deterministic run passed all 45 Node test files. India midnight assertions and the same-date versus stale/mixed-date return checks passed. CI now publishes Node outcomes and retained traces as artifacts.
- Targeted Chromium startup/offline and encrypted PDF reader tests passed. A wrong password rejects, and the correct synthetic password yields the expected purchase text.
- Full local Chromium branch suite: 30 passed
- Local WebKit was blocked during the exact-baseline audit by absent GTK4, Graphene, WOFF2, HarfBuzz ICU, Manette and GLES libraries. WebKit on the remediation branch must be verified through the configured PR workflow. No physical-device result is claimed.
