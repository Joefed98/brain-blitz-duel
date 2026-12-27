/**
 * GO in a room (the practice and countdown flow fixes, 24 Dec 2026): the word, its strike and its haptic happen on the frame
 * the round can be played, never before (src/components/moments/startGate.ts). On the real room screen (safe-area-harness.tsx)
 * for EVERY live game, frame by frame (scripts/round-flow/trace.ts), taps landing on the screen throughout:
 *  - while the server's step is still on its way there is no GO and no play screen, whatever this phone's clock says;
 *  - from the count to GO something is always on screen, never an empty arena;
 *  - GO's first frame has the game drawn and taking taps, with the sim at tick 0;
 *  - a tap before GO reaches nothing.
 * And on one game: a phone that joins the count late shows no part of it; with a step that is very late the screen says it is
 * connecting; Back to a room screen that is not a round leaves nothing held.
 *
 *   bun scripts/room-go-check.ts [--part=1/3] [--only=swerve,maze] [--size=375x667] [--cpu=4] [--times]
 */
import { existsSync } from "node:fs";
import { chromium, type Browser, type Page } from "playwright";

import { DEVICE_INIT } from "./device-emulation";
import { startSafeAreaServer } from "./safe-area-server";
import { flowFrames, installFrameTrace, printFlow, describe } from "./round-flow/trace";
import { ONBOARDING_KEY } from "../src/lib/onboarding";
import { isLiveType, usesArcadeClock } from "../src/lib/duel/catalogue";
import { GAME_DISPLAY_NAMES } from "../src/lib/duel/gameNames";
import { generatePuzzle } from "../src/lib/duel/generate.server";
import { withSeededRandom } from "../src/lib/duel/random";
import { splitPuzzle } from "../src/lib/duel/secrets";
import type { PuzzleData, PuzzleType } from "../src/lib/duel/types";

const arg = (name: string) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const [part, parts] = (arg("part") ?? "1/1").split("/").map(Number) as [number, number];
const only = arg("only")?.split(",");
const [width, height] = (arg("size") ?? "390x844").split("x").map(Number) as [number, number];
const cpu = Number(arg("cpu") ?? 1);
const PAGES = cpu > 1 ? 1 : 3;
/** How long after the count's end the server's step reaches the phone here. */
const STEP_LATE_MS = 400;
const LIVE = (Object.keys(GAME_DISPLAY_NAMES) as PuzzleType[]).filter(isLiveType);
const TYPES = LIVE.filter((t, i) => (only ? only.includes(t) : i % parts === part - 1));

let passed = 0;
const failures: string[] = [];
const ok = (cond: unknown, msg: string, detail = "") => {
  if (cond) passed++;
  else {
    failures.push(msg);
    console.log(`FAIL ${msg}${detail ? `\n${detail}` : ""}`);
  }
};
const deal = (type: PuzzleType) => splitPuzzle(withSeededRandom(41, () => generatePuzzle(type))).pub as PuzzleData;
const iso = (ms: number) => new Date(ms).toISOString();

interface Duel {
  phase: string;
  phase_started_at: string;
  round_started_at: string;
  round_order: string[];
  puzzles_public: unknown[];
  current_round: number;
}
type W = Window & {
  __harness: { submissions: unknown[]; calls?: string[]; update: (f: (r: { duel: Duel }) => void) => void };
  __clock: { arcadeMsRemaining: (ms: number) => number };
  __go: { tick: number | null; early: string[] };
  __flow: { frames: { at: number; go: boolean }[] };
};

function room(type: PuzzleType, puzzle: PuzzleData) {
  const now = Date.now();
  const player = (slot: number, name: string) => ({
    id: `p${slot}`, duel_id: "duel-go", player_slot: slot, display_name: name, user_id: `u${slot}`, ready_round: 0, intro_ready_round: 0,
    muted_by_host: false, last_reaction_at: null, last_seen_at: iso(now), status: "active", joined_at: iso(now - 60_000),
  });
  return {
    duel: {
      id: "duel-go", room_code: "SAFE", status: "in_progress", selected_categories: [], tournament_history: [], disbanded_at: null, host_user_id: "u1",
      max_players: 10, round_count: 6, round_order: Array(6).fill(type), no_maths: false, puzzles_public: Array(6).fill(puzzle), current_round: 1,
      phase: "intro", phase_started_at: iso(now), round_started_at: iso(now), next_duel_id: null, created_at: iso(now - 60_000),
    },
    players: [player(1, "Ali"), player(2, "Jo")],
    results: [],
  };
}

