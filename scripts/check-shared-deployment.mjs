// node scripts/check-shared-deployment.mjs
import assert from "node:assert/strict";
import { unzipSync, strFromU8 } from "fflate";
import "./bom-quotes/register.mjs";

const { readConfiguration } = await import("../src/features/deployments/config/catalog.ts");
const { phasePlan } = await import("../src/features/deployments/bom/phase.ts");
const { phaseCoverage } = await import("../src/features/deployments/bom/coverage.ts");
const { SLOT_SECTIONS } = await import("../src/features/deployments/bom/slots.ts");
const { coreDlc } = await import("../src/features/cluster/model/coreDlc.ts");
const { publicSheets } = await import("../src/features/deployments/bom/sharedHardware.ts");
const { workbook } = await import("../src/features/deployments/bom/workbook.ts");
const { Workbook } = await import("../src/features/data-room/viewers/xlsx.ts");
const { sharedWithDeployment } = await import("../src/features/deployments/types.ts");

const secret = "PRIVATE $987654";
const phase = {
  id: "first", name: secret, nodes: 32, platform: "b300", rfsOn: "2027-01-01", startOn: null,
  clusterCopies: 1, clusterConfig: null, configOverrides: {}, mw: null,
  priceGpuHr: 42.81, depositPct: 15, termMonths: 36,
};
const deployment = {
  status: "planned", name: "Synthetic", nodes: 64, platform: "b300", cooling: "liquid", networking: "infiniband",
  configuration: readConfiguration({}), storageTbPerNode: 0, priceGpuHr: 31.27, depositUsd: 987654,
  notes: secret, externalNotes: secret, city: null, address: null, facility: null,
  phases: [phase, { ...phase, id: "second", priceGpuHr: null, rfsOn: "2027-02-01" }],
  docs: { teaser: { access: "team" }, presentation: { access: "public" } },
};
assert.equal(sharedWithDeployment(deployment, "teaser"), false);
assert.equal(sharedWithDeployment(deployment, "presentation"), true);
const line = {
  phaseId: phase.id, slotId: "gpu_node", partNumber: "HGX-123", quantity: 9, unitUsd: 987654,
  description: secret, notes: secret, manufacturer: secret, url: secret, quoteItemId: secret,
};
const trusted = "SYS-422GS-NB3RT-LCC";
const lines = [
  { ...line, slotId: "frontend_optics", quantity: 1000 },
  { ...line, partNumber: trusted, quantity: 1 },
  { ...line, partNumber: "NET-45000-PER-NODE", quantity: 2 },
  { ...line, partNumber: `${trusted}-EXTRA`, quantity: 4 },
  { ...line, slotId: "node_cpu", partNumber: trusted, quantity: 5 },
  line, { ...line, phaseId: "second", partNumber: "USD987654", quantity: 11 },
  { ...line, partNumber: "=PRIVATE()", quantity: 3 },
  { ...line, slotId: null, quantity: 987654 }, { ...line, phaseId: "other", quantity: 987654 },
];
const original = structuredClone(lines);
const sheets = publicSheets(deployment, lines);
assert.deepEqual(lines, original);
const forbidden = /45000|HGX-123|LCC-EXTRA|PRIVATE|987654|42\.81|31\.27|cost|price|pricing|deposit|unitUsd|quoteItemId|<f[ >]/i;
assert.doesNotMatch(JSON.stringify(sheets), forbidden);
assert.deepEqual(sheets.map(sheet => sheet.name), ["BOM items", "Coverage"]);
const [items, coverage] = sheets;
assert.deepEqual(items.columns, ["Hardware", "Design specification", "Allocation", "Verified part", "Units"]);
assert.equal(coverage.rows.find(row => row[1] === "Front-end optics and fiber")[3], "1 lot");
const allocations = items.rows.filter(row => typeof row[4] === "number");
assert.deepEqual(allocations.map(row => row[4]), [1, 2, 4, 9, 3, 5, 1000, 11]);
assert.deepEqual(allocations.map(row => row[3]).filter(Boolean), [coreDlc.label]);
assert.equal(new Set(allocations.slice(0, 5).map(row => row[2])).size, 5);
assert.ok(items.rows.some(row => row[2] === "Not allocated" && row[4] === ""));
// Compare the public phase and section order with the private overview, filtering
// to the slots approved for public Coverage. No private slot or line data is exported.
const expected = [];
for (const [index, source] of deployment.phases.entries()) {
  const { sizing, config } = phasePlan(deployment, source);
  const { slots } = phaseCoverage(sizing, config, lines.filter(line => line.phaseId === source.id));
  const labels = coverage.rows.filter(row => row[0] === index + 1).map(row => row[1]);
  expected.push(["phase", `Phase ${index + 1}`, ""]);
  for (const section of SLOT_SECTIONS) {
    const rows = slots.filter(row => row.slot.section === section.id && labels.includes(row.slot.label));
    if (!rows.length) continue;
    expected.push(["section", section.label, ""]);
    for (const row of rows) {
      for (let i = 0; i < Math.max(1, row.lines.length); i++) expected.push([undefined, row.label, row.spec ?? ""]);
    }
  }
}
assert.deepEqual(items.rows.map(([label, spec], i) => [items.headings[i], label, spec]), expected);
assert.ok(publicSheets({ ...deployment, phases: [] }, []).every(sheet => !sheet.rows.length));
const bytes = workbook(sheets);
const files = unzipSync(bytes);
for (const file of Object.values(files)) assert.doesNotMatch(strFromU8(file), forbidden);
// Follow the Units cell's style reference: grouping is display-only, not part of the value.
const unitsRow = items.rows.findIndex(row => row[4] === 1000) + 2;
const itemXml = strFromU8(files["xl/worksheets/sheet1.xml"]);
const quantityCell = itemXml.match(new RegExp(`<c r="E${unitsRow}" s="(\\d+)"><v>1000</v></c>`));
assert.ok(quantityCell, "Units must be stored as the number 1000");
const cellXfs = strFromU8(files["xl/styles.xml"]).match(/<cellXfs\b[^>]*>([\s\S]*?)<\/cellXfs>/)[1];
const quantityStyle = cellXfs.match(/<xf\b[^>]*>/g)[Number(quantityCell[1])];
assert.match(quantityStyle, /\bnumFmtId="3"/, "Units must use Excel's built-in #,##0 format");
assert.match(quantityStyle, /\bapplyNumberFormat="1"/);
const parsed = Workbook.open(bytes);
assert.deepEqual(parsed.sheets.map(sheet => sheet.name), sheets.map(sheet => sheet.name));
for (const [index, sheet] of sheets.entries()) {
  // The parser returns display text, so only numeric Units should gain grouping.
  const expectedCells = [sheet.columns, ...sheet.rows].flatMap(row => row.map((value, column) =>
    sheet.columns[column] === "Units" && typeof value === "number" ? value.toLocaleString("en-US") : String(value)));
  assert.deepEqual(parsed.readSheet(index).cells, expectedCells);
}
console.log("Shared worksheet privacy, access and Excel round-trip checked.");

