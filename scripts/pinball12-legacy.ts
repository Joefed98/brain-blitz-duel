/**
 * Pinball's older stamps, frozen (22 Dec 2026): what pinRev 1 to 11 do under the same made-up inputs, as one digest a
 * stamp, level and seed (every 60th tick's checkpoint, the end tick and the score). scripts/fixtures/pinball12-legacy.json
 * was recorded with this file on the branch before pinRev 12 (3345e0cc9), and pinball12-check holds today's sims to it.
 * Never re-record it: a difference means an older round no longer replays as it was played.
 */
import { pinCheckpointAny, pinballGameForAny } from "../src/lib/arcade/pinball4";
import { PIN_INPUT_FLIPPERS, type PinState } from "../src/lib/arcade/pinball";
import type { Level } from "../src/lib/levels/levels";

export const PINBALL12_LEGACY = "scripts/fixtures/pinball12-legacy.json";
const SEEDS = [3, 1717, 992653281, -5];

/** Presses of either flipper (or both) from a small generator: never the same twice, always the same for a seed. */
function digest(rev: number, level: Level, seed: number): string {
  const game = pinballGameForAny(rev, level);
  let a = (seed ^ Math.imul(rev, 0x9e3779b1)) >>> 0 || 1;
  const roll = (n: number) => {
    a ^= a << 13;
    a ^= a >>> 17;
    a = (a ^ (a << 5)) >>> 0;
    return a % n;
  };
  let hash = 0x811c9dc5;
  const fold = (v: number) => { hash = Math.imul(hash ^ (v | 0), 0x01000193) >>> 0; };
  let s: PinState = game.init(seed);
  let mask = 0;
  let next = 20;
  while (!game.isOver(s)) {
    let event = null;
    if (s.tick + 1 >= next) {
      mask = mask ? 0 : 1 + roll(3);
      next = s.tick + 1 + (mask ? 5 + roll(16) : 6 + roll(34));
      event = { t: s.tick + 1, k: PIN_INPUT_FLIPPERS, a: mask, b: 0, c: 0, d: 0 };
    }
    s = game.step(s, event);
    if (s.tick % 60 === 0) fold(pinCheckpointAny(s).checksum);
  }
  fold(pinCheckpointAny(s).checksum);
  return `${s.tick}:${game.score(s)}:${hash.toString(16)}`;
}

export function legacy(): Record<string, string> {
  const out: Record<string, string> = {};
  for (let rev = 1; rev <= 11; rev++)
    for (const level of ["easy", "normal", "hard", "expert"] as const) {
      // The levels began with pinRev 8.
      if (rev < 8 && level !== "normal") continue;
      for (const seed of SEEDS) out[`${rev}/${level}/${seed}`] = digest(rev, level, seed);
    }
  return out;
}

if (import.meta.main) console.log(JSON.stringify(legacy(), null, 1));
