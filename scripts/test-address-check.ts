/**
 * test-address-check (30 Dec 2026; docs/test-address.md): the private test copy can't touch joulz.uk, and is shut to strangers.
 * No browser, nothing deployed; a throwaway local PostgreSQL and stand-ins on this machine.
 *
 *  1. joulz.uk's build: no plugin, the switches and APP_URL as written. The test build: every one of them changed, and a branch
 *     where one can't be is refused.
 *  2. The guard refuses the live database however it is given, the live token, a token that can reach the live database, a
 *     project not named test, a sleeping one, and any doubt about which database joulz.uk uses.
 *  3. Keys: the test Workers get the test project's own; nothing is printed.
 *  4. Migrations: the whole history goes onto an empty test database, once.
 *  5. The door: nothing without the code, signed calls through, search engines out, no way to be sent to another site.
 *  6. The two-phone pages seat phones by twos, with tickets the live server takes.
 *  7. deploy-test.sh and the Workers' settings name the test Workers only; deploy-local.sh knows nothing of any of it.
 */
import { spawn } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { TEST_LIVE_WORKER, TEST_SWITCHES, TEST_URL, TEST_WORKER } from "../src/config/testAddressConfig";
import { TEST_FILES, testAddressPlugin, testSource } from "../src/lib/build/testAddress";
import { verifyLiveTicket } from "../src/lib/live/match/ticket";
import { DOOR_COOKIE, doorPass, makeDoor, type DoorEnv } from "../workers/test-door/src/door";
import { TestTables, type Play } from "../workers/test-door/src/plays";
import { listMigrations } from "./migrate-lib";
import { startLocalDb } from "./server-fn-harness";
import { testConfig } from "./test-address/door";

const ROOT = join(import.meta.dir, "..");
const read = (file: string): string => readFileSync(join(ROOT, file), "utf8");
let passes = 0;
const failures: string[] = [];
function check(ok: boolean, label: string): void {
  if (ok) passes++;
  else failures.push(label);
}
const throws = (work: () => unknown): boolean => {
  try {
    work();
    return false;
  } catch {
    return true;
  }
};

/* 1. The build */
check(testAddressPlugin(false) === false, "an ordinary build gets no plugin");
check(/testAddressPlugin\(process\.env\["JOULZ_TEST_BUILD"\] === "1"\)/.test(read("vite.config.ts")), "vite.config.ts asks for it only with JOULZ_TEST_BUILD=1");
check(read("src/config/appUrl.ts").includes('export const APP_URL = "https://joulz.uk";'), "the repo's own APP_URL is joulz.uk");
check(testSource("src/config/appUrl.ts", read("src/config/appUrl.ts")).includes(`export const APP_URL = "${TEST_URL}";`), "the test build's APP_URL is the test address");
for (const [file, names] of Object.entries(TEST_SWITCHES)) {
  const made = testSource(file, read(file));
  for (const name of names) check(made.includes(`export const ${name}: boolean = true;`), `the test build has ${name} on`);
  check(testSource(file, made) === made, `${file}: a branch that already has it on builds too`);
  check(throws(() => testSource(file, read(file).replace(names[0]!, "RENAMED"))), `${file}: a branch without the switch is refused`);
}
{
  const plugin = testAddressPlugin(true);
  check(plugin !== false && TEST_FILES.every((f) => plugin.transform(read(f), join(ROOT, f))?.code === testSource(f, read(f))), "the plugin changes each of its files");
  check(plugin !== false && plugin.transform("x", join(ROOT, "src/server.ts")) === null, "and no other");
  check(plugin !== false && !throws(() => plugin.configResolved()), "this branch can be built for the test address");
}

