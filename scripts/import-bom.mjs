/**
 * Copies vendor quotes into a deployment in DATABASE_URL as price lists,
 * item by item under each quote's own sections, and builds a phase's BOM
 * from them: a line for every item that fills a BOM slot
 * (src/features/deployments/bom/slots.ts), plus any priced item no slot
 * stands for. Items the cluster doesn't need stay on the quote, with the
 * reason in their notes. Gives the deployment the configuration the quotes
 * price and the phase its builder config, when they have none, then prints
 * how the BOM covers the slots its configuration needs.
 *
 *   npm run bom:import                                                    (dev)
 *   node --env-file=.env.production.local scripts/import-bom.mjs          (production)
 *
 * The quotes are defined in scripts/bom-quotes/ and picked by seed key with
 * `--quotes=<seed_key>,...`. Without it, the Pegatron (260806/1812) and
 * Computacenter (64-node) quotes go to the "Chicago · 801 S Canal"
 * deployment's first B300 phase, unless `--deployment=<id>` and
 * `--phase=<id>` name one. "CORE - 32 Nodes" takes Pegatron 260903/1227 and
 * AMAX 730240:
 *
 *   ... scripts/import-bom.mjs --deployment=78ee53be-95d8-42f4-9424-f673a3770f9b \
 *         --quotes=pegatron-260903-1227,amax-730240
 *
 * A section with `per` scales to the phase's nodes at the quoted unit
 * prices, and the script stops before writing anything when the phase's
 * share isn't whole (an AMAX unit is 32 nodes). A quote with
 * `resizesFabric` (Computacenter's 64-node one) has its GPU fabric lines
 * (switches, their cords and support, transceivers, fiber, UFM) take what
 * the phase's fabric needs, on every run; the rest of its network is taken
 * as quoted, so a larger phase shows what it still needs. Each quote is
 * linked to the file of the same name in the deployment's data room, when it
 * has one. Re-runnable: a quote is matched on `seed_key` and skipped once
 * imported, though its items, and the BOM lines picked from them, still get
 * any manufacturer or link they lack. `--dry-run` writes nothing. Back the
 * BOM up first with scripts/export-bom.mjs.
 */
import { randomUUID } from "node:crypto";
import { registerHooks } from "node:module";
import { RETIRED_SLOT_IDS, isRetiredSlot } from "../src/features/deployments/bom/retiredSlots.ts";
import { neon } from "@neondatabase/serverless";

const SRC = new URL("../src/", import.meta.url);

// The app's TypeScript imports omit the extension and use the `@/` alias, as the bundler allows.
registerHooks({
  resolve(specifier, context, next) {
    const target = specifier.startsWith("@/") ? new URL(specifier.slice(2), SRC).href : specifier;
    try {
      return next(target, context);
    } catch (error) {
      if (/^(\.|file:)/.test(target) && !/\.[cm]?[jt]s$/.test(target)) return next(`${target}.ts`, context);
      throw error;
    }
  },
});

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("[bom:import] DATABASE_URL must be set.");
  process.exit(1);
}

const arg = (name) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? null;
/** `--dry-run` checks the quotes and prints the coverage they'd give, writing nothing. */
const DRY_RUN = process.argv.includes("--dry-run");

const { NODE_SIZES } = await import("../src/features/cluster/model/catalog.ts");
const { QUOTES, DEFAULT_QUOTES, CLUSTER } = await import("./bom-quotes/index.mjs");

const quoteKeys = arg("quotes")?.split(",").map((k) => k.trim()).filter(Boolean) ?? DEFAULT_QUOTES;
const unknown = quoteKeys.filter((k) => !QUOTES.has(k));
if (unknown.length || !quoteKeys.length) {
  console.error(`[bom:import] Unknown quote ${unknown.join(", ") || "(none)"}; --quotes takes ${[...QUOTES.keys()].join(", ")}.`);
  process.exit(1);
}
const selected = quoteKeys.map((k) => QUOTES.get(k));
/** Seed keys of every quote whose GPU fabric grows with the phase, imported now or before. */
const RESIZES_FABRIC = new Set([...QUOTES.values()].filter((q) => q.resizesFabric).map((q) => q.seed_key));

