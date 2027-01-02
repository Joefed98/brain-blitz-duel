/** The browser behind live-race-screen-check and the races' sheets and clips (live-race-harness.tsx). Not a check. */
import type { Browser, BrowserContext, Page } from "playwright";
import { encodeInputEvents } from "../src/lib/arcade/engine";
import type { PuzzleData } from "../src/lib/duel/types";
import { dealOneLive } from "../src/lib/live/match/deal.server";
import { liveRulesOf } from "../src/lib/live/match/rules";
import { crowdFieldOf } from "../src/lib/live/crowd/round";
import { raceFixture, raceRecordOf, raceRowsOf, type RaceFixture } from "./live-race-kit";
import type { RaceScene } from "./live-race-harness";
import type { RaceTvScene } from "./live-race-tv-harness";
import type { TvView } from "../src/lib/tv/tv";
import { buildTvView } from "../src/lib/tv/tv.server";
import { startBench } from "./live-rally-bench";
import { liveRacesPlugin } from "./live-races/plugin";
import { openThemeScreen, room } from "./theme-screens";

export const startRaceBench = () => startBench("live-race-harness.tsx", [liveRacesPlugin("all")]);

/**
 * The page's own clock at a fraction of its speed, for a picture or a check on a machine with no graphics card: a frame then
 * lasts a few ticks, as on a phone, not a dozen, and a recorded thumb lands on its own tick. The app's code doesn't know.
 */
export const slowClock = (by: number): string => `(() => {
  let by = ${by};
  const D = Date, now = D.now.bind(D), pnow = performance.now.bind(performance);
  let at = pnow(), d = now(), p = at;
  // However long the page is held up, its own time moves by a few ticks at most: a stall here must not make a thumb late.
  const move = () => { const t = pnow(), by1 = Math.min((t - at) / by, 50); d += by1; p += by1; at = t; };
  const date = () => (move(), Math.round(d)), perf = () => (move(), p);
  // Another speed from here on: over 1 is slower, under it quicker.
  window.__pace = (n) => { move(); by = n; for (const k of waits.keys()) { ct(waits.get(k).h); arm(k); } };
  window.Date = class extends D { constructor(...a) { if (a.length) super(...a); else super(date()); } static now() { return date(); } };
  performance.now = perf;
  const raf = window.requestAnimationFrame.bind(window), st = window.setTimeout.bind(window), ci = window.clearInterval.bind(window), ct = window.clearTimeout.bind(window);
  window.requestAnimationFrame = (f) => raf(() => f(perf()));
  // What is waited for is due at a moment of the page's clock, so another speed moves it with everything else.
  const waits = new Map();
  let id = 1e9;
  const arm = (k) => { const w = waits.get(k); w.h = st(() => { if (w.due - perf() > 1) return arm(k); if (w.every === null) waits.delete(k); else { w.due = perf() + w.every; arm(k); } w.f(); }, Math.max(0, w.due - perf()) * by); };
  const wait = (f, ms, every) => { const k = ++id; waits.set(k, { f, due: perf() + ms, every, h: 0 }); arm(k); return k; };
  window.setTimeout = (f, ms, ...a) => wait(() => f(...a), ms || 0, null);
  window.setInterval = (f, ms, ...a) => wait(() => f(...a), ms || 0, ms || 0);
  window.clearInterval = window.clearTimeout = (k) => { const w = waits.get(k); if (w) { ct(w.h); waits.delete(k); } else { ct(k); ci(k); } };
})()`;
/** Hurries a page with that clock to a tick of its race, then goes on at `by`. `quick` is the speed on the way: a phone's own thumbs need near its own. */
export async function paceTo(page: Page, bench: "__race" | "__raceTv", tick: number, by: number, quick: number, timeout = 240_000): Promise<void> {
  const until = (n: number) => page.waitForFunction(([b, t]) => (window as unknown as Record<string, { tick: number }>)[b as string]!.tick >= (t as number), [bench, n] as const, { timeout, polling: 20 });
  if (tick > 240 && quick !== by) {
    await page.evaluate((n) => (window as unknown as { __pace(n: number): void }).__pace(n), quick);
    await until(tick - 120);
    await page.evaluate((n) => (window as unknown as { __pace(n: number): void }).__pace(n), by);
  }
  await until(tick);
}

const NAMES = ["Joe", "Marlowe", "Ines", "Tobias", "Wren", "Kofi", "Sunniva", "Bartholomew", "Ayo", "Petra", "Lucian", "Mei", "Rafferty", "Zuzanna", "Oskar", "Philippa"];
/** Colours as a room deals them, and cards for a few. */
const look = (avatarId: string, colour: number, frame: string) => ({ avatarId, colour, gem: null, cardArt: "card-art.joulz-navy", frame, nameColour: null, badges: [], title: "rookie" });
const CARDS = { cards: { p1: { card: look("captain-joulz", 7, "frame.plain"), playerNumber: 42, tier: null }, p2: { card: look("flightpath", 16, "frame.diamond"), playerNumber: 44, tier: null } }, hiddenOutside: [] };
const WHEEL = [7, 2, 4, 8, 0, 3, 10, 1, 6, 14, 16, 19, 22, 23, 17, 9];

export interface RaceShot extends Partial<Omit<RaceScene, "game" | "rev" | "seed" | "setup" | "runs">> {
  type: string;
  /** Which of the fixture's runs each seat plays, this phone first; null for a seat that never comes. */
  who: (number | null)[];
  names?: string[];
  /** Straight to the result: these runs, raced out. */
  straight?: boolean;
}
/** The round's puzzle as the deal stamps it, when every phone in the room has said it can. */
export function liveRacePuzzle({ solo, puzzle }: RaceFixture, seats: number): PuzzleData {
  const key = `${solo.id}@${solo.rev}`;
  return dealOneLive(puzzle, Array.from({ length: seats }, () => [key]), { field: false, crowd: true, stages: [key] });
}

