import { useState } from "react";
import { Field } from "./Field";
import { DEFAULT_IT_PERCENT, QUOTE_NODES, type Scenario } from "./model";
import { money } from "./results";
import styles from "./sim.module.css";

const groups: Record<string, [Exclude<keyof Scenario, "mode" | "residualPercent">, string, number, number, number?][]> = {
  Contract: [
    ["modelYears", "Model duration (years)", 10, 1, 1],
    ["price", "$/GPU-hour", 25, 0.01],
    ["billed", "Billed utilization (%)", 100, 0.1],
    ["nodes", "B300 nodes", 512, 1, 1],
    ["advanceMonths", "Advance coverage (months)", 120, 1, 1],
    ["advance", "Customer advance (%)", 100, 0.1],
  ],
  Financing: [
    ["loanYears", "Funding term (years)", 10, 1, 1],
    ["rate", "Annual interest (%)", 50, 0.1],
    ["priceCut", "Annual GPU price cut after term (%)", 100, 0.1],
  ],
  "Operating costs": [
    ["rent", "DC capacity rent ($/mo)", 500000, 100],
    ["power", "Demand & electricity ($/mo)", 500000, 100],
    ["software", "Software & security ($/mo)", 100000, 100],
    ["sla", "SLA (%)", 100, 0.1],
    ["contingency", "Contingency (%)", 100, 0.1],
    ["escalation", "January increase (%)", 30, 0.1],
    ["prepaidRent", "Prepaid rent ($)", 5000000, 1000],
  ],
};
interface Props {
  scenario: Scenario;
  nodeWithIT: number;
  equipment: number;
  insurance: number;
  support: number;
  update: (scenario: Scenario) => void;
}
export function Assumptions({ scenario, update, nodeWithIT, equipment, insurance, support }: Props) {
  const [draft, setDraft] = useState<string | null>(null);
  function editResidual(input: HTMLInputElement) {
    setDraft(input.value);
    if (input.validity.valid) {
      update({ ...scenario, residualPercent: input.value === "" ? null : input.valueAsNumber });
    }
  }
  return (
    <aside className={styles.controls}>
      {Object.entries(groups).map(([group, fields]) => (
        <details key={group} open={group !== "Operating costs"}>
          <summary>{group}</summary>
          {group === "Operating costs" && (
            <>
              <p>Enter dollar amounts for {QUOTE_NODES} nodes. Results scale to {scenario.nodes} nodes.</p>
              <p>Annual rates apply to equipment cost including IT for {scenario.nodes} nodes.</p>
              <Field label="Insurance (% per year)" min={0} max={2} step={0.1}
                value={scenario.insuranceRate} onChange={(insuranceRate) => update({ ...scenario, insuranceRate })} />
              <p>Insurance: <output>{money.format(insurance)}/mo</output></p>
              <Field label="Support (% per year)" min={0} max={5} step={0.25}
                value={scenario.supportRate} onChange={(supportRate) => update({ ...scenario, supportRate })} />
              <p>Support: <output>{money.format(support)}/mo</output></p>
            </>
          )}
          {group === "Financing" && (
            <>
              <div className={styles.field}>
                <label>
                  Funding mode
                  <select value={scenario.mode} onChange={(event) =>
                    update({ ...scenario, mode: event.target.value === "Lease" ? "Lease" : "Finance" })}>
                    <option>Finance</option>
                    <option>Lease</option>
                  </select>
                </label>
              </div>
              <div className={styles.field}>
                <label>
                  Residual (%)
                  <input type="number" inputMode="decimal" min={0} max={100} step="any"
                    placeholder="Optional" aria-describedby="residual-help residual-error"
                    value={draft ?? scenario.residualPercent ?? ""}
                    onChange={(event) => editResidual(event.currentTarget)} onBlur={() => setDraft(null)} />
                </label>
                <small id="residual-error">Enter 0 to 100 or leave blank. Results use the last valid value.</small>
                <p id="residual-help">Share of funding after the advance. Blank means zero. {scenario.mode === "Lease"
                  ? "Return equipment at term end without paying the residual."
                  : "Pay the residual as a final balloon."}</p>
              </div>
              <Field grouped label="Node cost ($/node)" min={0} max={100000000} step={1}
                value={scenario.nodeCost} onChange={(nodeCost) => update({ ...scenario, nodeCost })} />
              <Field label="IT (%)" min={0} max={100} step={0.1}
                value={scenario.itPercent ?? DEFAULT_IT_PERCENT} onChange={(itPercent) => update({ ...scenario, itPercent })} />
              <p><label>Node + IT cost ($/node): <output>{money.format(nodeWithIT)}</output></label></p>
              <p><label>Total equipment cost: <output>{money.format(equipment)}</output></label></p>
            </>
          )}
          {fields.map(([key, label, max, step, min = 0]) => (
            <Field
              key={key}
              label={label}
              min={min}
              max={max}
              step={step}
              value={scenario[key]}
              onChange={(value) => update({ ...scenario, [key]: value })}
            />
          ))}
        </details>
      ))}
    </aside>
  );
}
