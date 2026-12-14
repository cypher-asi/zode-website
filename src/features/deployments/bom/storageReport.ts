import type { PhasePlan } from "./phase";
import { formatTb } from "../format";

/** Only active allocations count. A missing count means private, not zero. */
export function storageRequirement({ sizing, model }: PhasePlan, pricedNodes?: number) {
  const { requiredStorageNodes: requiredNodes, requestedStorageTb: requestedTb, storageNodes: installedNodes } = sizing;
  if (!requiredNodes || !model) return undefined;
  return {
    requestedTb, requiredNodes, installedNodes, installedTb: model.stats.storageTb,
    placement: installedNodes >= requiredNodes ? "placed" : installedNodes ? "partially placed" : "unplaced",
    pricing: pricedNodes === undefined ? undefined : pricedNodes >= requiredNodes ? "quoted" : "unquoted",
  };
}

export function pricedStorageByPhase(lines: readonly {
  phaseId: string; slotId: string | null; quantity: number; unitUsd: number | null;
}[]) {
  const counts = new Map<string, number>();
  for (const line of lines) {
    if (line.slotId === "storage_node" && line.unitUsd != null) {
      counts.set(line.phaseId, (counts.get(line.phaseId) ?? 0) + Number(line.quantity));
    }
  }
  return counts;
}

export function storageFact(plan: PhasePlan, phaseId: string, audience: "team" | "public", counts?: ReadonlyMap<string, number>) {
  const priced = audience === "team" && counts ? counts.get(phaseId) ?? 0 : undefined;
  const storage = storageRequirement(plan, priced);
  if (!storage) return undefined;
  const { requestedTb, requiredNodes, installedTb, placement, pricing } = storage;
  const coverage = pricing === "unquoted" && priced ? `partially quoted (${priced} of ${requiredNodes} nodes)` : pricing;
  return `${formatTb(requestedTb)} required (${requiredNodes} nodes), ${placement}; ${formatTb(installedTb)} installed` +
    (coverage ? `; ${coverage}` : "");
}
