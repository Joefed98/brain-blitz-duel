/**
 * Charge & Bank's runs on the stamps dealt before bankRev 4 (1 Jan 2027; tool code): bankRev 1, 2 and 3 at every level, for
 * chargebank4-legacy-record (run once, on claude/batch-dec30 before the new stamp) and chargebank4-legacy-check (run on this code). Each run is
 * its stored string, its server score, whether the server flagged it, a digest of the state it ends in and one of what the
 * reveal draws from it.
 */
import { createHash } from "node:crypto";
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import { CB_CHECKPOINT_INTERVAL, CB_RUN_TICKS } from "../src/lib/arcade/chargebank";
import { chargebankCheckpointOf, chargebankGameOf } from "../src/lib/arcade/chargebank2";
import { encodeChargebankRun } from "../src/lib/duel/chargebank";
import { chargebankTimeline } from "../src/lib/duel/chargebankTimeline";
import type { PuzzleData } from "../src/lib/duel/types";
import type { Level } from "../src/lib/levels/levels";
import { replayGameFor } from "../src/lib/replay/steppers";
import { asPhone, graded } from "./action-gameplay-lib";
import { steadyRun } from "./chargebank2-lib";

export const LEGACY_REVS = [1, 2, 3] as const;
export const LEGACY_LEVELS: readonly Level[] = ["easy", "normal", "hard", "expert"];
/** The room seeds whose deals are recorded, and how many runs of random presses each stamp and level has. */
export const LEGACY_ROOMS = 12;
export const LEGACY_FIDGETS = 4;

export interface LegacyRun {
  rev: number;
  level: Level;
  seed: number;
  kind: string;
  raw: string;
  score: number;
  flagged: boolean;
  end: string;
  reveal: string;
}
export interface LegacyFixture {
  runs: LegacyRun[];
  /** The puzzle dealt to each room seed, by level. */
  rooms: { level: Level; room: number; puzzle: string }[];
}
const digest = (v: unknown): string => createHash("sha256").update(JSON.stringify(v)).digest("hex").slice(0, 24);
export const legacyPuzzle = (rev: number, seed: number, level: Level): PuzzleData => ({ type: "chargebank", seed, bankRev: rev, ...(level === "normal" ? {} : { level }) }) as unknown as PuzzleData;

export function legacyRun(rev: number, level: Level, seed: number, kind: string, events: readonly ArcadeInputEvent[]): LegacyRun {
  const puzzle = legacyPuzzle(rev, seed, level);
  const game = replayGameFor(puzzle)!;
  const { raw, state } = asPhone({ game, checkpoint: chargebankCheckpointOf, interval: CB_CHECKPOINT_INTERVAL, encode: encodeChargebankRun } as never, seed, events);
  const g = graded(puzzle, raw);
  return { rev, level, seed, kind, raw, score: g.score, flagged: g.flagged, end: digest(state), reveal: digest(chargebankTimeline(seed, raw, level, rev)) };
}

const press = (t: number, k: number): ArcadeInputEvent => ({ t, k, a: 0, b: 0, c: 0, d: 0 });
/** A strong hand: bankRev 1 hammers and banks after each third light; the timed stamps meet every ring as their own prover does. */
export function strongEvents(rev: number, level: Level, seed: number): ArcadeInputEvent[] {
  if (rev > 1) return [...steadyRun(seed, level, rev).events];
  const cycles = chargebankGameOf(level, 1).init(seed).cycles;
  const banks = new Set(cycles.filter((c) => c.surge).map((c) => c.lights[2]! + 4));
  const out: ArcadeInputEvent[] = [];
  for (let t = 1; t < CB_RUN_TICKS; t++) if (banks.has(t) || t === CB_RUN_TICKS - 3) out.push(press(t, 2));
  else if (t % 7 === 0) out.push(press(t, 1));
  return out;
}
/** Presses at random over the whole minute, mostly CHARGE. */
export function fidgetEvents(salt: number): ArcadeInputEvent[] {
  let x = salt;
  const r = () => {
    x = (x + 0x6d2b79f5) | 0;
    let t = Math.imul(x ^ (x >>> 15), 1 | x);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const out: ArcadeInputEvent[] = [];
  for (let t = 5 + Math.floor(r() * 30); t <= CB_RUN_TICKS; t += 4 + Math.floor(r() * 40)) out.push(press(t, r() < 0.88 ? 1 : 2));
  return out;
}
