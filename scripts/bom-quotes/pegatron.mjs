/**
 * Pegatron's AS402-2A1-8H2 B300 DLC quotes: the same system, rack and
 * in-rack CDU, quoted at different volumes. Each scales to the phase's own
 * node count, and a rack and CDU for every 8 nodes, at the quoted unit
 * prices. Every section's `per` is what one of its line quantities is for,
 * and how many the quote buys.
 */
import { CLUSTER, LINK, line } from "./shared.mjs";

const usd = (v) => v.toLocaleString("en-US", { style: "currency", currency: "USD" });

/**
 * A Pegatron AS402 quote from what differs between them: its reference,
 * dates, file, notes, how many nodes and racks it buys and its per-unit
 * prices, warranty lines split out.
 */
function pegatronAs402({ nodes, racks, nodeSubtotalUsd, nodeWarrantyUsd, rackSubtotalUsd, rackWarrantyUsd, cduUsd, ...quote }) {
  return {
    vendor: "Pegatron",
    ...quote,
    sections: [
      {
        title: "AI Server (L6 or L7 Barebone)",
        manufacturer: "Pegatron",
        per: { quoted: nodes, phase: (n) => n },
        lines: [
          line("AS402-2A1-8H2", "AS402-2A1-8H2 4U 2-Socket Intel Xeon Processors, B300 (Ark)", 1, nodeSubtotalUsd - nodeWarrantyUsd, { gpu_node: 1 }, {
            notes: `Per-unit subtotal of ${usd(nodeSubtotalUsd)} less the warranty line below.`,
            url: LINK.pegatronAs402,
          }),
          line(null, "L6 barebone AS402-2A1-8H2 4U", 1, null, {}, { url: LINK.pegatronAs402 }),
          line(null, "GPU B300 DLC: GPU HGX B300 NVL8 PC", 1, null, { gpu_baseboard: 1 }, {
            mfr: "NVIDIA",
            url: "https://www.nvidia.com/en-us/data-center/hgx/",
          }),
          line(null, "Assembly and integration: AS402-2A1-8H2 4U (direct liquid cooling)", 1, null, { node_integration: 1 }),
          line("1.5meter", "Power cord (North America) C19 to C20, 1.5 meter, 16A, 14AWG", 10, null, { node_power_cord: 1 }),
          line(null, "Intel Xeon 6776P (64-core) 2.3GHz, Max Turbo 3.9GHz, 336M cache, TDP 350W", 2, null, { node_cpu: 1 }, {
            mfr: "Intel",
            url: "https://www.intel.com/content/www/us/en/products/sku/243691/intel-xeon-6776p-processor-336m-cache-2-30-ghz/specifications.html",
          }),
          line(null, "RDIMM DDR5 6400MT/s, 96GB", 32, null, { node_memory: 1 }),
          line(null, "SSD U.2: PCIe 4.0 U.2 7mm 960GB (1DWPD)", 2, null, { node_boot_drive: 1 }),
          line(null, "U.2 NVMe: PCIe 5.0 U.2 PM9D3a 3.84TB", 6, null, { node_nvme: 1 }, {
            mfr: "Samsung",
            url: "https://semiconductor.samsung.com/ssd/datacenter-ssd/pm9d3a/mzwl63t8hflt-00aw7-bw7/",
          }),
          line(null, "NVIDIA B3220 crypto disabled, PCIe 5.0 x16, QSFP112 2-port 200GbE", 2, null, { node_frontend_nic: 1 }, {
            mfr: "NVIDIA",
            url: LINK.bluefield3,
          }),
          line(null, "Trusted Platform Module (TPM) 2.0 TPM-SPI", 1, null),
          line("L6 3YR Parts", "Warranty: 3 years RTV (parts only, one way)", 1, nodeWarrantyUsd, { node_warranty: 1 }),
        ],
      },
      {
        title: "Rack",
        manufacturer: "Pegatron",
        per: { quoted: racks, phase: (n) => n / CLUSTER.density },
        lines: [
          line(null, '48U 19" rack', 1, rackSubtotalUsd - rackWarrantyUsd, { cabinet: 1 }, {
            notes: `Per-rack subtotal of ${usd(rackSubtotalUsd)} less the warranty line below.`,
          }),
          line(null, "PDU 24 socket (with IEC industrial plug adapter cable, 4m cord)", 4, null, { rack_pdu_a: 1, rack_pdu_b: 1 }, {
            split: true,
          }),
          line(null, "Rack manifold, left (5 gal)", 1, null, { manifold: 1 }),
          line(null, "Rack manifold, right (5 gal)", 1, null, { manifold: 1 }),
          line(null, "Leak detector (PDU)", 1, null, { leak_detection: 1 }),
          line(null, "Leak detection tray pan", 1, null),
          line(null, "Blanking panel", 8, null),
          line(null, "Rack and stack package, power cord labeling included", 1, null, { rack_integration: 1 }),
          line(null, "Wooden crate: rack packing material", 1, null),
          line("L6 3YR Parts", "Warranty: 3 years RTV (parts only, one way)", 1, rackWarrantyUsd, { rack_warranty: 1 }),
        ],
      },
      {
        title: "In rack CDU",
        manufacturer: "Pegatron",
        per: { quoted: racks, phase: (n) => n / CLUSTER.density },
        lines: [
          line("KC0150", "In-rack CDU", 1, cduUsd, { cdu: 1 }),
          line("Pega 3yrs DLC", "DLC 3 years onsite services warranty, parts and labor", 1, null, { rack_warranty: 1 }),
        ],
      },
    ],
  };
}

