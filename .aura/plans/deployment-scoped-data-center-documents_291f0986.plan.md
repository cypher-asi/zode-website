---
name: Deployment-scoped Data Center documents
overview: Add Data Center immediately after Rack Diagram for the authorized shared link only. Keep both agreements private and deny access until the target is confirmed.
created_at: 2026-12-17T02:58:12Z
author: 1252b752f0ef2be507005cca63cf247f883fece30f24ebaa3b8da3f1147924ee
machine: local
todos:
- id: scope
  content: Define the private document mapping and fail-closed authorization check.
  status: completed
- id: serve
  content: Serve only the two authorized PDFs through the token-checked route.
  status: completed
- id: nav
  content: Add the gated Data Center view after Rack Diagram.
  status: completed
- id: activate
  content: Bind both private uploads to the confirmed deployment and link.
  status: completed
- id: verify
  content: Verify desktop, mobile, PDF integrity and access controls, then submit for merge.
  status: completed
- id: toolbar
  content: Align preview navigation and add icon-only Export and Share actions.
  status: completed
---

# Deployment-scoped Data Center documents

Add Data Center immediately after Rack Diagram for the authorized shared link only. Keep both agreements private and deny access until the target is confirmed.

## Todos

- [x] Define the private document mapping and fail-closed authorization check.
- [x] Serve only the two authorized PDFs through the token-checked route.
- [x] Add the gated Data Center view after Rack Diagram.
- [x] Bind both private uploads to the confirmed deployment and link.
- [x] Verify desktop, mobile, PDF integrity and access controls, then submit for merge.
- [x] Align preview navigation and add icon-only Export and Share actions.

<!-- end of generated header: edit below -->

## Access boundary
The shared page and PDF handlers use `getSharedDeployment` to check the current token and public sharing status. The assignment includes both PDFs but no target ID or URL. COO1 has been asked for confirmation. Build and test with a synthetic deployment meanwhile; never infer the target from a name.

Store the uploads in private storage, not Git or `public/`. In `src/features/deployments/` define a server-only association for the confirmed deployment and link, with two fixed document keys. Add a handler under `src/app/api/shared/deployments/[token]/data-center/` that repeats the access check for every request, rejects missing or mismatched associations with 404, and streams private, non-cacheable PDF responses.

## Shared navigation
In `src/app/shared/deployments/[token]/page.tsx`, use the same association to gate both navigation and direct view selection. Place Data Center after Rack Diagram and link Service Order (Nov 5 2026) and Master Services Agreement (Nov 18 2026). Check narrow layouts in `src/features/deployments/shared.module.css`.

## Verification and delivery
Extend `scripts/check-shared-deployment.mjs` or adjacent focused tests for invalid, revoked, unrelated and valid links. Check desktop and mobile navigation, both documents against the originals, direct URLs and denial responses. Run typecheck and lint, submit via `git_ship`, and report any unresolved activation or live verification separately.
