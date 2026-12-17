"use client";

import { useState } from "react";
import { SharedPdf } from "./SharedPdf";
import styles from "./shared.module.css";

type Props = { documents: { label: string; url: string }[] };

export function SharedDataCenter({ documents }: Props) {
  const [selection, setSelection] = useState<string>();
  const active = documents.find(({ url }) => url === selection) ?? documents[0];
  if (!active) return null;

  return <>
    <div className={styles.documentPicker} role="group" aria-label="Data Center documents">
      {documents.map(({ label, url }) => (
        <button key={url} type="button" aria-pressed={url === active.url} onClick={() => setSelection(url)}>
          {label}
        </button>
      ))}
    </div>
    <SharedPdf key={active.url} url={active.url} />
  </>;
}
