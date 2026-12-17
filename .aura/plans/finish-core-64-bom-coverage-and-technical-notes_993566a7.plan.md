---
name: Finish CORE 64 BOM coverage and technical notes
overview: Replace the red CORE 64 disclaimer with concise technical notes and reconcile the reported missing rows against verified team pricing. Keep uncovered quantities explicit and protect private rates in shared output.
created_at: 2026-12-17T00:47:09Z
author: 77584bf0f9b2f90f49c565ae9ab157c73d53cea99bd9975c1c1be9064b277acf
machine: local
todos:
- id: audit
  content: Identify missing rows and reconcile team pricing with existing allocations.
  status: completed
- id: pricing
  content: Apply verified incremental coverage to fresh and existing CORE 64 records.
  status: in_progress
- id: presentation
  content: Replace the red disclaimer and align private, shared and export coverage.
  status: in_progress
  assignee: frontend-engineer
- id: verify
  content: Verify rendered results, totals, exclusions and replay, then ship.
  status: in_progress
- id: export
  content: Add derived coverage to private export reports.
  status: in_progress
  assignee: implement
---

# Finish CORE 64 BOM coverage and technical notes

Replace the red CORE 64 disclaimer with concise technical notes and reconcile the reported missing rows against verified team pricing. Keep uncovered quantities explicit and protect private rates in shared output.

## Todos

- [x] Identify missing rows and reconcile team pricing with existing allocations.
- [~] Apply verified incremental coverage to fresh and existing CORE 64 records.
- [~] Replace the red disclaimer and align private, shared and export coverage. (@frontend-engineer)
- [~] Verify rendered results, totals, exclusions and replay, then ship.
- [~] Add derived coverage to private export reports. (@implement)

<!-- end of generated header: edit below -->

## Reconcile the actual rows
Start from latest main and read the Next.js guide required by `AGENTS.md`. Use `phaseCoverage` in `src/features/deployments/bom/coverage.ts` on the migrated CORE fixture to identify empty and short rows rather than guessing which three the user saw. Cross-check the team's rack, console, optics and cord research against existing allocations and the source quantities in `scripts/bom-quotes/`.

## Apply verified coverage once
Use `scripts/bom-quotes/core-upgrade.mjs` and `rackCosts.ts` to apply only verified incremental quantities and rates to fresh and existing CORE 64 records. Preserve manual entries, unrelated deployments and switch-cord exclusions. Do not prorate the $75,000 cabinet, PDU and console alternative or add it on top of overlapping coverage. Leave unresolved quantities marked missing or short, not zero-priced.

## Presentation and exports
In `BomOverview.tsx`, replace the red paragraph with a separate, accessible technical notes disclosure. Retain rack clearance, 14.3 kW planned versus 12 kW redundant capacity at 208 V, and ten planned cords versus four supplies. Show concise coverage and price status in place of empty cells. Align `sharedHardware.ts`, `src/app/shared/deployments/[token]/page.tsx` and `scripts/bom-quotes/report.mjs` with the same quantities and exclusions. Keep the shared hardware view quantity-only under its current access rules.

## Verify and ship
Extend `scripts/check-rack-costs.mjs` and `scripts/check-core-migration.mjs` for replay, manual coverage, exclusions, shared redaction and export parity. Render private and shared views, reconcile the new total against the $47,977,166.20 baseline, run typecheck and focused lint, then submit through the merge queue and report actual remaining gaps.
