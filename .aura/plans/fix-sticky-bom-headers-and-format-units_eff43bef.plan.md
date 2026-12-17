---
name: Fix sticky BOM headers and format Units
overview: Keep scrolling rows from showing through worksheet headers and display grouped quantities such as 1,000 in both the public BOM and Excel without converting numbers to text.
created_at: 2026-12-17T02:38:20Z
author: 283269d4945523536318d3bc06699205fc12a89e37b6860f0e61881a0086e45d
machine: local
todos:
- id: viewer
  content: Make sticky headers opaque and format public Units on desktop and mobile.
  status: completed
  assignee: frontend-engineer
- id: excel
  content: Apply Excel number grouping and test numeric cell values and styles.
  status: in_progress
  assignee: implement
- id: verify
  content: Verify scrolling, downloads and regressions, then submit for merge.
  status: pending
- id: management
  content: Verify management allocations against deployment quote components and publish reviewed per-node specifications only.
  status: in_progress
---

# Fix sticky BOM headers and format Units

Keep scrolling rows from showing through worksheet headers and display grouped quantities such as 1,000 in both the public BOM and Excel without converting numbers to text.

## Todos

- [x] Make sticky headers opaque and format public Units on desktop and mobile. (@frontend-engineer)
- [~] Apply Excel number grouping and test numeric cell values and styles. (@implement)
- [ ] Verify scrolling, downloads and regressions, then submit for merge.
- [~] Verify management allocations against deployment quote components and publish reviewed per-node specifications only.

<!-- end of generated header: edit below -->

## Sticky header background
The sticky headers in `src/features/deployments/shared.module.css` use a translucent tint. Layer it over the opaque paper token, including at the pinned Units corner. Keep headers above body cells and give grouped numbers enough room on mobile.

## Numeric display
Format numeric Units in `src/features/deployments/SharedBomTable.tsx` with US grouping, leaving unallocated cells blank. In `src/features/deployments/bom/workbook.ts`, apply an Excel grouping number format only to numeric Units cells. Preserve the underlying values and other worksheet styles.

## Verification
Extend `scripts/check-shared-deployment.mjs` to verify the numeric value and Excel style for a four-digit quantity. Check sticky headers at multiple scroll positions on desktop and mobile, including section transitions, and run type checking, targeted lint and workbook regressions before submitting through the merge queue.
