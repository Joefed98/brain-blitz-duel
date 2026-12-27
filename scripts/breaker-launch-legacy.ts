/**
 * Breaker before brkRev 17 (breaker-launch-check section 8): a seeded player's run on every older stamp and level, and the
 * hash of its score, its checkpoints and its final state. LEGACY_PLAYS was written by the sim as it stood before brkRev 17
 * (`bun scripts/breaker-launch-legacy.ts` prints the table); never rewrite it from a later sim.
 */
import { createHash } from "node:crypto";
import { breakerGameFor, brkCheckpoint } from "../src/lib/arcade/breaker";
import { ARCADE_INPUT_BUTTON, ARCADE_INPUT_DRAG, rngStep, rngValue } from "../src/lib/arcade/engine";
import type { Level } from "../src/lib/levels/levels";

/** The player: under the lowest falling ball, a little off it, with a tap now and then; two walls a stamp. */
export function legacyPlay(rev: number, level: Level, hash: (text: string) => string): string {
  const game = breakerGameFor(rev, level);
  const out: unknown[] = [];
  for (const seed of [4242, 987654321]) {
    let s = game.init(seed);
    let rng = seed;
    let off = 0;
    while (!game.isOver(s)) {
      rng = rngStep(rng);
      const r = rngValue(rng) >>> 8;
      const ball = s.balls.filter((b) => b.vy > 0).sort((a, b) => b.y - a.y)[0];
      if (r % 97 === 0) off = ((r >> 8) % 61) - 30;
      const t = s.tick + 1;
      const e = r % 53 === 0 ? { t, k: ARCADE_INPUT_BUTTON, a: 0, b: 0, c: 0, d: 0 } : ball && t % 3 === 0 ? { t, k: ARCADE_INPUT_DRAG, a: Math.max(0, Math.min(390, Math.trunc(ball.x / 256) + off)), b: 0, c: 0, d: 0 } : null;
      s = game.step(s, e);
      if (s.tick % 300 === 0) out.push(brkCheckpoint(s));
    }
    out.push(game.score(s), s);
  }
  return hash(JSON.stringify(out));
}

export const LEGACY_PLAYS: Readonly<Record<string, string>> = {
  "1 normal": "977bd65503afcc4d",
  "2 normal": "2bd8b41637bfb881",
  "3 normal": "477aa85d48bdf6fb",
  "4 normal": "5b33f05bc785bdd7",
  "5 normal": "f57d92ad308522be",
  "6 normal": "2c3e7b6624d71c43",
  "7 normal": "81912c967a09b8a5",
  "8 normal": "25cc1b832f94a88f",
  "9 normal": "3f260ac6c610453d",
  "10 normal": "a6b52a556280e6ac",
  "11 normal": "0ce6c1a423cae34c",
  "12 easy": "2a6a3a1a221e211a",
  "12 normal": "bc3d5375f552d5b3",
  "12 hard": "416afadb17fab6d1",
  "12 expert": "3b0ef7f094a70d3c",
  "13 easy": "bebf9ea5cbc8cfc0",
  "13 normal": "f3158581da610fc6",
  "13 hard": "4b71d2786ffc0de2",
  "13 expert": "c28f182731bdd6ba",
  "14 easy": "221fd6ed53b15e9c",
  "14 normal": "eb6d71b88fdf7d90",
  "14 hard": "ce1f86aca7385783",
  "14 expert": "c6cf6cf5dd9a03ee",
  "15 easy": "5e28a1df7430db76",
  "15 normal": "4dd5f60e2d7011fd",
  "15 hard": "225edc79780fec1f",
  "15 expert": "aadc50833338b706",
  "16 easy": "638c907ff0423f89",
  "16 normal": "981faa01ba8dd1fe",
  "16 hard": "55403d2a10daeda8",
  "16 expert": "25da107a4230875e",
};

if (import.meta.main) {
  for (let rev = 1; rev <= 16; rev++)
    for (const level of ["easy", "normal", "hard", "expert"] as const) {
      if (level !== "normal" && rev < 12) continue;
      console.log(`  "${rev} ${level}": "${legacyPlay(rev, level, (text) => createHash("sha256").update(text).digest("hex").slice(0, 16))}",`);
    }
}
