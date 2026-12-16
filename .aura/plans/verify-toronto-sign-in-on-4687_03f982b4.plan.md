---
name: Verify Toronto sign-in on 4687
overview: Use the existing development configuration for the local server and verify the signed-in flow without touching production or sharing secrets.
created_at: 2026-12-16T03:41:29Z
author: 72a297299165fa9d596017e6518c500c68718e0ec3dc56e240d0440e9466d889
machine: local
todos:
- id: config
  content: Validate development configuration and required schema without exposing secrets.
  status: pending
- id: flow
  content: Check sign-in, return routing, team protection and simulator controls in Chromium.
  status: pending
- id: serve
  content: Clean up fixtures and confirm the development server on port 4687.
  status: pending
---

# Verify Toronto sign-in on 4687

Use the existing development configuration for the local server and verify the signed-in flow without touching production or sharing secrets.

## Todos

- [ ] Validate development configuration and required schema without exposing secrets.
- [ ] Check sign-in, return routing, team protection and simulator controls in Chromium.
- [ ] Clean up fixtures and confirm the development server on port 4687.

<!-- end of generated header: edit below -->

## Local configuration
The main checkout has a development database and session secret, absent in this worktree. The production database setting is separate. Start the fixed Next.js route on loopback with only the development settings supplied in memory. Do not copy environment files or enable production database switching. Use read-only schema checks against the development database required by `src/features/account/session.ts` and `src/features/account/admin.ts`.

## Browser verification
Confirm the login return path and the team gate. Only use explicitly authorized test credentials for real ZOS sign-in. If none are available, exercise the login form, session creation, team and non-team access, and simulator controls against an isolated disposable database and local identity fixture where feasible. Never reuse an existing session or grant access on a shared database. Remove test resources and leave port 4687 serving the real development configuration.

## Handoff
Report which checks used a fixture, which used real services, and the exact team sign-in step remaining. No application source changes are expected.
