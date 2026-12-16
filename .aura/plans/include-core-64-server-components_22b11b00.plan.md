---
name: Include CORE 64 server components
overview: Allocate the seven missing component rows as included in the Supermicro server budget on existing and fresh CORE 64 deployments. Keep the $47,977,166.20 priced subtotal unchanged.
created_at: 2026-12-16T20:28:38Z
author: 77584bf0f9b2f90f49c565ae9ab157c73d53cea99bd9975c1c1be9064b277acf
machine: local
todos:
- id: components
  content: Add the seven included component rows to the DLC server configuration.
  status: completed
- id: backfill
  content: Backfill previously seeded CORE 64 deployments without duplicating allocations.
  status: in_progress
  assignee: implement
- id: evidence
  content: Clarify inclusion evidence and electrical discrepancies in the BOM and documentation.
  status: in_progress
  assignee: frontend-engineer
- id: verify
  content: Verify both migration paths, coverage, exports and totals, then ship.
  status: in_progress
---

# Include CORE 64 server components

Allocate the seven missing component rows as included in the Supermicro server budget on existing and fresh CORE 64 deployments. Keep the $47,977,166.20 priced subtotal unchanged.

## Todos

- [x] Add the seven included component rows to the DLC server configuration.
- [~] Backfill previously seeded CORE 64 deployments without duplicating allocations. (@implement)
- [~] Clarify inclusion evidence and electrical discrepancies in the BOM and documentation. (@frontend-engineer)
- [~] Verify both migration paths, coverage, exports and totals, then ship.

<!-- end of generated header: edit below -->

## Included quantities
The screenshot matches the CORE defaults in `src/features/deployments/bom/slots.ts`. Extend `scripts/bom-quotes/supermicro.mjs` with 128 CPUs, 2,048 DIMMs, 128 mirrored boot drives, 512 local NVMe drives, 128 front-end DPUs, 640 power cords and 64 assembly and liquid-cooling integrations. Link each to the server source with a null standalone rate so `priceBasis.ts` displays “Included in server” like the baseboard.

## Existing deployments and evidence
Update `applyCoreOffer` in `scripts/bom-quotes/core-upgrade.mjs` to backfill the existing DLC seed once, preserving manual coverage, prices, history, terms and unrelated deployments. New installs receive the same rows without duplicate charges.

In `BomOverview.tsx` and `docs/core-64.md`, distinguish user-confirmed inclusion from supplier verification. [Supermicro’s specification](https://www.supermicro.com/en/products/system/gpu/4u/sys-422gs-nb3rt-lcc) supports the planned socket and storage counts but does not establish exact populated SKUs or cord quantities. Flag the ten-cord requirement against four 2+2 PSUs, rated 6 kW each at 208 V, for electrical review rather than inferring a cable configuration.

## Verification
Extend `scripts/check-core-migration.mjs` and `scripts/check-rack-costs.mjs` to exercise fresh installs, backfill, replay, manual coverage, UI labels and exported allocations. Verify the $41,760,000 compute budget and default subtotal, run typecheck and focused lint, then submit to the merge queue.
