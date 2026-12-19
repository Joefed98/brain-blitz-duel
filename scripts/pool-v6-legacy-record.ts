/**
 * Records pool-v7-check's poolRev 6 legacy runs (scripts/fixtures/pool-v6-legacy.json): run on the tree before
 * poolRev 7 (the branch at 056e7ab49, in a separate worktree), from the repo root:
 *
 *   bun scripts/pool-v6-legacy-record.ts scripts/fixtures/pool-v6-legacy.json
 *
 * Forty runs on poolRev 6's bank (POOL_BANK_V6): 16 at Normal and 8 at each level (Easy, Hard, Expert). Each shot is
 * either the shot search's best clean pot (scripts/pool-oracle.ts goodShots) or a seeded wild shot (any aim, power and
 * spin dot), fired a seeded while after the balls stop, so the runs hold pots, runs of pots, every foul kind, scratches,
 * the black potted too soon, positions and clears. Each is kept as the phone sends it (events and checkpoints) with the
 * score the server stored and the end state's positions. pool-v7-check replays each on poolRev 6 today and fails unless
 * it scores the same, unflagged, with the recorded checkpoints (so the poolRev 6 sim, its levels, its zones, its
 * checkpoints and its score are unchanged by poolRev 7's bigger ball).
 */
import { writeFileSync } from "node:fs";
import { inputAt, recordInput, type ArcadeInputEvent } from "../src/lib/arcade/engine";
import { poolCheckpoint, poolGameFor, poolShot2, POOL_AIM, POOL_INPUT_SHOT } from "../src/lib/arcade/pool";
import { SPORTS_CHECKPOINT_INTERVAL } from "../src/lib/arcade/sportsKit";
import { encodePoolRun, replayPoolRun } from "../src/lib/duel/pool";
import { POOL_BANK_V6 } from "../src/lib/duel/poolBankV6.server";
import { goodShots } from "./pool-oracle";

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
  ...Array.from({ length: 16 }, (_, n) => ({ seed: POOL_BANK_V6[(n * 7) % POOL_BANK_V6.length]!, level: null })),
  ...(["easy", "hard", "expert"] as const).flatMap((level, k) => Array.from({ length: 8 }, (_, n) => ({ seed: POOL_BANK_V6[(n * 5 + k * 17 + 3) % POOL_BANK_V6.length]!, level }))),
];

const REV = 6;
const out: { seed: number; level: Level; raw: string; score: number; positions: number }[] = [];
plan.forEach(({ seed, level }, n) => {
  const r = rng(n * 7919 + 13);
  // How often a run plays the search's clean pot (the rest are wild): 0.85, 0.6 or 0.3 by the run.
  const skill = [85, 60, 30][n % 3]!;
  const game = poolGameFor(REV, undefined, level);
  let s = game.init(seed);
  const events: ArcadeInputEvent[] = [];
  const checkpoints = [];
  let waitUntil = -1;
  while (!game.isOver(s)) {
    const t = s.tick + 1;
    if (s.phase === POOL_AIM) {
      if (waitUntil < 0) waitUntil = s.tick + 20 + r(90);
      if (s.tick >= waitUntil) {
        waitUntil = -1;
        let shot: { a: number; b: number; c: number; d: number } | null = null;
        if (r(100) < skill) {
          const g = goodShots(s.balls, { limit: 4, want: 2, rev: REV, blackAt: level === "easy" ? 2 : 0 });
          if (g.length) shot = g[0]!.shot;
        }
        if (!shot) {
          const ang = (r(3600) / 3600) * Math.PI * 2;
          shot = { a: Math.round(Math.cos(ang) * 4096), b: Math.round(Math.sin(ang) * 4096), ...poolShot2(40 + r(960), r(201) - 100, r(201) - 100) };
        }
        recordInput(events, { t, k: POOL_INPUT_SHOT, a: shot.a, b: shot.b, c: shot.c, d: shot.d }, game.inputRanges);
      }
    }
    s = game.step(s, inputAt(events, t));
    if (s.tick % SPORTS_CHECKPOINT_INTERVAL === 0) checkpoints.push(poolCheckpoint(s));
  }
  const raw = encodePoolRun({ seed, claimedScore: game.score(s), events, endTick: s.tick, checkpoints });
  const run = replayPoolRun(seed, raw, REV, level);
  if (run.flagged || run.score !== game.score(s)) throw new Error(`run ${n} does not replay on this tree`);
  out.push({ seed, level, raw, score: run.score, positions: s.positions ?? 0 });
  console.log(`run ${n} (${level ?? "normal"}, seed ${seed}): ${run.score}, ${s.spotsDown} down, ${s.fouls} fouls, ${s.scratches} scratches, black ${s.black}, ${s.positions ?? 0} positions`);
});
writeFileSync(process.argv[2]!, JSON.stringify(out) + "\n");
console.log(`recorded ${out.length} poolRev 6 runs: scores ${out.map((o) => o.score).join(", ")}`);
