---
name: Separate Toronto Insurance and Support
overview: Show both costs separately without inventing a split or changing the Toronto quote. Verify monthly and annual totals and submit for merge.
created_at: 2026-12-17T01:28:16Z
author: 9a46fea904e0d7cfe711cd87235ab450503dcc4166412f886ae216e75f2a60aa
machine: local
todos:
- id: model
  content: Represent the combined quote and its allocations in the Toronto model.
  status: completed
- id: ui
  content: Expose separate inputs and expense rows with a visible unallocated balance.
  status: completed
- id: tests
  content: Add Toronto regression coverage for allocations, totals and scaling.
  status: completed
- id: ship
  content: Verify the changes and submit them to the merge queue.
  status: in_progress
---

# Separate Toronto Insurance and Support

Show both costs separately without inventing a split or changing the Toronto quote. Verify monthly and annual totals and submit for merge.

## Todos

- [x] Represent the combined quote and its allocations in the Toronto model.
- [x] Expose separate inputs and expense rows with a visible unallocated balance.
- [x] Add Toronto regression coverage for allocations, totals and scaling.
- [~] Verify the changes and submit them to the merge queue.

<!-- end of generated header: edit below -->

## Source and allocation
Toronto’s `defaults.ts` supplies only $93,333.33 per month for 64 nodes under `support`. No Toronto-specific allocation was found. Keep that amount explicitly unallocated until a split is provided, rather than applying another model’s rates.

## Inputs and outputs
In `src/features/toronto/model.ts` and `defaults.ts`, track the two allocations and the remaining quoted amount. In `Assumptions.tsx`, let users allocate the quote with separate monthly fields, preventing over-allocation and explaining the remainder. Preserve the ability to edit the overall quote. Scale each component once and include the sum once in contingency and operating costs, without January escalation.

Update `results.ts`, `Bridge.tsx` and the shared `operatingCosts` list used by `Schedule.tsx` so monthly and annual views show Insurance, Support and any unallocated balance. Flag the missing split visibly.

## Verification
Extend `scripts/check-toronto.mjs` to cover missing, partial and full allocations, node scaling and reconciliation across both periods. Run the Toronto checks, typecheck and focused lint before submitting through `git_ship`.
