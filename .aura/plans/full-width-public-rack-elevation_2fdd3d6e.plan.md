---
name: Full-width public rack elevation
overview: Expand the rack, equipment rows and technical text to fill the public rack view beside the navigation, without changing rack data or the private cluster builder.
created_at: 2026-12-17T02:19:50Z
author: 283269d4945523536318d3bc06699205fc12a89e37b6860f0e61881a0086e45d
machine: local
todos:
- id: layout
  content: Expand the public rack layout and its inner elevation.
  status: completed
- id: verify
  content: Verify single-rack sizing, interaction and regressions, then ship.
  status: in_progress
---

# Full-width public rack elevation

Expand the rack, equipment rows and technical text to fill the public rack view beside the navigation, without changing rack data or the private cluster builder.

## Todos

- [x] Expand the public rack layout and its inner elevation.
- [~] Verify single-rack sizing, interaction and regressions, then ship.

<!-- end of generated header: edit below -->

## Why the rack stays narrow
The shared elevation inherits a fixed 300px card width from `src/features/cluster/RackElevation.module.css`. The public `.rackPicker > aside` rule only limits its maximum width, so widening the panel alone leaves the equipment rows narrow.

## Public layout
Scope a rack-only layout to the active view in `src/app/shared/deployments/[token]/page.tsx` and `src/features/deployments/shared.module.css`. Give the rack the space remaining beside the far-left navigation and let the elevation fill its parent. Keep navigation above the diagram on narrow screens. Preserve the centered Teaser and BOM layouts, the cluster builder’s floating card, rack selection and equipment data.

## Verification
Measure a synthetic single-rack view in a desktop and mobile browser, checking the elevation, equipment rows, text wrapping and horizontal overflow. Exercise part selection, run rack regressions, type checking and targeted lint, then submit through the merge queue.
