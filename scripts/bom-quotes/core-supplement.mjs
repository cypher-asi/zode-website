import { CORE_ID, CORE32_MARKER } from './core-upgrade.mjs';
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

const previousCabinetUrl = 'https://www.vertiv.com/en-us/products-catalog/facilities-enclosures-and-racks/racks-and-containment/VR3357/';
const cabinetUrl = 'https://www.cdw.com/product/vertiv-vr-rack-48u-server-rack-enclosure-800x1200mm-19-inch-cabinet/5211023';
const equipment = [
  { position: 0, slot_id: 'cabinet', part_number: 'VR3357', manufacturer: 'Vertiv', quantity: 11, unit_usd: 4269.99,
    description: 'Vertiv VR3357 48U cabinet, 800 × 1200 mm (CDW)',
    url: cabinetUrl },
];

// A single claim also protects later manual removals from schema replays.
export async function supplementCore(sql, coreId) {
  if (coreId !== CORE_ID) return;
  const targets = Object.entries(optics).flatMap(([slot_id, parts]) =>
    Object.entries(parts).map(([part_number, quantity]) => ({ slot_id, part_number, quantity })));
  const [target] = await sql`with target as (
    select d.id, p.id phase_id from deployments d join deployment_phases p on p.deployment_id = d.id
    where d.id = ${coreId} and d.platform = 'b300' and d.nodes = 64 and p.nodes = 64
      and not exists (select 1 from deployment_quotes where deployment_id = d.id and seed_key = ${CORE32_MARKER})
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
  ), allocated as (insert into deployment_bom_lines(deployment_id, phase_id, position, slot_id, quote_item_id,
    part_number, manufacturer, description, quantity, unit_usd, notes, url)
    select t.id, t.phase_id, (select coalesce(max(position),-1) from active) + row_number() over(order by a.slot_id, a.part_number),
      a.slot_id, a.id, a.part_number, a.manufacturer, a.description, a.quantity, a.unit_usd, a.notes, a.url
    from allocations a cross join target t where a.quantity > 0) select phase_id from target`;
  if (target) await supplementNetwork(sql, coreId, target.phase_id);
}

// A separate claim upgrades v1 installations without replaying earlier allocations.
async function supplementNetwork(sql, coreId, phaseId) {
  await sql`with equipment as (
    select id, deployment_id from deployment_quotes
    where deployment_id = ${coreId} and seed_key = 'core:64-equipment-v1'
  ), claim as (
    insert into deployment_quotes(deployment_id, vendor, reference, seed_key, position)
    select deployment_id, 'Server Rack Online', 'CORE 64 network rack PDUs', 'core:64-network-pdu-v1',
      (select max(position)+1 from deployment_quotes where deployment_id = ${coreId})
    from equipment on conflict (seed_key) do nothing returning id
  ), cabinet as (
    select i.id from deployment_quote_items i join equipment e on e.id = i.quote_id cross join claim
    where i.position = 0 and i.part_number = 'VR3357'
  ), fix_item as (
    update deployment_quote_items set url = ${cabinetUrl}
    where id in (select id from cabinet) and url = ${previousCabinetUrl}
  ), fix_line as (
    update deployment_bom_lines set url = ${cabinetUrl} where phase_id = ${phaseId}
      and quote_item_id in (select id from cabinet) and slot_id = 'cabinet'
      and part_number = 'VR3357' and url = ${previousCabinetUrl}
  ), item as (
    insert into deployment_quote_items(quote_id, section, part_number, manufacturer, description, quantity, unit_usd, url)
    select id, 'Network rack power', 'STV-4526D', 'Server Technology',
      'Network rack PDU, 17.3 kW, 208V three-phase, 60A', 24, 3688, 'https://www.server-rack-online.com/stv-4526d/'
    from claim returning *
  ), active as (
    select l.*, q.seed_key from deployment_bom_lines l
    left join deployment_quote_items i on i.id = l.quote_item_id
    left join deployment_quotes q on q.id = i.quote_id
    where l.phase_id = ${phaseId} and l.superseded_at is null
  ), unconfirmed as (
    select id from active where seed_key in ('pegatron-260903-1227','core:pegatron-260903-1227')
      and slot_id in ('rack_pdu_a','rack_pdu_b') and unit_usd is null
      and description = 'PDU 24 socket (with IEC industrial plug adapter cable, 4m cord)'
  ), retired as (
    -- Also correct sites that already claimed the network supplement. Keep the
    -- quote and its allocations for audit, not as evidence of supply.
    update deployment_bom_lines set superseded_at = now()
    where id in (select id from unconfirmed) and superseded_at is null
  ), remaining as (
    select f.slot_id, 12 - coalesce(sum(a.quantity),0) as quantity
    from (values ('rack_pdu_a'), ('rack_pdu_b')) f(slot_id)
    left join active a on a.slot_id = f.slot_id
      and not exists (select 1 from unconfirmed u where u.id = a.id)
    group by f.slot_id
  ) insert into deployment_bom_lines(deployment_id, phase_id, position, slot_id, quote_item_id,
      part_number, manufacturer, description, quantity, unit_usd, url)
    select ${coreId}, ${phaseId}, (select coalesce(max(position),-1) from active) + row_number() over(order by r.slot_id),
      r.slot_id, i.id, i.part_number, i.manufacturer, i.description, r.quantity, i.unit_usd, i.url
    from remaining r cross join item i where r.quantity > 0 and not exists
      (select 1 from active where description = 'Section subtotal: PDUs, racks and console server above')`;
}
