---
name: Read-only December model reconciliation
overview: Compare saved workbook results to current deck claims locally and report differences to COO1 without changing project files.
created_at: 2026-12-15T16:57:36Z
author: c4eef49cb0cacafb22b859651e50a7b2453162deb55316404aa7e82d97853b46
machine: local
todos:
- id: tie
  content: Reconcile monthly results, capital and unit assumptions against deck claims.
  status: completed
- id: report
  content: Report verified figures, discrepancies and limits to COO1.
  status: completed
---

# Read-only December model reconciliation

Compare saved workbook results to current deck claims locally and report differences to COO1 without changing project files.

## Todos

- [x] Reconcile monthly results, capital and unit assumptions against deck claims.
- [x] Report verified figures, discrepancies and limits to COO1.

<!-- end of generated header: edit below -->

## Evidence
The deck still cites November in `src/features/deck/revenueRamp.ts` and `src/features/deck/slides.full.ts`. Use local workbook XML to inspect saved values, units, scenario inputs and monthly formulas. Check quarter and year totals against Summary and distinguish forecasts from commercial claims.

## Decisions
Keep the workbook private. Return cell references and discrepancies in chat only; no site edits, exports or commits.
