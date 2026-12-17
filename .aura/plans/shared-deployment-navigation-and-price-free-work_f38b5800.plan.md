---
name: Shared deployment navigation and price-free workbook
overview: Replace the hardware disclosure with a centered Teaser, BOM and Rack Diagram viewer. Use one public dataset for worksheet tabs and Excel, and remove pricing from shared deployment documents without changing private views.
created_at: 2026-12-17T01:34:52Z
author: 283269d4945523536318d3bc06699205fc12a89e37b6860f0e61881a0086e45d
machine: local
todos:
- id: contract
  content: Read Next guides and define the public worksheet and document contracts.
  status: completed
- id: documents
  content: Remove commercial content from shared deployment documents and exports.
  status: in_progress
  assignee: implement
- id: sheets
  content: Project actual deployment BOM rows into public worksheets and matching Excel.
  status: in_progress
  assignee: engineer
- id: viewer
  content: Build responsive navigation, worksheet controls and the rack view.
  status: in_progress
  assignee: frontend-engineer
- id: verify
  content: Verify privacy, workbook parity, access and UI regressions, then ship.
  status: in_progress
---

# Shared deployment navigation and price-free workbook

Replace the hardware disclosure with a centered Teaser, BOM and Rack Diagram viewer. Use one public dataset for worksheet tabs and Excel, and remove pricing from shared deployment documents without changing private views.

## Todos

- [x] Read Next guides and define the public worksheet and document contracts.
- [~] Remove commercial content from shared deployment documents and exports. (@implement)
- [~] Project actual deployment BOM rows into public worksheets and matching Excel. (@engineer)
- [~] Build responsive navigation, worksheet controls and the rack view. (@frontend-engineer)
- [~] Verify privacy, workbook parity, access and UI regressions, then ship.

<!-- end of generated header: edit below -->

## Public data boundary
The current page in `src/app/shared/deployments/[token]/page.tsx` summarizes hardware by phase. The deployment BOM is stored as allocations and quote items, not a checked-in workbook. Read the installed Next guides before editing, then build a server-side projection from `getBom`, phase plans and reviewed hardware fields in `bom/sharedHardware.ts`. Include actual line quantities and technical identifiers, not just coverage totals. Exclude unreviewed free text, notes, financial fields and private quote data before serialization.

## Views and downloads
Use `shared.module.css` and a small view selector for left navigation that moves above the content on narrow screens. Default to Teaser when allowed, otherwise BOM. Reuse `SharedPdf` and the cluster rack elevation model, retaining permitted downloads and rack links. Give the workbook scrollable worksheet controls, explicit loading, empty and error states, and an Excel download built from the same sheets using the existing `fflate` dependency.

## Public documents
The current deployment PDF and generated teaser and presentation include commercial terms. Add explicit public rendering paths in `deployments/pdf.ts`, `deployments/docs.ts` and the teaser and presentation generators. Omit pricing sections and unrestricted notes rather than masking them visually. Keep token validation and document access checks on each endpoint, and preserve private defaults.

## Verification
Use synthetic deployments to compare worksheet values with unpacked Excel XML, check price and note exclusion in page data and public documents, and confirm private pricing survives. Exercise navigation, unavailable documents, rack behavior and responsive layout where possible. Run rack regressions, type checking and lint before submitting to the merge queue.
