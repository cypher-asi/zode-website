"use client";

import { Fragment, useMemo, type ReactElement } from "react";
import { coreDlc } from "@/features/cluster/model/coreDlc";
import Link from "next/link";
import ui from "@/features/data-room/ui.module.css";
import { overrideLabels } from "../config/resolve";
import d from "../deployments.module.css";
import { TabLink } from "../DeploymentTabs";
import { formatCount, formatUsd, plural } from "../format";
import { platformLabel, type Deployment, type Phase } from "../types";
import { STATUS_LABELS, phaseCoverage, type SlotCoverage } from "./coverage";
import { excludedFromPricing, isRevisedCore, revisedCoreFacts } from "./sharedHardware";
import { priceBasis } from "./priceBasis";
import { phaseBuilderHref, phaseLabel, phasePlan, type PhasePlan } from "./phase";
import { SLOT_SECTIONS } from "./slots";
import { formatCents, lineUsd, urlSite, type Bom, type BomLine, type Quote, type QuoteItem } from "./types";
import styles from "./bom.module.css";

export const qty = (value: number) => formatCount(Math.round(value * 100) / 100);

const isOptionalGap = (row: Pick<SlotCoverage, "status" | "slot">) => Boolean(row.slot.optional) && row.status === "missing";
const statusLabel = (row: Pick<SlotCoverage, "status" | "slot">) =>
  isOptionalGap(row) ? "Not in BOM (optional)" : STATUS_LABELS[row.status];

/** What the BOM is checked against, e.g. "2 × a 128-node cluster, 48U racks of 8" or "8 GB300 NVL72 racks". */
export function planSummary(phase: Pick<Phase, "platform">, { cluster, sizing }: PhasePlan): string {
  return cluster
    ? `${cluster.copies > 1 ? `${cluster.copies} × ` : ""}a ${formatCount(cluster.config.nodes)}-node cluster, ${cluster.config.rackU}U racks of ${cluster.config.density}`
    : `${plural(sizing.systemRacks, `${platformLabel(phase.platform)} rack`)} of ${formatCount(sizing.nodes)} compute trays`;
}

/** The slot's name, with what the configuration says to quote for it. */
export function SlotName({ row }: { row: Pick<SlotCoverage, "label" | "spec"> }): ReactElement {
  return (
    <>
      {row.label}
      {row.spec ? <span className={styles.spec}>{row.spec}</span> : null}
    </>
  );
}

export function Status({ row }: { row: Pick<SlotCoverage, "status" | "slot"> }): ReactElement {
  return (
    <span className={styles.status} data-status={row.status} data-optional={isOptionalGap(row) ? "" : undefined}>
      {statusLabel(row)}
    </span>
  );
}

/** The slot's status as a bare dot, named on hover. */
function StatusDot({ row }: { row: Pick<SlotCoverage, "status" | "slot" | "required" | "filled" | "lines"> }): ReactElement {
  const label = `${statusLabel(row)} · ${slotFill(row)}`;
  return (
    <span
      className={styles.status}
      data-status={row.status}
      data-optional={isOptionalGap(row) ? "" : undefined}
      title={label}
    >
      <span className={styles.srOnly}>{label}</span>
    </span>
  );
}

/** What a slot needs against what its lines bring, e.g. "128 of 128". */
export function slotFill(row: Pick<SlotCoverage, "slot" | "required" | "filled" | "lines">): string {
  if (row.slot.unit === "lot") {
    if (!row.required) return "Lot, not needed";
    return `${row.filled > 0 ? 1 : 0} of 1 lot`;
  }
  return row.required ? `${qty(row.filled)} of ${qty(row.required)}` : `${qty(row.filled)} in BOM, none needed`;
}

/** The item's page on the web, opened in a new tab and named by its site. */
export function ItemLink({ url }: { url: string | null }): ReactElement | null {
  if (!url) return null;
  return (
    <a className={styles.itemLink} href={url} target="_blank" rel="noopener noreferrer" title={url}>
      {urlSite(url)} ↗
    </a>
  );
}

