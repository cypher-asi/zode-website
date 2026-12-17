"use client";

import type { ReactElement } from "react";
import dynamic from "next/dynamic";
import viewer from "@/features/data-room/Viewer.module.css";
import styles from "./shared.module.css";

const PdfViewer = dynamic(() => import("@/features/data-room/viewers/PdfViewer"), {
  ssr: false,
  loading: () => <div className={viewer.status}>Loading PDF…</div>,
});

const QuietPdfViewer = dynamic(() => import("@/features/data-room/viewers/PdfViewer"), { ssr: false });

type SharedPdfProps = { url: string; quiet?: boolean };

const ignoreFit = () => {};

/** A shared deployment's PDF, drawn by the data room's viewer since the site's CSP forbids framing it. */
export function SharedPdf({ url, quiet }: SharedPdfProps): ReactElement {
  const Viewer = quiet ? QuietPdfViewer : PdfViewer;
  return (
    <div className={styles.frame}>
      <Viewer quiet={quiet} url={url} zoom="fit" onFitScale={ignoreFit} />
    </div>
  );
}
