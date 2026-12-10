/**
 * What every quote definition under scripts/bom-quotes/ builds on: the
 * cluster the B300 quotes price, the `line` helper and the links several
 * quotes share. Read by scripts/import-bom.mjs.
 */

/**
 * The phase's cluster as the quotes price it: B300 nodes 8 to a
 * liquid-cooled 48U rack on a non-blocking InfiniBand fabric, with about
 * 4 TB of shared storage a node (Computacenter's 1 PB VAST for 256).
 */
export const CLUSTER = {
  platform: "b300",
  density: 8,
  fabric: "infiniband",
  oversubscription: 1,
  rackU: 48,
  rowLength: 12,
  storagePerNode: 4,
};

/**
 * `[partNumber, description, quantity, unitUsd, fills, extra]`. `fills` maps
 * slot ids to the slot units each item covers; `extra` sets `lead`, `notes`,
 * `mfr` (the manufacturer, when it isn't the section's), `url` (its page on
 * the web, when it isn't the section's), `split` (the items divide between
 * the slots they fill in those proportions, like PDUs between a cabinet's A
 * and B feeds, rather than each covering them all) or `excluded` (why the BOM
 * leaves it out). A null `unitUsd` is priced inside another line.
 */
export const line = (partNumber, description, quantity, unitUsd, fills = {}, extra = {}) => ({
  partNumber,
  description,
  quantity,
  unitUsd: unitUsd === null ? null : Math.round(unitUsd * 1e6) / 1e6,
  fills: extra.excluded ? {} : fills,
  ...extra,
});

/** Makers' product pages and datasheets, for the items more than one line links to. */
export const LINK = {
  // Pegatron has no page for the AS402-2A1-8H2; the AS402-2T1-8H2 is the same Xeon 6 HGX B300 system.
  pegatronAs402: "https://svr.pegatroncorp.com/products/server/ai-gpu-server/as402-2t1-8h2",
  bluefield3: "https://networking-docs.nvidia.com/bf3dpu/",
  r7725: "https://www.dell.com/en-us/shop/ipovw/poweredge-r7725",
  epyc9255: "https://www.amd.com/en/products/processors/server/epyc/9005-series/amd-epyc-9255.html",
  epyc9135: "https://www.amd.com/en/products/processors/server/epyc/9005-series/amd-epyc-9135.html",
  prosupport: "https://www.dell.com/en-us/lp/prosupport-infrastructure-suite",
  netq: "https://www.nvidia.com/en-us/networking/ethernet-switching/netq/",
  nvidiaSupport: "https://www.nvidia.com/en-us/support/enterprise/networking/",
  vast: "https://www.vastdata.com/platform/ai-os",
  fortinetOptics: "https://www.fortinet.com/content/dam/fortinet/assets/data-sheets/Fortinet_Transceivers.pdf",
  xdrSwitch: "https://networking-docs.nvidia.com/xdrswitcheshw/specifications",
  sn2201: "https://networking-docs.nvidia.com/sn2201hw/ordering-information",
};