async function open(browser: Browser, origin: string, type: PuzzleType, puzzle: PuzzleData): Promise<Page> {
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, hasTouch: true, isMobile: true });
  await context.addInitScript(DEVICE_INIT);
  await context.addInitScript(installFrameTrace);
  await context.addInitScript(
    (r) => {
      Object.assign(window, { __DUELZ_ALLOW_COUNTDOWN_PREVIEW__: true });
      Object.assign(window, { __harness: { puzzles: {}, verdict: { isCorrect: true, score: 150 }, latencyMs: 50, submissions: [], verdictAt: null, room: r.room, demos: {}, demoDelayMs: 100 } });
      localStorage.setItem(r.key, "1");
    },
    { room: room(type, puzzle), key: ONBOARDING_KEY },
  );
  const page = await context.newPage();
  page.on("pageerror", (e) => failures.push(`${type}: page error ${e.message.split("\n")[0]}`));
  await page.goto(`${origin}/safe-area.html?mode=room`, { timeout: 120_000 });
  await page.locator(".round-intro").waitFor({ timeout: 60_000 });
  await page.evaluate(async () => {
    (window as unknown as W).__clock = await import(/* @vite-ignore */ "/src/lib/arcade/clock.ts" as string);
  });
  if (cpu > 1) await (await context.newCDPSession(page)).send("Emulation.setCPUThrottlingRate", { rate: cpu });
  return page;
}
/** The round's intro, `ago` ms in. */
const introAt = (page: Page, ago: number, type?: PuzzleType, puzzle?: PuzzleData) =>
  page.evaluate(
    ([ms, t, p]) => {
      const w = window as unknown as W;
      w.__harness.submissions.length = 0;
      w.__harness.calls = [];
      w.__harness.update((r) => {
        const d = r.duel;
        if (t && p) {
          d.round_order = Array(6).fill(t) as never;
          d.puzzles_public = Array(6).fill(p) as never;
          d.current_round = d.current_round === 1 ? 2 : 1;
        }
        d.phase = "intro";
        d.phase_started_at = d.round_started_at = new Date(Date.now() - ms).toISOString();
      });
    },
    [ago, type, puzzle] as const,
  );
const go = (page: Page, phase = "puzzle") =>
  page.evaluate((next) => {
    (window as unknown as W).__harness.update((r) => {
      r.duel.phase = next;
      r.duel.phase_started_at = r.duel.round_started_at = new Date(Date.now()).toISOString();
    });
    return performance.now();
  }, phase);
/** Notes the sim's tick as GO is put on the page, and anything sent before it. */
const watchGo = (page: Page) =>
  page.evaluate(() => {
    const w = window as unknown as W;
    w.__go = { tick: null, early: [] };
    // A tap or key that gets as far as the game's own screen (the held picture stops it at the window).
    const reached = (e: Event) => {
      const at = e.target as Element | null;
      if (w.__go.tick === null && at?.closest?.("[data-game-stage]") && !at.closest("[data-countdown-preview]")) w.__go.early.push(e.type);
    };
    for (const type of ["pointerdown", "touchstart", "click"]) document.addEventListener(type, reached, true);
    const see = new MutationObserver(() => {
      if (!document.querySelector("[data-go-release]")) return;
      see.disconnect();
      w.__go.tick = Math.round((1e6 - w.__clock.arcadeMsRemaining(1e6)) / (1000 / 60));
      w.__go.early.push(...w.__harness.submissions.map(() => "answer"));
    });
    see.observe(document.body, { childList: true });
  });

