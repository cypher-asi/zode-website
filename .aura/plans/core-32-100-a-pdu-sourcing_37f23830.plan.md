---
name: CORE 32 100 A PDU sourcing
overview: Reprice both rack types at 100 A, 208 V three-phase, without editing the repository.
created_at: 2026-12-17T01:00:51Z
author: 756c614ad8158468c2ed16f2b64d226c80e65157cdb0331b65b37c55c366a5f7
machine: local
todos:
- id: verify
  content: Verify public pricing and calculate 100 A allowances by rack type.
  status: completed
- id: send
  content: Send FEN62 the quantities, costs and caveats and report to COO1.
  status: completed
---

# CORE 32 100 A PDU sourcing

Reprice both rack types at 100 A, 208 V three-phase, without editing the repository.

## Todos

- [x] Verify public pricing and calculate 100 A allowances by rack type.
- [x] Send FEN62 the quantities, costs and caveats and report to COO1.

<!-- end of generated header: edit below -->

## Quantity basis
`src/features/cluster/model/build.ts` adds NET-C only for 64 nodes. Use four compute racks and two network racks at 32 nodes. At 80% continuous loading each PDU supplies 28.82 kVA, so two cannot meet 60 kW even at unity power factor. Three per network path gives 26 units per feed, 52 total.

## Decisions
Check exact products first. If unavailable, normalize the verified 60 A switched listings by capacity and label the result an allowance, not a quote. Keep cable costs and unverified Pegatron credits separate. Send the figures and assumptions directly to FEN62 and report to COO1.
