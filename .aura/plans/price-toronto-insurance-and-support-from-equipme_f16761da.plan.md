---
name: Price Toronto insurance and support from equipment costs
overview: Replace the unallocated quote with the financial model’s equipment insurance and hardware support rates applied to Toronto’s deployed asset cost. Verify both views and submit for merge.
created_at: 2026-12-17T01:40:22Z
author: 9a46fea904e0d7cfe711cd87235ab450503dcc4166412f886ae216e75f2a60aa
machine: local
todos:
- id: rates
  content: Share financial model rates and calculate Toronto expenses from deployed equipment.
  status: completed
- id: views
  content: Replace allocation controls and remainder labels with rates and calculated costs.
  status: completed
- id: regression
  content: Update Toronto regressions for 32 and 64 nodes, rate changes and annual totals.
  status: completed
- id: verify
  content: Run checks and submit the correction through the merge queue.
  status: in_progress
- id: advance
  content: Align Advance applied with source terms and verify timing for both node sizes.
  status: completed
---

# Price Toronto insurance and support from equipment costs

Replace the unallocated quote with the financial model’s equipment insurance and hardware support rates applied to Toronto’s deployed asset cost. Verify both views and submit for merge.

## Todos

- [x] Share financial model rates and calculate Toronto expenses from deployed equipment.
- [x] Replace allocation controls and remainder labels with rates and calculated costs.
- [x] Update Toronto regressions for 32 and 64 nodes, rate changes and annual totals.
- [~] Run checks and submit the correction through the merge queue.
- [x] Align Advance applied with source terms and verify timing for both node sizes.

<!-- end of generated header: edit below -->

## Source and basis
`src/features/compute-model/model/inputs.ts` sets annual equipment insurance at 0.5% and hardware support at 2%. `engine.ts` applies each to nodes × node cost including IT, divided by 12. Use those two lines, not the separate per-deployment `otherInsurance` overhead or the previous combined quote. Keep Toronto’s existing escalation treatment for these lines.

At $650,000 per node plus 18% IT, the expected monthly and full-year amounts are:

| Nodes | Insurance monthly | Support monthly | Insurance annual | Support annual |
| --- | ---: | ---: | ---: | ---: |
| 32 | $10,226.67 | $40,906.67 | $122,720 | $490,880 |
| 64 | $20,453.33 | $81,813.33 | $245,440 | $981,760 |

## Implementation
Share rate defaults between the financial model and Toronto’s `defaults.ts`. In `src/features/toronto/model.ts`, replace quote allocation with annual rate inputs and derive monthly expenses from `equipment` without additional node scaling. Include both once before contingency. Remove the remainder metric and allocation controls from `results.ts`, `Assumptions.tsx`, `Field.tsx` and `Simulator.tsx`. Show editable rates and calculated amounts. Keep `Bridge.tsx` and `Schedule.tsx` driven by the shared expense list.

## Verification
Update `scripts/check-toronto.mjs` for revised totals, changes to node cost and IT, independent rates, zero rates, partial calendar years and full-year reconciliation at both sizes. Run Toronto checks, type generation, typecheck and focused lint, then submit with `git_ship`.
