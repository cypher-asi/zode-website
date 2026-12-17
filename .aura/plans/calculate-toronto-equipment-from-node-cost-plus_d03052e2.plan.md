---
name: Calculate Toronto equipment from node cost plus IT
overview: Replace the purchase percentage with an additive IT markup and show read-only combined costs. Use the resulting one-time purchase for financing without changing GPU pricing or loan terms.
created_at: 2026-12-17T01:11:36Z
author: 8de1ed94955b6e2494fc44f7b624fac0dda508ed65b63518c68f5991d158f81f
machine: local
todos:
- id: model
  content: Check latest storage behavior and implement the additive IT calculation.
  status: completed
- id: controls
  content: Replace financing controls and display both read-only costs.
  status: completed
  assignee: implement
- id: tests
  content: Test defaults, legacy inputs, zero markup, scaling and financing.
  status: completed
  assignee: tests
- id: ship
  content: Verify monthly and annual rendering, run checks and ship.
  status: in_progress
---

# Calculate Toronto equipment from node cost plus IT

Replace the purchase percentage with an additive IT markup and show read-only combined costs. Use the resulting one-time purchase for financing without changing GPU pricing or loan terms.

## Todos

- [x] Check latest storage behavior and implement the additive IT calculation.
- [x] Replace financing controls and display both read-only costs. (@implement)
- [x] Test defaults, legacy inputs, zero markup, scaling and financing. (@tests)
- [~] Verify monthly and annual rendering, run checks and ship.

<!-- end of generated header: edit below -->

## Equipment calculation
The current model multiplies node cost by a purchase percentage. After checking latest main and the installed Next.js guidance, update `src/features/toronto/defaults.ts` and `model.ts` to use $650,000 per node and a distinct `itPercent` default of 18. In `project`, calculate combined cost as node cost × (1 + IT / 100), then multiply by node count once before deducting the advance. Return both amounts for display.

## Financing controls and saved values
In `Assumptions.tsx` and `Simulator.tsx`, replace the old inputs and formula caption with Node cost ($/node), IT (%), and read-only Node + IT cost ($/node) and Total equipment cost. Keep other assumptions intact. The inspected checkout uses in-memory edits. Check latest main for persistence and ignore legacy `purchasePercent` rather than mapping it to IT. Fall back to 18% only when IT is missing, preserving explicit zero.

## Verification and delivery
Update `scripts/check-toronto.mjs` for $767,000 per node, $49,088,000 at 64 nodes and $24,544,000 at 32. Test changed inputs, zero markup, legacy 100% purchase data, reset, debt, interest and annual rollups. Verify both rendered views, unchanged revenue and operating expenses at fixed node count, and absence of obsolete captions. Run lint and typecheck, then submit through `git_ship`.
