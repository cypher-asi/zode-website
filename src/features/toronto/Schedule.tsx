import { labels, money, type Selection } from "./results";
import { total, type Metric } from "./model";
import styles from "./sim.module.css";

const columns: Metric[] = [
  "cash",
  "cumulative",
  "price",
  "gross",
  "opex",
  "ebitda",
  "earnings",
  "advance",
  "collections",
  "credit",
  "opening",
  "principal",
  "interest",
  "payment",
  "balance",
];
export function Schedule({ rows, index, select }: Selection) {
  return (
    <div className={styles.scroll}>
      <table aria-label="Monthly schedule">
        <thead>
          <tr>
            <th>Month</th>
            {columns.map((key) => (
              <th key={key}>{labels[key]}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={row.month} aria-current={i === index} onClick={() => select(i)}>
              <th scope="row">
                <button
                  onClick={(event) => {
                    event.stopPropagation();
                    select(i);
                  }}
                >
                  {row.month}
                </button>
              </th>
              {columns.map((key) => (
                <td key={key}>{money.format(row[key])}</td>
              ))}
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <th>Model</th>
            {columns.map((key) => (
              <td key={key}>{key === "price" ? "–" : money.format(total(rows, key))}</td>
            ))}
          </tr>
        </tfoot>
      </table>
    </div>
  );
}
