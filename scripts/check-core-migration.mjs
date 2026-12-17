// Optional in-memory Postgres test. See docs/core-64.md for setup.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { CORE_ID, upgradeCore, applyCoreOffer } from "./bom-quotes/core-upgrade.mjs";
import { activeReport } from "./bom-quotes/report.mjs";

const { PGlite } = createRequire(import.meta.url)("@electric-sql/pglite");
const db = new PGlite();
const schema = readFileSync(new URL("../db/schema.sql", import.meta.url), "utf8");
const quoteSchema = schema.slice(schema.indexOf("create table if not exists deployment_quotes ("), schema.indexOf("-- Rack PDUs were one slot"));
const sql = async (parts, ...values) => {
  const query = parts.map((s, i) => i ? `$${i}${s}` : s).join("");
  return (await db.query(query, values)).rows;
};
sql.transaction = queries => Promise.all(queries);

await db.exec(`
  create table deployments (id uuid primary key, name text, platform text, nodes int, configuration jsonb, storage_tb_per_node int);
  create table deployment_phases (id uuid primary key default gen_random_uuid(), deployment_id uuid, name text,
    platform text, nodes int, cluster_config jsonb, cluster_copies int, config_overrides jsonb, mw numeric);
  create table data_room_files(id uuid primary key);
  ${quoteSchema}
  alter table deployment_bom_lines add column superseded_at timestamptz;
  insert into deployments values ('${CORE_ID}', 'CORE - 32 Nodes', 'b300', 32, '{}', 4);
  insert into deployment_phases values(default, '${CORE_ID}', '32 nodes', 'b300', 32, null, 1, '{}', 0.55);
  insert into deployment_bom_lines(deployment_id, phase_id, description, slot_id, quantity, unit_usd, superseded_at)
    select deployment_id, id, 'manual', 'storage_node', 3, 123, null from deployment_phases
    union all select deployment_id, id, 'historical', 'storage_node', 8, 999, now() from deployment_phases;
`);
async function snapshot() {
  const [deployment] = await sql`select * from deployments where id = ${CORE_ID}`;
  const phases = await sql`select * from deployment_phases`;
  const quotes = await sql`select * from deployment_quotes order by id`;
  const items = await sql`select * from deployment_quote_items order by id`;
  const lines = await sql`select * from deployment_bom_lines order by id`;
  return { deployment, phases, quotes, items, lines, report: activeReport(deployment, phases, quotes, items, lines) };
}
await upgradeCore(sql);
const first = await snapshot();
assert.equal(first.deployment.nodes, 64);
assert.equal(first.phases[0].nodes, 64);
assert.equal(first.report.bom_total_usd, 39927286.77);
assert.equal(first.report.rack_cabinets[0].design.storageRequirement.pricing, "quoted");
assert.ok(first.lines.find(l => l.description === "historical").superseded_at);
assert.equal(Number(first.lines.find(l => l.description === "manual").unit_usd), 123);
await upgradeCore(sql);
assert.deepEqual(await snapshot(), first);
// Reconstruct the ten-rack migration with partial manual storage coverage.
await db.exec(`
  update deployment_phases set mw = 0.97;
  delete from deployment_bom_lines where quote_item_id is not null
    and slot_id in ('storage_node','fabric_manager','edge_router','firewall');
  update deployment_bom_lines set quantity = 6 where slot_id = 'oob_switch';
`);
assert.equal((await snapshot()).report.bom_total_usd, 38963764.38 + 369);
await upgradeCore(sql);
const expanded = await snapshot();
assert.equal(Number(expanded.phases[0].mw), 0.99);
assert.deepEqual(expanded.quotes, first.quotes);
assert.deepEqual(expanded.items, first.items);
assert.equal(expanded.report.bom_total_usd, first.report.bom_total_usd);
assert.deepEqual(expanded.report.rack_cabinets[0].design, first.report.rack_cabinets[0].design);
assert.equal(expanded.lines.filter(l => l.description === "manual").length, 1);
await upgradeCore(sql);
assert.deepEqual(await snapshot(), expanded);
await db.exec(`
  alter table deployments add price_gpu_hr numeric default 4, add deposit_pct numeric default 20,
    add deposit_usd numeric default 123, add term_months int default 60;
  alter table deployment_phases add price_gpu_hr numeric default 4, add deposit_pct numeric default 20,
    add term_months int default 36, add rfs_on date default '2026-12-31';
  insert into deployments(id,name,platform,nodes) values(gen_random_uuid(),'copy','b300',64);
`);
await applyCoreOffer(sql);
const offer = await snapshot();
const [d] = await sql`select * from deployments where id = ${CORE_ID}`;
const [p] = offer.phases;
const source = offer.quotes.find(q => q.vendor === 'Supermicro');
assert.equal(source.quoted_total_usd, null);
assert.equal(source.quoted_on, null);
const system = offer.lines.find(l => l.part_number === 'SYS-422GS-NB3RT-LCC');
assert.equal(Number(system.unit_usd) * Number(system.quantity), 41760000);
assert.equal(Number((await sql`select price_gpu_hr from deployments where name='copy'`)[0].price_gpu_hr), 4);
assert.equal(new Date(p.rfs_on).toISOString().slice(0,10), '2027-02-01');
for (const row of [d, p]) assert.deepEqual([Number(row.price_gpu_hr), Number(row.deposit_pct)], [5,30]);
const { totalsOf, termsAcross } = await import('../src/features/deployments/types.ts');
const terms = row => ({ ...row, priceGpuHr: Number(row.price_gpu_hr), depositPct: Number(row.deposit_pct), termMonths: row.term_months });
const input = { ...terms(d), phases: [terms(p)] };
const totals = totalsOf(input);
assert.equal(totals.monthlyUsd, 1868800);
assert.equal(totals.contractUsd, 67276800);
assert.equal(totals.depositUsd, 20183040);
assert.equal(Number(d.deposit_usd), totals.depositUsd);
assert.match(termsAcross(input).price, /\$5\.00/);
assert.match(termsAcross(input).deposit, /30%/);
assert.equal(offer.report.bom_total_usd, 47623094.77); // manual storage allocation retained
assert.equal(offer.report.rack_cabinets[0].compute_unpriced, false);
assert.equal(offer.items.filter(i => i.quote_id === source.id).length, 9);
assert.equal(system.url, 'https://www.supermicro.com/en/products/system/gpu/4u/sys-422gs-nb3rt-lcc');
assert.equal(offer.report.rack_cabinets[0].compute_budget_usd, 41760000);
assert.equal(offer.lines.filter(l => !l.superseded_at && l.slot_id === 'gpu_node').length, 1);
await applyCoreOffer(sql);
assert.deepEqual(await snapshot(), offer);
// Replay against a previously seeded budget with subsequently negotiated terms.
await sql`update deployment_quotes set seed_key = 'core:supermicro-822gs-nb3rt',
  reference = 'SYS-822GS-NB3RT', quoted_total_usd = 41760000 where id = ${source.id}`;
