/**
 * Films a room's whole match as it plays today (24 Dec 2026): the real room route on the app's screen harness, only the
 * network replaced, walked through every phase at the server's own lengths. Time is stepped, never real, so each frame
 * is exactly where its timing says. A design tool, not a check:
 *   bun docs/design/mockups-dec-2026/room-moments/source/today.ts --players=2|8 --out=<dir> [--fps=30] [--scale=2]
 * The scores and names are the signed results mockups'. Play itself is cut to its last seconds.
 */
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { chromium } from "playwright";
import { generatePuzzle } from "../../../../../src/lib/duel/generate.server";
import { withSeededRandom } from "../../../../../src/lib/duel/random";
import { puzzleTimeLimitMs } from "../../../../../src/lib/duel/registry";
import { splitPuzzle } from "../../../../../src/lib/duel/secrets";
import { closeFinish, winnerRevealMs } from "../../../../../src/lib/fx/showTimings";
import { DUEL_START_MS, ROUND_TITLE_MS } from "../../../../../src/lib/duel/startPresentation";
import { FINAL_SCORES_IN_MS } from "../../../../../src/lib/duel/roomFlow";
import { PLAYERS, SCORES, TYPES, card, total } from "./players";
import { startSafeAreaServer } from "../../../../../scripts/safe-area-server";
import { CHROMIUM_PATHS, openThemeScreen } from "../../../../../scripts/theme-screens";

const arg = (k: string) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const N = Number(arg("players") ?? 2);
const FPS = Number(arg("fps") ?? 30);
const SCALE = Number(arg("scale") ?? 2);
/** `--range=a,b`: only the steps from a to b (each starts from the match's own state, so parts can be filmed side by side). */
const RANGE = arg("range")?.split(",");
const OUT = arg("out")!;
/** `--stills=<dir>`: each step's first and last frame as PNG, with where every card and button sat. */
const STILLS = arg("stills");
const LIMIT = Number(arg("limit") ?? Infinity);
const [W, H] = (arg("size") ?? "390x844").split("x").map(Number) as [number, number];
mkdirSync(OUT, { recursive: true });

const NAMES = PLAYERS.slice(0, N).map((p) => p.name);
const T0 = Date.parse("2026-12-24T20:00:00.000Z");
const iso = (ms: number) => new Date(ms).toISOString();
const puzzles = TYPES.map((t, i) => {
  const log = console.log;
  console.log = () => undefined;
  const p = withSeededRandom(41 + i, () =>
    generatePuzzle(t as never, { bankSeed: 41 + i } as never),
  ) as never;
  console.log = log;
  return p;
});
const base = {
  duel: {
    id: "duel-today",
    room_code: "K7MQ",
    status: "waiting",
    selected_categories: [],
    scoring_mode: "total",
    tournament_history: [],
    disbanded_at: null,
    host_user_id: "u1",
    max_players: 16,
    round_count: 6,
    round_order: [...TYPES],
    no_maths: false,
    puzzles_public: puzzles.map((p) => splitPuzzle(p).pub),
    current_round: 0,
    phase: "starting",
    phase_started_at: iso(T0),
    round_started_at: iso(T0),
    next_duel_id: null,
    created_at: iso(T0 - 60_000),
  },
  players: NAMES.map((n, i) => ({
    id: `p${i + 1}`,
    duel_id: "duel-today",
    player_slot: i + 1,
    display_name: n,
    user_id: `u${i + 1}`,
    ready_round: 0,
    intro_ready_round: 0,
    muted_by_host: false,
    last_reaction_at: null,
    last_seen_at: iso(T0 + 3_600_000),
    status: "active",
    joined_at: iso(T0 - 60_000),
    colour: PLAYERS[i]!.colour,
    icon: null,
  })),
  revealed: puzzles,
  results: [],
};
/** A result row as the server stores it. */
const rowsFor = (round: number) =>
  NAMES.map((_, i) => ({
    id: `r${i + 1}-${round}`,
    duel_id: "duel-today",
    player_slot: i + 1,
    round_number: round,
    answer: "",
    is_correct: SCORES[i]![round - 1]! >= 150,
    ms_remaining: 9000 - i * 700,
    reaction_avg_ms: null,
    correct_count: null,
    errors: null,
    extra: null,
    score: SCORES[i]![round - 1]!,
    submitted_at: iso(T0),
  }));

