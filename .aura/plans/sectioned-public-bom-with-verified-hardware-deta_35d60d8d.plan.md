---
name: Sectioned public BOM with verified hardware details
overview: Match the private deployment BOM’s section headings, slot order and allocation grouping. Give the public spreadsheet and Excel download the same verified specifications and quantities without exposing pricing or private text.
created_at: 2026-12-17T02:31:31Z
author: 283269d4945523536318d3bc06699205fc12a89e37b6860f0e61881a0086e45d
machine: local
todos:
- id: contract
  content: Define the grouped worksheet contract and audit trusted detail sources.
  status: completed
- id: projection
  content: Project verified specifications and allocations in private BOM order.
  status: in_progress
  assignee: engineer
- id: viewer
  content: Render sectioned hardware rows and responsive worksheet controls.
  status: in_progress
  assignee: frontend-engineer
- id: excel
  content: Preserve section and allocation detail in Excel.
  status: in_progress
  assignee: implement
- id: verify
  content: Verify fidelity, privacy, workbook parity and browser behavior, then ship.
  status: in_progress
---

# Sectioned public BOM with verified hardware details

Match the private deployment BOM’s section headings, slot order and allocation grouping. Give the public spreadsheet and Excel download the same verified specifications and quantities without exposing pricing or private text.

## Todos

- [x] Define the grouped worksheet contract and audit trusted detail sources.
- [~] Project verified specifications and allocations in private BOM order. (@engineer)
- [~] Render sectioned hardware rows and responsive worksheet controls. (@frontend-engineer)
- [~] Preserve section and allocation detail in Excel. (@implement)
- [~] Verify fidelity, privacy, workbook parity and browser behavior, then ship.

<!-- end of generated header: edit below -->

## Match the private BOM
The private `src/features/deployments/bom/BomOverview.tsx` groups each phase by `SLOT_SECTIONS`, then shows slot specifications and individual allocation lines. The public projection currently flattens those lines and drops specifications. Reuse the private ordering and slot definitions, not the private component or its commercial data.

## Safe detail and workbook parity
Extend `src/features/deployments/bom/publicSheet.ts` and `sharedHardware.ts` with phase and section groups, configuration-derived requirements, numeric allocation units and reviewed catalog details. Audit `slots.ts` and the catalog sources before exposing technical descriptions. Keep exact identifier and slot matching for part numbers and make/model. Distinguish repeated lines by their verified differences or allocation sequence. Keep unallocated requirements separate from actual units. Never copy quote descriptions, notes, unverified identifiers or financial fields into the public dataset.

## Responsive display and export
Render section headers, grouped hardware and readable wrapping in `src/features/deployments/SharedWorkbook.tsx` and `shared.module.css`. Keep Units visible and Coverage keyboard-accessible. Use the same group and row data in `bom/workbook.ts` so Excel preserves the hierarchy and quantities. Leave private views and access checks unchanged.

## Verification
Extend `scripts/check-shared-deployment.mjs` to compare groups with the private slot order and round-trip Excel cells, including repeated allocations, missing parts and malicious free text. Check desktop and mobile rendering, tab switching, restricted shares, empty and error states, and downloads. Run privacy and rack regressions, type checking and lint before submission.