const waits: { type: string; ms: number }[] = [];
async function start(page: Page, type: PuzzleType, puzzle: PuzzleData) {
  await introAt(page, 25_000, type, puzzle);
  await page.waitForTimeout(500);
  await page.waitForSelector('[data-countdown-preview="done"]', { state: "attached", timeout: 2_500 }).catch(() => undefined);
  await introAt(page, 31_700);
  await page.waitForTimeout(700);
  await watchGo(page);
  await page.evaluate(() => void ((window as unknown as W).__flow.frames.length = 0));
  // The count ends about 600 ms from here; the server's step comes later still.
  await page.waitForTimeout(600 + STEP_LATE_MS);
  const early = await flowFrames(page);
  ok(!early.some((f) => f.go || f.play), `${type}: no GO and no play screen before the server's step`, printFlow(early));
  const at = await go(page);
  // Taps all the way through the change of screen.
  for (let i = 0; i < 3; i++) await page.touchscreen.tap(width / 2, height / 2);
  await page.waitForFunction(() => (window as unknown as W).__flow.frames.some((f) => f.go), undefined, { timeout: 15_000 }).catch(() => undefined);
  const frames = await flowFrames(page);
  const dump = printFlow(frames, Math.round(at));
  const first = frames.findIndex((f) => f.go);
  const shown = first < 0 ? null : frames[first]!;
  ok(shown && shown.play && shown.drawn && shown.takesInput && !shown.held, `${type}: GO's first frame has the game drawn and taking taps (${shown ? describe(shown) : "no GO"})`, dump);
  const gaps = frames.slice(0, Math.max(0, first)).filter((f) => (f.play && !f.drawn) || describe({ ...f, held: false }) === "(nothing)");
  ok(gaps.length === 0, `${type}: never an empty screen or arena before GO`, dump);
  const noted = await page.evaluate(() => (window as unknown as W).__go);
  if (usesArcadeClock(type)) ok(noted.tick === 0, `${type}: the sim stands at tick 0 on GO (${noted.tick})`);
  ok(noted.early.length === 0, `${type}: nothing tapped before GO is played or sent (${noted.early.join(" ")})`);
  if (shown) waits.push({ type, ms: Math.round(shown.at - at) });
  ok((await page.locator("[data-start-hold]").count()) === 0, `${type}: nothing is held over the game after GO`);
}

/** The rarer ways through, on one game. */
async function edges(page: Page, type: PuzzleType, puzzle: PuzzleData) {
  const note = () => page.evaluate(() => document.querySelector("[data-intro-count-note]")?.textContent ?? "");
  const digits = async () => (await flowFrames(page)).filter((f) => f.digit).map((f) => f.digit);
  const clear = () => page.evaluate(() => void ((window as unknown as W).__flow.frames.length = 0));
  await introAt(page, 25_000, type, puzzle);
  await page.waitForTimeout(300);
  await clear();
  await introAt(page, 31_200);
  await page.waitForTimeout(500);
  ok((await digits()).length === 0 && /Get ready/.test(await note()), `${type}: a phone that comes late to the count shows no part of it (${(await digits()).join()}, "${await note()}")`);
  await page.waitForTimeout(2_600);
  ok(/Connecting/.test(await note()), `${type}: a step that is very late says so ("${await note()}")`);
  // The full count: every number, then 1 until GO.
  await introAt(page, 25_000, type, puzzle);
  await page.waitForSelector('[data-countdown-preview="done"]', { state: "attached", timeout: 5_000 }).catch(() => undefined);
  await clear();
  await introAt(page, 30_000);
  await page.waitForTimeout(3_500);
  const frames = await flowFrames(page);
  ok([...new Set(frames.filter((f) => f.digit).map((f) => f.digit))].join() === "3,2,1" && frames.at(-1)?.digit === "1", `${type}: 3, 2, 1, and 1 stays while the round is on its way`, printFlow(frames));
  // The room moves on to something that is not a round: nothing stays over it.
  await go(page, "standings");
  await page.waitForSelector(".round-intro", { state: "detached", timeout: 5_000 }).catch(() => undefined);
  await page.waitForTimeout(100);
  ok((await page.locator("[data-start-hold], [data-go-release]").count()) === 0, `${type}: with no round to play, nothing is held and there is no GO`);
}

