// @lovable.dev/vite-tanstack-config already includes the following — do NOT add them manually
// or the app will break with duplicate plugins:
//   - TanStack devtools (dev-only, first), tanstackStart, viteReact, tailwindcss, tsConfigPaths,
//     nitro (build-only using cloudflare as a default target), VITE_* env injection, @ path alias,
//     React/TanStack dedupe, error logger plugins, and sandbox detection (port/host/strictPort).
// You can pass additional config via defineConfig({ vite: { ... }, etc... }) if needed.
import { readFileSync } from "node:fs";
import { execSync } from "node:child_process";
import { fileURLToPath } from "node:url";

import { defineConfig } from "@lovable.dev/vite-tanstack-config";
import { transformWithOxc } from "vite";

import { guardBuiltServer, guardTestServer } from "./src/lib/build/testServerGuard";
import { OFFLINE_SCORES_ON } from "./src/config/offlineScoresConfig";
import { phoneGradePlugin } from "./src/lib/offline/phoneGradePlugin";
import { offlineWorkerPlugin } from "./src/lib/offline/swPlugin";
import { asciiServerOutput } from "./src/lib/build/asciiServerOutput";
import { pruneServerOutput } from "./src/lib/build/pruneServerOutput";
import { startupTables } from "./src/lib/build/startupTables";
import { splitSharedPlugin } from "./src/lib/build/splitShared";
import { liveHostsPlugin } from "./scripts/live-hosts/plugin";
import { liveRacesPlugin } from "./scripts/live-races/plugin";
import { liveRankedPlugin } from "./scripts/live-hosts/ranked";
import { roomFeaturesPlugin } from "./scripts/room-features/plugin";
import { tvShowPlugin } from "./scripts/tv-show/plugin";
import { testAddressPlugin } from "./scripts/test-address/plugin";

/**
 * One id per build, baked into the phone bundle and the server bundle alike
 * (src/lib/appVersion.ts). The commit when git is there, plus the build time, so
 * every Publish gets a new id with no manual step. Kept in the environment so a
 * second evaluation of this config in the same build reuses the same id.
 */
function buildId(): string {
  if (process.env["DUELZ_BUILD_ID"]) return process.env["DUELZ_BUILD_ID"];
  let commit = "";
  try {
    commit = execSync("git rev-parse --short=10 HEAD", { stdio: ["ignore", "pipe", "ignore"] })
      .toString()
      .trim();
  } catch {
    /* no git in this build environment */
  }
  const id = `${commit || "build"}-${Date.now().toString(36)}`;
  process.env["DUELZ_BUILD_ID"] = id;
  return id;
}

/**
 * Speed fix 7 (9 Nov 2026, docs/audit-nov-2026/performance.md): the server build is minified. Nitro's Cloudflare preset
 * leaves it unminified (`minify: false`), so a fresh isolate parsed about 26 MB of server JS before its first deal or
 * answer. Lovable's config passes any other nitro option through, inside its build as outside, so this reaches the
 * published build. The narrow `nitro` type has no `minify`, hence the cast; nothing else about the build changes.
 */
type NitroOptions = Exclude<NonNullable<Parameters<typeof defineConfig>[0]>["nitro"], boolean | undefined>;

/**
 * Workers Logs (9 Nov 2026): the Worker's logs stay on across deploys. `wrangler deploy` makes the Worker's settings
 * match its config, so a config without `observability` turned logs back off on every GitHub deploy
 * (.github/workflows/deploy-cloudflare.yml). Nitro's cloudflare preset merges `cloudflare.wrangler` into the
 * wrangler.json it generates (.output/server/wrangler.json, found through .wrangler/deploy/config.json), so every
 * deploy carries logs on, invocation logs on and persisted to the dashboard. No sampling: every request is logged.
 */
const WORKER_OBSERVABILITY = {
  enabled: true,
  head_sampling_rate: 1,
  logs: { enabled: true, invocation_logs: true, persist: true, head_sampling_rate: 1 },
};

/**
 * Phone notifications' Cron Triggers (wave 2 B2, docs/push-notifications.md): nitro's scheduled tasks. Its Cloudflare
 * preset writes each schedule into the generated wrangler.json's `triggers.crons`, so `wrangler deploy` sets the Worker's
 * Cron Triggers, and the Worker's `scheduled` handler runs the task listed for the cron that fired. UTC schedules, kept
 * in step with PUSH_CRONS (src/lib/push/tasks/pushTasks.server.ts; push-notifications-check compares them). The tasks
 * do nothing while the push keys aren't set. Cloudflare's free plan allows 5 Cron Triggers, so task sets share a
 * schedule where they can (one trigger, several tasks: `nitroTasks` / `withTasks` join them).
 */
