/**
 * Writes a deployment's BOM as it stands in DATABASE_URL to a JSON file, so
 * it can be restored after an import or an edit: the deployment's
 * configuration, its phases (with their builder configs and overrides), its
 * quotes with their items, and its BOM lines, every column as stored.
 * Read-only.
 *
 *   node --env-file=.env.production.local scripts/export-bom.mjs --deployment=<id> [--out=<file>]
 *
 * Without `--out` the JSON goes to stdout.
 */
import { writeFile } from "node:fs/promises";
import { activeReport } from "./bom-quotes/report.mjs";
import { neon } from "@neondatabase/serverless";

const arg = (name) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? null;

const url = process.env.DATABASE_URL;
const deploymentId = arg("deployment");
if (!url || !deploymentId) {
  console.error("[bom:export] DATABASE_URL and --deployment=<id> must be set.");
  process.exit(1);
}

const sql = neon(url);
const [deployment] = await sql`
  select id, name, nodes, platform, cooling, networking, storage_tb_per_node, configuration
  from deployments where id = ${deploymentId}`;
if (!deployment) {
  console.error(`[bom:export] No deployment ${deploymentId}.`);
  process.exit(1);
}

const [phases, quotes, quoteItems, bomLines] = await sql.transaction(
  [
    sql`select * from deployment_phases where deployment_id = ${deploymentId} order by position, rfs_on`,
    sql`select * from deployment_quotes where deployment_id = ${deploymentId} order by position`,
    sql`
      select i.* from deployment_quote_items i
      join deployment_quotes q on q.id = i.quote_id
      where q.deployment_id = ${deploymentId} order by q.position, i.position`,
    sql`select * from deployment_bom_lines where deployment_id = ${deploymentId} order by position`,
  ],
  { readOnly: true },
);

// Preserve every stored row for restore, but report only the active BOM.
const report = activeReport(deployment, phases, quotes, quoteItems, bomLines);
const backup = {
  exported_at: new Date().toISOString(),
  database_host: new URL(url).host,
  deployment,
  phases,
  quotes,
  quote_items: quoteItems,
  bom_lines: bomLines,
  ...report,
};
const json = `${JSON.stringify(backup, null, 2)}\n`;

const out = arg("out");
if (out) {
  await writeFile(out, json, { flag: "wx" });
  console.error(
    `[bom:export] ${deployment.name}: ${quotes.length} quotes, ${quoteItems.length} items, ${report.active_bom_line_count} active BOM lines, ${backup.retired_bom_line_ids.length} retired ` +
      `(${backup.bom_total_usd.toLocaleString("en-US", { style: "currency", currency: "USD" })}) written to ${out}.`,
  );
} else {
  process.stdout.write(json);
}
