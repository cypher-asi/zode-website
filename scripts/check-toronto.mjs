import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { project, total } from "../src/features/toronto/model.ts";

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
const rows = project(defaults);
assert.equal(rows.length, 48);
assert.equal(rows[0].month, "Apr 2027");
assert.equal(rows.at(-1).month, "Mar 2031");
for (const [key, value] of Object.entries({
  gross: 1868800,
  opex: 340557.4998,
  ebitda: 1528242.5002,
  interest: 243780,
  principal: 406300,
  payment: 650080,
  collections: 1308160,
  cash: 356175.8335333333,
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
close(total(rows, "principal"), defaults.loan);
close(total(rows, "interest"), (243780 * 49) / 2);
close(total(rows, "balance"), 0);
close(total(rows, "cash"), total(rows, "cumulative"));
for (const r of rows) {
  close(r.cash, r.earnings - r.advance + r.credit - r.principal);
  close(r.opening - r.balance, r.principal);
}
const short = project({ ...defaults, term: 6, advance: 100, loan: 0 });
close(short[0].ebitda, rows[0].ebitda);
close(short[0].collections, 0);
close(total(short, "credit"), 927680 / 4);
close(short[0].payment, 0);
const idle = project({ ...defaults, billed: 0, term: 1 })[0];
close(idle.sla, 0);
close(idle.principal, defaults.loan);
assert.ok(idle.cash < 0);
console.log("Toronto cash flow checks passed");