// The control plane and UFM share a chassis, not a configuration.
const { COMPUTACENTER_64 } = await import("./bom-quotes/computacenter.mjs");
const { itemsOf } = await import("./bom-quotes/allocate.mjs");
const quoted = itemsOf(COMPUTACENTER_64, 64).map(item => ({ ...item, quoteId: secret, notes: secret }));
const server = quoted.find(item => item.fills.mgmt_server);
const ufm = quoted.find(item => item.description.includes("(UFM appliance)"));
const management = { ...line, slotId: "mgmt_server", quoteItemId: server.id, quantity: server.quantity,
  description: server.description, manufacturer: server.manufacturer, partNumber: server.partNumber };
const managementSheets = publicSheets(deployment, [management], quoted);
const node = managementSheets[0].rows.find(row => row[4] === 6);
assert.equal(node[3], "Dell PowerEdge R7725 (per node) · 2 × AMD EPYC 9255 (24 cores each, 48 cores total) · " +
  "512 GB RAM (8 × 64 GB dual-rank RDIMMs, 6,400 MT/s) · 2 × 3.2 TB E3.S Gen5 NVMe · " +
  "BOSS-N1 boot: 2 × 960 GB M.2 (RAID 1) · Broadcom 57412 dual-port 10GbE BASE-T · " +
  "NVIDIA BlueField-3 dual-port 200GbE/NDR200 DPU");
const privateData = /PRIVATE|987654|210-BNMV|338-CRRV|9135|unitUsd|price|cost/i;
assert.doesNotMatch(JSON.stringify(managementSheets), privateData);
const exported = workbook(managementSheets);
for (const file of Object.values(unzipSync(exported))) assert.doesNotMatch(strFromU8(file), privateData);
assert.ok(Workbook.open(exported).readSheet(0).cells.includes(node[3]));
for (const quoteItemId of [null, ufm.id]) {
  assert.doesNotMatch(JSON.stringify(publicSheets(deployment, [{ ...management, quoteItemId }], quoted)), /R7725|9255/);
}
const missing = quoted.filter(item => item.partNumber !== "370-BCCZ" || item.quantity !== 48);
assert.doesNotMatch(JSON.stringify(publicSheets(deployment, [management], missing)), /512 GB RAM/);
console.log("Verified per-node management hardware, Excel parity and quote isolation.");
