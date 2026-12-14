# UI/UX and performance

Baseline PortfolioManagement `59501adc6c5c12a439086ce3dbb821da3695d9a2` and MutualFundDataHub `4922ef65971fbcd8eab124b2e0e0be6a91a9c406`.

- **PM-014 (P1)** Overlap fallback request fan-out. 300 requests and about 0.61 s at synthetic 5 ms delay in Node. This is a controlled test, not a production timing.
- **PM-015 (P2)** Exited holdings in transaction history. Source lacks exit status styling. Independent full-exit calculation confirms zero open positions.
- **PM-016 (P2)** CAS and real-device release verification. README.md:29–35 lists installed iPhone checks. Test coverage section reports execution and local WebKit dependency results.

## Screen and flow coverage

| Surface | Reviewed paths and constraints |
| --- | --- |
| Overview | Summary, period filters, calendar/graph, valuation details, custom start date, attribution and Time Machine. Spot-check independently calculated periods in Financial Accuracy. |
| Holdings | Filters, search, period and sort preferences, overlap opening/closing, selected-fund navigation, risk and allocation routes. Synthetic browser coverage does not prove real portfolio touch timing. |
| Holding detail | Stable summary versus chart filters, chart mode, redemption, transactions, facts, simulation, peer cards and benchmark columns. Long names have title text and visual ellipsis. Mobile touch access to the full truncated name remains a usability check. |
| Planning | Goals setup/funding, SIP intelligence, projection and SWP. Simulations depend on return and schedule assumptions, and inferred SIP activity is not mandate verification. |
| More | Tax, wealth, data, app health, history coverage, appearance and backup/restore. Tax remains planning-only. |
| PWA shell and recovery | Navigation selection and breadcrumbs, local recovery path, offline smoke and responsive browser cases. Hardware safe-area, back gesture and long press need physical iPhone verification. |

Chromium regression covered light/dark widths at 320, 390, 844 and 1280 CSS pixels. The app’s navigation keeps a per-tab scroll map; browser history is not the primary app navigation. Audit prioritized calculation, identity and measured delays over visual changes. No contrast compliance claim.

## Controlled measurements

Node CPU probe used 100 synthetic stocks and one repeated trade date. After one warmup, full portfolio calculation took 15–16 ms for 1,000 rows, 104–450 ms for 10,000 and 466–828 ms for 50,000. Browser suite was running on the same machine, so report the range, not a device budget. The script performs FIFO sorts and XIRR paths. Heavy synchronous calculation merits instrumenting the actual import/render workload before optimizing.

The mocked disclosure fallback made 300 network calls for one unmatched fund and took about 0.61 s with 5 ms artificial per-detail latency. This confirms repeatable request amplification (PM-014). No production API latency or real-phone CAS throughput was inferred from these measurements.