export async function openRace(browser: Browser, origin: string, shot: RaceShot, size: { w: number; h: number; scale?: number; reducedMotion?: boolean }, first?: string): Promise<{ context: BrowserContext; page: Page; errors: string[] }> {
  const fixture = raceFixture(shot.type);
  const live = liveRacePuzzle(fixture, shot.who.length);
  const { type: _type, who, names = NAMES, straight, ...over } = shot;
  const scene: RaceScene = { ...(straight ? { record: raceRecordOf(shot.type, who, live) } : {}), game: fixture.solo.id, rev: fixture.solo.rev, seed: fixture.seed, setup: { ...fixture.setup, ...liveRulesOf(crowdFieldOf(live)) }, runs: who.map((i) => (i === null ? null : encodeInputEvents(fixture.runs[i]!))), me: 0, ...over };
  const errors: string[] = [];
  const { context, page } = await openThemeScreen(
    browser,
    origin,
    {
      name: "live race",
      mode: "room",
      room: () => {
        const r = room("in_progress", "round_title", { arcade: true, arcadeType: live.type, arcadePuzzle: live, players: who.length, colours: (slot) => WHEEL[slot - 1]! })();
        r.duel = { ...r.duel, round_count: 3, current_round: 1, round_order: Array(3).fill(live.type), puzzles_public: Array(3).fill(live) } as typeof r.duel;
        r.revealed = Array(3).fill(live);
        r.players.forEach((p, i) => (p.display_name = names[i] ?? `Player ${i + 1}`));
        r.results = r.results.filter((row) => (row as { round_number: number }).round_number !== 1);
        return r;
      },
      globals: { __race: { scene }, __harnessRoomCards: CARDS },
      waitMs: 0,
    },
    { name: `${size.w}x${size.h}`, ...size } as never,
    async (c) => {
      await c.exposeFunction("__settleRace", (record: string) => raceRowsOf(live, record));
      if (first) await c.addInitScript(first);
      c.on("page", (p) => p.on("pageerror", (e) => errors.push(e.message)));
      c.on("console", (m) => m.type() === "error" && !/Failed to load resource|ERR_|403|404/.test(m.text()) && errors.push(m.text().slice(0, 300)));
    },
  );
  return { context, page, errors };
}

/* ---- the room's TV (live-race-tv-harness.tsx) */

const iso = (ms: number): string => new Date(ms).toISOString();
/** The TV's view of a room whose round is this race, as the server builds it. */
export function raceTvView(puzzle: PuzzleData, names: readonly string[], over: object = {}, match = false): TvView {
  const now = Date.now();
  const room = { id: "d0000000-0000-4000-8000-000000000001", room_code: "ZK4P", status: "in_progress", current_round: 2, round_count: 6, phase: "puzzle", phase_started_at: iso(now), disbanded_at: null, round_order: Array(6).fill(puzzle.type), puzzles_public: Array(6).fill(puzzle), selected_categories: [], ...over };
  const seats = names.map((name, i) => ({ id: `p${i + 1}`, duel_id: "d", player_slot: i + 1, display_name: name, user_id: `u${i + 1}`, public_id: `x${i + 1}`, status: "active", joined_at: iso(0), last_seen_at: iso(now), colour: WHEEL[i], icon: null, submitted_round: 0, ready_round: 0, intro_ready_round: 0 }));
  return buildTvView(room as never, seats as never, [] as never, now, match);
}
export interface RaceTvShot extends Partial<Omit<RaceTvScene, "game" | "rev" | "seed" | "setup" | "puzzle" | "runs" | "view" | "cards">> {
  type: string;
  who: (number | null)[];
  names?: string[];
  straight?: boolean;
}
export const startRaceTvBench = () => startBench("live-race-tv-harness.tsx", [liveRacesPlugin("all")]);
export async function openRaceTv(browser: Browser, origin: string, shot: RaceTvShot, size = { width: 1920, height: 1080 }, first?: string): Promise<{ context: BrowserContext; page: Page; errors: string[] }> {
  const fixture = raceFixture(shot.type);
  const puzzle = liveRacePuzzle(fixture, shot.who.length);
  const { type: _type, who, names = NAMES, straight, ...over } = shot;
  const view = raceTvView(puzzle, who.map((_, i) => names[i] ?? `Player ${i + 1}`));
  const standings = view.players.map((p, i) => ({ slot: p.slot, name: p.name, total: 190 - i * 7, position: i + 1 }));
  const scene: RaceTvScene = { ...(straight ? { record: raceRecordOf(shot.type, who, puzzle) } : {}), game: fixture.solo.id, rev: fixture.solo.rev, seed: fixture.seed, setup: { ...fixture.setup, ...liveRulesOf(crowdFieldOf(puzzle)) }, puzzle, runs: who.map((i) => (i === null ? null : encodeInputEvents(fixture.runs[i]!))), view: { ...view, standings, standingsThrough: 1 }, cards: {}, ...over };
  const errors: string[] = [];
  const context = await browser.newContext({ viewport: size, deviceScaleFactor: 1 });
  await context.exposeFunction("__raceScores", (record: string) => {
    const scores: number[] = [];
    for (const row of raceRowsOf(puzzle, record) as { player_slot: number; score: number }[]) scores[row.player_slot - 1] = row.score;
    return scores;
  });
  if (first) await context.addInitScript(first);
  await context.addInitScript((s) => void ((window as unknown as { __raceTv: object }).__raceTv = { scene: s }), scene as never);
  const page = await context.newPage();
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(`${origin}/safe-area.html`);
  return { context, page, errors };
}
