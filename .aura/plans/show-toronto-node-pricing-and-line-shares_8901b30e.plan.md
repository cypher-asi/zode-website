---
name: Show Toronto node pricing and line shares
overview: Show node count, billed price per node and each line’s per-node amount and share alongside existing totals in the monthly breakdown and schedule.
created_at: 2026-12-17T00:42:49Z
author: 8de1ed94955b6e2494fc44f7b624fac0dda508ed65b63518c68f5991d158f81f
machine: local
todos:
- id: basis
  content: Check project guidance and define shared per-node amounts and price shares.
  status: completed
- id: display
  content: Show node pricing, count and line breakdowns beside monthly and annual totals.
  status: completed
- id: verify
  content: Test scaling, period pricing, zero cases and rendered output, then ship.
  status: in_progress
---

# Show Toronto node pricing and line shares

Show node count, billed price per node and each line’s per-node amount and share alongside existing totals in the monthly breakdown and schedule.

## Todos

- [x] Check project guidance and define shared per-node amounts and price shares.
- [x] Show node pricing, count and line breakdowns beside monthly and annual totals.
- [~] Test scaling, period pricing, zero cases and rendered output, then ship.

<!-- end of generated header: edit below -->

## Pricing basis
Toronto prices service by GPU-hour rather than by node. Use gross billed revenue divided by node count for the displayed period, not equipment purchase cost. At the default rate and utilization this is $29,200 per node per month. Use actual modeled months for each calendar year, including partial years and price cuts.

## Presentation
After checking the installed Next.js guidance, add a shared calculation in `src/features/toronto/model.ts` and formatting in `results.ts`. Pass node count from `Simulator.tsx` to `Bridge.tsx` and `Schedule.tsx`. Show signed amounts per node and percentages of the period’s node price alongside totals, preserving balance snapshots and the separate GPU-hour rate. Label the denominator and distinguish balances from flows. Use a dash for undefined ratios and retain valid zero amounts. Adapt `sim.module.css` for narrow screens.

## Verification
Extend `scripts/check-toronto.mjs` for 32 versus 64 nodes, monthly and annual amounts, partial years, edited pricing, zero denominators and restored defaults. Check rendered labels, typecheck and lint before submitting through the merge queue.
