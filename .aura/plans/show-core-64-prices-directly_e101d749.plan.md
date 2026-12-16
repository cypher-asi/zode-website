---
name: Show CORE 64 prices directly
overview: Remove pricing disclaimers from the CORE 64 BOM, shared views and exports without changing prices or implying supplier confirmation.
created_at: 2026-12-16T21:43:17Z
author: 77584bf0f9b2f90f49c565ae9ab157c73d53cea99bd9975c1c1be9064b277acf
machine: local
todos:
- id: records
  content: Neutralize generated source wording for new and existing CORE 64 records.
  status: in_progress
  assignee: implement
- id: views
  content: Remove pricing caveats from the BOM, shared views and exports.
  status: in_progress
  assignee: frontend-engineer
- id: verify
  content: Check rendered and exported text, totals and migration replay, then ship.
  status: in_progress
---

# Show CORE 64 prices directly

Remove pricing disclaimers from the CORE 64 BOM, shared views and exports without changing prices or implying supplier confirmation.

## Todos

- [~] Neutralize generated source wording for new and existing CORE 64 records. (@implement)
- [~] Remove pricing caveats from the BOM, shared views and exports. (@frontend-engineer)
- [~] Check rendered and exported text, totals and migration replay, then ship.

<!-- end of generated header: edit below -->

## Pricing and source records
The current wording comes from both UI labels and saved source records. Use neutral SKU and unit-price labels in `scripts/bom-quotes/supermicro.mjs`, `src/features/deployments/bom/priceBasis.ts` and `BomOverview.tsx`. Keep included components, missing prices, source links and technical constraints visible.

In `scripts/bom-quotes/core-upgrade.mjs`, update only known generated wording on existing CORE records, including copied line notes. Preserve manual edits, vendor records, null quote fields and all allocations. Check `scripts/export-bom.mjs` and `scripts/bom-quotes/report.mjs` for exported text while preserving machine-readable fields and access restrictions.

## Verification
Extend `scripts/check-core-migration.mjs` and `scripts/check-rack-costs.mjs` to verify fresh and existing records, replay and export wording. Inspect rendered BOM and shared output, checking $652,500 per server, $41,760,000 compute and $47,977,166.20 total. Run typecheck and focused lint, then submit through the merge queue.
