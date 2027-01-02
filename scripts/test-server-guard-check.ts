/**
 * A test server never reaches the live database (src/lib/build/testServerGuard.ts, 30 Dec 2026).
 *
 *   1. what counts as a test server: `vite dev` and a node-server build; never the deployed build, Lovable's preview or a
 *      run that asks for the live database by name;
 *   2. every address that isn't on this machine becomes the dead one; a harness's own on this machine stays;
 *   3. the real vite.config.ts, run as `vite dev` with a hosted address in the environment, and with none at all (so .env
 *      would be read), gives the phone's half the dead address, and the server's half too;
 *   4. in that same process a fetch, a socket and a TLS socket to a hosted project are refused before any name is looked
 *      up, also through a proxy; one to this machine goes through;
 *   5. the deployed build's config keeps the address it was given;
 *   6. a built server started on its own, with a hosted address in the shell, has the dead one before its first line runs;
 *      a deployed build's files are not touched;
 *   7. every name in src/ the database's address is read from is one the guard covers, and only the saving of the demos
 *      asks for the live database.
 *
 * Nothing here can reach a real project: the hosted addresses are made up, and no name is ever looked up.
 *
 *   bun scripts/test-server-guard-check.ts
 */
import { spawnSync } from "node:child_process";
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

import { DB_ADDRESS_VARS, DEAD_DB, guardBuiltServer, isLiveHost, isTestServer, onThisMachine, pointAway } from "../src/lib/build/testServerGuard";

const ROOT = resolve(import.meta.dir, "..");
const HOSTED = "https://madeupproject.supabase.co";
let passed = 0;
let failed = 0;
function ok(good: boolean, what: string): void {
  if (good) passed++;
  else {
    failed++;
    console.log(`FAIL: ${what}`);
  }
}

/* ---- 1. what a test server is ---- */
const dev = ["node", "vite", "dev", "--port", "5191"];
const build = ["node", "vite", "build"];
ok(isTestServer(dev, {}), "vite dev is a test server");
ok(isTestServer(["node", "vite"], {}), "bare vite is a test server");
ok(isTestServer(["node", "vite", "preview"], {}), "vite preview is a test server");
ok(isTestServer(build, { NITRO_PRESET: "node-server" }), "a node-server build is a test server's");
ok(!isTestServer(build, {}), "the deployed build is not");
ok(!isTestServer(dev, { LOVABLE_SANDBOX: "1" }) && !isTestServer(dev, { DEV_SERVER__PROJECT_PATH: "/x" }), "Lovable's preview is not");
ok(!isTestServer(dev, { JOULZ_LIVE_DB: "1" }), "a run that asks for the live database by name is not");
ok(isTestServer(dev, { JOULZ_LIVE_DB: "0" }) && isTestServer(dev, { JOULZ_LIVE_DB: "" }), "only JOULZ_LIVE_DB=1 asks for it");

/* ---- 2. the addresses ---- */
for (const url of ["http://127.0.0.1:54321", "http://localhost:3000/", "http://[::1]:9"]) {
  const env: Record<string, string | undefined> = { SUPABASE_URL: url, VITE_SUPABASE_URL: url };
  pointAway(env);
  ok(env["SUPABASE_URL"] === url && env["VITE_SUPABASE_URL"] === url, `${url} is this machine's and stays`);
}
for (const url of [undefined, "", "not an address", HOSTED, "https://db.example.com", "https://127.0.0.1.example.com", "http://localhost.example.com"]) {
  const env: Record<string, string | undefined> = { SUPABASE_URL: url, VITE_SUPABASE_URL: url };
  pointAway(env);
  ok(env["SUPABASE_URL"] === DEAD_DB && env["VITE_SUPABASE_URL"] === DEAD_DB, `${url ?? "no address"} becomes the dead one`);
}
ok(onThisMachine(DEAD_DB), "the dead address is on this machine");
ok(["a.supabase.co", "db.a.supabase.co", "A.SUPABASE.CO.", "a.supabase.in"].every(isLiveHost) && !["127.0.0.1", "localhost", "supabase.co.example.com", "notsupabase.co", undefined].some(isLiveHost), "a hosted project's name is told from any other");

