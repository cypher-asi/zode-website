---
name: Simplify the deck email gate
overview: Show one persistent email prompt and make the ZODE header logo light on the dark gate without changing deck access or analytics.
created_at: 2026-12-15T17:51:34Z
author: a7d901d25ded605988175f6d859937d04d60f12c3c7f7557287b1d58259f1c94
machine: local
todos:
- id: docs
  content: Read the installed Next.js guide and review gate styles.
  status: completed
- id: gate
  content: Simplify the label and mark the gate surface dark.
  status: completed
- id: verify
  content: Verify rendering and form behavior, run checks and ship.
  status: in_progress
---

# Simplify the deck email gate

Show one persistent email prompt and make the ZODE header logo light on the dark gate without changing deck access or analytics.

## Todos

- [x] Read the installed Next.js guide and review gate styles.
- [x] Simplify the label and mark the gate surface dark.
- [~] Verify rendering and form behavior, run checks and ship.

<!-- end of generated header: edit below -->

## Gate markup
The shared header reads `data-surface` to choose its contrast. In `src/features/deck/DeckGate.tsx`, mark the gate main element as dark rather than changing the shared header. Remove the disclosure paragraph and its `aria-describedby` reference. Change the associated label to “Enter your email” so the prompt stays visible while typing. Keep the heading, button and submission logic intact.

## Verification
Read the installed Next.js forms guide before editing. Check desktop and mobile rendering, logo contrast, empty and invalid input, submission and error handling. Run TypeScript, lint and relevant deck checks before shipping through the merge queue.
