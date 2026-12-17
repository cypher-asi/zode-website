import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { dataCenterDocuments } from "@/features/deployments/dataCenter";
import { getSharedDeployment } from "@/features/deployments/deployments";
import { getBom } from "@/features/deployments/bom/bom";
import { publicSheets } from "@/features/deployments/bom/sharedHardware";
import { phasePlan } from "@/features/deployments/bom/phase";
import { SharedWorkbook } from "@/features/deployments/SharedWorkbook";
import { SharedRacks } from "@/features/deployments/SharedRacks";
import { SharedPdf } from "@/features/deployments/SharedPdf";
import styles from "@/features/deployments/shared.module.css";
import { rackDesignHref, sharedPdfPath, sharedWithDeployment, sharePath, type Deployment } from "@/features/deployments/types";
import { sharedPresentationPath } from "@/features/presentations/types";
import { ShareButton } from "@/features/profile/ProfileClient";
import { sharedTeaserPath } from "@/features/teasers/types";

type Props = PageProps<"/shared/deployments/[token]">;
const views = { teaser: "Teaser", bom: "BOM", rack: "Rack Diagram", "data-center": "Data Center" } as const;

async function BomView({ deployment }: { deployment: Deployment }) {
  let sheets: ReturnType<typeof publicSheets>;
  try {
    const { lines, items } = await getBom(deployment.id);
    sheets = publicSheets(deployment, lines, items);
  } catch {
    return <p role="alert">The bill of materials could not be loaded. Please try again later.</p>;
  }
  return <SharedWorkbook sheets={sheets} />;
}

function RackView({ deployment }: { deployment: Deployment }) {
  const builder = rackDesignHref(deployment);
  return <div className={styles.panel}>
    <h1>Rack Diagram</h1>
    {builder && <Link href={builder} prefetch={false}>Open in cluster builder</Link>}
    {deployment.phases.length === 0 && <p>No phases planned.</p>}
    {deployment.phases.map((phase, index) => <section key={phase.id}>
      <h2>Phase {index + 1}</h2>
      <SharedRacks racks={phasePlan(deployment, phase).model?.racks ?? []} />
    </section>)}
  </div>;
}

// Deployment names are unrestricted text and can include commercial terms.
export const metadata: Metadata = {
  title: "Deployment | ZODE",
  robots: { index: false, follow: false },
};

export default function SharedDeploymentPage(props: Props) {
  return <main className={styles.page}>
    <Suspense fallback={<p role="status">Loading deployment…</p>}><SharedDeployment {...props} /></Suspense>
  </main>;
}

async function SharedDeployment({ params, searchParams }: Props) {
  const { token } = await params;
  const deployment = await getSharedDeployment(token);
  if (!deployment) notFound();
  const teaser = sharedWithDeployment(deployment, "teaser");
  const documents = dataCenterDocuments(deployment);
  const requested = (await searchParams).view;
  const available = Object.entries(views).filter(([key]) =>
    (key !== "teaser" || teaser) && (key !== "data-center" || documents.length > 0));
  const active = available.find(([key]) => key === requested)?.[0] ?? available[0][0];
  const path = sharePath(token);
  return <div className={styles.viewer} data-view={active}>
    <div className={styles.toolbar}>
      <button type="button" className={styles.action} popoverTarget="deployment-export" title="Export" aria-label="Export">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5" />
        </svg>
      </button>
      <div id="deployment-export" popover="auto" className={styles.exports}>
        {active === "bom" && <button type="submit" form="bom-export">BOM (Excel)</button>}
        {active === "data-center" && documents.map(({ key, label }) =>
          <a key={key} href={`/api${path}/data-center/${key}`} download={`${key}.pdf`}>{label}</a>)}
        {teaser && <a href={sharedTeaserPath(token, true)} download>Teaser (PDF)</a>}
        <a href={sharedPdfPath(token, true)} download>Deployment (PDF)</a>
        {sharedWithDeployment(deployment, "presentation") && <a href={sharedPresentationPath(token, true)} download>Presentation (PDF)</a>}
      </div>
      <ShareButton className={styles.action} srOnly={styles.srOnly} path={path} iconOnly />
    </div>
    <nav className={styles.viewNav} aria-label="Deployment views">
      {available.map(([key, label]) =>
        <Link key={key} href={`${path}?view=${key}`} prefetch={false} aria-current={key === active ? "page" : undefined}>{label}</Link>)}
    </nav>
    <div className={styles.viewContent}>
      {active === "teaser" && <SharedPdf url={`${sharedTeaserPath(token)}?v=${encodeURIComponent(deployment.updatedAt)}`} />}
      {active === "bom" && <Suspense fallback={<p role="status">Loading bill of materials…</p>}><BomView deployment={deployment} /></Suspense>}
      {active === "rack" && <RackView deployment={deployment} />}
      {active === "data-center" && <section className={styles.panel}>
        <h1>Data Center</h1>
        {documents.map(({ key, label }) => <p key={key}>
          <a href={`/api${path}/data-center/${key}`} target="_blank" rel="noreferrer">{label}</a>
        </p>)}
      </section>}
    </div>
  </div>;
}
