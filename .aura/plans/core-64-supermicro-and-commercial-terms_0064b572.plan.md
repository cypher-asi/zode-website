---
name: CORE 64 Supermicro and commercial terms
overview: Replace CORE’s active Pegatron compute allocation with the attached Supermicro quote and apply February 1 RFS, $5.00 per GPU-hour and 30% prepayment together. Verify the resulting costs and contract values before submitting to the merge queue.
created_at: 2026-12-16T19:58:07Z
author: 77584bf0f9b2f90f49c565ae9ab157c73d53cea99bd9975c1c1be9064b277acf
machine: local
todos:
- id: quote
  content: Verify the attachment and deployment year, then encode the Supermicro quote.
  status: completed
- id: migration
  content: Apply the scoped BOM, RFS and commercial terms migration.
  status: completed
- id: views
  content: Reconcile deployment views, exports and documentation.
  status: completed
- id: verify
  content: Test replay, isolation, costs and contract calculations, then submit to the merge queue.
  status: in_progress
---

# CORE 64 Supermicro and commercial terms

Replace CORE’s active Pegatron compute allocation with the attached Supermicro quote and apply February 1 RFS, $5.00 per GPU-hour and 30% prepayment together. Verify the resulting costs and contract values before submitting to the merge queue.

## Todos

- [x] Verify the attachment and deployment year, then encode the Supermicro quote.
- [x] Apply the scoped BOM, RFS and commercial terms migration.
- [x] Reconcile deployment views, exports and documentation.
- [~] Test replay, isolation, costs and contract calculations, then submit to the merge queue.

<!-- end of generated header: edit below -->

## Source and scope
The current fixture in `docs/core-64.md` prices Pegatron systems and CDUs alongside Computacenter hardware. Reconcile `.aura/uploads/1797444809751-a839e3/image-1.png` against the model, included components, quoted volume, unit price and extensions. Record any differences between quoted and allocated quantities. Keep independent rack costs separate and do not infer prices for missing components.

## Deployment update
Use `CORE_ID` and the single 64-node B300 phase after `upgradeCore` in `scripts/bom-quotes/core-upgrade.mjs` and `scripts/migrate.mjs`. Apply a one-time transactional update that preserves history, manual entries, other deployments and pricing tiers. Set `rfs_on` to February 1 using the intended schedule year, checking for a December-to-February rollover. Reconcile phase and fallback `price_gpu_hr` and deposit fields so a stale fixed amount cannot override 30%.

## Verification and delivery
Check `BomOverview.tsx`, `priceBasis.ts`, `DeploymentDetail.tsx`, financial calculations and authorized exports against the same data. Update documentation and extend `scripts/check-core-migration.mjs` and `scripts/check-rack-costs.mjs` for replay, isolation, totals and redaction. Compare 512 GPUs at $5.00 against $2,560 per billable hour and 30% of contract value. Run focused checks, typecheck and lint, then use `git_ship` and report the year, totals, uncertainties and queue result.
