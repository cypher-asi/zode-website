import assert from "node:assert/strict";
import { CLUSTER, QUOTES } from "./bom-quotes/index.mjs";
import { itemsOf, linesOf } from "./bom-quotes/allocate.mjs";
import { activeReport } from "./bom-quotes/report.mjs";
import { activeRackLines, rackAllocations, rackSource } from "../src/features/deployments/bom/rackCosts.ts";
import { isRetiredSlot } from "../src/features/deployments/bom/retiredSlots.ts";
const { phasePlan } = await import("../src/features/deployments/bom/phase.ts");
const { readConfiguration } = await import("../src/features/deployments/config/catalog.ts");
const { phaseCoverage } = await import("../src/features/deployments/bom/coverage.ts");

const deployment = { platform: "b300", cooling: "liquid", networking: "infiniband", storage_tb_per_node: 4,
  configuration: { density: 8, rackU: 48, oversubscription: 1, storagePlatform: "vast" } };
const phase = { id: "core", platform: "b300", nodes: 32, cluster_config: { ...CLUSTER, nodes: 32 }, cluster_copies: 1 };
const quotes = [...QUOTES.values()].map((q) => ({ ...q, id: q.seed_key }));
const items = quotes.flatMap((q) => itemsOf(q, 32).map((i) => ({ ...i, quote_id: q.id, quoteId: q.id, part_number: i.partNumber })));
const core = items.filter((i) => ["pegatron-260903-1227", "amax-730240"].includes(i.quote_id));
const legacy = linesOf(core).map((l, id) => ({ ...l, id, phase_id: phase.id }));
const report = (lines, p = phase) => activeReport(deployment, [p], quotes, items, lines);
const result = report(legacy);
assert.deepEqual(result.rack_cabinets, [{ phase_id: "core", required: 6, unquoted: 6, allocations: [] }]);
const active = legacy.filter((l) => !isRetiredSlot(l.slot_id));
const before = active.reduce((sum, l) => sum + l.quantity * l.unit_usd, 0);
assert.equal(Math.round((before - result.bom_total_usd) * 100), 13549968);
const sources = new Map(items.map((i) => {
  const q = QUOTES.get(i.quote_id);
  return [i.id, rackSource(q.vendor, q.reference, i.description, i.partNumber)];
}));
const fresh = rackAllocations(active, 32, sources);
assert.deepEqual(fresh, active.filter((l) => l.slot_id !== "cabinet"));
assert.equal(report(fresh).bom_total_usd, result.bom_total_usd);
const ui = activeRackLines(active.map((l) => ({ ...l, phaseId: phase.id, quoteItemId: l.quote_item_id,
  slotId: l.slot_id, unitUsd: l.unit_usd, partNumber: l.part_number })), [phase], quotes, items);
assert.deepEqual(ui.map((l) => l.id), result.active_bom_line_ids);
const { config, sizing } = phasePlan({ ...deployment, configuration: readConfiguration(deployment.configuration), storageTbPerNode: 4 }, { ...phase, clusterConfig: phase.cluster_config, clusterCopies: 1, configOverrides: {} });
assert.deepEqual([sizing.computeRacks, sizing.networkRacks], [4, 2]);
const coverage = phaseCoverage(sizing, config, ui);
assert.equal(coverage.slots.find((r) => r.slot.id === "cabinet").status, "missing");
assert.equal(Math.round(coverage.totalUsd * 100), Math.round(result.bom_total_usd * 100));
const manual = { phase_id: phase.id, slot_id: "cabinet", quantity: 6, unit_usd: 1000, id: "manual" };
assert.equal(report([...legacy, manual]).bom_total_usd, result.bom_total_usd + 6000);
const network = linesOf(itemsOf(QUOTES.get("computacenter-64-node-v1.2"), 64)).slice(0, 5);
const bundle = network.at(-1);
assert.equal(bundle.unit_usd, 75000);
assert.equal(rackAllocations(network, 32, sources).length, 3);
assert.deepEqual(rackAllocations([...network, bundle], 64, sources), network);
assert.ok(!rackAllocations([...network, manual], 64, sources).includes(bundle));
console.log({ before, after: result.bom_total_usd, racks: result.rack_cabinets, gaps: coverage.slots.filter((r) => ["missing", "short"].includes(r.status)).map((r) => r.slot.id) });
