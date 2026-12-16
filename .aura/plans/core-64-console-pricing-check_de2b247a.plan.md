---
name: CORE 64 console pricing check
overview: Verify public USD hardware and support prices separately. Research only, with no repository edits.
created_at: 2026-12-16T21:43:37Z
author: e55f20a5dcf026937c28be3b1dd319a9a52e0e7897fde2d9110d87532345a7ce
machine: local
todos:
- id: verify
  content: Verify the console hardware and separate support listings and report caveats.
  status: completed
---

# CORE 64 console pricing check

Verify public USD hardware and support prices separately. Research only, with no repository edits.

## Todos

- [x] Verify the console hardware and separate support listings and report caveats.

<!-- end of generated header: edit below -->

## Compatibility
Compare seller listings against the 32-port LTE requirement in `src/features/deployments/bom/slots.ts` and the OM2232-L description in `scripts/bom-quotes/computacenter.mjs`.

## Decisions
Report nonmatching alternatives separately. Do not treat a warranty as three-year Foundation Support or infer a unit price from the package subtotal.
