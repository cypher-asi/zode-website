import "server-only";
import { createHash } from "node:crypto";
import type { Deployment } from "./types";

const documents = [
  { key: "service-order", label: "Service Order (Nov 5 2026)", sha256: "6fac0309064ca71f42d4a0750e1d0ffd632ad89b3cd8e18b638d83291ba95183" },
  { key: "master-services-agreement", label: "Master Services Agreement (Nov 18 2026)", sha256: "3d69457c3b912581f97e84849c635e6743a09029084aacf209f9d2759f69337d" },
] as const;

// deployments.share_token is unique. Pin its digest so a rotated link cannot inherit the grant.
const authorizedShare = "a003622c80a1b60e9cbbdc8918f49272664426a5b52384c834778cfaf5c140e3";

export function dataCenterDocuments(deployment: Pick<Deployment, "access" | "shareToken"> | null) {
  if (!deployment?.shareToken || deployment.access !== "public" || !process.env.BLOB_READ_WRITE_TOKEN) return [];
  const fingerprint = createHash("sha256").update(deployment.shareToken).digest("hex");
  return fingerprint === authorizedShare ? documents : [];
}
