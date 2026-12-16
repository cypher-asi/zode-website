---
name: CORE 64 cabinet pricing check
overview: Research supplier prices and fit constraints for 11 cabinets without changing the BOM or project files.
created_at: 2026-12-16T21:43:09Z
author: c02d925cd5c0f0b481450badb768d65eabd706e83e42f7e7da335b7c6fa2a4ec
machine: local
todos:
- id: price
  content: Verify exact supplier SKUs, USD prices and quantity extensions.
  status: completed
- id: fit
  content: Check load, depth, cooling, PDU fit and package overlap; report findings to COO1.
  status: completed
---

# CORE 64 cabinet pricing check

Research supplier prices and fit constraints for 11 cabinets without changing the BOM or project files.

## Todos

- [x] Verify exact supplier SKUs, USD prices and quantity extensions.
- [x] Check load, depth, cooling, PDU fit and package overlap; report findings to COO1.

<!-- end of generated header: edit below -->

## Scope
`src/features/deployments/bom/slots.ts` specifies 48U and 800 mm width. Compare the Computacenter VR3357 reference against public listings and check `docs/core-64.md` and `src/features/cluster/model/coreRacks.ts` for equipment and clearance constraints.

## Decisions
Treat 1200 mm as reference depth, not proof of fit. Report standalone hardware only, with separate compute and network extensions. Do not credit bundled or excluded equipment.