const sql = neon(url);

const deploymentId = arg("deployment");
if (arg("quotes") && !deploymentId) {
  console.error("[bom:import] --quotes needs --deployment=<id>, so a quote set goes only where it's meant to.");
  process.exit(1);
}
const [deployment] = deploymentId
  ? await sql`select * from deployments where id = ${deploymentId}`
  : await sql`select * from deployments where name = 'Chicago · 801 S Canal' order by created_at limit 1`;
if (!deployment) {
  console.error(`[bom:import] No deployment ${deploymentId ?? '"Chicago · 801 S Canal"'}; pass --deployment=<id>.`);
  process.exit(1);
}

const phaseId = arg("phase");
const phases = await sql`
  select id, name, platform, nodes, cluster_config from deployment_phases
  where deployment_id = ${deployment.id} order by position, rfs_on`;
const phase = phaseId ? phases.find((p) => p.id === phaseId) : phases.find((p) => p.platform === CLUSTER.platform);
if (!phase) {
  console.error(`[bom:import] ${deployment.name} has no ${phaseId ? `phase ${phaseId}` : "B300 phase"}; pass --phase=<id>.`);
  process.exit(1);
}
if (phase.platform !== CLUSTER.platform || !NODE_SIZES.includes(phase.nodes)) {
  console.error(
    `[bom:import] The phase is ${phase.nodes} ${phase.platform} nodes; the quotes are for B300, in a cluster of ${NODE_SIZES.join(", ")} nodes.`,
  );
  process.exit(1);
}
const phaseName = phase.name ?? `Phase ${phases.indexOf(phase) + 1}`;

// A section the phase can only take part of (an AMAX unit for 16 nodes) would price a fraction of it; stop before writing.
const fractional = selected.flatMap((quote) =>
  quote.sections
    .filter((section) => section.per && !Number.isInteger(section.per.phase(phase.nodes)))
    .map((section) => `${quote.vendor} ${quote.reference} "${section.title}" (${section.per.phase(phase.nodes)})`),
);
if (fractional.length) {
  console.error(`[bom:import] ${phase.nodes} nodes take part of a quoted unit: ${fractional.join("; ")}. Nothing written.`);
  process.exit(1);
}

/**
 * The quote's lines as price-list items at the quantities it prices, each
 * with what the phase takes of it: `taken`, scaled from the quote's own
 * cluster for a section with `per`.
 */
function itemsOf(quote) {
  return quote.sections.flatMap((section) => {
    const quoted = section.per?.quoted ?? 1;
    const taken = section.per?.phase(phase.nodes) ?? 1;
    return section.lines.map((l) => ({
      ...l,
      id: randomUUID(),
      section: section.title,
      manufacturer: "mfr" in l ? l.mfr : (section.manufacturer ?? null),
      url: "url" in l ? l.url : (section.url ?? null),
      quantity: l.quantity * quoted,
      taken: l.quantity * taken,
    }));
  });
}

/**
 * The phase's BOM lines from the quote's items: one for each slot an item
 * fills, in slot units, and one for a priced item the BOM keeps that fills
 * none. An item the BOM leaves out, or that's priced inside another and
 * fills no slot, has no line.
 */
function linesOf(items) {
  return items.flatMap((i) => {
    if (i.excluded) return [];
    const base = {
      quote_item_id: i.id,
      part_number: i.partNumber,
      manufacturer: i.manufacturer,
      description: i.description,
      notes: i.notes ?? null,
      url: i.url,
    };
    const fills = Object.entries(i.fills);
    if (!fills.length) return i.unitUsd === null ? [] : [{ ...base, slot_id: null, quantity: i.taken, unit_usd: i.unitUsd }];
    if (i.split) {
      const parts = apportion(i.taken, fills.map(([, units]) => units));
      return fills
        .map(([slot_id], k) => ({ ...base, slot_id, quantity: parts[k], unit_usd: i.unitUsd }))
        .filter((l) => l.quantity > 0);
    }
    return fills.map(([slot_id, units]) => ({
      ...base,
      slot_id,
      quantity: i.taken * units,
      unit_usd: i.unitUsd === null ? null : i.unitUsd / units,
    }));
  });
}

