---
name: Shared hardware BOM and CORE quote audit
overview: Add a read-only hardware breakdown to existing deployment links and explain the evidence behind internal CORE pricing without changing the $40,281,358.20 subtotal.
created_at: 2026-12-14T23:35:24Z
author: 02f0d32c91051cf56369ceed11dd3fd60ce64478869ce78313d17105ebb15355
machine: local
todos:
- id: setup
  content: Start a fresh branch, prepare local dependencies and read Next guides.
  status: completed
- id: audit
  content: Trace workbook and repository evidence and define coverage and public data boundaries.
  status: completed
- id: shared
  content: Add the read-only hardware BOM to existing shared deployment pages.
  status: completed
  assignee: implement
- id: internal
  content: Show internal pricing provenance and record CORE decisions in the documentation.
  status: completed
- id: checks
  content: Add regression cases and run local checks.
  status: completed
- id: ship
  content: Review changes and submit to the merge queue.
  status: in_progress
---

# Shared hardware BOM and CORE quote audit

Add a read-only hardware breakdown to existing deployment links and explain the evidence behind internal CORE pricing without changing the $40,281,358.20 subtotal.

## Todos

- [x] Start a fresh branch, prepare local dependencies and read Next guides.
- [x] Trace workbook and repository evidence and define coverage and public data boundaries.
- [x] Add the read-only hardware BOM to existing shared deployment pages. (@implement)
- [x] Show internal pricing provenance and record CORE decisions in the documentation.
- [x] Add regression cases and run local checks.
- [~] Review changes and submit to the merge queue.

<!-- end of generated header: edit below -->

## Shared links
The token page currently serves the PDF and export controls. In `src/app/shared/deployments/[token]/page.tsx`, retain `getSharedDeployment` authorization and add a server-rendered BOM using `shared.module.css`. No new link or migration is needed. Read the installed Next server component and data security guides before editing, installing locked dependencies locally if needed.

Use `phasePlan` and `phaseCoverage` to project only public hardware labels and quantities by phase. Exclude archived lines and non-hardware, keep unknown quantities distinct from zero, and expose no pricing, vendor records, private notes, source files or editing controls. Handle empty and unavailable data without breaking PDF access.

## CORE evidence
Compare the attached workbook detail rows with `scripts/bom-quotes/`, the sizing rules and active allocations. In `src/features/deployments/bom/BomOverview.tsx` and `docs/core-64.md`, separate confirmed coverage, extrapolated Pegatron rates and unpriced gaps. Explain the 60 PDUs, 128 NVMe drives, 16 switch cords, frontend and WAN optics, storage design versus quote and unresolved quantities. Treat the $75,000 six-cabinet, 12-PDU and console bundle as indivisible. Do not stack alternatives, derive demand from offers or include software and support.

## Verification and delivery
Extend `scripts/check-rack-costs.mjs` and focused local checks for public privacy, archived exclusions, missing quantities, coverage classifications and the exact subtotal. Run type generation, typecheck and lint locally without deployment or database migrations. Submit with `git_ship`.
