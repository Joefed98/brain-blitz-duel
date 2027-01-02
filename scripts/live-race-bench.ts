/** The browser behind live-race-screen-check and the races' sheets and clips (live-race-harness.tsx). Not a check. */
import type { Browser, BrowserContext, Page } from "playwright";
import { encodeInputEvents } from "../src/lib/arcade/engine";
import type { PuzzleData } from "../src/lib/duel/types";
import { dealOneLive } from "../src/lib/live/match/deal.server";
import { liveRulesOf } from "../src/lib/live/match/rules";
import { crowdFieldOf } from "../src/lib/live/crowd/round";
import { raceFixture, raceRowsOf, type RaceFixture } from "./live-race-kit";
import type { RaceScene } from "./live-race-harness";
import { startBench } from "./live-rally-bench";
import { liveRacesPlugin } from "./live-races/plugin";
import { openThemeScreen, room } from "./theme-screens";

export const startRaceBench = () => startBench("live-race-harness.tsx", [liveRacesPlugin("all")]);

/**
 * The page's own clock at a fraction of its speed, for a picture or a check on a machine with no graphics card: a frame then
 * lasts a few ticks, as on a phone, not a dozen, and a recorded thumb lands on its own tick. The app's code doesn't know.
 */
export const slowClock = (by: number): string => `(() => {
  const by = ${by}, D = Date, now = D.now.bind(D), p0 = performance.now(), pnow = performance.now.bind(performance), d0 = now();
  const date = () => Math.round(d0 + (now() - d0) / by), perf = () => p0 + (pnow() - p0) / by;
  window.Date = class extends D { constructor(...a) { if (a.length) super(...a); else super(date()); } static now() { return date(); } };
  performance.now = perf;
  const raf = window.requestAnimationFrame.bind(window), st = window.setTimeout.bind(window), si = window.setInterval.bind(window);
  window.requestAnimationFrame = (f) => raf(() => f(perf()));
  window.setTimeout = (f, ms, ...a) => st(f, (ms || 0) * by, ...a);
  window.setInterval = (f, ms, ...a) => si(f, (ms || 0) * by, ...a);
})()`;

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
}
/** The round's puzzle as the deal stamps it, when every phone in the room has said it can. */
export function liveRacePuzzle({ solo, puzzle }: RaceFixture, seats: number): PuzzleData {
  const key = `${solo.id}@${solo.rev}`;
  return dealOneLive(puzzle, Array.from({ length: seats }, () => [key]), { field: false, crowd: true, stages: [key] });
}

export async function openRace(browser: Browser, origin: string, shot: RaceShot, size: { w: number; h: number; scale?: number; reducedMotion?: boolean }, first?: string): Promise<{ context: BrowserContext; page: Page; errors: string[] }> {
  const fixture = raceFixture(shot.type);
  const live = liveRacePuzzle(fixture, shot.who.length);
  const { type: _type, who, names = NAMES, ...over } = shot;
  const scene: RaceScene = { game: fixture.solo.id, rev: fixture.solo.rev, seed: fixture.seed, setup: { ...fixture.setup, ...liveRulesOf(crowdFieldOf(live)) }, runs: who.map((i) => (i === null ? null : encodeInputEvents(fixture.runs[i]!))), me: 0, ...over };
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
