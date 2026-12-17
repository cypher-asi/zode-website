---
name: Expand Toronto operating costs in place
overview: Let users expand Operating costs in the existing schedule to inspect all six expense categories across months, years and totals without changing the model.
created_at: 2026-12-17T00:45:17Z
author: 8de1ed94955b6e2494fc44f7b624fac0dda508ed65b63518c68f5991d158f81f
machine: local
todos:
- id: expand
  content: Add an accessible Operating costs disclosure and indented rows using the existing schedule cells.
  status: completed
- id: reconcile
  content: Test monthly and annual expense reconciliation at 64 and 32 nodes.
  status: completed
- id: ship
  content: Verify both disclosure states and schedule views, run checks and ship.
  status: in_progress
---

# Expand Toronto operating costs in place

Let users expand Operating costs in the existing schedule to inspect all six expense categories across months, years and totals without changing the model.

## Todos

- [x] Add an accessible Operating costs disclosure and indented rows using the existing schedule cells.
- [x] Test monthly and annual expense reconciliation at 64 and 32 nodes.
- [~] Verify both disclosure states and schedule views, run checks and ship.

<!-- end of generated header: edit below -->

## Schedule behavior
`src/features/toronto/model.ts` already includes rent, power, support, software, contingency and SLA in operating costs. Use those six fields directly, with their labels from `results.ts`. Keep the positive expense convention of the schedule rather than the signed deductions in the monthly bridge.

After checking the installed Next.js guidance, add a collapsed-by-default disclosure button with `aria-expanded` to the Operating costs row header in `src/features/toronto/Schedule.tsx`. Insert the six indented rows immediately below it using the existing monthly cells, `total` and `nodeDetail`. Keep expansion state when switching views or changing node count. Style the control and indentation in `sim.module.css` while retaining sticky labels and keyboard focus.

## Reconciliation and delivery
Extend `scripts/check-toronto.mjs` to reconcile unrounded category sums, per-node amounts and shares against operating costs for each month and calendar year at 64 and 32 nodes, including partial years. Verify the screenshot’s baseline of $333,082.30 monthly and $2,997,740.70 for April–December 2027. Check expanded and collapsed output in both views, run lint and typecheck, then ship through the merge queue.
