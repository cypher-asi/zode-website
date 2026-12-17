export interface Scenario {
  nodes: number;
  price: number;
  billed: number;
  advanceMonths: number;
  advance: number;
  nodeCost: number;
  itPercent: number;
  loanYears: number;
  modelYears: number;
  priceCut: number;
  rate: number;
  rent: number;
  power: number;
  insuranceSupportQuote: number;
  insurance: number;
  support: number;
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

// Compare quoted dollar inputs in cents before applying node scaling.
export function allocation(s: Scenario) {
  function cents(amount: number) {
    const value = Math.round(amount * 100);
    if (!Number.isSafeInteger(value) || value / 100 !== amount) {
      throw new RangeError("Use dollar amounts with at most two decimal places.");
    }
    return value;
  }
  const quote = cents(s.insuranceSupportQuote);
  const insurance = cents(s.insurance);
  const support = cents(s.support);
  const remaining = quote - insurance - support;
  if (insurance < 0 || support < 0 || remaining < 0) {
    throw new RangeError("Insurance and support must fit within the quote.");
  }
  return {
    minimumQuote: (insurance + support) / 100,
    maxInsurance: (quote - support) / 100,
    maxSupport: (quote - insurance) / 100,
    unallocated: remaining / 100,
  };
}

/** Percent inputs are percentage points. Round only at presentation. */
export function project(s: Scenario) {
  const scale = s.nodes / QUOTE_NODES;
  const itPercent = s.itPercent ?? DEFAULT_IT_PERCENT;
  const nodeWithIT = s.nodeCost * (1 + itPercent / 100);
  const equipment = s.nodes * nodeWithIT;
  const insurance = s.insurance * scale;
  const support = s.support * scale;
  const unallocated = allocation(s).unallocated * scale;
  const prepaidRent = s.prepaidRent * scale;
  const hours = (s.nodes * NODE_HOURS * s.billed) / 100;
  const monthlyAdvance = (hours * s.price * s.advance) / 100;
  const upfront = monthlyAdvance * s.advanceMonths;
  const loan = Math.max(0, equipment - upfront);
  const months = s.loanYears * 12;
  const installment = loan / months;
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
    const eligible = rent + power + software + s.insuranceSupportQuote * scale;
    const contingency = (eligible * s.contingency) / 100;
    const opex = eligible + contingency + sla;
    const ebitda = gross - opex;
    const principal = i < months ? installment : 0;
    const opening = installment * Math.max(0, months - i);
    const balance = installment * Math.max(0, months - i - 1);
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
      unallocated,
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
      principal,
      payment,
      balance,
      cash,
      cumulative,
    };
  });
  const revenue: number = total(rows, "gross");
  const profit: number = total(rows, "earnings");
  const value = profit - equipment;
  const roi = equipment ? value / equipment : null;
  return { rows, nodeWithIT, equipment, upfront, loan, revenue, profit, value, roi };
}

export type Month = ReturnType<typeof project>["rows"][number];
export type Metric = Exclude<keyof Month, "month">;

export function total(rows: Month[], key: Exclude<Metric, "price">): number {
  if (key === "opening") return rows[0].opening;
  if (key === "balance" || key === "cumulative") return rows[rows.length - 1][key];
  return rows.reduce((sum, row) => sum + row[key], 0);
}


export const operatingCosts: readonly Metric[] = [
  "rent", "power", "insurance", "support", "unallocated", "software", "contingency", "sla",
];
