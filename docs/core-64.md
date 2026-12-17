# CORE: revised 32-node design

The revised storage-free layout uses 32 Supermicro HGX B300 systems (256 GPUs), four compute racks and two network racks. Boot and local NVMe drives remain; no VAST system, dedicated storage fabric or storage installation is required. Four front-end switches require 16 cords, all in pricing scope.

Each of the A and B feeds requires 12 horizontal 2U compute PDUs, eight rear 0U compute PDUs and six network PDUs: **26 per feed, 52 total**. At 208 V three-phase, 100 A and 80% continuous load, each network PDU supplies about 28.8 kW; three per rack per feed provide 86.5 kW against 60 kW demand. Custom allowances are estimates, not supplier quotes. Do not credit 60 A substitutes or unconfirmed package allocations. Use the active BOM for current pricing and coverage.

RFS remains February 1, 2027. At $5/GPU-hour the revised deployment earns $1,280/hour ($934,400 per 730-hour month); prepayment remains 30% of contract value.

The priced subtotal is **$24,434,125.54**, including $20,880,000 compute, $319,800 for 52 custom PDU allowances ($6,150 each), and $164.80 for 16 switch cords. Check cord bundle overlap before ordering. Open items: one console, integration, configuration, freight and optional spares. These are not included in the subtotal.

The fabric uses six switches, 48 switch cords, 256 node optics, 384 switch optics and 512 fiber runs. Four front-end switches remain. Host-facing optics scale with the node count; WAN endpoints, two routers, two firewalls, six management servers and two fabric managers remain fixed. OOB uses ten switches. All six cabinets and four CDUs are allocated.

## Historical CORE 64: quote coverage and physical fit

The following figures apply only to the previous 64-node design.


