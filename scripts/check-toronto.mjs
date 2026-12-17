import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { nodeLine, operatingCosts, project, total } from "../src/features/toronto/model.ts";

// Next normally resolves this marker for server components.
const hooks = registerHooks({
  resolve(id, context, next) {
    return id === "server-only"
      ? { url: "data:text/javascript,", shortCircuit: true }
      : next(id, context);
  },
});
const { defaults } = await import("../src/features/toronto/defaults.ts");
hooks.deregister();
const close = (actual, expected) =>
  assert.ok(Math.abs(actual - expected) < 0.00001, `${actual} != ${expected}`);
const { rows, upfront, loan, revenue, profit, value, roi } = project(defaults);
close(upfront, 26910720);
close(loan, 19502400);
close(revenue, 1868800 * 60);
close(profit, revenue - total(rows, "opex") - total(rows, "interest"));
close(value, profit - 46413120);
close(roi, value / 46413120);
close(total(rows, "cash"), value + defaults.prepaidRent);
close(rows[35].balance, 0);
close(rows[36].payment, 0);
close(rows[47].advance, 560640);
close(rows[48].advance, 0);
assert.equal(rows.length, 60);
assert.equal(rows[0].month, "Apr 2027");
assert.equal(rows.at(-1).month, "Mar 2032");
for (const [key, value] of Object.entries({
  gross: 1868800,
  opex: 340557.4998,
  ebitda: 1528242.5002,
  interest: 243780,
  principal: loan / 36,
  payment: loan / 36 + 243780,
  collections: 1308160,
  cash: 1308160 - 340557.4998 + 927680 / 24 - loan / 36 - 243780,
}))
  close(rows[0][key], value);
