---
name: Expand the Toronto monthly schedule
overview: Let the schedule grow to fit every row while keeping horizontal scrolling inside the table and vertical scrolling on the page.
created_at: 2026-12-16T06:08:10Z
author: c81c521893ebd193bebf8ebcecec15da1645bc75ac81cead5e6e0b60dbc4f228
machine: local
todos:
- id: expand
  content: Remove the schedule height cap and keep horizontal overflow local.
  status: completed
- id: verify
  content: Verify desktop and mobile scrolling, selection and header readability, then run project checks.
  status: completed
- id: ship
  content: Submit the verified change through the merge queue.
  status: in_progress
---

# Expand the Toronto monthly schedule

Let the schedule grow to fit every row while keeping horizontal scrolling inside the table and vertical scrolling on the page.

## Todos

- [x] Remove the schedule height cap and keep horizontal overflow local.
- [x] Verify desktop and mobile scrolling, selection and header readability, then run project checks.
- [~] Submit the verified change through the merge queue.

<!-- end of generated header: edit below -->

## Schedule layout
The schedule wrapper in `src/features/toronto/sim.module.css` caps the table at 420px. Remove that cap and use `overflow-x: auto` on `.scroll`. Keep the existing page overflow, sticky row labels and opaque selected header. The year picker and horizontal selection logic in `Schedule.tsx` need no changes.

## Verification
Use local Chromium at desktop and mobile widths to check that the wrapper has no vertical overflow, the page reaches the last row, and wide years scroll horizontally without widening the page. Switch years and months and check header readability in both themes. Run Toronto checks, type checking, focused lint and diff checks before submitting to the merge queue.
