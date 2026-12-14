---
name: Upgrade the default CORE deployment to 64 nodes
overview: Move the existing CORE deployment to eight 48U compute racks and size its network from demand. Reconcile hardware costs against the attached Computacenter workbook without changing custom deployments or counting alternatives twice.
created_at: 2026-12-14T22:12:50Z
author: 456834e512346cc4fed65597b38c87b96b00c2af7914021d1246d642340c634e
machine: local
todos:
- id: scope
  content: Identify and upgrade only the current default CORE deployment and phase.
  status: completed
- id: racks
  content: 'Apply ten-rack limit: size eight compute racks and NET-A/B, quantify unplaced demand separately.'
  status: completed
- id: quote
  content: Reconcile the workbook and apply supported hardware allocations without overlap.
  status: completed
- id: parity
  content: Verify deployment views, BOM totals and exports with regression fixtures.
  status: completed
- id: ship
  content: Run checks, submit to the merge queue and report totals and gaps.
  status: in_progress
---

# Upgrade the default CORE deployment to 64 nodes

Move the existing CORE deployment to eight 48U compute racks and size its network from demand. Reconcile hardware costs against the attached Computacenter workbook without changing custom deployments or counting alternatives twice.

## Todos

- [x] Identify and upgrade only the current default CORE deployment and phase.
- [x] Apply ten-rack limit: size eight compute racks and NET-A/B, quantify unplaced demand separately.
- [x] Reconcile the workbook and apply supported hardware allocations without overlap.
- [x] Verify deployment views, BOM totals and exports with regression fixtures.
- [~] Run checks, submit to the merge queue and report totals and gaps.

<!-- end of generated header: edit below -->

## Existing deployment
The CORE checks in `src/features/cluster/model/core.ts`, `src/features/deployments/config/resolve.ts` and `scripts/import-bom.mjs` currently require 32 nodes. Update the shared recognition logic and add a guarded, idempotent upgrade for the existing default deployment and phase, including saved cluster settings and displayed names. Leave customized deployments and historical quotes intact.

## Rack and capacity model
Replace the fixed pair of network racks in `build.ts` and `coreRacks.ts` with racks sized to actual equipment, space and power requirements. Use the same model for the rack link, deployment totals, phase sizing, storage, power and exported placements. Check that every node and network device is placed once.

## Quote reconciliation
The repository already contains a Computacenter v1.2 seed. Verify `scripts/bom-quotes/computacenter.mjs` against both workbook sheets, treating the summary as a cross-check rather than extra items. Use the full network with storage as the default where applicable. Keep alternate optics and no-storage quantities separate. In `allocate.mjs`, deployment BOM logic and export reporting, fill only matching uncovered demand within quoted quantities. Preserve manual pricing, exclusions and historical source records. Do not split the bundled rack subtotal into invented unit prices.

## Verification and delivery
Extend `scripts/check-rack-costs.mjs` to cover the upgraded default, custom and historical cases, repeat execution, quote limits and UI/export parity. Run focused checks, typecheck and lint, then submit through the merge queue. Report calculated totals, unpriced demand, branch and any remaining rollout steps separately from live data changes.
