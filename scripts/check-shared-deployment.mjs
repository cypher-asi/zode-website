// node scripts/check-shared-deployment.mjs
import assert from "node:assert/strict";
import { unzipSync, strFromU8 } from "fflate";
import "./bom-quotes/register.mjs";

const { readConfiguration } = await import("../src/features/deployments/config/catalog.ts");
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
  { ...line, slotId: "frontend_optics", quantity: 128 },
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
const forbidden = /45000|HGX-123|LCC-EXTRA|PRIVATE|987654|42\.81|31\.27|price|pricing|deposit|unitUsd|quoteItemId|<f[ >]/i;
assert.doesNotMatch(JSON.stringify(sheets), forbidden);
assert.deepEqual(sheets.map(sheet => sheet.name), ["BOM items", "Coverage"]);
assert.deepEqual(sheets[0].columns, ["Phase", "Hardware", "Part number", "Units"]);
assert.equal(sheets[1].rows.find(row => row[1] === "Front-end optics and fiber")[3], "1 lot");
assert.deepEqual(sheets[0].rows.map(([phase, , part, qty]) => [phase, part, qty]), [
  [1, trusted, 1], [1, "", 2], [1, "", 4], [1, "", 9], [1, "", 3], [1, "", 5], [1, "", 128], [2, "", 11],
]);
assert.ok(publicSheets({ ...deployment, phases: [] }, []).every(sheet => !sheet.rows.length));
const bytes = workbook(sheets);
for (const file of Object.values(unzipSync(bytes))) assert.doesNotMatch(strFromU8(file), forbidden);
const parsed = Workbook.open(bytes);
assert.deepEqual(parsed.sheets.map(sheet => sheet.name), sheets.map(sheet => sheet.name));
for (const [index, sheet] of sheets.entries()) {
  assert.deepEqual(parsed.readSheet(index).cells, [sheet.columns, ...sheet.rows].flat().map(String));
}
console.log("Shared worksheet privacy, access and Excel round-trip checked.");