interface Lookup {
  items: ReadonlyMap<string, QuoteItem>;
  quotes: ReadonlyMap<string, Quote>;
}

function LineCells({ line, lookup }: { line: BomLine; lookup: Lookup }): ReactElement {
  const item = line.quoteItemId ? lookup.items.get(line.quoteItemId) : undefined;
  const quote = item ? lookup.quotes.get(item.quoteId) : undefined;
  const basis = priceBasis(line, item, quote);
  return (
    <>
      <td data-text="">
        {line.partNumber ? <span className={styles.part}>{line.partNumber}</span> : null}
        <span className={line.partNumber ? styles.sub : undefined}>{line.description}</span>
        {line.notes ? <span className={styles.sub}>{line.notes}</span> : null}
        <ItemLink url={line.url} />
      </td>
      <td data-text="">
        {quote?.vendor ?? <span className={styles.sub}>Not from a quote</span>}
        {basis && <span className={styles.sub}>{basis}</span>}
      </td>
      <td data-text="">{line.manufacturer}</td>
      <td className={styles.nowrap}>{qty(line.quantity)}</td>
      <td className={styles.nowrap}>{line.unitUsd === null ? "No unit rate" : formatCents(line.unitUsd)}</td>
      <td className={styles.nowrap}>{line.unitUsd === null ? "Not added" : formatCents(lineUsd(line))}</td>
    </>
  );
}

