---
name: Group Toronto schedule by cash flow
overview: Group the existing monthly figures into Revenue, Expenses, Loan and Net cash, with full-width dividers and a prominent closing cash summary. Keep calculations and calendar-year interactions unchanged.
created_at: 2026-12-16T05:36:36Z
author: c81c521893ebd193bebf8ebcecec15da1645bc75ac81cead5e6e0b60dbc4f228
machine: local
todos:
- id: groups
  content: Group all schedule rows and clarify loan labels on a fresh branch.
  status: completed
- id: dividers
  content: Style full-width section dividers and emphasize closing cash rows.
  status: completed
- id: verify
  content: Verify figures and responsive interactions, run checks and submit for merge.
  status: in_progress
---

# Group Toronto schedule by cash flow

Group the existing monthly figures into Revenue, Expenses, Loan and Net cash, with full-width dividers and a prominent closing cash summary. Keep calculations and calendar-year interactions unchanged.

## Todos

- [x] Group all schedule rows and clarify loan labels on a fresh branch.
- [x] Style full-width section dividers and emphasize closing cash rows.
- [~] Verify figures and responsive interactions, run checks and submit for merge.

<!-- end of generated header: edit below -->

## Schedule structure
The schedule in `src/features/toronto/Schedule.tsx` currently renders a flat list of 15 metrics. Replace it with four ordered row groups, each with a labeled section header. Revenue will show GPU pricing, gross revenue, advance applied and collections. Expenses will show operating costs, rent credit, EBITDA and net profit. Loan will show opening debt, interest expense, principal repayment, total loan payment and closing debt. Net cash and cumulative cash will finish the table.

Use schedule-specific loan labels so the monthly bridge stays unchanged. Continue rendering the same monthly values and calling `total` on the selected year, with no new sums or changes to the financial model.

## Styling and verification
In `src/features/toronto/sim.module.css`, extend section rules across the full table, keep headings aligned with sticky labels, and emphasize both closing cash rows without masking the selected month. Preserve sticky month buttons and horizontal scrolling.

Compare all displayed amounts and totals against the original schedule for partial and complete years. Verify grouping, selection and scrolling on desktop and mobile. Run `scripts/check-toronto.mjs`, TypeScript and focused lint before submitting through the merge queue.
