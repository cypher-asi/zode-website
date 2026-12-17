import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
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
const views = { teaser: "Teaser", bom: "BOM", rack: "Rack Diagram" } as const;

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
  const requested = (await searchParams).view;
  const active = requested === "rack" || requested === "bom" ? requested : teaser ? "teaser" : "bom";
  const path = sharePath(token);
  return <div className={styles.viewer} data-view={active}>
    <nav className={styles.viewNav} aria-label="Deployment views">
      {Object.entries(views).map(([key, label]) => (key !== "teaser" || teaser) &&
        <Link key={key} href={`${path}?view=${key}`} prefetch={false} aria-current={key === active ? "page" : undefined}>{label}</Link>)}
    </nav>
    <div className={styles.viewContent}>
      <div className={styles.toolbar}>
        <ShareButton className={styles.action} srOnly={styles.srOnly} path={path} />
        <a className={styles.action} href={sharedPdfPath(token, true)} download>Export PDF</a>
        {teaser && <a className={styles.action} href={sharedTeaserPath(token, true)} download>Export teaser</a>}
        {sharedWithDeployment(deployment, "presentation") && <a className={styles.action} href={sharedPresentationPath(token, true)} download>Export presentation</a>}
      </div>
      {active === "teaser" && <SharedPdf url={`${sharedTeaserPath(token)}?v=${encodeURIComponent(deployment.updatedAt)}`} />}
      {active === "bom" && <Suspense fallback={<p role="status">Loading bill of materials…</p>}><BomView deployment={deployment} /></Suspense>}
      {active === "rack" && <RackView deployment={deployment} />}
    </div>
  </div>;
}
