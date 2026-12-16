---
name: Normalize Toronto costs by node count
overview: Preserve the 64-node baseline while scaling operating costs, equipment and rent credits with node count. Verify 32-node margins and calendar totals against the baseline.
created_at: 2026-12-16T21:47:27Z
author: 8de1ed94955b6e2494fc44f7b624fac0dda508ed65b63518c68f5991d158f81f
machine: local
todos:
- id: model
  content: Check the latest branch and Next.js guidance, then normalize costs in project.
  status: completed
- id: ui
  content: Clarify assumption units and show selected-node totals across results.
  status: completed
- id: tests
  content: Test monthly and annual scaling, edited inputs and baseline restoration.
  status: completed
- id: ship
  content: Verify margins, run checks and ship through the merge queue.
  status: in_progress
---

# Normalize Toronto costs by node count

Preserve the 64-node baseline while scaling operating costs, equipment and rent credits with node count. Verify 32-node margins and calendar totals against the baseline.

## Todos

- [x] Check the latest branch and Next.js guidance, then normalize costs in project.
- [x] Clarify assumption units and show selected-node totals across results.
- [x] Test monthly and annual scaling, edited inputs and baseline restoration.
- [~] Verify margins, run checks and ship through the merge queue.

<!-- end of generated header: edit below -->

## Why profitability changes
In `src/features/toronto/model.ts`, `project` scales revenue and advances with nodes but keeps dollar costs at the full deployment amount. This also overstates borrowing and interest at 32 nodes.

## Cost basis and presentation
Read the installed Next.js guide required by `AGENTS.md` before editing. Keep the existing editable dollar assumptions in `defaults.ts` as 64-node quotes. Apply `nodes / 64` once to equipment, prepaid rent, rent, power, support and software before calculating dependent amounts. Leave rates, dates and percentages unchanged. The current model has only combined power and rent inputs, so treat demand and electricity as power and DC capacity as rent without inventing separate charges.

In `Assumptions.tsx`, `Simulator.tsx` and `results.ts`, distinguish quote units from selected-node totals, including the equipment and loan summary. Check the bridge and both schedule views for consistent labels and totals.

## Verification and delivery
Extend `scripts/check-toronto.mjs` to compare all months and calendar years, including partial years, edited assumptions, debt balances, margins, ROI and a return to 64 nodes. Run focused checks, typecheck and lint, then submit through `git_ship` and report measured margins and exceptions.
