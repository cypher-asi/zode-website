import { useEffect, useRef, useState } from "react";
import { labels, money, nodeDetail, type Selection } from "./results";
import { operatingCosts, total, type Metric } from "./model";
import styles from "./sim.module.css";

const groups: Record<string, Metric[]> = {
  Revenue: ["price", "gross", "advance", "collections"],
  Expenses: ["opex", "credit", "ebitda", "earnings"],
  Loan: ["opening", "interest", "principal", "payment", "balance"],
  "Net cash": ["cash", "cumulative"],
};

const scheduleLabels = {
  ...labels,
  gross: "Gross revenue / node price",
  interest: "Interest expense",
  principal: "Principal repayment",
  payment: "Total loan payment",
};

interface Props extends Selection {
  nodes: number;
  inspect: (index: number) => void;
}

export function Schedule({ nodes, rows, index, select, inspect }: Props) {
  const scroll = useRef<HTMLDivElement>(null);
  const [view, setView] = useState<"Monthly" | "Annual">("Monthly");
  const [expanded, setExpanded] = useState(false);
  const visibleGroups = Object.entries(groups).map(([name, metrics]) => ({
    name,
    metrics: metrics.flatMap((key) => key === "opex" && expanded ? [key, ...operatingCosts] : [key]),
  }));
  const monthly = view === "Monthly";
  const years = rows.map((row) => row.month.slice(-4));
  const year = years[index];
  const start = years.indexOf(year);
  const calendar = Array.from(new Set(years), (label) => ({
    label,
    months: rows.slice(years.indexOf(label), years.lastIndexOf(label) + 1),
  }));
  const summaries = monthly ? calendar.filter((group) => group.label === year) : calendar;
  const months = monthly ? summaries[0].months : [];

  // Reveal external selections without scrolling the page away from the chart.
  useEffect(() => {
    const container = scroll.current;
    if (!monthly) return;
    const cell = container?.querySelector('thead [aria-current="true"]');
    const label = container?.querySelector("thead th");
    if (!container || !cell || !label) return;
    const { left, right } = cell.getBoundingClientRect();
    const min = label.getBoundingClientRect().right;
    const max = container.getBoundingClientRect().left + container.clientWidth;
    if (left < min) container.scrollLeft += left - min;
    else if (right > max) container.scrollLeft += right - max;
  }, [index, monthly]);

  return (
    <>
      <header>
        <h2>{view} schedule</h2>
        <div className={styles.scheduleControls}>
          <div role="group" aria-label="Schedule view">
            {(["Monthly", "Annual"] as const).map((option) => (
              <button
                key={option}
                type="button"
                aria-pressed={view === option}
                onClick={() => setView(option)}
              >
                {option}
              </button>
            ))}
          </div>
          {monthly && (
            <select
              aria-label="Schedule year"
              value={year}
              onChange={(event) => select(years.indexOf(event.target.value))}
            >
              {calendar.map(({ label }) => <option key={label}>{label}</option>)}
            </select>
          )}
        </div>
      </header>
      <p className={styles.funding}>
        {nodes} nodes · Below each total: amount per node · % of billed node price
        (gross revenue per node for the months in that column). Debt balances and cumulative cash are snapshots.
      </p>
      <div key={view} className={styles.scroll} ref={scroll}>
        <table aria-label={monthly ? `Monthly schedule for ${year}` : "Annual schedule"} data-monthly={monthly}>
          <thead>
            <tr>
              <th scope="col">Line item</th>
              {months.map((row, i) => (
                <th key={row.month} scope="col" aria-current={start + i === index}>
                  <button onClick={() => inspect(start + i)}>{row.month}</button>
                </th>
              ))}
              {summaries.map(({ label }) => (
                <th key={label} scope="col">{monthly ? "Total" : label}</th>
              ))}
            </tr>
          </thead>
          {visibleGroups.map(({ name, metrics }) => (
            <tbody key={name} className={name === "Net cash" ? styles.cashSummary : undefined}>
              <tr>
                <th scope="rowgroup" colSpan={1 + months.length + summaries.length}>
                  <span>{name}</span>
                </th>
              </tr>
              {metrics.map((key) => (
                <tr key={key}>
                  <th scope="row" className={operatingCosts.includes(key) ? styles.expense : undefined}>
                    {key === "opex" ? (
                      <button
                        type="button"
                        className={styles.disclosure}
                        aria-expanded={expanded}
                        onClick={() => setExpanded((open) => !open)}
                      >
                        <span aria-hidden="true">{expanded ? "▾" : "▸"}</span> {scheduleLabels[key]}
                      </button>
                    ) : scheduleLabels[key]}
                  </th>
                  {months.map((row, i) => (
                    <td key={row.month} data-selected={start + i === index}>
                      {money.format(row[key])}
                      {key !== "price" && <small>{nodeDetail(row[key], row.gross, nodes)}</small>}
                    </td>
                  ))}
                  {summaries.map(({ label, months }) => {
                    if (key === "price") return <td key={label}>–</td>;
                    const amount = total(months, key);
                    return (
                      <td key={label}>
                        {money.format(amount)}
                        <small>{nodeDetail(amount, total(months, "gross"), nodes)}</small>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          ))}
        </table>
      </div>
    </>
  );
}
