import { coreDlc } from "@/features/cluster/model/coreDlc";
import type { BomLine, Quote, QuoteItem } from "./types";

/** Evidence for a line, not a claim that the entire slot is priced. */
export function priceBasis(line: BomLine, item?: QuoteItem, quote?: Quote): string | null {
  const { unitUsd, slotId } = line;
  if (!item || !quote) return unitUsd === null ? "Unpriced" : null;
  if (quote.vendor === "Planning allowances" && quote.reference === "CORE 32 DLC" && unitUsd !== null) return "Budget estimate";
  const peg = quote.vendor === "Pegatron" && quote.reference === "260903/1227";
  if (unitUsd === null) {
    if (quote.vendor === "Supermicro" && quote.reference?.startsWith(coreDlc.sku)) return slotId === "gpu_node" ? "Unpriced" : "Included in server";
    if (peg && (slotId?.startsWith("rack_") || slotId === "leak_detection")) return "Rack package not priced";
    return peg && item.unitUsd === null ? "Included in source package" : "No separate price";
  }
  const pack = slotId === "fabric_switch_power_cord" && item.partNumber === "930-9BPWA-00NA-000";
  const rate = item.unitUsd === null ? null : item.unitUsd / (pack ? 2 : 1);
  if (rate === null || Math.abs(rate - unitUsd) > 0.000001) return "Rate differs from source";
  if (quote.vendor === "Supermicro" && item.partNumber === coreDlc.sku) return "Unit price";
  if (peg) return "Extrapolated rate · 384-node quote";
  if (quote.vendor === "Computacenter" && quote.reference === "ZODE 64 Node Cluster Options v1.2") {
    return pack ? "Confirmed rate · per cord from pair" : "Confirmed detail rate";
  }
  return null;
}
