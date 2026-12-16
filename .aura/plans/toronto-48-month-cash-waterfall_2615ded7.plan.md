---
name: Toronto 48-month cash waterfall
overview: Reconcile the $5 direct-offtake scenario from April 2027 through March 2031, separating the upfront customer payment from recurring collections and loan service. Report in chat without editing files.
created_at: 2026-12-16T03:19:28Z
author: c4eef49cb0cacafb22b859651e50a7b2453162deb55316404aa7e82d97853b46
machine: local
todos:
- id: funding
  content: Verify gross billing, prepayment, capex funding and the 48-payment loan.
  status: completed
- id: cash
  content: Reconcile individual expenses, cash after debt and annual totals; report both interest cases.
  status: completed
---

# Toronto 48-month cash waterfall

Reconcile the $5 direct-offtake scenario from April 2027 through March 2031, separating the upfront customer payment from recurring collections and loan service. Report in chat without editing files.

## Todos

- [x] Verify gross billing, prepayment, capex funding and the 48-payment loan.
- [x] Reconcile individual expenses, cash after debt and annual totals; report both interest cases.

<!-- end of generated header: edit below -->

## Funding and collections
Use the private December workbook’s `Toronto!K:BF` monthly values for 64 eight-GPU nodes at 730 hours per month. Recognize full revenue, collect 30% upfront, then apply equal credits against 48 monthly bills. Assume same-month collection of the balance. Finance $46,413,120 of capex less that advance, and flag the override of the model’s 85% combined funding cap (`Toronto!D84`). Show the separate rent prepayment and its credits without double counting.

## Operating costs and debt
Use rows 106–110 for escalated site costs, retaining 90% IT load, 1.3 PUE, 1% SLA credits on gross revenue and 3% contingency on eligible costs. Exclude inference and marketplace costs. Repay equal principal from month one with 15% annual interest on opening balances. Compare with flat interest on original principal.

## Verification and reporting
Check monthly balances, the advance credits, four April–March contract years and full-term totals against independent formulas. Show monthly averages and term USD amounts for every line, separating cash after debt from rent timing and excluding depreciation, taxes, corporate costs, fees and resale. Return the complete breakdown to COO1 for channel delivery.
