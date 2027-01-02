/**
 * The Ranked roster review (2 Jan 2027; docs/ranked-review-jan2/README.md): the shared measuring tool. A tool, not a check; it reads
 * the games and changes nothing. Every board is dealt as Practice deals it (dealOne at a level) and every score is the server's own
 * (gradeAnswer on the answer a phone would send).
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

import { decodeInputEvents, type ArcadeInputEvent } from "../../src/lib/arcade/engine";
import { dealOne, gradeAnswer } from "../../src/lib/duel/generate.server";
import { withSeededRandom } from "../../src/lib/duel/random";
import { RANKED_ROSTER } from "../../src/lib/duel/rankedRoster";
import { puzzleTimeLimitMs } from "../../src/lib/duel/registry";
import type { PuzzleData, PuzzleType } from "../../src/lib/duel/types";
import { parseRun } from "../../src/lib/replay/steppers";
import { honestRun, PHONE_LOGS, samePlayer, type Player } from "../honest-logs";
import { makeRng, type Rng } from "../puzzle-fairness/kit";

export { makeRng, type Player, type Rng };
export const LEVELS = ["easy", "normal", "hard", "expert"] as const;
export type Level = (typeof LEVELS)[number];
export const ROOT = new URL("../../", import.meta.url).pathname;
/** Two reviews share these tools: a game on the Ranked roster files under ranked-review, any other under others-review. */
const review = (type: string) => ((RANKED_ROSTER as readonly string[]).includes(type) ? "ranked-review" : "others-review");
export const dataFile = (type: string) => join(ROOT, `docs/${review(type)}-jan2/data/${type}.json`);
export const playersFile = (type: string) => join(ROOT, `scripts/${review(type)}/players/${type}.ts`);
export const handsFile = (type: string) => join(ROOT, `scripts/${review(type)}/hands/${type}.ts`);
/** Where pictures go unless --out says otherwise. */
export const PICTURES = process.env["RR_OUT"] ?? join(tmpdir(), "joulz-review", "look");

/** Deal `n` of a level: the same board every time it is asked for. */
export function dealFor(type: string, level: Level, n: number): PuzzleData {
  const seed = 9000 + n * 7919;
  return withSeededRandom(seed, () => dealOne(type as PuzzleType, { unblockRow: null, bankSeed: seed, level } as never));
}

/** One finished play: what the phone would send, and the ms left when it did (arcade runs: 0). */
export interface Run {
  answer: string;
  msLeft?: number;
  /** Anything the page wants to quote: seconds, falls, loops… averaged per level. */
  facts?: Record<string, number>;
}
export type Who = (puzzle: any, rng: Rng, level: Level) => Run | Promise<Run>;
/** A game's players. `rules` are one-sentence strategies a player could follow without skill (question 4). */
export interface Players {
  beginner: Who;
  good: Who;
  master: Who;
  rules?: Record<string, Who>;
  /** What the three are, in a line each (goes in the data file and the page). */
  about: string;
}

/** An arcade player that decides tick by tick from the real sim's state; encoded as the phone encodes it. */
export function arcade(make: (puzzle: any, rng: Rng, level: Level) => Player): Who {
  return (puzzle, rng, level) => ({ answer: honestRun(puzzle, make(puzzle, rng, level), []).at(-1)!.answer });
}
/** An arcade run already worked out as an input log. */
export function fromEvents(puzzle: PuzzleData, events: readonly ArcadeInputEvent[]): Run {
  const by = new Map(events.map((e) => [e.t, e]));
  return { answer: honestRun(puzzle, (t) => by.get(t) ?? null, []).at(-1)!.answer };
}
/** The input log inside a stored arcade answer (for the browser and the learn-by-heart test). */
export function eventsOf(answer: string): { events: ArcadeInputEvent[]; taps: number[] } {
  const field = parseRun(answer).inputField;
  if (!field.includes(":")) return { events: [], taps: field.split(",").map(Number).filter((t) => t > 0) };
  return { events: decodeInputEvents(field), taps: [] };
}
export function grade(puzzle: PuzzleData, run: Run) {
  return gradeAnswer(puzzle, run.answer, run.msLeft ?? 0);
}
/** The score on screen every `every` seconds of an arcade run: how the round builds. */
export function trace(puzzle: PuzzleData, answer: string, every = 5): number[] {
  const cuts = Array.from({ length: 40 }, (_, i) => (i + 1) * every * 60);
  return honestRun(puzzle, samePlayer(puzzle, answer), cuts).map((h) => h.score);
}
/** One deal's input log played blind on another deal: what learning a run by heart is worth on the wrong board. */
export function rote(puzzle: PuzzleData, answer: string): number {
  return grade(puzzle, { answer: honestRun(puzzle, samePlayer(puzzle, answer), []).at(-1)!.answer }).score;
}
export const isArcadeRun = (type: string) => type in PHONE_LOGS;
export const clockS = (p: PuzzleData) => puzzleTimeLimitMs(p) / 1000;

export function spread(xs: readonly number[]) {
  const s = [...xs].sort((a, b) => a - b);
  const at = (q: number) => s[Math.min(s.length - 1, Math.floor((s.length - 1) * q + 0.5))] ?? NaN;
  return { n: s.length, min: s[0], p25: at(0.25), med: at(0.5), p75: at(0.75), max: s.at(-1), full: s.filter((x) => x >= 200).length, zero: s.filter((x) => x <= 1).length };
}
export function save(type: string, part: string, value: unknown): void {
  const file = dataFile(type);
  mkdirSync(dirname(file), { recursive: true });
  const all = existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : {};
  all[part] = value;
  writeFileSync(file, JSON.stringify(all, null, 1) + "\n");
}