const PUSH_TASKS = {
  experimental: { tasks: true },
  tasks: {
    "push:friend-sweep": { handler: fileURLToPath(new URL("./src/lib/push/tasks/friendSweep.task.ts", import.meta.url)) },
    "push:daily-reminder": { handler: fileURLToPath(new URL("./src/lib/push/tasks/dailyReminder.task.ts", import.meta.url)) },
  },
  scheduledTasks: {
    "*/5 * * * *": ["push:friend-sweep"],
    "41 * * * *": ["push:daily-reminder"],
  },
};

/**
 * Rated play's Cron Trigger (wave 3 W3a, docs/rated/README.md "The standings job"): a nitro scheduled task, as B2's push
 * tasks are. Nitro's Cloudflare preset writes each schedule into the generated wrangler.json's `triggers.crons`, so
 * `wrangler deploy` sets the Worker's Cron Triggers, and the Worker's `scheduled` handler runs the task for the cron
 * that fired. UTC, kept in step with RATED_CRONS (src/lib/rated/tasks/ratedTasks.server.ts; ratings-check compares).
 */
const RATED_TASKS = {
  tasks: {
    "rated:standings": { handler: fileURLToPath(new URL("./src/lib/rated/tasks/standings.task.ts", import.meta.url)) },
    "rated:settle": { handler: fileURLToPath(new URL("./src/lib/rated/tasks/ratedSettle.task.ts", import.meta.url)) },
  },
  scheduledTasks: {
    "23 * * * *": ["rated:standings"],
    "*/5 * * * *": ["rated:settle"],
  },
};

/**
 * The leaderboards' Cron Trigger (wave 4 W4a, docs/leaderboards.md "How boards refresh"): the same refresh as pg_cron's
 * job, every 5 minutes, so boards refresh where pg_cron isn't available; running twice does no harm (an advisory lock).
 * Kept in step with LEADERBOARD_CRONS (src/lib/leaderboards/tasks/refreshTask.server.ts; leaderboards-check compares).
 */
const LEADERBOARD_TASKS = {
  tasks: {
    "leaderboards:refresh": { handler: fileURLToPath(new URL("./src/lib/leaderboards/tasks/refresh.task.ts", import.meta.url)) },
  },
  scheduledTasks: {
    "*/5 * * * *": ["leaderboards:refresh"],
  },
};

/**
 * Tournaments (wave 4 W4b, docs/tournaments/README.md "The tick"): on B2's every-5-minutes trigger (one Cron Trigger
 * runs both), TOURNAMENT_CRON in src/lib/tournaments/tasks/tournamentsTick.server.ts (tournaments-check compares).
 */
const TOURNAMENT_TASKS = {
  tasks: {
    "tournaments:tick": { handler: fileURLToPath(new URL("./src/lib/tournaments/tasks/tournamentsTick.task.ts", import.meta.url)) },
  },
  scheduledTasks: {
    "*/5 * * * *": ["tournaments:tick"],
  },
};

/**
 * Matchmaking's Cron Trigger (wave 3 W3b, docs/rated/matchmaking-interface.md): the 15-day purge of mm_practice_deals,
 * run by the Worker so it happens with or without pg_cron. UTC, kept in step with MATCHMAKING_CRONS
 * (src/lib/rated/tasks/matchmakingTasks.server.ts; rated-matchmaking-check compares).
 */
const MATCHMAKING_TASKS = {
  tasks: {
    "rated:practice-deals-purge": { handler: fileURLToPath(new URL("./src/lib/rated/tasks/practiceDealsPurge.task.ts", import.meta.url)) },
  },
  scheduledTasks: {
    "37 4 * * *": ["rated:practice-deals-purge"],
  },
};

/**
 * You's brain profile (stage 10 PR 10.6): the hourly UK median snapshot, on rated play's hourly trigger (one Cron
 * Trigger runs both). Kept in step with BRAIN_PROFILE_CRONS (src/lib/you/tasks/brainProfileTask.server.ts;
 * brain-profile-check compares).
 */
const BRAIN_PROFILE_TASKS = {
  tasks: {
    "you:brain-profile": { handler: fileURLToPath(new URL("./src/lib/you/tasks/brainProfile.task.ts", import.meta.url)) },
  },
  scheduledTasks: {
    "23 * * * *": ["you:brain-profile"],
  },
};

