/**
 * The vendor quotes scripts/import-bom.mjs can import, by `seed_key`. A
 * quote is `{ seed_key, vendor, reference, quoted_on, valid_until,
 * quoted_total_usd, file, notes, sections, resizesFabric? }`; each section
 * has a `title`, a `manufacturer`, maybe a `url`, its `lines` (see `line` in
 * shared.mjs) and maybe `per: { quoted, phase(nodes) }`, how many of what
 * one line quantity is for the quote buys and the phase takes.
 */
import { AMAX_730240 } from "./amax.mjs";
import { COMPUTACENTER_64 } from "./computacenter.mjs";
import { PEGATRON_260806, PEGATRON_260903 } from "./pegatron.mjs";

export { CLUSTER } from "./shared.mjs";

export const QUOTES = new Map(
  [PEGATRON_260806, COMPUTACENTER_64, PEGATRON_260903, AMAX_730240].map((quote) => [quote.seed_key, quote]),
);

/** Chicago's quotes, imported when `--quotes` names none. */
export const DEFAULT_QUOTES = [PEGATRON_260806.seed_key, COMPUTACENTER_64.seed_key];
