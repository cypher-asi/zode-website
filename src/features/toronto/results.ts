import { nodeLine } from "./model";
import type { Metric, Month } from "./model";
export const money = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
export interface Selection {
  rows: Month[];
  index: number;
  select: (index: number) => void;
}
export const labels: Record<Metric, string> = {
  price: "$/GPU-hour",
  gross: "Gross revenue",
  rent: "DC capacity rent",
  power: "Demand & electricity",
  support: "Insurance & support",
  software: "Software & security",
  contingency: "Contingency",
  sla: "SLA",
  opex: "Operating costs",
  ebitda: "EBITDA",
  interest: "Interest",
  earnings: "Net profit",
  advance: "Advance applied",
  credit: "Rent credit",
  principal: "Principal",
  cash: "Net cash",
  cumulative: "Cumulative cash",
  collections: "Collections / (credit)",
  opening: "Opening debt",
  payment: "Debt payment",
  balance: "Closing debt",
};

const percent = new Intl.NumberFormat("en-US", { style: "percent", minimumFractionDigits: 2 });

export function nodeDetail(amount: number, gross: number, nodes: number) {
  const { perNode, share } = nodeLine(amount, gross, nodes);
  return `${perNode === null ? "–" : money.format(perNode)} · ${share === null ? "–" : percent.format(share)}`;
}