type Step = {
  name: string;
  ms: number;
  film: boolean;
  back?: number;
  set?: (r: never, a: { at: number; rows: unknown[]; round: number }) => void;
  extra?: string;
};
const totals = (n: number) => NAMES.map((_, i) => total(i, n)).sort((a, b) => b - a);
const steps: {
  name: string;
  phase: string;
  round: number;
  ms: number;
  back: number;
  status?: string;
  rows?: unknown[];
  ready?: boolean;
  film: boolean;
}[] = [];
steps.push({
  name: "lobby",
  phase: "starting",
  round: 0,
  ms: 2000,
  back: 0,
  status: "waiting",
  film: true,
});
steps.push({
  name: "prepare",
  phase: "starting",
  round: 1,
  ms: DUEL_START_MS,
  back: 0,
  film: true,
});
for (let r = 1; r <= 6; r++) {
  const film = true;
  const last = r === 6;
  steps.push({
    name: `r${r}-title`,
    phase: "round_title",
    round: r,
    ms: ROUND_TITLE_MS,
    back: 0,
    film,
  });
  steps.push({ name: `r${r}-intro`, phase: "intro", round: r, ms: 1800, back: 0, film });
  steps.push({
    name: `r${r}-countdown`,
    phase: "intro",
    round: r,
    ms: 3000,
    back: 30_000,
    ready: true,
    film,
  });
  steps.push({ name: `r${r}-play`, phase: "puzzle", round: r, ms: 2600, back: 0, film });
  steps.push({ name: `r${r}-end`, phase: "puzzle", round: r, ms: 2400, back: -1, film });
  steps.push({
    name: `r${r}-reveal`,
    phase: "reveal",
    round: r,
    ms: 5600,
    back: 0,
    rows: rowsFor(r),
    film,
  });
  steps.push({
    name: `r${r}-${last ? "scores-in" : "result"}`,
    phase: "result",
    round: r,
    ms: last ? FINAL_SCORES_IN_MS : 3600,
    back: 0,
    film,
  });
  if (!last)
    steps.push({ name: `r${r}-standings`, phase: "standings", round: r, ms: 4000, back: 0, film });
}
const t6 = totals(6);
steps.push({
  name: "winner",
  phase: "winner_reveal",
  round: 6,
  ms: winnerRevealMs(N, closeFinish(t6)),
  back: 0,
  film: true,
});
steps.push({
  name: "finish",
  phase: "result",
  round: 6,
  ms: 3500,
  back: 0,
  status: "finished",
  film: true,
});

