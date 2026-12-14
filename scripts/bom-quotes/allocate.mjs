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
