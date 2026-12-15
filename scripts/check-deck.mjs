/** Exercise the actual page and handlers with disposable cookies and no external services. */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import ts from "typescript";

const require = createRequire(import.meta.url);
function load(file, mocks = {}) {
  const { outputText } = ts.transpileModule(readFileSync(`src/${file}`, "utf8"), {
    fileName: file,
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
  });
  const exports = {};
  new Function("exports", "require", outputText)(exports, (name) => mocks[name] ?? require(name));
  return exports;
}

const engagement = load("features/deck/engagement.ts");
const jar = new Map();
const sessions = new Map();
const viewer = load("features/deck/viewer.ts", {
  "server-only": {},
  "./engagement": engagement,
  "next/headers": { cookies: async () => ({
    get: (key) => jar.get(key),
    set: (key, value, options) => jar.set(key, { value, options }),
  }) },
  "@/lib/db": { homeDb: () => (sql, hash, email) => {
    if (sql[0].startsWith("insert")) sessions.set(hash, { id: crypto.randomUUID(), email });
    return [sessions.get(hash)];
  } },
});
const slides = [{ id: "cover" }, { id: "raise" }];
const mocks = {
  "@/features/deck/origin": load("features/deck/origin.ts"),
  "@/features/deck/viewer": viewer,
  "@/features/deck/access": { isDeckPrint: async () => false },
  "@/features/deck/DeckGate": { DeckGate: "entry" },
  "@/features/deck/Deck": { Deck: "presentation" },
  "@/features/deck/slides.full": { FULL_SLIDES: slides },
  "@/features/deck/policy": { getPolicyMap: async () => null },
};
const page = load("app/deck/page.tsx", mocks).default;
async function render(search) {
  const { props: { children } } = page({ searchParams: Promise.resolve(search) });
  return children.type(children.props);
}
const deep = { slide: "2", room: "test" };
for (const search of [{}, deep]) assert.equal((await render(search)).type, "entry");
const pdf = load("app/deck/pdf/route.ts", {
  ...mocks,
  "@vercel/blob": { get: async () => ({ statusCode: 200, blob: { size: 1 }, stream: "x" }) },
  "next/server": { after: () => {} },
  "@/features/deck/activity": {},
  "@/features/deck/pdf": load("features/deck/pdf.ts"),
});
const download = () => pdf.GET(new Request("https://example.org/deck/pdf?room=test"));
assert.equal((await download()).status, 303);
for (const invalid of [null, "", "not-an-email", "a@b", "a".repeat(255) + "@example.org"]) {
  assert.equal(await viewer.enterDeck(invalid), false);
}
assert.equal(sessions.size, 0);
assert.equal(await viewer.enterDeck(" Reader@Example.org "), true);
const first = await viewer.deckSession();
assert.ok(first);
const [cookie] = jar.values();
assert.ok(cookie.options.httpOnly && cookie.options.maxAge > 0);
assert.equal(sessions.has(cookie.value), false);
assert.equal((await download()).status, 200);
const { props } = await render(deep);
assert.equal(props.initialSlide, 1);
assert.deepEqual(props.slides, slides);
assert.doesNotMatch(JSON.stringify(props), /reader@example.org/i);
assert.equal(await viewer.enterDeck("reader@example.org"), true);
assert.notEqual(first, await viewer.deckSession());
assert.deepEqual([...sessions.values()].map((s) => s.email), ["reader@example.org", "reader@example.org"]);

const entry = load("app/deck/enter/route.ts", mocks);
function post(path, data, origin = "https://example.org") {
  return new Request(`https://example.org/deck/${path}`, {
    method: "POST", headers: { origin, "content-type": "application/json" }, body: JSON.stringify(data),
  });
}
assert.equal((await entry.POST(post("enter", { email: "a@example.org" }, "https://other.org"))).status, 403);
assert.equal((await entry.POST(post("enter", { email: "bad" }))).status, 400);
assert.equal((await entry.POST(post("enter", { email: "a@example.org" }))).status, 204);

let team = false;
let sql;
const report = load("features/analytics/deckReport.ts", {
  "server-only": {},
  "@/features/zrm/access": { requireTeam: async () => { if (!team) throw Error("denied"); } },
  "@/lib/db": { homeDb: () => ({ query: (query) => { sql = query; } }) },
});
await assert.rejects(report.loadDeckReport(), /denied/);
assert.equal(sql, undefined);
team = true;
await report.loadDeckReport();