/* ---- 3 to 5. the real config, in a process of its own (node, as vite runs) ---- */
const PROBE = `
const fs = require("node:fs"), net = require("node:net"), tls = require("node:tls"), dns = require("node:dns"), http = require("node:http");
let asked = 0; const lookup = dns.lookup; dns.lookup = (h, ...r) => { asked++; return lookup("127.0.0.1", ...r); };
(async () => {
  const { loadConfigFromFile, loadEnv } = await import("vite");
  const command = process.argv[2] === "build" ? "build" : "serve";
  const mode = command === "build" ? "production" : "development";
  const { config } = await loadConfigFromFile({ command, mode }, "vite.config.ts", process.cwd(), "silent");
  const out = { phone: JSON.parse(config.define["import.meta.env.VITE_SUPABASE_URL"] ?? "null"), server: process.env.SUPABASE_URL ?? null, vite: loadEnv(mode, process.cwd(), "").SUPABASE_URL };
  if (command === "serve") {
    const tell = async (f) => { try { await f(); return "through"; } catch (e) { return String(e.message); } };
    const socket = (m, o) => new Promise((yes, no) => { const s = m.connect(o, yes); s.on("error", no); });
    out.fetch = await tell(() => fetch("${HOSTED}/rest/v1/x"));
    out.request = await tell(() => fetch(new Request("${HOSTED}/rest/v1/x")));
    out.socket = await tell(() => socket(net, { host: "madeupproject.supabase.co", port: 443 }));
    out.socketArgs = await tell(async () => { await new Promise((yes, no) => net.connect(443, "madeupproject.supabase.co", yes).on("error", no)); });
    out.tls = await tell(() => socket(tls, { host: "madeupproject.supabase.co", port: 443 }));
    out.https = await tell(() => new Promise((yes, no) => { try { require("node:https").get("${HOSTED}/", yes).on("error", no); } catch (e) { no(e); } }));
    out.asked = asked;
    const own = http.createServer((q, r) => r.end("own")).listen(0, "127.0.0.1");
    await new Promise((r) => own.once("listening", r));
    out.own = await (await fetch("http://127.0.0.1:" + own.address().port + "/")).text();
  }
  fs.writeSync(1, "\\nPROBE" + JSON.stringify(out) + "\\n");
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
`;
const NAMES = [...DB_ADDRESS_VARS, "JOULZ_LIVE_DB", "LOVABLE_SANDBOX", "DEV_SERVER__PROJECT_PATH", "NITRO_PRESET", "SUPABASE_SERVICE_ROLE_KEY"];
function probe(command: "dev" | "build", extra: Record<string, string>): Record<string, unknown> {
  const env = { ...process.env, ...extra };
  for (const n of NAMES) if (!(n in extra)) delete env[n];
  const r = spawnSync("node", ["-", command], { cwd: ROOT, env, input: PROBE, encoding: "utf8", timeout: 120_000 });
  const line = r.stdout?.split("\n").find((l) => l.startsWith("PROBE"));
  if (!line) {
    ok(false, `the config was read as ${command}: ${(r.stderr ?? "").slice(-600)}`);
    return {};
  }
  return JSON.parse(line.slice(5));
}
for (const [what, extra] of [["a hosted address in the environment", { SUPABASE_URL: HOSTED, VITE_SUPABASE_URL: HOSTED }], ["no address, so .env's", {}]] as const) {
  const o = probe("dev", extra);
  ok(o["phone"] === DEAD_DB, `vite dev, ${what}: the phone's half has the dead address (${String(o["phone"]).slice(0, 12)}…)`);
  ok(o["server"] === DEAD_DB && o["vite"] === DEAD_DB, `vite dev, ${what}: the server's half has the dead address`);
  for (const way of ["fetch", "request", "socket", "socketArgs", "tls", "https"]) ok(/may not reach the live database/.test(String(o[way])), `vite dev, ${what}: ${way} to a hosted project is refused (${String(o[way])})`);
  ok(o["asked"] === 0, `vite dev, ${what}: no name was looked up (${String(o["asked"])})`);
  ok(o["own"] === "own", `vite dev, ${what}: this machine still answers`);
}
{
  const own = "http://127.0.0.1:54321";
  const o = probe("dev", { SUPABASE_URL: own, VITE_SUPABASE_URL: own });
  ok(o["phone"] === own && o["server"] === own, "vite dev on a harness's own database keeps it");
  const local = probe("build", { SUPABASE_URL: HOSTED, VITE_SUPABASE_URL: HOSTED, NITRO_PRESET: "node-server" });
  ok(local["phone"] === DEAD_DB && local["server"] === DEAD_DB, "a check's own build has the dead address");
  const real = probe("build", { SUPABASE_URL: HOSTED, VITE_SUPABASE_URL: HOSTED });
  ok(real["phone"] === HOSTED && real["server"] === HOSTED, "the deployed build keeps the address it was given");
}

