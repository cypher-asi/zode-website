import type { Metadata } from "next";
import { requireTeam } from "@/features/zrm/access";
import { defaults } from "@/features/toronto/defaults";
import { Simulator } from "@/features/toronto/Simulator";

export const metadata: Metadata = {
  title: "Toronto cash flow | ZODE",
  robots: { index: false, follow: false },
};

export default async function TorontoPage() {
  await requireTeam("/portal/toronto");
  return <Simulator initial={defaults} />;
}
