---
name: Resize CORE to 32 nodes and fully price power
overview: Resize the existing CORE deployment to 32 Supermicro systems and 256 GPUs, remove external storage, and fully allocate both power feeds. Keep sourced custom allowances distinct from supplier prices and reconcile private, shared and exported quantities.
created_at: 2026-12-17T01:00:53Z
author: 77584bf0f9b2f90f49c565ae9ab157c73d53cea99bd9975c1c1be9064b277acf
machine: local
todos:
- id: basis
  content: Reconcile the 32-node hardware schedule and source the power and cord allowances.
  status: completed
- id: model
  content: Update rack placement, power sizing and storage-free hardware requirements.
  status: in_progress
  assignee: frontend-engineer
- id: migration
  content: Migrate the target deployment and replace generated allocations without losing manual data.
  status: in_progress
  assignee: engineer
- id: views
  content: Align private and shared views, PDFs, exports and documentation.
  status: in_progress
  assignee: implement
- id: verify
  content: Verify counts, totals, isolation and replay, then submit to the merge queue.
  status: in_progress
---

# Resize CORE to 32 nodes and fully price power

Resize the existing CORE deployment to 32 Supermicro systems and 256 GPUs, remove external storage, and fully allocate both power feeds. Keep sourced custom allowances distinct from supplier prices and reconcile private, shared and exported quantities.

## Todos

- [x] Reconcile the 32-node hardware schedule and source the power and cord allowances.
- [~] Update rack placement, power sizing and storage-free hardware requirements. (@frontend-engineer)
- [~] Migrate the target deployment and replace generated allocations without losing manual data. (@engineer)
- [~] Align private and shared views, PDFs, exports and documentation. (@implement)
- [~] Verify counts, totals, isolation and replay, then submit to the merge queue.

<!-- end of generated header: edit below -->

## Deployment and migration
`scripts/migrate.mjs` currently upgrades the original CORE ID from 32 to 64. Add a scoped, replay-safe revision in `scripts/bom-quotes/` and guard the previous upgrade from reversing it. Update the deployment, phase, cluster settings and stored financial amounts together. Retain February 1, 2027, $5/GPU-hour and 30% prepayment. Archive replaced allocations, preserve manual data and leave unrelated deployments untouched.

## Quantities and power
Use `src/features/cluster/model/build.ts`, `coreRacks.ts` and `src/features/deployments/bom/slots.ts` to reconcile four compute racks and two network racks against actual placements. Remove VAST and its installation and dedicated components, retain onboard drives, and distinguish per-node quantities from fixed equipment. Keep four front-end switches and price all 16 cords.

Each feed needs 12 horizontal 2U and eight rear 0U compute PDUs. Size network PDUs for 60 kW per rack using 100 A, 208 V three-phase capacity at continuous load. At 80% utilization, three per network rack provide about 86.5 kW, making 26 per feed and 52 total. Confirm the sizing and pricing against ENG282 and ENG278 research. Record source links, estimate method and allowances where exact custom parts lack quotes. Neither 60 A products nor unconfirmed package allocations count.

## Views and verification
Align `BomOverview.tsx`, `sharedHardware.ts`, deployment PDFs and `scripts/bom-quotes/report.mjs` with the revised design. Keep shared views free of private rates. Update documentation and extend `scripts/check-core-migration.mjs` and `scripts/check-rack-costs.mjs` for existing and fresh databases, replay, manual edits, fixed equipment, coverage, financials and totals. Render private and public output, run typecheck and lint, then ship through the merge queue.
