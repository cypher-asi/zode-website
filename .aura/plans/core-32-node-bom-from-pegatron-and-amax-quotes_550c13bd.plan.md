---
name: CORE 32-node BOM from Pegatron and AMAX quotes
overview: Import the Pegatron B300 DLC quote (260903/1227) and the AMAX third-party networking quote (730240) into the "CORE - 32 Nodes" deployment as price lists, and build Phase 1's 32-node BOM from them through the repo's existing `scripts/import-bom.mjs` path, after backing up the deployment's current BOM.
created_at: 2026-12-10T21:07:18Z
author: 5ba64354d33eb01d492c336460b32be2367217a294aabb9689545a9a6036818d
machine: local
todos:
- id: start
  content: Start the task branch and symlink node_modules into the worktree
  status: completed
- id: refactor
  content: Split quote definitions into scripts/bom-quotes/ and add --quotes, resizesFabric and whole-number guard
  status: completed
- id: quotes
  content: Define Pegatron 260903/1227 and AMAX 730240 quote modules with slot fills and notes
  status: completed
- id: export
  content: Add read-only scripts/export-bom.mjs
  status: completed
- id: backup
  content: Back up CORE's current BOM to ~/zode-backups/bom/
  status: completed
- id: dryrun
  content: Dry-run Chicago (unchanged) and CORE (totals $20,273,932.92, coverage)
  status: completed
- id: import
  content: Run the CORE import on production and verify with read-only queries
  status: completed
- id: ship
  content: Lint, post decisions to channel, git_ship, and report to COO1
  status: in_progress
---

# CORE 32-node BOM from Pegatron and AMAX quotes

Import the Pegatron B300 DLC quote (260903/1227) and the AMAX third-party networking quote (730240) into the "CORE - 32 Nodes" deployment as price lists, and build Phase 1's 32-node BOM from them through the repo's existing `scripts/import-bom.mjs` path, after backing up the deployment's current BOM.

## Todos

- [x] Start the task branch and symlink node_modules into the worktree
- [x] Split quote definitions into scripts/bom-quotes/ and add --quotes, resizesFabric and whole-number guard
- [x] Define Pegatron 260903/1227 and AMAX 730240 quote modules with slot fills and notes
- [x] Add read-only scripts/export-bom.mjs
- [x] Back up CORE's current BOM to ~/zode-backups/bom/
- [x] Dry-run Chicago (unchanged) and CORE (totals $20,273,932.92, coverage)
- [x] Run the CORE import on production and verify with read-only queries
- [~] Lint, post decisions to channel, git_ship, and report to COO1

<!-- end of generated header: edit below -->

## Where things stand

