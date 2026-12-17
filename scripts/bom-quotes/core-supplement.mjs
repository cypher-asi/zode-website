import { SUPERMICRO } from './supermicro.mjs';

// Only use the mapped detail rows. The summary and alternative packages
// overlap these prices and are not additional equipment.
const optics = {
  frontend_optics: {
    'MMS4X00-NM-T-EO': 216, 'MMS1X00-NS400-T-EO': 164, 'MMS1V00-WM-EO': 12,
    'MFP7E40-N010-EO': 10, 'MFP7E40-N020-EO': 10,
  },
  wan_optics: { 'MMA1L10-CR-EO': 2, 'MMS1V70-CM-EO': 4, 'FN-TRAN-QSFP28-DR': 4 },
};

const equipment = [
  { position: 0, slot_id: 'cabinet', part_number: 'VR3357', manufacturer: 'Vertiv', quantity: 11, unit_usd: 4269.99,
    description: 'Vertiv VR3357 48U cabinet, 800 × 1200 mm (CDW)',
    url: 'https://www.vertiv.com/en-us/products-catalog/facilities-enclosures-and-racks/racks-and-containment/VR3357/' },
];

// A single claim also protects later manual removals from schema replays.
export async function supplementCore(sql, coreId) {
  const targets = Object.entries(optics).flatMap(([slot_id, parts]) =>
    Object.entries(parts).map(([part_number, quantity]) => ({ slot_id, part_number, quantity })));
  await sql`with target as (
    select d.id, p.id phase_id from deployments d join deployment_phases p on p.deployment_id = d.id
    where d.id = ${coreId} and d.platform = 'b300' and d.nodes = 64 and p.nodes = 64
      and p.platform = 'b300' and p.cluster_copies = 1
      and not exists (select 1 from deployment_phases x where x.deployment_id = d.id and x.id <> p.id)
      and exists (select 1 from deployment_quotes q where q.deployment_id = d.id and q.seed_key = ${SUPERMICRO.seed_key})
  ), active as (
    select l.* from deployment_bom_lines l join target t on l.phase_id = t.phase_id
    where l.superseded_at is null
  ), claim as (
    insert into deployment_quotes(deployment_id, vendor, reference, seed_key, position)
    select id, 'Supplier listings', 'CORE 64 rack equipment', 'core:64-equipment-v1',
      (select coalesce(max(position),-1)+1 from deployment_quotes where deployment_id = target.id)
    from target on conflict (seed_key) do nothing returning id, deployment_id
  ), requested as (
    select * from jsonb_to_recordset(${JSON.stringify(targets)}::jsonb) as s(slot_id text, part_number text, quantity int)
  ), matched as (
    select s.slot_id, s.quantity, i.id, i.part_number, i.manufacturer, i.description, i.unit_usd, i.notes, i.url
    from claim c join deployment_quotes q on q.deployment_id = c.deployment_id
    join deployment_quote_items i on i.quote_id = q.id join requested s on s.part_number = i.part_number
    where q.seed_key in ('computacenter-64-node-v1.2','core:computacenter-64-node-v1.2')
      and i.unit_usd > 0 and i.quantity >= s.quantity
      and not exists (select 1 from active a where a.slot_id = s.slot_id or a.quote_item_id = i.id
        or a.part_number = i.part_number or a.part_number = '0577100' or a.description = 'AMAX Cluster')
  ), lots as (
    select slot_id from matched m group by slot_id
    having count(*) = count(distinct part_number)
      and count(*) = (select count(*) from requested r where r.slot_id = m.slot_id)
  ), hardware as (
    select * from jsonb_to_recordset(${JSON.stringify(equipment)}::jsonb) as h(position int, slot_id text,
      part_number text, manufacturer text, description text, quantity int, unit_usd numeric, url text)
  ), added as (
    insert into deployment_quote_items(quote_id, position, section, part_number, manufacturer, description, quantity, unit_usd, url)
    select c.id, h.position, 'Rack equipment', h.part_number, h.manufacturer, h.description, h.quantity, h.unit_usd, h.url
    from claim c cross join hardware h returning *
  ), allocations as (
    select m.* from matched m join lots using(slot_id)
    union all
    select h.slot_id, i.quantity - coalesce((select sum(a.quantity) from active a where a.slot_id = h.slot_id),0),
      i.id, i.part_number, i.manufacturer, i.description, i.unit_usd, i.notes, i.url
    from added i join hardware h using(position)
    where not exists (select 1 from active where description = 'Section subtotal: PDUs, racks and console server above')
  ) insert into deployment_bom_lines(deployment_id, phase_id, position, slot_id, quote_item_id,
    part_number, manufacturer, description, quantity, unit_usd, notes, url)
    select t.id, t.phase_id, (select coalesce(max(position),-1) from active) + row_number() over(order by a.slot_id, a.part_number),
      a.slot_id, a.id, a.part_number, a.manufacturer, a.description, a.quantity, a.unit_usd, a.notes, a.url
    from allocations a cross join target t where a.quantity > 0`;
}
