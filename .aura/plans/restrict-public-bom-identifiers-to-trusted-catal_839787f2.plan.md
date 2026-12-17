---
name: Restrict public BOM identifiers to trusted catalog entries
overview: Replace pattern-based SKU filtering with exact catalog matches before worksheet data reaches the page or Excel. Leave private BOM lines unchanged.
created_at: 2026-12-17T01:44:34Z
author: 283269d4945523536318d3bc06699205fc12a89e37b6860f0e61881a0086e45d
machine: local
todos:
- id: restrict
  content: Enforce and document exact catalog matches in the public projection.
  status: completed
- id: fixtures
  content: Cover trusted and unverified identifiers in page and Excel fixtures.
  status: completed
- id: submit
  content: Run privacy, type and lint checks and submit the fix.
  status: in_progress
---

# Restrict public BOM identifiers to trusted catalog entries

Replace pattern-based SKU filtering with exact catalog matches before worksheet data reaches the page or Excel. Leave private BOM lines unchanged.

## Todos

- [x] Enforce and document exact catalog matches in the public projection.
- [x] Cover trusted and unverified identifiers in page and Excel fixtures.
- [~] Run privacy, type and lint checks and submit the fix.

<!-- end of generated header: edit below -->

## Public identifier boundary
`publicPartNumber` in `src/features/deployments/bom/sharedHardware.ts` currently accepts price-like strings such as `NET-45000-PER-NODE`. Return the catalog constant `coreDlc.sku` from `src/features/cluster/model/coreDlc.ts` only for an exact GPU-node match. Otherwise leave the identifier blank while retaining the allocation and quantity. Document why new identifiers require explicit review.

## Verification
Update `scripts/check-shared-deployment.mjs` to check the reported value, unknown identifiers, a near match and a trusted match in serialized worksheets and unpacked Excel. Assert the private source remains unchanged. Run the regression scripts, TypeScript and targeted lint before submitting through the merge queue.
