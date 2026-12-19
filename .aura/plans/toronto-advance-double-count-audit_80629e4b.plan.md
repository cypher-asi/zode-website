---
name: Toronto advance double-count audit
overview: The audit shows the model does not count the customer advance twice, and the month-1 screenshot is reproduced exactly. The build step only re-runs the check script and the production build to confirm. No code changes and no merge queue entry.
created_at: 2026-12-19T02:54:45Z
author: d864907fd18a2d507ed14cb556137dea1138c4cf3af1bb9eb0fe5fd72415008a
machine: local
todos:
- id: check
  content: Re-run scripts/check-toronto.mjs and confirm it passes
  status: completed
- id: build
  content: npm ci in the worktree, then npx next build (skip the DB prebuild) and confirm it passes
  status: completed
- id: report
  content: 'Report to COO1: no double count, screenshot uses 2-month coverage, break-evens, clamp edge case'
  status: completed
---

# Toronto advance double-count audit

The audit shows the model does not count the customer advance twice, and the month-1 screenshot is reproduced exactly. The build step only re-runs the check script and the production build to confirm. No code changes and no merge queue entry.

## Todos

- [x] Re-run scripts/check-toronto.mjs and confirm it passes
- [x] npm ci in the worktree, then npx next build (skip the DB prebuild) and confirm it passes
- [x] Report to COO1: no double count, screenshot uses 2-month coverage, break-evens, clamp edge case

<!-- end of generated header: edit below -->

## What the model does today

`project()` in `src/features/toronto/model.ts` already treats the advance as cash received at signing that pays for equipment:

- `monthlyAdvance` is the advance percent of starting monthly gross. `upfront = monthlyAdvance * advanceMonths` is the amount paid at signing.
- `loan = max(0, equipment - upfront)`. The opening balance is already reduced by the advance.
- Each month inside the advance coverage, `collections = gross - advance`. Offsets stop after `advanceMonths`, so the offsets add up to exactly `upfront`. The check script already guards this (`total(contract.rows, "advance") == upfront`).
- P&L uses full `gross`, which is correct accrual: the prepaid service is earned as it is delivered. Profit does not move because of the advance.
- Net cash is `collections - opex + credit - payment`, which equals `ebitda - interest - advance + credit - principal`. Over the model, cumulative cash comes to `profit - equipment + prepaidRent`, which is `value + prepaidRent`. That is consistent: the advance shows up once as a reduced loan and once as reduced collections, and the two cancel against each other.

## Why the screenshot looks the way it does

The screenshot matches the model exactly with 32 nodes, $6/GPU-hr, everything else at the defaults, and **Advance coverage set to 2 months** (the default is 48). Equipment is 32 × $767,000 = $24,544,000. The upfront amount is 2 × $336,384 = $672,768, so the loan is $23,871,232. That is the screenshot's opening balance.

Principal is straight-line over 36 months ($23,871,232 / 36 = $663,089.78). Interest is 15% / 12 on the opening balance ($298,390.40). This is not an annuity over about 30 months. Months 1 and 2 are the only negative months. Cumulative cash is +$4.25M at month 36 and +$26.60M at month 60. At the default 48 months of coverage, the loan is $8,397,568, the month-1 payment is $338,235.38, month-1 net cash is +$289,239.07, no month is negative, and the 60-month total is +$30.18M.

## Rest of the waterfall

- **Rent credit.** Opex carries full rent. The prepaid rent is paid upfront from separate funding and comes back as +$prepaidRent/24 a month for 24 months. Cash therefore reflects rent actually paid. Profit is unaffected. No double count and no sign error.
- **SLA** is a cost on gross inside opex. **Balloon** sits only in Finance principal at maturity. **Lease return** is noncash. All existing identity checks hold.
- **Edge case worth reporting, not fixing here.** When the advance exceeds the equipment cost, `loan` is clamped at 0. The excess signing cash then never appears in net cash, while collections are still reduced by the full offsets. This understates cumulative cash by `upfront - equipment`. It is an omission, not a double count, so it falls outside this brief. It goes in the report as a possible follow-up.

## Decision

The model is right, so nothing changes in `src/features/toronto/` or `scripts/check-toronto.mjs`, and nothing is shipped. The build step only verifies:

- Run `node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON scripts/check-toronto.mjs`. It already passed during research.
- Install dependencies in the worktree (`npm ci`) and run `npx next build` directly. This skips the `prebuild` database migration and the `postbuild` deck PDF, so no shared database is touched.

## Break-even values (screenshot scenario, each lever alone, month-1 net cash = 0)

| Lever | Break-even | Notes |
|---|---|---|
| Funding term | 72.5 months (7 whole years in the UI; 6 years still gives -$2,461) | The model runs only 5 years, so a balance is left at the end |
| Residual / balloon (Finance) | 50.4% | Puts a balloon of about $12.0M in month 36 |
| $/GPU-hr | $8.50 | Total cash stays positive down to $5.36 over 36 months and $3.61 over 60 |
| Interest rate | None | Even 0% leaves month 1 at -$35,616. The 36-month total turns negative above 26.5% |
| Advance % | None | With 2 months of coverage each point costs $11,213 of collections and saves $903 of payment. 0% gives -$24,719 |
| Advance coverage (months) | 26.7, so 27 months | The real driver. The contract default of 48 gives +$289,239 |

Sensible combination: a 4-year term with 18 months of coverage, at 30%, $6 and 15%. Month 1 comes to +$11,171.52 with no negative month, and the 60-month total is +$26.46M.
