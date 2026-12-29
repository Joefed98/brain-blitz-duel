/**
 * No frame shows the board at more than its faint level before GO (24 Dec 2026; Joe saw today's app flash the game at full
 * brightness just before the 3-2-1). The cause: practice's clock stood still while a deal loaded, so a quick start (Home's
 * Play, a game page's Play, Play again) drew its first frames from the old reading: the whole intro, its big picture of the
 * game included, until the next tick brought the 3-2-1. Fixed by the practice and countdown flow (introClock.ts): the
 * loading screen stays, as a still, until the count is drawn under it.
 *
 * Looks at the page on every animation frame AND after every change to it (so a picture that is up for less than a frame's
 * gap is seen too), at 375x667 and 390x844, on the app's own screens (scripts/safe-area-harness.tsx):
 *  - every way into a countdown: practice's quick start, Play again, practice's full intro running out, a room where everyone
 *    is Ready, and a solo run (the Daily, a challenge) after Ready;
 *  - every live game in a room, its picture drawn while the count is already running (the worst case).
 * What counts is what the player can see. While a still is held over the app (screenHold.ts) that is the still and nothing
 * under it, so the still itself is held to the same rules, and to being solid and filling the screen. Up to GO: the live
 * board is not to be seen, the intro's picture is not there once a count has begun (nor on the page at all, seen or not, on
 * a quick start), the board behind the count is at 10 % or less and at nothing before the count, the screen it is copied
 * from is at nothing, and nothing a game draws outside its own box (on the page's body) is there either.
 *
 *   bun scripts/countdown-frames-check.ts [--part=1/12] [--only=swerve,cups] [--ways] (the ways in only)
 */
import { existsSync } from "node:fs";
import { chromium, type Browser, type Page } from "playwright";

import { startSafeAreaServer } from "./safe-area-server";
import { DEVICE_INIT } from "./device-emulation";
import { dailyFixture } from "./daily-fixture";
import { ONBOARDING_KEY } from "../src/lib/onboarding";
import { isLiveType } from "../src/lib/duel/catalogue";
import { GAME_DISPLAY_NAMES } from "../src/lib/duel/gameNames";
import { generatePuzzle } from "../src/lib/duel/generate.server";
import { withSeededRandom } from "../src/lib/duel/random";
import { splitPuzzle } from "../src/lib/duel/secrets";
import { START_GIVE_UP_MS, START_HOLD_MAX_MS, START_HOLD_OWN_CLOCK_MS } from "../src/components/moments/startGate";
import { INTRO_COUNTDOWN_MS, INTRO_MS, type PuzzleData, type PuzzleType } from "../src/lib/duel/types";

const arg = (name: string) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const [part, parts] = (arg("part") ?? "1/1").split("/").map(Number) as [number, number];
const only = arg("only")?.split(",");
const SIZES = [[375, 667], [390, 844]] as const;
const FAINT = 0.1;
/** Two looks further apart than this: the page was stuck in between. */
const STUCK_MS = 100;
const LIVE = (Object.keys(GAME_DISPLAY_NAMES) as PuzzleType[]).filter(isLiveType);
const TYPES = process.argv.includes("--ways") ? [] : LIVE.filter((t, i) => (only ? only.includes(t) : i % parts === part - 1));
/** The ways in, on a sim and on a white board. */
const WAYS_GAMES: PuzzleType[] = ["swerve", "shikaku"];

const spans: string[] = [];
/** Boards seen before GO because this machine was stuck for longer than the still is held. */
const uncovered: string[] = [];
let passed = 0;
const failures: string[] = [];
const ok = (cond: unknown, msg: string) => {
  if (cond) passed++;
  else {
    failures.push(msg);
    console.log(`FAIL ${msg}`);
  }
};

interface Look {
  at: number;
  count: boolean;
  go: boolean;
  intro: number;
  /** The intro's picture is on the page, however faint (it fades in over 200 ms, so its first frame is at nothing). */
  introUp: boolean;
  live: number;
  still: number;
  drawing: number;
  /** What a game drew outside its own box: "tag.class strength". */
  loose: string;
  /** A still is held over the app, and whether it hides all of it (solid, at full strength, filling the screen). */
  held: boolean;
  solid: boolean;
}
interface W extends Window {
  __looks: Look[];
  __frames: number;
  __shift: number;
  __shiftPerf: number;
  /** The server's step into this round: the timer that makes it, and when it came. */
  __step: number;
  __opened: number;
  __harness: { room: { duel: Record<string, unknown> }; update: (f: (r: { duel: Record<string, unknown> }) => void) => void };
}