/**
 * The daily ops watch (load and safety audit L19, L21, L23, Dec 2026): purges old rate-limit counters and tells Joe,
 * through Sentry, about open reports and failing scheduled jobs. On the practice-deal purge's daily trigger (one Cron
 * Trigger runs both). Kept in step with OPS_CRONS (src/lib/ops/tasks/opsWatchTask.server.ts; ops-watch-check compares).
 */
const OPS_TASKS = {
  tasks: {
    "ops:watch": { handler: fileURLToPath(new URL("./src/lib/ops/tasks/opsWatch.task.ts", import.meta.url)) },
  },
  scheduledTasks: {
    "37 4 * * *": ["ops:watch"],
  },
};

type TaskSet = { experimental?: { tasks: boolean }; tasks: Record<string, { handler: string }>; scheduledTasks: Record<string, string[]> };
/** Every task set's tasks and schedules in one nitro option (a later set adds to, never replaces, an earlier one's). */
function nitroTasks(...sets: TaskSet[]) {
  const tasks: TaskSet["tasks"] = {};
  const scheduledTasks: TaskSet["scheduledTasks"] = {};
  for (const set of sets) {
    Object.assign(tasks, set.tasks);
    for (const [cron, names] of Object.entries(set.scheduledTasks)) scheduledTasks[cron] = [...(scheduledTasks[cron] ?? []), ...names];
  }
  return { experimental: { tasks: true }, tasks, scheduledTasks };
}

/** Adds more task sets to a nitroTasks option (their tasks and schedules join, never replace, the ones already there). */
function withTasks(base: ReturnType<typeof nitroTasks>, ...sets: TaskSet[]) {
  const tasks = { ...base.tasks };
  const scheduledTasks = { ...base.scheduledTasks };
  for (const set of sets) {
    Object.assign(tasks, set.tasks);
    for (const [cron, names] of Object.entries(set.scheduledTasks)) scheduledTasks[cron] = [...(scheduledTasks[cron] ?? []), ...names];
  }
  return { ...base, tasks, scheduledTasks };
}

const SERVER_BUILD = Object.assign(
  // Cloudflare compresses at its edge. Give standalone Node deployments the same
  // opportunity to negotiate compressed static files without per-request CPU work.
  { minify: true },
  { compressPublicAssets: process.env["NITRO_PRESET"] === "node-server" ? { gzip: true } : false },
  // Speed fix L1 (Dec 2026): nitro writes server chunks nothing imports (a second copy of the app and its puzzle
  // generator, about 21 MB) and Cloudflare uploads every .mjs in the folder; remove what the entry can't reach.
  // 14 Dec 2026: this is a nitro MODULE adding a listener, never an entry for "compiled" among the options' hooks: that
  // entry replaces the Cloudflare preset's own compiled hook (the one that writes .output/server/wrangler.json,
  // .wrangler/deploy/config.json, the headers file and the output package.json), so the build finished without them
  // and `wrangler deploy` had nothing to read (scripts/deploy-local.sh: "no .wrangler/deploy/config.json").
  {
    modules: [
      {
        name: "joulz-prune-server",
        setup(nitro: { options: { output: { serverDir: string } }; hooks: { hook: (name: "compiled", fn: () => void) => void } }) {
          nitro.hooks.hook("compiled", () => {
            const pruned = pruneServerOutput(nitro.options.output.serverDir);
            const what = pruned.skipped ?? `${pruned.removed.length} files, ${(pruned.bytes / 1048576).toFixed(1)} MB`;
            console.log(`[prune-server] unreachable server chunks removed: ${what}`);
            // 24 Dec 2026: the modules left are written so V8 holds them one byte a character, not two (asciiServerOutput.ts).
            const wide = asciiServerOutput(nitro.options.output.serverDir);
            console.log(`[ascii-server] server chunks escaped: ${wide.changed} files, ${(wide.chars / 1048576).toFixed(1)} MB; left as they are: ${wide.left.join(", ") || "none"}`);
            // A check's own build (node-server) carries the test server guard; the deployed build is left as it is.
            if (guardBuiltServer(nitro.options.output.serverDir)) console.log("[test-server-guard] this build can't reach the live database");
          });
        },
      },
    ],
  },
  { cloudflare: { wrangler: { observability: WORKER_OBSERVABILITY } } },
  // Every set of Cron Triggers (B2's push tasks, W3a's rated standings, W3b's practice-deal purge, W4a's leaderboard
  // refresh, W4b's tournaments tick; the last two on the push sweep's */5; stage 10's brain profile on the rated
  // standings' hourly trigger), merged so none replaces another.
  withTasks(withTasks(withTasks(withTasks(withTasks(nitroTasks(PUSH_TASKS, RATED_TASKS), MATCHMAKING_TASKS), LEADERBOARD_TASKS), TOURNAMENT_TASKS), BRAIN_PROFILE_TASKS), OPS_TASKS),
) as NitroOptions & { minify: boolean };

