import { requireTeam } from "@/features/zrm/access";
import { defaults } from "@/features/toronto/defaults";
import { Simulator } from "@/features/toronto/Simulator";

export async function TeamSimulator() {
  await requireTeam("/portal/toronto");
  return <Simulator initial={defaults} />;
}