CORE models 64 [Supermicro SYS-422GS-NB3RT-LCC systems](https://www.supermicro.com/en/products/system/gpu/4u/sys-422gs-nb3rt-lcc), each with eight HGX B300 GPUs (512 total). The 4U direct liquid-cooled platform supports dual Intel Xeon 6700-series processors. Cold plates cool CPUs, GPUs and NVSwitches. The 32 DIMM slots, eight E1.S bays and two M.2 slots are capacities; installed memory, storage and CPU SKUs are unconfirmed.

The **$48,324,675.25 priced subtotal** adds $203,542.65 for the front-end optics lot, $8,484.51 for WAN/firewall optics $88,512 for 24 network PDUs and $46,969.89 for 11 Vertiv VR3357 cabinets at CDW’s $4,269.99 rate. The $47,977,166.20 baseline includes a **$41,760,000 compute subtotal** (64 × $652,500), $5,618,910.20 in Computacenter allocations and eight $74,782 CDUs ($598,256). The server price includes CPUs, DIMMs, mirrored boot drives, local NVMe drives, front-end DPUs, power cords and assembly with liquid-cooling integration. These components add no separate charge. Manual allocations can change the subtotal.

RFS is February 1, 2027 (next February after the December 2026 request; year inferred). At $5.00/GPU-hour, revenue is $2,560/hour or $1,868,800 per 730-hour month. Prepayment is 30% of contract value using the existing term, not a discount on hardware.

## Incremental coverage

Use Computacenter detail rows once. Front-end coverage uses the five mapped Ethernet optics and splitter rows; validate the 400G modules against the 200G breakout schedule. Two 100G WAN handoffs and four firewall links use two LR4 optics, four Ethernet DR optics and four Fortinet DR optics. Coverage denotes allocations, not electrical or link compatibility.

The $75,000 cabinet/PDU/console package is not additive. The standalone OM2232-L has no verified rate. Each network rack uses four [STV-4526D](https://www.server-rack-online.com/stv-4526d/) units per feed ($3,688 each): 4 × 17.3 kW covers the 60 kW target at 208 V. Each feed requires 52 PDUs (40 compute and 12 network). Only the 12 network units per feed are priced ($44,256 per feed). All 40 compute units per feed remain outstanding (80 total), along with matched adapters. Pegatron’s 16 package units per feed are archived, not credited without written confirmation. The subtotal excludes 16 front-end switch cords from pricing. Do not apply the XDR two-pack rate to them. Storage installation, integration, configuration, freight and spares remain outside the subtotal.

## Historical baseline before Supermicro

The default migration fixture has 64 B300 nodes in eight 48U compute racks, plus NET-A, NET-B and NET-C. The **$40,281,358.20** active hardware subtotal is not a turnkey price or the Computacenter quote total. It combines matching Pegatron and Computacenter allocations before manual changes. Retain the AMAX alternative as history, not a second network charge.

## Decisions

Use the detail rows of Computacenter's *64 Node Cluster Options v1.2*, full network option. The summary and no-storage column are not additional orders. Workbook quantities bound what can be allocated; they do not set demand. Counts below describe the default fixture (4 TB requested per compute node), not live overrides.

| Equipment | Workbook | Required | Placed | Actively priced |
| --- | ---: | ---: | ---: | ---: |
| Q3400 fabric | 12 | 12 | 12 | 12 |
| SN5610 in-band and storage combined | 10 | 4 | 4 | 4 |
| SN2201 out-of-band | 10 | 10 | 10 | 10 |
| R7725 management | 6 | 6 | 6 | 6 |
| R7725 UFM | 2 | 2 | 2 | 2 |
| MSN4700 edge | 2 | 2 | 2 | 2 |
| FG-3000G firewall | 2 | 2 | 2 | 2 |
| VAST EBox | 12 | 8 | 8 | 8 |
| Console | 1 | 1 | 1 | 0 |
| Cabinets | 6 | 11 | 11 | 0 |

### Price evidence and open requirements

- **Extrapolated, not confirmed for 64:** Pegatron 260903/1227 (`scripts/bom-quotes/pegatron.mjs`) offers 384 systems and 48 racks/CDUs. Use 64 × $532,253 after warranty removal and eight × $74,782 for CDUs ($34,662,448). The remaining $5,618,910.20 is matched Computacenter hardware at detail rates. Confirmed means a source rate, not current availability or acceptance. Do not combine other Pegatron volumes, parallel OEM/third-party optic options, software or support.
- **Power:** `slots.ts` requires 52 PDUs per feed (8 × 5 + 3 × 4). Pegatron lists four per rack, split 16 A and 16 B across eight racks. These are package allocations, not separately priced or confirmed purchases: the rack charge is excluded. Do not subtract these units from the current sourcing gap. Computacenter detail rows 6–9 offer six cabinets, 12 PDUs and one console for **$75,000 together**. No standalone rates; neither prorate nor credit that alternative against the shortfall. All 11 cabinets and the console remain unpriced.
- **Local drives:** eight per node required versus six bundled Pegatron 3.84 TB U.2 drives: 512 − 384 = 128 unpriced. Management/UFM 3.2 TB E3.S drives (rows 19, 42) are not substitutes. Confirm drive capacity and compatibility before purchase.
- **Switch cords:** four Ethernet switches × four PSUs = 16 unpriced cords. Summary row 12 lists 40 (32 without storage), not a detail price. Detail row 64 prices 96 XDR two-packs; the allocation uses 96 individual fabric cords at half the pack rate. Do not transfer that rate to Ethernet.
- **Front-end and WAN:** detail rows 81–85 and 105–107 include priced options, not a validated endpoint schedule. Both lots are unpriced in the BOM; one lot is a placeholder, not one optic. Confirm port counts, speeds, breakout, reach, fiber lengths and provider handoff before assigning SKUs. Installation, freight, services and unspecified spares likewise have no inferred unit demand.
- **Storage:** 64 × 4 TB = 256 TB requested. The design places eight nodes (800 TB modeled); row 99 offers 12 EBoxes with nine 15.36 TB drives each at $118,146.81 per box. Allocate eight ($945,174.48), not the full 1 PB option. Raw media, modeled capacity and licensed usable TB are not interchangeable. Verify usable capacity, redundancy and minimum supported configuration.

The increase from $38,963,764.38 is **$1,317,593.82**. It comes solely from matching detail prices for four additional SN2201s, two UFM servers, two edge switches, two firewalls and eight EBoxes. Totals use source precision before rounding. No price was added for the console, the extra cabinet, additional PDUs or the $19,200 installation lot. Manual coverage can change the actual total. The original single-phase CORE migration at 0.97 MW receives only incremental allocations against existing sources; edited MW or nonstandard deployments require review.

## Physical and electrical validation

Each of eight compute racks models a 4U CDU at U01–04, eight 4U nodes at U05–36 and six 2U horizontal PDUs at U37–48, with four more PDUs at the rear. There is no vertical clearance. The 14.3 kW/node planning load exceeds the nominal 13.2 kW available from one redundant pair of 6.6 kW supplies (four supplies, 2+2). At 208 V, each PSU is rated at 6 kW, so one pair is rated at 12 kW, not 13.2 kW. PSU ratings do not establish actual draw. The BOM assumes ten cords per node (640 total), but the platform has four supplies. Have an electrical reviewer confirm cord quantities and feed connections rather than inferring them from the PSU count. Confirm failover, circuits, manifold placement, CDU compatibility and residual air cooling. Supermicro requires a complete rack and onsite service.

NET-A/B each retain U01–05 for blanking and U43–48 for patching. NET-C uses U01–04 for UFM, U05–08 for edge, U09–10 for firewalls, U11–14 for OOB, U15 for the console and U16–23 for EBoxes. This leaves U24–48 free. Across the three network racks, 97U of equipment plus 22U protected and 25U free account for all 144U. The model installs 800 TB usable against 256 TB requested, not the entire workbook storage option.

NET-C adds 23.0 kW of provisional equipment loads to 966.8 kW, for **989.8 kW IT** (0.99 MW rounded). Console draw is unknown and excluded, not assumed physically zero. The design retains independent A/B feeds, five PDUs per compute rack per feed and four per network rack per feed at 17.3 kW each, targeting 60 kW per network path.

Before approval, verify actual chassis heights, rails, depth, weight, rear PDU space, cable reach and bend clearance, floor loading, airflow and cooling. Confirm usable storage, shared OOB coverage, and whether redundant pairs may share one cabinet. Validate vendor peak loads including console and auxiliaries, plug and outlet counts, voltage, derating, branch protection, upstream capacity and full-load failover on either feed. A modeled U fit is not electrical or site sign-off.

## Reading exports

Phase overrides set demand. Pricing is independent of placement: only active, priced storage-node quantities in that phase count, including manual entries. JSON reports `quoted` only at full coverage; below that threshold it reports `unquoted`. The team PDF distinguishes partial coverage with a count. Public and non-team PDFs omit pricing status. Zero demand omits the requirement.

## Regression checks

Run from the repository root. The optional replay uses in-memory PostgreSQL, never `DATABASE_URL`.

```sh
node scripts/check-rack-costs.mjs
npm install --prefix /tmp/core-db-test @electric-sql/pglite@0.6.3
NODE_PATH=/tmp/core-db-test/node_modules node scripts/check-core-migration.mjs
```
