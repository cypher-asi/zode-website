---
name: Check direct ASCENT workbook import
overview: Use the supported private import only if existing project access can verify the room, audience and administrator. Otherwise identify the smallest action an existing admin must take.
created_at: 2026-12-15T17:50:25Z
author: 80dc4915c6b55541203d6687ea2ec88c2837525733cd79f4e734c413debc9cdf
machine: local
todos:
- id: check
  content: Check available supported production integrations and administrator authority.
  status: completed
- id: import
  content: Withhold import because the existing integration cannot verify the room audience or administrator without production database access.
  status: cancelled
- id: verify
  content: Confirm private version and history or specify the required admin action.
  status: completed
---

# Check direct ASCENT workbook import

Use the supported private import only if existing project access can verify the room, audience and administrator. Otherwise identify the smallest action an existing admin must take.

## Todos

- [x] Check available supported production integrations and administrator authority.
- [-] Withhold import because the existing integration cannot verify the room audience or administrator without production database access.
- [x] Confirm private version and history or specify the required admin action.

<!-- end of generated header: edit below -->

## Supported import
`scripts/import-data-room.mjs` requires production database and private Blob access plus an accepted room administrator. Check available project integrations without exposing credentials. A browser login on another device does not authenticate this workspace.

## Publication boundary
Confirm the existing model folder, members and live shares before any write. If authorized, dry-run a single dated addition, import privately and verify the registered file against the attachment hash and prior history. Do not overwrite a blob, change access, or add files to Git. If blocked, report the exact missing authorization and the direct admin alternative.
