---
name: Fit CORE 64 in eleven racks
overview: Add NET-C for the remaining equipment and reconcile the resulting layout, power, storage and quote coverage for fresh and existing CORE 64 deployments.
created_at: 2026-12-14T22:29:45Z
author: aaaa0c4d1adce501b3a238c58418b98788ee7cd82c9ae1bd3a121c8b49c886c7
machine: local
todos:
- id: model
  content: Implement NET-C, fit accounting and placed power and capacity.
  status: pending
- id: outputs
  content: Align BOM, controls and exports with the rack model.
  status: pending
- id: migration
  content: Reconcile fresh and existing CORE allocations and stored phase power safely.
  status: pending
- id: verify
  content: Verify elevations, reporting and migration replay on disposable fixtures.
  status: pending
- id: ship
  content: Document the measured fit, subtotal and validation needs, then submit to the merge queue.
  status: pending
---

# Fit CORE 64 in eleven racks

Add NET-C for the remaining equipment and reconcile the resulting layout, power, storage and quote coverage for fresh and existing CORE 64 deployments.

## Todos

- [ ] Implement NET-C, fit accounting and placed power and capacity.
- [ ] Align BOM, controls and exports with the rack model.
- [ ] Reconcile fresh and existing CORE allocations and stored phase power safely.
- [ ] Verify elevations, reporting and migration replay on disposable fixtures.
- [ ] Document the measured fit, subtotal and validation needs, then submit to the merge queue.

<!-- end of generated header: edit below -->

## Rack decision
The current `coreFit` counts all unused space as reserved. In `src/features/cluster/model/coreRacks.ts`, `types.ts` and `build.ts`, model NET-C as a third 48U network rack for CORE 64 only. Place four SN2201s, two UFM servers, two edge devices, two firewalls, eight 1U EBoxes and a console. Keep eight compute elevations and both NET-A/B reserves intact. Distinguish 97U equipment, 22U protected space and 25U free, and report real overflow under overrides.

## Power and reporting
Use placed parts, EBox-specific capacity and existing dual-feed sizing. Flag unknown loads rather than assuming electrical approval. Reconcile `bom/sizing.ts`, `bom/slots.ts`, cluster controls, BOM overview, `pdf.ts` and `scripts/bom-quotes/report.mjs`. Keep quote data out of public outputs.

## Migration and evidence
Extend `scripts/bom-quotes/core-upgrade.mjs` for an idempotent existing-64 refresh as well as fresh upgrades. Preserve manual changes and historical allocations. Only allocate matching available source quantities, never prorate the cabinet bundle. Explain any delta from $38,963,764.38 in `docs/core-64.md`, alongside pending rail, cabling, cooling, load and failover checks.

Exercise `scripts/check-rack-costs.mjs` and `scripts/check-core-migration.mjs` with disposable fixtures, including replay, overrides and reporting. Run typecheck and scoped lint before queue submission.