/* ---- 6. a built server, started without Vite ---- */
{
  const dir = mkdtempSync(join(tmpdir(), "guarded-build-"));
  const entry = 'import { early } from "./chunk.mjs";\nlet door = "open"; try { await fetch(process.env.TRY); } catch (e) { door = e.message; }\nconsole.log(JSON.stringify({ early, door }));\n';
  const fill = () => {
    writeFileSync(join(dir, "index.mjs"), entry);
    writeFileSync(join(dir, "chunk.mjs"), "export const early = [process.env.SUPABASE_URL, process.env.VITE_SUPABASE_URL];\n");
  };
  fill();
  ok(!guardBuiltServer(dir, build, {}) && readdirSync(dir).length === 2 && readFileSync(join(dir, "index.mjs"), "utf8") === entry, "the deployed build's files are left as they are");
  for (const times of [1, 2]) ok(guardBuiltServer(dir, build, { NITRO_PRESET: "node-server" }), `a check's build carries the guard (${times})`);
  const start = (url: string) => {
    const r = spawnSync("node", [join(dir, "index.mjs")], { env: { ...process.env, SUPABASE_URL: url, VITE_SUPABASE_URL: url, TRY: HOSTED }, encoding: "utf8", timeout: 30_000 });
    return r.stdout ? (JSON.parse(r.stdout) as { early: string[]; door: string }) : { early: [], door: (r.stderr ?? "").slice(-400) };
  };
  const o = start(HOSTED);
  ok(o.early.length === 2 && o.early.every((u) => u === DEAD_DB), `a built server started with a hosted address has the dead one from its first line (${o.early.length} read)`);
  ok(/may not reach the live database/.test(o.door), `a built server refuses a hosted project (${o.door})`);
  ok(start("http://127.0.0.1:54321").early.every((u) => u === "http://127.0.0.1:54321"), "a built server keeps a harness's own database");
  rmSync(dir, { recursive: true, force: true });
}

/* ---- 7. nothing goes round it ---- */
const grep = (args: string[]) => spawnSync("git", ["grep", ...args], { cwd: ROOT, encoding: "utf8" }).stdout.split("\n").filter(Boolean);
const names = new Set(grep(["-hoE", "\\b[A-Z_]*SUPABASE[A-Z_]*URL\\b", "--", "src"]).filter((n) => n !== "SUPABASE_URL"));
ok([...names].every((n) => (DB_ADDRESS_VARS as readonly string[]).includes(n)), `src reads the address from ${[...names].join(", ")}: each is one the guard covers`);
const inCode = grep(["-lE", "https://[a-z0-9]{20}\\.supabase\\.(co|in)", "--", "src", "vite.config.ts"]);
ok(inCode.length === 0, `no project's address is written into the app (${inCode.join(", ")})`);
const config = readFileSync(join(ROOT, "vite.config.ts"), "utf8");
ok(config.indexOf("\nguardTestServer();") > 0 && config.indexOf("\nguardTestServer();") < config.indexOf("export default defineConfig("), "vite.config.ts calls the guard before its config");
ok(/guardBuiltServer\(nitro\.options\.output\.serverDir\)/.test(config), "vite.config.ts puts the guard into a check's build");
const asks = grep(["-lE", "JOULZ_LIVE_DB(=|: )[\"']?1", "--", "scripts", ".github", "package.json", ":!*.md"]).filter((f) => f !== "scripts/test-server-guard-check.ts").sort();
ok(asks.join() === [".github/workflows/save-intro-demos.yml", "scripts/save-demos-local.sh"].join(), `only the saving of the demos asks for the live database (${asks.join(", ")})`);

console.log(failed ? `FAIL: ${failed} failed, ${passed} passed (test-server-guard-check)` : `PASS: ${passed} test-server-guard checks`);
process.exit(failed ? 1 : 0);
