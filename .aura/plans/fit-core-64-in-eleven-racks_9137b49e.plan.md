---
name: Fit CORE 64 in eleven racks
overview: Add NET-C for the remaining equipment and reconcile layout, power, storage and quote coverage for fresh and existing CORE 64 deployments. Verify exports against FEN47’s merged baseline.
created_at: 2026-12-14T22:29:45Z
updated_at: 2026-12-14T22:30:15Z
author: aaaa0c4d1adce501b3a238c58418b98788ee7cd82c9ae1bd3a121c8b49c886c7
machine: local
todos:
- id: model
  content: Implement NET-C, fit accounting and placed power and capacity.
  status: completed
- id: outputs
  content: Align BOM, controls and exports with the rack model.
  status: completed
- id: migration
  content: Reconcile fresh and existing CORE allocations and stored phase power safely.
  status: completed
- id: verify
  content: Verify elevations, migration replay, team PDF/JSON parity and public quote privacy.
  status: completed
- id: ship
  content: Document measured fit, subtotal and validation needs, then submit to the merge queue.
  status: in_progress
---

# Fit CORE 64 in eleven racks

Add NET-C for the remaining equipment and reconcile layout, power, storage and quote coverage for fresh and existing CORE 64 deployments. Verify exports against FEN47’s merged baseline.

## Todos

- [x] Implement NET-C, fit accounting and placed power and capacity.
- [x] Align BOM, controls and exports with the rack model.
- [x] Reconcile fresh and existing CORE allocations and stored phase power safely.
- [x] Verify elevations, migration replay, team PDF/JSON parity and public quote privacy.
- [~] Document measured fit, subtotal and validation needs, then submit to the merge queue.

<!-- end of generated header: edit below -->

## Rack decision
The current `coreFit` counts all unused space as reserved. In `src/features/cluster/model/coreRacks.ts`, `types.ts` and `build.ts`, add NET-C for CORE 64 only. Place four SN2201s, two UFM servers, two edge devices, two firewalls, eight 1U EBoxes and a console. Preserve compute elevations and NET-A/B reserves. Distinguish 97U equipment, 22U protected space and 25U free, and report overflow under overrides.

## Power and pricing
Use placed loads, EBox-specific capacity and existing dual-feed sizing. Flag unknown loads. Reconcile `bom/sizing.ts`, `bom/slots.ts`, cluster controls and BOM overview. Extend `scripts/bom-quotes/core-upgrade.mjs` for an idempotent existing-64 refresh and fresh upgrades. Preserve manual changes and history. Only allocate matching available source quantities, never prorate the cabinet bundle.

## Export regression checks
Confirmed `2c3e9a1d` is an ancestor of HEAD. Keep `bom/storageReport.ts` as the shared source for `pdf.ts` and `scripts/bom-quotes/report.mjs`. Compare team PDF and JSON for placement, storage demand and full, partial, absent and zero-demand pricing cases. Verify public and non-team PDFs omit private quote details and pricing status, including the access gate in `src/app/api/deployments/[id]/pdf/route.ts`.

## Evidence and submission
Run `scripts/check-rack-costs.mjs` and `scripts/check-core-migration.mjs` on disposable fixtures, including replay and overrides. Document any delta from $38,963,764.38 in `docs/core-64.md`, alongside pending rail, cabling, cooling, load and failover checks. Run typecheck and scoped lint before queue submission.
