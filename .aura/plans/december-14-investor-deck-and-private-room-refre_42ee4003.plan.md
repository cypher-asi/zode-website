---
name: December 14 investor deck and private room refresh
overview: Reconcile the gated deck and its PDF with the attached December 14 model, then ship through the merge queue. Publish dated private room copies only where existing access and history can be verified.
created_at: 2026-12-15T16:57:44Z
author: 80dc4915c6b55541203d6687ea2ec88c2837525733cd79f4e734c413debc9cdf
machine: local
todos:
- id: model
  content: Validate the December workbook and regenerate the consolidated revenue ramp.
  status: completed
- id: slides
  content: Reconcile capital, operating assumptions and slide copy with the model.
  status: completed
- id: verify
  content: Check web and PDF consistency, access, tracking and Git contents.
  status: completed
- id: ship
  content: Ship the deck changes through the merge queue.
  status: completed
- id: room
  content: 'Verify publishing authorization and report blockers: production database unavailable; no room changes made.'
  status: completed
---

# December 14 investor deck and private room refresh

Reconcile the gated deck and its PDF with the attached December 14 model, then ship through the merge queue. Publish dated private room copies only where existing access and history can be verified.

## Todos

- [x] Validate the December workbook and regenerate the consolidated revenue ramp.
- [x] Reconcile capital, operating assumptions and slide copy with the model.
- [x] Check web and PDF consistency, access, tracking and Git contents.
- [x] Ship the deck changes through the merge queue.
- [x] Verify publishing authorization and report blockers: production database unavailable; no room changes made.

<!-- end of generated header: edit below -->

## Financials
The deck still cites November 10. Use `scripts/write-revenue-ramp.mjs --file` against the attachment to regenerate `src/features/deck/revenueRamp.ts`, validating the workbook layout and monthly totals. Reconcile `src/features/deck/slides.full.ts` capital stacks, assumptions and related claims against the workbook and independent reconciliation. Keep unrelated targets distinct from modeled results.

## Verification and release
Run type, lint and deck checks. Compare the gated web and local print output using `scripts/make-deck-pdf.mjs`, keeping generated files private and outside Git. Preserve the existing access checks, tracking and production postbuild PDF path. Inspect the diff for sensitive files before `git_ship`.

## Private room
No database or Blob credentials were visible in the environment. Check for authorized access before using `scripts/import-data-room.mjs` and `scripts/write-master-summary.mjs`. Verify the prior model and deck locations and effective sharing separately. Add dated versions without deleting history, verify latest files and summary, and report any blocked or unverified publishing separately from code shipment.
