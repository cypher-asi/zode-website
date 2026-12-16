---
name: Toronto monthly cash after launch
overview: Show the April 2027 cash waterfall and all 48 monthly cash balances after debt service, without charging prepaid costs twice.
created_at: 2026-12-16T03:21:45Z
author: c4eef49cb0cacafb22b859651e50a7b2453162deb55316404aa7e82d97853b46
machine: local
todos:
- id: monthly
  content: Verify all 48 monthly payments, rent credits and operating cash totals.
  status: completed
- id: report
  content: Report the first-month waterfall, monthly table and rent credit expiry.
  status: completed
---

# Toronto monthly cash after launch

Show the April 2027 cash waterfall and all 48 monthly cash balances after debt service, without charging prepaid costs twice.

## Todos

- [x] Verify all 48 monthly payments, rent credits and operating cash totals.
- [x] Report the first-month waterfall, monthly table and rent credit expiry.

<!-- end of generated header: edit below -->

## Cash timing
Use the saved December workbook’s Toronto monthly costs in `Toronto!K106:BF110` and rent credits in `Toronto!K124:BF124`. The $927,680 rent advance reduces payments through March 2029 only. Exclude initial hardware, setup, lease charges and legal payments but keep all debt service.

## Calculation and checks
Start with $1,868,800 gross monthly revenue less $560,640 of customer advance credits. Assume same-month collection. Retain the $5 direct-offtake case’s 1% SLA allowance, 3% contingency, calendar-year escalation and $406,300 monthly principal plus 15% annual interest on the opening loan balance.

Check that the 24 credits exhaust prepaid rent, the final loan balance is zero and operating cash less the original rent advance matches the prior lifetime result. Report April line items, a 12-by-4 monthly table and the average in chat for COO1 to share. No workbook or project edits.
