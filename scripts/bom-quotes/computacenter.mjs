/**
 * Computacenter's 64-node cluster network, management, storage and services
 * quote. Chicago's. `resizesFabric`: its GPU fabric lines (switches, their
 * cords and support, transceivers, fiber, UFM) take what the phase's fabric
 * needs; the rest is taken as quoted.
 */
import { LINK, line } from "./shared.mjs";

/** The quote's "Nvidia compatible" third-party optics and fiber. */
const EO = "Third party (NVIDIA compatible)";

const EO_DUPLICATE = (pn, lead) =>
  `Third-party duplicate of ${pn}, quoted for 4-6 week delivery against ${lead} for the NVIDIA part. Swap it in if lead time matters.`;

/** Computacenter quotes a 64-node cluster's network, management, storage and services; the phase takes them as quoted, its GPU fabric aside. */
export const COMPUTACENTER_64 = {
  seed_key: "computacenter-64-node-v1.2",
  vendor: "Computacenter",
  reference: "ZODE 64 Node Cluster Options v1.2",
  quoted_on: null,
  valid_until: null,
  resizesFabric: true,
  quoted_total_usd: 11_870_660.51,
  file: "computa-center-ZODE_64 Node Cluster Options v1.2.xlsx",
  notes:
    "64 Node Full Network: InfiniBand fabric, Ethernet, management, VAST storage (1PB), firewalls, spares, professional services and freight. Integrated at Computacenter's integration center and trucked to the colo. Sized for 64 nodes; a larger phase's BOM takes the GPU fabric it needs at these unit prices and the rest as quoted.",
  sections: [
    {
      title: "Network, Management Nodes, Storage Racks & PDUs, OOB",
      manufacturer: "Vertiv",
      lines: [
        line("VP7N60AC", "rPDU, Switched Outlet Level Monitoring EC, 60A, 208V Delta, 17.2kW, Vertical, (48) Combination C13/C19, 10ft / 3m power cord with 3P+E (IP67), Black Powder Coat", 12, null, { rack_pdu_a: 1, rack_pdu_b: 1 }, {
          notes: "Networking and storage racks.",
          split: true,
          url: "https://www.geistglobal.com/power-distribution-unit/VP7N60AC",
        }),
        line("VR3357", "Vertiv VR Rack - 48U Server Rack Enclosure, 800x1200mm, 19-inch Cabinet (VR3357) - 2265x800x1200mm (HxWxD), 77% perforated doors, Side", 6, null, { cabinet: 1 }, {
          url: "https://www.vertiv.com/en-us/products-catalog/facilities-enclosures-and-racks/racks-and-containment/VR3357/",
        }),
        line("OM2232-L", "32 SERIAL PT64GBSSD DOCKER SPT 1GBE SFP4G LTEDUAL ACC14 PWR CRD, 3-YR Foundation Support", 1, null, { console_server: 1 }, {
          mfr: "Opengear",
          url: "https://opengear.com/products/om2200-operations-manager/",
        }),
        line(null, "Section subtotal: PDUs, racks and console server above", 1, 75_000, {}, {
          mfr: null,
          notes: "The quote prices this section as a $75,000 subtotal, its unit prices TBD.",
        }),
      ],
    },
    {
      title: "CPU Compute",
      manufacturer: "Dell",
      url: LINK.r7725,
      lines: [
        line("210-BNMV", "PowerEdge R7725 Server (control plane)", 6, 53_038.312533333316, { mgmt_server: 1 }, { lead: "90 Days" }),
        line("321-BLDM", "Chassis with up to 8 E3.S NVMe Direct Drives", 6, null),
        line("338-CRRV", "AMD EPYC 9255 3.20GHz, 24C/48T, 128 Cache (200W) DDR5-6400", 6, null, {}, { url: LINK.epyc9255 }),
        line("338-CRRV, 379-BDCO", "AMD EPYC 9255 3.20GHz, 24C/48T, 128 Cache (200W) DDR5-6400", 6, null, {}, { url: LINK.epyc9255 }),
        line("370-BCCX", "6400MT/s RDIMMs", 6, null),
        line("370-BCCZ", "64GB RDIMM, 6400MT/s, Dual Rank", 48, null),
        line("780-BCDO", "C30, No RAID for NVME chassis", 6, null),
        line("345-BKFS", "3.2TB Data Center NVMe Mixed Use AG Drive E3s Gen5 with carrier", 12, null),
        line("800-BBDM", "UEFI BIOS Boot Mode with GPT Partition", 6, null),
        line("384-BDTQ", "PowerEdge 2U High Performance Platinum Fan", 6, null),
        line("450-BCWT", "Dual, Fully Redundant (1+1), Hot-Plug MHS Power Supply, 1500W MM, Titanium", 6, null),
        line("492-BBDG", "C13 to C14, PDU Style, 12 AMP, 13 Feet (4m) Power Cord, North America", 12, null),
        line("330-BCYK", "Riser Config 4, 2 x16 LP Slots (Gen5), 2 x16 DW Slots (Gen5), 2nd OCP", 6, null),
        line("329-BLHX", "PowerEdge R7725 Motherboard V2 - non PE", 6, null),
        line("540-BFPX", "Broadcom 57412 Dual Port 10GbE BASE-T Adapter, OCP 3.0 NIC +Sec", 6, null),
        line("470-BCHM", "1 OCP - 1 Rear Blank, No Cable", 6, null),
        line("352-BBCQ", "Partner DPU, NVIDIA BlueField-3 Dual Port 200GbE/NDR200 PCIe Full Height", 6, null, {}, { url: LINK.bluefield3 }),
        line("403-BDMC", "BOSS-N1 controller card + with 2 M.2 960GB (RAID 1) (22x80) Rear", 6, null),
        line("634-CSHS, 634-CSHT, 634-CSHV", "iDRAC10, Datacenter 17G", 6, null),
        line("379-BFXS, 634-CZRP", "Dell Connectivity Client - Enabled 17G", 6, null),
        line("770-BECC", "ReadyRails Sliding Rails Without Cable Management Arm", 6, null),
        line("865-BBMY", "ProSupport and Next Business Day Onsite Service, 36 Month(s)", 6, 3_182.9354666666654, { server_support: 1 }, {
          url: LINK.prosupport,
        }),
        line("210-BNMV", "PowerEdge R7725 Server (UFM appliance)", 2, 37_953.76079777778, { fabric_manager: 1 }, { lead: "90 Days" }),
        line("321-BLDM", "Chassis with up to 8 E3.S NVMe Direct Drives", 2, null),
        line("338-CRCJ", "AMD EPYC 9135 3.65GHz, 16C/32T, 64 Cache (200W) DDR5-6400", 2, null, {}, { url: LINK.epyc9135 }),
        line("338-CRCJ, 379-BDCO", "AMD EPYC 9135 3.65GHz, 16C/32T, 64 Cache (200W) DDR5-6400", 2, null, {}, { url: LINK.epyc9135 }),
        line("370-BCCX", "6400MT/s RDIMMs", 2, null),
        line("370-BCCZ", "64GB RDIMM, 6400MT/s, Dual Rank", 8, null),
        line("780-BCDO", "C30, No RAID for NVME chassis", 2, null),
        line("345-BKFS", "3.2TB Data Center NVMe Mixed Use AG Drive E3s Gen5 with carrier", 4, null),
        line("800-BBDM", "UEFI BIOS Boot Mode with GPT Partition", 2, null),
        line("384-BDTQ", "PowerEdge 2U High Performance Platinum Fan", 2, null),
        line("450-BCWT", "Dual, Fully Redundant (1+1), Hot-Plug MHS Power Supply, 1500W MM, Titanium", 2, null),
        line("492-BBDI", "C13 to C14, PDU Style, 12 AMP, 6.5 Feet (2m) Power Cord, North America", 4, null),
        line("330-BCYK", "Riser Config 4, 2 x16 LP Slots (Gen5), 2 x16 DW Slots (Gen5), 2nd OCP", 2, null),
        line("329-BLHX", "PowerEdge R7725 Motherboard V2 - non PE", 2, null),
        line("540-BFPX", "Broadcom 57412 Dual Port 10GbE BASE-T Adapter, OCP 3.0 NIC +Sec", 2, null),
        line("540-BFKF", "Nvidia ConnectX-7 Single Port NDR VPI/400GbE OSFP-RHS Adapter, No Crypto, PCIe Full Height +Sec", 4, null, {}, {
          url: "https://networking-docs.nvidia.com/connectx7hw/specifications",
        }),
        line("403-BDMC", "BOSS-N1 controller card + with 2 M.2 960GB (RAID 1) (22x80) Rear", 2, null),
        line("634-CSHS, 634-CSHT, 634-CSHV", "iDRAC10, Datacenter 17G", 2, null),
        line("379-BFXS, 634-CZRP", "Dell Connectivity Client - Enabled 17G", 2, null),
        line("770-BECC", "ReadyRails Sliding Rails Without Cable Management Arm", 2, null),
        line("865-BBMY", "ProSupport and Next Business Day Onsite Service, 36 Month(s)", 2, 2_277.6805888888885, { server_support: 1 }, {
          url: LINK.prosupport,
        }),
        line("797-XUFETA+P2CMI36", "NVIDIA Unified Fabric Manager (UFM) Enterprise + Business Standard - Subscription - Up to 1000 InfiniBand Adapters (HCAs) - 3 Year", 516, 137.65333333333334, { fabric_manager_license: 1 }, {
          mfr: "NVIDIA",
          notes: "512 GPUs and 4 UFM adapters.",
          url: "https://www.nvidia.com/en-us/networking/infiniband/ufm/",
        }),
        line("797-XNMX1K+P2CMI36", "SVCS NMX SUBSCRIPTION SW W/BUS STAND (PER MANAGED GPU) 3 YR", 516, 137.48888888888888, {}, {
          mfr: "NVIDIA",
          url: "https://networking-docs.nvidia.com/nmxm/8513000",
          excluded:
            "NMX manages NVLink switch trays, which only NVL72 racks have; HGX B300 nodes keep NVLink inside each node, so there's nothing for it to manage.",
        }),
        line("UPGR-CUM-NETQ2-SUB-10G-3YR", "NetQ On-Prem 10G or greater switch SW subscription with Business Standard support, 3Y", 12, 1_481.4833333333333, { switch_monitoring_license: 1 }, { mfr: "NVIDIA", url: LINK.netq }),
        line("UPGR-CUM-NETQ2-SUB-1G-3YR", "NetQ On-Prem 1G or greater switch SW subscription with Business Standard support, 3Y", 10, 1_481.4833333333333, { switch_monitoring_license: 1 }, { mfr: "NVIDIA", url: LINK.netq }),
      ],
    },
    {
      title: "Networking Switches",
      manufacturer: "NVIDIA",
      lines: [
        line("Q3400-RA (920-9B36F-00RX-8S0)", "NVDA Q3400-RA, 4U, 144 port via 72 OSFP224 ports, 8 AC, Managed C2P (I/P) Airflow", 12, 96_716.36956521738, { fabric_switch: 1 }, {
          lead: "20-24 Weeks",
          notes: "4 spine and 8 leaf.",
          url: "https://networking-docs.nvidia.com/xdrswitcheshw/specifications",
        }),
        line("930-9BPWA-00NA-000", "NVDA, XDR, Pwr Cord 15A C14 to C15 UL (2pack)", 96, 28.456521739130434, { fabric_switch_power_cord: 1 }),
        line("790-SX4NNZ+P2CMI36", "NVIDIA ENTBSNSSTDSPTSRVCSNBD SVCS ON-SITE CE Q3400-RA AIR COOLED 3 YR", 12, 28_048.032608695648, { fabric_switch_support: 1 }, { url: LINK.nvidiaSupport }),
        line("SN5610 / 920-9N42F-00RI-3C1", "NVDA SN5610 2U 64xOSFP112, 4AC PSU, C2P (I/P) Airflow, w/ Cumulus", 10, 54_806.510869565216, { storage_switch: 1 }, {
          lead: "30-34 Weeks",
          url: "https://networking-docs.nvidia.com/sn5000hw/ordering-information",
          notes: "TAN consolidated switches. The quote's summary sheet lists 40 power cords for them that its detail doesn't price.",
        }),
        line("781-S56NNZ+P2CMI36", "ENT BUS STD SUP SVCS SN5600 SVCS CL 3 YEARS", 10, 7_672.434782608696, { storage_switch_support: 1 }, { url: LINK.nvidiaSupport }),
        line("MSN4700-WS2RC", "MSN4700-WS2RC border leaf switch", 2, 28_239.934782608696, { edge_router: 1 }, {
          lead: "16-20 Weeks",
          url: "https://networking-docs.nvidia.com/sn4000hw/ordering-information",
        }),
        line("781-C47NNZ+P2CMI36", "ENT BUS STD SUP SVCS MSN4700 SVCS CL 3 YEARS", 2, 10_449.065217391304, { edge_support: 1 }, { url: LINK.nvidiaSupport }),
        line("MSN2201-CB2RC", "NVDA SN2201 48x1GBaseT, 1U, 2AC PSU, C2P (P/I) Airflow, w/ Cumulus", 10, 2_450.4891304347825, { oob_switch: 1 }, {
          lead: "16-20 Weeks",
          url: "https://networking-docs.nvidia.com/sn2201hw/ordering-information",
        }),
        line("781-S23N0Z+C2PMI36", "3YR TECH SUP AND WARRANTY BUS SVCS STD FOR SN2201-CL SERIES SWITCH", 10, 857.925, { oob_switch_support: 1 }, { url: LINK.nvidiaSupport }),
      ],
    },
    {
      title: "InfiniBand / Ethernet Optics & Cables",
      manufacturer: "NVIDIA",
      lines: [
        line("MMS4A00-XM", "NVDA twin port, 1.6Tbps, 2x800 XDR, OSFP, 2xMPO12, 1310 SMF, up to 500m, 2xDR4 finned, IHS", 832, 2_257, { switch_transceiver: 1 }, {
          lead: "30-24 weeks",
          url: "https://networking-docs.nvidia.com/9iahx00xmosfptcvr1600/",
        }),
        line("MMS4A20-XM800", "NVDA, single port 800Gbps XDR, OSFP, MPO12, 1310nm SMF, DR4, up to 500m, flat top", 512, 1_593.445652173913, { node_transceiver: 1 }, {
          lead: "30-34 Weeks",
          url: "https://networking-docs.nvidia.com/9iat0mosfp800sprhs",
        }),
        line("MMS4X00-NM", "NVIDIA twin port transceiver, 800Gb/s 2x400Gb/s Twin-port OSFP, 2xDR4 SMF, up to 500m, finned", 4, 1_625.7391304347825, {}, {
          lead: "20-26 Weeks",
          url: "https://networking-docs.nvidia.com/mms4x00nm800g500m/",
        }),
        line("MMS4X00-NS400", "NVIDIA Single port transceiver, 400Gbps, NDR, OSFP, MPO, 1310nm SMF, up to 500m, flat top", 4, 952.8913043478261, {}, {
          lead: "20-26 Weeks",
          url: "https://networking-docs.nvidia.com/mms4x00ns400/",
        }),
        line("MMS4A00-XM-EO", "1600Gbps, 2xDR4, Twin-port OSFP, 2xMPO, 1310nm Single Mode (500m) Transceiver - Nvidia Compatible", 832, 1_361.111111111111, {}, {
          lead: "4-6 weeks",
          mfr: EO,
          excluded: EO_DUPLICATE("MMS4A00-XM", "30-34 weeks"),
        }),
        line("MMS4A20-XM800-EO", "800Gbps, DR4 Single-port OSFP, MPO, 1310nm Single Mode, RHS (500m) Transceiver - Nvidia Compatible", 512, 1_086.6666666666667, {}, {
          lead: "4-6 weeks",
          mfr: EO,
          excluded: EO_DUPLICATE("MMS4A20-XM800", "30-34 weeks"),
        }),
        line("MMS4X00-NM-T-EO", "800Gbps Twin-port OSFP 2x400Gb/s Ethernet Single Mode 2xDR4 500m - Nvidia Compatible", 216, 558.8235294117648, { frontend_optics: 1 }, { lead: "4-6 weeks", mfr: EO }),
        line("MMS1X00-NS400-T-EO", "400GBase-DR4 QSFP112 Transceiver (SMF, 100m, MPO-12 APC) Nvidia Compatible", 164, 464.7058823529412, { frontend_optics: 1 }, { lead: "4-6 weeks", mfr: EO }),
        line("MMS1V00-WM-EO", "NVIDIA 400G QDFP-DD DR4 SMF optical transceiver - Nvidia Compatible", 12, 481.25, { frontend_optics: 1 }, { lead: "4-6 weeks", mfr: EO }),
        line("MMS1V70-CM-EO", "100GBase-DR QSFP28 Single Lambda Transceiver (SMF, 1310nm, 500m, LC, DOM, with FEC) Mellanox Compatible", 20, 170.58823529411765, { wan_optics: 1 }, { lead: "4-6 weeks", mfr: EO }),
        line("MMA1L10-CR-EO", "Mellanox optical module, 100GbE, 100Gb/s, QSFP28, LC-LC, 1310nm, LR4, up to 10km", 4, 285, { wan_optics: 1 }, { lead: "4-6 weeks", mfr: EO }),
        line("MFP7E30-N010-EO", "MPO12 APC to MPO12 APC Singlemode Passive Fiber Cable, 10m", 398, 32.5, { fabric_fiber: 1 }, { lead: "4-6 weeks", mfr: EO }),
        line("MFP7E30-N020-EO", "MPO12 APC to MPO12 APC Singlemode Passive Fiber Cable, 20m", 776, 40, { fabric_fiber: 1 }, { lead: "4-6 weeks", mfr: EO }),
        line("MFP7E30-N030-EO", "MPO12 APC to MPO12 APC Singlemode Passive Fiber Cable, 30m", 312, 52.5, { fabric_fiber: 1 }, { lead: "4-6 weeks", mfr: EO }),
        line("MFP7E40-N010-EO", "MPO12 APC to 2x MPO12 APC Singlemode Passive Fiber Splitter Cable, 10m", 10, 36.25, { frontend_optics: 1 }, { lead: "4-6 weeks", mfr: EO }),
        line("MFP7E40-N020-EO", "MPO12 APC to 2x MPO12 APC Singlemode Passive Fiber Splitter Cable, 20m", 10, 48.75, { frontend_optics: 1 }, { lead: "4-6 weeks", mfr: EO }),
        line("EO-MPO(F)4LCSDY-20M", "MTP-F to 4xLC Duplex Single Mode OS2 Breakout Cable - 20M", 4, 52.5, { wan_optics: 1 }, { lead: "4-6 weeks", mfr: EO }),
        line("EO-MPO(F)4LCSDY-50M", "MTP-F to 4xLC Duplex Single Mode OS2 Breakout Cable - 50M", 4, 72.5, { wan_optics: 1 }, { lead: "4-6 weeks", mfr: EO }),
      ],
    },
    {
      title: "VAST SW & SMC Ebox Storage 1PB",
      manufacturer: "VAST Data",
      lines: [
        line("SW-U-1", "VAST capacity: 1TB Useable 1-Month Gemini Services Term", 1206, 389.27, { storage_software: 1 }, { url: LINK.vast }),
        line("SW-CORE-1", "VAST cores: Single CPU Core 1-Month Gemini Services Term (768 licensable CPU cores in scope)", 768, 669.6, { storage_software: 1 }, { url: LINK.vast }),
        line("INSTALL", "VAST Data Installation Services", 1, 19_200, { storage_install: 1 }),
        line("AS -1115HS-TNR-OTO-1", "SMC 138 Ebox Nodes / 64 Core - 9 x 15.36TB Drives", 12, 118_146.81, { storage_node: 1 }, {
          lead: "90 Days",
          mfr: "Supermicro",
          url: "https://www.supermicro.com/en/products/system/hyper/1u/as-1115hs-tnr",
        }),
      ],
    },
    {
      title: "Firewalls (Fortinet 3000G HA)",
      manufacturer: "Fortinet",
      lines: [
        line("FG-3000G", "FORTIGATE-3000G 6 X 100GE QSFP28 SLOTS 16 X 10GE SFP+/25GE", 2, 115_115, { firewall: 1 }, {
          lead: "60 Days",
          url: "https://docs.fortinet.com/document/fortigate/hardware/fortigate-3000g-series-qsg",
        }),
        line("FC-10-G3K0G-247-02-36", "FORTIGATE-3000G 3YR FORTICARE PREMIUM SUPPORT", 2, 72_800, { firewall_support: 1 }, {
          url: "https://www.fortinet.com/content/dam/fortinet/assets/solution-guides/sb-forticare-technical-support-and-rma-services.pdf",
        }),
        line("FN-TRAN-QSFP28-DR", "100GE QSFP28 TRANSCEIVERS", 4, 1_808.04, { wan_optics: 1 }, { url: LINK.fortinetOptics }),
        line("FN-TRAN-QSFP+LR", "FN-CABLE-QSFP28-1", 2, 1_218.8444444444444, { wan_optics: 1 }, {
          notes: "The quote's description repeats the next line's part number.",
          url: LINK.fortinetOptics,
        }),
        line("FN-CABLE-QSFP28-1", "4 x 25G SFP28 Passive Direct Attach Copper Breakout Cable", 2, 112, { wan_optics: 1 }, { url: LINK.fortinetOptics }),
      ],
    },
    {
      title: "Spares",
      lines: [line(null, "Spares", 1, 225_000, { spares: 1 }, { notes: "Allowance; the quote lists the price as TBD.", mfr: null })],
    },
    {
      title: "Professional Services",
      manufacturer: "Computacenter",
      lines: [
        line("CC-PS", "Integration Center & Field Engineering Services: Deploy, Cabling, Implementation", 1, 850_000, { integration_services: 1 }),
        line("CC-PS", "Configuration Services", 1, 300_000, { configuration_services: 1 }),
      ],
    },
    {
      title: "Freight",
      manufacturer: "Computacenter",
      lines: [
        line("Freight", "Inbound shipping to the CC Integration Center for items purchased from Computacenter", 1, 5_000, { freight: 1 }),
        line("Freight", "Dedicated truck from CC-IC to Zode colo", 8, 15_000, { freight: 1 }),
      ],
    },
  ],
};
