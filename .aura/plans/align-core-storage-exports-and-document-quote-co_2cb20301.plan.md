---
name: Align CORE storage exports and document quote coverage
overview: Derive storage placement and pricing from the same phase data in PDF and JSON, without changing the ten-rack design or active BOM. Verify export parity and migration replay on disposable fixtures.
created_at: 2026-12-14T22:24:20Z
author: 456834e512346cc4fed65597b38c87b96b00c2af7914021d1246d642340c634e
machine: local
todos:
- id: summary
  content: Share phase storage coverage between JSON and authorized PDF output.
  status: completed
- id: tests
  content: Test export parity, privacy and migration replay on disposable fixtures.
  status: completed
- id: docs
  content: Document workbook quantities, modeled demand, placements and exclusions.
  status: completed
- id: ship
  content: Verify checks and submit the follow-up through the merge queue.
  status: in_progress
---

# Align CORE storage exports and document quote coverage

Derive storage placement and pricing from the same phase data in PDF and JSON, without changing the ten-rack design or active BOM. Verify export parity and migration replay on disposable fixtures.

## Todos

- [x] Share phase storage coverage between JSON and authorized PDF output.
- [x] Test export parity, privacy and migration replay on disposable fixtures.
- [x] Document workbook quantities, modeled demand, placements and exclusions.
- [~] Verify checks and submit the follow-up through the merge queue.

<!-- end of generated header: edit below -->

## Storage reporting
`src/features/deployments/pdf.ts` currently declares all CORE storage unquoted, while `scripts/bom-quotes/report.mjs` checks priced allocations. Extract a shared storage summary in `src/features/deployments/bom/` using phase sizing, modeled capacity and active priced storage quantities. Preserve the JSON threshold for full coverage and distinguish partial coverage in explanatory text. Use phase overrides rather than deployment defaults alone.

Pass only authorized coverage information to the PDF from `src/app/api/deployments/[id]/pdf/route.ts`. Shared or unauthorized PDFs should describe demand and placement without asserting a pricing status or revealing private BOM details.

## Quantities and exclusions
Document the decision in `docs/core-64.md`: quote quantities are not requirements. Compare workbook quantities with required, installed and actively priced quantities for switches, VAST, cabinets and other gaps. Explain the subtotal exclusions, the NET-A/B space limit and why unplaced equipment draws no modeled power. Keep allocations, elevations and demand unchanged.

## Verification
Extend `scripts/check-rack-costs.mjs` for full, partial, absent and inactive pricing, phase scope, zero demand and public output. Replay `upgradeCore` twice on disposable database fixtures with historical rows and manual overrides, checking unchanged totals and no duplicated records. Run type generation, typecheck, focused lint and regression checks before merge-queue submission.
