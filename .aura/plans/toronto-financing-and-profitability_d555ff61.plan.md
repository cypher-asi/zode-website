---
name: Toronto financing and profitability
overview: Separate the loan, projection and customer advance periods in the team-only calculator. Reconcile the five horizon metrics to the monthly schedule and verify the controls locally.
created_at: 2026-12-16T03:50:31Z
author: c81c521893ebd193bebf8ebcecec15da1645bc75ac81cead5e6e0b60dbc4f228
machine: local
todos:
- id: model
  content: Start from current main and implement the scenario, financing and return calculations.
  status: completed
- id: ui
  content: Connect controls, summary, chart, bridge, schedule and model notes.
  status: completed
- id: tests
  content: Extend Toronto calculation and edge-case checks.
  status: completed
- id: verify
  content: Verify interactions, privacy, typecheck and lint; ship through the queue.
  status: in_progress
---

# Toronto financing and profitability

Separate the loan, projection and customer advance periods in the team-only calculator. Reconcile the five horizon metrics to the monthly schedule and verify the controls locally.

## Todos

- [x] Start from current main and implement the scenario, financing and return calculations.
- [x] Connect controls, summary, chart, bridge, schedule and model notes.
- [x] Extend Toronto calculation and edge-case checks.
- [~] Verify interactions, privacy, typecheck and lint; ship through the queue.

<!-- end of generated header: edit below -->

## Baseline and timing
The current `src/features/toronto/model.ts` uses one 48-month term for debt, advance and reporting. Keep 48 months as editable advance coverage. In `defaults.ts` set debt to three years and the projection to five. The existing advance is 30% of $1,868,800 monthly revenue over 48 months, or $26,910,720. Adding the existing $19,502,400 loan implies $46,413,120 of equipment. Keep the $927,680 rent prepayment outside financing.

Calculate the upfront advance from starting contract revenue, independent of loan and projection length. Apply it evenly over coverage, with any negative collections from deep cuts shown as customer credits. Floor debt at zero. Charge equal principal and opening-balance interest only through maturity, retaining outstanding debt at shorter horizons. Compound the price cut (default 0%) starting in month 37 for a three-year loan and every 12 months thereafter. Preserve January escalation and 24 rent credits.

## Returns and interface
Update `Assumptions.tsx`, `Simulator.tsx`, `results.ts`, `Bridge.tsx`, `Schedule.tsx` and styles as needed. Show calculated financing, actual monthly pricing, revenue and profit (revenue less operating expenses and interest). Net cash sums collections less operating costs and debt payments plus rent credits, excluding upfront flows. Value is profit less full equipment cost once; ROI divides value by cost, unavailable at zero cost. Explain timing and exclusions in the UI. Clamp selection when shortening the projection and preserve reset, responsive chart and team-only access.

## Verification
Expand `scripts/check-toronto.mjs` for baseline reconciliation, shorter horizons, payoff, cut boundaries, advance and rent expiry and zero cases. Run typecheck, focused lint and local interaction checks without exposing private data. Ship via the queue and report the branch and results.
