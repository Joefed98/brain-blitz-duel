/**
 * The test address's database, keys and last look, for scripts/deploy-test.sh (docs/test-address.md).
 *
 *   bun scripts/test-address/setup.ts guard              is it really the test database? Says which, or refuses
 *   bun scripts/test-address/setup.ts keys <folder>      the test Workers' secrets, into files only this user can read
 *   bun scripts/test-address/setup.ts migrate [--dry-run]
 *   bun scripts/test-address/setup.ts auth               guest sign-in on, and links back to the test address
 *   bun scripts/test-address/setup.ts look               the address answers, is locked, and its live server is on
 *   bun scripts/test-address/setup.ts live-key           the test live server's secret into ~/.joulz/live.env, for scripts/live-rehearse.ts
 *
 * Every command but look runs the guard first. No value is ever printed.
 */
import { createHmac } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { TEST_LIVE_WORKER, TEST_URL, TEST_WORKER } from "../../src/config/testAddressConfig";
import { DOOR_CODE_MIN, DOOR_COOKIE, doorPass } from "../../workers/test-door/src/door";
import { HISTORY_SETUP, applyOk, applyPending, listMigrations } from "../migrate-lib";

const REF = /^[a-z0-9]{20}$/;
export class Refused extends Error {}
const refuse = (why: string): never => {
  throw new Refused(why);
};

export interface Setup {
  /** The test project's id, its own access token, and the code for the door. */
  ref: string;
  token: string;
  code: string;
  /** Every project this must never be: what the environment and .env say of others. joulz.uk is asked as well. */
  never: readonly string[];
  /** The live database's own token, when the environment has one: the test one must be another. */
  liveToken: string;
  api: string;
  liveSite: string;
}

