---
name: Verify Toronto caption removal
overview: Confirm both obsolete captions are absent from the submitted correction without changing pricing or totals.
created_at: 2026-12-17T00:51:52Z
author: 8de1ed94955b6e2494fc44f7b624fac0dda508ed65b63518c68f5991d158f81f
machine: local
todos:
- id: verify
  content: Verify both views, pricing and totals against the submitted correction.
  status: completed
---

# Verify Toronto caption removal

Confirm both obsolete captions are absent from the submitted correction without changing pricing or totals.

## Todos

- [x] Verify both views, pricing and totals against the submitted correction.

<!-- end of generated header: edit below -->

## Existing correction
Commit `fab79afd` already deletes the monthly caption in `src/features/toronto/Bridge.tsx` and the shared schedule caption in `src/features/toronto/Schedule.tsx`. It was submitted to the merge queue.

## Verification
Check the rendered monthly and annual views for both caption variants and run `scripts/check-toronto.mjs`. Confirm the existing submission rather than duplicating it. Only remove and ship additional text if a caption remains.
