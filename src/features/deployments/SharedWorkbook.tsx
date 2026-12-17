"use client";

import { useState } from "react";
import type { PublicSheet } from "./bom/publicSheet";
import styles from "./shared.module.css";

type Props = { sheets: PublicSheet[] };

export function SharedWorkbook({ sheets }: Props) {
  const [index, setIndex] = useState(0);
  const [download, setDownload] = useState<"idle" | "busy" | "error">("idle");
  const sheet = sheets[index];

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

  return <section className={styles.panel}>
    <h1>Bill of materials</h1>
    {!sheet ? <p>No worksheets available.</p> : <>
      <button className={styles.action} type="button" onClick={downloadWorkbook} disabled={download === "busy"}>
        {download === "busy" ? "Preparing Excel…" : "Download Excel"}
      </button>
      {download === "error" && <p role="alert">The workbook could not be downloaded. Please try again.</p>}
      <div className={styles.sheetNav} role="group" aria-label="Worksheets">
        {sheets.map((item, i) => <button key={item.name} type="button" aria-pressed={index === i} onClick={() => setIndex(i)}>{item.name}</button>)}
      </div>
      {sheet.rows.length ? <div className={styles.sheetScroll} role="region" aria-label={sheet.name} tabIndex={0}>
        <table><caption>{sheet.name}</caption>
          <thead><tr>{sheet.columns.map(column => <th key={column} scope="col">{column}</th>)}</tr></thead>
          <tbody>{sheet.rows.map((row, r) => <tr key={r}>{row.map((cell, c) => <td key={sheet.columns[c]}>{cell}</td>)}</tr>)}</tbody>
        </table>
      </div> : <p>No rows in {sheet.name}.</p>}
    </>}
  </section>;
}