close(rows[8].rent, 140000);
close(rows[9].rent, 144200);
close(rows[21].power, 68328 * 1.03 ** 2);
close(rows[21].software, 10833.33 * 1.03 ** 2);
close(rows[21].support, 93333.33);
close(rows[23].credit, 927680 / 24);
close(rows[24].credit, 0);
close(total(rows, "credit"), 927680);
close(total(rows, "principal"), loan);
close(total(rows, "interest"), (243780 * 37) / 2);
close(total(rows, "balance"), 0);
close(total(rows, "cash"), total(rows, "cumulative"));
for (const r of rows) {
  close(r.cash, r.earnings - r.advance + r.credit - r.principal);
  close(r.opening - r.balance, r.principal);
}
const short = project({ ...defaults, modelYears: 1 });
assert.deepEqual(short.rows, rows.slice(0, 12));
close(short.loan, loan);
close(short.value, short.profit - defaults.equipment);
close(total(short.rows, "balance"), loan * 2 / 3);
close(total(short.rows, "credit"), 927680 / 2);
const cut = project({ ...defaults, priceCut: 20 });
close(cut.loan, loan);
close(cut.rows[35].price, 5);
close(cut.rows[36].price, 4);
close(cut.rows[47].price, 4);
close(cut.rows[48].price, 3.2);
close(cut.rows[48].sla, 18688 * 0.64);
const early = project({ ...defaults, loanYears: 1, priceCut: 100, advance: 100 });
close(early.loan, 0);
close(early.rows[0].collections, 0);
close(early.rows[12].collections, -1868800);
close(early.rows[12].payment, 0);
close(early.rows[12].credit, 927680 / 24);
const idle = project({ ...defaults, billed: 0, equipment: 0 });
assert.equal(idle.roi, null);
close(idle.rows[0].sla, 0);
assert.ok(idle.rows[0].cash < 0);
const noInterest = project({ ...defaults, rate: 0, prepaidRent: 0, advanceMonths: 12 });
close(noInterest.loan, defaults.equipment - upfront / 4);
close(total(noInterest.rows, "interest"), 0);
close(noInterest.rows[12].advance, 0);
close(noInterest.value, total(noInterest.rows, "cash"));
for (const [year, count] of [[2027, 9], [2028, 12], [2032, 3]]) {
  const months = rows.filter((row) => row.month.endsWith(String(year)));
  assert.equal(months.length, count);
  close(total(months, "gross"), 1868800 * count);
  close(total(months, "opening"), months[0].opening);
  close(total(months, "balance"), months.at(-1).balance);
  close(total(months, "cumulative"), months.at(-1).cumulative);
  close(total(months, "cash"), months.at(-1).cumulative - months[0].cumulative + months[0].cash);
}
for (const quote of [defaults, {
  ...defaults, price: 4.75, billed: 85, priceCut: 10, rate: 12, escalation: 4,
  equipment: 40000000, rent: 125000, power: 72000, support: 91000,
  software: 9500, prepaidRent: 860000,
}]) {
  const full = project(quote);
  const reduced = { ...quote, nodes: 32 };
  const half = project(reduced);
  for (const key of ["equipment", "loan", "upfront", "revenue", "profit", "value"]) {
    close(half[key], full[key] / 2);
  }
  close(half.roi, full.roi);
  const amounts = Object.keys(full.rows[0]).filter((key) => !["month", "price"].includes(key));
  full.rows.forEach((month, i) => {
    const smaller = half.rows[i];
    assert.equal(smaller.month, month.month);
    close(smaller.price, month.price);
    for (const key of amounts) close(smaller[key], month[key] / 2);
    close(smaller.earnings / smaller.gross, month.earnings / month.gross);
  });
  for (const year of new Set(full.rows.map((row) => row.month.slice(-4)))) {
    const annual = full.rows.filter((row) => row.month.endsWith(year));
    const smaller = half.rows.filter((row) => row.month.endsWith(year));
    for (const key of amounts) close(total(smaller, key), total(annual, key) / 2);
    close(total(smaller, "earnings") / total(smaller, "gross"),
      total(annual, "earnings") / total(annual, "gross"));
  }
  assert.deepEqual(project({ ...reduced, nodes: 64 }), full);
}
for (const nodes of [64, 32, 64]) {
  const { rows } = project({ ...defaults, nodes });
  const first = rows[0];
  const rent = nodeLine(-first.rent, first.gross, nodes);
  close(rent.price, 29200);
  close(rent.perNode, -2187.5);
  close(rent.share, -2187.5 / 29200);
  for (const months of [rows.slice(0, 9), rows.slice(9, 21), rows.slice(-3)]) {
    const gross = total(months, "gross");
    const net = nodeLine(total(months, "earnings"), gross, nodes);
    close(net.price, 29200 * months.length);
    close(net.share, total(months, "earnings") / gross);
  }
}
const mixed = project({ ...defaults, price: 4, billed: 50, priceCut: 25 }).rows.slice(33, 45);
const mixedGross = total(mixed, "gross");
close(nodeLine(mixedGross, mixedGross, 64).price, 8 * 730 * 0.5 * (3 * 4 + 9 * 3));
assert.deepEqual(nodeLine(0, 0, 0), { perNode: null, price: null, share: null });
assert.deepEqual(nodeLine(64, 0, 64), { perNode: 1, price: 0, share: null });
assert.equal(nodeLine(0, 64, 64).share, 0);
for (const [nodes, price] of [[64, 5], [32, 5], [64, 3], [32, 3]]) {
  const { rows } = project({ ...defaults, nodes, price });
  if (price === 3) {
    assert.equal(rows[0].opex.toFixed(2), (333082.30 * nodes / 64).toFixed(2));
    assert.equal(total(rows.slice(0, 9), "opex").toFixed(2), (2997740.70 * nodes / 64).toFixed(2));
  }
  const years = Object.values(Object.groupBy(rows, (row) => row.month.slice(-4)));
  for (const period of [...rows.map((row) => [row]), ...years]) {
    const gross = total(period, "gross");
    const expense = total(period, "opex");
    const lines = operatingCosts.map((key) => total(period, key));
    close(lines.reduce((sum, amount) => sum + amount, 0), expense);
    const details = lines.map((amount) => nodeLine(amount, gross, nodes));
    close(details.reduce((sum, line) => sum + line.perNode, 0), expense / nodes);
    close(details.reduce((sum, line) => sum + line.share, 0), expense / gross);
  }
}
console.log("Toronto cash flow checks passed");
