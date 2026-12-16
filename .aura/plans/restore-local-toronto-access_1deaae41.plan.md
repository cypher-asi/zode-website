---
name: Restore local Toronto access
overview: Fix the uncached authentication error, verify sign-in routing in Chromium and keep the private simulator available locally.
created_at: 2026-12-16T03:38:48Z
author: 72a297299165fa9d596017e6518c500c68718e0ec3dc56e240d0440e9466d889
machine: local
todos:
- id: diagnose
  content: Reproduce the issue in Chromium on merged main and check authorized local configuration.
  status: completed
- id: fix
  content: Isolate the uncached session check and correct any verified return-path defect.
  status: completed
- id: verify
  content: Check privacy, login routing, interactions, calculations, types and lint.
  status: completed
- id: ship
  content: Ship the fix and confirm the local preview remains available.
  status: in_progress
---

# Restore local Toronto access

Fix the uncached authentication error, verify sign-in routing in Chromium and keep the private simulator available locally.

## Todos

- [x] Reproduce the issue in Chromium on merged main and check authorized local configuration.
- [x] Isolate the uncached session check and correct any verified return-path defect.
- [x] Check privacy, login routing, interactions, calculations, types and lint.
- [~] Ship the fix and confirm the local preview remains available.

<!-- end of generated header: edit below -->

## Why the link fails
Port 4687 answers HTTP requests, but Next.js reports uncached data outside Suspense on `/portal/toronto`. This worktree also lacks `DATABASE_URL` and `SESSION_SECRET`, so a successful login cannot be presumed.

## Repair and verify
Start from merged main and reproduce the browser failure. Wrap the team check in `src/app/(portal)/portal/toronto/page.tsx` with an explicit Suspense boundary and the portal loading fallback. Keep `requireTeam` ahead of the private props. Check the login form’s `next` destination against the return path in `src/features/account/actions.ts`.

Use authorized local configuration if available without copying or exposing secrets. Verify the route and login form in Chromium, exercise the signed-in simulator if authorized or rerun isolated browser checks otherwise. Run focused lint, types and model checks, ship and leave the loopback server running. Report any unverified steps explicitly.
