---
name: Far-left navigation and item-first BOM spreadsheet
overview: Keep deployment content centered independently of the left navigation. Open BOM on a read-only item worksheet with real numeric Units and a matching Excel download.
created_at: 2026-12-17T02:16:41Z
author: 283269d4945523536318d3bc06699205fc12a89e37b6860f0e61881a0086e45d
machine: local
todos:
- id: data
  content: Make item quantities the first public worksheet and verify Excel parity.
  status: completed
- id: viewer
  content: Position navigation at the far left and build the accessible spreadsheet view.
  status: completed
- id: verify
  content: Check browser layouts, privacy, exports and regressions, then ship.
  status: in_progress
---

# Far-left navigation and item-first BOM spreadsheet

Keep deployment content centered independently of the left navigation. Open BOM on a read-only item worksheet with real numeric Units and a matching Excel download.

## Todos

- [x] Make item quantities the first public worksheet and verify Excel parity.
- [x] Position navigation at the far left and build the accessible spreadsheet view.
- [~] Check browser layouts, privacy, exports and regressions, then ship.

<!-- end of generated header: edit below -->

## Current behavior
The viewer aligns navigation against the document rather than the viewport. The first worksheet currently summarizes coverage, which can collapse multiple units into a single lot. The allocation rows already carry actual deployment quantities.

## Layout and worksheet behavior
Use `src/features/deployments/shared.module.css` to align navigation at the left page inset with balanced space around the content. Move navigation above the viewer when side space runs out. Keep Teaser and access checks in `src/app/shared/deployments/[token]/page.tsx` unchanged.

In `src/features/deployments/bom/sharedHardware.ts`, put the item worksheet first and label its numeric `line.quantity` column Units. Keep Coverage as a separate worksheet, and retain the reviewed slot and part-number restrictions. Both the table and Excel writer will consume the same ordered sheets.

In `src/features/deployments/SharedWorkbook.tsx`, add keyboard-operable worksheet tabs, numbered rows, clear column headers and prominent right-aligned Units. Keep scrolling inside the grid and preserve empty, loading and error states.

## Verification
Extend `scripts/check-shared-deployment.mjs` to compare source quantities, including lot allocations, with the exported workbook and check privacy. Exercise desktop and mobile layouts, worksheet switching, downloads and restricted links with synthetic deployment data. Run the PDF and rack regressions, type checking and targeted lint before submitting to the merge queue.