/** The 16-rack budgetary quote: 128 nodes, 16 racks and 16 CDUs. Chicago's. */
export const PEGATRON_260806 = pegatronAs402({
  seed_key: "pegatron-260806-1812",
  reference: "260806/1812",
  quoted_on: "2026-08-06",
  valid_until: "2026-08-13",
  quoted_total_usd: 71_078_418.56,
  file: "pegatron-(Zode) B300 DLC_Ark_48U InRack_bugetary quotation (1).pdf",
  notes:
    "Budgetary quotation for 128 AS402-2A1-8H2 B300 systems, 16 racks and 16 in-rack CDUs; the phase takes its own node count, and a rack and CDU for every 8 nodes, at the quoted unit prices. Quote expires 7 days from issue. Delivery to the USA.",
  nodes: 128,
  racks: 16,
  nodeSubtotalUsd: 541_519.02,
  nodeWarrantyUsd: 10_618.02,
  rackSubtotalUsd: 35_467,
  rackWarrantyUsd: 1_592.08,
  cduUsd: 74_782,
});

/** The 48-rack quote: 384 nodes, 48 racks and 48 CDUs. CORE's. */
export const PEGATRON_260903 = pegatronAs402({
  seed_key: "pegatron-260903-1227",
  reference: "260903/1227",
  quoted_on: "2026-09-03",
  valid_until: "2026-09-10",
  quoted_total_usd: 213_764_807.04,
  file: "(Zode) B300 DLC_Ark_ 48-InRack_quotation_26Y0903.pdf",
  notes:
    "Quotation for 384 AS402-2A1-8H2 B300 systems, 48 racks and 48 in-rack CDUs, 8 nodes to a rack; the phase takes its own node count, and a rack and CDU for every 8 nodes, at the quoted unit prices. USD, ex works Taiwan, tax excluded; 30% down, 70% before shipment; 12-16 week lead time. Quote expires 7 days from issue. Delivery to the USA.",
  nodes: 384,
  racks: 48,
  nodeSubtotalUsd: 542_898.06,
  nodeWarrantyUsd: 10_645.06,
  rackSubtotalUsd: 35_467,
  rackWarrantyUsd: 1_592.08,
  cduUsd: 74_782,
});
