import { Field } from "./Field";
import { NODE_HOURS, QUOTE_NODES, type Scenario } from "./model";
import styles from "./sim.module.css";

const MAX_RATE = 25;
const groups: Record<string, [keyof Scenario, string, number, number, number?][]> = {
  Contract: [
    ["modelYears", "Model duration (years)", 10, 1, 1],
    ["price", "$/GPU-hour", MAX_RATE, 0.01],
    ["billed", "Billed utilization (%)", 100, 0.1],
    ["nodes", "B300 nodes", 512, 1, 1],
    ["advanceMonths", "Advance coverage (months)", 120, 1, 1],
    ["advance", "Customer advance (%)", 100, 0.1],
  ],
  Financing: [
    ["equipment", `Equipment ($ for ${QUOTE_NODES} nodes)`, 100000000, 1],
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
  update: (scenario: Scenario) => void;
}
export function Assumptions({ scenario, update }: Props) {
  return (
    <aside className={styles.controls}>
      {Object.entries(groups).map(([group, fields]) => (
        <details key={group} open={group !== "Operating costs"}>
          <summary>{group}</summary>
          {group === "Operating costs" && (
            <p>Enter dollar amounts for {QUOTE_NODES} nodes. Results scale to {scenario.nodes} nodes.</p>
          )}
          {group === "Contract" && (
            <Field
              label="Price per node ($/mo at 100%)"
              min={0}
              max={MAX_RATE * NODE_HOURS}
              step={100}
              value={Number((scenario.price * NODE_HOURS).toFixed(2))}
              onChange={(monthly) => update({ ...scenario, price: monthly / NODE_HOURS })}
            />
          )}
          {fields.map(([key, label, max, step, min = 0]) => (
            <Field
              key={key}
              label={label}
              min={min}
              max={max}
              step={step}
              value={key === "price" ? Number(scenario.price.toFixed(8)) : scenario[key]}
              onChange={(value) => update({ ...scenario, [key]: value })}
            />
          ))}
        </details>
      ))}
    </aside>
  );
}
