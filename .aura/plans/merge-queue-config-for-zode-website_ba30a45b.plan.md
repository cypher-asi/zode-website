---
name: Merge queue config for zode-website
overview: Add `.aura/merge-queue.toml` on its own branch from main, so the queue checks each entry with an install, a Next route-type generation, a TypeScript check and lint, all of which pass on a fresh clone with no env or database. Open the PR outside the queue so the user can merge it by hand.
created_at: 2026-12-10T21:23:43Z
author: 5ba64354d33eb01d492c336460b32be2367217a294aabb9689545a9a6036818d
machine: local
todos:
- id: branch
  content: Start a fresh branch from main and add .aura/merge-queue.toml
  status: completed
- id: prove
  content: Run the exact build and test commands on a fresh clone of main plus the file with no env; time them
  status: completed
- id: prove-bom
  content: Run the same commands on the CORE BOM branch merged with main
  status: completed
- id: pr
  content: Commit, push with enqueue=false, open the PR with gh recording the decisions
  status: completed
- id: report
  content: Report the PR link and the command to COO1
  status: completed
---

# Merge queue config for zode-website

Add `.aura/merge-queue.toml` on its own branch from main, so the queue checks each entry with an install, a Next route-type generation, a TypeScript check and lint, all of which pass on a fresh clone with no env or database. Open the PR outside the queue so the user can merge it by hand.

## Todos

- [x] Start a fresh branch from main and add .aura/merge-queue.toml
- [x] Run the exact build and test commands on a fresh clone of main plus the file with no env; time them
- [x] Run the same commands on the CORE BOM branch merged with main
- [x] Commit, push with enqueue=false, open the PR with gh recording the decisions
- [x] Report the PR link and the command to COO1

<!-- end of generated header: edit below -->

## Why the queue fails today

This repo has no `.aura/merge-queue.toml`, so the queue guesses its checks from `package.json`: `npm run build --if-present`, then `npm test --if-present`. Its runner checks out the code without installing dependencies, and `npm run build` runs `prebuild`. That runs `db:migrate` against `DATABASE_URL`, and the build then prerenders pages that need `DATABASE_URL` and `CYPHER_API_KEY`. COO1 has decided the queue must not do the production build: it would need production secrets on the runner and would migrate the production database. Vercel keeps doing the real build with its own env. `package.json`'s build script and `scripts/migrate.mjs` stay untouched.

## What passes on a fresh clone of main

I cloned `main` (188a2a9) fresh and ran each candidate with an empty environment (`env -i HOME PATH`):

| Command | Result on main |
|---|---|
| `npm ci --no-audit --no-fund` | passes |
| `npx tsc --noEmit` alone | fails with 111 errors: `PageProps` and `LayoutProps` are undefined, because Next 16 generates these global route types and a fresh clone hasn't generated them yet |
| `npx next typegen && npx tsc --noEmit` | passes. The bundled Next docs (`node_modules/next/dist/docs/01-app/03-api-reference/06-cli/next.md`) recommend exactly this for CI. It writes only ignored files (`.next/`, `next-env.d.ts`, `tsconfig.tsbuildinfo`) |
| `npx eslint` | passes |
| `npm run lint:brand` | passes |
| `npm run lint:colors` | fails on main with about 48 existing hex colours outside the token files (deck, header and other CSS), so `npm run lint` as a whole fails too |

So the queue runs ESLint and the brand-token check, and skips `lint:colors` until main is clean. The PR will say so.

## The config

```toml
# Merge queue checks for zode-website. See the PR that added this file.
target = "main"
build = "npm ci --no-audit --no-fund && npx next typegen && npx tsc --noEmit"
test = "npx eslint && npm run lint:brand"
```

The install and type check go in `build`, and lint goes in `test`. That way the queue's report says which one failed. None of the commands reads env or touches a database. The defaults for batch size, timeouts and landing stay as they are.

## Proving it

On a new fresh clone of main with the file added, I'll run the exact `build` command and then the exact `test` command under `env -i HOME=$HOME PATH=$PATH`, quoting the exit codes and timings. The longest silent step is `npm ci`; I'll confirm it stays well under the queue's default 600-second silence cutoff. I'll also run the same two commands on the CORE BOM branch (`aura/core-32-node-bom-5ba64354`) merged with main, to show that branch passes once this config lands.

## Opening the PR outside the queue

- I'll start a fresh branch from main with `git_start_task` and add only `.aura/merge-queue.toml`.
- I'll commit it and push with `git_push` with `enqueue=false`, so it doesn't go into the merge queue, which can't land its own config.
- I'll open the PR with `gh pr create --base main`. Its description records the decisions: no production build or migrations in the queue, Vercel keeps the real build, why `next typegen` runs before `tsc`, that `lint:colors` is skipped because it fails on main today, and that the user merges the PR by hand on GitHub.
- I won't call `git_ship` for this branch.

After it merges, PR #2 (CORE BOM) only needs `git_ship` again from its own branch. I'll mention that in the report rather than doing it now, since it depends on the user's merge.
