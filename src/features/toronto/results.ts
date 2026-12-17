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
  insurance: "Insurance",
  support: "Support",
  unallocated: "Unallocated insurance & support",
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
