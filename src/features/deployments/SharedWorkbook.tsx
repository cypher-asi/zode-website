"use client";

import { useId, useState, type KeyboardEvent } from "react";
import { SharedBomTable } from "./SharedBomTable";
import { ITEM_COLUMNS, type PublicSheet } from "./bom/publicSheet";
import styles from "./shared.module.css";

type Props = { sheets: PublicSheet[] };

export function SharedWorkbook({ sheets }: Props) {
  const [index, setIndex] = useState(0);
  const [download, setDownload] = useState<"idle" | "busy" | "error">("idle");
  const sheet = sheets[index];
  const id = useId();

  function navigate(event: KeyboardEvent<HTMLButtonElement>) {
    const count = sheets.length;
    let next: number;
    switch (event.key) {
      case "ArrowRight": next = (index + 1) % count; break;
      case "ArrowLeft": next = (index + count - 1) % count; break;
      case "Home": next = 0; break;
      case "End": next = count - 1; break;
      default: return;
    }
    event.preventDefault();
    setIndex(next);
    document.getElementById(`${id}-tab-${next}`)?.focus();
  }

  async function downloadWorkbook() {
    setDownload("busy");
    try {
      const { workbook } = await import("./bom/workbook");
      const url = URL.createObjectURL(new Blob([workbook(sheets)], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      }));
      try {
        const link = document.createElement("a");
        link.href = url;
        link.download = "deployment-bom.xlsx";
        link.click();
      } finally {
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      }
      setDownload("idle");
    } catch {
      setDownload("error");
    }
  }

  return (
    <section className={`${styles.panel} ${styles.workbook}`}>
      <form id="bom-export" onSubmit={(event) => { event.preventDefault(); if (sheet && download !== "busy") void downloadWorkbook(); }}>
        <h1>Bill of materials</h1>
        <button className={styles.action} type="submit" disabled={!sheet || download === "busy"}>
          {download === "busy" ? "Preparing Excel…" : "Download Excel"}
        </button>
      </form>
      {download === "error" && <p role="alert">The workbook could not be downloaded. Please try again.</p>}
      {!sheet ? <p>No worksheets available.</p> : <>
        <div className={styles.sheetNav} role="tablist" aria-label="Worksheets">
          {sheets.map((item, i) => (
            <button key={item.name} role="tab" type="button" id={`${id}-tab-${i}`}
              aria-controls={`${id}-panel-${i}`} aria-selected={index === i} tabIndex={index === i ? 0 : -1}
              onKeyDown={navigate} onClick={() => setIndex(i)}>
              {item.name}
            </button>
          ))}
        </div>
        {sheets.map((item, i) => (
          <div key={item.name} role="tabpanel" id={`${id}-panel-${i}`} aria-labelledby={`${id}-tab-${i}`}
            hidden={index !== i} className={styles.sheetScroll} tabIndex={0}>
            {index === i && (item.rows.length ? (
              item.name === "BOM items" && ITEM_COLUMNS.every((column, c) => item.columns[c] === column) ? (
                <SharedBomTable sheet={item} />
              ) : <table aria-label={item.name}>
                <thead><tr>
                  <th scope="col" aria-label="Row number">#</th>
                  {item.columns.map(column => (
                    <th key={column} scope="col" className={column === "Units" ? styles.units : undefined}>{column}</th>
                  ))}
                </tr></thead>
                <tbody>{item.rows.map((row, r) => (
                  <tr key={r}>
                    <th scope="row">{r + 1}</th>
                    {row.map((cell, c) => (
                      <td key={item.columns[c]} className={item.columns[c] === "Units" ? styles.units : undefined}>{cell}</td>
                    ))}
                  </tr>
                ))}</tbody>
              </table>
            ) : <p>No rows in {item.name}.</p>)}
          </div>
        ))}
      </>}
    </section>
  );
}
