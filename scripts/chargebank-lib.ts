/**
 * Charge & Bank's script helpers (bankRev 1; docs/arcade-standard/chargebank.md): a log played as the phone plays it
 * (the live sim, its checkpoints, the phone's encoding) and replayed through the server's path.
 */
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import { CB_CHECKPOINT_INTERVAL, cbCheckpoint, chargebankGameFor, type CbState } from "../src/lib/arcade/chargebank";
import { encodeChargebankRun, replayChargebankRun, type ChargebankResult } from "../src/lib/duel/chargebank";
import type { Level } from "../src/lib/levels/levels";

export interface PhoneRun {
  raw: string;
  events: ArcadeInputEvent[];
  /** The phone's own final state and score. */
  live: CbState;
  liveScore: number;
  /** The server's replay of the encoded log. */
  result: ChargebankResult;
}

/** Plays `events` on the live sim as the phone does, encodes the run and replays it through the server path. */
export function phoneRun(seed: number, level: Level, events: readonly ArcadeInputEvent[]): PhoneRun {
  const game = chargebankGameFor(level);
  const at = new Map(events.map((e) => [e.t, e]));
  let s = game.init(seed);
  const checkpoints = [];
  while (!game.isOver(s)) {
    s = game.step(s, at.get(s.tick + 1) ?? null);
    if (s.tick % CB_CHECKPOINT_INTERVAL === 0) checkpoints.push(cbCheckpoint(s));
  }
  const liveScore = game.score(s);
  const raw = encodeChargebankRun({ seed, claimedScore: liveScore, events: [...events], endTick: s.tick, checkpoints });
  return { raw, events: [...events], live: s, liveScore, result: replayChargebankRun(seed, raw, level) };
}

export const ev = (t: number, k: number): ArcadeInputEvent => ({ t, k, a: 0, b: 0, c: 0, d: 0 });

/** The fixed hash of 0, 1, 2, … the deal draws its candidate seeds from (the skill-band tool's roomSeed). */
export function hashSeed(n: number): number {
  let x = (n + 1) * 0x9e3779b1;
  x = Math.imul(x ^ (x >>> 16), 0x85ebca6b);
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35);
  x ^= x >>> 16;
  return ((x >>> 0) % 0x7ffffffe) + 1;
}
