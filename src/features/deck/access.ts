import "server-only";
import { timingSafeEqual } from "node:crypto";
import { headers } from "next/headers";
import { DECK_PRINT_HEADER } from "./pdf";

/**
 * The deck's PDF print (scripts/make-deck-pdf.mjs), which sends the key it
 * started this server with. Only that server has a `DECK_PRINT_KEY`, a random
 * one per build, so a deployed site never takes this path.
 */
export async function isDeckPrint(): Promise<boolean> {
  const key = process.env.DECK_PRINT_KEY;
  const sent = key ? (await headers()).get(DECK_PRINT_HEADER) : null;
  if (!key || !sent) return false;
  const [a, b] = [Buffer.from(sent), Buffer.from(key)];
  return a.length === b.length && timingSafeEqual(a, b);
}
