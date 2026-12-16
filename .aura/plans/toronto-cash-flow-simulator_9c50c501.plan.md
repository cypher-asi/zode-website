---
name: Toronto cash-flow simulator
overview: Add a team-only Toronto simulator to ZODE’s portal, reconcile the monthly economics and ship through the merge queue.
created_at: 2026-12-16T03:30:42Z
author: 72a297299165fa9d596017e6518c500c68718e0ec3dc56e240d0440e9466d889
machine: local
todos:
- id: setup
  content: Start a fresh branch, restore dependencies and read the installed Next.js guides.
  status: completed
- id: model
  content: Define scenario types, server-only defaults and monthly calculations.
  status: completed
- id: route
  content: Add team navigation and the guarded portal page.
  status: completed
- id: view
  content: Build linked inputs, chart, bridge, schedule and assumption notes.
  status: completed
- id: test
  content: Verify calculations, interactions, privacy, types and lint.
  status: completed
- id: ship
  content: Submit through the merge queue and report access and status.
  status: in_progress
---

# Toronto cash-flow simulator

Add a team-only Toronto simulator to ZODE’s portal, reconcile the monthly economics and ship through the merge queue.

## Todos

- [x] Start a fresh branch, restore dependencies and read the installed Next.js guides.
- [x] Define scenario types, server-only defaults and monthly calculations.
- [x] Add team navigation and the guarded portal page.
- [x] Build linked inputs, chart, bridge, schedule and assumption notes.
- [x] Verify calculations, interactions, privacy, types and lint.
- [~] Submit through the merge queue and report access and status.

<!-- end of generated header: edit below -->

## Private access
The Capacity layout mounts a sites workspace, so the simulator will have its own team-only entry in `src/features/portal/nav.ts` at `/portal/toronto`. Restore dependencies and read the installed Next.js guides per `AGENTS.md` before coding. In `src/app/(portal)/portal/toronto/page.tsx`, call `requireTeam` before passing server-only defaults to the interactive view. Keep scenarios in memory and out of URLs and public assets.

## Monthly model
In `src/features/toronto/model.ts`, calculate monthly earnings, collections, debt service and cumulative cash from April 2027. Compound eligible escalations each January, apply contingency before SLA, charge interest on opening debt and pay equal principal. Treat both prepayments as settled before month one. Deduct the customer advance allocation from collections and credit prepaid rent only in the first 24 months, without changing EBITDA.

The supplied costs give $340,557.4998 operating expense and $1,528,242.5002 EBITDA. Preserve precision and display cents to explain the whole-dollar rounding difference. Opening net cash is $356,175.83.

## Interactive view
Build responsive controls and results in `src/features/toronto/` using portal tokens. Pair sliders with precise fields, clamp selection when the term changes and reset the scenario and month together. Link the chart, month picker and schedule to a detailed earnings-to-cash bridge. Show term flows and ending balances separately. Document assumptions and exclusions in the view.

## Verification and delivery
Add `scripts/check-toronto.mjs` for default reconciliation, calendar boundaries, amortization, credits and scenario changes. Exercise controls, reset, mobile layout and access protection locally, run type and lint checks, then use `git_ship` and report the route and queue status.
