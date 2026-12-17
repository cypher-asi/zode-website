---
name: Ship FEN79’s Toronto calculator patch
overview: Apply the handoff only in FEN80’s isolated worktree, verify the calculator and submit it through the merge queue.
created_at: 2026-12-17T20:42:32Z
author: 80367b290e9123c30e7fa37811001166fd9fc6f639f2795af8424fc190b95f13
machine: local
todos:
- id: apply
  content: Start a fresh branch and apply the checked nine-file handoff in isolation.
  status: pending
- id: verify
  content: Recheck calculations, types, lint and final diff scope.
  status: pending
- id: ship
  content: Submit through the merge queue and report PR and queue outcome.
  status: pending
---

# Ship FEN79’s Toronto calculator patch

Apply the handoff only in FEN80’s isolated worktree, verify the calculator and submit it through the merge queue.

## Todos

- [ ] Start a fresh branch and apply the checked nine-file handoff in isolation.
- [ ] Recheck calculations, types, lint and final diff scope.
- [ ] Submit through the merge queue and report PR and queue outcome.

<!-- end of generated header: edit below -->

## Scope and isolation
The patch at `/home/n3o/code/zode-website/.aura/tasks/fen79-toronto/toronto.patch` lists nine files. Read that artifact without changing the shared checkout. On a fresh task branch, check that the patch applies cleanly and restrict the diff to `scripts/check-toronto.mjs` and `Assumptions.tsx`, `Bridge.tsx`, `defaults.ts`, `model.ts`, `results.ts`, `Schedule.tsx`, `sim.module.css` and `Simulator.tsx` under `src/features/toronto/`.

## Verification and delivery
Run the Toronto checks, focused lint and typecheck. Verify that `project` preserves blank and zero residual defaults, rejects invalid percentages, charges interest on outstanding principal and distinguishes a Finance balloon from a noncash Lease return. Check the final diff before using `git_ship`, then report the PR and confirmed queue status.
