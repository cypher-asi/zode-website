import { SUPERMICRO } from "./supermicro.mjs";
import './register.mjs';
import { CLUSTER } from './shared.mjs';

import { randomUUID } from 'node:crypto';
import { QUOTES } from './index.mjs';
import { coreHardware, itemsOf, linesOf } from './allocate.mjs';
import { isRetiredSlot } from '../../src/features/deployments/bom/retiredSlots.ts';

export const CORE32_MARKER = 'core:32-dlc-v1';
export const CORE_ID = '78ee53be-95d8-42f4-9424-f673a3770f9b';

// Match the previous seed text, not arbitrary text containing pricing terminology.
const oldDlcReference = 'SYS-422GS-NB3RT-LCC · planning budget';
const oldDlcNotes = 'User budget only, not a vendor quote. Complete rack and onsite service required. Confirm configuration, availability and pricing. https://www.supermicro.com/en/products/system/gpu/4u/sys-422gs-nb3rt-lcc';
const oldSystemNote = 'User budget, not a quote. Dual Intel Xeon 6700-series sockets; confirm CPU SKUs and population of 32 DIMM slots, eight E1.S bays and two M.2 slots. Cold plates on CPUs, GPUs and NVSwitches.';
const oldIncludedNote = 'Included in server per user. CORE design requirement; confirm exact configuration with Supermicro.';
const oldHistorical = 'Historical air-cooled budget; superseded by the liquid-cooled planning budget.';
const historical = 'Historical air-cooled system; superseded by the liquid-cooled system.';

// Only migrate the original single-phase deployment, never a similarly named copy.
export async function coreUpgrade(d, phases) {
  const [p] = phases;
  if (d?.id !== CORE_ID || d.platform !== 'b300' || d.nodes !== 32 ||
      !/^CORE(?:\s*[-–·]\s*32 nodes)?$/i.test(d.name.trim()) || phases.length !== 1 ||
      p.platform !== 'b300' || p.nodes !== 32 || p.cluster_copies !== 1 ||
      (p.cluster_config && p.cluster_config.nodes !== 32)) return null;
  const { phaseMw } = await import('../../src/features/deployments/bom/phase.ts');
  const { readConfiguration, readOverrides } = await import('../../src/features/deployments/config/catalog.ts');
  const deployment = { ...d, name: d.name.replace(/32/, '64'), nodes: 64,
    storageTbPerNode: d.storage_tb_per_node, configuration: readConfiguration(d.configuration) };
  const phase = { ...p, name: p.name?.replace(/\b32(?=\s*nodes?\b)/i, '64') ?? null,
    nodes: 64, configOverrides: readOverrides(p.config_overrides),
    cluster_config: { ...CLUSTER, ...p.cluster_config, layout: 'core', nodes: 64, rackU: 48,
      density: 8, oversubscription: 1, fabric: 'infiniband', storagePerNode: p.config_overrides?.storageTbPerNode ?? d.storage_tb_per_node } };
  phase.mw = phaseMw(deployment, phase);
  return { deployment, phase };
}

const PEG = 'pegatron-260903-1227';
const CC = 'computacenter-64-node-v1.2';
const AMAX = 'amax-730240';

// Seed keys are globally unique. Never appropriate another deployment's quote.
export function coreQuoteRows(quotes, stored) {
  const additions = [], rows = [], candidates = [], originals = new Map();
  for (const key of [PEG, CC, AMAX]) {
    const seed = QUOTES.get(key);
    const prior = quotes.find(q => [key, `core:${key}`].includes(q.seed_key));
    if (!prior && key === AMAX) continue;
    const quoteId = prior?.id ?? randomUUID();
    if (!prior) additions.push({ ...seed, sections: undefined, id: quoteId,
      seed_key: `core:${key}`, position: quotes.length + additions.length });
    const before = itemsOf(seed, 32);
    itemsOf(seed, 64).forEach((item, position) => {
      const match = stored.find(i => i.quote_id === quoteId && i.position === position &&
        i.description === item.description && i.part_number === item.partNumber);
      if (prior && !match) return; // Never reconstruct a removed or edited source.
      if (match) {
        item.id = match.id;
        item.quantity = Math.min(item.quantity, Number(match.quantity));
        item.unitUsd = match.unit_usd == null ? null : Number(match.unit_usd);
        originals.set(item.id, linesOf([{ ...before[position], id: item.id }]));
      } else {
        rows.push({ ...item, position, quote_id: quoteId, part_number: item.partNumber,
          unit_usd: item.unitUsd, lead_time: item.lead, notes: [item.notes, item.excluded].filter(Boolean).join(' ') || null });
      }
      if (key !== AMAX) candidates.push(item);
    });
  }
  return { additions, rows, candidates, originals };
}