/** A match dealt with the fair-play rule (docs/rated/fair-play.md): the intro runs on the brief, the board lands at the 3-2-1. */
async function landing(page: Page, type: PuzzleType, puzzle: PuzzleData) {
  const { seed: _seed, ...rest } = puzzle as unknown as Record<string, unknown>;
  const brief = Object.fromEntries(Object.entries(rest).filter(([, v]) => typeof v !== "object"));
  await page.evaluate(
    ([b, t]) =>
      (window as unknown as W).__harness.update((r) => {
        Object.assign(r, { brief: b });
        r.duel.round_order = Array(6).fill(t) as never;
        r.duel.puzzles_public = [];
        r.duel.current_round = r.duel.current_round === 1 ? 2 : 1;
        r.duel.phase = "intro";
        r.duel.phase_started_at = r.duel.round_started_at = new Date(Date.now()).toISOString();
      }),
    [brief, type] as const,
  );
  await page.waitForTimeout(1_800);
  const ready = page.getByRole("button", { name: /ready/i }).first();
  ok((await page.locator(".round-intro").count()) === 1 && (await ready.isVisible().catch(() => false)), `${type}: a match's intro is up, with Ready, before its board is out`);
  await page.waitForTimeout(3_500);
  ok((await page.locator("[data-countdown-preview], [data-preview-still]").count()) === 0, `${type}: nothing is drawn from a brief`);
  // Everyone is ready: the count begins, and the board lands 400 ms into it.
  const clear = () => page.evaluate(() => void ((window as unknown as W).__flow.frames.length = 0));
  await clear();
  await introAt(page, 30_000);
  await page.waitForTimeout(400);
  await page.evaluate((p) => (window as unknown as W).__harness.update((r) => void (r.duel.puzzles_public = Array(6).fill(p))), puzzle);
  await page.waitForTimeout(2_800);
  await go(page);
  await page.waitForFunction(() => (window as unknown as W).__flow.frames.some((f) => f.go), undefined, { timeout: 15_000 }).catch(() => undefined);
  const frames = await flowFrames(page);
  const at = frames.findIndex((f) => f.go);
  ok([...new Set(frames.slice(0, at).filter((f) => f.digit).map((f) => f.digit))].join() === "3,2,1", `${type}: the count is whole while the board lands in it`, printFlow(frames));
  ok(at > 0 && frames[at]!.play && frames[at]!.drawn && frames[at]!.takesInput, `${type}: GO's first frame has the landed board drawn and taking taps`, printFlow(frames));
}

const server = await startSafeAreaServer({ cacheDir: `node_modules/.vite-room-go-${part}-${width}`, buildId: "room-go" });
const CHROMIUM = [process.env.PLAYWRIGHT_CHROMIUM, "/opt/pw-browsers/chromium", "/usr/bin/chromium"].find((p): p is string => Boolean(p && existsSync(p)));
const browser = await chromium.launch({ executablePath: CHROMIUM });
try {
  const queue = [...TYPES];
  const first = TYPES[0];
  if (first) {
    const page = await open(browser, server.origin, first, deal(first)); // warms the dev server
    await start(page, first, deal(first)).catch(() => undefined);
    await page.context().close();
    waits.length = 0;
    failures.length = passed = 0;
  }
  await Promise.all(
    Array.from({ length: Math.min(PAGES, queue.length) }, async () => {
      let page: Page | null = null;
      for (let type = queue.shift(); type; type = queue.shift()) {
        const puzzle = deal(type);
        page ??= await open(browser, server.origin, type, puzzle);
        await start(page, type, puzzle);
      }
      await page?.context().close();
    }),
  );
  if (first && part === 1) {
    const type = "maze" as PuzzleType;
    const page = await open(browser, server.origin, type, deal(type));
    await edges(page, type, deal(type));
    await page.context().close();
    for (const late of ["maze", "nonogram", "snake"] as PuzzleType[]) {
      const match = await open(browser, server.origin, late, deal(late));
      await landing(match, late, deal(late));
      await match.context().close();
    }
  }
} finally {
  await browser.close();
  await server.close();
}
const sorted = waits.map((w) => w.ms).sort((a, b) => a - b);
console.log(`the step's arrival to GO, ms, ${width}x${height} CPU ${cpu}x: median ${sorted[sorted.length >> 1]}, longest ${sorted.at(-1)} (${waits.find((w) => w.ms === sorted.at(-1))?.type})`);
if (process.argv.includes("--times")) console.log(waits.map((w) => `  ${w.type} ${w.ms}`).join("\n"));
console.log(`${failures.length ? "FAIL" : "PASS"} room-go-check: ${TYPES.length} games, ${passed} checks passed, ${failures.length} failed`);
process.exit(failures.length ? 1 : 0);
