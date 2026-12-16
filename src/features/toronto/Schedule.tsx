import { useEffect, useRef } from "react";
import { labels, money, type Selection } from "./results";
import { total, type Metric } from "./model";
import styles from "./sim.module.css";

const groups: Record<string, Metric[]> = {
  Revenue: ["price", "gross", "advance", "collections"],
  Expenses: ["opex", "credit", "ebitda", "earnings"],
  Loan: ["opening", "interest", "principal", "payment", "balance"],
  "Net cash": ["cash", "cumulative"],
};

const scheduleLabels = {
  ...labels,
  interest: "Interest expense",
  principal: "Principal repayment",
  payment: "Total loan payment",
};

interface Props extends Selection {
  inspect: (index: number) => void;
}

export function Schedule({ rows, index, select, inspect }: Props) {
  const scroll = useRef<HTMLDivElement>(null);
  const years = rows.map((row) => row.month.slice(-4));
  const year = years[index];
  const start = years.indexOf(year);
  const months = rows.slice(start, years.lastIndexOf(year) + 1);

  // Reveal external selections without scrolling the page away from the chart.
  useEffect(() => {
    const container = scroll.current;
    const cell = container?.querySelector('thead [aria-current="true"]');
    const label = container?.querySelector("thead th");
    if (!container || !cell || !label) return;
    const { left, right } = cell.getBoundingClientRect();
    const min = label.getBoundingClientRect().right;
    const max = container.getBoundingClientRect().left + container.clientWidth;
    if (left < min) container.scrollLeft += left - min;
    else if (right > max) container.scrollLeft += right - max;
  }, [index]);

  return (
    <>
      <header>
        <h2>Monthly schedule</h2>
        <select
          aria-label="Schedule year"
          value={year}
          onChange={(event) => select(years.indexOf(event.target.value))}
        >
          {Array.from(new Set(years), (option) => <option key={option}>{option}</option>)}
        </select>
      </header>
      <div className={styles.scroll} ref={scroll}>
        <table aria-label={`Monthly schedule for ${year}`}>
          <thead>
            <tr>
              <th scope="col">Line item</th>
              {months.map((row, i) => (
                <th key={row.month} scope="col" aria-current={start + i === index}>
                  <button onClick={() => inspect(start + i)}>{row.month}</button>
                </th>
              ))}
              <th scope="col">Total</th>
            </tr>
          </thead>
          {Object.entries(groups).map(([name, metrics]) => (
            <tbody key={name} className={name === "Net cash" ? styles.cashSummary : undefined}>
              <tr>
                <th scope="rowgroup" colSpan={months.length + 2}>
                  <span>{name}</span>
                </th>
              </tr>
              {metrics.map((key) => (
                <tr key={key}>
                  <th scope="row">{scheduleLabels[key]}</th>
                  {months.map((row, i) => (
                    <td key={row.month} data-selected={start + i === index}>
                      {money.format(row[key])}
                    </td>
                  ))}
                  <td>{key === "price" ? "–" : money.format(total(months, key))}</td>
                </tr>
              ))}
            </tbody>
          ))}
        </table>
      </div>
    </>
  );
}
