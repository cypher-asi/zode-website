---
name: Restore CORE storage demand
overview: Show CORE’s configured 128 TB (8 storage nodes) as unplaced and unquoted, with zero installed capacity. Preserve all six 48U layouts and the $19,791,423 quoted subtotal.
created_at: 2026-12-14T17:23:05Z
author: 770453dd5dda71b43c5c21f83590ac868ffa8b59d19ad9356dbce85c55bb43d7
machine: local
todos:
- id: model
  content: Separate configured storage demand from installed capacity in the model and sizing.
  status: completed
- id: bom
  content: Expose the unplaced and unquoted requirement in the BOM and exports.
  status: completed
- id: verify
  content: Document the decision, run regression checks and submit the correction.
  status: in_progress
---

# Restore CORE storage demand

Show CORE’s configured 128 TB (8 storage nodes) as unplaced and unquoted, with zero installed capacity. Preserve all six 48U layouts and the $19,791,423 quoted subtotal.

## Todos

- [x] Separate configured storage demand from installed capacity in the model and sizing.
- [x] Expose the unplaced and unquoted requirement in the BOM and exports.
- [~] Document the decision, run regression checks and submit the correction.

<!-- end of generated header: edit below -->

## Where demand disappears
`src/features/cluster/model/build.ts` calculates requested storage, but CORE has no NAS placements. `hgxSizing` in `src/features/deployments/bom/sizing.ts` counts only those placements, so the BOM omits the requirement.

## Separate demand from installed equipment
Carry requested TB and required node counts through the cluster model and sizing using the configured platform and `storageNodesFor`. Keep installed capacity and equipment counts tied to placements. Document why no storage location, power, installation service or price is inferred.

Use the requirement for the storage node gap in `src/features/deployments/bom/slots.ts`, not for installation. Label it unplaced and unquoted in the BOM, `src/features/deployments/pdf.ts` and the derived export in `scripts/bom-quotes/report.mjs`. Leave restore rows and quote allocations untouched.

## Regression checks
Extend `scripts/check-rack-costs.mjs` to assert demand, zero installed storage, missing quote coverage, export agreement, unchanged placements and subtotal. Check zero demand and non-CORE behavior, then run TypeScript and targeted lint before submission.
