// Run from the project root with Node and Poppler's pdftotext installed.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import ts from "typescript";
import { PDFDocument } from "pdf-lib";

// Load the same TS writers as Next, including parameter properties and @/ imports.
const src = new URL("../src/", import.meta.url);
registerHooks({
  resolve(specifier, context, next) {
    if (specifier === "server-only") return next("next/dist/compiled/server-only/empty.js", context);
    const path = specifier.startsWith("@/") ? new URL(specifier.slice(2), src).href : specifier;
    try { return next(path, context); } catch (error) {
      if (error.code === "ERR_UNSUPPORTED_DIR_IMPORT") return next(`${path}/index.ts`, context);
      if (error.code === "ERR_MODULE_NOT_FOUND" && /^(\.|file:)/.test(path)) return next(`${path}.ts`, context);
      throw error;
    }
  },
  load(url, context, next) {
    if (!url.startsWith(src.href) || !url.endsWith(".ts")) return next(url, context);
    const { outputText } = ts.transpileModule(readFileSync(new URL(url), "utf8"), {
      compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext },
    });
    return { format: "module", source: outputText, shortCircuit: true };
  },
});
const { renderDeploymentPdf } = await import("@/features/deployments/pdf");
const { docPdfResponse } = await import("@/features/deployments/docs");
const { readConfiguration } = await import("@/features/deployments/config/catalog");
const d = {
  id: "1", name: "CanaryName", address: "CanaryAddress", city: "CanaryCity", facility: "colo",
  status: "planned", platform: "b300", nodes: 32, cooling: "liquid_dtc", networking: "infiniband",
  storageTbPerNode: 0, configuration: readConfiguration({}), notes: "CanaryInternal", externalNotes: "CanaryExternal",
  dataRoomName: "CanaryRoom", creditRating: null, priceGpuHr: 17.23, termMonths: 12, depositPct: 10,
  phases: [null, 19.87].map((priceGpuHr, i) => ({
    id: String(i), name: `CanaryPhase${i}`, platform: "b300", nodes: 16, mw: 1, rfsOn: `2027-0${i + 1}-01`,
    startOn: null, clusterConfig: null, clusterCopies: 1, configOverrides: {}, priceGpuHr, termMonths: null, depositPct: null,
  })),
};
for (const kind of ["pdf", "teaser", "presentation"]) {
  for (const audience of [undefined, "public"]) {
    let bytes;
    if (kind === "pdf") bytes = await renderDeploymentPdf(d, "2026-12-01", { audience });
    else {
      const response = await docPdfResponse(new Request("https://example.test/?download=1"), d, kind, audience);
      if (audience) assert.doesNotMatch(response.headers.get("content-disposition"), /canary/i);
      bytes = new Uint8Array(await response.arrayBuffer());
    }
    const pdf = await PDFDocument.load(bytes);
    const text = [execFileSync("pdftotext", ["-layout", "-", "-"], { input: bytes, encoding: "utf8" }), pdf.getTitle(), pdf.getSubject()].join(" ");
    assert.match(text, /B300/i);
    if (audience) {
      assert.doesNotMatch(text, /canary|commercial|pricing|deposit|contract value|definitive agreement|\$|17\.23|19\.87/i);
      assert.match(text, /Phase 2/i);
    } else {
      assert.match(text, /\$17\.23/);
      if (kind !== "teaser") { assert.match(text, /19\.87/); assert.match(text, /CanaryExternal/); }
    }
  }
}
console.log("Public and private deployment, teaser and presentation PDFs checked.");
