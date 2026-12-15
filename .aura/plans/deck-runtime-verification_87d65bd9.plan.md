---
name: Deck runtime verification
overview: Exercise the deployed code paths in local Chromium with disposable PostgreSQL data and a fixture PDF. Fix any confirmed regressions and separate local proof from production-only checks.
created_at: 2026-12-15T16:47:37Z
author: f42dbfdbd85d0dad527c0dd1d831a7ae4074cc9244b6c7dd3869466d51126349
machine: local
todos:
- id: local
  content: Start a fresh branch and prepare isolated Next, PostgreSQL and Chromium fixtures.
  status: completed
- id: browser
  content: Verify email entry, deep links, slide tracking and fixture PDF download in Chromium.
  status: completed
- id: roles
  content: Verify team and nonteam report visibility and overlap totals against disposable data.
  status: completed
- id: finish
  content: Fix and retest confirmed regressions, clean up fixtures and report results.
  status: in_progress
---

# Deck runtime verification

Exercise the deployed code paths in local Chromium with disposable PostgreSQL data and a fixture PDF. Fix any confirmed regressions and separate local proof from production-only checks.

## Todos

- [x] Start a fresh branch and prepare isolated Next, PostgreSQL and Chromium fixtures.
- [x] Verify email entry, deep links, slide tracking and fixture PDF download in Chromium.
- [x] Verify team and nonteam report visibility and overlap totals against disposable data.
- [~] Fix and retest confirmed regressions, clean up fixtures and report results.

<!-- end of generated header: edit below -->

## Local runtime
The existing `scripts/check-deck.mjs` covers handlers and SQL but does not run a browser. Use the installed Chromium package and Next server in this checkout, with isolated database and Blob adapters, test-only account sessions and no production credentials. Keep fixtures temporary.

## Browser evidence
Exercise `src/app/deck/page.tsx` and `/deck/pdf` before and after submitting an email on a deep link. Check the actual slide, download bytes and headers, and focused versus hidden activity. Compare signed-out, member and team views of `/portal/analytics/deck` using the real authorization path. Check that duplicate and overlapping intervals are credited once by `src/features/analytics/deckReport.ts`.

## Closeout
Fix only reproduced regressions in the affected files, extend `scripts/check-deck.mjs` if needed, and rerun checks. Remove fixtures and report browser results, remaining limitations and any shipped fix. A fixture download does not establish production Blob availability or PDF generation.
