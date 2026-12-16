---
name: Verify CORE 64 cord pricing
overview: Research only. Check the switch inlet and PDU against a public USD listing and report the cost for 16 cords.
created_at: 2026-12-16T21:42:35Z
author: 5eec0e8330a7787da3917bc0fb65f804c7fe0aff5292a4ed5189dacae4a6ae68
machine: local
todos:
- id: verify
  content: Verify the hardware match and report the listing, extended price and bundle uncertainty.
  status: completed
---

# Verify CORE 64 cord pricing

Research only. Check the switch inlet and PDU against a public USD listing and report the cost for 16 cords.

## Todos

- [x] Verify the hardware match and report the listing, extended price and bundle uncertainty.

<!-- end of generated header: edit below -->

## Evidence
Use `scripts/bom-quotes/computacenter.mjs` and `src/features/deployments/bom/slots.ts` to distinguish the four SN5610 switches from fabric equipment. Compare NVIDIA documentation with the seller's connector ratings. Treat summary-only cord counts as possible inclusion, not a confirmed bundle. No project files change.
