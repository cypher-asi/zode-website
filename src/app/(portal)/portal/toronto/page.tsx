import type { Metadata } from "next";
import { Suspense } from "react";
import { PortalLoading } from "@/features/portal/PortalLoading";
import { TeamSimulator } from "./TeamSimulator";

export const metadata: Metadata = {
  title: "Toronto cash flow | ZODE",
  robots: { index: false, follow: false },
};

export default function TorontoPage() {
  return (
    <Suspense fallback={<PortalLoading />}>
      <TeamSimulator />
    </Suspense>
  );
}