// Recognize only the previous single-cluster migration, not manual MW edits.
async function expansionUpgrade(d, phases) {
  const [p] = phases;
  if (d.nodes !== 64 || d.platform !== 'b300' || phases.length !== 1 || p.nodes !== 64 ||
      p.platform !== 'b300' || p.cluster_copies !== 1 || Number(p.mw) !== 0.97 ||
      p.cluster_config?.layout !== 'core' || p.cluster_config.nodes !== 64) return null;
  const { phaseMw } = await import('../../src/features/deployments/bom/phase.ts');
  const { readConfiguration, readOverrides } = await import('../../src/features/deployments/config/catalog.ts');
  const deployment = { ...d, storageTbPerNode: d.storage_tb_per_node, configuration: readConfiguration(d.configuration) };
  const phase = { ...p, configOverrides: readOverrides(p.config_overrides) };
  phase.mw = phaseMw(deployment, phase);
  return { deployment, phase, expansion: true };
}

const expansionSlots = new Set(['oob_switch', 'fabric_manager', 'edge_router', 'firewall', 'storage_node']);

export async function coreBom(upgrade, quotes, items, lines) {
  const { phasePlan } = await import('../../src/features/deployments/bom/phase.ts');
  const { requiredSlots } = await import('../../src/features/deployments/bom/slots.ts');
  const { deployment, phase } = upgrade;
  const plan = phasePlan(deployment, { ...phase, clusterConfig: phase.cluster_config, clusterCopies: 1 });
  const { additions, rows, candidates, originals } = coreQuoteRows(quotes, items);
  const superseded = [], retained = [];
  for (const line of lines) {
    if (isRetiredSlot(line.slot_id) || line.superseded_at) continue;
    // Only retire exact imported allocations. Preserve edits, including null vs zero.
    const original = originals.get(line.quote_item_id)?.find(l => l.slot_id === line.slot_id);
    if (!upgrade.expansion && original && original.quantity === Number(line.quantity) &&
        original.description === line.description && original.part_number === line.part_number &&
        original.notes === line.notes && original.manufacturer === line.manufacturer && original.url === line.url &&
        (original.unit_usd == null ? line.unit_usd == null : line.unit_usd != null &&
          Math.abs(original.unit_usd - Number(line.unit_usd)) < 0.000001)) {
      superseded.push(line.id);
    } else retained.push(line);
  }
  // A manually repriced AMAX bundle is indivisible. Do not stack a second
  // network over it or infer how many units the override buys.
  const keepBundle = retained.some(l => l.part_number === '0577100' || l.description === 'AMAX Cluster');
  const gaps = new Map(plan.model.networkFit.unplaced.map(i => [i.slot, i.quantity]));
  const requirements = requiredSlots(plan.sizing, plan.config).filter(({ slot }) => {
    // Only add newly placed equipment on replay; never refill unrelated edits.
    if (upgrade.expansion && !expansionSlots.has(slot.id)) return false;
    // Full-system services and optics still need independent scoping.
    if (slot.section === 'services' || ['wan_optics', 'frontend_optics', 'storage_install'].includes(slot.id)) return false;
    return !keepBundle || ['compute', 'rack', 'storage', 'management'].includes(slot.section);
  }).map(row => ({ ...row, qty: row.qty - (gaps.get(row.slot.id) ?? 0) })).filter(row => row.qty > 0);
  if (upgrade.expansion) {
    // Do not recreate missing sources or replace existing 64-node lines.
    const existing = new Set(items.map(i => i.id));
    const allocations = coreHardware(candidates.filter(i => existing.has(i.id)), requirements, retained);
    return { additions: [], rows: [], superseded, allocations, retained };
  }
  const allocations = coreHardware(candidates, requirements, retained);
  return { additions, rows, superseded, allocations, retained };
}

