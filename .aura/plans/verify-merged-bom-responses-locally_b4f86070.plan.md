---
name: Verify merged BOM responses locally
overview: Exercise the merged Next route at 3bdab10d with disposable fixtures and inspect complete HTML and Flight payloads.
created_at: 2026-12-14T23:43:36Z
author: 02f0d32c91051cf56369ceed11dd3fd60ce64478869ce78313d17105ebb15355
machine: local
todos:
- id: isolate
  content: Prepare the isolated merged snapshot and disposable fixtures.
  status: completed
- id: runtime
  content: Exercise HTML and RSC for existing, invalid and revoked links.
  status: completed
- id: cleanup
  content: Remove temporary resources and report findings.
  status: completed
---

# Verify merged BOM responses locally

Exercise the merged Next route at 3bdab10d with disposable fixtures and inspect complete HTML and Flight payloads.

## Todos

- [x] Prepare the isolated merged snapshot and disposable fixtures.
- [x] Exercise HTML and RSC for existing, invalid and revoked links.
- [x] Remove temporary resources and report findings.

<!-- end of generated header: edit below -->

## Isolation
Use a temporary archive of `3bdab10d` with installed Next dependencies. Read the installed Next runtime guide. Supply synthetic data at the Neon transport boundary in `src/lib/db.ts` using a local test adapter, without modifying tracked code or using real credentials. Bind only to loopback.

## Runtime checks
Request `src/app/shared/deployments/[token]/page.tsx` via HTTP with and without `RSC: 1`. Compare rendered quantities with `scripts/check-rack-costs.mjs`, including archived exclusions. Search both raw payloads for seeded private fields, prices and quote metadata. Check malformed, unknown and revoked tokens for denial, recording status and streamed not-found markers separately.

## Cleanup
Stop the temporary processes, remove fixtures and verify checkout status. Report observed results or concrete runtime blockers only. No deployment or application changes.