/** The phase's BOM line by line, under the slot each fills, with every line's cost and the subtotals. */
function LineTable({
  slots,
  other,
  sectionUsd,
  totalUsd,
  lookup,
  core64,
}: ReturnType<typeof phaseCoverage> & { lookup: Lookup; core64: boolean }): ReactElement {
  return (
    <div className={styles.tableWrap}>
      <table className={styles.table}>
        <thead>
          <tr>
            <th scope="col" className={styles.dotCell}>
              <span className={styles.srOnly}>Status</span>
            </th>
            <th scope="col" data-text="">
              Slot
            </th>
            <th scope="col" data-text="">
              Item
            </th>
            <th scope="col" data-text="">
              Vendor
            </th>
            <th scope="col" data-text="">
              Manufacturer
            </th>
            <th scope="col">Qty</th>
            <th scope="col">Unit</th>
            <th scope="col">Line total</th>
          </tr>
        </thead>
        {SLOT_SECTIONS.map((section) => {
          const rows = slots.filter((row) => row.slot.section === section.id);
          if (!rows.length) return null;
          return (
            <tbody key={section.id}>
              <tr data-group="">
                <th colSpan={7}>{section.label}</th>
                <th className={styles.nowrap}>{formatUsd(sectionUsd.get(section.id) ?? 0)}</th>
              </tr>
              {rows.map((row) => {
                const span = Math.max(row.lines.length, 1);
                const head = (
                  <>
                    <td rowSpan={span} className={styles.dotCell}>
                      <StatusDot row={row} />
                    </td>
                    <th scope="row" data-text="" rowSpan={span} className={styles.slotCell}>
                      <SlotName row={row} />
                      <span className={styles.sub}>{statusLabel(row)} · {slotFill(row)}</span>
                      {row.required > row.filled && row.slot.unit !== "lot" && (
                        <span className={styles.warn}>{qty(row.required - row.filled)} unallocated</span>
                      )}
                    </th>
                  </>
                );
                if (!row.lines.length) {
                  return (
                    <tr key={row.slot.id} data-empty="">
                      {head}
                      <td data-text="" colSpan={6}>
                        <span className={styles.sub}>{excludedFromPricing(core64, row) ? "Excluded from pricing" : "Unpriced in BOM"}</span>
                      </td>
                    </tr>
                  );
                }
                return (
                  <Fragment key={row.slot.id}>
                    {row.lines.map((line, i) => (
                      <tr key={line.id} data-continued={i ? "" : undefined}>
                        {i === 0 ? head : null}
                        <LineCells line={line} lookup={lookup} />
                      </tr>
                    ))}
                  </Fragment>
                );
              })}
            </tbody>
          );
        })}
        {other.length ? (
          <tbody>
            <tr data-group="">
              <th colSpan={7}>Other line items</th>
              <th className={styles.nowrap}>{formatUsd(sectionUsd.get("other") ?? 0)}</th>
            </tr>
            {other.map((line, i) => (
              <tr key={line.id} data-continued={i ? "" : undefined}>
                {i === 0 ? (
                  <>
                    <td rowSpan={other.length} className={styles.dotCell} />
                    <th scope="row" data-text="" rowSpan={other.length} className={styles.slotCell}>
                      No slot
                    </th>
                  </>
                ) : null}
                <LineCells line={line} lookup={lookup} />
              </tr>
            ))}
          </tbody>
        ) : null}
        <tbody>
          <tr data-total="">
            <th colSpan={7} data-text="">
              Phase total
            </th>
            <td className={styles.nowrap}>{formatCents(totalUsd)}</td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}

function PhaseBom({
  deployment,
  phase,
  index,
  lines,
  lookup,
}: {
  deployment: Deployment;
  phase: Phase;
  index: number;
  lines: readonly BomLine[];
  lookup: Lookup;
}): ReactElement {
  const plan = useMemo(() => phasePlan(deployment, phase), [deployment, phase]);
  const { cluster, sizing } = plan;
  const coverage = useMemo(() => phaseCoverage(sizing, plan.config, lines), [sizing, plan.config, lines]);
  const overrides = overrideLabels(phase.configOverrides, plan.config);
  const title = `${phaseLabel(phase, index)} · ${formatCount(phase.nodes)} ${platformLabel(phase.platform)} nodes`;
  const nodes = sizing.nodes;
  const core64 = plan.config.layout === "core" && nodes === 64;
  const supermicro = core64 && lines.find((line) => line.partNumber === coreDlc.sku && line.slotId === "gpu_node");
  const needed = coverage.slots.filter((row) => !row.slot.optional && row.required > 0);
  const covered = needed.filter((row) => row.status === "covered" || row.status === "over").length;

  return (
    <section className={styles.phase} aria-label={title}>
      <div className={styles.head}>
        <div>
          <h3 className={styles.phaseTitle}>{title}</h3>
          <p className={d.muted}>
            Checked against {planSummary(phase, plan)}
            {cluster?.derived ? ", worked out from the phase" : ""}, built to the deployment&apos;s configuration
            {overrides.length ? ` with ${overrides.join("; ")}` : ""}.
          </p>
        </div>
        {cluster ? (
          <Link className={ui.button} href={phaseBuilderHref(deployment.id, phase.id)} prefetch={false}>
            Open in cluster builder
          </Link>
        ) : null}
      </div>
      {plan.model?.networkFit && <p className={plan.model.networkFit.shortfallU ? styles.warn : undefined}>{plan.model.networkFit.summary}</p>}
      {isRevisedCore(plan) && (
        <details>
          <summary>CORE 32 configuration and power requirements</summary>
          <ul>{revisedCoreFacts.map(({ label, value }) => <li key={label}>{value}</li>)}</ul>
          <p>Custom power and cord allowances are estimates, not supplier quotes.</p>
        </details>
      )}
      {supermicro && (
        <details>
          <summary>CORE 64 technical notes</summary>
          <ul>
            <li>Rack clearance: eight 4U nodes, a 4U CDU and six 2U PDUs use all 48U.</li>
            <li>Power per node: 14.3 kW planned versus 12 kW redundant capacity at 208 V.</li>
            <li>Cords per node: ten planned for four supplies. Confirm feed connections against the <a href={coreDlc.url}>system specification</a>.</li>
          </ul>
        </details>
      )}
      {core64 && (
        <details>
          <summary>CORE 64 configuration and allocations</summary>
          {supermicro ? (
            <p>The server configuration includes CPUs, DIMMs, mirrored boot drives,
              local NVMe drives, front-end DPUs, power cords and assembly with liquid-cooling integration.
              Supermicro lists two CPU sockets, 32 DIMM slots, eight E1.S bays and
              two M.2 slots. Verify installed SKUs and supplied cords against the configuration.</p>
          ) : <p>Pegatron 260903/1227 covers 384 nodes
            and 48 racks. Its six NVMe drives per node and four PDUs per rack have no standalone rates.
            The rack package is excluded.</p>}
          <p>Computacenter v1.2 lists a $75,000 package for six cabinets,
            12 PDUs and a console as a single item. Ethernet cords have no detail rate. Front-end and WAN
            optics need port and cable schedules; one lot does not mean one device.</p>
          <p>The storage offer lists 12 EBoxes. Only design demand is allocated automatically;
            verify usable capacity independently of modeled placement.</p>
        </details>
      )}
      {cluster && nodes !== phase.nodes ? (
        <p className={styles.warn}>
          The builder&apos;s cluster has {formatCount(nodes)} nodes and the phase {formatCount(phase.nodes)}. Set the
          phase&apos;s cluster in the cluster builder.
        </p>
      ) : null}
      <div className={styles.figures}>
        <div className={styles.figure}>
          <span className={styles.figureValue}>{formatUsd(coverage.totalUsd)}</span>
          <span className={styles.figureLabel}>BOM total · {plural(lines.length, "line")}</span>
        </div>
        <div className={styles.figure}>
          <span className={styles.figureValue}>{nodes ? formatUsd(coverage.totalUsd / nodes) : "—"}</span>
          <span className={styles.figureLabel}>Per node</span>
        </div>
        <div className={styles.figure}>
          <span className={styles.figureValue}>{sizing.gpus ? formatUsd(coverage.totalUsd / sizing.gpus) : "—"}</span>
          <span className={styles.figureLabel}>Per GPU</span>
        </div>
        <div className={styles.figure}>
          <span className={styles.figureValue}>
            {covered} of {needed.length}
          </span>
          <span className={styles.figureLabel}>Slots covered{coverage.gaps ? ` · ${coverage.gaps} to fill` : ""}</span>
        </div>
      </div>
      <LineTable {...coverage} lookup={lookup} core64={core64} />
    </section>
  );
}

/**
 * The deployment's bill of materials for the ZODE team: each phase line by
 * line under the slots its configuration needs, with what every line costs. The
 * quotes they're picked from have their own tab.
 */
export function BomOverview({ deployment, bom }: { deployment: Deployment; bom: Bom }): ReactElement {
  const lookup = useMemo<Lookup>(
    () => ({
      items: new Map(bom.items.map((item) => [item.id, item])),
      quotes: new Map(bom.quotes.map((quote) => [quote.id, quote])),
    }),
    [bom.items, bom.quotes],
  );
  const byPhase = useMemo(() => {
    const out = new Map<string, BomLine[]>();
    for (const line of bom.lines) out.set(line.phaseId, [...(out.get(line.phaseId) ?? []), line]);
    return out;
  }, [bom.lines]);
  const total = bom.lines.reduce((sum, line) => sum + lineUsd(line), 0);

  return (
    <section className={d.block} aria-label="Bill of materials">
      <div className={styles.head}>
        <h2 className={d.blockTitle}>
          Bill of materials{bom.lines.length ? ` · ${formatUsd(total)}` : ""}
        </h2>
        <Link className={ui.button} href={`/portal/deployments/${deployment.id}/bom/edit`}>
          Edit BOM
        </Link>
      </div>

      {deployment.phases.map((phase, i) => (
        <PhaseBom
          key={phase.id}
          deployment={deployment}
          phase={phase}
          index={i}
          lines={byPhase.get(phase.id) ?? []}
          lookup={lookup}
        />
      ))}

      <p className={d.muted}>
        Lines are picked from{" "}
        <TabLink tab="quotes" className={d.link}>
          {bom.quotes.length ? `the ${plural(bom.quotes.length, "quote")}` : "the quotes"}
        </TabLink>
        , whose part numbers, manufacturers and unit prices they copy.
      </p>
    </section>
  );
}
