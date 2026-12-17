import { phaseCoverage, STATUS_LABELS, type SlotCoverage } from "./coverage";
import { phasePlan } from "./phase";
import type { BomLine } from "./types";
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

export function excludedFromPricing(core64: boolean, row: SlotCoverage): boolean {
  return core64 && row.slot.id === "storage_switch_power_cord" && row.lines.length === 0;
}

// A lot covers the slot as a whole, regardless of how many components its lines contain.
function quantity(value: number, lot: boolean) {
  return lot && value > 0 ? "1 lot" : value;
}

export function sharedHardware(deployment: Deployment, lines: readonly BomLine[]) {
  return deployment.phases.map((phase, index) => {
    const { sizing, config } = phasePlan(deployment, phase);
    const core64 = config.layout === "core" && sizing.nodes === 64;
    const { slots } = phaseCoverage(sizing, config, lines.filter((line) => line.phaseId === phase.id));
    return {
      phase: index + 1,
      rows: slots.filter(({ slot }) => publicSlots.has(slot.id)).map((row) => ({
        label: row.slot.label,
        required: quantity(row.required, row.slot.unit === "lot"),
        allocated: quantity(row.filled, row.slot.unit === "lot"),
        status: excludedFromPricing(core64, row) ? "Excluded from pricing" : STATUS_LABELS[row.status],
      })),
    };
  });
}
