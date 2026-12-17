import { managementPart } from "./publicManagement";
import { coreDlc } from "@/features/cluster/model/coreDlc";
import { phaseCoverage, STATUS_LABELS, type SlotCoverage } from "./coverage";
import { phasePlan, type PhasePlan } from "./phase";
import { ITEM_COLUMNS, type PublicSheet } from "./publicSheet";
import { SLOT_SECTIONS } from "./slots";
import type { BomLine, QuoteItem } from "./types";
import type { Deployment } from "@/features/deployments/types";

// New slots remain private until explicitly reviewed for sharing.
const publicSlots = new Set([
  "gpu_node", "nvl_rack", "nvlink_switch_tray", "power_shelf", "gpu_baseboard", "node_cpu", "node_memory",
  "node_boot_drive", "node_nvme", "node_frontend_nic", "node_power_cord", "fabric_switch", "fabric_switch_power_cord",
  "node_transceiver", "switch_transceiver", "cpo_laser", "fabric_aoc", "fabric_fiber", "fabric_trunk", "fabric_jumper",
  "fabric_manager", "storage_switch", "storage_fabric_switch", "storage_switch_power_cord", "frontend_optics",
  "oob_switch", "console_server", "edge_router", "firewall", "wan_optics", "storage_node", "capacity_storage",
  "mgmt_server", "cabinet", "rack_pdu_a", "rack_pdu_b", "manifold", "cdu", "leak_detection", "patch_panel",
  "spare_nodes", "spare_optics",
]);

export function isRevisedCore({ cluster }: PhasePlan): boolean {
  const c = cluster?.config;
  return c?.layout === "core" && c.nodes === 32 && c.storagePerNode === 0;
}

// Design requirements only. Coverage and costs come from the active allocations.
export const revisedCoreFacts = [
  { label: "Rack layout", value: "32 Supermicro systems (256 GPUs) in four compute racks and two network racks. Onboard drives only; no external storage." },
  { label: "Per feed", value: "26 PDUs at 100 A, 208 V: 12 horizontal 2U and eight rear 0U compute PDUs, plus six network PDUs. A and B require 52 total." },
  { label: "Network power", value: "Three 100 A, 208 V three-phase PDUs per rack per feed provide 86.5 kW at 80% continuous load for a 60 kW target." },
  { label: "Front-end power", value: "Four front-end switches require 16 power cords." },
];

export function excludedFromPricing(core64: boolean, row: SlotCoverage): boolean {
  return core64 && row.slot.id === "storage_switch_power_cord" && row.lines.length === 0;
}

// A lot covers the slot as a whole, regardless of how many components its lines contain.
function quantity(value: number, lot: boolean) {
  return lot && value > 0 ? "1 lot" : value;
}

function publicPhases(deployment: Deployment, lines: readonly BomLine[]) {
  return deployment.phases.map((phase, index) => {
    const plan = phasePlan(deployment, phase);
    const { sizing, config } = plan;
    const { slots } = phaseCoverage(sizing, config, lines.filter((line) => line.phaseId === phase.id));
    return {
      phase: index + 1,
      slots: slots.filter(({ slot }) => publicSlots.has(slot.id)),
      revised: isRevisedCore(plan),
      core64: config.layout === "core" && sizing.nodes === 64,
    };
  });
}

export function sharedHardware(deployment: Deployment, lines: readonly BomLine[]) {
  return publicPhases(deployment, lines).map(({ phase, slots, revised, core64 }) => {
    return {
      phase,
      rows: slots.map((row) => ({
        label: revised && ["rack_pdu_a", "rack_pdu_b"].includes(row.slot.id)
          ? `${row.label} (100 A, 208 V)` : revised ? row.label : row.slot.label,
        required: quantity(row.required, row.slot.unit === "lot"),
        allocated: quantity(row.filled, row.slot.unit === "lot"),
        status: excludedFromPricing(core64, row) ? "Excluded from pricing" : STATUS_LABELS[row.status],
      })),
    };
  });
}

// Private part numbers are free text: even SKU-shaped strings can encode prices.
// Publish only reviewed catalog constants for their exact slot and identifier.
// Unknown parts keep their allocation and quantity but no identifier in either view.
function verifiedPart({ slotId, partNumber }: BomLine): string {
  return slotId === "gpu_node" && partNumber === coreDlc.sku ? coreDlc.label : "";
}

/** Serializable hardware data for both public views; never forward source line objects. */
export function publicSheets(deployment: Deployment, lines: readonly BomLine[], items: readonly QuoteItem[] = []): PublicSheet[] {
  const coverage: PublicSheet = {
    name: "Coverage", columns: ["Phase", "Hardware", "Required", "Allocated", "Status"], rows: [],
  };
  const headings: NonNullable<PublicSheet["headings"]> = {};
  const detail: PublicSheet = {
    name: "BOM items", columns: [...ITEM_COLUMNS], rows: [], headings,
  };
  function heading(kind: "phase" | "section", label: string) {
    headings[detail.rows.length] = kind;
    detail.rows.push([label, "", "", "", ""]);
  }
  for (const { phase, slots } of publicPhases(deployment, lines)) {
    for (const row of slots) {
      const { label, unit } = row.slot; // Static catalog labels only.
      coverage.rows.push([phase, label, quantity(row.required, unit === "lot"),
        quantity(row.filled, unit === "lot"), STATUS_LABELS[row.status]]);
    }
    heading("phase", `Phase ${phase}`);
    for (const section of SLOT_SECTIONS) {
      const rows = slots.filter(({ slot }) => slot.section === section.id);
      if (!rows.length) continue;
      heading("section", section.label);
      for (const row of rows) {
        const spec = row.spec ?? "";
        const count = row.lines.length;
        if (!count) detail.rows.push([row.label, spec, "Not allocated", "", ""]);
        row.lines.forEach((line, index) => {
          const allocation = count > 1 ? `Line ${index + 1} of ${count}` : "Allocated";
          detail.rows.push([row.label, spec, allocation, verifiedPart(line) || managementPart(line, items), line.quantity]);
        });
      }
    }
  }
  return [detail, coverage];
}
