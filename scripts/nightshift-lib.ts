/**
 * Night Shift's script helpers (shiftRev 1; docs/arcade-standard/nightshift.md): a log played as the phone plays it (the
 * live sim, its checkpoints, the phone's encoding) and replayed through the server's path.
 */
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import { NS_CHECKPOINT_INTERVAL, nightshiftGameFor, nsCheckpoint, type NsState } from "../src/lib/arcade/nightshift";
import { encodeNightshiftRun, replayNightshiftRun, type NightshiftResult } from "../src/lib/duel/nightshift";
import type { Level } from "../src/lib/levels/levels";

export interface PhoneRun {
  raw: string;
  events: ArcadeInputEvent[];
  live: NsState;
  liveScore: number;
  result: NightshiftResult;
}

/** Plays `events` on the live sim as the phone does, encodes the run and replays it through the server path. */
export function phoneRun(seed: number, level: Level, events: readonly ArcadeInputEvent[], rev = 1): PhoneRun {
  const game = nightshiftGameFor(level, rev);
  const at = new Map(events.map((e) => [e.t, e]));
  let s = game.init(seed);
  const checkpoints = [];
  while (!game.isOver(s)) {
    s = game.step(s, at.get(s.tick + 1) ?? null);
    if (s.tick % NS_CHECKPOINT_INTERVAL === 0) checkpoints.push(nsCheckpoint(s));
  }
  const liveScore = game.score(s);
  const raw = encodeNightshiftRun({ seed, claimedScore: liveScore, events: [...events], endTick: s.tick, checkpoints });
  return { raw, events: [...events], live: s, liveScore, result: replayNightshiftRun(seed, raw, level, undefined, rev) };
}

/** A tap on tile (col, row) at tick t. */
export const go = (t: number, col: number, row: number): ArcadeInputEvent => ({ t, k: 1, a: col, b: row, c: 0, d: 0 });

/** The fixed hash of 0, 1, 2, … the deal draws its candidate seeds from. */
export function hashSeed(n: number): number {
  let x = (n + 1) * 0x9e3779b1;
  x = Math.imul(x ^ (x >>> 16), 0x85ebca6b);
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35);
  x ^= x >>> 16;
  return ((x >>> 0) % 0x7ffffffe) + 1;
}