/* 2 to 4. The database, against a stand-in for joulz.uk and Supabase */
const LIVE = "l".repeat(20);
const TEST = "t".repeat(20);
const SECRET = `sb_secret_${"s".repeat(30)}`;
const TOKEN = "sbp_test_token_not_to_be_seen";
const CODE = "three quiet words";
const db = startLocalDb("test-address-", { applyMigrations: false });
const state = { csp: `connect-src 'self' https://${LIVE}.supabase.co`, liveStatus: 403, name: "joulz-test", status: "ACTIVE_HEALTHY", revealed: SECRET, asked: [] as string[], auth: {} as Record<string, unknown> };
const api = Bun.serve({
  port: 0,
  hostname: "127.0.0.1",
  async fetch(req) {
    const url = new URL(req.url);
    if (url.pathname === "/") return new Response("joulz", { headers: state.csp ? { "content-security-policy-report-only": state.csp } : {} });
    const [, ref = "", rest = ""] = /^\/v1\/projects\/([a-z0-9]+)\/?(.*)$/.exec(url.pathname) ?? [];
    state.asked.push(`${req.method} ${ref} ${rest}`);
    if (req.headers.get("authorization") !== `Bearer ${TOKEN}`) return Response.json({ message: "no" }, { status: 401 });
    if (ref !== TEST) return Response.json({ message: "no" }, { status: state.liveStatus });
    if (!rest) return Response.json({ name: state.name, status: state.status, region: "eu-west-2" });
    if (rest === "api-keys") return Response.json([{ type: "publishable", api_key: "sb_publishable_test" }, { type: "secret", api_key: url.searchParams.get("reveal") === "true" ? state.revealed : null }]);
    if (rest === "config/auth") return Object.assign(state.auth, await req.json()), Response.json({});
    if (rest !== "database/query") return Response.json({}, { status: 404 });
    const { query } = (await req.json()) as { query: string };
    const rows = /^SELECT/.test(query);
    const out = db.psql(rows ? `SELECT coalesce(json_agg(q), '[]') FROM (${query}) q;` : query);
    if (!out.ok) return Response.json({ message: out.err.slice(-300) }, { status: 400 });
    return Response.json(rows ? JSON.parse(out.out.trim()) : [], { status: 201 });
  },
});
const good = { TEST_SUPABASE_PROJECT_REF: TEST, TEST_SUPABASE_ACCESS_TOKEN: TOKEN, TEST_DOOR_CODE: CODE, LIVE_SUPABASE_PROJECT_REF: LIVE, LIVE_SUPABASE_ACCESS_TOKEN: "sbp_live", TEST_ADDRESS_STANDIN: `http://127.0.0.1:${api.port}` };
let printed = "";
async function setup(args: string[], env: Record<string, string> = {}): Promise<{ ok: boolean; out: string }> {
  const { SUPABASE_URL: _u, SUPABASE_PROJECT_REF: _r, SUPABASE_ACCESS_TOKEN: _t, ...clean } = process.env;
  const child = spawn("bun", ["scripts/test-address/setup.ts", ...args], { cwd: ROOT, env: { ...clean, ...good, ...env } });
  let out = "";
  child.stdout.on("data", (d) => (out += d));
  child.stderr.on("data", (d) => (out += d));
  const status = await new Promise<number | null>((resolve) => child.on("close", resolve));
  printed += out;
  return { ok: status === 0, out };
}
const folder = mkdtempSync(join(tmpdir(), "test-address-"));
try {
  const right = await setup(["guard"]);
  check(right.ok && right.out.includes(TEST_URL) && right.out.includes("joulz-test (eu-west-2), NOT the one joulz.uk uses"), `the test project passes, and it says which one it is\n${right.out}`);
  const refused = async (label: string, words: RegExp, env: Record<string, string>, change: Partial<typeof state> = {}): Promise<void> => {
    const was = { ...state };
    Object.assign(state, change);
    for (const command of ["guard", "migrate"]) {
      state.asked = [];
      const r = await setup([command], env);
      check(!r.ok && words.test(r.out), `${command} refuses ${label}: ${r.out.trim()}`);
      check(!state.asked.some((a) => a.includes("database/query") || a.startsWith("PATCH")), `${command}, ${label}: nothing was asked of any database`);
    }
    Object.assign(state, was);
  };
  await refused("the live project's id, known from the environment", /LIVE database/, { TEST_SUPABASE_PROJECT_REF: LIVE });
  await refused("the live project's id, known from joulz.uk alone", /joulz\.uk is using/, { TEST_SUPABASE_PROJECT_REF: LIVE, LIVE_SUPABASE_PROJECT_REF: "" });
  await refused("the live project's id under its everyday name", /LIVE database/, { TEST_SUPABASE_PROJECT_REF: LIVE, LIVE_SUPABASE_PROJECT_REF: "", SUPABASE_URL: `https://${LIVE}.supabase.co` });
  await refused("the live token", /live database's token/, { TEST_SUPABASE_ACCESS_TOKEN: "sbp_live" });
  await refused("a token that can reach the live database", /can reach the live database/, {}, { liveStatus: 200 });
  await refused("an unclear answer about that", /can reach the live database/, {}, { liveStatus: 500 });
  await refused("when joulz.uk doesn't say which it uses", /couldn't find out/, {}, { csp: "" });
  await refused("a project not named test", /no "test" in its name/, {}, { name: "joulz" });
  await refused("a sleeping project", /press Restore/, {}, { status: "INACTIVE" });
  await refused("a short door code", /too short/, { TEST_DOOR_CODE: "short" });
  await refused("a missing value", /not set.*TEST_DOOR_CODE/, { TEST_DOOR_CODE: "" });
  await refused("a stand-in that isn't this machine", /on this machine only/, { TEST_ADDRESS_STANDIN: "https://example.com" });

  const keys = await setup(["keys", folder]);
  const app = JSON.parse(readFileSync(join(folder, "app.json"), "utf8")) as Record<string, string>;
  const live = JSON.parse(readFileSync(join(folder, "live.json"), "utf8")) as Record<string, string>;
  check(keys.ok && app["SUPABASE_URL"] === `https://${TEST}.supabase.co` && app["SUPABASE_SERVICE_ROLE_KEY"] === SECRET && app["TEST_DOOR_CODE"] === CODE, "the app's secrets are the test project's own");
  check(app["LIVE_HMAC_KEY"]!.length === 64 && live["LIVE_HMAC_KEY"] === app["LIVE_HMAC_KEY"] && new Set(Object.values(app)).size === Object.keys(app).length, "both Workers share one live secret, unlike any other");
  check((statSync(join(folder, "app.json")).mode & 0o077) === 0, "the file is for this user only");
  Object.assign(state, { revealed: "sb_secret_abc···" });
  check(!(await setup(["keys", folder])).ok, "a masked key is refused");
  Object.assign(state, { revealed: SECRET });

  const count = listMigrations().length;
  const dry = await setup(["migrate", "--dry-run"]);
  check(dry.ok && dry.out.includes(`Would apply ${count},`) && db.psql("SELECT to_regclass('public.duels') IS NULL;").out.trim() === "t", `a dry run says ${count} and applies none\n${dry.out}`);
  const first = await setup(["migrate"]);
  check(first.ok && db.psql("SELECT count(*) FROM supabase_migrations.schema_migrations;").out.trim() === String(count), `the whole history goes onto an empty database\n${first.out.slice(-600)}`);
  db.psql("INSERT INTO supabase_migrations.schema_migrations (version) VALUES ('29990101000000');");
  const again = await setup(["migrate"]);
  check(again.ok && again.out.includes("0 pending") && again.out.includes("29990101000000"), "a second run applies none, and names what another branch left");
  const auth = await setup(["auth"]);
  check(auth.ok && state.auth["external_anonymous_users_enabled"] === true && state.auth["site_url"] === TEST_URL && state.auth["uri_allow_list"] === `${TEST_URL}/**`, "guests may sign in, and links lead to the test address");
  check(![TOKEN, SECRET, CODE, app["LIVE_HMAC_KEY"]!, "sbp_live"].some((s) => printed.includes(s)), "nothing printed a secret");
} finally {
  rmSync(folder, { recursive: true, force: true });
  void api.stop(true);
  db.stop();
}

/* 5. The door */
const LIVE_KEY = "k".repeat(40);
const seen: string[] = [];
const PLAY: Play = { title: "Rally", id: "rallylive", rev: 1, data: { a: "</script>" }, client: "0" };
const tables = new TestTables();
const env: DoorEnv = { TEST_DOOR_CODE: CODE, LIVE_HMAC_KEY: LIVE_KEY, LIVE: { fetch: async () => new Response("live") }, TABLES: { idFromName: (n) => n, get: () => tables } };
const door = makeDoor<DoorEnv>({ fetch: (req) => (seen.push(new URL(req.url).pathname), new Response("the app")) }, { rally: PLAY });
const ask = (path: string, init: RequestInit = {}, e: DoorEnv = env): Promise<Response> => door(new Request(TEST_URL + path, { redirect: "manual", ...init }), e, {});
const knock = (code: string, next = "/"): Promise<Response> => ask("/test-door", { method: "POST", body: new URLSearchParams({ code, next }) });
const pass = `${DOOR_COOKIE}=${await doorPass(CODE)}`;
const inside = { headers: { cookie: `other=1; ${pass}` } };
const out = async (res: Response): Promise<boolean> => /noindex/.test(res.headers.get("x-robots-tag") ?? "");

for (const path of ["/", "/daily", "/og-image.png", "/assets/a.js", "/_serverFn/x", "/health", "/test-live", "/test-live/rally/seat", "/liveX", "/api/livex"]) {
  const res = await ask(path, { headers: { accept: "text/html" } });
  check(res.status === 401 && !(await res.text()).includes("the app") && (await out(res)), `a stranger is stopped at ${path}`);
}
check(seen.length === 0, "the app never heard of them");
check((await ask("/_serverFn/x", { method: "POST" })).status === 401, "nor of a stranger's call");
for (const e of [{ ...env, TEST_DOOR_CODE: "" }, { ...env, TEST_DOOR_CODE: "short" }]) check((await ask("/", inside, e)).status === 503 && (await ask("/live/field/ws", {}, e)).status === 503, "without a proper code set, it is shut to everybody");
check((await knock("wrong code here")).status === 403 && (await knock("")).status === 403, "a wrong code is refused");
const opened = await knock(` ${CODE} `, "/daily?a=1");
const cookie = opened.headers.get("set-cookie") ?? "";
check(opened.status === 303 && opened.headers.get("location") === "/daily?a=1" && cookie.startsWith(`${pass};`) && ["HttpOnly", "Secure", "SameSite=Lax", "Path=/"].every((w) => cookie.includes(w)) && !cookie.includes(CODE), "the right one opens it, back to the page asked for");
for (const next of ["https://evil.example/", "//evil.example", "/\\evil.example", "javascript:alert(1)"]) check((await knock(CODE, next)).headers.get("location") === "/", `it never sends anybody to ${next}`);
check(!(await (await ask('/x?"><script>', { headers: { accept: "text/html" } })).text()).includes('"><script>'), "an address can't write into the page");
const home = await ask("/", inside);
check((await home.text()) === "the app" && (await out(home)), "a phone with the code gets the app, still hidden from search engines");
check((await ask("/", { headers: { cookie: `${DOOR_COOKIE}=${"0".repeat(64)}` } })).status === 401 && (await ask("/", { headers: { cookie: `${DOOR_COOKIE}=${await doorPass("the code before")}` } })).status === 401, "a made-up or an old pass is refused");
const robots = await ask("/robots.txt");
check((await robots.text()) === "User-agent: *\nDisallow: /\n", "robots.txt keeps every search engine out");
check((await (await ask("/live/field/supported")).text()) === "live", "/live/ goes to the test live server");
check((await ask("/live/x", {}, { ...env, LIVE: undefined } as unknown as DoorEnv)).status === 404, "and nowhere else when there is none");
check((await (await ask("/api/live/settle", { method: "POST" })).text()) === "the app" && (await (await ask("/manifest.webmanifest")).text()) === "the app", "the live server's signed calls and the home-screen files pass");

/* 6. The two-phone pages */
check((await (await ask("/test-live", inside)).text()).includes("/test-live/rally") && (await ask("/test-live/constructor", inside)).status === 404, "the pages are listed, and only those");
check(!(await (await ask("/test-live/rally", inside)).text()).includes('"</script>"'), "a page's numbers can't break out of it");
const seat = async (): Promise<{ url: string; ticket: string }> => (await ask("/test-live/rally/seat?id=1", inside)).json() as never;
const four = await Promise.all([seat(), seat(), seat(), seat()]);
const tickets = await Promise.all(four.map(async ({ ticket }) => await verifyLiveTicket(ticket, LIVE_KEY, Date.now())));
const seated = tickets.flatMap((t) => (t.ok ? [`${t.ticket.room}:${t.ticket.seat}`] : []));
check(tickets.every((t) => t.ok) && new Set(seated).size === 4 && new Set(tickets.map((t) => (t.ok ? t.ticket.room : ""))).size === 2, "four phones sit at two tables, each with a ticket the live server takes");
check(four.every(({ url }, i) => { const t = tickets[i]!; return t.ok && url === `wss://test.joulz.uk/live/field/ws?room=${t.ticket.room}&gi=0&round=1`; }), "at the test address's own live server");

/* 7. The script and the settings */
const sh = read("scripts/deploy-test.sh");
const settings = testConfig({ name: "joulz", routes: ["joulz.uk/*"], assets: { binding: "ASSETS", directory: "../public" }, triggers: { crons: ["* * * * *"] } });
check(TEST_WORKER === "joulz-test" && TEST_LIVE_WORKER === "joulz-live-test" && TEST_URL === "https://test.joulz.uk", "the names are the test ones");
check(settings["name"] === "joulz-test" && !("routes" in settings) && settings["workers_dev"] === false && settings["preview_urls"] === false && (settings["assets"] as { run_worker_first?: boolean }).run_worker_first === true && JSON.stringify(settings["services"]).includes('"joulz-live-test"') && "triggers" in settings, "the test Worker's settings: its own name, no other address, the door before every file");
for (const [name, value] of [["WORKER_NAME", TEST_WORKER], ["LIVE_WORKER_NAME", TEST_LIVE_WORKER], ["TEST_URL", TEST_URL]]) check(sh.match(new RegExp(`^${name}=.*$`, "gm"))?.join() === `${name}="${value}"`, `deploy-test.sh sets ${name} once, to ${value}`);
const deploys = sh.split("\n").filter((l) => /wrangler@\S+ deploy/.test(l));
check(deploys.length === 2 && deploys.every((l) => /--name "\$(?:LIVE_)?WORKER_NAME"/.test(l)), "it deploys in two places, each naming a test Worker");
check(!/migrate\.ts --live|(?:bash|sh|source) scripts\/deploy-local\.sh/.test(sh.replace(/^\s*#.*$/gm, "")), "it never runs joulz.uk's migrations or deploy");
const at = (text: string): number => sh.indexOf(text);
const order = ["unset SUPABASE_URL", "setup.ts guard", "bun run build", "setup.ts migrate --dry-run", '"$MODE" = "--rehearse" ]; then', '"$answer" = "TEST"', "setup.ts migrate ||", "live_deploy --secrets-file", "app_deploy --secrets-file"].map(at);
check(order.every((n, i) => n > 0 && (i === 0 || n > order[i - 1]!)), `the guard, the build, the rehearsal's end and the word TEST all come before the first change (${order.join(", ")})`);
for (const file of ["scripts/deploy-local.sh", ".github/workflows/deploy-cloudflare.yml", "scripts/migrate.ts"]) check(!/JOULZ_TEST_BUILD|joulz-test\b|test\.joulz\.uk|TEST_SUPABASE/.test(read(file)), `${file} knows nothing of the test address`);

for (const f of failures) console.log(`  FAIL ${f}`);
console.log(`test-address-check: ${passes} passed, ${failures.length} failed`);
process.exit(failures.length ? 1 : 0);