await sql`update deployment_bom_lines set part_number = 'SYS-822GS-NB3RT' where id = ${system.id}`;
await sql`update deployment_phases set price_gpu_hr = 6, rfs_on = '2027-03-01' where id = ${p.id}`;
await sql`update deployments set deposit_pct = 35 where id = ${CORE_ID}`;
const beforeCorrection = await snapshot();
await applyCoreOffer(sql);
const corrected = await snapshot();
assert.deepEqual(corrected.deployment, beforeCorrection.deployment);
assert.deepEqual(corrected.phases, beforeCorrection.phases);
assert.equal(corrected.report.bom_total_usd, offer.report.bom_total_usd);
assert.equal(corrected.report.rack_cabinets[0].compute_budget_usd, 41760000);
assert.ok(corrected.lines.find(l => l.id === system.id).superseded_at);
assert.match(corrected.quotes.find(q => q.id === source.id).reference, /superseded/i);
assert.equal(corrected.lines.filter(l => !l.superseded_at && l.slot_id === 'gpu_node').length, 1);
await applyCoreOffer(sql);
assert.deepEqual(await snapshot(), corrected);

const required = { node_cpu: 128, node_memory: 2048, node_boot_drive: 128, node_nvme: 512,
  node_frontend_nic: 128, node_power_cord: 640, node_integration: 64 };
