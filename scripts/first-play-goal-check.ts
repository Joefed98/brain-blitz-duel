/**
 * first-play-goal-check (2 Jan 2027, Joe: "say the goal before the clock"; src/lib/games/met.ts, docs/first-play-goal-jan2/README.md):
 * the app's own practice and room screens (scripts/safe-area-harness.tsx) in Chromium, at 375x667 and 390x844.
 *
 *  1. The first time a game is played, Play (the quick start) opens on its intro: its name, its goal, how it is played and what
 *     scores, all in view above Ready, no word cut. No clock runs: minutes later it is still there, with no auto-start, and no
 *     round has started. Ready then counts 3-2-1 and the board comes after it.
 *  2. From then on Play goes straight to the 3-2-1. Back from the intro leaves the game unmet, and it is shown again.
 *  3. A game finished here before this was kept goes straight to the 3-2-1.
 *  4. The game's page: Play shows the intro the first time; once met, How to play has "Play from the intro", which shows it again.
 *  5. A room: a game met for the first time and one met before have the same intro for the same time, the count starting on the
 *     room's own clock; the game is met once the count begins, so Practice goes straight in after it.
 *  6. An automated browser that doesn't ask for it (every other check) keeps the quick start.
 *
 *   bun scripts/first-play-goal-check.ts [--shots=<dir> --games=a,b] (pictures of the first play of these games, and nothing else)
 */
import { existsSync, mkdirSync } from "node:fs";
import { chromium, type Browser, type Page } from "playwright";

import { DEVICE_INIT } from "./device-emulation";
import { startSafeAreaServer } from "./safe-area-server";
import { generatePuzzle } from "../src/lib/duel/generate.server";
import { GAME_DISPLAY_NAMES } from "../src/lib/duel/gameNames";
import { INTRO_SHORT, PUZZLE_INSTRUCTIONS } from "../src/lib/duel/instructions";
import { withSeededRandom } from "../src/lib/duel/random";
import { splitPuzzle } from "../src/lib/duel/secrets";
import { INTRO_COUNTDOWN_MS, INTRO_MS, type PuzzleData, type PuzzleType } from "../src/lib/duel/types";
import { ONBOARDING_KEY } from "../src/lib/onboarding";

const arg = (name: string) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const MET_KEY = "duelz-games-met:v1";
const SIZES = [[375, 667], [390, 844]] as const;
const PUZZLE: PuzzleType = "flow";
const ARCADE: PuzzleType = "hitme";

let passed = 0;
const failures: string[] = [];
const ok = (cond: unknown, line: string) => {
  if (cond) passed++;
  else {
    failures.push(line);
    console.log(`FAIL ${line}`);
  }
};

const dealt = new Map<PuzzleType, PuzzleData>();
const deal = (type: PuzzleType) => {
  if (!dealt.has(type)) dealt.set(type, splitPuzzle(withSeededRandom(41, () => generatePuzzle(type))).pub as PuzzleData);
  return dealt.get(type)!;
};
const iso = (ms: number) => new Date(ms).toISOString();
function room(type: PuzzleType) {
  const now = Date.now();
  const player = (slot: number, name: string) => ({
    id: `p${slot}`, duel_id: "duel-goal", player_slot: slot, display_name: name, user_id: `u${slot}`, ready_round: 0, intro_ready_round: 0,
    muted_by_host: false, last_reaction_at: null, last_seen_at: iso(now), status: "active", joined_at: iso(now - 60_000),
  });
  return {
    duel: {
      id: "duel-goal", room_code: "SAFE", status: "in_progress", selected_categories: [], tournament_history: [], disbanded_at: null, host_user_id: "u1",
      max_players: 10, round_count: 6, round_order: Array(6).fill(type), no_maths: false, puzzles_public: Array(6).fill(deal(type)), current_round: 1,
      phase: "intro", phase_started_at: iso(now), round_started_at: iso(now), next_duel_id: null, created_at: iso(now - 60_000),
    },
    players: [player(1, "Ali"), player(2, "Jo")],
    results: [],
  };
}

interface W extends Window {
  __shift: number;
  __seen: { intro: boolean; count: number; stage: number };
  __harness: { room: { duel: Record<string, unknown> }; update: (f: (r: { duel: Record<string, unknown> }) => void) => void };
}
interface Opened {
  size: readonly [number, number];
  mode?: string;
  harness: Record<string, unknown>;
  store?: Record<string, string>;
  /** This check's own switch; false: as every other automated browser. */
  asks?: boolean;
  scale?: number;
}

