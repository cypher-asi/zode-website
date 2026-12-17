import "server-only";
import { createHash } from "node:crypto";
import type { Deployment } from "./types";

const documents = [
  { key: "service-order", label: "Service Order (Nov 5 2026)", sha256: "2859eded1d46c71bd04eabaa276adb6c8a73804682d21f22247d52ccfefe622a" },
  { key: "master-services-agreement", label: "Master Services Agreement (Nov 18 2026)", sha256: "3d69457c3b912581f97e84849c635e6743a09029084aacf209f9d2759f69337d" },
] as const;

// deployments.share_token is unique. Pin its digest so a rotated link cannot inherit the grant.
const authorizedShare = "a003622c80a1b60e9cbbdc8918f49272664426a5b52384c834778cfaf5c140e3";

type SharedLink = Pick<Deployment, "access" | "shareToken"> | null;

export function isDataCenterShare(deployment: SharedLink): boolean {
  if (!deployment?.shareToken || deployment.access !== "public") return false;
  const fingerprint = createHash("sha256").update(deployment.shareToken).digest("hex");
  return fingerprint === authorizedShare;
}

export function dataCenterDocuments(deployment: SharedLink) {
  return process.env.BLOB_READ_WRITE_TOKEN && isDataCenterShare(deployment) ? documents : [];
}
