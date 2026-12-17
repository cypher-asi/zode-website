import { labels, money, nodeDetail } from "./results";
import { nodeLine, type Metric, type Month } from "./model";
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
  nodes: number;
}
export function Bridge({ month, nodes }: Props) {
  const { price } = nodeLine(month.gross, month.gross, nodes);
  return (
    <>
      <p className={styles.funding}>
        <strong>{month.month} · {nodes} nodes · Billed price per node: {price === null ? "–" : money.format(price)}</strong>
        <br />Below each total: amount per node · % of monthly gross revenue per node.
      </p>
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
              const amount = subtract && month[key] ? -month[key] : month[key];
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
                  <span className={styles.amount}>
                    {money.format(amount)}
                    {key !== "price" && <small>{nodeDetail(amount, month.gross, nodes)}</small>}
                  </span>
                </div>
              );
            })}
          </section>
        ))}
      </div>
    </>
  );
}