function checkComponents(state) {
  for (const [slot, quantity] of Object.entries(required)) {
    const rows = state.lines.filter(l => state.report.active_bom_line_ids.includes(l.id) && l.slot_id === slot);
    assert.equal(rows.reduce((sum, l) => sum + Number(l.quantity), 0), quantity, slot);
    assert.ok(rows.filter(l => l.quote_item_id).every(l => l.unit_usd === null));
  }
}
checkComponents(offer);
checkComponents(corrected);
// Reconstruct the previous two-item DLC source, including a partial manual CPU allocation.
const dlc = corrected.quotes.find(q => q.seed_key === source.seed_key);
await sql`delete from deployment_bom_lines where quote_item_id in (
  select id from deployment_quote_items where quote_id = ${dlc.id} and position >= 2)`;
await sql`delete from deployment_quote_items where quote_id = ${dlc.id} and position >= 2`;
await sql`insert into deployment_bom_lines(deployment_id, phase_id, description, slot_id, quantity)
  values (${CORE_ID}, ${p.id}, 'Manual CPU allocation', 'node_cpu', 8)`;
await applyCoreOffer(sql);
const filled = await snapshot();
checkComponents(filled);
assert.deepEqual(filled.deployment, corrected.deployment);
assert.deepEqual(filled.phases, corrected.phases);
assert.equal(filled.items.filter(i => i.quote_id === dlc.id).length, 9);
assert.equal(filled.report.bom_total_usd, corrected.report.bom_total_usd);
assert.equal(Number(filled.lines.find(l => l.description === 'Manual CPU allocation').quantity), 8);
await applyCoreOffer(sql);
assert.deepEqual(await snapshot(), filled);

// The backup serializes source records and copied line notes as stored.
const caveat = /user budget|planning budget|not a (vendor )?quote|availability and pricing/i;
assert.doesNotMatch(JSON.stringify(offer), caveat);
const activeSystem = filled.lines.find(l => !l.superseded_at && l.slot_id === 'gpu_node');
const oldNotes = `User budget, not a quote. Dual Intel Xeon 6700-series sockets; confirm CPU SKUs and population of 32 DIMM slots, eight E1.S bays and two M.2 slots. Cold plates on CPUs, GPUs and NVSwitches.`;
await sql`update deployment_quotes set reference = 'SYS-422GS-NB3RT-LCC · planning budget',
  notes = ${`User budget only, not a vendor quote. Complete rack and onsite service required. Confirm configuration, availability and pricing. ${activeSystem.url}`}
  where id = ${dlc.id}`;
await sql`update deployment_quote_items set notes = ${oldNotes} where id = ${activeSystem.quote_item_id}`;
await sql`update deployment_bom_lines set notes = ${oldNotes} where id = ${activeSystem.id}`;
await sql`update deployment_bom_lines set notes = 'Keep custom delivery instructions' where description = 'Manual CPU allocation'`;
await applyCoreOffer(sql);
const direct = await snapshot();
assert.doesNotMatch(JSON.stringify(direct), caveat);
assert.equal(direct.lines.find(l => l.description === 'Manual CPU allocation').notes, 'Keep custom delivery instructions');
assert.match(direct.lines.find(l => l.id === activeSystem.id).notes, /NVSwitches/);
assert.deepEqual(direct.report, filled.report);
await applyCoreOffer(sql);
assert.deepEqual(await snapshot(), direct);
const { supplementCore } = await import('./bom-quotes/core-supplement.mjs');
// The supplement must respect prior manual quantities and never stack two lots.
await db.exec('begin');
await sql`insert into deployment_bom_lines(deployment_id,phase_id,slot_id,quantity,unit_usd,description)
  values (${CORE_ID}, ${p.id}, 'cabinet', 3, 10, 'Manual cabinets'),
         (${CORE_ID}, ${p.id}, 'wan_optics', 1, 100, 'Existing WAN lot')`;
