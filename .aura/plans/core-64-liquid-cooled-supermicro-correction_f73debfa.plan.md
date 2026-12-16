---
name: CORE 64 liquid-cooled Supermicro correction
overview: Replace the air-cooled configuration with Supermicro’s documented 4U direct liquid-cooled Intel HGX B300 platform. Keep the existing budget and customer terms separate from vendor-confirmed specifications.
created_at: 2026-12-16T20:17:54Z
author: 77584bf0f9b2f90f49c565ae9ab157c73d53cea99bd9975c1c1be9064b277acf
machine: local
todos:
- id: source
  content: Encode the official DLC platform, source URL and budget basis.
  status: completed
- id: migration
  content: Migrate existing and fresh CORE 64 installations without duplicating costs.
  status: in_progress
  assignee: implement
- id: model
  content: Align rack model, views, exports and documentation with verified limits.
  status: completed
  assignee: frontend-engineer
- id: checks
  content: Verify migration, placement, power, financials and exports, then ship.
  status: in_progress
---

# CORE 64 liquid-cooled Supermicro correction

Replace the air-cooled configuration with Supermicro’s documented 4U direct liquid-cooled Intel HGX B300 platform. Keep the existing budget and customer terms separate from vendor-confirmed specifications.

## Todos

- [x] Encode the official DLC platform, source URL and budget basis.
- [~] Migrate existing and fresh CORE 64 installations without duplicating costs. (@implement)
- [x] Align rack model, views, exports and documentation with verified limits. (@frontend-engineer)
- [~] Verify migration, placement, power, financials and exports, then ship.

<!-- end of generated header: edit below -->

## Verified platform
[Supermicro SYS-422GS-NB3RT-LCC](https://www.supermicro.com/en/products/system/gpu/4u/sys-422gs-nb3rt-lcc) supports eight HGX B300 GPUs and dual Intel Xeon 6700-series processors. Cold plates cool CPUs, GPUs and NVSwitches. The manufacturer requires a complete rack and onsite service. The listed 32 DIMM slots, eight E1.S bays and two M.2 slots are capacities, not evidence of installed parts.

## Correct the active deployment
Update `scripts/bom-quotes/supermicro.mjs` and `applyCoreOffer` in `scripts/bom-quotes/core-upgrade.mjs` for both new installs and databases that already received the air-cooled seed. Scope the correction to CORE’s single 64-node phase. Retire obsolete allocations, preserve manual and rack costs and avoid reapplying commercial terms to existing records. Label $652,500 per system as a user budget, not vendor pricing. Leave supplier quote totals and dates unconfirmed.

## Physical and financial checks
Update `coreRacks.ts`, `build.ts`, `BomOverview.tsx`, `priceBasis.ts`, `scripts/bom-quotes/report.mjs` and `docs/core-64.md` to agree on the SKU and provisional design. Eight 4U nodes plus a 4U CDU and six 2U PDUs fill 48U with no clearance. Compare 14.3 kW per node against the four 6.6 kW supplies in 2+2 redundancy and flag failover, circuit, manifold, residual air cooling and CDU compatibility for validation. Do not infer actual consumption from PSU ratings.

Extend `scripts/check-core-migration.mjs` and `scripts/check-rack-costs.mjs` for both upgrade paths, replay, placement, exports and isolation. Verify 512 GPUs, $41,760,000 compute, $47,977,166.20 default priced subtotal, February 1, 2027 RFS and $5.00/GPU-hour at 30% prepayment. Run typecheck and lint, then ship to the merge queue.
