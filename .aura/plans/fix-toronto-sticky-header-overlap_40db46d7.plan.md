---
name: Fix Toronto sticky header overlap
overview: Keep the selected month header opaque so scrolling dollar amounts cannot show through its green highlight.
created_at: 2026-12-16T05:40:36Z
author: c81c521893ebd193bebf8ebcecec15da1645bc75ac81cead5e6e0b60dbc4f228
machine: local
todos:
- id: fix
  content: Reproduce the transparent header and layer its highlight over an opaque base.
  status: completed
- id: verify
  content: Verify scrolling and selection visually on desktop and mobile, run checks and ship.
  status: in_progress
---

# Fix Toronto sticky header overlap

Keep the selected month header opaque so scrolling dollar amounts cannot show through its green highlight.

## Todos

- [x] Reproduce the transparent header and layer its highlight over an opaque base.
- [~] Verify scrolling and selection visually on desktop and mobile, run checks and ship.

<!-- end of generated header: edit below -->

## Cause and fix
In `src/features/toronto/sim.module.css`, the selected header replaces the sticky cell’s solid background with `--color-success-bg`. That token is translucent in dark mode in `src/app/globals.css`. Layer the existing highlight over `--color-bg` on the selected header only. Keep the body selection, stacking order, layout and calculations unchanged.

## Verification
Compare Chromium header screenshots before and after scrolling rows underneath the selected month at desktop and mobile widths. Scroll horizontally in both directions and switch months, checking the pinned labels and highlight in dark and light themes. Run the Toronto calculation checks, typecheck and focused lint before submitting through the merge queue.