await supplementCore(sql, CORE_ID);
const partial = (await snapshot()).report.rack_cabinets[0];
assert.equal(partial.slot_coverage.find(r => r.slot_id === 'wan_optics').usd, 100);
assert.equal(partial.slot_coverage.find(r => r.slot_id === 'cabinet').usd, 8 * 4269.99 + 30);
await db.exec('rollback');
await supplementCore(sql, CORE_ID);
const supplemented = await snapshot();
const [rack] = supplemented.report.rack_cabinets;
const addedCosts = { frontend_optics: 203542.65, wan_optics: 8484.51, cabinet: 46969.89 };
for (const [id, amount] of Object.entries(addedCosts)) {
  const row = rack.slot_coverage.find(r => r.slot_id === id);
  assert.equal(row.usd, amount);
  assert.equal(row.status, 'covered');
  assert.equal(row.required, row.allocated);
}
assert.equal(supplemented.report.bom_total_usd, 47970603.82); // Manual storage fixture
assert.equal(Math.round((47977166.20 + supplemented.report.bom_total_usd - direct.report.bom_total_usd) * 100), 4832467525);
assert.equal(rack.unquoted, 0);
assert.match(supplemented.lines.find(l => l.slot_id === 'cabinet' && !l.superseded_at).url, /cdw.com.*5211023/);
for (const feed of ['rack_pdu_a', 'rack_pdu_b']) {
  const row = rack.slot_coverage.find(r => r.slot_id === feed);
  assert.deepEqual([row.required, row.allocated, row.usd, row.status], [52, 12, 44256, 'short']);
}
assert.equal(rack.slot_coverage.find(s => s.slot_id === 'console_server').status, 'missing');
assert.equal(rack.slot_coverage.find(s => s.slot_id === 'storage_switch_power_cord').excluded_from_pricing, true);
await supplementCore(sql, CORE_ID);
assert.deepEqual(await snapshot(), supplemented);
// Recreate a previously supplemented phase and add a separate manual allocation.
const archived = supplemented.lines.filter(l => l.superseded_at && l.slot_id?.startsWith('rack_pdu_') && l.description.startsWith('PDU 24 socket'));
assert.equal(archived.reduce((n, l) => n + Number(l.quantity), 0), 32);
for (const line of archived) await sql`update deployment_bom_lines set superseded_at = null where id = ${line.id}`;
await sql`insert into deployment_bom_lines(deployment_id,phase_id,slot_id,quantity,description)
  values (${CORE_ID}, ${p.id}, 'rack_pdu_a', 2, 'Manual allocation')`;
await supplementCore(sql, CORE_ID);
const replayed = await snapshot();
const feeds = replayed.report.rack_cabinets[0].slot_coverage.filter(s => s.slot_id.startsWith('rack_pdu_'));
assert.deepEqual(Object.fromEntries(feeds.map(r => [r.slot_id, r.allocated])), { rack_pdu_a: 14, rack_pdu_b: 12 });
assert.equal(replayed.report.bom_total_usd, supplemented.report.bom_total_usd);
await supplementCore(sql, CORE_ID);
assert.deepEqual(await snapshot(), replayed);
const { resizeCore32 } = await import('./bom-quotes/core32-resize.mjs');
await resizeCore32(sql);
const resized = await snapshot();
const [plan32] = resized.report.rack_cabinets;
assert.equal(resized.report.bom_total_usd, 24434125.54);
assert.deepEqual(plan32.slot_coverage.filter(r => r.status !== "covered").map(r => r.slot_id), ["console_server", "integration_services", "configuration_services", "freight", "spares"]);
assert.equal(resized.deployment.nodes, 32);
assert.equal(resized.phases[0].nodes, 32);
assert.equal(Number(resized.deployment.deposit_usd), 10091520);
assert.equal(plan32.design.racks.length, 6);
const active32 = resized.lines.filter(l => resized.report.active_bom_line_ids.includes(l.id));
assert.ok(active32.every(l => !/VAST|STV-4526D|60A/i.test(`${l.part_number} ${l.description}`)));
for (const feed of ['rack_pdu_a','rack_pdu_b']) {
  const rows = active32.filter(l => l.slot_id === feed);
  assert.deepEqual(rows.map(l=>Number(l.quantity)).sort((a,b)=>a-b), [6,8,12]);
  assert.ok(rows.every(l => Number(l.unit_usd) === 6150 && l.description.includes('100 A')));
}
const cords = plan32.slot_coverage.find(s => s.slot_id === 'storage_switch_power_cord');
assert.deepEqual([cords.allocated,cords.usd],[16,164.8]);
await upgradeCore(sql);
await applyCoreOffer(sql);
await supplementCore(sql, CORE_ID);
await resizeCore32(sql);
assert.deepEqual(await snapshot(), resized);
await db.close();
