/**
 * What a game gives to be raced live by a whole room (docs/live/races.md). It is the game's own solo sim and nothing else: each
 * racer's lane is a solo run on the round's course, stepped by the solo rules, so a live race is scored by the solo grader
 * on the solo 200. Adding a race is one of these, a line in `RACES` (races.ts) and the lists docs/live/races.md names.
 *
 * Pure and whole numbers only: it runs in the live Worker.
 */
import type { ArcadeInputEvent, InputRange } from "@/lib/arcade/engine";
import type { PuzzleData, StoredPuzzleType } from "@/lib/duel/types";
import type { Level } from "@/lib/levels/levels";

/** An input with no tick yet. */
export type RacePress = Pick<ArcadeInputEvent, "k" | "a" | "b" | "c" | "d">;

/** One dealt course, and the run on it. */
export interface RaceCourse<S extends { tick: number }> {
  init(): S;
  step(state: S, input: ArcadeInputEvent | null): S;
  /** The run has ended, at the line or on the clock. */
  over(state: S): boolean;
  /** The run has reached the line. */
  home(state: S): boolean;
  /** The course's length, and how far along it a run is, in the game's own units. It may fall back (a respawn). */
  length: number;
  far(state: S): number;
  /** How far its last tick took it, at least 1: for the moment inside a tick at which it crossed the line, once its place is held there. */
  pace(state: S): number;
  /** Ticks added to its time so far (Downhill's missed gates), and how far a good run goes in one: what each costs it in places before the line. */
  late?: { ticks(state: S): number; far: number };
  /** What a run does when its player has gone: the hands come off. Null when the game holds nothing. */
  letGo(state: S): RacePress | null;
  /** The parts of the state that are the same in every lane (the course itself): left out of what is sent, and put back. */
  shared: readonly (keyof S & string)[];
}

export interface RaceSolo<S extends { tick: number } = { tick: number }> {
  /** The live game's id and version. A new solo stamp is a new version here. */
  id: string;
  rev: number;
  type: StoredPuzzleType;
  /** The solo run's longest, and the tick it may first move on (its own lights, which the whole room sees together). */
  runTicks: number;
  go: number;
  inputRanges: readonly InputRange[];
  /** What becomes of an input that comes too late for its tick (crowd/game.ts): "queue" for presses, "latest" for a stick. */
  late: "latest" | "queue";
  /** The dealt puzzle as the ticket carries it, or null for one this version can't race (another stamp). */
  deal(puzzle: PuzzleData): { seed: number; deal: number[] } | null;
  course(seed: number, level: Level, deal: readonly number[]): RaceCourse<S>;
}

/** The marks along the course a racer's time is taken at, in eighths; the line is the last split and isn't one of them. */
export const RACE_MARKS: readonly number[] = [2, 4, 6];
/** From here on it is the last stretch, in eighths. */
export const RACE_LAST = 7;

/** Whether two plain values are the same, whatever order their keys came in. */
export function same(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (!a || !b || typeof a !== "object" || typeof b !== "object") return false;
  const [x, y] = [a as Record<string, unknown>, b as Record<string, unknown>];
  const keys = Object.keys(x);
  return keys.length === Object.keys(y).length && keys.every((k) => k in y && same(x[k], y[k]));
}