const lineUsd = (l) => (l.unit_usd === null ? 0 : l.quantity * l.unit_usd);
const sumUsd = (rows, usd) => rows.reduce((sum, r) => sum + usd(r), 0);
const money = (v) => v.toLocaleString("en-US", { style: "currency", currency: "USD" });

const existing = await sql`select id, seed_key from deployment_quotes where seed_key is not null`;
const seeded = new Map(existing.map((r) => [r.seed_key, r.id]));
const [{ next_position: firstQuotePosition }] =
  await sql`select coalesce(max(position) + 1, 0) as next_position from deployment_quotes where deployment_id = ${deployment.id}`;
const [{ next_position: firstLinePosition }] =
  await sql`select coalesce(max(position) + 1, 0) as next_position from deployment_bom_lines where deployment_id = ${deployment.id}`;
const files = deployment.data_room_id
  ? await sql`select id, name from data_room_files where room_id = ${deployment.data_room_id} and deleted_at is null`
  : [];

let quotePosition = firstQuotePosition;
let linePosition = firstLinePosition;
let failed = false;
/** With `--dry-run`, the lines that would be written, for the coverage below. */
const planned = [];

for (const quote of selected) {
  const items = itemsOf(quote);
  const seededId = seeded.get(quote.seed_key);
  if (seededId) {
    // Quotes imported before items had a manufacturer or link get them, matched on part number and description;
    // BOM lines picked from those items get them in turn. Anything already set, by hand or before, is kept.
    const known = items
      .filter((i) => i.manufacturer || i.url)
      .map((i) => ({ part_number: i.partNumber, description: i.description, manufacturer: i.manufacturer, url: i.url }));
    const [updated, lines] = DRY_RUN
      ? [[], []]
      : await sql.transaction([
          sql`
            update deployment_quote_items q
            set manufacturer = coalesce(q.manufacturer, k.manufacturer), url = coalesce(q.url, k.url)
            from jsonb_to_recordset(${JSON.stringify(known)}::jsonb) as k(part_number text, description text, manufacturer text, url text)
            where q.quote_id = ${seededId}
              and q.part_number is not distinct from k.part_number and q.description = k.description
              and ((q.manufacturer is null and k.manufacturer is not null) or (q.url is null and k.url is not null))
            returning q.id`,
          sql`
            update deployment_bom_lines l
            set manufacturer = coalesce(l.manufacturer, i.manufacturer), url = coalesce(l.url, i.url)
            from deployment_quote_items i
            where i.id = l.quote_item_id and i.quote_id = ${seededId}
              and (l.slot_id is null or l.slot_id <> all(${RETIRED_SLOT_IDS}::text[]))
              and ((l.manufacturer is null and i.manufacturer is not null) or (l.url is null and i.url is not null))
            returning l.id`,
        ]);
    console.log(
      `[bom:import] ${quote.vendor} ${quote.reference}: already imported, skipped` +
        (updated.length || lines.length
          ? `; filled in the manufacturer or link of ${updated.length} of its items and ${lines.length} BOM lines.`
          : "."),
    );
    continue;
  }
  const quotedUsd = sumUsd(items, (i) => (i.unitUsd === null ? 0 : i.quantity * i.unitUsd));
  if (Math.abs(quotedUsd - quote.quoted_total_usd) >= 1) {
    console.error(`[bom:import] ${quote.vendor}: lines total ${money(quotedUsd)} against the quote's ${money(quote.quoted_total_usd)}; not imported.`);
    failed = true;
    continue;
  }

  const quoteId = randomUUID();
  const file = files.find((f) => f.name === quote.file) ?? null;
  const itemRows = items.map((i, position) => ({
    id: i.id,
    position,
    section: i.section,
    part_number: i.partNumber,
    manufacturer: i.manufacturer,
    description: i.description,
    quantity: i.quantity,
    unit_usd: i.unitUsd,
    lead_time: i.lead ?? null,
    notes: [i.notes, i.excluded ? `Left out of the BOM: ${i.excluded}` : null].filter(Boolean).join(" ") || null,
    url: i.url,
  }));
  // Filter after allocation: never redistribute retired costs or turn them into Other.
  const lineRows = linesOf(items).filter((l) => !isRetiredSlot(l.slot_id)).map((l) => ({ ...l, position: linePosition++ }));

  console.log(
    `[bom:import] ${quote.vendor} ${quote.reference}: ${itemRows.length} items, ${money(quotedUsd)} as quoted; ` +
      `${lineRows.length} BOM lines, ${money(sumUsd(lineRows, lineUsd))} in ${phaseName}. ` +
      (file ? `Linked to ${file.name}.` : deployment.data_room_id ? `No "${quote.file}" in the data room.` : "No data room to link.") +
      (DRY_RUN ? " Not written (dry run)." : ""),
  );
  if (DRY_RUN) {
    planned.push(
      ...lineRows.map((l, i) => ({
        id: `planned-${planned.length + i}`,
        slotId: l.slot_id,
        quantity: l.quantity,
        unitUsd: l.unit_usd,
        seedKey: quote.seed_key,
      })),
    );
    continue;
  }

  await sql.transaction([
    sql`
      insert into deployment_quotes
        (id, deployment_id, position, vendor, reference, quoted_on, valid_until, quoted_total_usd, data_room_file_id, notes, seed_key)
      values
        (${quoteId}, ${deployment.id}, ${quotePosition++}, ${quote.vendor}, ${quote.reference}, ${quote.quoted_on},
         ${quote.valid_until}, ${quote.quoted_total_usd}, ${file?.id ?? null}, ${quote.notes}, ${quote.seed_key})`,
    sql`
      insert into deployment_quote_items
        (id, quote_id, position, section, part_number, manufacturer, description, quantity, unit_usd, lead_time, notes, url)
      select r.id, ${quoteId}, r.position, r.section, r.part_number, r.manufacturer, r.description, r.quantity,
             r.unit_usd, r.lead_time, r.notes, r.url
      from jsonb_to_recordset(${JSON.stringify(itemRows)}::jsonb) as r(
        id uuid, position integer, section text, part_number text, manufacturer text, description text,
        quantity numeric, unit_usd numeric, lead_time text, notes text, url text)`,
    sql`
      insert into deployment_bom_lines
        (deployment_id, phase_id, slot_id, position, quote_item_id, part_number, manufacturer, description,
         quantity, unit_usd, notes, url)
      select ${deployment.id}, ${phase.id}, r.slot_id, r.position, r.quote_item_id, r.part_number, r.manufacturer,
             r.description, r.quantity, r.unit_usd, r.notes, r.url
      from jsonb_to_recordset(${JSON.stringify(lineRows)}::jsonb) as r(
        slot_id text, position integer, quote_item_id uuid, part_number text, manufacturer text, description text,
        quantity numeric, unit_usd numeric, notes text, url text)`,
  ]);
}

