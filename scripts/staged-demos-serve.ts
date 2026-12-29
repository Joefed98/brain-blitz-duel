/**
 * staged-demos-serve (24 Dec 2026): the app, built, on a throwaway local database, for recording and watching the staged
 * intro demos (staged-demos-record.ts, staged-demos-watch.ts). A tool, not a check. A page opens in a couple of seconds;
 * the dev server takes over a minute and 5 GB when it is opened a few hundred times.
 *
 *   bun scripts/staged-demos-serve.ts [port=5397] [--no-build]
 *
 * The build (Nitro's node-server preset, as offline-check's) goes through .output into a temp folder, with
 * staged-demos/serve.config.ts. The database is the server-function harness's, with Gridlock's bank as live. Its pages reach
 * no live project. Demo saves are open on it with the key "localdemokey". Runs until stopped; the database goes with it. Build again after a change in src/.
 */
import { spawn, spawnSync } from "node:child_process";
import { cpSync, existsSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";

import { ANON_KEY, SERVICE_KEY, startLocalDb, startRestServer } from "./server-fn-harness";
import { APP_DIR, FN_NAMES } from "./staged-demos/call";
import { UNBLOCK_BANK } from "../src/lib/duel/unblockBank.server";

const args = process.argv.slice(2);
const port = args.find((a) => /^\d+$/.test(a)) ?? "5397";

if (!args.includes("--no-build") || !existsSync(`${APP_DIR}/server/index.mjs`)) {
  console.log("building the app…");
  const res = spawnSync("bunx", ["vite", "build", "--config", "scripts/staged-demos/serve.config.ts"], {
    stdio: ["ignore", "pipe", "pipe"],
    env: { ...process.env, NITRO_PRESET: "node-server", VITE_SUPABASE_URL: "http://127.0.0.1:9", VITE_SUPABASE_PUBLISHABLE_KEY: ANON_KEY, NODE_OPTIONS: process.env["NODE_OPTIONS"] ?? "--max-old-space-size=6144" },
    encoding: "utf8",
    maxBuffer: 1 << 28,
  });
  if (res.status !== 0 || !existsSync(".output/server/index.mjs")) throw new Error(`the build failed\n${res.stdout?.slice(-1500)}\n${res.stderr?.slice(-1500)}`);
  rmSync(APP_DIR, { recursive: true, force: true });
  cpSync(".output", APP_DIR, { recursive: true });
  rmSync(".output", { recursive: true, force: true });
  // A build names its server functions by a hash: the names the manifest keeps beside them.
  const names: Record<string, string> = {};
  for (const file of readdirSync(`${APP_DIR}/server`, { recursive: true }) as string[]) {
    if (!file.endsWith(".mjs") || file.includes("node_modules")) continue;
    for (const m of readFileSync(`${APP_DIR}/server/${file}`, "utf8").matchAll(/["'`]?([0-9a-f]{64})["'`]?\s*:\s*\{\s*functionName:\s*["'`](\w+?)_createServerFn_handler["'`]/g)) names[m[1]!] = m[2]!;
  }
  writeFileSync(FN_NAMES, JSON.stringify(names));
  console.log(`built: ${Object.keys(names).length} server functions named`);
}

const db = startLocalDb("staged-demos-serve-");
if (db.failed) throw new Error(`migration failed ${db.failed.file}: ${db.failed.error}`);
const values = UNBLOCK_BANK.map((e) => {
  const [l, m, s] = e.split("|");
  return `('${l}', ${Number(m)}, '${s}')`;
});
const loaded = db.psql(`INSERT INTO public.unblock_bank (layout, min_moves, solution) VALUES ${values.join(",")};`);
if (!loaded.ok) throw new Error(loaded.err);
const rest = await startRestServer(db.socketDir);
const server = spawn("node", [`${APP_DIR}/server/index.mjs`], {
  stdio: "inherit",
  env: {
    ...process.env,
    PORT: port,
    HOST: "127.0.0.1",
    NITRO_PORT: port,
    NITRO_HOST: "127.0.0.1",
    SUPABASE_URL: rest.url,
    SUPABASE_SERVICE_ROLE_KEY: SERVICE_KEY,
    SUPABASE_PUBLISHABLE_KEY: ANON_KEY,
    INTRO_DEMO_KEY: "localdemokey",
    INTRO_DEMO_SAVES: "1",
  },
});
console.log(`serving on http://127.0.0.1:${port}`);
const stop = async () => {
  setTimeout(() => server.kill("SIGKILL"), 1500);
  server.kill();
  await new Promise((r) => setTimeout(r, 1600));
  await rest.stop();
  db.stop();
  process.exit(0);
};
process.on("SIGTERM", stop);
process.on("SIGINT", stop);
server.on("exit", stop);
