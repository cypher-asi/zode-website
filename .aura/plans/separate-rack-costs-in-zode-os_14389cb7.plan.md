---
name: Separate rack costs in Zode OS
overview: Use phase sizing to count cabinets once and remove unsupported rack pricing from active BOMs and exports without losing quote history.
created_at: 2026-12-14T16:59:19Z
author: 6799d69866abf045d965e5a6dc3846f83c4b4cd257540eba713fca72fcdae926
machine: local
todos:
- id: rule
  content: Define shared active rack allocation and pricing rules from quote evidence.
  status: completed
- id: apply
  content: Apply the rules to BOM views, imports, saves and exports while retaining history.
  status: completed
- id: test
  content: Verify 32-node CORE counts, cost differences, exclusions and export parity.
  status: completed
- id: ship
  content: Run project checks, ship through the queue and report landing and discrepancies.
  status: in_progress
---

# Separate rack costs in Zode OS

Use phase sizing to count cabinets once and remove unsupported rack pricing from active BOMs and exports without losing quote history.

## Todos

- [x] Define shared active rack allocation and pricing rules from quote evidence.
- [x] Apply the rules to BOM views, imports, saves and exports while retaining history.
- [x] Verify 32-node CORE counts, cost differences, exclusions and export parity.
- [~] Run project checks, ship through the queue and report landing and discrepancies.

<!-- end of generated header: edit below -->

## Quote evidence
AMAX 730240 has no rack enclosure line. Computacenter’s 64 Node Full Network rows 5–9 list six VR3357 network/storage racks, twelve PDUs and one console server. The $75,000 is a combined subtotal with unit pricing TBD, not a cabinet price or a 32-node quote. Pegatron’s historical rack allocation is not applicable per the user.

## Active BOM and history
Use the existing `cabinet` requirement in `slots.ts` and `sizing.ts` for separate rack quantities. Show supplier and price as unquoted where unsupported. Keep valid manual sourcing and avoid duplicating cabinets included in rack-scale systems.

Apply a shared allocation rule to `bom.ts`, `scripts/import-bom.mjs` and `scripts/export-bom.mjs` so legacy and fresh allocations agree. Preserve raw quote and backup records, other components and retired-slot exclusions. Do not prorate the mixed subtotal or charge it alongside its parts. Preserve the bundle only where applicable.

## Verification and landing
Exercise the real 32-node CORE sizing and compare active costs before and after, isolating each removed allocation. Check existing and new data, export parity, manual replacements and exclusions. Run type and lint checks locally, ship through the queue and verify landing on `origin/main`.
