---
name: Restore repository GitHub access
overview: Use the existing GitHub CLI login over HTTPS for this repository only. Verify normal origin access without landing q6.
created_at: 2026-12-14T21:58:29Z
author: a314aa087eb5085e5fcaf41d95b094410fe6f8417411ad5c140948edd19d9069
machine: local
todos:
- id: config
  content: Confirm shared configuration and apply the repository-only HTTPS route and helper.
  status: completed
- id: verify
  content: Verify origin fetch and GitHub push permission; Aura blocks dry-run pushes, so leave end-to-end push verification to the queue.
  status: completed
---

# Restore repository GitHub access

Use the existing GitHub CLI login over HTTPS for this repository only. Verify normal origin access without landing q6.

## Todos

- [x] Confirm shared configuration and apply the repository-only HTTPS route and helper.
- [x] Verify origin fetch and GitHub push permission; Aura blocks dry-run pushes, so leave end-to-end push verification to the queue.

<!-- end of generated header: edit below -->

## Diagnosis
SSH failed with `Permission denied (publickey)`. The existing `gh` session has repository admin access, and an HTTPS probe returned HEAD `6b947479`.

## Local configuration
From the assigned worktree, confirm the shared Git config and existing helper settings. Use `git config --local` in the common Git `config` file to route only this repository’s exact SSH URL to its HTTPS equivalent via `insteadOf` and use `!gh auth git-credential` for GitHub if needed. Preserve the original remote, global settings, credentials, checks and working files.

## Verification
Run `git ls-remote origin HEAD` and a noninteractive `git push --dry-run` to a non-target branch. Do not change remote refs or release q6. If verification fails, undo only the new settings and report the specific blocker.