const cluster = { ...CLUSTER, nodes: phase.nodes };
if (!phase.cluster_config && !DRY_RUN) {
  await sql`update deployment_phases set cluster_config = ${JSON.stringify(cluster)}::jsonb, cluster_copies = 1 where id = ${phase.id}`;
  console.log(`[bom:import] ${phaseName} set to the builder's ${phase.nodes}-node B300 cluster.`);
}

/** The configuration the quotes price, beyond what the deployment's columns hold: CLUSTER's racks and fabric, on VAST. */
const QUOTED_CONFIG = {
  density: CLUSTER.density,
  rackU: CLUSTER.rackU,
  oversubscription: CLUSTER.oversubscription,
  storagePlatform: "vast",
};
const unconfigured = !deployment.configuration || !Object.keys(deployment.configuration).length;
const configuration = unconfigured ? QUOTED_CONFIG : deployment.configuration;
if (unconfigured && !DRY_RUN) {
  await sql`update deployments set configuration = ${JSON.stringify(QUOTED_CONFIG)}::jsonb where id = ${deployment.id}`;
  console.log(`[bom:import] ${deployment.name} configured as the quotes price it.`);
}

/**
 * `need` split across `quantities` in their proportions, in whole units,
 * largest remainders first, so the parts add up to `need`.
 */
