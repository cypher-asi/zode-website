import { randomUUID } from "node:crypto";

/**
 * The quote's lines as price-list items at the quantities it prices, each
 * with what the phase takes of it: `taken`, scaled from the quote's own
 * cluster for a section with `per`.
 */
export function itemsOf(quote, nodes) {
  return quote.sections.flatMap((section) => {
    const quoted = section.per?.quoted ?? 1;
    const taken = section.per?.phase(nodes) ?? 1;
    return section.lines.map((l) => ({
      ...l,
      id: randomUUID(),
      section: section.title,
      manufacturer: "mfr" in l ? l.mfr : (section.manufacturer ?? null),
      url: "url" in l ? l.url : (section.url ?? null),
      quantity: l.quantity * quoted,
      taken: l.quantity * taken,
    }));
  });
}

/**
 * The phase's BOM lines from the quote's items: one for each slot an item
 * fills, in slot units, and one for a priced item the BOM keeps that fills
 * none. An item the BOM leaves out, or that's priced inside another and
 * fills no slot, has no line.
 */
export function linesOf(items) {
  return items.flatMap((i) => {
    if (i.excluded) return [];
    const base = {
      quote_item_id: i.id,
      part_number: i.partNumber,
      manufacturer: i.manufacturer,
      description: i.description,
      notes: i.notes ?? null,
      url: i.url,
    };
    const fills = Object.entries(i.fills);
    if (!fills.length) return i.unitUsd === null ? [] : [{ ...base, slot_id: null, quantity: i.taken, unit_usd: i.unitUsd }];
    if (i.split) {
      const parts = apportion(i.taken, fills.map(([, units]) => units));
      return fills
        .map(([slot_id], k) => ({ ...base, slot_id, quantity: parts[k], unit_usd: i.unitUsd }))
        .filter((l) => l.quantity > 0);
    }
    return fills.map(([slot_id, units]) => ({
      ...base,
      slot_id,
      quantity: i.taken * units,
      unit_usd: i.unitUsd === null ? null : i.unitUsd / units,
    }));
  });
}

/**
 * `need` split across `quantities` in their proportions, in whole units,
 * largest remainders first, so the parts add up to `need`.
 */
export function apportion(need, quantities) {
  const total = quantities.reduce((sum, q) => sum + q, 0);
  const exact = quantities.map((q) => (total ? (need * q) / total : need / quantities.length));
  const parts = exact.map(Math.floor);
  const order = exact.map((x, i) => [x - Math.floor(x), i]).sort((a, b) => b[0] - a[0]);
  const left = need - parts.reduce((sum, p) => sum + p, 0);
  for (let k = 0; k < left; k++) parts[order[k][1]] += 1;
  return parts;
}

/** CORE uses the Computacenter hardware option, not AMAX's all-in network.
 * Each physical item is consumed once, even when two slots share a SKU.
 * Lot quantities retain the workbook's units; any existing lot wins outright.
 */
export function coreHardware(items, requirements, retained) {
  const remaining = new Map(requirements.map(({ slot, qty }) => [slot.id, slot.unit === 'lot' ? Infinity : qty]));
  const used = new Map();
  for (const row of retained) {
    const need = remaining.get(row.slot_id);
    remaining.set(row.slot_id, need === Infinity ? 0 : (need ?? 0) - Number(row.quantity));
    used.set(row.quote_item_id, (used.get(row.quote_item_id) ?? 0) + Number(row.quantity));
  }
  const result = [];
  for (const item of items) {
    const candidates = linesOf([item]);
    // The detail sheet prices the XDR cords in two-packs. Slot units are
    // single cords. Never infer pricing for the summary-only Ethernet cords.
    if (item.partNumber === '930-9BPWA-00NA-000' && candidates.length && item.unitUsd != null) {
      candidates[0].unit_usd = item.unitUsd / 2;
      candidates[0].notes = 'Unit cost per cord; two per quoted XDR pack.';
    }
    if (item.partNumber?.startsWith('SN5610 /') && candidates.length) {
      candidates.push({ ...candidates[0], slot_id: 'storage_fabric_switch' });
    }
    let available = Math.min(item.quantity, item.taken) - (used.get(item.id) ?? 0);
    for (const line of candidates) {
      const slot = line.slot_id;
      // No standalone prices for the bundled network cabinets, PDUs or console.
      if (!slot || slot === 'cabinet' || ['VP7N60AC', 'OM2232-L'].includes(item.partNumber)) continue;
      const need = remaining.get(slot) ?? 0;
      const quantity = Math.min(available, need, line.quantity);
      if (quantity <= 0) continue;
      result.push({ ...line, quantity });
      remaining.set(slot, need - quantity);
      available -= quantity;
    }
  }
  return result;
}