export async function upgradeCore(sql) {
  const [d] = await sql`select * from deployments where id = ${CORE_ID} and nodes in (32, 64)
    and not exists (select 1 from deployment_quotes where deployment_id = ${CORE_ID} and seed_key = ${CORE32_MARKER})`;
  if (!d) return;
  const phases = await sql`select * from deployment_phases where deployment_id = ${CORE_ID}`;
  const upgrade = d.nodes === 64 ? await expansionUpgrade(d, phases) : await coreUpgrade(d, phases);
  if (!upgrade) return;
  const { deployment, phase } = upgrade;
  const [quotes, items, lines] = await sql.transaction([
    sql`select * from deployment_quotes where deployment_id = ${CORE_ID}`,
    sql`select i.* from deployment_quote_items i join deployment_quotes q on q.id = i.quote_id where q.deployment_id = ${CORE_ID}`,
    sql`select * from deployment_bom_lines where phase_id = ${phase.id}`,
  ], { readOnly: true });
  const { additions, rows, superseded, allocations } = await coreBom(upgrade, quotes, items, lines);
  // One atomic statement. Every write depends on winning the node-count or legacy MW transition.
  await sql`with upgraded as (
    update deployments set nodes = 64, name = ${deployment.name}
    where id = ${CORE_ID} and nodes = ${d.nodes} and name = ${d.name}
      and not exists (select 1 from deployment_quotes where deployment_id = ${CORE_ID} and seed_key = ${CORE32_MARKER})
      and exists (select 1 from deployment_phases where id = ${phase.id} and nodes = ${d.nodes}
        and mw is not distinct from ${phases[0].mw}::numeric)
    returning id
  ), resized as (
    update deployment_phases set nodes = 64, name = ${phase.name}, mw = ${phase.mw},
      cluster_config = ${JSON.stringify(phase.cluster_config)}::jsonb
      where id = ${phase.id} and nodes = ${d.nodes} and mw is not distinct from ${phases[0].mw}::numeric
        and deployment_id in (select id from upgraded) returning id
  ), new_quotes as (
    insert into deployment_quotes (id, deployment_id, position, vendor, reference, quoted_on, valid_until, quoted_total_usd, notes, seed_key)
    select q.id, d.id, q.position, q.vendor, q.reference, q.quoted_on, q.valid_until, q.quoted_total_usd, q.notes, q.seed_key
    from upgraded d cross join jsonb_populate_recordset(null::deployment_quotes, ${JSON.stringify(additions)}::jsonb) q
    returning id
  ), new_items as (
    insert into deployment_quote_items (id, quote_id, position, section, part_number, manufacturer, description, quantity, unit_usd, lead_time, notes, url)
    select i.id, i.quote_id, i.position, i.section, i.part_number, i.manufacturer, i.description, i.quantity, i.unit_usd, i.lead_time, i.notes, i.url
    from jsonb_populate_recordset(null::deployment_quote_items, ${JSON.stringify(rows)}::jsonb) i join new_quotes q on q.id = i.quote_id
  ), archived as (
    update deployment_bom_lines set superseded_at = now() where phase_id in (select id from resized) and id = any(${superseded}::uuid[])
  ) insert into deployment_bom_lines (deployment_id, phase_id, position, slot_id, quote_item_id, part_number, manufacturer, description, quantity, unit_usd, notes, url)
    select ${CORE_ID}, p.id, ${lines.length}::int + row_number() over (), l.slot_id, l.quote_item_id, l.part_number, l.manufacturer, l.description, l.quantity, l.unit_usd, l.notes, l.url
    from resized p cross join jsonb_populate_recordset(null::deployment_bom_lines, ${JSON.stringify(allocations)}::jsonb) l`;
}