// First of all: a test server, or a check's build, never holds the live database's address (testServerGuard.ts).
guardTestServer();

/** The build for Joe's rooms (docs/live/go-live.md) has all of it: the matches, the races, the party games, the kinds of room, Connect a TV, watching and the TV show. Ranked is asked for by itself. */
const FOR_HOSTS = process.env["JOULZ_LIVE_HOSTS"] === "1";
if (FOR_HOSTS) process.env["JOULZ_TV_SHOW"] ??= "1";

export default defineConfig({
  nitro: SERVER_BUILD,
  tanstackStart: {
    // Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
    // nitro/vite builds from this
    // Send the dial and matched route styles with the document. The full app sheet remains a separate URL.
    server: { entry: "server", build: { inlineCss: true } },
    // Import protection (9 Nov 2026): the phone build refuses any import of a *.server.* file. Lovable's config sets
    // client.files to ["**/server/**"], which replaces TanStack Start's own default ("**/*.server.*"), so a client
    // import of e.g. src/lib/duel/registry.server.ts built without complaint. Vite's mergeConfig concatenates these
    // arrays with Lovable's, so its "**/server/**" and "server-only" stay; they are restated here for the reader.
    importProtection: {
      behavior: "error",
      client: {
        files: ["**/server/**", "**/*.server.*"],
        specifiers: ["server-only"],
      },
    },
  },
  vite: {
    plugins: [
      startupTables(),
      {
        name: "opening-tokens",
        enforce: "pre",
        apply: "build",
        transform(css: string, id: string) {
          if (!id.endsWith("/src/opening.css")) return;
          // Only the dark dial is drawn before the full sheet. Resolve its
          // tokens (and their dependencies) from the canonical definitions.
          const read = (relative: string) => {
            const path = fileURLToPath(new URL(relative, import.meta.url));
            this.addWatchFile(path);
            return readFileSync(path, "utf8");
          };
          const tokens = read("./src/design/tokens.css");
          const names = new Set(read("./src/polish-layout/launch.css").match(/--jz-[a-z0-9-]+/g));
          const declarations = [];
          for (const name of names) {
            const rule = tokens.match(new RegExp(name + ":[^;]+;"))?.[0];
            if (!rule) throw new Error("Missing opening token " + name);
            declarations.push(rule);
            for (const dep of rule.match(/--jz-[a-z0-9-]+/g) ?? []) names.add(dep);
          }
          return css.replace('@import "./design/tokens.css";', "") +
            "\n.jz-launch{" + declarations.join("") + "}";
        },
      },
    ],
    define: {
      __DUELZ_BUILD_ID__: JSON.stringify(buildId()),
      // A check's build turns the phone's own offline scores on (src/config/offlineScoresConfig.ts); a real one never sets it.
      __JOULZ_OFFLINE_SCORES__: JSON.stringify(process.env["JOULZ_OFFLINE_SCORES"] === "1"),
    },
  },
  // Offline practice (31 Oct 2026): /sw.js, filled in with this build's id and files (src/lib/offline/swPlugin.ts).
  // One game loads without every other game's code (Dec 2026): the shared per-game files, split in the phone build only.
  // The test address's copy (docs/test-address.md): nothing at all unless scripts/deploy-test.sh builds it.
  plugins: [testAddressPlugin(process.env["JOULZ_TEST_BUILD"] === "1"), liveHostsPlugin(process.env["JOULZ_LIVE_HOSTS"] === "1"), liveRacesPlugin(process.env["JOULZ_LIVE_RACES"] ?? (FOR_HOSTS ? "all" : undefined)), liveRankedPlugin(process.env["JOULZ_LIVE_RANKED"] === "1", process.env["JOULZ_LIVE_HOSTS"] === "1"), roomFeaturesPlugin(process.env["JOULZ_ROOM_FEATURES"] ?? (FOR_HOSTS ? "kinds,tv,watch" : undefined)), splitSharedPlugin((code, file) => transformWithOxc(code, file)), offlineWorkerPlugin(buildId()), phoneGradePlugin(OFFLINE_SCORES_ON || process.env["JOULZ_OFFLINE_SCORES"] === "1"), tvShowPlugin(process.env["JOULZ_TV_SHOW"] === "1")],
});
