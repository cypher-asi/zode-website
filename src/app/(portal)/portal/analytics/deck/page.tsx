import type { Metadata } from "next";
import { Suspense } from "react";
import { loadDeckReport } from "@/features/analytics/deckReport";
import { duration } from "@/features/analytics/format";
import { PortalLoading } from "@/features/portal/PortalLoading";
import { Empty, PageHeader } from "@/features/portal/sections";
import styles from "@/features/portal/portal.module.css";
import a from "@/features/analytics/analytics.module.css";

export const metadata: Metadata = {
  title: "Investor deck engagement | Analytics | ZODE",
  robots: { index: false, follow: false },
};

export default function DeckReportPage() {
  return (
    <Suspense fallback={<PortalLoading />}>
      <Report />
    </Suspense>
  );
}

const utc = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" });

async function Report() {
  const rows = await loadDeckReport();
  return (
    <div className={styles.page}>
      <PageHeader title="Investor deck engagement" subtitle="All-time activity by self-reported, unverified email. Overlapping time counts only once per address." />
      {rows.length === 0 ? <Empty>No deck emails have been submitted yet.</Empty> : (
        <div className={a.tableWrap}>
          <table className={a.table} aria-label="Investor deck engagement by email">
            <thead><tr><th>Email (unverified)</th><th>Visits</th><th>Last seen (UTC)</th><th>Active time</th><th>Time by slide</th></tr></thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.email}>
                  <td>{row.email}</td><td>{row.visits}</td><td>{utc.format(row.last_seen)}</td><td>{duration(row.active_ms)}</td>
                  <td>{row.slides.length ? (
                    <details>
                      <summary>{row.slides.length} {row.slides.length === 1 ? "slide" : "slides"}</summary>
                      <ul>{row.slides.map(({ slide, ms }) => <li key={slide}>{slide}: {duration(ms)}</li>)}</ul>
                    </details>
                  ) : "No activity"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
