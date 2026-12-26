/**
 * room-e2e-check (14 Nov 2026, Security C1a; headless Chromium, ~3 min): two phones play a room on a production build
 * of the app against the real server functions and every migration on a local PostgreSQL 16 (scripts/server-fn-harness.ts's
 * PostgREST / GoTrue stand-in, which the browser calls as it calls Supabase). Every response either phone receives is
 * kept, and the check reads what reached the phones:
 *
 * - the host creates a room and a guest joins by its link; the host's Start deals it;
 * - before round 1's intro begins, no response to either phone holds any round's puzzle (its seed);
 * - from round 1's intro, the phones hold round 1's puzzle and show its intro (RoundIntro draws only with its puzzle),
 *   while rounds 2 and 3 never reach them;
 * - once the room finishes, the phones read every round (a finished room reads in full);
 * - (Security C1b) no response either phone receives, from the lobby to the finish, holds the other player's account
 *   id (a phone's own sign-in carries its own).
 *
 * Changed with Joe's approval, 25 Dec 2026: it ran the dev server, whose first Start compiles every game (132 s here
 * against the 60 s deadline, and more memory than a laptop has). It now builds the app first (`vite build`, Nitro's
 * node-server preset into .output, as offline-check and standard-live-check do). The deadlines and assertions are as
 * they were. The whole check, build included, runs in under 5 GB.
 *
 * Needs Chromium and the PostgreSQL 16 binaries (preinstalled on GitHub's runners); without PostgreSQL it fails on CI
 * and prints a NOTE locally.
 *
 *   bun scripts/room-e2e-check.ts
 */
import { spawn, spawnSync, type ChildProcess } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";

import type { Browser, Page } from "playwright";

import { ANON_KEY, postgresBin, SERVICE_KEY, startLocalDb, startRestServer, type LocalDb, type RestServer } from "./server-fn-harness";

const CHROMIUM = [process.env["PLAYWRIGHT_CHROMIUM"], "/opt/pw-browsers/chromium", "/usr/bin/chromium"].find(
  (p): p is string => Boolean(p && existsSync(p)),
);

const OUT = ".output";
/**
 * The build in the memory a laptop has (25 Dec 2026): left to itself it peaks at 5.0 GB; with these it peaks at
 * 4.2 GB and takes about 10 s longer. They change how the build runs, never what it writes. The heap limit comes
 * last in NODE_OPTIONS, so it holds whatever limit the caller set.
 */
const BUILD_HEAP_MB = 1536;
const SMALL_BUILD = { ROLLDOWN_WORKER_THREADS: "1", ROLLDOWN_MAX_BLOCKING_THREADS: "1", RAYON_NUM_THREADS: "1", TOKIO_WORKER_THREADS: "1", MIMALLOC_PURGE_DELAY: "0" };

let passes = 0;
const failures: string[] = [];
function check(ok: boolean, label: string): void {
  if (ok) passes++;
  else {
    failures.push(label);
    console.log(`  FAIL ${label}`);
  }
}

if (!postgresBin()) {
  if (process.env["CI"]) {
    console.log("room-e2e-check: 0 passed, 1 failed\n  FAIL no PostgreSQL binaries on the CI runner\nFAIL");
    process.exit(1);
  }
  console.log("  NOTE no PostgreSQL binaries found: not run (CI runs it)");
  console.log("room-e2e-check: 0 passed, 0 failed");
  process.exit(0);
}

