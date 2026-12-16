export interface Scenario {
  nodes: number;
  price: number;
  billed: number;
  term: number;
  advance: number;
  loan: number;
  rate: number;
  rent: number;
  power: number;
  support: number;
  software: number;
  sla: number;
  contingency: number;
  escalation: number;
  prepaidRent: number;
}

const calendar = new Intl.DateTimeFormat("en-US", { month: "short", year: "numeric", timeZone: "UTC" });

/** Percent inputs are percentage points. Round only at presentation. */
export function project(s: Scenario) {
  const gross = (s.nodes * 8 * 730 * s.price * s.billed) / 100;
  const advance = (gross * s.advance) / 100;
  const collections = gross - advance;
  const principal = s.loan / s.term;
  const sla = (gross * s.sla) / 100;
  let cumulative = 0;
  return Array.from({ length: s.term }, (_, i) => {
    const date = new Date(Date.UTC(2027, 3 + i));
    const factor = (1 + s.escalation / 100) ** (date.getUTCFullYear() - 2027);
    const rent = s.rent * factor;
    const power = s.power * factor;
    const software = s.software * factor;
    const eligible = rent + power + software + s.support;
    const contingency = (eligible * s.contingency) / 100;
    const opex = eligible + contingency + sla;
    const ebitda = gross - opex;
    const opening = principal * (s.term - i);
    const balance = principal * (s.term - i - 1);
    const interest = (opening * s.rate) / 1200;
    const payment = principal + interest;
    const credit = i < 24 ? s.prepaidRent / 24 : 0;
    const cash = collections - opex + credit - payment;
    cumulative += cash;
    return {
      month: calendar.format(date),
      gross,
      rent,
      power,
      support: s.support,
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
}

export type Month = ReturnType<typeof project>[number];
export type Metric = Exclude<keyof Month, "month">;

export function total(rows: Month[], key: Metric) {
  if (key === "opening") return rows[0].opening;
  if (key === "balance" || key === "cumulative") return rows[rows.length - 1][key];
  return rows.reduce((sum, row) => sum + row[key], 0);
}
