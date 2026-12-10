/**
 * AMAX quotation 730240: two "AMAX Cluster" units of third-party networking
 * at $2,460,199.00 each, its 29 component lines priced inside them at $0.
 * CORE's.
 *
 * The component quantities are for both units together: the per-unit lines
 * (warranty-void label, NVIDIA deal registration) are 2, and every quantity
 * halves cleanly. One unit is one 32-node B300 scalable unit's network:
 * 6 XDR switches (4 leaf and 2 spine for 256 GPUs, non-blocking) with 8
 * power cords each, 260 node-side 800G optics (256 and 4 spares) and 388
 * switch-side 1.6T twin-port optics (384 and 4 spares). So a phase takes a
 * unit per 32 nodes, and the lines below are one unit's quantities.
 */
import { LINK, line } from "./shared.mjs";

/** Why a component fills no slot of the BOM, which still carries it inside the unit's price. */
const INSIDE = (why) => `Priced inside the AMAX Cluster unit; ${why}`;

export const AMAX_730240 = {
  seed_key: "amax-730240",
  vendor: "AMAX",
  reference: "730240",
  quoted_on: "2026-08-10",
  valid_until: "2026-08-17",
  quoted_total_usd: 4_920_398,
  file: "amax - 3rd Party (1).pdf",
  notes:
    "Third Party Networking: 2 AMAX Cluster units at $2,460,199.00 each (control no. 6079782); the quote's component quantities are for both units, so each unit is one 32-node scalable unit's network and the phase takes one per 32 nodes. USD, FOB Fremont, CA; tax and shipping TBD; NCNR, payment before processing. Valid one week, subject to NVIDIA deal registration approval and to tariff, memory and SSD price changes.",
  sections: [
    {
      title: "Third Party Networking",
      manufacturer: null,
      per: { quoted: 2, phase: (nodes) => nodes / 32 },
      lines: [
        line("0577100", "AMAX Cluster", 1, 2_460_199, {}, {
          mfr: "AMAX",
          notes:
            "One 32-node unit's networking, every component below included; the quote lists the components at $0 against both units.",
          url: "https://www.amax.com",
        }),
        line("6027012", "6FT Power Cord C14-C15 15amp14AWG UL SJT 250V, Black", 48, null, { fabric_switch_power_cord: 1 }),
        line("3011400", "XDR InfiniBand Switch 4U, 144 XDR Ports over 72 OSFP Cages", 6, null, { fabric_switch: 1 }, {
          mfr: "NVIDIA",
          notes: "NVIDIA Quantum-X800 Q3400 class; 4 leaf and 2 spine for 256 GPUs. The quote gives AMAX's SKU only.",
          url: LINK.xdrSwitch,
        }),
        line("3019821", "1.6T 2xDR4/DR8 OSFP224 PAM4 Transceiver", 388, null, { switch_transceiver: 1 }, {
          notes: "384 for the leaf and spine ports and 4 spares.",
        }),
        line("3019826", "Transceiver 800G OSFP224 4x200G-PAM4", 260, null, { node_transceiver: 1 }, {
          notes: "256 for the GPUs' fabric ports and 4 spares.",
        }),
        line("3019818", "800 G DR4 OSFP224 4x200G-PAM4 Transceiver", 532, null, {}, {
          notes: INSIDE("the quote doesn't say where these go beyond the GPU fabric's optics above. Confirm with AMAX."),
        }),
        line("3011401", "800GbE 2U Open Ethernet switch", 1, null, { storage_switch: 1 }, { mfr: "NVIDIA" }),
        line("3011379", "Passive Copper Cable IB 2 Port NDR 800Gb OSFP Flay Top 0.5M", 4, null, {}, {
          notes: INSIDE("short switch-to-switch links."),
        }),
        line("3019856", "800GBASE-2xSR4 OSFP Optical Transceiver", 104, null, { frontend_optics: 1 }),
        line("3019851", "Passive fiber cable, MMF, MPO12 APC to MPO12 APC, 20m", 208, null, { frontend_optics: 1 }),
        line("3019864", "400GBASE-SR4 QSFP-DD Optical Transceiver", 80, null, { frontend_optics: 1 }),
        line("3019856", "800GBASE-2xSR4 OSFP Optical Transceiver", 8, null, { frontend_optics: 1 }),
        line("3011391", "1U 100GbE switch w/ Cumul us Linux 4xQSFP28 48xRJ45", 2, null, { oob_switch: 1 }, {
          mfr: "NVIDIA",
          url: LINK.sn2201,
        }),
        line("3019866", "10M MPO-8 APC to 4x LC Duplex OS2 Breakout Cable", 8, null, { wan_optics: 1 }),
        line("3019865", "100GBASE-DR QSFP28 Optical Transceiver", 18, null, { wan_optics: 1 }),
        line("3019858", "Transceiver 800Gbps 2x NDR", 8, null, {}, { notes: INSIDE("NDR links, likely to the fabric manager.") }),
        line("3019859", "400GBASE OSFP 4x100G PAM4 SMF DOM MPO-12/APC Transceiver", 4, null, { wan_optics: 1 }),
        line("3019864", "400GBASE-SR4 QSFP-DD Optical Transceiver", 14, null, { frontend_optics: 1 }),
        line("3018012", "0.5m (2ft) 200G QSFP56 Passive Direct Attach Copper Twinax Cable", 2, null, { wan_optics: 1 }),
        line("0180311", "2U enterprise next-gen firewall and network security appliance", 1, null, { firewall: 1 }, {
          notes: "One of the HA pair the configuration needs; the quote has one per unit.",
        }),
        line("6029035", "Slim Cat6A Patch Cable 28AWG Snagless (Blue)", 96, null, {}, { notes: INSIDE("copper patching.") }),
        line("6029037", "Slim Cat6A Patch Cable 28AWG Snagless (Orange)", 48, null, {}, { notes: INSIDE("copper patching.") }),
        line("6029038", "Slim Cat6A Patch Cable 28AWG Snagless (Red)", 48, null, {}, { notes: INSIDE("copper patching.") }),
        line("6029035", "Slim Cat6A Patch Cable 28AWG Snagless (Blue)", 48, null, {}, { notes: INSIDE("copper patching.") }),
        line("0100034", "LABEL, WARRANTY VOID STICKER", 1, null),
        line("MISC015", "Deal Registration approved by Nvidia prior to order acceptance", 1, null, {}, {
          notes: "The quote holds only once NVIDIA approves the deal registration.",
        }),
        line("303018Q", "ENT Bus Standard Support Services, 3 yrs", 2, null, { oob_switch_support: 1 }, {
          mfr: "NVIDIA",
          url: LINK.nvidiaSupport,
          notes: "One for each 1U out-of-band switch.",
        }),
        line("8260083", "NVIDIA Enterprise Business Standard Support Services, 3 years", 6, null, { fabric_switch_support: 1 }, {
          mfr: "NVIDIA",
          url: LINK.nvidiaSupport,
          notes: "One for each XDR switch.",
        }),
        line("8260042", "Enterprise Business Standard Support Service, 3 Years", 1, null, { storage_switch_support: 1 }, {
          mfr: "NVIDIA",
          url: LINK.nvidiaSupport,
          notes: "For the 800GbE switch.",
        }),
        line("303017I", "NVIDIA EXTENDED WARRANTY FOR COPPER CABLES, 3 YEARS", 4, null, {}, {
          mfr: "NVIDIA",
          notes: INSIDE("covers the NDR copper cables."),
        }),
      ],
    },
  ],
};
