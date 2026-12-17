import { labels, money } from "./results";
import type { Metric, Month } from "./model";
import styles from "./sim.module.css";

const sections: Record<string, Metric[]> = {
  "Operating P&L": [
    "gross",
    "rent",
    "power",
    "support",
    "software",
    "contingency",
    "sla",
    "opex",
    "ebitda",
    "interest",
    "earnings",
  ],
  "After interest to cash": ["earnings", "advance", "credit", "principal", "cash", "cumulative"],
  "Customer collections": ["price", "gross", "advance", "collections"],
  "Debt service": ["opening", "principal", "interest", "payment", "balance"],
};
interface Props {
  month: Month;
}
export function Bridge({ month }: Props) {
  return (
    <div className={styles.bridge}>
      {Object.entries(sections).map(([name, metrics]) => (
        <section key={name}>
          <h3>{name}</h3>
          {metrics.map((key) => {
            const subtract =
              key === "advance" ||
              (name === "Operating P&L" &&
                ["rent", "power", "support", "software", "contingency", "sla", "interest"].includes(key)) ||
              (key === "principal" && name === "After interest to cash");
            return (
              <div
                key={key}
                className={
                  ["cash", "ebitda", "earnings", "payment", "collections", "opex"].includes(key)
                    ? styles.subtotal
                    : undefined
                }
              >
                <span>{labels[key]}</span>
                <span>{money.format(subtract && month[key] ? -month[key] : month[key])}</span>
              </div>
            );
          })}
        </section>
      ))}
    </div>
  );
}
