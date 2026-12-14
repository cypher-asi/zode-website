import type { BomLine } from "./types";

// Quote rows remain historical evidence. Only allocations are subject to these rules.
export const NETWORK_PACKAGE = "Section subtotal: PDUs, racks and console server above";
const NETWORK_QUOTE = "ZODE 64 Node Cluster Options v1.2";

export function rackSource(vendor: string, reference: string | null, description: string, part: string | null) {
  if (/^pegatron$/i.test(vendor.trim()) && description === '48U 19" rack') return "unsupported";
  if (reference === NETWORK_QUOTE) {
    if (part === "VR3357") return "networkRack";
    if (description === NETWORK_PACKAGE) return "bundle";
  }
  return null;
}

export type Allocation = {
  slot_id: string | null;
  manufacturer: string | null;
  part_number: string | null;
  description: string;
  quantity: number | string;
  unit_usd: number | string | null;
  quote_item_id: string | null;
};

/** Evaluate one phase at a time. Never infer an enclosure price from a package subtotal. */
export function rackAllocations<T extends Allocation>(rows: T[], nodes: number, sources: ReadonlyMap<string, ReturnType<typeof rackSource>>) {
  const source = (r: T) => sources.get(r.quote_item_id ?? "");
  const quantity = (part: string) => rows.reduce((n, r) => n + (r.part_number === part && r.unit_usd == null ? Number(r.quantity) : 0), 0);
  const complete = nodes === 64 && quantity("VR3357") === 6 && quantity("VP7N60AC") === 12 && quantity("OM2232-L") === 1 &&
    !rows.some((r) => r.unit_usd != null && ["cabinet", "rack_pdu_a", "rack_pdu_b", "console_server"].includes(r.slot_id ?? "") && source(r) !== "unsupported");
  let bundled = false;
  return rows.filter((r) => {
    const kind = source(r);
    if (kind === "unsupported" || (r.slot_id === "cabinet" && /^pegatron$/i.test(r.manufacturer?.trim() ?? ""))) return false;
    if (kind === "bundle" || r.description === NETWORK_PACKAGE) {
      if (!complete || bundled || Number(r.quantity) !== 1 || Number(r.unit_usd) !== 75000) return false;
      bundled = true;
    }
    if (kind === "networkRack" || (r.part_number === "VR3357" && r.unit_usd == null)) return complete && r.unit_usd == null;
    return true;
  });
}

export function activeRackLines<T extends Omit<BomLine, "id">>(
  lines: T[], phases: readonly { id: string; nodes: number }[],
  quotes: readonly { id: string; vendor: string; reference: string | null }[],
  items: readonly { id: string; quoteId: string; description: string; partNumber: string | null }[],
) {
  const sources = new Map<string, ReturnType<typeof rackSource>>(items.map((i) => {
    const q = quotes.find((q) => q.id === i.quoteId);
    return [i.id, q ? rackSource(q.vendor, q.reference, i.description, i.partNumber) : null];
  }));
  const active = new Set(phases.flatMap((phase) => {
    const rows = lines.filter((l) => l.phaseId === phase.id).map((line) => ({
      ...line, line, slot_id: line.slotId, quote_item_id: line.quoteItemId, part_number: line.partNumber, unit_usd: line.unitUsd,
    }));
    return rackAllocations(rows, phase.nodes, sources).map((r) => r.line);
  }));
  return lines.filter((line) => active.has(line));
}
