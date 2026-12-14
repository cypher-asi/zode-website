# CORE 64: quote coverage and physical fit

The default migration fixture has 64 B300 nodes in eight 48U compute racks, plus NET-A and NET-B. The **$38,963,764.38** active hardware subtotal is not a turnkey price or the Computacenter quote total. It combines matching Pegatron and Computacenter allocations before manual changes. Retain the AMAX alternative as history, not a second network charge.

## Decisions

Use the detail rows of Computacenter's *64 Node Cluster Options v1.2*, full network option. The summary and no-storage column are not additional orders. Workbook quantities bound what can be allocated; they do not set demand. Counts below describe the default fixture (4 TB requested per compute node), not live overrides.

| Equipment | Workbook | Required | Placed | Actively priced |
| --- | ---: | ---: | ---: | ---: |
| Q3400 fabric | 12 | 12 | 12 | 12 |
| SN5610 in-band and storage combined | 10 | 4 | 4 | 4 |
| SN2201 out-of-band | 10 | 10 | 6 | 6 |
| R7725 management | 6 | 6 | 6 | 6 |
| R7725 UFM | 2 | 2 | 0 | 0 |
| MSN4700 edge | 2 | 2 | 0 | 0 |
| FG-3000G firewall | 2 | 2 | 0 | 0 |
| VAST EBox | 12 | 8 | 0 | 0 |
| Console | 1 | 1 | 0 | 0 |
| Cabinets | 6 | 10 | 10 | 0 |

The $75,000 bundle covers six cabinets, 12 PDUs and a console. There is no standalone cabinet rate. Neither the bundle nor extrapolated unit prices cover this layout. The PDU slots still have gaps of 28 per feed. Other gaps include 128 NVMe units, 16 Ethernet switch cords, front-end and WAN optics, services, freight and spares. Software and support are excluded.

NET-A/B have 96U combined. Patching and reserve use 22U, leaving 74U for 97U of equipment. The **23U shortfall** is four SN2201s (4U), two UFM servers (4U), two edge devices (4U), two firewalls (2U), eight EBoxes (8U) and one console (1U). Unplaced equipment consumes no modeled rack power; 966.8 kW covers only placed equipment. Storage demand is 256 TB, with 0 TB installed. Resolve placement and obtain matching prices before treating this as a complete procurement budget.

## Reading exports

Phase overrides set demand. Pricing is independent of placement: only active, priced storage-node quantities in that phase count, including manual entries. JSON reports `quoted` only at full coverage; below that threshold it reports `unquoted`. The team PDF distinguishes partial coverage with a count. Public and non-team PDFs omit pricing status. Zero demand omits the requirement.

## Regression checks

Run from the repository root. The optional replay uses in-memory PostgreSQL, never `DATABASE_URL`.

```sh
node scripts/check-rack-costs.mjs
npm install --prefix /tmp/core-db-test @electric-sql/pglite@0.6.3
NODE_PATH=/tmp/core-db-test/node_modules node scripts/check-core-migration.mjs
```
