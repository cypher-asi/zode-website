// Keep historical allocations out of the BOM without treating unknown slots as retired.
export const RETIRED_SLOT_IDS: readonly string[] = [
  "node_warranty",
  "fabric_switch_support",
  "fabric_manager_license",
  "nvlink_manager_license",
  "storage_switch_support",
  "oob_switch_support",
  "switch_monitoring_license",
  "edge_support",
  "firewall_support",
  "storage_software",
  "server_support",
  "cluster_software",
  "ai_enterprise_license",
  "rack_warranty",
];

export function isRetiredSlot(id: string | null): boolean {
  return id !== null && RETIRED_SLOT_IDS.includes(id);
}