// Optional integration test: only talks to a new, socket-only, disposable cluster.
if (process.argv.includes("--postgres")) {
  const { execFileSync } = await import("node:child_process");
  const { mkdtempSync, rmSync } = await import("node:fs");
  const dir = mkdtempSync("/tmp/deck-check-");
  const ctl = (...args) => execFileSync("pg_ctl", ["-D", `${dir}/db`, ...args]);
  try {
    execFileSync("initdb", ["-D", `${dir}/db`, "-A", "trust", "--no-locale"]);
    ctl("-l", `${dir}/pg.log`, "-o", `-k ${dir} -h ''`, "start");
    try {
      const schema = readFileSync("db/schema.sql", "utf8").split("-- Self-reported deck addresses")[1];
      const visit = crypto.randomUUID();
      const event = crypto.randomUUID();
      const seed = `-- Self-reported deck addresses${schema}
        insert into deck_sessions (token_hash,email) values ('one','A@example.org'), ('two',' a@example.org ');
        insert into deck_intervals(session_id,visit_id,event_id,slide_id,started_ms,ended_ms)
          select id,'${visit}',event::uuid,slide,start_ms,end_ms from deck_sessions join (values
            ('one','${event}','cover',0,10000), ('one','${event}','cover',0,10000),
            ('two','${crypto.randomUUID()}','cover',1000,3000), ('two','${crypto.randomUUID()}','raise',8000,12000)
          ) i(token,event,slide,start_ms,end_ms) on token_hash=token on conflict do nothing;
        select json_agg(r) from (${sql}) r;`;
      const rows = JSON.parse(execFileSync("psql", ["-XqAt", "-v", "ON_ERROR_STOP=1", "-h", dir, "postgres"], { input: seed }));
      assert.equal(rows.length, 1);
      const [row] = rows;
      assert.equal(row.email, "a@example.org");
      assert.equal(row.visits, 2);
      assert.equal(row.active_ms, 12000);
      assert.ok(row.last_seen);
      assert.deepEqual(row.slides, [{ slide: "cover", ms: 10000 }, { slide: "raise", ms: 2000 }]);
    } finally {
      ctl("stop");
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

const { createDeckTracker } = load("features/deck/tracking.ts", { "./engagement": engagement });
let time = Date.now();
const events = [];
const tracker = createDeckTracker(await viewer.deckSession(), (event) => events.push(event), () => time);
tracker.update("cover", false, false);
assert.equal(events.length, 0);
tracker.update("cover", true, true);
tracker.pause();
tracker.update("cover", true, true);
time += 2000;
tracker.update("raise", true, true);
time += 3000;
tracker.update("raise", false, false);
time += 60000;
tracker.update("raise", true, false);
time += 20000;
tracker.update("raise", true, true);
time += 100000;
tracker.pause();
tracker.pause();
assert.deepEqual(events.map(({ slide, duration }) => [slide, duration]), [
  ["cover", 0], ["cover", 2000], ["raise", 3000], ["raise", 15000],
]);
assert.equal(new Set(events.map((event) => event.visit)).size, 1);
for (const event of events) engagement.deckInterval.parse(event);
assert.equal(engagement.deckInterval.safeParse({ ...events[0], duration: 15001 }).success, false);
const writes = [];
const interval = load("app/deck/interval/route.ts", {
  ...mocks,
  "@/features/deck/engagement": engagement,
  "@/lib/db": { homeDb: () => (...args) => writes.push(args) },
});
const submit = (event) => interval.POST(post("interval", event)).then((res) => res.status);
assert.equal(await submit(events[0]), 204);
assert.equal(await submit({ ...events[0], slide: "unknown" }), 400);
assert.equal(await submit({ ...events[0], session: first }), 403);
// Next normalizes loopback IPs in request.url but preserves the original Host.
for (const [handler, path, body] of [[interval, "interval", events[0]], [entry, "enter", { email: "local@example.org" }]]) {
  for (const [origin, expected] of [["http://127.0.0.1:34562", 204], ["http://localhost:34562", 403], ["http://127.0.0.1:34563", 403]]) {
    const req = new Request(`http://localhost:34562/deck/${path}`, {
      method: "POST", headers: { host: "127.0.0.1:34562", origin, "content-type": "application/json" }, body: JSON.stringify(body),
    });
    assert.equal((await handler.POST(req)).status, expected);
  }
}
jar.clear();
assert.equal(await submit(events[0]), 403);
assert.equal(writes.length, 2);
console.log("Deck checks passed.");