const server = await startSafeAreaServer({ cacheDir: "node_modules/.vite-first-play-goal", buildId: "first-play-goal" });
const CHROMIUM = [process.env["PLAYWRIGHT_CHROMIUM"], "/opt/pw-browsers/chromium", "/usr/bin/chromium"].find((p): p is string => Boolean(p && existsSync(p)));
const browser: Browser = await chromium.launch({ executablePath: CHROMIUM! });

async function open({ size, mode = "practice", harness, store = {}, asks = true, scale = 1 }: Opened): Promise<Page> {
  const context = await browser.newContext({ viewport: { width: size[0], height: size[1] }, deviceScaleFactor: scale, hasTouch: true, isMobile: true });
  await context.addInitScript(DEVICE_INIT);
  await context.addInitScript(
    (o) => {
      const w = window as unknown as W;
      // Once a context: a reload keeps what the first visit left.
      if (!localStorage.getItem("first-play-goal-check")) for (const [k, v] of Object.entries(o.store)) localStorage.setItem(k, v);
      localStorage.setItem("first-play-goal-check", "1");
      // A clock that can be moved on.
      w.__shift = 0;
      const date = Date.now.bind(Date);
      const perf = performance.now.bind(performance);
      Date.now = () => date() + w.__shift;
      performance.now = () => perf() + w.__shift;
      w.__seen = { intro: false, count: 0, stage: 0 };
      new MutationObserver(() => {
        const s = w.__seen;
        if (document.querySelector("[data-intro-stage]")) s.intro = true;
        if (!s.count && document.querySelector(".intro-count:not([data-held])")) s.count = date();
        if (!s.stage && [...document.querySelectorAll("[data-game-stage]")].some((e) => !e.closest("[data-countdown-preview], [data-start-hold]"))) s.stage = date();
      }).observe(document, { childList: true, subtree: true, attributes: true });
      Object.assign(window, { ...(o.asks ? { __DUELZ_FIRST_PLAY__: true } : {}), __harness: { puzzles: {}, verdict: { isCorrect: true, score: 150 }, latencyMs: 50, submissions: [], verdictAt: null, demos: {}, demoDelayMs: 100, ...o.harness } });
      const r = w.__harness.room as W["__harness"]["room"] | undefined;
      if (r) r.duel["phase_started_at"] = r.duel["round_started_at"] = new Date(Date.now()).toISOString();
    },
    { store: { [ONBOARDING_KEY]: "1", ...store }, asks, harness },
  );
  const page = await context.newPage();
  page.on("pageerror", (e) => failures.push(`page error: ${e.message.split("\n")[0]}`));
  await page.goto(`${server.origin}/safe-area.html?mode=${mode}`, { timeout: 120_000 });
  return page;
}
const play = (type: PuzzleType) => ({ puzzles: { [type]: deal(type) }, search: { game: type, quick: "1" } });
const seen = (page: Page) => page.evaluate(() => (window as unknown as W).__seen);
const intro = async (page: Page) => {
  await page.locator("[data-intro-stage]").waitFor({ timeout: 60_000 });
  await page.waitForSelector("[data-start-hold]", { state: "detached" });
};
const ready = (page: Page) => page.getByRole("button", { name: "Ready", exact: true });
const began = (page: Page) => page.waitForFunction(() => (window as unknown as W).__seen.stage > 0, undefined, { timeout: 40_000 });
const met = (page: Page) => page.evaluate((k) => JSON.parse(localStorage.getItem(k) ?? "[]") as string[], MET_KEY);

/** What the intro says, and whether all of it can be read. */
const words = (page: Page) =>
  page.evaluate(() => {
    const at = (sel: string) => document.querySelector<HTMLElement>(`.round-intro ${sel}`);
    const button = [...document.querySelectorAll<HTMLElement>(".round-intro button")].find((b) => b.textContent?.trim() === "Ready")!.getBoundingClientRect();
    const parts = [".round-intro-title", ".intro-goal-short", ".intro-how-short", ".intro-score-short", ".score-row-chips"].map((sel) => {
      const el = at(sel);
      const box = el?.getBoundingClientRect();
      const cs = el ? getComputedStyle(el) : null;
      return {
        sel,
        text: el?.textContent?.trim() ?? "",
        inView: !!box && box.top >= 0 && box.left >= 0 && box.right <= innerWidth + 0.5 && box.bottom <= button.top + 0.5,
        whole: !!el && cs!.textOverflow !== "ellipsis" && el.scrollWidth <= el.clientWidth + 1 && !el.textContent!.includes("…"),
        size: cs ? parseFloat(cs.fontSize) : 0,
      };
    });
    return { parts, ready: button.bottom <= innerHeight && button.height >= 44, ring: document.querySelector("[data-auto-start]") !== null };
  });

