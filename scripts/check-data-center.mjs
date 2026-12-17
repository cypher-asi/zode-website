// node scripts/check-data-center.mjs. Optional DATA_CENTER_TEST_TOKEN exercises the real grant.
import assert from "node:assert/strict";
import { registerHooks } from "node:module";

registerHooks({
  resolve(specifier, context, next) {
    if (specifier === "server-only") return { shortCircuit: true, url: "data:text/javascript,export{}" };
    return next(specifier, context);
  },
});
const { dataCenterDocuments } = await import("../src/features/deployments/dataCenter.ts");
const shareToken = process.env.DATA_CENTER_TEST_TOKEN;
process.env.BLOB_READ_WRITE_TOKEN = "fixture";
for (const deployment of [
  null,
  { access: "public", shareToken: null },
  { access: "public", shareToken: "x".repeat(32) },
  { access: "team", shareToken },
  { access: "private", shareToken },
]) assert.equal(dataCenterDocuments(deployment).length, 0);
if (shareToken) {
  const deployment = { access: "public", shareToken };
  assert.deepEqual(dataCenterDocuments(deployment).map(doc => doc.key), ["service-order", "master-services-agreement"]);
  delete process.env.BLOB_READ_WRITE_TOKEN;
  assert.equal(dataCenterDocuments(deployment).length, 0);
}
console.log("Data Center share checks passed.");
