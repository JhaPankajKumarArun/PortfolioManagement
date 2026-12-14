# Financial accuracy

Baseline PortfolioManagement `59501adc6c5c12a439086ce3dbb821da3695d9a2` and MutualFundDataHub `4922ef65971fbcd8eab124b2e0e0be6a91a9c406`. See [the findings register](FINDINGS_REGISTER.json) for reproduction, remediation, dependencies and acceptance criteria.

- **PM-001 (P1)** Holdings and Overview 1D market gain. Independent Node probe returned ₹100 and 10% over five days. authoritativeDaily also consumes the aggregate in js/performance.js:7.
- **PM-002 (P1)** Holding and portfolio XIRR with stale NAV. Engine shows a stale quote and 4.8809% XIRR. The 365-day quote-date XIRR is 10%.
- **PM-003 (P1)** CAS payout income and lifetime gain completeness. Synthetic line-level fixture returns one buy. js/engines/ledger.mjs:10 accepts only buy/sell, and recognized values reconcile without the ₹50.

## Reconciliation verified against independent arithmetic

| Check | Expected | Observed |
| --- | --- | --- |
| Open cost after partial redemption | Buy 10 × ₹100 plus ₹10 fee. Sell four units with FIFO cost ₹404. Remaining six cost ₹606. | ₹606 |
| Realized | 4 × ₹120 minus ₹4 charge minus ₹404 basis | ₹72 |
| Unrealized | 6 × ₹130 minus ₹606 | ₹174 |
| Net invested | ₹1,010 paid minus ₹476 received | ₹534 |
| Lifetime and residual | ₹780 minus ₹534 = ₹246 = ₹72 + ₹174. Residual ₹0. | ₹246, ₹0 |
| Multi-folio FIFO | Redeem two units in folio 00002 at ₹90 each against its ₹120 acquisition price. Keep folio 00001 intact. | ₹180 proceeds, ₹240 basis, −₹60 realized, ₹1,360 remaining basis and ₹1,430 value. |
| Full exit | Sell all ten in the originating folio. Remaining active positions zero. | 0 |
| 365-day XIRR | −₹100 on 1 Jan 2024 and +₹110 on 31 Dec 2024. | 10% |
| Modified Dietz | ₹1,000 opening, ₹500 contribution at day 15 of 30, ₹1,650 closing. Gain ₹150 ÷ ₹1,250 weighted capital. | ₹150 and 12% |

## Flow and period trace

- `fifoLedger` owns unit lots, charges, sale basis and realized flows; it rejects cross-folio inventory shortages and preserves same-date input order. `calculatePortfolio` owns open cost, valuation, gains, net investment and lifetime/asset-type XIRR.
- `calculatePerformance` uses opening and closing FIFO lots, excludes opening-date flows from period contribution, and computes Modified Dietz. Value change is closing minus opening value. Calendar cells and period summary share primitives, but ordering, quote freshness and daily aggregation branch separately.
- Overview exposes 1D, 1W, 1M, 3M, 6M, YTD, 1Y through 6Y, All and custom dates. Holding detail chart exposes 1M, 3M, 6M, 1Y, 3Y, MAX. The holdings list additionally has configurable fund periods. Historical research uses 1M, 3M, 6M, 1Y, 3Y, 5Y. Browser tests exercise the selectors, persistence and unchanged current value on range change. Full independent arithmetic for every calendar/heatmap cell was outside this execution.
- Date-only calculations use UTC civil date arithmetic and the app uses an India-date helper for current valuation. The undated-price fallback in `portfolio.mjs:48` compares with the UTC date, so IST midnight compatibility for legacy records needs a dedicated fixture. No broad timezone correctness claim.
- Peer calculations divide closing by opening NAV and annualize at selected nominal years for 1Y and longer. Research SIP returns are gains over total instalments. Fund SIP XIRR uses dated instalments. Neither can be substituted for actual investor cash flows.
- Portfolio rolling risk chains monthly Modified Dietz returns. Treat as a sampled estimate. Exact time-weighted return requires cash-flow-boundary valuations.
- STP, SWP and switches are not modeled as linked event classes in the ledger. A recognized sale and purchase can represent opposite flows. Confirm matched timing, folio migration and external versus internal cash semantics with real redacted fixtures. Planning SWP is a projection.
- Tax estimates use provisional classification, FY-specific rules, cess and modeled offsets. Existing transition fixture verifies the calculator’s documented incremental result, while statutory validation of mixed regimes, exemptions, grandfathering, indexation, loss carryforwards and FY 2026–27 remains open.

## Authority

Keep FIFO and cash-flow construction in the ledger. Centralize dated-price, session and endpoint rules in valuation/performance domain code. Keep investor XIRR, scheme CAGR, Modified Dietz and simulated SIP on named separate paths, with shared date and valuation primitives.
