import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { NODE_HOURS, operatingCosts, project, total } from "../src/features/toronto/model.ts";

// Next normally resolves this marker for server components.
const hooks = registerHooks({
  resolve(id, context, next) {
    // Native Node needs the extension on the defaults module's model import.
    if (id === "@/lib/compute-terms") return next("../../lib/compute-terms.ts", context);
    if (id === "./model") return next("./model.ts", context);
    return id === "server-only"
      ? { url: "data:text/javascript,", shortCircuit: true }
      : next(id, context);
  },
});
const { defaults } = await import("../src/features/toronto/defaults.ts");
hooks.deregister();
const close = (actual, expected) =>
  assert.ok(Math.abs(actual - expected) < 0.00001, `${actual} != ${expected}`);
const baseline = project(defaults);
const { rows, equipment, upfront, loan, revenue, profit, value, roi } = baseline;
assert.equal(defaults.nodeCost, 650_000);
assert.equal(defaults.itPercent, 18);
close(baseline.nodeWithIT, 767_000);
close(equipment, 49_088_000);
close(project({ ...defaults, nodes: 32 }).equipment, 24_544_000);
const legacy = { ...defaults, purchasePercent: 100 };
delete legacy.itPercent;
assert.deepEqual(project(legacy), baseline);
close(upfront, 26910720);
close(loan, 22_177_280);
const firstOpex = (140000 + 68328 + 10833.33 + 1227200 / 12) * 1.03 + 18688;
const firstInterest = 277_216;
close(revenue, 1868800 * 60);
close(profit, revenue - total(rows, "opex") - total(rows, "interest"));
close(value, profit - equipment);
close(roi, value / equipment);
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
  opex: firstOpex,
  ebitda: 1868800 - firstOpex,
  interest: firstInterest,
  principal: loan / 36,
  payment: loan / 36 + firstInterest,
  collections: 1308160,
  cash: 1308160 - firstOpex + 927680 / 24 - loan / 36 - firstInterest,
}))
  close(rows[0][key], value);