const shots = arg("shots");
if (shots) {
  mkdirSync(shots, { recursive: true });
  for (const type of (arg("games") ?? PUZZLE).split(",") as PuzzleType[])
    for (const size of SIZES) {
      const page = await open({ size, harness: play(type), scale: 2 });
      await intro(page);
      await page.waitForTimeout(1500);
      await page.screenshot({ path: `${shots}/${type}-${size[0]}.png` });
      await page.context().close();
      console.log(`${type} ${size.join("x")}`);
    }
  const how = await open({ size: SIZES[0], harness: { puzzles: { [PUZZLE]: deal(PUZZLE) }, search: { page: PUZZLE } }, store: { [MET_KEY]: JSON.stringify([PUZZLE]) }, scale: 2 });
  await how.locator("[data-game-page-how]").click({ timeout: 60_000 });
  await how.locator("[data-game-page-intro]").waitFor();
  await how.waitForTimeout(1000);
  await how.screenshot({ path: `${shots}/see-it-again-375x667.png` });
  await browser.close();
  await server.close();
  process.exit(0);
}

async function firstPlay(size: readonly [number, number], type: PuzzleType) {
  const tag = `${size.join("x")} ${GAME_DISPLAY_NAMES[type]}`;
  const page = await open({ size, harness: play(type) });
  await intro(page);
  const said = await words(page);
  const text = (sel: string) => said.parts.find((p) => p.sel === sel)!.text;
  ok(text(".round-intro-title") === GAME_DISPLAY_NAMES[type], `${tag}: the intro names it (${text(".round-intro-title")})`);
  ok(text(".intro-goal-short") === (INTRO_SHORT[type]?.goal ?? PUZZLE_INSTRUCTIONS[type].goal), `${tag}: says its goal (${text(".intro-goal-short")})`);
  ok(text(".intro-how-short") === INTRO_SHORT[type]?.how, `${tag}: and how it is played (${text(".intro-how-short")})`);
  ok(/^Up to 200 points$/.test(text(".intro-score-short")) && /\d/.test(text(".score-row-chips")), `${tag}: and what scores (${text(".score-row-chips")})`);
  for (const p of said.parts) ok(p.inView && p.whole && p.size >= 10, `${tag}: ${p.sel} is whole and above Ready (${JSON.stringify(p)})`);
  ok(said.ready && !said.ring, `${tag}: Ready is on the screen, with no auto-start`);

  // Ten minutes of reading.
  for (let i = 0; i < 10; i++) {
    await page.evaluate(() => ((window as unknown as W).__shift += 60_000));
    await page.waitForTimeout(150);
  }
  const waited = await seen(page);
  ok(waited.count === 0 && waited.stage === 0 && (await ready(page).isVisible()), `${tag}: ten minutes on, no count and no round has started`);
  ok((await met(page)).length === 0, `${tag}: not met by reading alone`);

  await ready(page).click();
  await began(page);
  const after = await seen(page);
  ok(after.count > 0 && after.stage - after.count >= INTRO_COUNTDOWN_MS - 250, `${tag}: Ready counts 3-2-1, then the board (${after.stage - after.count} ms)`);
  ok((await met(page)).join() === type, `${tag}: met once it has started`);
  // And its next Play.
  await page.reload();
  await began(page);
  const next = await seen(page);
  ok(!next.intro && next.count > 0, `${tag}: the next Play goes straight to the 3-2-1`);
  await page.context().close();
}

async function backAndEarlier(size: readonly [number, number]) {
  const page = await open({ size, harness: play(PUZZLE) });
  await intro(page);
  await page.getByRole("button", { name: "Back", exact: true }).click();
  await page.locator(".round-intro").waitFor({ state: "detached" });
  ok((await met(page)).length === 0, "Back from the intro leaves the game unmet");
  await page.reload();
  await intro(page);
  ok((await seen(page)).count === 0, "so its next Play shows the goal again");
  await page.context().close();

  const old = await open({ size, harness: play(PUZZLE), store: { "duelz-practice-ended:v1": JSON.stringify({ [PUZZLE]: 1 }) } });
  await began(old);
  ok(!(await seen(old)).intro, "a game finished here before this was kept goes straight to the 3-2-1");
  await old.context().close();

  const robot = await open({ size, harness: play(PUZZLE), asks: false });
  await began(robot);
  ok(!(await seen(robot)).intro, "an automated browser that doesn't ask for it keeps the quick start");
  await robot.context().close();
}