export function setupFrom(env: Record<string, string | undefined>, dotEnv = ""): Setup {
  const missing = ["TEST_SUPABASE_PROJECT_REF", "TEST_SUPABASE_ACCESS_TOKEN", "TEST_DOOR_CODE"].filter((name) => !env[name]);
  if (missing.length) refuse(`not set in this environment: ${missing.join(", ")} (docs/test-address.md, part 4)`);
  for (const name of ["TEST_SUPABASE_PROJECT_REF", "TEST_SUPABASE_ACCESS_TOKEN", "TEST_DOOR_CODE"])
    if (env[name] !== env[name]!.trim() || /[\r\n]|^["']|["']$/.test(env[name]!)) refuse(`${name} has a space, a line break or quotes round it: enter it again`);
  // A stand-in on this machine, for the check only: never another address.
  const standIn = env["TEST_ADDRESS_STANDIN"] ?? "";
  if (standIn && !/^http:\/\/127\.0\.0\.1:\d+$/.test(standIn)) refuse("TEST_ADDRESS_STANDIN is for the check, on this machine only");
  const refs = [env["SUPABASE_URL"], env["SUPABASE_PROJECT_REF"], env["LIVE_SUPABASE_URL"], env["LIVE_SUPABASE_PROJECT_REF"], ...dotEnv.split("\n")].flatMap((text) => text?.match(/[a-z0-9]{20}(?=\.supabase\.co)|^[a-z0-9]{20}$/g) ?? []);
  const setup: Setup = {
    ref: env["TEST_SUPABASE_PROJECT_REF"]!, token: env["TEST_SUPABASE_ACCESS_TOKEN"]!, code: env["TEST_DOOR_CODE"]!,
    never: refs, liveToken: env["LIVE_SUPABASE_ACCESS_TOKEN"] ?? env["SUPABASE_ACCESS_TOKEN"] ?? "",
    api: standIn || "https://api.supabase.com", liveSite: standIn || "https://joulz.uk",
  };
  if (!REF.test(setup.ref)) refuse("TEST_SUPABASE_PROJECT_REF isn't a project ID (20 small letters and digits)");
  if (setup.never.includes(setup.ref)) refuse("TEST_SUPABASE_PROJECT_REF is the LIVE database, or an old one. Nothing here may touch it");
  if (setup.token === setup.liveToken) refuse("TEST_SUPABASE_ACCESS_TOKEN is the live database's token. Make one for the test project only");
  if (setup.code.length < DOOR_CODE_MIN) refuse(`TEST_DOOR_CODE is too short: at least ${DOOR_CODE_MIN} letters`);
  return setup;
}

async function call(s: Setup, method: string, path: string, body?: unknown): Promise<{ status: number; body: unknown }> {
  const res = await fetch(`${s.api}/v1/projects/${path}`, {
    method,
    headers: { Authorization: `Bearer ${s.token}`, ...(body === undefined ? {} : { "Content-Type": "application/json" }) },
    signal: AbortSignal.timeout(120_000),
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  const text = await res.text();
  try {
    return { status: res.status, body: text ? JSON.parse(text) : null };
  } catch {
    return { status: res.status, body: text };
  }
}
const words = (body: unknown): string => String((body as { message?: unknown } | null)?.message ?? "no reason given").slice(0, 300);

/** Which database joulz.uk itself uses: its pages name it (src/lib/security/csp.ts). Null when it doesn't say. */
export async function liveRef(site: string): Promise<string | null> {
  const res = await fetch(`${site}/`, { signal: AbortSignal.timeout(30_000) });
  await res.body?.cancel();
  return /https:\/\/([a-z0-9]{20})\.supabase\.co/.exec(res.headers.get("content-security-policy-report-only") ?? res.headers.get("content-security-policy") ?? "")?.[1] ?? null;
}

/** Stops unless this is the test database and the token can't open the live one. Any doubt is a stop. */
export async function guard(s: Setup): Promise<string> {
  const live = await liveRef(s.liveSite).catch(() => null);
  if (!live) return refuse("couldn't find out which database joulz.uk uses, so couldn't prove this isn't it");
  if (live === s.ref) refuse("TEST_SUPABASE_PROJECT_REF is the database joulz.uk is using. Nothing here may touch it");
  const reach = await call(s, "GET", live);
  if (![401, 403, 404].includes(reach.status)) refuse(`TEST_SUPABASE_ACCESS_TOKEN can reach the live database (it answered ${reach.status}). Make a token for the test project only`);
  const project = await call(s, "GET", s.ref);
  if (project.status !== 200) refuse(`Supabase refused the test token for the test project (${project.status}: ${words(project.body)})`);
  const { name = "", status = "", region = "" } = project.body as { name?: string; status?: string; region?: string };
  if (!/test/i.test(name)) refuse(`the project "${name}" has no "test" in its name. Rename it joulz-test if it is the right one`);
  if (status !== "ACTIVE_HEALTHY") refuse(`the test project isn't awake (${status}). In Supabase, open it and press Restore, then try again`);
  return `${name} (${region})`;
}

/** The test project's own keys, and the test Workers' secrets made from them: the same each time, kept nowhere. */
export async function secretsFor(s: Setup): Promise<{ publishable: string; app: Record<string, string>; live: Record<string, string> }> {
  const { status, body } = await call(s, "GET", `${s.ref}/api-keys?reveal=true`);
  if (status !== 200 || !Array.isArray(body)) return refuse(`couldn't read the test project's API keys (${status}: ${words(body)}). Does the token allow it?`);
  const find = (type: string, shape: RegExp): string | undefined => (body as { type?: string; api_key?: string | null }[]).find((k) => k.type === type && shape.test(k.api_key ?? ""))?.api_key ?? undefined;
  const publishable = find("publishable", /^sb_publishable_[A-Za-z0-9_-]+$/) ?? refuse("the test project has no publishable key");
  const secret = find("secret", /^sb_secret_[A-Za-z0-9_-]{20,}$/) ?? refuse("couldn't read the test project's secret key. The token needs to be allowed to read it");
  const made = (what: string): string => createHmac("sha256", secret).update(`joulz test address: ${what}`).digest("hex");
  const LIVE_HMAC_KEY = made("live server");
  return {
    publishable,
    app: {
      SUPABASE_URL: `https://${s.ref}.supabase.co`, SUPABASE_PUBLISHABLE_KEY: publishable, SUPABASE_SERVICE_ROLE_KEY: secret,
      PRACTICE_SEAL_KEY: made("practice"), INTRO_DEMO_KEY: made("intro demos"), LIVE_HMAC_KEY, TEST_DOOR_CODE: s.code,
    },
    live: { LIVE_HMAC_KEY },
  };
}

async function migrate(s: Setup, dryRun: boolean): Promise<void> {
  const query = async (sql: string): Promise<unknown> => {
    const { status, body } = await call(s, "POST", `${s.ref}/database/query`, { query: sql });
    if (status < 200 || status > 299) throw new Error(`HTTP ${status}: ${words(body)}`);
    return body;
  };
  const files = listMigrations();
  const result = await applyPending(
    {
      async appliedVersions() {
        const [there] = (await query("SELECT to_regclass('supabase_migrations.schema_migrations') IS NOT NULL AS present")) as { present: boolean }[];
        if (!there?.present) {
          if (dryRun) return new Set();
          await query(HISTORY_SETUP);
        }
        const done = new Set(((await query("SELECT version FROM supabase_migrations.schema_migrations")) as { version: string }[]).map((r) => String(r.version)));
        const others = [...done].filter((v) => !files.some((m) => m.version === v));
        if (others.length) console.log(`Already in the test database from other branches, and left there: ${others.join(", ")}.`);
        return done;
      },
      exec: async (sql) => void (await query(sql)),
    },
    files,
    // A new database gets the whole history, old deletions included. Deploys to joulz.uk keep their own guard (migrate.ts).
    { dryRun, guard: false, log: (line) => /^would apply/.test(line) || console.log(line) },
  );
  if (!applyOk(result)) refuse(`${result.failed?.file ?? "a migration"} failed on the test database (it rolled back)`);
  if (dryRun) console.log(result.pending.length ? `Would apply ${result.pending.length}, the last ${result.pending.at(-1)!.file}.` : "Nothing pending.");
}

async function auth(s: Setup): Promise<void> {
  const set = (body: unknown) => call(s, "PATCH", `${s.ref}/config/auth`, body);
  const { status, body } = await set({ external_anonymous_users_enabled: true, disable_signup: false, site_url: TEST_URL, uri_allow_list: `${TEST_URL}/**` });
  if (status !== 200) refuse(`Supabase wouldn't change the test project's sign-in settings (${status}: ${words(body)})`);
  console.log("Guest sign-in is on, and sign-in links lead to the test address.");
  const template = (name: string): string => readFileSync(join("supabase/templates", `${name}.html`), "utf8");
  const mail = await set({
    mailer_otp_length: 6,
    mailer_subjects_email_change: "Your Joulz test code: {{ .Token }}", mailer_templates_email_change_content: template("email_change"),
    mailer_subjects_magic_link: "Your Joulz test sign-in code: {{ .Token }}", mailer_templates_magic_link_content: template("magic_link"),
  });
  console.log(mail.status === 200 ? "Sign-in emails carry the code." : `Note: Supabase kept its own sign-in emails (${mail.status}: ${words(mail.body)}). Play as a guest, which needs none.`);
}

/** Asks the test address itself. `at` is another address only in the check. */
export async function look(code: string, at = TEST_URL, tries = 12): Promise<string[]> {
  const cookie = `${DOOR_COOKIE}=${await doorPass(code)}`;
  const ask = async (path: string, headers: Record<string, string> = {}) => {
    const res = await fetch(at + path, { headers: { accept: "text/html", ...headers }, redirect: "manual", signal: AbortSignal.timeout(20_000) });
    return { status: res.status, robots: res.headers.get("x-robots-tag") ?? "", text: await res.text() };
  };
  let wrong: string[] = [];
  for (let i = 0; i < tries; i++) {
    if (i) await new Promise((r) => setTimeout(r, 5000));
    wrong = [];
    try {
      const stranger = await ask("/");
      if (stranger.status !== 401 || !/noindex/.test(stranger.robots)) wrong.push(`a stranger isn't stopped at the door (${stranger.status})`);
      if (!/Disallow: \/\s*$/.test((await ask("/robots.txt")).text)) wrong.push("search engines aren't told to keep out");
      const home = await ask("/", { cookie });
      if (home.status !== 200 || !home.text.includes(`href="${TEST_URL}/"`) || home.text.includes("https://joulz.uk")) wrong.push(`the app isn't there under its own address (${home.status})`);
      for (const kind of ["field", "crowd"]) if (!(await ask(`/live/${kind}/supported`)).text.includes('"on":true')) wrong.push(`the live server's ${kind === "field" ? "two-player" : "room"} matches aren't on`);
    } catch (error) {
      wrong = [`nothing answers at ${at} (${error instanceof Error ? error.message : String(error)})`];
    }
    if (!wrong.length) break;
  }
  return wrong;
}

if (import.meta.main) {
  try {
    const [command = "", folder = ""] = process.argv.slice(2);
    const s = setupFrom(process.env, readFileSync(".env", "utf8"));
    if (command === "look") {
      const wrong = await look(s.code);
      if (wrong.length) refuse(wrong.join("; "));
      console.log("The door is locked, search engines are kept out, the app is under its own address, and the live server is on.");
    } else {
      const project = await guard(s);
      if (command === "guard") {
        await secretsFor(s);
        console.log([`  Address:      ${TEST_URL}`, `  Workers:      ${TEST_WORKER}, ${TEST_LIVE_WORKER}`, `  Database:     ${project}, NOT the one joulz.uk uses`, "  The test token can't open the live database."].join("\n"));
      } else if (command === "keys" && folder) {
        const { publishable, app, live } = await secretsFor(s);
        for (const [name, text] of [["publishable", publishable], ["app.json", JSON.stringify(app)], ["live.json", JSON.stringify(live)]] as const) writeFileSync(join(folder, name), text, { mode: 0o600 });
        console.log(`Secrets ready for ${TEST_WORKER} (names only): ${Object.keys(app).join(" ")}`);
      } else if (command === "migrate") await migrate(s, folder === "--dry-run");
      else if (command === "auth") await auth(s);
      else if (command === "live-key") {
        const file = join(homedir(), ".joulz", "live.env");
        if (existsSync(file)) refuse(`${file} is already there, and may be the real live server's: move it first`);
        mkdirSync(join(homedir(), ".joulz"), { recursive: true, mode: 0o700 });
        writeFileSync(file, `LIVE_HMAC_KEY=${(await secretsFor(s)).live["LIVE_HMAC_KEY"]}\n`, { mode: 0o600 });
        console.log(`Written to ${file} (not shown).`);
      } else refuse("say one of: guard, keys <folder>, migrate [--dry-run], auth, look, live-key");
    }
  } catch (error) {
    console.error(`REFUSED: ${error instanceof Error ? error.message : String(error)}.`);
    process.exit(1);
  }
}