The portal keeps a deployment's BOM in three tables (`db/schema.sql`, around line 1295): `deployment_quotes` (one per vendor quote, with a globally unique `seed_key`), `deployment_quote_items` (the quote's lines under its own section headings), and `deployment_bom_lines` (one phase's lines, each filling a cluster-builder slot from `src/features/deployments/bom/slots.ts`, or no slot for a priced cost no slot covers). Totals are worked out in code. `scripts/import-bom.mjs` is the established data path: it writes the quotes, their items and the phase's BOM lines in one transaction per quote, scales per-node and per-rack sections to the phase, skips a quote whose `seed_key` already exists, and prints how the BOM covers the slots the configuration needs. Today it hard-codes the Chicago pair: Pegatron 260806/1812 and Computacenter 64-node.

I checked production read-only. "CORE - 32 Nodes" (`78ee53be-95d8-42f4-9424-f673a3770f9b`) has one phase, "Phase 1" (`26de0e8e-b662-4ebd-9fa6-ea6a2b69cf2b`, 32 B300 nodes, `cluster_config` null), a full configuration (liquid DTC, InfiniBand, 8 nodes per 48U rack, in-rack CDU, 2N 208V PDUs, HA firewall pair), no data room, and **no quotes and no BOM lines**. Chicago already holds seed keys `pegatron-260806-1812` and `computacenter-64-node-v1.2`, so the CORE quotes need new keys.

## Reading the quotes

**Pegatron.** There is no "16-InRack_quotation_26Y0903" file in `~/Downloads`. The close matches are `(Zode) B300 DLC_Ark_ 48-InRack_quotation_26Y0903.pdf` (quote 260903/1227, 2026-09-03: 384 nodes, 48 racks, 48 CDUs) and the 16-rack budgetary quote 260806/1812 from 2026-08-06 (128 nodes, already on Chicago). I'll use 260903/1227: its quote ID and file name match the brief apart from the rack count, and it is the newer, non-budgetary price. Rack and CDU prices are the same in both; the node is $1,379.04 dearer in 260903, which adds $44,129.28 over 32 nodes. Both quotes pack 8 nodes per rack, so 32 nodes is exactly 4 racks and 4 CDUs.

| Line | Part # | Qty (32 nodes) | Unit USD | Extended USD |
|---|---|---|---|---|
| AS402-2A1-8H2 B300 DLC node (less warranty) | AS402-2A1-8H2 | 32 | 532,253.00 | 17,032,096.00 |
| Node warranty, 3 yr RTV | L6 3YR Parts | 32 | 10,645.06 | 340,641.92 |
| 48U rack kit: 4 PDUs, manifolds, leak detection, rack and stack (less warranty) | (none quoted) | 4 | 33,874.92 | 135,499.68 |
| Rack warranty, 3 yr RTV | L6 3YR Parts | 4 | 1,592.08 | 6,368.32 |
| In-rack CDU with 3 yr onsite DLC warranty | KC0150 | 4 | 74,782.00 | 299,128.00 |
| **Pegatron subtotal** | | | | **17,813,733.92** |

The node's CPUs, memory, drives, B3220 DPUs, power cords and the HGX B300 baseboard stay as unpriced component lines filling their slots, as the Chicago import does.

**AMAX 730240** (2026-08-10, valid to 2026-08-17) prices "AMAX Cluster" × 2 at $2,460,199 each ($4,920,398), with 29 component lines at $0 inside it. The component quantities are totals for both units: the per-unit items (warranty-void label, NVIDIA deal registration) are quantity 2. Halved, one unit is exactly one 32-node scalable unit's network: 6 Q3400 XDR switches (4 leaf and 2 spine for 256 GPUs, non-blocking), 48 switch power cords (8 per switch), 260 node-side 800G optics (256 plus 4 spares) and 388 switch-side 1.6T twin-port optics (384 plus 4 spares). The 12 switches across both units also match Computacenter's 64-node fabric, and $2.46M for a full 64-node network would be far below Computacenter's price. So 32 nodes take **one AMAX unit, $2,460,199**, at half the quoted component quantities. All quoted quantities are even, so they halve cleanly.

**Total for 32 nodes: $20,273,932.92** (about $633,560 per node, $79,195 per GPU).

## How the AMAX components map to the BOM

The $2,460,199 bundle line goes on the BOM with no slot. Its components are priced inside it and fill slots where their role is clear:

- The 6 Q3400 XDR switches, their 48 power cords and 6 NVIDIA 3-year support contracts fill the fabric switch slots.
- 260 × 800G OSFP224 fill node-side transceivers, and 388 × 1.6T 2xDR4 fill switch-side transceivers.
- The 800GbE 2U switch and its support fill front-end switch and front-end switch support. The 2 × 1U 48xRJ45 Cumulus switches and their support fill the out-of-band switch slots.
- The 2xSR4 and 400G SR4 optics and the 20 m MMF cables fill front-end optics. The 100G DR optics, 400G 4x100G optics, LC breakouts and the 200G DAC fill WAN optics.
- The 2U firewall fills 1 of the 2 firewalls an HA pair needs.
- The rest stay on the price list only, with a note, following the existing convention for items priced inside another that fill no slot: 532 × 800G DR4 (the quote doesn't say where they go beyond the fabric optics), NDR copper and 2xNDR optics, Cat6A patch cables, labels, deal registration and the copper-cable warranty.

Part numbers are AMAX's SKUs as quoted. A maker (NVIDIA) is set only where the quote makes it clear: the Q3400, Cumulus and Open Ethernet switches, and the NVIDIA support lines.

## Code changes

All the changes are in `scripts/`. Nothing touches the app.

- Move the quote definitions out of `scripts/import-bom.mjs` into `scripts/bom-quotes/`: one module per quote (`pegatron-260806.mjs`, `computacenter-64-node.mjs`, new `pegatron-260903.mjs`, new `amax-730240.mjs`), plus `shared.mjs` for the `line()` helper, `LINK`, the EO constants and `CLUSTER`. Move the Chicago definitions verbatim.
- Add `--quotes=<seed_key>,...` to `import-bom.mjs`. It defaults to the Chicago pair, so `npm run bom:import` behaves as before. CORE runs with `--deployment=78ee53be-95d8-42f4-9424-f673a3770f9b --quotes=pegatron-260903-1227,amax-730240`.
- Make the "resize the 64-node fabric to the phase" step apply to any quote flagged `resizesFabric` (Computacenter only), not a hard-coded seed key. AMAX's unit is already sized to 32 nodes.
- Add a guard: if a section's share for the phase isn't a whole number (for example AMAX for 16 nodes), stop before writing anything.
- Add a read-only `scripts/export-bom.mjs --deployment=<id> [--out=<file>]`. It dumps the deployment's configuration, phases (with `cluster_config`), quotes, quote items and BOM lines to JSON, so a BOM can be backed up before an import.
- Update the header doc in `import-bom.mjs` to describe the quote sets. The repo has no `changelog.d/`, so there is no changelog entry.

## Running it on production

1. Symlink `node_modules` from the project folder into my worktree (it's gitignored) and use `/home/n3o/code/zode-website/.env.production.local`.
2. Back up first: `export-bom.mjs` writes the CORE deployment to `~/zode-backups/bom/CORE-32-Nodes_78ee53be_<UTC timestamp>.json`. That's outside the repo, because it's production pricing. It will record the current state: no quotes, no lines, phase `cluster_config` null.
3. Run a dry run for Chicago and confirm it still reports both quotes as already imported and writes nothing. Then run a dry run for CORE and confirm that each quote's lines match its quoted total ($213,764,807.04 and $4,920,398.00), that the phase's BOM comes to $20,273,932.92, and what coverage it reports.
4. Run the real import for CORE. It also sets Phase 1's empty `cluster_config` to the 32-node B300 builder cluster, as the script does for any phase without one. The deployment's own configuration is already set, so the script leaves it alone.
5. Verify with read-only queries: 2 quotes, 59 items, the BOM lines and their total on Phase 1, and nothing changed on any other deployment.

To restore the earlier empty state: delete CORE's `deployment_bom_lines`, delete its two quotes by seed key (their items cascade), and set Phase 1's `cluster_config` back to null. I'll include those statements in the report.

## Assumptions and gaps to report

- Both quotes are past their validity dates (Pegatron 7 days from 2026-09-03, AMAX to 2026-08-17), so the prices are indicative until re-quoted. Everything is in USD. Pegatron is ex-works Taiwan and excludes tax. AMAX is FOB Fremont, excludes tax and shipping, and needs NVIDIA deal registration. Tariff and memory/SSD price changes can move both.
- Not covered by either quote, so the coverage panel will show these as open: shared storage (128 TB configured), UFM appliances and licenses, the console server, NetQ licenses, border leaf switches, the second HA firewall and firewall support, single-mode fiber for the 512 fabric links, off-site L11 integration and configuration services, and freight, duties and tax.
- Once the import has run, I'll post the Pegatron file choice (260903 rather than the 16-rack budgetary quote) and the one-AMAX-unit-per-32-nodes reading in the channel as decisions, so the user can change them.

## Shipping

`git_ship` the `scripts/` changes through the merge queue. The production data change doesn't depend on a deploy, because it runs from the script locally, as the existing import does.
