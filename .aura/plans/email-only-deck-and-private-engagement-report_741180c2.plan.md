---
name: Email-only deck and private engagement report
overview: Require a self-reported email before showing any investor slide or PDF. Report active engagement by normalized email in team-only Portal Analytics.
created_at: 2026-12-15T16:38:14Z
author: f42dbfdbd85d0dad527c0dd1d831a7ae4074cc9244b6c7dd3869466d51126349
machine: local
todos:
- id: setup
  content: Start the branch, install dependencies and read installed Next guides.
  status: completed
- id: storage
  content: Define private session, visit and engagement storage and shared contracts.
  status: completed
- id: gate
  content: Gate the full deck and PDF, preserving deep links and build printing.
  status: in_progress
  assignee: implement
- id: measure
  content: Collect bounded active slide intervals and handle duplicate or overlapping writes.
  status: in_progress
  assignee: frontend-engineer
- id: report
  content: Add the team-only per-email engagement report in Portal Analytics.
  status: in_progress
  assignee: engineer
- id: verify
  content: Add regression coverage, verify with disposable data and run type and lint checks.
  status: in_progress
- id: ship
  content: Ship through the merge queue and report rollout requirements.
  status: pending
---

# Email-only deck and private engagement report

Require a self-reported email before showing any investor slide or PDF. Report active engagement by normalized email in team-only Portal Analytics.

## Todos

- [x] Start the branch, install dependencies and read installed Next guides.
- [x] Define private session, visit and engagement storage and shared contracts.
- [~] Gate the full deck and PDF, preserving deep links and build printing. (@implement)
- [~] Collect bounded active slide intervals and handle duplicate or overlapping writes. (@frontend-engineer)
- [~] Add the team-only per-email engagement report in Portal Analytics. (@engineer)
- [~] Add regression coverage, verify with disposable data and run type and lint checks.
- [ ] Ship through the merge queue and report rollout requirements.

<!-- end of generated header: edit below -->

## Access and privacy
The current split in `src/features/deck/access.ts` depends on room membership or share links. Replace it for the deck only with a server-validated submission and an opaque, expiring HttpOnly cookie. Preserve the requested slide in `src/app/deck/page.tsx`, disclose tracking before entry and never return previous visits or email history to a viewer. Keep room authorization and download auditing separate. Update `src/app/deck/pdf/route.ts` and `scripts/make-deck-pdf.mjs` for a single full PDF, preserving the isolated print key.

## Measurement and reporting
Add separate visit and engagement storage in `db/schema.sql`. In `Deck.tsx`, measure visible, focused slide intervals, flush on navigation and page lifecycle changes, and bound heartbeat gaps. Validate writes against the server session and known slides, deduplicate retries and merge overlapping time. Keep emails out of generic analytics, URLs and logs.

Add a report under `src/app/(portal)/portal/analytics` using the existing `requireTeam` boundary. Group by trimmed lowercase email, label it unverified, and show visits, last seen, active time and slide or section detail.

## Verification and rollout
Install dependencies and read the relevant installed Next guides before coding. Exercise gated deep links, PDF access, invalid submissions, private reporting, hidden time, retries and overlapping activity with disposable data. Run type and lint checks, confirm the existing migration path and ship via the merge queue.
