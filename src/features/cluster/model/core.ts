import type { ClusterConfig } from "./types";

/** The imported CORE project, including copies retaining its exact name. */
export function isCoreDeployment(d: { id?: string; name?: string; platform: string; nodes?: number }) {
  return d.platform === "b300" && (d.nodes === undefined || d.nodes === 32 || d.nodes === 64) &&
    (d.id === "78ee53be-95d8-42f4-9424-f673a3770f9b" || /^CORE(?:\s*[-–·]\s*(?:32|64) nodes)?$/i.test(d.name?.trim() ?? ""));
}

export const coreSettings = {
  rackU: 48, density: 8, oversubscription: 1, networking: "infiniband", power: "2n",
  cdu: "in_rack", cooling: "liquid_dtc", storageNetwork: "dedicated",
} as const;

export const isCoreLayout = (c: ClusterConfig) =>
  c.layout === "core" && (c.nodes === 32 || c.nodes === 64) && c.platform === "b300" && c.fabric === coreSettings.networking &&
  c.rackU === coreSettings.rackU && c.density === coreSettings.density && c.oversubscription === coreSettings.oversubscription;
