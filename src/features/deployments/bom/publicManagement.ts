import type { BomLine, QuoteItem } from "./types";

// Reviewed control-plane bundle in scripts/bom-quotes/computacenter.mjs.
// The UFM appliance has the same chassis SKU, but different CPUs, RAM and NICs.
const chassis = "210-BNMV";
const controlPlane = "PowerEdge R7725 Server (control plane)";
const cpu = "AMD EPYC 9255 3.20GHz, 24C/48T, 128 Cache (200W) DDR5-6400";

/** Match the allocation to its own ordered quote block. Only reviewed strings leave this function. */
export function managementPart(line: BomLine, items: readonly QuoteItem[]): string {
  if (line.slotId !== "mgmt_server" || line.partNumber !== chassis || line.description !== controlPlane ||
      !line.quoteItemId || (line.manufacturer && line.manufacturer !== "Dell")) return "";
  const start = items.findIndex(item => item.id === line.quoteItemId);
  const server = items[start];
  if (!server || server.partNumber !== chassis || server.description !== controlPlane ||
      server.manufacturer !== "Dell" || server.section !== "CPU Compute" || !server.quantity || server.quantity < 1) return "";

  const components: QuoteItem[] = [];
  for (const item of items.slice(start + 1)) {
    if (item.quoteId !== server.quoteId || item.section !== server.section || item.partNumber?.startsWith("210-")) break;
    components.push(item);
  }
  const nodes = server.quantity;
  const matches = (sku: string, description: string, perNode = 1) => {
    const parts = components.filter(item => item.partNumber === sku);
    return parts.length === 1 && parts[0].description === description && parts[0].quantity === nodes * perNode;
  };
  const specs = ["Dell PowerEdge R7725 (per node)"];
  if (matches("338-CRRV", cpu) && matches("338-CRRV, 379-BDCO", cpu)) {
    specs.push("2 × AMD EPYC 9255 (24 cores each, 48 cores total)");
  }
  if (matches("370-BCCZ", "64GB RDIMM, 6400MT/s, Dual Rank", 8)) {
    specs.push("512 GB RAM (8 × 64 GB dual-rank RDIMMs, 6,400 MT/s)");
  }
  if (matches("345-BKFS", "3.2TB Data Center NVMe Mixed Use AG Drive E3s Gen5 with carrier", 2)) {
    specs.push("2 × 3.2 TB E3.S Gen5 NVMe");
  }
  if (matches("403-BDMC", "BOSS-N1 controller card + with 2 M.2 960GB (RAID 1) (22x80) Rear")) {
    specs.push("BOSS-N1 boot: 2 × 960 GB M.2 (RAID 1)");
  }
  if (matches("540-BFPX", "Broadcom 57412 Dual Port 10GbE BASE-T Adapter, OCP 3.0 NIC +Sec")) {
    specs.push("Broadcom 57412 dual-port 10GbE BASE-T");
  }
  if (matches("352-BBCQ", "Partner DPU, NVIDIA BlueField-3 Dual Port 200GbE/NDR200 PCIe Full Height")) {
    specs.push("NVIDIA BlueField-3 dual-port 200GbE/NDR200 DPU");
  }
  return specs.join(" · ");
}
