import { randomUUID } from 'node:crypto';
import { CORE_ID, CORE32_MARKER } from './core-upgrade.mjs';
import { SUPERMICRO } from './supermicro.mjs';

// Neon HTTP cannot pause an open transaction to run the JS scheduler. Record row
// versions first, then compare the complete input set when claiming the revision.
export async function resizeCore32(sql) {
  const [deployment] = await sql`select d.*, xmin::text as version from deployments d
    where id = ${CORE_ID} and platform = 'b300' and nodes = 64
      and not exists (select 1 from deployment_quotes where deployment_id = d.id and seed_key = ${CORE32_MARKER})`;
  if (!deployment) return;
  const [phases, quotes, items, lines] = await sql.transaction([
    sql`select p.*, xmin::text as version from deployment_phases p where deployment_id = ${CORE_ID}`,
    sql`select q.*, xmin::text as version from deployment_quotes q where deployment_id = ${CORE_ID}`,
    sql`select i.*, i.xmin::text as version from deployment_quote_items i join deployment_quotes q on q.id = i.quote_id where q.deployment_id = ${CORE_ID}`,
    sql`select l.*, xmin::text as version from deployment_bom_lines l where deployment_id = ${CORE_ID} order by position, id`,
  ], { readOnly: true, isolationLevel: 'RepeatableRead' });
  const [phase] = phases;
  if (phases.length !== 1 || phase.platform !== 'b300' || phase.nodes !== 64 || phase.cluster_copies !== 1 ||
      !quotes.some(q => q.seed_key === SUPERMICRO.seed_key)) return;

  const versions = [deployment, ...phases, ...quotes, ...items, ...lines].map(r => `${r.id}:${r.version}`).sort();
  const { HOURS_PER_MONTH } = await import('../../src/features/deployments/types.ts');
  const { schedule32 } = await import('./core32-schedule.mjs');
  const { allocations, retireIds, mw } = await schedule32({ deployment, phase, quotes, items, lines: lines.filter(l => l.phase_id === phase.id) });
  const existingIds = new Set(items.map(i => i.id));
  const activeIds = new Set(lines.filter(l => l.phase_id === phase.id && !l.superseded_at).map(l => l.id));
  if (!Number.isFinite(Number(mw)) || !(mw > 0) || retireIds.some(id => !activeIds.has(id))) {
    throw new Error('Invalid CORE 32 schedule: check phase power and retirement IDs');
  }
  const rows = allocations.map((a, position) => {
    if (a.quote_item_id !== null && !existingIds.has(a.quote_item_id)) throw new Error('CORE allocation references an unknown quote item');
    return { ...a, position, new_item: a.quote_item_id === null, quote_item_id: a.quote_item_id ?? randomUUID() };
  });

  const [[result]] = await sql.transaction([sql`with versions(id, version) as (
    select id, xmin from deployments where id = ${CORE_ID}
    union all select id, xmin from deployment_phases where deployment_id = ${CORE_ID}
    union all select id, xmin from deployment_quotes where deployment_id = ${CORE_ID}
    union all select i.id, i.xmin from deployment_quote_items i join deployment_quotes q on q.id = i.quote_id where q.deployment_id = ${CORE_ID}
    union all select id, xmin from deployment_bom_lines where deployment_id = ${CORE_ID}
  ), claim as (
    insert into deployment_quotes(deployment_id, vendor, reference, notes, seed_key, position)
    select ${CORE_ID}, 'Planning allowances', 'CORE 32 DLC', 'Custom planning allowances, not supplier quotes. See item notes and source links.',
      ${CORE32_MARKER}, (select coalesce(max(position), -1)+1 from deployment_quotes where deployment_id = ${CORE_ID})
    where array(select id::text || ':' || version::text collate "C" as v from versions order by v) = ${versions}::text[]
    on conflict (seed_key) do nothing returning id, deployment_id
  ), resized as (
    update deployment_phases p set nodes = 32, mw = ${mw}, name = ${phase.name?.replace(/\b64(?=\s*nodes?\b)/i, '32') ?? null},
      cluster_config = coalesce(p.cluster_config, '{}') || '{"layout":"core","nodes":32,"storagePerNode":0}'::jsonb,
      config_overrides = coalesce(p.config_overrides, '{}') || '{"storageTbPerNode":0}'::jsonb,
      rfs_on = date '2027-02-01', price_gpu_hr = 5, deposit_pct = 30
    from claim c where p.deployment_id = c.deployment_id and p.id = ${phase.id} returning p.*
  ), terms as (
    update deployments d set nodes = 32, name = ${deployment.name.replace(/\b64(?=\s*nodes?\b)/i, '32')}, storage_tb_per_node = 0,
      price_gpu_hr = 5, deposit_pct = 30, deposit_usd = 256 * 5 * ${HOURS_PER_MONTH}::numeric * coalesce(p.term_months, d.term_months) * 0.30
    from resized p where d.id = p.deployment_id
  ), source as (
    select * from jsonb_to_recordset(${JSON.stringify(rows)}::jsonb) as r(position int, new_item boolean, slot_id text,
      quote_item_id uuid, part_number text, manufacturer text, description text, quantity numeric, unit_usd numeric, url text, notes text)
  ), added as (
    insert into deployment_quote_items(id, quote_id, position, section, part_number, manufacturer, description, quantity, unit_usd, url, notes)
    select r.quote_item_id, c.id, r.position, 'Planning allowances', r.part_number, r.manufacturer, r.description, r.quantity, r.unit_usd, r.url, r.notes
    from claim c cross join source r where r.new_item returning id
  ), archived as (
    update deployment_bom_lines l set superseded_at = now() from resized p
    where l.deployment_id = p.deployment_id and l.phase_id = p.id and l.superseded_at is null and l.id = any(${retireIds}::uuid[])
  ), placed as (
    insert into deployment_bom_lines(deployment_id, phase_id, position, slot_id, quote_item_id, part_number, manufacturer, description, quantity, unit_usd, url, notes)
    select p.deployment_id, p.id, (select coalesce(max(position), -1)+1 from deployment_bom_lines where phase_id = p.id) + r.position,
      r.slot_id, r.quote_item_id, r.part_number, r.manufacturer, r.description, r.quantity, r.unit_usd, r.url, r.notes
    from resized p cross join source r where not r.new_item or r.quote_item_id in (select id from added)
  ) select exists(select 1 from claim) as applied`], { isolationLevel: 'Serializable' });
  if (!result.applied) {
    const [marker] = await sql`select id from deployment_quotes where deployment_id = ${CORE_ID} and seed_key = ${CORE32_MARKER}`;
    if (!marker) throw new Error('CORE 32 inputs changed or marker belongs to another deployment; inspect and retry migration');
  }
}
