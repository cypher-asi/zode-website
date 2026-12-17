---
name: CORE 32 cord pricing handoff
overview: Confirm the 16-cord allowance and send FEN62 the verified source and assumptions. No BOM or code edits.
created_at: 2026-12-17T01:00:56Z
author: 5eec0e8330a7787da3917bc0fb65f804c7fe0aff5292a4ed5189dacae4a6ae68
machine: local
todos:
- id: handoff
  content: Send FEN62 the verified SKU, pricing, fit and bundle caveat and report to COO1.
  status: completed
---

# CORE 32 cord pricing handoff

Confirm the 16-cord allowance and send FEN62 the verified source and assumptions. No BOM or code edits.

## Todos

- [x] Send FEN62 the verified SKU, pricing, fit and bundle caveat and report to COO1.

<!-- end of generated header: edit below -->

## Pricing basis
The switch count drives `storage_switch_power_cord` in `src/features/deployments/bom/slots.ts`. Four SN5610 switches require 16 cords. [StayOnline S3396](https://www.stayonline.com/power-cords/c14-to-c15-power-cords-S3396.asp) lists $10.30 each, or $164.80 before tax and shipping.

## Decisions
Assume the VP7N60AC PDU in `scripts/bom-quotes/computacenter.mjs` and six-foot routing remain suitable. Flag possible bundled cords before counting incremental spend.
