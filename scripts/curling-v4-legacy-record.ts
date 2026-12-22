/**
 * Records curling-v5-check's curlRev 4 legacy runs (scripts/fixtures/curling-v4-legacy.json): run on the tree before
 * curlRev 5 (main at bf811eed, in a separate worktree), from the repo root:
 *
 *   bun scripts/curling-v4-legacy-record.ts scripts/fixtures/curling-v4-legacy.json
 *
 * Thirty-six runs on curlRev 4's sheets: 24 on Normal's bank and 4 on each level's (Easy, Hard, Expert), with seeded
 * throws (start x on the near hog line, broom, weight, turn) and seeded brush strokes while the stones travel (none,
 * light or heavy; left, right or carry only), each as the phone sends it (events and checkpoints) with the score the
 * server stored. curling-v5-check replays each on curlRev 4 today and fails unless it scores the same, unflagged, with
 * the recorded checkpoints (so the curlRev 4 sim, its levels, its checkpoints and its score are unchanged by curlRev 5).
 */
import { writeFileSync } from "node:fs";
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import { curlingCheckpoint, curlingGameFor, CURL_AIM, CURL_INPUT_SWEEP, CURL_INPUT_THROW, CURL_TRAVEL } from "../src/lib/arcade/curling";
import { encodeCurlingRun, replayCurlingRun } from "../src/lib/duel/curling";
import { CURLING_BANK_V4 } from "../src/lib/duel/curlingBankV4.server";
import { CURLING_LEVEL_BANKS } from "../src/lib/duel/curlingLevelBanks.server";
import { SPORTS_CHECKPOINT_INTERVAL } from "../src/lib/arcade/sportsKit";

function rng(seed: number): (n: number) => number {
  let a = seed >>> 0;
  return (n: number) => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) % n;
  };
}

type Level = "easy" | "hard" | "expert" | null;
const plan: { seed: number; level: Level }[] = [
  ...Array.from({ length: 24 }, (_, n) => ({ seed: CURLING_BANK_V4[n % CURLING_BANK_V4.length]!, level: null })),
  ...(["easy", "hard", "expert"] as const).flatMap((level) => Array.from({ length: 4 }, (_, n) => ({ seed: CURLING_LEVEL_BANKS[level][n]!, level }))),
];

const out: { seed: number; level: Level; raw: string; score: number }[] = [];
plan.forEach(({ seed, level }, n) => {
  const r = rng(n * 104729 + 41);
  const sweepEvery = [0, 0, 6, 3][n % 4]!;
  const game = curlingGameFor(4, level);
  let s = game.init(seed);
  const events: ArcadeInputEvent[] = [];
  const checkpoints = [];
  let waitUntil = -1;
  while (!game.isOver(s)) {
    let ev: ArcadeInputEvent | null = null;
    if (s.phase === CURL_AIM) {
      if (waitUntil < 0) waitUntil = s.tick + 20 + r(120);
      if (s.tick >= waitUntil) {
        ev = { t: s.tick + 1, k: CURL_INPUT_THROW, a: r(181) - 90, b: r(121) - 60, c: (250 + r(400)) * 2 + r(2), d: r(201) - 100 };
        waitUntil = -1;
      }
    } else if (s.phase === CURL_TRAVEL && sweepEvery > 0 && s.tick % sweepEvery === 0 && r(3) > 0) {
      ev = { t: s.tick + 1, k: CURL_INPUT_SWEEP, a: 1 + r(100), b: r(3) - 1, c: 0, d: 0 };
    }
    if (ev) events.push(ev);
    s = game.step(s, ev);
    if (s.tick % SPORTS_CHECKPOINT_INTERVAL === 0) checkpoints.push(curlingCheckpoint(s));
  }
  const raw = encodeCurlingRun({ seed, claimedScore: game.score(s), events, endTick: s.tick, checkpoints });
  const run = replayCurlingRun(seed, raw, 4, level);
  if (run.flagged || run.score !== game.score(s)) throw new Error(`run ${n} does not replay on this tree`);
  out.push({ seed, level, raw, score: run.score });
});
writeFileSync(process.argv[2]!, JSON.stringify(out) + "\n");
console.log(`recorded ${out.length} curlRev 4 runs: scores ${out.map((o) => o.score).join(", ")}`);
