---
name: Protect Toronto node scaling
overview: Extend the Toronto cash flow regression suite beyond halving, keeping production calculations unchanged.
created_at: 2026-12-17T01:23:49Z
author: 658a10948c1075215edcf22f9d12fd81471d9e3b3518db9830522df4a7994ad8
machine: local
todos:
- id: coverage
  content: Extend Toronto monthly and annual scaling tests for both quotes.
  status: completed
- id: verify
  content: Run Toronto checks, lint, type checking and diff checks.
  status: completed
- id: ship
  content: Submit the regression tests through the merge queue.
  status: in_progress
---

# Protect Toronto node scaling

Extend the Toronto cash flow regression suite beyond halving, keeping production calculations unchanged.

## Todos

- [x] Extend Toronto monthly and annual scaling tests for both quotes.
- [x] Run Toronto checks, lint, type checking and diff checks.
- [~] Submit the regression tests through the merge queue.

<!-- end of generated header: edit below -->

## Existing coverage
`scripts/check-toronto.mjs` already compares 64 and 32 nodes for default and edited quotes. The schedule uses `project` monthly rows and `total` calendar-year summaries from `src/features/toronto/model.ts`.

## Regression coverage
Parameterize the existing comparison for 32 and 47 nodes against 64. Check purchase totals, advances, loan amounts, every monthly cost and financing line, and each calendar year including partial years. Verify that `nodeWithIT`, unit prices, margins and ROI stay unchanged. Preserve the round-trip check back to 64 nodes.

## Verification
Run the Toronto script directly with Node, focused lint, type checking and diff checks. Submit the tested changes through the merge queue.
