---
name: Center the rack at PDF page width
overview: Match the visible rack card to the PDF page rather than stretching it across the viewport. Keep the equipment rows, summary and technical notes together within the same responsive margins.
created_at: 2026-12-17T02:29:21Z
author: 283269d4945523536318d3bc06699205fc12a89e37b6860f0e61881a0086e45d
machine: local
todos:
- id: size
  content: Center the shared rack and align its inner margins with the PDF viewer.
  status: completed
- id: verify
  content: Measure desktop and mobile previews, test interactions and exports, then ship.
  status: in_progress
---

# Center the rack at PDF page width

Match the visible rack card to the PDF page rather than stretching it across the viewport. Keep the equipment rows, summary and technical notes together within the same responsive margins.

## Todos

- [x] Center the shared rack and align its inner margins with the PDF viewer.
- [~] Measure desktop and mobile previews, test interactions and exports, then ship.

<!-- end of generated header: edit below -->

## Which view needs the fix
The screenshot’s Share and Export presentation toolbar belongs to `src/app/shared/deployments/[token]/page.tsx`. The private `ClusterConfigurator` uses a separate floating elevation without that toolbar. Leave its sizing and the export generators unchanged.

## Match the PDF preview
In `src/features/deployments/shared.module.css`, remove the rack-only full-width grid override. Use the existing centered PDF frame width of `calc(8.5in + 48px)` and match the 24px side padding in `src/features/data-room/viewers/PdfViewer.tsx`. Keep the elevation at 100% of the inner page width so its rows fill the available area without restoring the narrow floating card. Retain mobile navigation and allow the preview to shrink.

## Verification
Compare the rendered PDF canvas and rack bounds at wide desktop and mobile widths using a synthetic deployment. Measure centering, row width and horizontal overflow, exercise rack and part selection, and verify downloads and unavailable states. Run targeted checks and submit through the merge queue.
