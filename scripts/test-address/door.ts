/**
 * Puts the test door in front of a build (docs/test-address.md): run after `bun run build`, by scripts/deploy-test.sh and the check.
 *
 *   bun scripts/test-address/door.ts
 *
 * Writes test-door.mjs, test-plays.mjs and wrangler.test.json beside .output/server/index.mjs. The build's own wrangler.json,
 * which names no address and is what joulz.uk's deploy reads, is left as it is.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import type { BunPlugin } from "bun";
import { TEST_LIVE_WORKER, TEST_WORKER } from "./config";
import { escapeWide } from "../../src/lib/build/asciiServerOutput";
import type { Play } from "../../workers/test-door/src/plays";

const ROOT = resolve(import.meta.dir, "../..");
const COMPAT_DATE = "2026-10-15";

/** A live game's plain page: its script, and its game with the numbers the live server plays by. */
const PAGES: Record<string, { title: string; folder: string; make: string; tuning: string }> = {
  rally: { title: "Rally", folder: "rally", make: "rallyLiveWith", tuning: "RALLY_LIVE_TUNING" },
  "puck-rush": { title: "Puck Rush", folder: "puckrush", make: "puckRushLiveWith", tuning: "PUCK_RUSH_LIVE_TUNING" },
  blockzone: { title: "Blockzone versus", folder: "blockzone", make: "blockzoneLiveWith", tuning: "BLOCKZONE_LIVE_TUNING" },
  cueball: { title: "Cue Ball", folder: "cueball", make: "cueBallLiveWith", tuning: "CUE_BALL_LIVE_TUNING" },
  curlchamp: { title: "Curl Champ", folder: "curlchamp", make: "curlChampLiveWith", tuning: "CURL_CHAMP_LIVE_TUNING" },
};

/** The two files already beside the door, left as imports. */
const BESIDE: BunPlugin = { name: "beside", setup: (build) => void build.onResolve({ filter: /^\.\/(?:index|test-plays)\.mjs$/ }, ({ path }) => ({ path, external: true })) };

/** Bundles one file for `target`; stops with the bundler's own words when it can't. */
export async function bundle(entry: string, target: "browser" | "node"): Promise<string> {
  const built = await Bun.build({ entrypoints: [entry], target, plugins: target === "node" ? [BESIDE] : [], minify: true, define: { "import.meta.env.PROD": "true", "import.meta.env.DEV": "false" } });
  if (!built.success) throw new AggregateError(built.logs, `${entry} did not build`);
  return built.outputs[0]!.text();
}

/** The branch's two-phone pages. A branch whose pages can't reach a real live server yet has none. */
export async function plainPages(): Promise<Record<string, Play>> {
  const line = join(ROOT, "scripts/live-play-client.ts");
  if (!existsSync(line) || !readFileSync(line, "utf8").includes("data-real")) {
    console.log("No two-phone pages: this branch's live pages can't reach a real live server (claude/live-consolidation-dec30 adds that).");
    return {};
  }
  const pages: Record<string, Play> = {};
  for (const [name, { title, folder, make, tuning }] of Object.entries(PAGES)) {
    try {
      const at = join(ROOT, "src/lib/live/games", folder);
      const data = ((await import(join(at, "tuning.ts"))) as Record<string, unknown>)[tuning];
      const game = ((await import(join(at, "game.ts"))) as Record<string, (t: unknown) => { id: string; rev: number }>)[make]!(data);
      pages[name] = { title, id: game.id, rev: game.rev, data, client: await bundle(join(ROOT, `scripts/live-${name}-play.client.ts`), "browser") };
    } catch (error) {
      console.log(`WARNING: no two-phone page for ${title}: ${error instanceof Error ? error.message : String(error)}`);
    }
  }
  console.log(`Two-phone pages: ${Object.keys(pages).join(", ") || "none"}.`);
  return pages;
}

/** The test Worker's settings, from the build's own: its own name, no public address, the door first, the live server beside it. */
export function testConfig(built: Record<string, unknown>): Record<string, unknown> {
  const { routes: _routes, route: _route, ...kept } = built;
  return {
    ...kept,
    name: TEST_WORKER,
    main: "test-door.mjs",
    compatibility_date: COMPAT_DATE,
    // Its one address is the custom domain added in the dashboard (docs/test-address.md): never workers.dev, never a preview.
    workers_dev: false,
    preview_urls: false,
    // Pictures and scripts are behind the door too.
    assets: { ...(built["assets"] as object), run_worker_first: true },
    services: [{ binding: "LIVE", service: TEST_LIVE_WORKER }],
    durable_objects: { bindings: [{ name: "TABLES", class_name: "TestTables" }] },
    migrations: [{ tag: "v1", new_sqlite_classes: ["TestTables"] }],
  };
}

export async function writeDoor(server = join(ROOT, ".output/server")): Promise<void> {
  const built = JSON.parse(readFileSync(join(server, "wrangler.json"), "utf8")) as Record<string, unknown>;
  // One byte a character, as the build's own files are (server-ascii-check).
  const write = (name: string, source: string) => writeFileSync(join(server, name), escapeWide(source) ?? source);
  write("test-plays.mjs", `export const PLAYS = ${JSON.stringify(await plainPages())};\n`);
  write("test-door.mjs", await bundle(join(ROOT, "workers/test-door/src/index.ts"), "node"));
  writeFileSync(join(server, "wrangler.test.json"), `${JSON.stringify(testConfig(built), null, 2)}\n`);
  console.log(`The door is in front of the build, for the Worker ${TEST_WORKER}.`);
}

if (import.meta.main) await writeDoor();