close(rows[8].rent, 140000);
close(rows[9].rent, 144200);
close(rows[21].power, 68328 * 1.03 ** 2);
close(rows[21].software, 10833.33 * 1.03 ** 2);
for (const [insuranceRate, supportRate] of [[0, 0], [1, 0], [0, 3]]) {
  const row = project({ ...defaults, insuranceRate, supportRate }).rows[0];
  close(row.insurance, equipment * insuranceRate / 1200);
  close(row.support, equipment * supportRate / 1200);
  close(row.opex, firstOpex + (row.insurance + row.support - 1227200 / 12) * 1.03);
}
close(rows[23].credit, 927680 / 24);
close(rows[24].credit, 0);
close(total(rows, "credit"), 927680);
close(total(rows, "principal"), loan);
close(total(rows, "interest"), (firstInterest * 37) / 2);
close(total(rows, "balance"), 0);
close(total(rows, "cash"), total(rows, "cumulative"));
for (const r of rows) {
  close(r.cash, r.earnings - r.advance + r.credit - r.principal);
  close(r.opening - r.balance, r.principal);
}
for (const [nodes, gross, monthly] of [[64, 2336000, 700800], [64, 1168000, 350400], [32, 1168000, 350400]]) {
  const scenario = { ...defaults, nodes, price: gross / (nodes * NODE_HOURS) };
  const contract = project(scenario);
  close(contract.upfront, monthly * 48);
  close(total(contract.rows, "advance"), contract.upfront);
  contract.rows.forEach((row, i) => {
    close(row.gross, gross);
    close(row.advance, i < 48 ? monthly : 0);
    close(row.collections, gross - row.advance);
  });
  const years = Object.values(Object.groupBy(contract.rows, (row) => row.month.slice(-4)));
  [9, 12, 12, 12, 3, 0].forEach((count, i) => close(total(years[i], "advance"), monthly * count));
  close(total(project({ ...scenario, advance: 0 }).rows, "advance"), 0);
}
const short = project({ ...defaults, modelYears: 1 });
assert.deepEqual(short.rows, rows.slice(0, 12));
close(short.loan, loan);
close(short.value, short.profit - equipment);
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
const idle = project({ ...defaults, billed: 0, nodeCost: 0 });
assert.equal(idle.roi, null);
close(idle.rows[0].sla, 0);
assert.ok(idle.rows[0].cash < 0);
const noInterest = project({ ...defaults, rate: 0, prepaidRent: 0, advanceMonths: 12 });
close(noInterest.loan, equipment - upfront / 4);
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
  nodeCost: 781250, itPercent: 12.5, rent: 125000, power: 72000, supportRate: 1.5,
  software: 9500, prepaidRent: 860000,
}]) {
  const full = project(quote);
  assert.equal(quote.nodes, 64);
  for (const nodes of [32, 47]) {
    const ratio = nodes / quote.nodes;
    const reduced = { ...quote, nodes };
    const scaled = project(reduced);
    for (const key of ["equipment", "loan", "upfront", "revenue", "profit", "value"]) {
      close(scaled[key], full[key] * ratio);
    }
    close(scaled.nodeWithIT, full.nodeWithIT);
    assert.equal(scaled.rows.length, full.rows.length);
    close(scaled.roi, full.roi);
    const amounts = Object.keys(full.rows[0]).filter((key) => !["month", "price"].includes(key));
    full.rows.forEach((month, i) => {
      const smaller = scaled.rows[i];
      assert.equal(smaller.month, month.month);
      close(smaller.price, month.price);
      for (const key of amounts) close(smaller[key], month[key] * ratio);
      close(smaller.earnings / smaller.gross, month.earnings / month.gross);
    });
    for (const year of new Set(full.rows.map((row) => row.month.slice(-4)))) {
      const annual = full.rows.filter((row) => row.month.endsWith(year));
      const smaller = scaled.rows.filter((row) => row.month.endsWith(year));
      for (const key of amounts) close(total(smaller, key), total(annual, key) * ratio);
      close(total(smaller, "earnings") / total(smaller, "gross"),
        total(annual, "earnings") / total(annual, "gross"));
    }
    assert.deepEqual(project({ ...reduced, nodes: 64 }), full);
  }
}
// Purchase terms affect the investment and its financing, and equipment expenses, not GPU billing.
for (const [nodeCost, itPercent, expectedPerNode] of [
  [650_000, 0, 650_000],
  [650_000, 12.5, 731_250],
  [800_000, 18, 944_000],
  [200_000, 25, 250_000], // Fully covered by the customer advance.
  [0, 18, 0],
]) {
  const edited = { ...legacy, nodeCost, itPercent };
  const purchase = project(edited);
  assert.deepEqual(project({ ...edited, nodeCost: defaults.nodeCost, itPercent: defaults.itPercent }), baseline);
  close(purchase.nodeWithIT, expectedPerNode);
  const expectedEquipment = 64 * expectedPerNode;
  close(purchase.revenue, revenue);
  close(purchase.equipment, expectedEquipment);
  close(purchase.upfront, upfront);
  close(purchase.loan, Math.max(0, expectedEquipment - upfront));
  close(total(purchase.rows, "principal"), purchase.loan);
  close(purchase.value, purchase.profit - expectedEquipment);
  if (expectedEquipment === 0) assert.equal(purchase.roi, null);
  else close(purchase.roi, purchase.value / expectedEquipment);
  const principal = purchase.loan / 36;
  purchase.rows.forEach((row, i) => {
    const opening = principal * Math.max(36 - i, 0);
    close(row.opening, opening);
    close(row.interest, opening * 0.15 / 12);
    close(row.principal, i < 36 ? principal : 0);
    close(row.payment, row.principal + row.interest);
    close(row.insurance, expectedEquipment * 0.005 / 12);
    close(row.support, expectedEquipment * 0.02 / 12);
    close(row.opex, rows[i].opex + (expectedEquipment - equipment) * 0.025 / 12 * 1.03);
    for (const key of ["price", "gross", "rent", "power", "software", "sla"]) close(row[key], rows[i][key]);
  });
  const firstYear = purchase.rows.slice(0, 9); // April–December 2027
  close(total(firstYear, "principal"), 9 * principal);
  close(total(firstYear, "interest"), 9 * (purchase.loan - 4 * principal) * 0.15 / 12);
  close(total(firstYear, "balance"), purchase.loan - 9 * principal);
}
const discounted = project({ ...defaults, price: 3, billed: 50, priceCut: 25 });
close(discounted.equipment, equipment);
close(discounted.rows[0].gross, defaults.nodes * NODE_HOURS * 0.5 * 3);
close(discounted.rows[36].gross, discounted.rows[0].gross * 0.75);
for (const [nodes, price] of [[64, 5], [32, 5], [64, 3], [32, 3]]) {
  const { rows } = project({ ...defaults, nodes, price });
  if (price === 3) {
    const discountedOpex = (firstOpex - 18688 * 0.4) * nodes / 64;
    close(rows[0].opex, discountedOpex);
    close(total(rows.slice(0, 9), "opex"), discountedOpex * 9);
  }
  const years = Object.values(Object.groupBy(rows, (row) => row.month.slice(-4)));
  for (const period of [...rows.map((row) => [row]), ...years]) {
    const fraction = period.length / 12;
    close(total(period, "insurance"), (nodes === 64 ? 245440 : 122720) * fraction);
    close(total(period, "support"), (nodes === 64 ? 981760 : 490880) * fraction);
    const expense = total(period, "opex");
    const lines = operatingCosts.map((key) => total(period, key));
    close(lines.reduce((sum, amount) => sum + amount, 0), expense);
  }
}
assert.equal(defaults.mode, "Finance");
assert.equal(defaults.residualPercent, null);
assert.deepEqual(project({ ...defaults, residualPercent: 0 }), baseline);
for (const residualPercent of [-1, 101, NaN, Infinity]) {
  assert.throws(() => project({ ...defaults, residualPercent }), RangeError);
}
for (const rate of [0, defaults.rate]) {
  for (const residualPercent of [0, 12.5, 100]) {
    const terms = { ...defaults, residualPercent, rate };
    const finance = project(terms);
    const lease = project({ ...terms, mode: "Lease" });
    const residual = loan * residualPercent / 100;
    const regular = (loan - residual) / 36;
    close(finance.rows[35].balloon, residual);
    close(lease.rows[35].returned, residual);
    close(lease.rows[35].payment, regular + (regular + residual) * rate / 1200);
    close(finance.rows[35].payment, lease.rows[35].payment + residual);
    close(lease.value, finance.value + residual);
    close(lease.roi, lease.value / equipment);
    close(total(lease.rows, "cash"), total(finance.rows, "cash") + residual);
    for (const result of [finance, lease]) {
      close(total(result.rows, "principal"), loan - (result === lease ? residual : 0));
      close(total(result.rows, "interest"), (36 * residual + 666 * regular) * rate / 1200);
      close(result.rows[35].balance, 0);
      result.rows.forEach((row, i) => {
        close(row.opening - row.balance, row.principal + row.returned);
        close(row.cash, row.earnings - row.advance + row.credit - row.principal);
        if (i !== 35) close(row.balloon + row.returned, 0);
        if (i >= 36) close(row.payment, 0);
      });
    }
    const early = project({ ...terms, mode: "Lease", modelYears: 1 });
    close(total(early.rows, "balance"), residual + regular * 24);
    close(early.value, early.profit - equipment);
  }
}
console.log("Toronto cash flow checks passed");
