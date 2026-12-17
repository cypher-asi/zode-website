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
assert.equal(sizing.feedPdus, 24); // CORE32: four compute racks × 5 + two network racks × 2.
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
  assert.equal(next, rack.name === "NET-C" ? 24 : 49);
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
assert.match(storage.spec, /128 TB required; 0 of 8 placed/);
assert.ok(!coverage.slots.some(r => r.slot.id === "storage_install"));
const empty = activeReport({ ...deployment, storage_tb_per_node: 0 }, [phase], quotes, items, legacy);
const emptyDesign = empty.rack_cabinets[0].design;
assert.equal(emptyDesign.storageRequirement, undefined);
assert.equal(emptyDesign.racks.length, 6);
assert.equal(emptyDesign.racks.flatMap(r => r.placements).filter(p => p.model.includes("SYS-422GS")).length, 32);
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

// Exercise the actual migration planner with a historical 32-node BOM.
const { CORE_ID, coreUpgrade, coreBom } = await import("./bom-quotes/core-upgrade.mjs");
const original = { ...deployment, id: CORE_ID };
const upgraded = await coreUpgrade(original, [phase]);
const { deployment: d64, phase: p64 } = upgraded;
assert.equal(d64.name, "CORE - 64 Nodes");
assert.equal(p64.cluster_config.nodes, 64);
assert.equal(p64.mw, 0.99);
assert.equal(await coreUpgrade(d64, [p64]), null);
assert.equal(await coreUpgrade(deployment, [phase]), null);
assert.equal(await coreUpgrade(original, [phase, phase]), null);
assert.equal(await coreUpgrade(original, [{ ...phase, cluster_copies: 2 }]), null);
const plan64 = phasePlan(d64, { ...p64, clusterConfig: p64.cluster_config, clusterCopies: 1 });
const { model: m64, sizing: s64 } = plan64;
assert.deepEqual([s64.nodes, s64.gpus, s64.computeRacks, s64.networkRacks, s64.cabinets], [64, 512, 8, 3, 11]);
assert.equal(Number(s64.itKw.toFixed(1)), 989.8);
assert.deepEqual([m64.hostLinks.length, s64.uplinks, s64.leaves, s64.spines], [512, 512, 8, 4]);
assert.deepEqual(m64.racks.filter(r => r.kind === "network").map(r => r.name), ["NET-A", "NET-B", "NET-C"]);
for (const rack of m64.racks) {
  assert.equal(rack.uHeight, 48);
  if (rack.kind === "compute") assert.equal(rack.parts.filter(p => p.kind === "gpu").length, 8);
  let next = 1;
  for (const part of rack.parts) {
    assert.equal(part.uStart, next);
    next += part.uSize;
  }
  assert.equal(next, rack.name === "NET-C" ? 24 : 49);
}
const fit = m64.networkFit;
assert.deepEqual([fit.availableU, fit.reservedU, fit.equipmentU, fit.requiredU, fit.shortfallU], [144, 22, 97, 97, 0]);
assert.equal(fit.unplaced.reduce((n, i) => n + i.quantity * i.unitU, 0), 0);
assert.deepEqual([s64.requestedStorageTb, s64.requiredStorageNodes, s64.storageNodes], [256, 8, 8]);
const link64 = rackDesignHref({ ...d64, phases: [p64] });
assert.deepEqual(configFromParams(new URL(link64, "https://example.org").searchParams), m64.config);
const history = quotes.filter(q => core.some(i => i.quote_id === q.id));
const sourceItems = history.flatMap(q => core.filter(i => i.quote_id === q.id).map((i, position) => ({ ...i, position, unit_usd: i.unitUsd })));
const bill = await coreBom(upgraded, history, sourceItems, legacy);
assert.equal(bill.additions.length, 1);
assert.equal(bill.additions[0].quoted_total_usd, 11870660.51);
assert.equal(bill.retained.length, 0);
assert.equal(bill.superseded.length, active.length);
const allQuotes = history.concat(bill.additions);
const allItems = sourceItems.concat(bill.rows);
const placed = bill.allocations.map((l, i) => ({ ...l, id: `new-${i}`, phase_id: phase.id }));
const backup = legacy.map(l => ({ ...l, superseded_at: bill.superseded.includes(l.id) ? "archived" : null })).concat(placed);
const export64 = activeReport(d64, [p64], allQuotes, allItems, backup);
const design64 = export64.rack_cabinets[0].design;
assert.deepEqual(design64.networkFit, fit);
assert.equal(design64.racks.length, 11);
assert.equal(design64.storageRequirement.installedTb, 800);
assert.equal(export64.rack_cabinets[0].unquoted, 11);
assert.deepEqual(export64.active_bom_line_ids, placed.map(l => l.id));
for (const item of allItems) {
  const rows = placed.filter(l => l.quote_item_id === item.id);
  assert.ok(rows.reduce((n, l) => n + l.quantity, 0) <= item.quantity);
  if (item.excluded || item.quote_id === "amax-730240") assert.equal(rows.length, 0);
}
assert.ok(placed.every(l => l.slot_id && !isRetiredSlot(l.slot_id) && l.slot_id !== "cabinet"));
const coverage64 = phaseCoverage(s64, plan64.config, placed.map(l => ({ ...l, slotId: l.slot_id, unitUsd: l.unit_usd })));
assert.equal(Math.round(coverage64.totalUsd * 100), Math.round(export64.bom_total_usd * 100));
for (const gap of fit.unplaced) {
  const slot = coverage64.slots.find(r => r.slot.id === gap.slot);
  assert.equal(slot.required - slot.filled, gap.quantity);
}
const manual64 = { ...manual, slot_id: "fabric_switch", quantity: 3 };
const edited = await coreBom(upgraded, history, sourceItems, [...legacy, manual64]);
assert.deepEqual(edited.retained, [manual64]);
assert.equal(edited.allocations.find(l => l.slot_id === "fabric_switch").quantity, 9);
const override = legacy.map(l => l.slot_id === "gpu_node" ? { ...l, unit_usd: 123 } : l);
const repriced = await coreBom(upgraded, history, sourceItems, override);
assert.equal(repriced.retained[0].unit_usd, 123);
assert.equal(repriced.allocations.find(l => l.slot_id === "gpu_node").quantity, 32);
console.log({ core64: export64.bom_total_usd, fit: fit.summary, gaps: coverage64.slots.filter(s => s.required > s.filled).map(s => [s.slot.id, s.required - s.filled]) });

