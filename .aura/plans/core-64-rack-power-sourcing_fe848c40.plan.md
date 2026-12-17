---
name: CORE 64 rack power sourcing
overview: Research-only supplier and compatibility report for both feeds, without repository changes.
created_at: 2026-12-16T21:43:17Z
author: 756c614ad8158468c2ed16f2b64d226c80e65157cdb0331b65b37c55c366a5f7
machine: local
todos:
- id: source
  content: Check public supplier prices, specifications and adapter requirements.
  status: completed
- id: report
  content: Report both cost scenarios, fit, failover and outstanding quotes to COO1.
  status: completed
---

# CORE 64 rack power sourcing

Research-only supplier and compatibility report for both feeds, without repository changes.

## Todos

- [x] Check public supplier prices, specifications and adapter requirements.
- [x] Report both cost scenarios, fit, failover and outstanding quotes to COO1.

<!-- end of generated header: edit below -->

## Quantity basis
Use the requested 104 total and 72 conditional gap. Cross-check `src/features/cluster/model/build.ts` and `catalog.ts` against `docs/core-64.md`, which describes a different network rating and count.

## Decisions
Separate 2U and rear compute units from network units. Check supplier listings directly for prices and technical ratings. Treat `scripts/bom-quotes/pegatron.mjs` as an unconfirmed package, not a Supermicro credit. Report substitutions separately and leave unsupported costs quote-only.
