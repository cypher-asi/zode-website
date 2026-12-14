import assert from "node:assert/strict";
import { CLUSTER, QUOTES } from "./bom-quotes/index.mjs";
import { itemsOf, linesOf } from "./bom-quotes/allocate.mjs";
import { activeReport } from "./bom-quotes/report.mjs";
import { activeRackLines, rackAllocations, rackSource } from "../src/features/deployments/bom/rackCosts.ts";
import { isRetiredSlot } from "../src/features/deployments/bom/retiredSlots.ts";
const { phasePlan } = await import("../src/features/deployments/bom/phase.ts");
const { readConfiguration } = await import("../src/features/deployments/config/catalog.ts");
const { phaseCoverage } = await import("../src/features/deployments/bom/coverage.ts");

const deployment = { name: "CORE - 32 Nodes", nodes: 32, platform: "b300", cooling: "liquid", networking: "infiniband", storage_tb_per_node: 4,
  configuration: { density: 8, rackU: 48, oversubscription: 1, storagePlatform: "vast" } };
const phase = { id: "core", platform: "b300", nodes: 32, cluster_config: { ...CLUSTER, nodes: 32 }, cluster_copies: 1 };
const quotes = [...QUOTES.values()].map((q) => ({ ...q, id: q.seed_key }));
const items = quotes.flatMap((q) => itemsOf(q, 32).map((i) => ({ ...i, quote_id: q.id, quoteId: q.id, part_number: i.partNumber })));
const core = items.filter((i) => ["pegatron-260903-1227", "amax-730240"].includes(i.quote_id));
const legacy = linesOf(core).map((l, id) => ({ ...l, id, phase_id: phase.id }));
const report = (lines, p = phase) => activeReport(deployment, [p], quotes, items, lines);
const result = report(legacy);
const [{ design, ...cabinetCosts }] = result.rack_cabinets;
assert.equal(result.bom_total_usd, 19791423);
assert.equal(design.rackU, 48);
assert.equal(design.racks.length, 6);
assert.deepEqual([cabinetCosts], [{ phase_id: "core", required: 6, unquoted: 6, allocations: [] }]);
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
const { config, sizing, model } = phasePlan({ ...deployment, configuration: readConfiguration(deployment.configuration), storageTbPerNode: 4 }, { ...phase, clusterConfig: phase.cluster_config, clusterCopies: 1, configOverrides: {} });
assert.deepEqual([sizing.computeRacks, sizing.networkRacks], [4, 2]);
assert.deepEqual([sizing.leaves, sizing.spines, sizing.oob, sizing.mgmt, sizing.storageSwitches, sizing.storageFabricSwitches], [8, 4, 6, 6, 2, 2]);
assert.equal(config.rackU, 48);
const { rackDesignHref } = await import("../src/features/deployments/types.ts");
const href = rackDesignHref({ ...deployment, phases: [{...phase, mw: null}], storageTbPerNode: 4 });
assert.match(href, /layout=core/);
assert.match(href, /u=48/);
assert.deepEqual(report(legacy, {...phase, cluster_config: null}).rack_cabinets, result.rack_cabinets);
for (const rack of model.racks) {
  assert.equal(rack.uHeight, 48);
  const exported = design.racks.find(r => r.name === rack.name);
  assert.deepEqual(exported.placements, rack.parts.map(({label, model, uStart, uSize}) => ({label, model, uStart, uSize})));
  let next = 1;
  for (const part of rack.parts) {
    assert.equal(part.uStart, next);
    next += part.uSize;
  }
  assert.equal(next, 49);
  if (rack.kind === "compute") {
    assert.equal(rack.usedU, 48);
    assert.deepEqual(rack.rearPdus, ["A1", "A2", "B1", "B2"]);
    assert.deepEqual(rack.parts.map(p => p.uStart), [1,5,9,13,17,21,25,29,33,37,39,41,43,45,47]);
    assert.equal(rack.parts[0].model, "KC0150");
    assert.deepEqual(rack.parts.slice(-6).map(p => p.label.slice(0,2)), ["B3","B4","B5","A3","A4","A5"]);
  } else {
    assert.equal(rack.usedU, 37);
    assert.deepEqual(rack.parts.map(p => p.uStart), [1,6,8,10,12,16,20,24,28,32,36,38,40,41,42,43]);
    const b = rack.name === "NET-B";
    assert.equal(rack.parts[3].id, b ? "mgmt-4" : "mgmt-1");
    assert.equal(rack.parts[7].id, b ? "leaf-5" : "leaf-1");
    assert.equal(rack.parts[9].id, b ? "spine-3" : "spine-1");
  }
}
const { configFromJson, configFromParams, writeConfigParams } = await import("../src/features/cluster/model/url.ts");
const params = new URLSearchParams();
writeConfigParams(model.config, params);
assert.deepEqual(configFromParams(params), model.config);
assert.deepEqual(configFromJson(model.config), model.config);
assert.equal(configFromJson({...model.config, rackU: 51}), null);
assert.equal(activeReport({...deployment, name: "Other"}, [phase], quotes, items, legacy).rack_cabinets[0].design, undefined);
assert.deepEqual(activeReport(deployment, [], [], [], []).rack_cabinets, []);
const coverage = phaseCoverage(sizing, config, ui);
// CORE's fixed elevations reserve no storage location. Demand is a quote gap,
// not a reason to assume off-rack storage, draw power or charge installation.
assert.deepEqual(design.storageRequirement, {
  requestedTb: 128, requiredNodes: 8, installedTb: 0, installedNodes: 0,
  placement: "unplaced", pricing: "unquoted",
});
assert.deepEqual([model.stats.requestedStorageTb, model.stats.requiredStorageNodes, model.stats.storageTb], [128, 8, 0]);
assert.deepEqual([sizing.requestedStorageTb, sizing.requiredStorageNodes, sizing.storageNodes], [128, 8, 0]);
const storage = coverage.slots.find(r => r.slot.id === "storage_node");
assert.deepEqual([storage.required, storage.filled, storage.status, storage.usd], [8, 0, "missing", 0]);
assert.match(storage.spec, /128 TB required; unplaced and unquoted/);
assert.ok(!coverage.slots.some(r => r.slot.id === "storage_install"));
const empty = activeReport({ ...deployment, storage_tb_per_node: 0 }, [phase], quotes, items, legacy);
const emptyDesign = empty.rack_cabinets[0].design;
assert.equal(emptyDesign.storageRequirement, undefined);
assert.deepEqual(emptyDesign.racks, design.racks);
assert.equal(empty.bom_total_usd, result.bom_total_usd);
const other = phasePlan({ ...deployment, name: "Other", configuration: readConfiguration(deployment.configuration), storageTbPerNode: 4 },
  { ...phase, clusterConfig: phase.cluster_config, clusterCopies: 1, configOverrides: {} });
assert.equal(other.sizing.storageNodes, 8);
assert.equal(other.sizing.requiredStorageNodes, 8);
assert.ok(phaseCoverage(other.sizing, other.config, []).slots.some(r => r.slot.id === "storage_install"));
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