let db: LocalDb | null = null;
let rest: RestServer | null = null;
let proc: ChildProcess | null = null;
let browser: Browser | null = null;
/** What the app's server printed. */
const serverSaid: string[] = [];
try {
  db = startLocalDb("room-e2e-check-");
  check(db.failed === null, `all migrations apply in order${db.failed ? ` (${db.failed.file}: ${db.failed.error})` : ""}`);
  rest = await startRestServer(db.socketDir);
  const origin = await startServer(rest.url);
  const { chromium } = await import("playwright");
  browser = await chromium.launch({ executablePath: CHROMIUM });
  await flow(browser, origin, db);
} catch (err) {
  check(false, `harness: ${err instanceof Error ? err.message : String(err)}`);
} finally {
  await browser?.close().catch(() => undefined);
  if (proc?.pid) {
    // The production server lives on after SIGTERM (about 500 MB a run left behind), so it is killed and waited for.
    const gone = proc.exitCode !== null || proc.signalCode !== null ? null : new Promise((r) => proc!.once("exit", r));
    try {
      process.kill(-proc.pid, "SIGKILL");
      await gone;
    } catch {
      /* gone */
    }
  }
  await rest?.stop();
  db?.stop();
}

console.log(`room-e2e-check: ${passes} passed, ${failures.length} failed`);
if (failures.length) {
  console.log("FAIL");
  process.exit(1);
}
console.log("PASS: two phones on the real app get each round's puzzle only from its intro, never a later round's, the whole list once the room finishes, and never the other player's account id.");
process.exit(0);

