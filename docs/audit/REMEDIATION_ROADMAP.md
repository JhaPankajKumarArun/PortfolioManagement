# Remediation roadmap

Baseline PortfolioManagement `59501adc6c5c12a439086ce3dbb821da3695d9a2` and MutualFundDataHub `4922ef65971fbcd8eab124b2e0e0be6a91a9c406`.. These changes require separate approval. Each item links to a finding that gives dependencies, fixtures and measurable acceptance criteria.

| Order | Work | Completion evidence |
| --- | --- | --- |
| 1 | **Protect transactions** (PM-010). Scope destructive actions to a stable asset identity and use candidate commits/checkpoints. | Synthetic same-name stock and fund retain the unrelated ledger across remove and recovery. |
| 2 | **Correct valuation-date semantics** (PM-001, PM-002). Shared session and terminal NAV policy. | Missing multi-session quotes are never presented as 1D. Verified one-year XIRR stays 10% for ₹1,000 to ₹1,100. |
| 3 | **Close CAS integrity gaps** (PM-003, PM-004). Flag unsupported income and ambiguity before commit. | ₹50 payout is accounted for once or blocked with a visible issue. Equal-unit reversal fixture reconciles. |
| 4 | **Make provider identity and confidence authoritative** (PM-005, PM-006, PM-007, PM-014). Relocate any upstream ownership to DataHub and bound fallback requests. | Field status contract, correct-plan tests and a one-fund request budget. Report separate applicability denominators. |
| 5 | **Strengthen PWA and dependency safety** (PM-011, PM-012, PM-013, PM-016). Vendor a supported parser, test a security policy and pin coherent release assets. | Local PDF, staged-update fault injection, multi-tab upgrade and installed iPhone offline/restore tests pass against the release SHA. |
| 6 | **Retire misleading paths and finish compact UI** (PM-008, PM-009, PM-015). Document category comparator, centralize financial policies and mark closed positions in history. | Reference-model tests, no unreachable comparator display and clear closed-state UI while active analytics remain identical. |

Separately validate tax statutory assumptions and NSE redistribution rights with their respective authorities. Synthetic tax arithmetic and source labels are insufficient to establish filing or publication authorization. No application remediation was performed during this audit.
