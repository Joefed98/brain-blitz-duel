/**
 * The app as players get it, for a browser check: one production build (`vite build`, Nitro's node-server preset into
 * .output) and its server, both talking to the check's own stand-in database (scripts/server-fn-harness.ts). As
 * room-e2e-check does it, for account-flow-check and chat-report-check (30 Dec 2026, Joe).
 *
 * Why not the dev server: TanStack Start's import protection runs on every file a dev server compiles and keeps each one's
 * whole parse tree, about 2.4 GB of the 3.7 GB the server held when it reached its 4 GB limit and stopped. A build frees
 * that when it ends, and the server it makes has none of it.
 */
import { spawn, spawnSync, type ChildProcess } from "node:child_process";
import { existsSync } from "node:fs";

import { ANON_KEY, SERVICE_KEY } from "./server-fn-harness";

const OUT = ".output";
/** The build in the memory a laptop has: see room-e2e-check, where these were measured. */
const BUILD_HEAP_MB = 1536;
const SMALL_BUILD = { ROLLDOWN_WORKER_THREADS: "1", ROLLDOWN_MAX_BLOCKING_THREADS: "1", RAYON_NUM_THREADS: "1", TOKIO_WORKER_THREADS: "1", MIMALLOC_PURGE_DELAY: "0" };

export interface ProductionServer {
  origin: string;
  stop: () => Promise<void>;
}

/** Builds the app against `restUrl` and serves it on `port`. Throws if the build or the server fails. */
export async function startProductionServer(restUrl: string, port: number): Promise<ProductionServer> {
  // The phones' half of the app carries the database's address from the build, so each run builds its own.
  const supabase = { VITE_SUPABASE_URL: restUrl, VITE_SUPABASE_PUBLISHABLE_KEY: ANON_KEY, SUPABASE_URL: restUrl, SUPABASE_PUBLISHABLE_KEY: ANON_KEY };
  const built = spawnSync("bunx", ["vite", "build"], {
    stdio: ["ignore", "pipe", "pipe"],
    encoding: "utf8",
    timeout: 600_000,
    maxBuffer: 64 * 1024 * 1024,
    env: { ...process.env, ...supabase, ...SMALL_BUILD, NITRO_PRESET: "node-server", NODE_OPTIONS: `${process.env["NODE_OPTIONS"] ?? ""} --max-old-space-size=${BUILD_HEAP_MB}`.trim() },
  });
  if (built.status !== 0 || !existsSync(`${OUT}/server/index.mjs`)) {
    console.log(`${built.stdout?.slice(-2000) ?? ""}\n${built.stderr?.slice(-2000) ?? ""}`);
    throw new Error(`production build failed (${built.signal ?? `exit ${built.status}`})`);
  }
  const proc: ChildProcess = spawn("node", [`${OUT}/server/index.mjs`], {
    stdio: "ignore",
    detached: true,
    env: { ...process.env, ...supabase, SUPABASE_SERVICE_ROLE_KEY: SERVICE_KEY, PORT: String(port), HOST: "127.0.0.1", NITRO_PORT: String(port), NITRO_HOST: "127.0.0.1" },
  });
  const stop = async (): Promise<void> => {
    // It lives on after SIGTERM, so it is killed and waited for.
    if (!proc.pid || proc.exitCode !== null || proc.signalCode !== null) return;
    const gone = new Promise((r) => proc.once("exit", r));
    try {
      process.kill(-proc.pid, "SIGKILL");
      await gone;
    } catch {
      /* gone */
    }
  };
  const origin = `http://127.0.0.1:${port}`;
  for (let i = 0; i < 180; i++) {
    try {
      if ((await fetch(`${origin}/terms`)).ok) return { origin, stop };
    } catch {
      /* not up yet */
    }
    await new Promise((r) => setTimeout(r, 1000));
  }
  await stop();
  throw new Error("production server did not start");
}
