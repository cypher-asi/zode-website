"use client";
import { useRef, useState } from "react";
import { Assumptions } from "./Assumptions";
import { Bridge } from "./Bridge";
import { Schedule } from "./Schedule";
import { project, type Scenario } from "./model";
import { money } from "./results";
import styles from "./sim.module.css";

interface Props {
  initial: Scenario;
}
export function Simulator({ initial }: Props) {
  const [scenario, setScenario] = useState(initial);
  const [index, select] = useState(0);
  const picker = useRef<HTMLSelectElement>(null);
  const { rows, nodeWithIT, equipment, upfront, loan, residual, revenue, profit, value, roi } = project(scenario);
  const current = rows[index];
  const last = rows[rows.length - 1];
  const high = Math.max(0, ...rows.map((r) => r.cash));
  const low = Math.min(0, ...rows.map((r) => r.cash));
  const span = high - low || 1;
  function update(next: Scenario) {
    setScenario(next);
    select(Math.min(index, next.modelYears * 12 - 1));
  }
  function reset() {
    setScenario(initial);
    select(0);
  }
  function inspect(i: number) {
    select(i);
    picker.current?.focus({ preventScroll: true });
    picker.current?.scrollIntoView({ block: "center" });
  }
  return (
    <div className={styles.page}>
      <header>
        <div>
          <h1>Toronto cash flow</h1>
          <p>
            B300 · {scenario.nodes * 8} GPUs · Apr 2027 – {last.month} · USD
          </p>
        </div>
        <button onClick={reset}>Reset</button>
      </header>
      <div className={styles.layout}>
        <Assumptions scenario={scenario} update={update} nodeWithIT={nodeWithIT} equipment={equipment}
          insurance={rows[0].insurance} support={rows[0].support} />
        <div className={styles.results}>
          <h2>{scenario.modelYears}-year results · {scenario.nodes} nodes</h2>
          <p className={styles.funding}>
            Equipment {money.format(equipment)} − advance {money.format(upfront)} · {scenario.mode} {money.format(loan)}
            {` · ${scenario.mode === "Lease" ? "Noncash return" : "Final balloon"} at term end ${money.format(residual)}`}
            {last.balance > 0 && ` · Remaining balance ${money.format(last.balance)}`}
          </p>
          <div className={styles.stats} aria-live="polite">
            <div>Total revenue<strong>{money.format(revenue)}</strong></div>
            <div>Net profit before depreciation &amp; tax<strong>{money.format(profit)}</strong></div>
            <div>Total value generated<strong>{money.format(value)}</strong>Net profit less equipment cost{scenario.mode === "Lease" && " net of modeled return"}</div>
            <div>ROI on equipment<strong>{roi === null ? "N/A" : `${(roi * 100).toFixed(2)}%`}</strong>
              {roi === null ? "No equipment cost" : "Value divided by equipment cost"}
            </div>
            <div>Net cash after payments<strong>{money.format(last.cumulative)}</strong></div>
            <div>{current.month} net cash<strong>{money.format(current.cash)}</strong></div>
          </div>
          <div className={styles.chart} role="group" aria-label="Monthly net cash">
            <i aria-hidden="true" style={{ bottom: `${(-low * 100) / span}%` }} />
            {rows.map((r, i) => (
              <button
                key={r.month}
                title={`${r.month}: ${money.format(r.cash)}`}
                aria-pressed={i === index}
                data-negative={r.cash < 0}
                onClick={() => select(i)}
              >
                <span
                  style={{
                    bottom: `${((Math.min(0, r.cash) - low) * 100) / span}%`,
                    height: `${(Math.abs(r.cash) * 100) / span}%`,
                  }}
                />
              </button>
            ))}
          </div>
          <p className={styles.axis}>
            <span>Apr 2027</span>
            <span>Monthly net cash</span>
            <span>{last.month}</span>
          </p>
          <header>
            <h2>
              Month {index + 1} of {rows.length}
            </h2>
            <select
              aria-label="Selected month"
              ref={picker}
              value={index}
              onChange={(e) => select(Number(e.target.value))}
            >
              {rows.map((r, i) => (
                <option key={r.month} value={i}>
                  {r.month}
                </option>
              ))}
            </select>
          </header>
          <Bridge month={current} />
        </div>
      </div>
      <Schedule rows={rows} index={index} select={select} inspect={inspect} />
      <details className={styles.notes}>
        <summary>Model assumptions</summary>
        <p>
          Each node has 8 GPUs billed for 730 hours per month at the selected utilization. The price cut
          compounds in the first month after the funding term and every 12 months thereafter, even with no debt.
          Rent, power and software rise each January from 2028. Contingency applies to rent, power, software, insurance and support;
          SLA applies to gross revenue. Net profit is revenue less operating costs and interest.
        </p>
        <p>
          The advance equals the selected percentage of starting monthly revenue times coverage months.
          It reduces the funded amount to a minimum of zero. Equal monthly offsets continue through coverage;
          negative collections represent credits owed to the customer. Rent is funded separately and credited
          evenly over 24 months. Neither prepayment changes profit.
        </p>
        <p>
          Net cash starts after upfront transactions: collections less operating costs and funding payments,
          plus rent credits. Equal principal installments exclude the residual. Interest uses the full
          opening balance, including residual, at the annual rate divided by 12. Finance includes the balloon
          in final principal and payment. Lease clears the residual by equipment return without a cash payment.
          Only months shown count, with no early settlement.
        </p>
        <p>
          Value deducts equipment cost from profit, less any noncash return within the projection.
          ROI divides value by full equipment cost for the whole model, not annually. Operations after a
          lease return assume continued capacity without replacement costs.
        </p>
        <p>
          Schedule totals sum unrounded flows for modeled months in the selected calendar year.
          Opening balance uses the first month; closing balance and cumulative cash use the last.
          GPU prices are not summed. Displayed cents may differ by rounding. Excludes depreciation, taxes, corporate
          overhead, fees and resale. Edits are not saved.
        </p>
      </details>
    </div>
  );
}
