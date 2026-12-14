# PortfolioManagement application audit

**14 Dec 2026** · Documentation-only audit of both latest `main` revisions at start.

- PortfolioManagement `59501adc6c5c12a439086ce3dbb821da3695d9a2`
- MutualFundDataHub `4922ef65971fbcd8eab124b2e0e0be6a91a9c406`
- Production shell verified as PWA v399. Evidence and browser coverage are in [Test Coverage](TEST_COVERAGE.md).

## Verdict

PortfolioManagement has a working local-first PWA, substantial financial regression coverage and a modular FIFO core. **Production readiness is conditional.** Fix the holding-removal data-loss defect before expanding use, then correct 1D and stale-date XIRR semantics. Treat tax results as planning estimates while statutory assumptions remain unverified. The audit is complete within the documented evidence scope. It does not certify the app, the data vendor or untested device flows.

| Severity | Count |
| --- | ---: |
| P0 | 1 |
| P1 | 10 |
| P2 | 5 |
| P3 | 0 |
| **Total** | **16** |

Counts include potential risks and external data dependencies, with classifications recorded in the [Findings Register](FINDINGS_REGISTER.json). No readiness score is used.

- **Financial accuracy.** Independent FIFO, full exit, XIRR and Modified Dietz fixtures reconciled. Five-day 1D moves and stale-date XIRR are confirmed. Dividend and IDCW income coverage needs explicit handling.
- **Data reliability.** Folio and import safety guardrails exist. Upstream discovery spans 56 AMCs but 52 have metrics, and 4 are missing and 22 stale against the target month. Accuracy claims must be confined to validated fields and periods.
- **Architecture.** Engines and adapters are a sound direction. Shared global startup and parallel date/valuation policies remain coupled. Incremental consolidation is sufficient.
- **Security and privacy.** Local parsing and persistence are verified by inspected paths. Same-name removal can delete unrelated transactions. A vendored reader falls within a published advisory range and its existing eval mitigation was verified. No personal-data transmission or exploitability claim was established.
- **PWA and UI.** Public shell verified at the pinned version, with exact-commit GitHub CI success and 28 local Chromium tests. The 28 local WebKit cases were blocked by libraries. The published-revision production checks and local constraints are reported separately.

## Priority

1. Fix **PM-010** holding deletion identity and recovery.
2. Fix **PM-001/002** daily session and XIRR terminal dates.
3. Resolve **PM-003/004** import income gaps and verify reversal reconciliation.
4. Contract DataHub field status and plan identity, then bound overlap provider traffic.
5. Complete patched parser, update coherence and real iOS release checks.

The [Remediation Roadmap](REMEDIATION_ROADMAP.md) defines acceptance criteria and dependencies. Neither repository’s application code was modified.

## Phase reports

- [Financial Accuracy](FINANCIAL_ACCURACY.md)
- [Data Integrity](DATA_INTEGRITY.md)
- [Portfolio Analytics](PORTFOLIO_ANALYTICS.md)
- [Architecture Review and source inventory](ARCHITECTURE_REVIEW.md)
- [Security and Privacy](SECURITY_PRIVACY.md)
- [PWA Reliability](PWA_RELIABILITY.md)
- [UI/UX and Performance](UI_UX_PERFORMANCE.md)
- [Test Coverage](TEST_COVERAGE.md)

Unverified areas include physical iPhone standalone updates, redacted encrypted registrar statements, independently licensed NAV and TRI spot reconciliation across every AMC and applicable field, NSE redistribution authorization, and statutory tax rules for all supported regimes. The audit used synthetic fixtures and public data only.