function apportion(need, quantities) {
  const total = quantities.reduce((sum, q) => sum + q, 0);
  const exact = quantities.map((q) => (total ? (need * q) / total : need / quantities.length));
  const parts = exact.map(Math.floor);
  const order = exact.map((x, i) => [x - Math.floor(x), i]).sort((a, b) => b[0] - a[0]);
  const left = need - parts.reduce((sum, p) => sum + p, 0);
  for (let k = 0; k < left; k++) parts[order[k][1]] += 1;
  return parts;
}

// How the phase's BOM, whatever's in it now, covers the slots its configuration needs.
const { configFromJson } = await import("../src/features/cluster/model/url.ts");
const { phasePlan } = await import("../src/features/deployments/bom/phase.ts");
const { requiredSlots } = await import("../src/features/deployments/bom/slots.ts");
const { phaseCoverage } = await import("../src/features/deployments/bom/coverage.ts");
const { readConfiguration, readOverrides } = await import("../src/features/deployments/config/catalog.ts");
const [saved] = await sql`select * from deployment_phases where id = ${phase.id}`;
{
  const plan = phasePlan(
    {
      platform: deployment.platform,
      cooling: deployment.cooling,
      networking: deployment.networking,
      storageTbPerNode: Number(deployment.storage_tb_per_node),
      configuration: readConfiguration(configuration),
    },
    {
      platform: saved.platform,
      nodes: saved.nodes,
      clusterConfig: configFromJson(saved.cluster_config ?? (DRY_RUN ? cluster : null)),
      clusterCopies: saved.cluster_copies,
      configOverrides: readOverrides(saved.config_overrides),
    },
  );
  const stored = (
    await sql`
      select l.id, l.slot_id, l.quantity::float8 as quantity, l.unit_usd::float8 as unit_usd, q.seed_key
      from deployment_bom_lines l
      left join deployment_quote_items i on i.id = l.quote_item_id
      left join deployment_quotes q on q.id = i.quote_id
      where l.phase_id = ${phase.id}`
  ).map((r) => ({ id: r.id, slotId: r.slot_id, quantity: r.quantity, unitUsd: r.unit_usd, seedKey: r.seed_key }));
  const lines = [...stored.filter((l) => !isRetiredSlot(l.slotId)), ...planned];

  // A 64-node fabric quote's lines grow with the cluster, so they take what the phase's fabric needs.
  const resized = [];
  for (const { slot, label, qty } of requiredSlots(plan.sizing, plan.config)) {
    if (slot.section !== "fabric") continue;
    const filling = lines.filter((l) => l.slotId === slot.id && RESIZES_FABRIC.has(l.seedKey));
    if (!filling.length) continue;
    const parts = apportion(qty, filling.map((l) => l.quantity));
    filling.forEach((l, i) => {
      if (parts[i] === l.quantity) return;
      resized.push({ id: l.id, label, from: l.quantity, to: parts[i] });
      l.quantity = parts[i];
    });
  }
  if (resized.length && !DRY_RUN) {
    const rows = resized.map((r) => ({ id: r.id, quantity: r.to }));
    await sql`
      update deployment_bom_lines l set quantity = r.quantity
      from jsonb_to_recordset(${JSON.stringify(rows)}::jsonb) as r(id uuid, quantity numeric)
      where l.id = r.id`;
  }
  for (const r of resized) {
    console.log(`[bom:import] ${r.label}: ${r.from} to ${r.to}${DRY_RUN ? " (dry run, not written)" : ""}`);
  }

  const coverage = phaseCoverage(plan.sizing, plan.config, lines);
  console.log(`[bom:import] ${deployment.name} ${phaseName}: ${money(coverage.totalUsd)} across ${lines.length} BOM lines.`);
  for (const row of coverage.slots) {
    if (row.status === "covered") continue;
    const note = row.slot.optional ? " (optional)" : "";
    console.log(`  ${row.status.padEnd(8)} ${row.label}${note}: ${row.filled} of ${row.required}`);
  }
}

if (failed) process.exit(1);
