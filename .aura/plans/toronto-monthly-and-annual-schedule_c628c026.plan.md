---
name: Toronto monthly and annual schedule
overview: Add a Monthly / Annual toggle that preserves the monthly selection and shows each modeled calendar year’s totals in Annual view.
created_at: 2026-12-16T06:11:45Z
author: c81c521893ebd193bebf8ebcecec15da1645bc75ac81cead5e6e0b60dbc4f228
machine: local
todos:
- id: views
  content: Implement the schedule toggle, shared calendar summaries and responsive styling.
  status: completed
- id: verify
  content: Compare both views and verify selection, layout and project checks.
  status: completed
- id: ship
  content: Submit the verified changes through the merge queue.
  status: in_progress
---

# Toronto monthly and annual schedule

Add a Monthly / Annual toggle that preserves the monthly selection and shows each modeled calendar year’s totals in Annual view.

## Todos

- [x] Implement the schedule toggle, shared calendar summaries and responsive styling.
- [x] Compare both views and verify selection, layout and project checks.
- [~] Submit the verified changes through the merge queue.

<!-- end of generated header: edit below -->

## Views and totals
`src/features/toronto/Schedule.tsx` currently slices the projection to the selected calendar year. Group the projection by year in order, and use the same grouped months for the monthly Total and annual columns. Reuse `total` from `src/features/toronto/model.ts` for first opening debt, last ending debt and cumulative cash, and summed flows. Show a dash for price in both summaries. Include partial years without extrapolation or an extra grand total.

## Controls and layout
Keep the view local to `Schedule`, defaulting to Monthly. Add labeled pressed buttons beside the year picker, hide the picker in Annual, and update the heading and table label. Switching views must not change the selected month. Reveal it again when returning to Monthly. Share the grouped row markup and adapt column spans. In `src/features/toronto/sim.module.css`, wrap controls on narrow screens and limit Total styling to Monthly while retaining full height and sticky row labels.

## Verification
Compare every annual cell against its monthly Total in local Chromium, including partial years. Check selection restoration, updated projections, horizontal scrolling and full height at desktop and mobile widths. Run Toronto checks, focused lint, TypeScript and diff checks before queue submission.
