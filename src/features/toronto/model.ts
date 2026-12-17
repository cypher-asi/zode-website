export interface Scenario {
  nodes: number;
  price: number;
  billed: number;
  advanceMonths: number;
  advance: number;
  nodeCost: number;
  itPercent: number;
  mode: "Finance" | "Lease";
  residualPercent: number | null;
  loanYears: number;
  modelYears: number;
  priceCut: number;
  rate: number;
  rent: number;
  power: number;
  insuranceRate: number;
  supportRate: number;
  software: number;
  sla: number;
  contingency: number;
  escalation: number;
  prepaidRent: number;
}

export const DEFAULT_IT_PERCENT = 18;
export const QUOTE_NODES = 64;
export const NODE_HOURS = 8 * 730;

const calendar = new Intl.DateTimeFormat("en-US", { month: "short", year: "numeric", timeZone: "UTC" });

/** Percent inputs are percentage points. Round only at presentation. */
export function project(s: Scenario) {
  const scale = s.nodes / QUOTE_NODES;
  const itPercent = s.itPercent ?? DEFAULT_IT_PERCENT;
  const nodeWithIT = s.nodeCost * (1 + itPercent / 100);
  const equipment = s.nodes * nodeWithIT;
  const insurance = (equipment * s.insuranceRate) / 1200;
  const support = (equipment * s.supportRate) / 1200;
  const prepaidRent = s.prepaidRent * scale;
  const hours = (s.nodes * NODE_HOURS * s.billed) / 100;
  const monthlyAdvance = (hours * s.price * s.advance) / 100;
  const upfront = monthlyAdvance * s.advanceMonths;
  const loan = Math.max(0, equipment - upfront);
  const months = s.loanYears * 12;
  const percent = s.residualPercent ?? 0;
  if (!Number.isFinite(percent) || percent < 0 || percent > 100) {
    throw new RangeError("Residual must be between 0 and 100%.");
  }
  const residual = loan * (percent / 100);
  const installment = (loan - residual) / months;
  const outstanding = (elapsed: number) => elapsed < months ? residual + installment * (months - elapsed) : 0;
  let cumulative = 0;
  const rows = Array.from({ length: s.modelYears * 12 }, (_, i) => {
    const cuts = i < months ? 0 : 1 + Math.floor((i - months) / 12);
    const price = s.price * (1 - s.priceCut / 100) ** cuts;
    const gross = hours * price;
    const sla = (gross * s.sla) / 100;
    const advance = i < s.advanceMonths ? monthlyAdvance : 0;
    const collections = gross - advance;
    const date = new Date(Date.UTC(2027, 3 + i));
    const factor = scale * (1 + s.escalation / 100) ** (date.getUTCFullYear() - 2027);
    const rent = s.rent * factor;
    const power = s.power * factor;
    const software = s.software * factor;
    const eligible = rent + power + software + insurance + support;
    const contingency = (eligible * s.contingency) / 100;
    const opex = eligible + contingency + sla;
    const ebitda = gross - opex;
    const maturity = i === months - 1;
    const balloon = maturity && s.mode === "Finance" ? residual : 0;
    const returned = maturity && s.mode === "Lease" ? residual : 0;
    const principal = i < months ? installment + balloon : 0;
    const opening = outstanding(i);
    const balance = outstanding(i + 1);
    const interest = (opening * s.rate) / 1200;
    const payment = principal + interest;
    const credit = i < 24 ? prepaidRent / 24 : 0;
    const cash = collections - opex + credit - payment;
    cumulative += cash;
    return {
      month: calendar.format(date),
      price,
      gross,
      rent,
      power,
      insurance,
      support,
      software,
      contingency,
      sla,
      opex,
      ebitda,
      interest,
      earnings: ebitda - interest,
      advance,
      collections,
      credit,
      opening,
      balloon,
      returned,
      principal,
      payment,
      balance,
      cash,
      cumulative,
    };
  });
  const revenue: number = total(rows, "gross");
  const profit: number = total(rows, "earnings");
  const value: number = profit - (equipment - total(rows, "returned"));
  const roi = equipment ? value / equipment : null;
  return { rows, nodeWithIT, equipment, upfront, loan, residual, revenue, profit, value, roi };
}

export type Month = ReturnType<typeof project>["rows"][number];
export type Metric = Exclude<keyof Month, "month">;

export function total(rows: Month[], key: Exclude<Metric, "price">): number {
  if (key === "opening") return rows[0].opening;
  if (key === "balance" || key === "cumulative") return rows[rows.length - 1][key];
  return rows.reduce((sum, row) => sum + row[key], 0);
}


export const operatingCosts: readonly Metric[] = [
  "rent", "power", "insurance", "support", "software", "contingency", "sla",
];
