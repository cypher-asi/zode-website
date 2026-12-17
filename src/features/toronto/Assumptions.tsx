import { Field } from "./Field";
import { DEFAULT_IT_PERCENT, QUOTE_NODES, type Scenario } from "./model";
import { money } from "./results";
import styles from "./sim.module.css";

const groups: Record<string, [keyof Scenario, string, number, number, number?][]> = {
  Contract: [
    ["modelYears", "Model duration (years)", 10, 1, 1],
    ["price", "$/GPU-hour", 25, 0.01],
    ["billed", "Billed utilization (%)", 100, 0.1],
    ["nodes", "B300 nodes", 512, 1, 1],
    ["advanceMonths", "Advance coverage (months)", 120, 1, 1],
    ["advance", "Customer advance (%)", 100, 0.1],
  ],
  Financing: [
    ["loanYears", "Loan term (years)", 10, 1, 1],
    ["rate", "Annual interest (%)", 50, 0.1],
    ["priceCut", "Annual GPU price cut after loan (%)", 100, 0.1],
  ],
  "Operating costs": [
    ["rent", "DC capacity rent ($/mo)", 500000, 100],
    ["power", "Demand & electricity ($/mo)", 500000, 100],
    ["support", "Insurance & support ($/mo)", 500000, 100],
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
  update: (scenario: Scenario) => void;
}
export function Assumptions({ scenario, update, nodeWithIT, equipment }: Props) {
  return (
    <aside className={styles.controls}>
      {Object.entries(groups).map(([group, fields]) => (
        <details key={group} open={group !== "Operating costs"}>
          <summary>{group}</summary>
          {group === "Operating costs" && (
            <p>Enter dollar amounts for {QUOTE_NODES} nodes. Results scale to {scenario.nodes} nodes.</p>
          )}
          {group === "Financing" && (
            <>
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