/** What a Start that dealt nothing in time was doing, for the report: the host's screen, the calls still open, the last errors. */
async function stalled(page: Page, status: string, openCalls: ReadonlyMap<object, { url: string; at: number }>, errors: readonly string[]): Promise<string> {
  const screen = await page.evaluate(() => document.body.innerText.replace(/\s+/g, " ").slice(0, 200)).catch((e: unknown) => `unreadable (${String(e).slice(0, 80)})`);
  // A server function's address ends in its id; the build lists each id with its function's name.
  const list = readdirSync(`${OUT}/server`).find((f) => f.includes("server-fn-resolver"));
  const built = list ? readFileSync(`${OUT}/server/${list}`, "utf8") : "";
  const names = new Map([...built.matchAll(/"([0-9a-f]{64})":\s*\{\s*functionName:\s*[`"']([^`"']+)/g)].map((m) => [m[1]!, m[2]!.replace(/_createServerFn_handler$/, "")]));
  const named = (url: string): string => names.get(/_serverFn\/([0-9a-f]{64})/.exec(url)?.[1] ?? "") ?? url.slice(0, 60);
  const calls = [...openCalls.values()].map((c) => `${named(c.url)} for ${Math.round((Date.now() - c.at) / 1000)} s`);
  return [
    `room status ${status || "none"}`,
    `the host sees: ${screen}`,
    `calls not answered (${calls.length}): ${calls.length > 0 ? calls.slice(0, 12).join("; ") : "none"}`,
    `page errors: ${errors.filter((e) => !/realtime/.test(e)).slice(-3).join("; ") || "none"}`,
    `the server last said: ${serverSaid.slice(-6).join(" | ").slice(0, 700) || "nothing"}`,
  ].join("\n    ");
}

async function startServer(restUrl: string): Promise<string> {
  const port = 5900 + Math.floor(Math.random() * 300);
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
  proc = spawn("node", [`${OUT}/server/index.mjs`], {
    stdio: ["ignore", "pipe", "pipe"],
    detached: true,
    env: { ...process.env, ...supabase, SUPABASE_SERVICE_ROLE_KEY: SERVICE_KEY, PORT: String(port), HOST: "127.0.0.1", NITRO_PORT: String(port), NITRO_HOST: "127.0.0.1" },
  });
  for (const out of [proc.stdout, proc.stderr]) out?.on("data", (d: Buffer) => serverSaid.push(...d.toString().split("\n").filter((l) => l.trim())));
  const origin = `http://127.0.0.1:${port}`;
  for (let i = 0; i < 180; i++) {
    try {
      const r = await fetch(`${origin}/terms`);
      if (r.ok) return origin;
    } catch {
      /* not up yet */
    }
    await new Promise((r) => setTimeout(r, 1000));
  }
  throw new Error("production server did not start");
}

async function flow(browser: Browser, origin: string, db: LocalDb): Promise<void> {
  const q = (sql: string) => {
    const out = db.psql(sql);
    if (!out.ok) throw new Error(`psql: ${out.err}`);
    return out.out.trim();
  };
  /** Every response body a phone received, with when it arrived (ms since the epoch). */
  const seen: { at: number; who: string; body: string }[] = [];
  /** The host's calls with no answer yet, and its errors: said only if Start deals nothing in time. */
  const openCalls = new Map<object, { url: string; at: number }>();
  const errors: string[] = [];
  const open = async (who: string, path: string): Promise<Page> => {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, serviceWorkers: "block" }); // no worker, as on the dev server: every response reaches the page, where it is read
    await context.addInitScript(() => {
      try {
        localStorage.setItem("duelz-terms:v1", JSON.stringify({ version: 1, agreedAt: "2026-10-20T12:00:00.000Z" }));
        localStorage.setItem("duelz-onboarding:v1", "1");
        localStorage.setItem("duelz_onboarding_seen", "1");
      } catch {
        /* ignore */
      }
    });
    const page = await context.newPage();
    if (who === "ali") {
      page.on("request", (r) => {
        // A page left behind never reports its last requests done.
        if (r.isNavigationRequest()) openCalls.clear();
        openCalls.set(r, { url: r.url().replace(origin, ""), at: Date.now() });
      });
      for (const over of ["requestfinished", "requestfailed"] as const) page.on(over as "requestfinished", (r) => void openCalls.delete(r));
      page.on("pageerror", (e) => void errors.push(e.message.slice(0, 160)));
      page.on("console", (m) => void (m.type() === "error" && errors.push(m.text().slice(0, 160))));
    }
    page.on("response", (r) => {
      const url = r.url();
      if (!url.startsWith(origin) && !url.includes("127.0.0.1")) return;
      if (/\.(js|css|woff2?|png|webp|svg|mp3|ts|tsx)(\?|$)/.test(url) || url.includes("/@") || url.includes("/node_modules/")) return;
      void r.text().then(
        (body) => seen.push({ at: Date.now(), who, body }),
        () => undefined,
      );
    });
    await page.goto(`${origin}${path}`, { timeout: 180_000, waitUntil: "load" });
    return page;
  };
  const ready = async (page: Page, sel: string, timeout = 120_000) => {
    await page.waitForFunction(
      (s) => {
        const el = document.querySelector(s);
        return !!el && Object.keys(el).some((k) => k.startsWith("__react"));
      },
      sel,
      { timeout },
    );
  };
  const waitFor = async (what: () => boolean, ms: number) => {
    const end = Date.now() + ms;
    while (Date.now() < end) {
      if (what()) return true;
      await new Promise((r) => setTimeout(r, 250));
    }
    return what();
  };

  // The host creates a room; a guest joins by its link.
  // Changed with Joe's approval, 14 Nov 2026 (routine consequence of the Home and Play pages, phase 2 step 3): Create a room is on the Rooms page.
  const ali = await open("ali", "/rooms");
  await ready(ali, "#name");
  await ali.fill("#name", "Ali");
  await ali.getByRole("button", { name: "Create a room" }).click();
  await ali.waitForURL(/\/duel\//, { timeout: 120_000 });
  const code = ali.url().split("/duel/")[1]!.slice(0, 4);
  const roomId = q(`SELECT id FROM public.duels WHERE room_code = '${code}'`);
  check(roomId.length > 0, `the host's room exists (${code})`);
  // Retro only, three rounds (arcade deals are quick).
  q(`UPDATE public.duels SET selected_categories = '["retro","rounds:3"]'::jsonb WHERE id = '${roomId}'`);
  const bo = await open("bo", `/duel/${code}`);
  await ready(bo, "#link-name");
  await bo.fill("#link-name", "Bo");
  await bo.getByRole("button", { name: "Join room" }).click();
  check(await waitFor(() => q(`SELECT count(*) FROM public.duel_players WHERE duel_id = '${roomId}'`) === "2", 60_000), "the guest joins by the room's link");

  // Start, as the host taps it.
  await ali.reload({ waitUntil: "load" });
  await ali.getByRole("button", { name: "Start game" }).waitFor({ timeout: 120_000 });
  await ready(ali, "[data-room-settings]", 120_000);
  await ali.getByRole("button", { name: "Start game" }).click();
  const dealt = await waitFor(() => q(`SELECT status FROM public.duels WHERE id = '${roomId}'`) === "in_progress", 60_000);
  check(dealt, "the host's Start deals the room");
  if (!dealt) {
    // Everything below reads the deal, so it stops here: the failure above stands, with what Start was waiting for.
    console.log(`  why Start dealt nothing in 60 s:\n    ${await stalled(ali, q(`SELECT status FROM public.duels WHERE id = '${roomId}'`), openCalls, errors)}`);
    return;
  }
  const held = JSON.parse(q(`SELECT puzzles_public::text FROM public.duel_secrets WHERE duel_id = '${roomId}'`)) as { seed?: number; type: string }[];
  check(held.length === 3 && held.every((p) => typeof p.seed === "number"), `three dealt rounds, each with its seed (${held.map((p) => p.type).join(", ")})`);
  // A round's seed in any form a response carries it: JSON ("seed":123) or a server function's serialised answer (seed:123).
  const tokens = held.map((p) => new RegExp(`seed"?\\s*:\\s*${p.seed}(?![0-9])`));
  const holds = (from: number, to: number, round: number) => seen.some((s) => s.at >= from && s.at < to && tokens[round - 1]!.test(s.body));

  // Round 1's intro: the phones advance the room themselves (Prepare to Duel, then the title).
  const introBegan = await waitFor(() => q(`SELECT current_round || ':' || phase FROM public.duels WHERE id = '${roomId}'`) === "1:intro", 120_000);
  const introAt = Date.now();
  check(introBegan, "the phones move the room on to round 1's intro");
  check(!holds(0, introAt - 1_500, 1) && !holds(0, introAt - 1_500, 2) && !holds(0, introAt - 1_500, 3), "before round 1's intro, no response to either phone holds any round's puzzle");
  const shown = await bo.locator(".round-intro").waitFor({ timeout: 30_000 }).then(() => true, () => false);
  check(shown, "the guest's phone gets round 1's puzzle and shows its intro");
  check(holds(introAt - 1_500, Date.now() + 1, 1), "round 1's puzzle reaches the phones from its intro");
  await ali.waitForTimeout(3_000);
  check(!holds(0, Date.now() + 1, 2) && !holds(0, Date.now() + 1, 3), "rounds 2 and 3 never reach the phones while round 1 plays");

  // The room finishes: every round is readable.
  const finishedAt = Date.now();
  q(`UPDATE public.duels SET status = 'finished', phase = 'finished', current_round = round_count, phase_started_at = now() WHERE id = '${roomId}'`);
  await bo.reload({ waitUntil: "load" });
  const all = await waitFor(() => holds(finishedAt, Date.now() + 1, 2) && holds(finishedAt, Date.now() + 1, 3), 60_000);
  check(all, "once the room finishes, the phones read every round");

  // Security C1b: room-mates know each other by public id only.
  const idOf = (name: string) => q(`SELECT user_id FROM public.duel_players WHERE duel_id = '${roomId}' AND display_name = '${name}'`);
  const aliId = idOf("Ali");
  const boId = idOf("Bo");
  check(aliId.length === 36 && boId.length === 36, "both players' account ids are known to the check");
  const leaked = seen.filter((r) => (r.who === "ali" && r.body.includes(boId)) || (r.who === "bo" && r.body.includes(aliId)));
  check(seen.length > 20 && leaked.length === 0, `no response to either phone holds the other player's account id (${seen.length} responses, ${leaked.length} with one)`);
}
