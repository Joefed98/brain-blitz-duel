/**
 * A test server never reaches the live database (30 Dec 2026).
 *
 * `.env` is in the repo and holds the live project's address, and Vite and Nitro load it on their own, so any dev server
 * a check, a capture tool or a session started was pointed at the live database unless its caller remembered to say
 * otherwise. One didn't, and its server sent five reads there (all refused). Now the config itself says otherwise:
 *
 *  - `vite dev`, and a build made to run on this machine (`NITRO_PRESET=node-server`, what the checks build), get a dead
 *    local address in place of any database address that isn't on this machine. The app reads its address from these
 *    names alone, so the server half and the phone half are both covered.
 *  - The same process also refuses to open a connection to any Supabase host, whatever address a script passes it.
 *  - A node-server build carries this file with it and runs it first (`guardBuiltServer`), since the built server is
 *    started without Vite and takes its address from the shell.
 *
 * A harness's own database on this machine (127.0.0.1, localhost) is left as it is. Let through: the build that is
 * deployed (never the node-server preset), Lovable's own preview (its sandbox), and a run told to use the live database by
 * name, JOULZ_LIVE_DB=1 (Joe's saving of the demos, scripts/save-demos-local.sh). Node only: imported by vite.config.ts.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";

/** Nothing listens here (the discard port): a request fails at once. */
export const DEAD_DB = "http://127.0.0.1:9";
/** Every name the app or its build reads the database's address from. */
export const DB_ADDRESS_VARS = ["SUPABASE_URL", "VITE_SUPABASE_URL"] as const;

type Env = Record<string, string | undefined>;

/** Whether an address is on this machine. */
export function onThisMachine(url: string | undefined): boolean {
  try {
    return ["127.0.0.1", "localhost", "[::1]"].includes(new URL(url ?? "").hostname);
  } catch {
    return false;
  }
}

/** Whether this run is a test server, or a build for one. */
export function isTestServer(argv: readonly string[], env: Env): boolean {
  if (env["JOULZ_LIVE_DB"] === "1") return false;
  // Lovable's preview (the two names its own config package tells its sandbox by).
  if (env["LOVABLE_SANDBOX"] === "1" || env["DEV_SERVER__PROJECT_PATH"]) return false;
  const building = argv.slice(2).includes("build");
  return !building || env["NITRO_PRESET"] === "node-server";
}

/** Points every database address that isn't on this machine at the dead one, in `env` (which wins over .env). */
export function pointAway(env: Env): void {
  for (const name of DB_ADDRESS_VARS) if (!onThisMachine(env[name])) env[name] = DEAD_DB;
}

const LIVE_HOST = /(^|\.)supabase\.(co|in|com|net)$/i;
/** Whether a host is a hosted Supabase project's. */
export const isLiveHost = (host: unknown): boolean => typeof host === "string" && LIVE_HOST.test(host.replace(/\.$/, ""));

const refuse = (host: string) => new Error(`A test server may not reach the live database (${host.replace(/^[^.]+/, "***")}): src/lib/build/testServerGuard.ts`);

let closed = false;
/** Refuses every connection from this process to a hosted Supabase project, straight or through a proxy. */
export function closeTheDoor(): void {
  if (closed) return;
  closed = true;
  const net = createRequire(import.meta.url)("node:net") as typeof import("node:net");
  const proto = net.Socket.prototype as unknown as { connect: (...args: unknown[]) => unknown };
  const connect = proto.connect;
  proto.connect = function (this: unknown, ...args: unknown[]) {
    const first = Array.isArray(args[0]) ? (args[0] as unknown[])[0] : args[0];
    const o = (typeof first === "object" && first ? first : { host: args[1] }) as { host?: unknown; servername?: unknown };
    for (const host of [o.host, o.servername]) if (isLiveHost(host)) throw refuse(String(host));
    return connect.apply(this, args);
  };
  const ask = globalThis.fetch;
  globalThis.fetch = Object.assign(async (...args: Parameters<typeof fetch>) => {
    const [to] = args;
    const host = new URL(typeof to === "string" ? to : to instanceof URL ? to.href : to.url, "http://127.0.0.1").hostname;
    if (isLiveHost(host)) throw refuse(host);
    return ask(...args);
  }, ask);
}

const CARRIED = "test-server-guard.mjs";
/**
 * Puts this file into a test server's build (`serverDir`, .output/server) and has its entry run it before anything else.
 * Any other build is left exactly as it is.
 */
export function guardBuiltServer(serverDir: string, argv: readonly string[] = process.argv, env: Env = process.env): boolean {
  const entry = join(serverDir, "index.mjs");
  if (!isTestServer(argv, env) || !existsSync(entry)) return false;
  const ts = createRequire(import.meta.url)("typescript") as typeof import("typescript");
  const source = readFileSync(join(process.cwd(), "src/lib/build/testServerGuard.ts"), "utf8");
  const js = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022, removeComments: true } }).outputText;
  writeFileSync(join(serverDir, CARRIED), `${js}\npointAway(process.env);\ncloseTheDoor();\n`);
  const first = `import "./${CARRIED}";\n`;
  const text = readFileSync(entry, "utf8");
  if (!text.startsWith(first)) writeFileSync(entry, first + text);
  return true;
}

/** What vite.config.ts calls before anything reads the environment. */
export function guardTestServer(argv: readonly string[] = process.argv, env: Env = process.env): boolean {
  if (!isTestServer(argv, env)) return false;
  pointAway(env);
  closeTheDoor();
  return true;
}