/** Runs in the page before the app: a clock that can be moved on, and the recorder. */
const RECORDER = (r: { key: string }) => {
  localStorage.setItem(r.key, "1");
  const w = window as unknown as W;
  w.__shift = 0;
  const real = Date.now.bind(Date);
  Date.now = () => real() + w.__shift;
  // Practice's intro runs on the page's own clock (introClock.ts), moved on by itself.
  w.__shiftPerf = 0;
  const realPerf = performance.now.bind(performance);
  performance.now = () => realPerf() + w.__shiftPerf;
  // A WebGL canvas reads back empty once its frame is on screen, so its draws are noted as they happen.
  const glDrawn = new WeakSet<object>();
  for (const Kind of [window.WebGLRenderingContext, window.WebGL2RenderingContext]) {
    const proto = Kind?.prototype as unknown as Record<string, ((...a: unknown[]) => unknown) | undefined> | undefined;
    for (const name of ["drawArrays", "drawElements", "drawArraysInstanced", "drawElementsInstanced"]) {
      const draw = proto?.[name];
      if (draw)
        proto![name] = function (this: { canvas: object }, ...a: unknown[]) {
          glDrawn.add(this.canvas);
          return draw.apply(this, a);
        };
    }
  }
  const probe = document.createElement("canvas");
  probe.width = probe.height = 12;
  const inked = (c: HTMLCanvasElement) => {
    if (glDrawn.has(c)) return true;
    const g = probe.getContext("2d", { willReadFrequently: true })!;
    g.clearRect(0, 0, 12, 12);
    if (c.width && c.height) g.drawImage(c, 0, 0, 12, 12);
    return g.getImageData(0, 0, 12, 12).data.some((v, i) => i % 4 === 3 && v > 0);
  };
  /** A board is on it: not still loading, and an arena has had its first frame. */
  const boardOn = (stage: Element) => {
    if (stage.querySelector("[data-game-loading]")) return false;
    const big = (stage.closest("[data-particle-shape]") ?? stage).querySelectorAll("canvas");
    const own = [...big].filter((c) => c.getBoundingClientRect().height > 60 && !c.closest("[data-countdown-preview]"));
    return !own.some((c) => stage.contains(c)) || own.some(inked);
  };
  w.__looks = [];
  w.__frames = 0;
  /** How strongly an element is drawn (0: not at all), its parents' strengths included. */
  const strength = (el: Element) => {
    const own = getComputedStyle(el);
    if (own.visibility === "hidden") return 0;
    let s = 1;
    for (let n: Element | null = el; n; n = n.parentElement) {
      const cs = getComputedStyle(n);
      if (cs.display === "none") return 0;
      s *= Number(cs.opacity);
    }
    return Math.round(s * 1000) / 1000;
  };
  let hold: Element | null = null;
  /** With a still held over the app, only what is in the still can be seen. */
  const inView = (el: Element) => !hold || hold.contains(el);
  const most = (els: Iterable<Element>) => Math.max(0, ...[...els].filter(inView).map(strength));
  const hides = (h: Element) => {
    const fills = (e: Element) => {
      const b = e.getBoundingClientRect();
      return b.left <= 0 && b.top <= 0 && b.right >= innerWidth && b.bottom >= innerHeight;
    };
    const solid = (e: Element) => /^(rgb\(|color\([^/]*\)$|oklch\([^/]*\)$|oklab\([^/]*\)$)/.test(getComputedStyle(e).backgroundColor);
    return fills(h) && [h, ...h.querySelectorAll("*")].some((e) => solid(e) && fills(e) && strength(e) === 1);
  };
  /** The strongest of a box and its canvases (a canvas may be visible inside a hidden box). */
  const boxAndCanvases = (sel: string) => [...document.querySelectorAll(sel)].filter((e) => e.childElementCount).flatMap((e) => [e, ...e.querySelectorAll("canvas, svg, img")]);
  const look = () => {
    if (!document.body) return;
    hold = document.querySelector("[data-start-hold]");
    const root = document.querySelector("[data-category], .round-intro, [data-game-stage]")?.closest("body > *");
    const loose = [...document.body.children]
      .filter((e) => e !== root && !/^(SCRIPT|STYLE|LINK|TEMPLATE|NOSCRIPT)$/.test(e.tagName) && !e.matches("[data-go-release], [data-start-hold]"))
      .filter(inView)
      .flatMap((e) => [e, ...e.querySelectorAll("canvas, svg, img, button, [data-game-arena]")])
      .filter((e) => {
        const b = e.getBoundingClientRect();
        // A bare wrapper draws nothing itself; what it holds is looked at on its own.
        const cs = getComputedStyle(e);
        const paints = /^(CANVAS|SVG|IMG|BUTTON)$/i.test(e.tagName) || cs.backgroundColor !== "rgba(0, 0, 0, 0)" || cs.backgroundImage !== "none" || cs.boxShadow !== "none";
        return paints && b.width > 1 && b.height > 1 && strength(e) > 0;
      })
      .map((e) => `${e.tagName.toLowerCase()}.${(e.getAttribute("class") ?? "").split(" ")[0]} ${strength(e)}`);
    w.__looks.push({
      at: Date.now(),
      // Not while the count is being drawn under the loading screen: it has not begun.
      count: [...document.querySelectorAll(".intro-countdown-number")].some((e) => inView(e) && !e.closest(".intro-count[data-held]")),
      go: !!document.querySelector("[data-go-release]"),
      intro: most(document.querySelectorAll("[data-intro-stage]")),
      introUp: !!document.querySelector("[data-intro-stage]"),
      live: [...document.querySelectorAll("[data-game-stage]")].filter((e) => !e.closest("[data-countdown-preview]") && !e.hasAttribute("data-last-game") && inView(e) && boardOn(e)).length,
      still: most(boxAndCanvases("[data-preview-still]")),
      drawing: most(boxAndCanvases("[data-preview-drawing]")),
      loose: loose.join(", "),
      held: !!hold,
      solid: !!hold && hides(hold),
    });
  };
  const frame = () => {
    w.__frames++;
    look();
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
  document.addEventListener("DOMContentLoaded", () => new MutationObserver(look).observe(document.body, { childList: true, subtree: true }));
};

/** Dealt once and before any page runs: a slow deal holds this process up, and it would miss what the page does meanwhile. */
const dealt = new Map<PuzzleType, PuzzleData>();
const deal = (type: PuzzleType) => {
  if (!dealt.has(type)) dealt.set(type, splitPuzzle(withSeededRandom(41, () => generatePuzzle(type))).pub as PuzzleData);
  return dealt.get(type)!;
};
const iso = (ms: number) => new Date(ms).toISOString();
function room(type: PuzzleType, puzzle: PuzzleData) {
  const now = Date.now();
  const player = (slot: number, name: string) => ({
    id: `p${slot}`, duel_id: "duel-frames", player_slot: slot, display_name: name, user_id: `u${slot}`, ready_round: 0, intro_ready_round: 0,
    muted_by_host: false, last_reaction_at: null, last_seen_at: iso(now), status: "active", joined_at: iso(now - 60_000),
  });
  return {
    duel: {
      id: "duel-frames", room_code: "SAFE", status: "in_progress", selected_categories: [], tournament_history: [], disbanded_at: null, host_user_id: "u1",
      max_players: 10, round_count: 6, round_order: Array(6).fill(type), no_maths: false, puzzles_public: Array(6).fill(puzzle), current_round: 1,
      phase: "intro", phase_started_at: iso(now), round_started_at: iso(now), next_duel_id: null, created_at: iso(now - 60_000),
    },
    players: [player(1, "Ali"), player(2, "Jo")],
    results: [],
  };
}

async function open(browser: Browser, size: readonly [number, number], mode: string, harness: Record<string, unknown>): Promise<Page> {
  const context = await browser.newContext({ viewport: { width: size[0], height: size[1] }, deviceScaleFactor: 1, hasTouch: true, isMobile: true });
  await context.addInitScript(DEVICE_INIT);
  await context.addInitScript(RECORDER, { key: ONBOARDING_KEY });
  await context.addInitScript((h) => {
    Object.assign(window, { __DUELZ_ALLOW_COUNTDOWN_PREVIEW__: true, __harness: { puzzles: {}, verdict: { isCorrect: true, score: 150 }, latencyMs: 50, submissions: [], verdictAt: null, demos: {}, demoDelayMs: 100, ...h } });
    // A room's intro starts as the page does, however long the page took to open.
    const r = (window as unknown as W).__harness.room as W["__harness"]["room"] | undefined;
    if (r) r.duel["phase_started_at"] = r.duel["round_started_at"] = new Date(Date.now()).toISOString();
  }, harness);
  const page = await context.newPage();
  page.on("pageerror", (e) => failures.push(`${mode}: page error ${e.message.split("\n")[0]}`));
  await page.goto(`${server.origin}/safe-area.html?mode=${mode}`, { timeout: 120_000 });
  return page;
}

/** Judges what was seen from the first look at or after `from` up to GO. */
function judge(name: string, looks: Look[], opts: { quick?: boolean; picture?: boolean } = {}) {
  const begun = looks.findIndex((l) => l.count);
  const goes = looks.findIndex((l) => l.go || l.live > 0);
  const line = (from = 0) => looks.slice(from, from + 30).map((l) => [`+${l.at - looks[0]!.at}`, l.introUp && "intro", l.count && "count", l.go && "GO", l.live && "live", l.held && "held"].filter(Boolean).join(" ")).join(", ");
  ok(begun >= 0 && goes > begun, `${name}: the count was seen, then GO${begun >= 0 && goes > begun ? "" : ` (${line()})`}`);
  if (begun < 0 || goes < 0) return;
  const before = looks.slice(0, goes);
  const counted = looks.slice(begun, goes);
  // The still over a board that isn't ready comes off after START_HOLD_MAX_MS by design, START_HOLD_OWN_CLOCK_MS in practice (startGate.ts). A machine stuck that
  // long can so show the board before GO, and one stuck for START_GIVE_UP_MS gets no GO at all: named in the output, and a
  // failure if either comes any sooner.
  const covered = looks.findIndex((l, i) => i > begun && i < goes && l.held);
  const waited = covered > 0 ? looks[goes]!.at - looks[covered - 1]!.at : 0;
  const goAfter = looks.slice(goes).find((l) => l.go);
  const gaveUp = !goAfter && covered > 0 && looks.at(-1)!.at - looks[covered - 1]!.at >= START_GIVE_UP_MS;
  const stuckOpen = !looks[goes]!.go && waited >= (name.includes("practice") ? START_HOLD_OWN_CLOCK_MS : START_HOLD_MAX_MS) && (!!goAfter || gaveUp);
  if (stuckOpen) uncovered.push(`${name}: the page was stuck, the still came off after ${waited} ms and ${goAfter ? `the board was there ${goAfter.at - looks[goes]!.at} ms before GO` : "there was no GO"}`);
  ok(looks[goes]!.go || stuckOpen, `${name}: the live board is never seen before GO${looks[goes]!.go ? "" : ` (${line(Math.max(0, goes - 15))})`}`);
  const thin = before.filter((l) => l.held && !l.solid).length;
  ok(thin === 0, `${name}: a still held over the app hides all of it (${thin} looks it did not)`);
  // The count itself: to the still that keeps its last number up until the board can be played, or to GO.
  const ends = looks.findIndex((l, i) => i > begun && (l.held || i === goes));
  // Less what this machine lost to stuck frames (the page looks at itself on every frame, so a stall is a gap between looks).
  let stuck = 0;
  for (let i = begun + 1; i <= ends; i++) stuck += Math.max(0, looks[i]!.at - looks[i - 1]!.at - STUCK_MS);
  const span = looks[ends]!.at - looks[begun]!.at - stuck;
  const introAfter = counted.filter((l) => l.intro > 0).length;
  ok(introAfter === 0, `${name}: the intro's picture of the game never shows once the count has begun (${introAfter} looks)`);
  if (opts.quick) {
    const flash = before.filter((l) => l.introUp);
    const most = Math.round(100 * Math.max(0, ...flash.map((l) => l.intro)));
    ok(flash.length === 0, `${name}: straight into the 3-2-1, never the intro's picture first (${flash.length} looks over ${flash.length ? flash.at(-1)!.at - flash[0]!.at : 0} ms, up to ${most} %)`);
  }
  ok(before.every((l) => l.still <= FAINT), `${name}: the board behind is never over 10 % (${Math.max(...before.map((l) => l.still))})`);
  ok(before.every((l) => l.count || l.still === 0), `${name}: nor there at all before the count (${Math.max(0, ...before.filter((l) => !l.count).map((l) => l.still))})`);
  ok(before.every((l) => l.drawing === 0), `${name}: the screen it is copied from is never seen (${Math.max(...before.map((l) => l.drawing))})`);
  // From the round's own screen on (its list or loading screen before it is not the game's).
  const opened = before.slice(Math.max(0, before.findIndex((l) => l.count || l.intro > 0)));
  const loose = [...new Set(opened.flatMap((l) => l.loose.split(", ").filter(Boolean)))];
  ok(loose.length === 0, `${name}: nothing of the game is drawn outside its box (${loose.join("; ")})`);
  if (opts.picture) ok(counted.some((l) => l.still === FAINT), `${name}: the faint board does show`);
  return span;
}
const looksOf = (page: Page) => page.evaluate(() => ({ looks: (window as unknown as W).__looks, frames: (window as unknown as W).__frames }));
/** GO, from the page's own record (its layer is up for less than a second). */
const seenGo = (page: Page, ms = 20_000) => page.waitForFunction(() => (window as unknown as W).__looks.some((l) => l.go), undefined, { timeout: ms });
const shift = (page: Page, ms: number) => page.evaluate((n) => ((window as unknown as W).__shift += n), ms);
let frames = 0;
let shown = 0;

/** The room's round intro, `ago` ms in; `ends` ms from now the server opens the round, as it does when the count is over. */
const intro = (page: Page, ago: number, ends?: number) =>
  page.evaluate(
    ([ms, end]) => {
      const w = window as unknown as W;
      const to = (phase: string, at: number) =>
        w.__harness.update((r) => Object.assign(r.duel, { phase, phase_started_at: new Date(at).toISOString(), round_started_at: new Date(at).toISOString() }));
      const now = Date.now();
      to("intro", now - ms);
      if (end !== undefined) window.setTimeout(() => to("puzzle", Date.now()), end);
      return now;
    },
    [ago, ends] as const,
  );

async function ways(browser: Browser, size: readonly [number, number], type: PuzzleType) {
  const at = `${size[0]}x${size[1]} ${type}`;
  const puzzle = deal(type);
  const run = async (name: string, page: Page, quick: boolean, picture: boolean) => {
    await page.waitForTimeout(250);
    const { looks } = await looksOf(page);
    const span = judge(`${at}, ${name}`, looks, { quick, picture });
    if (span !== undefined) {
      spans.push(`${at}, ${name}: ${span} ms from the first frame of the count to its end`);
      // A busy machine can draw the count's first frame late, so only the top is held to here; a room's GO is held to its clock above.
      ok(span < INTRO_COUNTDOWN_MS + 400, `${at}, ${name}: the count is no longer than it was (${span} ms)`);
    }
    await page.context().close();
  };
  await Promise.all([
    (async () => {
      // The page's clock has stood since it opened, as on a phone while a deal loads.
      const page = await open(browser, size, "practice", { puzzles: { [type]: puzzle }, search: { game: type, quick: "1" } });
      await seenGo(page, 60_000);
      await page.waitForTimeout(250);
      judge(`${at}, practice, quick start`, (await looksOf(page)).looks, { quick: true, picture: true });
      // The round's clock runs out, its answer is shown, and Play again starts the next one the same way.
      await shift(page, 30 * 60_000);
      const again = page.getByRole("button", { name: "Play again", exact: true }).first();
      // A puzzle's finish screen comes first, with its own Continue.
      await page.getByRole("button", { name: /^(Continue|Play again)$/ }).first().waitFor({ timeout: 30_000 });
      const on = page.getByRole("button", { name: "Continue", exact: true });
      if (await on.count()) await on.first().click();
      await again.waitFor({ timeout: 30_000 });
      await page.evaluate(() => ((window as unknown as W).__looks = []));
      await again.click();
      await seenGo(page, 30_000);
      await run("practice, Play again", page, true, true);
    })(),
    (async () => {
      const page = await open(browser, size, "practice", { puzzles: { [type]: puzzle }, search: { game: type } });
      await page.locator("[data-intro-stage]").waitFor({ timeout: 60_000 });
      // The intro's clock starts once the loading screen's still is off it.
      await page.waitForSelector("[data-start-hold]", { state: "detached" });
      // The intro is up long enough for the board's picture to be taken; only the wait after that is skipped.
      await page.waitForSelector('[data-countdown-preview="done"]', { state: "attached", timeout: 20_000 });
      await page.evaluate((n) => ((window as unknown as W).__shiftPerf += n), INTRO_MS - INTRO_COUNTDOWN_MS - 3_000);
      await shift(page, INTRO_MS - INTRO_COUNTDOWN_MS - 3_000);
      await seenGo(page);
      await run("practice, the intro runs out", page, false, true);
    })(),
    (async () => {
      const page = await open(browser, size, "room", { room: room(type, puzzle) });
      await page.locator(".round-intro").waitFor({ timeout: 60_000 });
      await intro(page, 0); // a slow machine can open the page after the intro has run out: begin it again
      await page.locator("[data-intro-stage]").waitFor({ timeout: 60_000 });
      await page.waitForSelector("[data-go-release]", { state: "detached" });
      await page.waitForTimeout(400);
      await page.evaluate(() => ((window as unknown as W).__looks = []));
      const began = await intro(page, INTRO_MS - INTRO_COUNTDOWN_MS, INTRO_COUNTDOWN_MS);
      await seenGo(page);
      const go = await page.evaluate(() => (window as unknown as W).__looks.find((l) => l.go)?.at ?? 0);
      ok(go - began >= INTRO_COUNTDOWN_MS - 20, `${at}, a room: GO is not a moment early on the room's clock (${go - began} ms after Ready)`);
      await run("a room, everyone Ready", page, false, true);
    })(),
  ]);
}

/** A solo run (the Daily): its intro waits for Ready; its puzzle reaches the phone only at GO, so there is no board behind. */
async function solo(browser: Browser, size: readonly [number, number]) {
  const { before } = dailyFixture();
  const view = { ...before.view, finished: false, total: 0, closesAt: Date.now() + 3_600_000, rounds: before.view.rounds.map((r) => ({ ...r, startedAt: null, score: null })) };
  const type = view.rounds[0]!.type as PuzzleType;
  const name = `${size[0]}x${size[1]} ${type}, a solo run after Ready`;
  const page = await open(browser, size, "daily", { daily: { ...before, view }, puzzles: Object.fromEntries(before.reveals.map((r) => [(r as { puzzle: PuzzleData }).puzzle.type, (r as { puzzle: PuzzleData }).puzzle])) });
  await page.getByRole("button", { name: /play/i }).first().click({ timeout: 60_000 });
  await page.locator("[data-intro-stage]").waitFor({ timeout: 60_000 });
  await page.waitForTimeout(500);
  await page.getByRole("button", { name: "Ready", exact: true }).click();
  await seenGo(page);
  await page.waitForTimeout(250);
  judge(name, (await looksOf(page)).looks);
  await page.context().close();
}

/** Every live game, its picture drawn while the count already runs (everyone Ready at once): one room page, game after game. */
async function games(browser: Browser, size: readonly [number, number], queue: PuzzleType[]) {
  let page: Page | null = null;
  for (let type = queue.shift(); type; type = queue.shift()) {
    const puzzle = deal(type);
    if (!page) {
      page = await open(browser, size, "room", { room: room(type, puzzle) });
      await page.locator(".round-intro").waitFor({ timeout: 60_000 });
      // On a busy machine the page's own intro can have run out while it loaded, and leaving it lets its GO off: begin it
      // again and let that GO go, or it is taken for the first game's.
      await intro(page, 0);
      await page.locator("[data-intro-stage]").waitFor({ timeout: 60_000 });
      await page.waitForTimeout(100);
    }
    await page.waitForSelector("[data-go-release]", { state: "detached" });
    await page.evaluate(
      ([t, p, ms, ends]) => {
        const w = window as unknown as W;
        // The game just finished stays up until the page draws the new round: that board is not this round's.
        document.querySelectorAll("[data-game-stage]").forEach((e) => e.setAttribute("data-last-game", ""));
        w.__harness.update((r) => {
          const at = new Date(Date.now() - ms).toISOString();
          Object.assign(r.duel, { round_order: Array(6).fill(t), puzzles_public: Array(6).fill(p), current_round: r.duel["current_round"] === 1 ? 2 : 1, phase: "intro", phase_started_at: at, round_started_at: at });
        });
        w.__looks = [];
        w.__frames = 0;
        w.__opened = Infinity;
        clearTimeout(w.__step);
        // The server opens the round when the count is over. GO waits for its board.
        w.__step = window.setTimeout(() => {
          w.__opened = Date.now();
          const at = new Date(w.__opened).toISOString();
          w.__harness.update((r) => Object.assign(r.duel, { phase: "puzzle", phase_started_at: at, round_started_at: at }));
        }, ends);
      },
      [type, puzzle, INTRO_MS - INTRO_COUNTDOWN_MS, INTRO_COUNTDOWN_MS] as const,
    );
    // This round's own GO, never a slow last one's. Judged below, by name. A long wait on purpose: a 3D board's first frames
    // hold a page up for seconds where there is no graphics chip.
    await page.waitForFunction(() => (window as unknown as W).__looks.some((l) => l.go && l.at >= (window as unknown as W).__opened), undefined, { timeout: 40_000 }).catch(() => undefined);
    const live = await page.waitForFunction(() => (window as unknown as W).__looks.some((l) => l.live > 0), undefined, { timeout: 40_000 }).then(() => true, () => false);
    ok(live, `${size[0]}x${size[1]} ${type}: the live board comes after GO`);
    const { looks, frames: n } = await looksOf(page);
    judge(`${size[0]}x${size[1]} ${type}`, looks);
    if (looks.some((l) => l.still > 0)) shown++;
    frames += n;
  }
  await page?.context().close();
}

const server = await startSafeAreaServer({ cacheDir: `node_modules/.vite-countdown-frames-${part}`, buildId: "countdown-frames" });
const CHROMIUM = [process.env.PLAYWRIGHT_CHROMIUM, "/opt/pw-browsers/chromium", "/usr/bin/chromium"].find((p): p is string => Boolean(p && existsSync(p)));
const browser = await chromium.launch({ executablePath: CHROMIUM });
try {
  for (const type of [...WAYS_GAMES, ...TYPES]) deal(type);
  // Warms the dev server: the screens' own code, one page.
  const warm = await open(browser, SIZES[0], "practice", { puzzles: { swerve: deal("swerve") }, search: { game: "swerve", quick: "1" } });
  await seenGo(warm, 90_000);
  await warm.context().close();
  // The ways in are shared out over the parts too; one set of three pages at a time, so the frames stay close together.
  const jobs = [...WAYS_GAMES.flatMap((type) => SIZES.map((size) => () => ways(browser, size, type))), () => Promise.all(SIZES.map((size) => solo(browser, size)))];
  for (const [i, job] of jobs.entries()) if (!only && i % parts === part - 1) await job();
  for (const s of spans) console.log(`  ${s}`);
  // One page a size: more at once and the 3D games stall each other for longer than the still is held.
  await Promise.all(SIZES.map((size) => games(browser, size, [...TYPES])));
} finally {
  await browser.close();
  await server.close();
}
for (const u of uncovered) console.log(`  ${u}`);
console.log(`${failures.length ? "FAIL" : "PASS"} countdown-frames-check: ${TYPES.length} games at ${SIZES.length} sizes (${frames} frames, the faint board shown in ${shown} of ${TYPES.length * SIZES.length} counts), ${passed} checks passed, ${failures.length} failed`);
if (failures.length) console.log([...new Set(failures)].join("\n"));
process.exit(failures.length ? 1 : 0);
