---
name: Reconcile CORE 64 PDU coverage
overview: Correct the outstanding count to 40 PDUs per feed, 80 total. Retain the 24 priced network PDUs and exclude unconfirmed Pegatron package units from active coverage without changing cost.
created_at: 2026-12-17T00:55:13Z
author: 77584bf0f9b2f90f49c565ae9ab157c73d53cea99bd9975c1c1be9064b277acf
machine: local
todos:
- id: correct
  content: Exclude unconfirmed package PDUs from CORE 64 active coverage.
  status: completed
- id: verify
  content: Verify counts, exports, replay and costs and update documentation.
  status: completed
- id: ship
  content: Run final checks and submit the correction to the merge queue.
  status: in_progress
---

# Reconcile CORE 64 PDU coverage

Correct the outstanding count to 40 PDUs per feed, 80 total. Retain the 24 priced network PDUs and exclude unconfirmed Pegatron package units from active coverage without changing cost.

## Todos

- [x] Exclude unconfirmed package PDUs from CORE 64 active coverage.
- [x] Verify counts, exports, replay and costs and update documentation.
- [~] Run final checks and submit the correction to the merge queue.

<!-- end of generated header: edit below -->

## Reconciliation
At 208 V each feed needs 40 compute PDUs and 12 network PDUs. The old 30-unit gap used 46 required minus 16 unconfirmed. The later 24-unit gap still credits those 16. With only 12 network units priced per feed, 52 minus 12 leaves 40 outstanding per feed. These are sourcing gaps, not a claim that priced equipment has been purchased.

## Active allocations
Use the original Pegatron quote and slot identity in `scripts/bom-quotes/core-supplement.mjs` to retire only unconfirmed package allocations for CORE 64. Keep the original records for audit, retain manual coverage and avoid counting the alternative rack bundle alongside priced network PDUs. Check `rackAllocations` in `src/features/deployments/bom/rackCosts.ts` for consistent active filtering in views and exports.

## Verification
Update `docs/core-64.md`, `scripts/check-core-migration.mjs` and `scripts/check-rack-costs.mjs`. Verify fresh installs and replay, shared quantities, exported coverage, manual overrides and unchanged CORE 32 behavior. Check $44,256 per feed and the $48,324,675.25 baseline subtotal, then run typecheck and focused lint and submit to the merge queue.
