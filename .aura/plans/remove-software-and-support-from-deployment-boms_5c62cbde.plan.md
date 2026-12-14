---
name: Remove software and support from deployment BOMs
overview: Exclude standalone software, licenses, support and warranties from existing and newly generated BOMs. Keep original vendor quotes, bundled hardware prices and historical records intact.
created_at: 2026-12-14T16:51:18Z
author: bb385084e454376e4fcf0c125eb67e834cebb5530aef91985b1baf4d9c77ed58
machine: local
todos:
- id: policy
  content: Define the shared exclusion policy and remove retired catalog slots.
  status: completed
- id: existing
  content: Filter existing views and coverage while protecting historical rows on save.
  status: completed
- id: scripts
  content: Apply exclusions to import and export accounting without altering quotes or backups.
  status: completed
- id: verify
  content: Run offline regression checks, typecheck and lint, then ship and report deployment caveats.
  status: in_progress
---

# Remove software and support from deployment BOMs

Exclude standalone software, licenses, support and warranties from existing and newly generated BOMs. Keep original vendor quotes, bundled hardware prices and historical records intact.

## Todos

- [x] Define the shared exclusion policy and remove retired catalog slots.
- [x] Filter existing views and coverage while protecting historical rows on save.
- [x] Apply exclusions to import and export accounting without altering quotes or backups.
- [~] Run offline regression checks, typecheck and lint, then ship and report deployment caveats.

<!-- end of generated header: edit below -->

## Where retired lines can resurface

Removing definitions from `src/features/deployments/bom/slots.ts` alone would move old rows into Other and leave them in totals. Use an explicit set of retired slot IDs shared by the app and scripts. Preserve unknown and unassigned lines, hardware including management servers, installation, freight and spares. Leave unrelated configuration controls alone.

## Existing and generated BOMs

Remove the retired definitions and obsolete labels and helpers. Filter stored lines in `bom.ts` before the editor, overview and quote usage views receive them. Scope the replacement delete in `saveBomLines` to visible rows so saving cannot erase hidden history. Apply the same exclusion to `coverage.ts` before counts and totals.

In `scripts/import-bom.mjs`, exclude retired allocations from generated and existing lines without turning them into unassigned costs. Preserve the original quote validation and pricing, including bundled items. Keep `scripts/export-bom.mjs` backups complete while distinguishing retired rows from active counts and totals.

## Verification and release

Read the installed Next.js guide before edits. Use offline fixtures to compare existing and generated BOMs, including retired-only, mixed, unassigned and bundled cases. Check invalid slot rejection, quote totals and save behavior. Run TypeScript and lint checks, then ship through the queue. Report deployment requirements separately from queue submission. No live imports, migrations or data cleanup are needed.