async function gamePage(size: readonly [number, number]) {
  const harness = { puzzles: { [PUZZLE]: deal(PUZZLE) }, search: { page: PUZZLE } };
  const page = await open({ size, harness });
  const press = page.locator(`[data-game-page-play="${PUZZLE}"]`);
  await page.locator("[data-game-page-how]").click({ timeout: 60_000 });
  await page.locator("[data-help-sheet]").waitFor();
  ok((await page.locator("[data-game-page-intro]").count()) === 0, "How to play offers no second look at a game not met yet");
  await page.locator("[data-help-close]").click();
  await press.click();
  await intro(page);
  ok((await seen(page)).count === 0, "the game page's Play shows the goal the first time");
  await page.context().close();

  const again = await open({ size, harness, store: { [MET_KEY]: JSON.stringify([PUZZLE]) } });
  await again.locator("[data-game-page-how]").click({ timeout: 60_000 });
  const look = again.locator("[data-game-page-intro]");
  await look.waitFor();
  const box = (await look.boundingBox())!;
  ok(box.height >= 44 && box.y >= 0 && box.y + box.height <= size[1], `${size.join("x")}: How to play has "${(await look.textContent())?.trim()}", on the screen`);
  await look.click();
  await intro(again);
  ok((await seen(again)).count === 0 && !(await words(again)).ring, "it shows the intro again, waiting for Ready");
  await ready(again).click();
  await began(again);
  ok((await seen(again)).count > 0, "and then counts 3-2-1");
  await again.context().close();
}

async function aRoom(size: readonly [number, number], before: string[]) {
  const tag = `a room, ${before.length ? "a game met before" : "a first meeting"}`;
  const page = await open({ size, mode: "room", harness: { room: room(PUZZLE) }, store: { [MET_KEY]: JSON.stringify(before) } });
  await intro(page);
  const at = (ago: number) =>
    page.evaluate((ms) => {
      const w = window as unknown as W;
      const when = new Date(Date.now() - ms).toISOString();
      w.__harness.update((r) => Object.assign(r.duel, { phase: "intro", phase_started_at: when, round_started_at: when }));
    }, ago);
  await at(0);
  const said = await words(page);
  ok(said.parts.every((p) => p.inView && p.whole), `${tag}: the whole intro is in view`);
  ok(said.ring, `${tag}: it starts by itself, on the room's clock`);
  // A second before the count is due: still the intro; the count comes when the room's clock says, whoever has met the game.
  const begins = Date.now();
  await at(INTRO_MS - INTRO_COUNTDOWN_MS - 1_500);
  await page.waitForTimeout(300);
  ok((await seen(page)).count === 0 && (await met(page)).join() === before.join(), `${tag}: no count before its time`);
  await page.waitForFunction(() => (window as unknown as W).__seen.count > 0, undefined, { timeout: 10_000 });
  const late = (await seen(page)).count - begins - 1_500;
  ok(late > -250 && late < 2_000, `${tag}: the count starts on the room's clock (${late} ms from it)`);
  await page.waitForFunction(([k, t]) => (localStorage.getItem(k!) ?? "").includes(t!), [MET_KEY, PUZZLE] as const, { timeout: 5_000 }).catch(() => undefined);
  ok((await met(page)).join() === PUZZLE, `${tag}: met once the count began`);
  await page.context().close();
}

try {
  deal(PUZZLE);
  deal(ARCADE);
  // Warms the dev server.
  const warm = await open({ size: SIZES[0], harness: play(PUZZLE), asks: false });
  await began(warm);
  await warm.context().close();
  const [small, large] = SIZES;
  await Promise.all([firstPlay(small, PUZZLE), firstPlay(large, ARCADE)]);
  await Promise.all([firstPlay(small, ARCADE), firstPlay(large, PUZZLE)]);
  await Promise.all([backAndEarlier(small), gamePage(small)]);
  await Promise.all([gamePage(large), aRoom(small, [])]);
  await aRoom(large, [PUZZLE]);
} catch (e) {
  failures.push(`stopped: ${e instanceof Error ? e.message.split("\n")[0] : String(e)}`);
} finally {
  await browser.close();
  await server.close();
}
if (failures.length) {
  console.log(`FAIL first-play-goal-check: ${failures.length} failed, ${passed} passed\n${failures.join("\n")}`);
  process.exit(1);
}
console.log(`PASS first-play-goal-check: ${passed} checks`);
process.exit(0);
