---
name: Verify live Toronto controls read-only
overview: Compare the production calculator bundle against the controls in 1a086d61. No code changes or deployment.
created_at: 2026-12-17T20:48:08Z
author: 85c5358377ac56d62a8937a706724b33eff2e0a12c21a077ff19da87256b8860
machine: local
todos:
- id: verify
  content: Confirm the live Finance, Lease and optional residual strings and report the evidence.
  status: in_progress
---

# Verify live Toronto controls read-only

Compare the production calculator bundle against the controls in 1a086d61. No code changes or deployment.

## Todos

- [~] Confirm the live Finance, Lease and optional residual strings and report the evidence.

<!-- end of generated header: edit below -->

## Production evidence
The live page returned HTTP 200 and referenced `3_lt65qcegkux.js`. Compare its options, placeholder and blank-value guidance with `src/features/toronto/Assumptions.tsx` at `1a086d61`. Report bundle evidence separately from interactive testing. No files need changing.
