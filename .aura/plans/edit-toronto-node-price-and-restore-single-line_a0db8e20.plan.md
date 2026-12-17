---
name: Edit Toronto node price and restore single-line totals
overview: Add a $29,200 monthly node price input in the left assumptions panel and remove the secondary amounts and percentages from the financial tables. Keep the expandable operating costs and existing model economics.
created_at: 2026-12-17T00:49:26Z
author: 8de1ed94955b6e2494fc44f7b624fac0dda508ed65b63518c68f5991d158f81f
machine: local
todos:
- id: pricing
  content: Add the synchronized monthly node price input and shared conversion.
  status: completed
- id: tables
  content: Restore single-line totals and retain the expense disclosure.
  status: completed
- id: verify
  content: Verify pricing, cost behavior and rendered views, then ship.
  status: in_progress
---

# Edit Toronto node price and restore single-line totals

Add a $29,200 monthly node price input in the left assumptions panel and remove the secondary amounts and percentages from the financial tables. Keep the expandable operating costs and existing model economics.

## Todos

- [x] Add the synchronized monthly node price input and shared conversion.
- [x] Restore single-line totals and retain the expense disclosure.
- [~] Verify pricing, cost behavior and rendered views, then ship.

<!-- end of generated header: edit below -->

## Pricing in assumptions
Start from latest main and check the installed Next.js guidance. In `src/features/toronto/model.ts` share the existing 8 × 730 GPU-hours per node-month between projection and conversion. In `Assumptions.tsx` use `Field` to edit monthly price per node at full utilization alongside GPU-hour pricing. Derive both from the same scenario rate without rounding it for calculations. Apply utilization and price cuts only in the projection.

## Single-line results
Remove secondary lines, legends and redundant node props in `Bridge.tsx`, `Schedule.tsx` and `Simulator.tsx`. Restore the gross revenue label and remove unused formatting and styles from `results.ts` and `sim.module.css`. Keep signed bridge amounts, calendar totals and the six expandable expense rows.

## Verification and delivery
Update `scripts/check-toronto.mjs` for price conversion, zero, utilization, reset and 32/64-node scaling. Verify that price edits change revenue without changing base costs or contingency. SLA remains a percentage of revenue, and advance-linked financing still follows the existing model. Check rendered monthly and annual cells with expenses open and closed, test the input, run typecheck and lint, then submit through the merge queue.
