---
name: Six 52U CORE racks
overview: Use one 52U design for the 32-node CORE deployment across rack views, capacity, BOM and exports, without repricing supplier quotes.
created_at: 2026-12-14T17:12:51Z
author: 83251b31cef4c4dbdd10a414f552ab90e74207c43f52f26204e74a5998581790
machine: local
todos:
- id: setup
  content: Read local Next guidance and define the scoped CORE layout and configuration contract.
  status: pending
- id: rack
  content: Apply exact equipment positions, power and capacity to the rack model and elevations.
  status: pending
- id: bom
  content: Align deployment sizing, BOM, imports and exports while preserving supplier facts.
  status: pending
- id: check
  content: Run layout and cost regressions, TypeScript and lint, then submit through the merge queue.
  status: pending
---

# Six 52U CORE racks

Use one 52U design for the 32-node CORE deployment across rack views, capacity, BOM and exports, without repricing supplier quotes.

## Todos

- [ ] Read local Next guidance and define the scoped CORE layout and configuration contract.
- [ ] Apply exact equipment positions, power and capacity to the rack model and elevations.
- [ ] Align deployment sizing, BOM, imports and exports while preserving supplier facts.
- [ ] Run layout and cost regressions, TypeScript and lint, then submit through the merge queue.

<!-- end of generated header: edit below -->

## Scope and configuration
The deployment configuration sets cabinet height independently of saved cluster splits. The cluster builder also packs equipment generically, so changing a height alone would not reproduce the references. Restore dependencies and read the bundled Next.js guidance before editing. Add 52U support in both configuration catalogs and preserve it through builder URLs. Apply the reference design specifically to CORE, including existing records and fresh imports via `scripts/import-bom.mjs` and `src/features/deployments/bom/phase.ts`, without changing unrelated clusters.

## Physical layout
Use a shared layout in `src/features/cluster/model/build.ts` and expose placements and capacity in `RackElevation.tsx` and the rack scene. Each compute cabinet keeps U01–04 clear, places the KC0150 at U05–08, nodes at U09–40 and horizontal PDUs B3–B5 then A3–A5 at U41–52. Rear A1/A2/B1/B2 take no front units.

For NET-A and NET-B, retain every U01–42 placement and equipment number from image 1. Document that the additional four units extend patching to U43–52, giving 37U equipment and 15U patching/reserve per cabinet. Distinguish provisional power and infrastructure targets from modeled loads.

## Procurement and verification
Use the same requirements in `bom/sizing.ts`, `bom/slots.ts`, deployment PDFs and `scripts/bom-quotes/report.mjs`. Keep vendor descriptions, prices and quote allocations historical. Verify six unquoted cabinets and the unchanged active subtotal in `scripts/check-rack-costs.mjs`. Test every U range, rear devices, saved configuration, export consistency and non-CORE behavior before typecheck, lint and merge queue submission.
