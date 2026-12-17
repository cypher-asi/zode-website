import './register.mjs';
import { apportion } from './allocate.mjs';
import { power32, switchCords } from './core32-power.mjs';
const { phasePlan, phaseMw } = await import('../../src/features/deployments/bom/phase.ts');
const { requiredSlots } = await import('../../src/features/deployments/bom/slots.ts');
const { readConfiguration, readOverrides } = await import('../../src/features/deployments/config/catalog.ts');

// Use the installed source lines, not a new vendor quote. Historical quantities
// stay in the source workbook. The WAN endpoints and fixed infrastructure do
// not shrink with the host count. Scale the host-facing Ethernet lot separately.
const generated = new Set(['pegatron-260903-1227', 'computacenter-64-node-v1.2',
  'supermicro-422gs-nb3rt-lcc', '64-equipment-v1', '64-network-pdu-v1']);
const removed = new Set(['storage_node', 'storage_install', 'storage_fabric_switch']);
const power = new Set(power32.map(p => p.slot_id));

export function schedule32({ deployment, phase, quotes, items, lines }) {
  const d = { ...deployment, nodes: 32, storageTbPerNode: 0, configuration: readConfiguration(deployment.configuration) };
  const p = { ...phase, nodes: 32, clusterCopies: 1, clusterConfig: { ...phase.cluster_config, layout: 'core', nodes: 32, storagePerNode: 0 },
    configOverrides: { ...readOverrides(phase.config_overrides), storageTbPerNode: 0 } };
  const { sizing, config } = phasePlan(d, p);
  const keys = new Map(quotes.map(q => [q.id, q.seed_key?.replace(/^core:/, '')]));
  const source = new Map(items.map(i => [i.id, keys.get(i.quote_id)]));
  const retireIds = [], manual = new Map(), candidates = new Map();
  for (const row of lines) {
    if (row.superseded_at || row.phase_id !== phase.id) continue;
    const slot = row.slot_id;
    // Keep manual history, including obsolete storage and superseded power,
    // but never let it count as an installed 100 A device or active VAST.
    if (removed.has(slot) || power.has(slot) || row.part_number === 'STV-4526D') {
      retireIds.push(row.id);
      continue;
    }
    if (!generated.has(source.get(row.quote_item_id))) {
      manual.set(slot, (manual.get(slot) ?? 0) + Number(row.quantity));
      continue;
    }
    retireIds.push(row.id);
    if (!candidates.has(slot)) candidates.set(slot, []);
    candidates.get(slot).push(row);
  }
  const allocations = [...power32];
  for (const { slot, qty } of requiredSlots(sizing, config)) {
    const need = qty - (manual.get(slot.id) ?? 0);
    if (need <= 0 || power.has(slot.id)) continue;
    if (slot.id === switchCords.slot_id) {
      allocations.push({ ...switchCords, quantity: need });
      continue;
    }
    const rows = candidates.get(slot.id) ?? [];
    if (!rows.length) continue;
    // Preserve the source mix for the two patch lengths and OOB lots.
    const units = apportion(need, rows.map(row => Number(row.quantity)));
    rows.forEach((row, index) => {
      const quantity = slot.unit !== 'lot' ? units[index] : slot.id === 'frontend_optics'
        ? Math.ceil(Number(row.quantity) / 2) : Number(row.quantity);
      if (quantity > 0) allocations.push({ ...row, quantity });
    });
  }
  return { allocations, retireIds, mw: phaseMw(d, p) };
}
