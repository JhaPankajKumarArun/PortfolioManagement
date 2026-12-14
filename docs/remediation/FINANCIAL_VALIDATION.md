# Financial validation

The existing independent FIFO fixture reconciles ₹780 value, ₹606 outstanding cost, ₹72 realized gain and ₹174 unrealized gain. Lifetime gain is ₹246 and reconciliation difference is ₹0. The separate Modified Dietz reference holds ₹1,000 opening and ₹1,650 closing with a mid-period ₹500 contribution, resulting in ₹150 market gain and a 12% return.

- **PM-001** A five-day quote span formerly appeared as 1D. The regression requires explicit “Latest published changes” with source dates. An ordinary Friday–Monday adjacent weekday session remains 1D. Market holidays are handled conservatively as an explicit interval when no verified session calendar exists.
- **PM-002** A price increase from ₹1,000 to ₹1,100 over 365 days yields 10%. A stale quote had yielded 4.8809% when dated at the later as-of day. The regression requires a withheld stale result and unchanged ₹1,100 portfolio valuation. Mixed market dates withhold aggregate XIRR. Valid returns use the quoted closing date.
- **PM-003** A synthetic ₹50 payout or reinvestment cannot pass as a complete statement. The preview blocks recognized unsupported income, leaving the existing ledger untouched.
- **PM-010** A same-name fund and stock are distinct. The handler test uses a synthetic local ledger and verifies confirmation, simulated quota failure, a replacement checkpoint and preservation of the unrelated asset.

Statutory tax rules, linked switches, actual registrar income references and an exchange-session calendar remain separate verification needs. No tax rates or unverified historical NAVs were added.