// The PDF consumes only active, authorized quantities. The backup also has
// historical rows and adjacent phases, which must not change the result.
const { pricedStorageByPhase, storageFact, storageRequirement } = await import("../src/features/deployments/bom/storageReport.ts");
const storageLine = { phase_id: p64.id, slot_id: "storage_node", quantity: 8, unit_usd: 100 };
for (const [qty, status, text] of [[0, "unquoted", "unquoted"], [3, "unquoted", "partially quoted (3 of 8 nodes)"], [8, "quoted", "quoted"]]) {
  const rows = [
    { ...storageLine, phase_id: "other" },
    { ...storageLine, unit_usd: null },
    { ...storageLine, superseded_at: "archived" },
    { ...storageLine, quantity: String(qty), unit_usd: 0 },
  ];
  const counts = pricedStorageByPhase(rows.filter(l => !l.superseded_at).map(l => ({
    phaseId: l.phase_id, slotId: l.slot_id, quantity: Number(l.quantity), unitUsd: l.unit_usd,
  })));
  const json = activeReport(d64, [p64], [], [], rows).rack_cabinets[0].design.storageRequirement;
  assert.deepEqual(json, storageRequirement(plan64, counts.get(p64.id)));
  assert.equal(json.pricing, status);
  const physical = "256 TB required (8 nodes), placed; 800 TB installed";
  assert.equal(storageFact(plan64, p64.id, "team", counts), `${physical}; ${text}`);
  assert.equal(storageFact(plan64, p64.id, "public", counts), physical);
  assert.equal(storageFact(plan64, p64.id, "team"), physical);
}
for (const storageTbPerNode of [0, 8]) {
  const override = { storageTbPerNode };
  const plan = phasePlan(d64, { ...p64, configOverrides: override, clusterConfig: p64.cluster_config, clusterCopies: 1 });
  const report = activeReport(d64, [{ ...p64, config_overrides: override }], [], [], []);
  assert.deepEqual(report.rack_cabinets[0].design.storageRequirement, storageRequirement(plan, 0));
  if (storageTbPerNode) assert.match(storageFact(plan, p64.id, "team", new Map()), /^512 TB required/);
  else assert.equal(storageFact(plan, p64.id, "team", new Map()), undefined);
}

