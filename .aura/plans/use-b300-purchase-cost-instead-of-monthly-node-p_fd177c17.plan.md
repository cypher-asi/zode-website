---
name: Use B300 purchase cost instead of monthly node pricing
overview: Restore independent GPU-hour revenue and derive one-time equipment purchases from editable hardware cost and percentage.
created_at: 2026-12-17T00:52:32Z
author: 8de1ed94955b6e2494fc44f7b624fac0dda508ed65b63518c68f5991d158f81f
machine: local
todos:
- id: basis
  content: Define one-time purchase assumptions and calculation.
  status: pending
- id: controls
  content: Replace the monthly input with hardware cost and percentage.
  status: pending
- id: coverage
  content: Test equipment, financing, scaling and revenue independence.
  status: pending
- id: release
  content: Verify both rendered views and ship.
  status: pending
---

# Use B300 purchase cost instead of monthly node pricing

Restore independent GPU-hour revenue and derive one-time equipment purchases from editable hardware cost and percentage.

## Todos

- [ ] Define one-time purchase assumptions and calculation.
- [ ] Replace the monthly input with hardware cost and percentage.
- [ ] Test equipment, financing, scaling and revenue independence.
- [ ] Verify both rendered views and ship.

<!-- end of generated header: edit below -->

## Purchase basis
Toronto has a $46,413,120 equipment quote for 64 nodes, excluding rent, with no separate cost percentage. Use $725,205 per node and 100% of quoted cost by default. Compute equipment once as nodes × unit cost × percentage / 100 before financing. Keep the existing revenue, expense and repayment schedules.

## Verification
Replace monthly price controls and tests. Check edited inputs, zero cost, scaling and independent revenue. Render both schedules to verify single-line totals and absence of captions, then lint, typecheck and ship.
