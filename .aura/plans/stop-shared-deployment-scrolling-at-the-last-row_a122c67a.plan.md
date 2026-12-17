---
name: Stop shared deployment scrolling at the last row
overview: Keep the shared deployment viewer within the viewport and preserve scrolling inside the active worksheet or preview. Verify that changing views cannot leave the page scrolled into empty space.
created_at: 2026-12-17T03:20:06Z
author: 1252b752f0ef2be507005cca63cf247f883fece30f24ebaa3b8da3f1147924ee
machine: local
todos:
- id: measure
  content: Reproduce and measure outer overflow across shared views.
  status: completed
- id: contain
  content: Constrain the deployment layout and preserve worksheet and PDF scrolling.
  status: completed
- id: verify
  content: Check desktop and mobile scroll boundaries, navigation and previews, then submit for merge.
  status: in_progress
---

# Stop shared deployment scrolling at the last row

Keep the shared deployment viewer within the viewport and preserve scrolling inside the active worksheet or preview. Verify that changing views cannot leave the page scrolled into empty space.

## Todos

- [x] Reproduce and measure outer overflow across shared views.
- [x] Constrain the deployment layout and preserve worksheet and PDF scrolling.
- [~] Check desktop and mobile scroll boundaries, navigation and previews, then submit for merge.

<!-- end of generated header: edit below -->

## Locate the excess height
The screenshot shows both a worksheet scrollbar and a document scrollbar. In `src/features/deployments/shared.module.css`, the page has a viewport height and minimum height, while the workbook panel and worksheet both allow scrolling. Measure the document, page, panel and worksheet with the real site header and global styles, including after switching from a tall PDF to a short worksheet. Check for overflowing descendants and retained scroll positions before choosing the fix.

## Contain scrolling in the active view
Scope the fix to the deployment viewer in `src/features/deployments/shared.module.css` and, if needed, its wrapper in `src/app/shared/deployments/[token]/page.tsx`. Let the active panel shrink to available space and keep the worksheet as the main BOM scroll area. Prevent wheel and touch scrolling at its boundary from moving the document into empty space. Preserve access to wrapped controls on short screens, sticky headings, horizontal table scrolling and each PDF’s own scrolling. Avoid a global scroll lock.

## Verify the boundary
On desktop and mobile, scroll past the last row with wheel and touch input, check that the row remains visible and verify the outer page does not move into blank space. Switch among long and short worksheets, the rack view, teaser and both Data Center PDFs, then return to the BOM. Exercise empty and error states, run the shared deployment checks, typecheck and focused lint, then submit with `git_ship`.
