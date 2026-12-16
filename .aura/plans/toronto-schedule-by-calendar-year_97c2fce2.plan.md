---
name: Toronto schedule by calendar year
overview: Transpose the monthly schedule while keeping its year and month selection synchronized with the chart and monthly details. Preserve financing calculations and team-only access.
created_at: 2026-12-16T05:22:11Z
author: c81c521893ebd193bebf8ebcecec15da1645bc75ac81cead5e6e0b60dbc4f228
machine: local
todos:
- id: schedule
  content: Start a fresh branch retaining financing and implement the synchronized annual schedule.
  status: completed
- id: style
  content: Adapt sticky headers, labels, selection and mobile scrolling to the transposed table.
  status: completed
- id: checks
  content: Test annual totals and desktop and mobile interactions, run checks and ship.
  status: in_progress
---

# Toronto schedule by calendar year

Transpose the monthly schedule while keeping its year and month selection synchronized with the chart and monthly details. Preserve financing calculations and team-only access.

## Todos

- [x] Start a fresh branch retaining financing and implement the synchronized annual schedule.
- [x] Adapt sticky headers, labels, selection and mobile scrolling to the transposed table.
- [~] Test annual totals and desktop and mobile interactions, run checks and ship.

<!-- end of generated header: edit below -->

## Selection and layout
`src/features/toronto/Simulator.tsx` already owns the selected month and clamps it when the horizon shrinks. Derive the displayed year from that index rather than maintaining separate year state. In `Schedule.tsx`, put the year picker at the top right and switch to the first modeled month of a newly selected year without jumping away from the table. Month header buttons will select the corresponding global month and open its details.

Render metrics down the left, modeled months across the top and Total on the right. Update `sim.module.css` to keep line labels and month headers visible while scrolling, highlight the selected column and fit narrow screens without page overflow.

## Annual totals and checks
Use `model.ts`’s existing `total` on the selected calendar slice. Sum flows, take first opening debt, last closing debt and ending cumulative cash, and leave the non-additive GPU price blank with a dash. Clarify these rules in the notes.

Check partial and full years in `scripts/check-toronto.mjs`. Exercise desktop and mobile year changes, month selection in both directions, sticky labels, horizon changes and reset. Run typecheck, focused lint and calculation checks before submitting through the queue.
