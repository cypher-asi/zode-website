import "./register.mjs";
import { coreDlc } from "../../src/features/cluster/model/coreDlc.ts";
import { rackAllocations, rackSource } from "../../src/features/deployments/bom/rackCosts.ts";
import { isRetiredSlot } from "../../src/features/deployments/bom/retiredSlots.ts";
const { pricedStorageByPhase, storageRequirement } = await import("../../src/features/deployments/bom/storageReport.ts");
const { phasePlan } = await import("../../src/features/deployments/bom/phase.ts");
const { configFromJson } = await import("../../src/features/cluster/model/url.ts");
const { readConfiguration, readOverrides } = await import("../../src/features/deployments/config/catalog.ts");

const { phaseCoverage } = await import("../../src/features/deployments/bom/coverage.ts");

const { isRevisedCore, revisedCoreFacts } = await import("../../src/features/deployments/bom/sharedHardware.ts");

function slotCoverage(sizing, config, allocated, core64) {
  const lines = allocated.map((line) => ({
    slotId: line.slot_id, quantity: Number(line.quantity),
    unitUsd: line.unit_usd == null ? null : Number(line.unit_usd),
  }));
  return phaseCoverage(sizing, config, lines).slots.map((row) => ({
    slot_id: row.slot.id, unit: row.slot.unit, status: row.status,
    required: row.required, allocated: row.slot.unit === "lot" ? Number(row.filled > 0) : row.filled,
    usd: row.lines.some((line) => line.unitUsd !== null) ? Math.round(row.usd * 100) / 100 : null,
    ...(core64 && row.slot.id === "storage_switch_power_cord" && row.status === "missing" ? { excluded_from_pricing: true } : {}),
  }));
}

// Derived figures are separate from the untouched restore rows.
export function activeReport(deployment, phases, quotes, items, lines) {
  const sources = new Map(items.map((i) => {
    const q = quotes.find((q) => q.id === i.quote_id);
    return [i.id, rackSource(q.vendor, q.reference, i.description, i.part_number)];
  }));
  const active = [];
  const racks = phases.map((phase) => {
    const rows = lines.filter((l) => !l.superseded_at && l.phase_id === phase.id && !isRetiredSlot(l.slot_id));
    const allocated = rackAllocations(rows, phase.nodes, sources);
    active.push(...allocated);
    const plan = phasePlan({
      ...deployment, storageTbPerNode: Number(deployment.storage_tb_per_node), configuration: readConfiguration(deployment.configuration),
    }, {
      ...phase, clusterConfig: configFromJson(phase.cluster_config), clusterCopies: phase.cluster_copies,
      configOverrides: readOverrides(phase.config_overrides),
    });
    const { sizing, config, model } = plan;
    const core64 = config.layout === "core" && sizing.nodes === 64;
    const revised = isRevisedCore(plan);
    const servers = core64 || revised
      ? allocated.filter(l => l.part_number === coreDlc.sku && l.slot_id === "gpu_node") : [];
    const pricedNodes = pricedStorageByPhase(allocated.map(l => ({
      phaseId: l.phase_id, slotId: l.slot_id, quantity: l.quantity, unitUsd: l.unit_usd,
    }))).get(phase.id) ?? 0;
    const cabinets = allocated.filter((r) => r.slot_id === "cabinet");
    const priced = cabinets.filter((r) => r.unit_usd != null);
    return {
      ...(config.layout === "core" ? {
        design: {
          rackU: config.rackU,
          ...(revised || model.networkFit ? { nodes: sizing.nodes, gpus: sizing.gpus, itKw: sizing.itKw } : {}),
          ...(model.networkFit ? { networkFit: model.networkFit } : {}),
          ...(revised ? { pdusPerFeed: sizing.feedPdus, requirements: revisedCoreFacts } : {}),
          ...(sizing.requiredStorageNodes ? { storageRequirement: storageRequirement(plan, pricedNodes) } : {}),
          racks: model.racks.map((r) => ({
          name: r.name, equipmentU: r.usedU, capacity: r.capacityNote, modeledKw: r.kw, powerBasis: r.powerNote,
          rear0U: r.rearPdus, pdusPerFeed: r.pdusPerFeed,
          placements: r.parts.map(({ label, model, uStart, uSize }) => ({ label, model, uStart, uSize })),
        })) },
      } : {}),
      ...(core64 || revised ? { slot_coverage: slotCoverage(sizing, config, allocated, core64) } : {}),
      ...(core64 ? {
        technical_notes: [
          "The 14.3 kW planned load per node exceeds the 12 kW redundant PSU capacity at 208 V. Verify failover capacity.",
          "The BOM plans ten cords per node, but the server has four power supplies. Confirm cord quantities and feed connections.",
        ],
      } : {}),
      ...(servers.length ? {
        compute_model: coreDlc.sku,
        compute_unpriced: servers.some(l => l.unit_usd == null),
        compute_budget_usd: servers.reduce((sum, l) => sum + Number(l.quantity) * Number(l.unit_usd ?? 0), 0),
        power_warning: coreDlc.warning,
      } : {}),
      phase_id: phase.id, required: sizing.cabinets,
      unquoted: Math.max(0, sizing.cabinets - priced.reduce((n, r) => n + Number(r.quantity), 0)),
      allocations: cabinets.map((r) => ({
        line_id: r.id, quantity: Number(r.quantity), unit_usd: r.unit_usd,
        supplier: quotes.find((q) => q.id === items.find((i) => i.id === r.quote_item_id)?.quote_id)?.vendor ?? "Unquoted",
      })),
    };
  });
  return {
    rack_cabinets: racks,
    retired_bom_line_ids: lines.filter((l) => isRetiredSlot(l.slot_id)).map((l) => l.id),
    active_bom_line_ids: active.map((l) => l.id),
    active_bom_line_count: active.length,
    bom_total_usd: Math.round(active.reduce((sum, r) => sum + Number(r.quantity) * Number(r.unit_usd ?? 0), 0) * 100) / 100,
  };
}
