---
name: Collapse the Toronto sidebar by default
overview: Give the cash-flow simulator more desktop space with a compact, accessible sidebar toggle. Preserve the existing mobile navigation and other portal pages.
created_at: 2026-12-16T05:32:34Z
author: 9aaad458a4346282d0c25da513dce14b5bfac37262e7c94b807c1b90f4940bb5
machine: local
todos:
- id: toggle
  content: Implement the Toronto-only sidebar toggle and coordinated layout sizing.
  status: completed
- id: verify
  content: Check types, lint, desktop interactions, mobile layout and another portal page.
  status: completed
- id: ship
  content: Submit the change to the merge queue.
  status: in_progress
---

# Collapse the Toronto sidebar by default

Give the cash-flow simulator more desktop space with a compact, accessible sidebar toggle. Preserve the existing mobile navigation and other portal pages.

## Todos

- [x] Implement the Toronto-only sidebar toggle and coordinated layout sizing.
- [x] Check types, lint, desktop interactions, mobile layout and another portal page.
- [~] Submit the change to the merge queue.

<!-- end of generated header: edit below -->

## Sidebar behavior
The screenshot shows the app sidebar, not the separate portal rail. In `src/features/portal/PortalSidebar.tsx`, use the existing active app and view change logic to start Toronto collapsed on each visit. Keep a native toggle button visible in both states with a directional icon, accessible name, visible focus and `aria-expanded`. Hide the title and links from view and keyboard navigation while collapsed.

## Layout
In `src/features/portal/sidebar.module.css` and `src/features/portal/shell.module.css`, use a Toronto-only collapsed marker to reduce `--sidebar-width` to the toggle width. The existing `--sidebar-space` calculation will return the remaining space to the simulator. Keep the current behavior at 1100px and below, where the sidebar is already hidden.

## Verification
Read the installed Next.js guidance before editing. Run typecheck and lint, then verify in a local browser that reload starts collapsed, keyboard and pointer toggles resize the simulator, and mobile and another portal page retain their layouts. Submit the verified change to the merge queue.