// Run after both legacy resize paths. The unique quote claims this migration
// once, so later edits to terms and allocations survive schema replays.
export async function applyCoreOffer(sql) {
  const { HOURS_PER_MONTH } = await import('../../src/features/deployments/types.ts');
  const items = itemsOf(SUPERMICRO, 64).map((item, position) => ({
    ...item, position, part_number: item.partNumber, unit_usd: item.unitUsd, slot_id: Object.keys(item.fills)[0] ?? null,
  }));
  await sql`with target as (
    select d.id, p.id phase_id, coalesce(p.term_months, d.term_months) months
    from deployments d join deployment_phases p on p.deployment_id = d.id
    where d.id = ${CORE_ID} and d.nodes = 64 and d.platform = 'b300'
      and not exists (select 1 from deployment_quotes where deployment_id = d.id and seed_key = ${CORE32_MARKER})
      and p.nodes = 64 and p.platform = 'b300' and p.cluster_copies = 1
      and not exists (select 1 from deployment_phases other where other.deployment_id = d.id and other.id <> p.id)
  ), legacy as (
    select q.id from deployment_quotes q join target t on t.id = q.deployment_id
    where q.seed_key = 'core:supermicro-822gs-nb3rt'
  ), dlc as (
    select q.id from deployment_quotes q join target t on t.id = q.deployment_id
    where q.seed_key = ${SUPERMICRO.seed_key}
  ), refresh_quote as (
    update deployment_quotes q set
      reference = case when q.reference = ${oldDlcReference} then ${SUPERMICRO.reference} else q.reference end,
      notes = case when q.notes = ${oldDlcNotes} then ${SUPERMICRO.notes} else q.notes end
    from dlc where q.id = dlc.id and (q.reference = ${oldDlcReference} or q.notes = ${oldDlcNotes})
  ), note_changes as (
    select i.id, n.* from dlc join deployment_quote_items i on i.quote_id = dlc.id
    cross join (values (${oldSystemNote}::text, ${items[0].notes}::text),
                       (${oldIncludedNote}::text, ${items[2].notes}::text)) n(previous, replacement)
  ), refresh_items as (
    update deployment_quote_items i set notes = n.replacement from note_changes n
    where i.id = n.id and i.notes = n.previous
  ), refresh_copies as (
    update deployment_bom_lines l set notes = n.replacement from note_changes n, target t
    where l.quote_item_id = n.id and l.notes = n.previous and l.deployment_id = t.id and l.phase_id = t.phase_id
  ), refresh_history as (
    update deployment_quotes q set notes = ${historical}::text || substr(q.notes, length(${oldHistorical}::text) + 1)
    from legacy where q.id = legacy.id and exists (select 1 from dlc)
      and (q.notes = ${oldHistorical} or starts_with(q.notes, ${oldHistorical + ' '}))
  ), offer as (
    insert into deployment_quotes(deployment_id, vendor, reference, notes, seed_key, quoted_total_usd, position)
    select id, ${SUPERMICRO.vendor}, ${SUPERMICRO.reference}, ${SUPERMICRO.notes}, ${SUPERMICRO.seed_key}, ${SUPERMICRO.quoted_total_usd},
      (select coalesce(max(position), -1)+1 from deployment_quotes where deployment_id = target.id)
    from target on conflict (seed_key) do nothing returning id, deployment_id
  ), claimed as (
    select t.*, l.id legacy_id from target t
    join offer o on o.deployment_id = t.id left join legacy l on true
  ), historical as (
    update deployment_quotes q set reference = concat('Superseded: ', q.reference),
      notes = concat_ws(' ', ${historical}::text, q.notes)
    from claimed c where q.id = c.legacy_id
  ), terms as (
    update deployments d set price_gpu_hr = 5, deposit_pct = 30,
      deposit_usd = 512 * 5 * ${HOURS_PER_MONTH}::numeric * t.months * 0.30
    from claimed t where d.id = t.id and t.legacy_id is null returning d.id
  ), scheduled as (
    update deployment_phases p set rfs_on = date '2027-02-01', price_gpu_hr = 5, deposit_pct = 30
    from claimed c join terms on terms.id = c.id where p.id = c.phase_id
  ), archived as (
    update deployment_bom_lines l set superseded_at = now()
    from claimed c, deployment_quote_items i join deployment_quotes q on q.id = i.quote_id
    where l.phase_id = c.phase_id and l.deployment_id = c.id and q.deployment_id = c.id
      and l.superseded_at is null and l.quote_item_id = i.id
      and (q.id = c.legacy_id or (c.legacy_id is null and q.vendor = 'Pegatron'
        and i.section = 'AI Server (L6 or L7 Barebone)'))
    returning l.id
  ), destinations as (
    select o.id quote_id, o.deployment_id, 0 first_position from offer o
    union all
    -- The original DLC seed had only the system and baseboard. Backfill it
    -- without claiming the offer again or reapplying its commercial terms.
    select q.id, q.deployment_id, 2 from deployment_quotes q join target t on t.id = q.deployment_id
    where q.seed_key = ${SUPERMICRO.seed_key}
      and not exists (select 1 from deployment_quote_items i where i.quote_id = q.id and i.position >= 2)
  ), source as (
    select * from jsonb_to_recordset(${JSON.stringify(items)}::jsonb) as s(
      id uuid, position int, section text, part_number text, manufacturer text,
      description text, quantity numeric, unit_usd numeric, notes text, url text, slot_id text)
  ), added as (
    insert into deployment_quote_items(id, quote_id, position, section, part_number, manufacturer, description, quantity, unit_usd, notes, url)
    -- Stable item IDs let concurrent backfills compete for the same rows.
    select md5(d.quote_id::text || ':' || s.slot_id)::uuid, d.quote_id, s.position, s.section,
      s.part_number, s.manufacturer, s.description, s.quantity, s.unit_usd, s.notes, s.url
    from destinations d join source s on s.position >= d.first_position
    on conflict (id) do nothing returning *
  ), coverage as (
    -- Sibling CTEs see the pre-update snapshot, including just-archived lines.
    select l.slot_id, sum(l.quantity) quantity from deployment_bom_lines l
    join target t on t.phase_id = l.phase_id and t.id = l.deployment_id
    where l.superseded_at is null and not exists (select 1 from archived a where a.id = l.id)
    group by l.slot_id
  ) insert into deployment_bom_lines(deployment_id, phase_id, position, slot_id, quote_item_id,
      part_number, manufacturer, description, quantity, unit_usd, notes, url)
    select t.id, t.phase_id, a.position, s.slot_id, a.id, a.part_number, a.manufacturer,
      a.description, a.quantity - coalesce(c.quantity, 0), a.unit_usd, a.notes, a.url
    from added a join source s on s.position = a.position cross join target t
    left join coverage c on c.slot_id = s.slot_id
    where a.quantity > coalesce(c.quantity, 0)`;
}
