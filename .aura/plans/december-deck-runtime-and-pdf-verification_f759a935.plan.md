---
name: December deck runtime and PDF verification
overview: Verify merge 621a0342 in an isolated local export using Chromium, a real locally printed deck PDF and disposable state. Leave repository files and production untouched.
created_at: 2026-12-15T17:07:43Z
author: f42dbfdbd85d0dad527c0dd1d831a7ae4074cc9244b6c7dd3869466d51126349
machine: local
todos:
- id: export
  content: Prepare an isolated export of 621a0342 and disposable runtime dependencies.
  status: completed
- id: browser
  content: Check email deep links, rendered December figures and workbook isolation in Chromium.
  status: completed
- id: pdf
  content: Print the real local deck, inspect its contents and verify gated delivery byte for byte.
  status: completed
- id: cleanup
  content: Remove fixtures and report local evidence, limitations and any separate live observations.
  status: completed
---

# December deck runtime and PDF verification

Verify merge 621a0342 in an isolated local export using Chromium, a real locally printed deck PDF and disposable state. Leave repository files and production untouched.

## Todos

- [x] Prepare an isolated export of 621a0342 and disposable runtime dependencies.
- [x] Check email deep links, rendered December figures and workbook isolation in Chromium.
- [x] Print the real local deck, inspect its contents and verify gated delivery byte for byte.
- [x] Remove fixtures and report local evidence, limitations and any separate live observations.

<!-- end of generated header: edit below -->

## Local evidence
The merge updated `src/features/deck/slides.full.ts` and `src/features/deck/revenueRamp.ts`. Export that revision outside the checkout and use local database and private storage adapters. Exercise email entry on a late slide, check rendered December economics, revenue and fundraising figures, and inspect requests and links for workbook exposure.

## Print and delivery
Use `scripts/make-deck-pdf.mjs` in local mode, inspect the resulting pages with `pdftotext`, and serve those exact bytes through `src/app/deck/pdf/route.ts` using disposable storage. Compare gated and authorized downloads, digests and headers. Check for workbook files, embedded attachments and accessible links separately from model citations. Remove temporary state and report local results separately from any read-only live evidence. No code edits or shipping are requested.
