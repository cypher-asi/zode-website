import { isCoreDeployment } from "@/features/cluster/model/core";
import type { Deployment } from "./types";

export type DocumentAudience = "team" | "public";

/** Only structured technical fields reach shared PDF writers. Never copy the
 * source deployment wholesale: titles, phase labels and places are free text.
 * Access checks belong to the caller, before this rendering-only projection. */
export function publicDocumentDeployment(d: Deployment): Deployment {
  return {
    name: isCoreDeployment(d) ? "CORE" : "GPU deployment",
    status: d.status, platform: d.platform, nodes: d.nodes, cooling: d.cooling,
    networking: d.networking, storageTbPerNode: d.storageTbPerNode,
    configuration: d.configuration, facility: d.facility,
    phases: d.phases.map((p, i) => ({
      id: String(i + 1), name: null, platform: p.platform, nodes: p.nodes, mw: p.mw,
      startOn: p.startOn, rfsOn: p.rfsOn, clusterConfig: p.clusterConfig,
      clusterCopies: p.clusterCopies, configOverrides: p.configOverrides,
      priceGpuHr: null, termMonths: null, depositPct: null,
    })),
    id: "", city: null, address: null, placeId: null, notes: null, externalNotes: null,
    priceGpuHr: null, termMonths: null, depositUsd: null, depositPct: null,
    creditRating: null, creditGuarantee: false, leaseGuarantee: false, locRequired: false, locYears: null,
    dataRoomId: null, dataRoomName: null, shareToken: null, privateTo: null, access: "team",
    docs: { teaser: { access: "team", token: null }, presentation: { access: "team", token: null } }, updatedAt: "",
  };
}