assert.equal(export64.bom_total_usd, 40281358.20);
assert.equal(design64.storageRequirement.pricing, "quoted");
assert.equal(fit.freeU, 25);
assert.deepEqual(fit.unplaced, []);
assert.equal(new Set(m64.racks.map(r => `${r.row}:${r.slot}`)).size, 11);
assert.equal(new Set(m64.racks.flatMap(r => r.parts.map(p => p.id))).size, m64.racks.flatMap(r => r.parts).length);
assert.deepEqual([s64.oob, s64.fabricManagers, s64.edge, s64.firewalls], [10, 2, 2, 2]);
assert.ok(m64.racks.every(r => r.feeds === 2 && r.pdusPerFeed === (r.kind === "compute" ? 5 : 4)));
for (const r of m64.racks.filter(r => ["NET-A", "NET-B"].includes(r.name))) {
  assert.deepEqual(r.parts.filter(p => ["reserve", "patching"].includes(p.kind)).map(p => [p.uStart, p.uSize]), [[1, 5], [43, 6]]);
}
const { buildCluster } = await import("../src/features/cluster/model/build.ts");
const standalone = buildCluster(m64.config);
assert.deepEqual(standalone.networkFit, fit);
assert.equal(standalone.stats.itKw, s64.itKw);
const overflow = buildCluster(m64.config, { storageNodes: 50 });
assert.equal(overflow.networkFit.freeU, 0);
assert.equal(overflow.networkFit.shortfallU, 50 - overflow.stats.storageTb / 100);
assert.ok(overflow.networkFit.shortfallU > 0);
assert.ok(overflow.racks.every(r => r.usedU <= 48));

// Public DTO: no raw quote fields, free text, unrelated phases or service lines.
const { sharedHardware } = await import('../src/features/deployments/bom/sharedHardware.ts');
const { priceBasis } = await import('../src/features/deployments/bom/priceBasis.ts');
const publicDeployment = { ...d64, phases: [{ ...p64, clusterConfig: p64.cluster_config, clusterCopies: 1 }] };
const dtoLines = backup.filter(l => export64.active_bom_line_ids.includes(l.id)).map(l => ({
  phaseId: l.phase_id, slotId: l.slot_id, quantity: l.quantity, unitUsd: l.unit_usd,
  description: 'PRIVATE', notes: 'PRIVATE', url: 'PRIVATE',
}));
const [shared] = sharedHardware(publicDeployment, [
  ...dtoLines.filter(l => !l.slotId?.startsWith('rack_pdu_')),
  ...['rack_pdu_a', 'rack_pdu_b'].map(slotId => ({ ...dtoLines[0], slotId, quantity: 12, unitUsd: 3688 })),
  { ...dtoLines[0], phaseId: 'other' }, { ...dtoLines[0], slotId: null },
]);
assert.deepEqual(sharedHardware({ ...d64, phases: [] }, []), []);
assert.doesNotMatch(JSON.stringify(shared), /PRIVATE|integration|software|warranty|freight|installation|support|Pegatron|Computacenter/i);
for (const row of shared.rows) assert.deepEqual(Object.keys(row), ['label', 'required', 'allocated', 'status']);
for (const [id, required, allocated] of [
  ['gpu_node', 64, 64], ['node_nvme', 512, 384], ['storage_switch_power_cord', 16, 0],
  ['rack_pdu_a', 52, 12], ['rack_pdu_b', 52, 12], ['storage_node', 8, 8],
  ['cabinet', 11, 0], ['console_server', 1, 0], ['frontend_optics', '1 lot', 0], ['wan_optics', '1 lot', 0],
]) {
  const label = coverage64.slots.find(r => r.slot.id === id).slot.label;
  const status = id === 'storage_switch_power_cord' ? 'Excluded from pricing'
    : !allocated ? 'Missing' : allocated === required ? 'Covered' : 'Short';
  assert.deepEqual(shared.rows.find(r => r.label === label), { label, required, allocated, status });
}
const [withManual] = sharedHardware(publicDeployment, [
  ...dtoLines, ...['frontend_optics', 'storage_switch_power_cord'].map(slotId => ({
    ...dtoLines[0], slotId, quantity: 4,
  })),
]);
for (const [id, allocated, status] of [['frontend_optics', '1 lot', 'Covered'], ['storage_switch_power_cord', 4, 'Short']]) {
  const label = coverage64.slots.find(r => r.slot.id === id).slot.label;
  const row = withManual.rows.find(r => r.label === label);
  assert.equal(row.allocated, allocated);
  assert.equal(row.status, status);
}
for (const [slot, expected] of [['gpu_node', /Extrapolated/], ['storage_node', /Confirmed/],
  ['fabric_switch_power_cord', /per cord/], ['rack_pdu_a', /not priced/]]) {
  const l = placed.find(row => row.slot_id === slot);
  const source = allItems.find(i => i.id === l.quote_item_id);
  const quote = allQuotes.find(q => q.id === source.quote_id);
  const item = { partNumber: source.part_number, unitUsd: source.unit_usd };
  assert.match(priceBasis({ slotId: slot, unitUsd: l.unit_usd }, item, quote), expected);
  assert.match(priceBasis({ slotId: slot, unitUsd: 123 }, item, quote), /differs/);
}
const { SUPERMICRO } = await import('./bom-quotes/supermicro.mjs');
const systems = itemsOf(SUPERMICRO, 64);
assert.deepEqual(systems.map(i => i.quantity), [64, 64, 128, 2048, 128, 512, 128, 640, 64]);
assert.equal(systems[0].unitUsd * systems[0].quantity, 41760000);
assert.ok(systems.slice(1).every(i => i.unitUsd === null));
assert.equal(priceBasis({slotId:'gpu_node', unitUsd:652500}, systems[0], SUPERMICRO), "Unit price");
assert.equal(SUPERMICRO.quoted_total_usd, null);
const dlcItems = systems.map(i => ({ ...i, quote_id: SUPERMICRO.seed_key, part_number: i.partNumber }));
const dlcRows = linesOf(dlcItems).map((l, i) => ({ ...l, id: `dlc-${i}`, phase_id: phase.id }));
const retired = new Set(sourceItems.filter(i => i.section.startsWith('AI Server')).map(i => i.id));
const dlcReport = activeReport(d64, [p64], [...allQuotes, { ...SUPERMICRO, id: SUPERMICRO.seed_key }],
  allItems.concat(dlcItems), backup.filter(l => !retired.has(l.quote_item_id)).concat(dlcRows));
