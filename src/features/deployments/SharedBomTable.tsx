import type { PublicSheet } from "./bom/publicSheet";
import styles from "./shared.module.css";

const unitsFormat = new Intl.NumberFormat("en-US");

type Props = { sheet: PublicSheet };

export function SharedBomTable({ sheet }: Props) {
  return (
    <table className={styles.bomTable} aria-label={sheet.name}>
      <thead><tr>
        <th scope="col">Hardware details</th>
        <th scope="col" className={styles.units}>Units</th>
      </tr></thead>
      <tbody>{sheet.rows.map(([hardware, spec, allocation, part, units], index) => {
        const heading = sheet.headings?.[index];
        if (heading) return (
          <tr key={index} data-heading={heading}>
            <th colSpan={2}>{hardware}</th>
          </tr>
        );
        return (
          <tr key={index}>
            <th scope="row">
              <div className={styles.hardwareDetails}>
                <div>
                  <strong>{hardware}</strong>
                  <span className={styles.allocation}>{allocation}</span>
                </div>
                {(spec !== "" || part !== "") && <div>
                  {spec && <span><span className={styles.srOnly}>Design specification: </span>{spec}</span>}
                  {part && <span className={styles.part}>Verified part: {part}</span>}
                </div>}
              </div>
            </th>
            <td className={styles.units}>{typeof units === "number" ? unitsFormat.format(units) : units}</td>
          </tr>
        );
      })}</tbody>
    </table>
  );
}