const server = await startSafeAreaServer({
  cacheDir: `node_modules/.vite-today-${arg("cache") ?? N}`,
  buildId: "today",
});
const browser = await chromium.launch({
  executablePath: CHROMIUM_PATHS.find((p) => p && existsSync(p))!,
});
const cards = Object.fromEntries(
  NAMES.flatMap((_, i) =>
    PLAYERS[i]!.look
      ? [
          [
            `p${i + 1}`,
            { card: card(PLAYERS[i]!.look!), playerNumber: 40 + i, tier: PLAYERS[i]!.look!.tier },
          ],
        ]
      : [],
  ),
);
const { page, context } = await openThemeScreen(
  browser,
  server.origin,
  {
    name: "today",
    mode: "room",
    room: (() => base) as never,
    globals: { __harnessRoomCards: { cards, hiddenOutside: [] } },
  },
  { name: "phone", w: W, h: H, scale: SCALE } as never,
  // The page's clock is ours: Date, timers and rAF from Playwright's clock, CSS animations stepped below.
  async (ctx) => {
    await ctx.clock.install({ time: T0 - 5_000 });
    if (process.argv.includes("--reduced")) await ctx.addInitScript(() => 0);
  },
).catch((e) => {
  console.error(e);
  process.exit(1);
});
page.on("pageerror", (e) => console.log("pageerror", e.message));
const cdp = await context.newCDPSession(page);
/** Moves the page on by `ms`: its timers and frames, then every CSS animation by the same amount. */
await page.evaluate(() => {
  const seen = new WeakMap<Animation, number>();
  (window as never as { __step: (ms: number) => void }).__step = (ms) => {
    for (const a of document.getAnimations()) {
      let at = seen.get(a);
      if (at === undefined) {
        at = 0;
        a.pause();
      } else at += ms;
      seen.set(a, at);
      const end = Number(a.effect?.getComputedTiming().endTime ?? Infinity);
      if (at >= end && Number.isFinite(end)) {
        try {
          a.finish();
        } catch {
          a.currentTime = end;
        }
      } else a.currentTime = at;
    }
  };
});
let now = (await page.evaluate(() => Date.now())) + 400;
await page.clock.pauseAt(now);
const began = now;
let frames = 0;
const marks: { name: string; at: number; ms: number; file: string }[] = [];
const DT = 1000 / FPS;
const from = RANGE ? steps.findIndex((s) => s.name === RANGE[0]) : 0;
const upto = RANGE ? steps.findIndex((s) => s.name === RANGE[1]) : steps.length - 1;
if (from < 0 || upto < 0) throw new Error("no such step");
const run = steps.slice(from, upto + 1);
if (from > 0) {
  // The step before, off camera, so the first one filmed is entered from where it is entered in a match.
  run.unshift({ ...steps[from - 1]!, ms: 900, film: false });
  const before = steps[from - 1]!,
    done = /-(result|standings)$/.test(before.name) ? before.round : before.round - 1;
  const past = Array.from({ length: Math.max(0, done) }, (_, i) => rowsFor(i + 1)).flat();
  await page.evaluate(
    (rows) =>
      (
        window as never as {
          __harness: { update: (f: (r: { results: unknown[] }) => void) => void };
        }
      ).__harness.update((r) => {
        r.results = rows;
      }),
    past,
  );
}
for (const s of run) {
  if (frames > LIMIT) break;
  const lim = s.back === -1 ? puzzleTimeLimitMs(base.duel.puzzles_public[s.round - 1] as never) : 0;
  const start = now - (s.back === -1 ? lim - 1500 : s.back);
  await page.evaluate(
    ({ s, start, now }) => {
      const h = (window as never as { __harness: { update: (f: (r: never) => void) => void } })
        .__harness;
      h.update((room: never) => {
        const r = room as {
          duel: Record<string, unknown>;
          players: Record<string, unknown>[];
          results: unknown[];
        };
        const st = new Date(start).toISOString();
        r.duel = {
          ...r.duel,
          status: s.status ?? "in_progress",
          phase: s.phase,
          current_round: s.round,
          phase_started_at: st,
          round_started_at: st,
        };
        r.players = r.players.map((p) => ({
          ...p,
          last_seen_at: new Date(now + 60_000).toISOString(),
          ...(s.ready ? { intro_ready_round: s.round } : {}),
          ...(s.rows ? { submitted_round: s.round } : {}),
        }));
        if (s.rows)
          r.results = [
            ...r.results.filter((x) => (x as { round_number: number }).round_number !== s.round),
            ...s.rows,
          ];
      });
    },
    { s: { ...s, film: undefined }, start, now },
  );
  const n = Math.round(s.ms / DT);
  let ff: ReturnType<typeof spawn> | null = null;
  const file = `${s.name}.mp4`;
  if (s.film && !STILLS) {
    ff = spawn(
      "ffmpeg",
      [
        "-y",
        "-loglevel",
        "error",
        "-f",
        "image2pipe",
        "-c:v",
        "mjpeg",
        "-r",
        String(FPS),
        "-i",
        "-",
        "-c:v",
        "libx264",
        "-preset",
        "veryfast",
        "-crf",
        "16",
        "-pix_fmt",
        "yuv420p",
        `${OUT}/${file}`,
      ],
      { stdio: ["pipe", "inherit", "inherit"] },
    );
    marks.push({ name: s.name, at: now - began, ms: s.ms, file });
  }
  for (let i = 0; i < n; i++) {
    const to = now + Math.round((i + 1) * DT) - Math.round(i * DT);
    const ms = to - now;
    now = to;
    await page.clock.runFor(ms);
    await page.evaluate((m) => (window as never as { __step: (ms: number) => void }).__step(m), ms);
    if (ff) {
      const shot = await cdp.send("Page.captureScreenshot", {
        format: "jpeg",
        quality: 92,
        optimizeForSpeed: true,
      });
      if (!ff.stdin!.write(Buffer.from(shot.data, "base64")))
        await new Promise((r) => ff!.stdin!.once("drain", r));
    } else if (i % 3 === 0) await page.waitForTimeout(0);
    if (STILLS && s.film && (i === 0 || i === n - 1)) {
      mkdirSync(STILLS, { recursive: true });
      const at = `${STILLS}/${s.name}-${i === 0 ? "first" : "last"}`;
      const shot = await cdp.send("Page.captureScreenshot", { format: "png" });
      writeFileSync(`${at}.png`, Buffer.from(shot.data, "base64"));
      const rects = await page.evaluate(() =>
        [...document.querySelectorAll(".jzcard, button, h1, h2, [role=dialog]")]
          .map((e) => {
            const r = e.getBoundingClientRect();
            return {
              k: e.className?.toString().slice(0, 60) || e.tagName,
              l: (e.getAttribute("aria-label") ?? e.textContent ?? "").slice(0, 40),
              x: r.x,
              y: r.y,
              w: r.width,
              h: r.height,
            };
          })
          .filter((r) => r.w > 0),
      );
      writeFileSync(`${at}.json`, JSON.stringify(rects));
    }
    frames++;
  }
  if (ff) {
    const done = new Promise((r) => ff!.on("close", r));
    ff.stdin!.end();
    await done;
  }
  console.log(s.name, frames);
}
writeFileSync(`${OUT}/marks-${run[0]!.name}.json`, JSON.stringify(marks, null, 1));
await browser.close();
await server.close();
process.exit(0);