assert.equal(dlcReport.bom_total_usd, 47977166.20);
const [dlc] = dlcReport.rack_cabinets;
assert.equal(dlc.compute_budget_usd, 41760000);
assert.equal(dlc.compute_model, 'SYS-422GS-NB3RT-LCC');
assert.match(dlc.power_warning, /14\.3.*13\.2/);
const compute = dlc.design.racks.filter(r => r.placements.some(p => p.model.includes(dlc.compute_model)));
assert.equal(compute.length, 8);
for (const rack of compute) {
  assert.equal(rack.equipmentU, 48);
  assert.deepEqual(rack.placements.filter(p => p.model.includes(dlc.compute_model)).map(p => [p.uStart, p.uSize]),
    Array.from({ length: 8 }, (_, i) => [5 + i * 4, 4]));
}

// The UI uses allocated quantities, not separate unit prices, for coverage.
const includedRows = dlcRows.slice(2);
assert.deepEqual(includedRows.map(l => l.slot_id), [
  'node_cpu', 'node_memory', 'node_boot_drive', 'node_nvme', 'node_frontend_nic', 'node_power_cord', 'node_integration',
]);
const serverCoverage = phaseCoverage(s64, plan64.config, dlcRows.map(l => ({ ...l, slotId: l.slot_id, unitUsd: l.unit_usd })));
for (const line of includedRows) {
  const slot = serverCoverage.slots.find(row => row.slot.id === line.slot_id);
  assert.equal(slot.status, 'covered', line.slot_id);
  assert.equal(slot.required, line.quantity);
  assert.ok(dlcReport.active_bom_line_ids.includes(line.id));
  const item = dlcItems.find(i => i.id === line.quote_item_id);
  assert.equal(priceBasis({ slotId: line.slot_id, unitUsd: line.unit_usd }, item, SUPERMICRO), 'Included in server');
}
