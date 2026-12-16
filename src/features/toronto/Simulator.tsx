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
  const rows = project(scenario);
  const current = rows[index];
  const last = rows[rows.length - 1];
  const high = Math.max(0, ...rows.map((r) => r.cash));
  const low = Math.min(0, ...rows.map((r) => r.cash));
  const span = high - low || 1;
  function update(next: Scenario) {
    setScenario(next);
    select(Math.min(index, next.term - 1));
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
        <Assumptions scenario={scenario} update={update} />
        <div className={styles.results}>
          <div className={styles.stats} aria-live="polite">
            <div>
              {current.month} net cash<strong>{money.format(current.cash)}</strong>
            </div>
            <div>
              Term net cash<strong>{money.format(last.cumulative)}</strong>
            </div>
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
              Month {index + 1} of {scenario.term}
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
      <h2>Monthly schedule</h2>
      <Schedule rows={rows} index={index} select={inspect} />
      <details className={styles.notes}>
        <summary>Model assumptions</summary>
        <p>
          Each node has 8 GPUs billed for 730 hours per month at the selected utilization. Monthly costs and
          loan size are independent of node count. Rent, power and software rise each January starting in
          2028. Contingency covers the four base costs before SLA, which is charged on gross revenue.
        </p>
        <p>
          Upfront transactions are settled before April. The advance offsets collections evenly over the term.
          Prepaid rent offsets cash costs in 24 equal monthly credits; a shorter term uses only credits within
          it. Neither changes EBITDA. Principal is equal each month; interest uses opening debt at the annual
          rate divided by 12.
        </p>
        <p>
          Cumulative cash starts at zero. Term figures sum unrounded flows and show first opening and final
          closing balances. Displayed cents may differ by rounding. Excludes depreciation, taxes, corporate
          overhead, fees and resale. Edits are not saved.
        </p>
      </details>
    </div>
  );
}
