---
name: CORE 64 optics pricing research
overview: Compare public USD prices against Computacenter options without editing the BOM.
created_at: 2026-12-16T21:42:56Z
author: 4367a7c59e901d49bbdbf425fdbe4331827d1284e29d79702822d121e8897e4d
machine: local
todos:
- id: verify
  content: Verify public product links, prices and specifications.
  status: completed
- id: report
  content: Compare conditional endpoint totals with quote coverage and report exclusions.
  status: completed
---

# CORE 64 optics pricing research

Compare public USD prices against Computacenter options without editing the BOM.

## Todos

- [x] Verify public product links, prices and specifications.
- [x] Compare conditional endpoint totals with quote coverage and report exclusions.

<!-- end of generated header: edit below -->

## Quote coverage
`docs/core-64.md` leaves one unpriced lot. Use `scripts/bom-quotes/computacenter.mjs` for line rates and `src/features/deployments/config/catalog.ts` for the default two 100G uplinks.

## Decisions
Price customer-side LR4 handoffs separately from short DR firewall links. Treat breakouts and conflicting cable descriptions as unresolved, not automatic purchases. Return a research report only, with no project file changes.
