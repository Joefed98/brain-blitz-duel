/**
 * Cue Ball poolRev 8's banks (22 Dec 2026, docs/gameplay/games/pool.md; docs/arcade-standard/pool.md "poolRev 8"): one a
 * level, since each level spreads its balls its own way (pool.ts POOL_V8_TRIAL gap and depth). A seed is banked when the
 * shot search clears its table without a miss, a foul or a scratch and with full Position points, and that run, played at
 * a person's pace (POOL_V8_WAIT after the balls stop), scores exactly 200 through the server's replay on both sets.
 *
 *   bun scripts/pool-bank-v8.ts [--jobs=4] [--check]
 */
import { readFileSync, writeFileSync } from "node:fs";
import { recordInput, type ArcadeInputEvent } from "../src/lib/arcade/engine";
import {
  poolBallRUnits,
  poolCheckpoint,
  poolGameFor,
  poolIsSpot,
  poolLayout,
  poolNeedFor,
  poolNextPot,
  poolSetFor,
  POOL_AIM,
  POOL_BLACK,
  POOL_REV_AGREED,
  POOL_SPOTS,
  POOL_V8_POSITION_EACH,
  POOL_V8_POSITION_PTS,
  POOL_V8_TRIAL,
  type PoolBall,
  type PoolLevel,
} from "../src/lib/arcade/pool";
import { SPORTS_CHECKPOINT_INTERVAL } from "../src/lib/arcade/sportsKit";
import { encodePoolRun, replayPoolRun } from "../src/lib/duel/pool";
import { candidates, legalPot, leaveQuality, powerFor, shotFor, simShot, type Shot, type Spin } from "./pool-oracle";

export const POOL_V8_LEVELS = ["easy", "normal", "hard", "expert"] as const;
export type PoolLevelName = (typeof POOL_V8_LEVELS)[number];
/** Layouts a level. */
export const POOL_V8_PER_LEVEL = 60;
/** A person's pace: 1 s to look, aim and pull after the balls stop. */
export const POOL_V8_WAIT = 60;
export const POOL_WITNESS_V8 = new URL("./fixtures/pool-witness-v8.json", import.meta.url);
const BANK = new URL("../src/lib/duel/poolBankV8.server.ts", import.meta.url);
const REV = POOL_REV_AGREED;
const R = poolBallRUnits(REV);
export const lvOf = (level: PoolLevelName): PoolLevel | null => (level === "normal" ? null : level);

const SPINS: Spin[] = [
  { tb: 0, side: 0 },
  { tb: 50, side: 0 },
  { tb: -50, side: 0 },
  { tb: 100, side: 0 },
  { tb: -100, side: 0 },
  { tb: 70, side: 70 },
  { tb: -70, side: -70 },
];
const NUDGES = [0, 0.15, -0.15, 0.35, -0.35];
const POWER_K = [1, 0.8, 1.25, 0.65, 1.55, 0.5];

interface Pot {
  shot: Shot;
  balls: PoolBall[];
  leave: number;
  ticks: number;
}

/** Clean pots from a still table that leave a clear next pot (or are the black), the best leaves first. */
function pots(balls: readonly PoolBall[], need: number): Pot[] {
  const out: Pot[] = [];
  const blackAt = POOL_SPOTS - need;
  for (const cand of candidates(balls, 72, blackAt, REV).slice(0, 7)) {
    const base = Math.max(60, Math.round((powerFor(cand.cueDist, cand.objDist, cand.cut) * 16) / 20));
    let found = 0;
    for (const nudge of NUDGES) {
      for (const k of POWER_K) {
        for (const spin of SPINS) {
          const shot = shotFor(cand.angle + (nudge * Math.PI) / 180, Math.max(40, Math.min(1000, Math.round(base * k))), spin, REV);
          const end = simShot(balls, shot, REV);
          if (!legalPot(balls, end, blackAt)) {
            if (spin === SPINS[0] && !end.dropped.includes(cand.target)) break;
            continue;
          }
          const black = end.dropped.includes(POOL_BLACK);
          if (!black && !poolNextPot(end.balls, need, R)) continue;
          out.push({ shot, balls: end.balls, leave: black ? -1 : leaveQuality(end.balls, REV), ticks: end.ticks });
          if (++found >= 5) break;
        }
        if (found >= 5) break;
      }
      if (found >= 5) break;
    }
  }
  return out.sort((a, b) => a.leave - b.leave || a.ticks - b.ticks);
}

/** A clearance where every pot before the black leaves a clear next pot, or null within the budget. */
function clear(balls: readonly PoolBall[], need: number, budget: { n: number; max: number }): Shot[] | null {
  if (!balls.some((b) => !b.down && b.id === POOL_BLACK)) return [];
  if (budget.n++ > budget.max) return null;
  const down = POOL_SPOTS - balls.filter((b) => !b.down && poolIsSpot(b.id)).length;
  // The black as soon as it is on.
  const list = pots(balls, need).filter((p) => down < need || p.leave === -1);
  for (const p of list.slice(0, 4)) {
    const rest = clear(p.balls, need, budget);
    if (rest) return [p.shot, ...rest];
    if (budget.n > budget.max) return null;
  }
  return null;
}

/** Shots played through the game at a person's pace; the encoded run, the sim's score and its final tick. */
export function playV8(seed: number, shots: readonly Shot[], level: PoolLevelName, set?: number, wait = POOL_V8_WAIT) {
  const game = poolGameFor(REV, set, lvOf(level));
  let s = game.init(seed);
  const events: ArcadeInputEvent[] = [];
  const checkpoints = [];
  let next = 0;
  let still = 0;
  while (!game.isOver(s)) {
    const t = s.tick + 1;
    still = s.phase === POOL_AIM ? still + 1 : 0;
    let input: ArcadeInputEvent | null = null;
    if (s.phase === POOL_AIM && next < shots.length && still > wait) {
      const sh = shots[next++]!;
      recordInput(events, { t, k: 1, a: sh.a, b: sh.b, c: sh.c, d: sh.d }, game.inputRanges);
      input = events[events.length - 1]!;
      still = 0;
    }
    s = game.step(s, input);
    if (s.tick % SPORTS_CHECKPOINT_INTERVAL === 0) checkpoints.push(poolCheckpoint(s));
  }
  return { raw: encodePoolRun({ seed, claimedScore: game.score(s), events, endTick: s.tick, checkpoints }), score: game.score(s), state: s };
}

interface Tried {
  seed: number;
  shots?: number[][];
  s?: number;
}

function trySeed(seed: number, level: PoolLevelName): Tried {
  const need = poolNeedFor(REV, lvOf(level));
  const shots = clear(poolLayout(seed, POOL_V8_TRIAL[level]).balls, need, { n: 0, max: 60 });
  if (!shots) return { seed };
  const own = playV8(seed, shots, level);
  const run = replayPoolRun(seed, own.raw, REV, lvOf(level));
  const other = playV8(seed, shots, level, 1 - poolSetFor(seed, REV));
  if (run.score !== 200 || run.flagged || other.score !== 200) return { seed };
  return { seed, shots: shots.map((x) => [x.a, x.b, x.c, x.d]), s: Math.round(own.state.tick / 6) / 10 };
}

const args = process.argv.slice(2);
const JOBS = Number(args.find((a) => a.startsWith("--jobs="))?.slice(7) ?? 4);
const PART = Number(args.find((a) => a.startsWith("--part="))?.slice(7) ?? -1);
/** Each level's seeds, tried in order from here; every worker takes every JOBS-th and stops at its share plus a margin. */
const FIRST: Record<PoolLevelName, number> = { easy: 80_001, normal: 82_001, hard: 84_001, expert: 86_001 };
const BLOCK = 100;

if (import.meta.main && PART >= 0) {
  for (const level of POOL_V8_LEVELS) for (let i = PART; i < BLOCK; i += JOBS) console.log(JSON.stringify({ level, ...trySeed(FIRST[level] + i, level) }));
} else if (import.meta.main) {
  const started = Date.now();
  const outs = await Promise.all(
    Array.from({ length: JOBS }, async (_, part) => {
      const proc = Bun.spawn(["bun", new URL(import.meta.url).pathname, `--part=${part}`, `--jobs=${JOBS}`], { stdout: "pipe", stderr: "inherit" });
      return await new Response(proc.stdout).text();
    }),
  );
  const all = outs.flatMap((o) => o.split("\n").filter((l) => l.startsWith("{")).map((l) => JSON.parse(l) as Tried & { level: PoolLevelName }));
  const witness: Record<string, number[][]> = {};
  const rows: string[] = [];
  for (const level of POOL_V8_LEVELS) {
    const good = all.filter((t) => t.level === level && t.shots).sort((a, b) => a.seed - b.seed);
    const kept = good.slice(0, POOL_V8_PER_LEVEL);
    console.log(`${level}: ${good.length} of ${BLOCK} layouts cleared with full Position points, ${kept.length} kept; slowest ${Math.max(...kept.map((t) => t.s!))} s of 90`);
    if (kept.length < 40) throw new Error(`${level}: too few layouts`);
    for (const t of kept) witness[`${level}:${t.seed}`] = t.shots!;
    rows.push(`  ${level}: [${kept.map((t) => t.seed).join(", ")}],`);
  }
  const body = `/**
 * Cue Ball poolRev 8's banks (22 Dec 2026, the agreed gameplay decisions), one a level: layouts for which the shot search
 * (scripts/pool-bank-v8.ts) found a clearance with no miss, foul or scratch and full Position points (${POOL_V8_POSITION_PTS / POOL_V8_POSITION_EACH} pots that leave
 * a clear next pot). Each run (scripts/fixtures/pool-witness-v8.json), a second's pause before every shot, scores exactly
 * 200 through the server's replay on both sets (pool-v8-check). Server-only.
 */
export const POOL_BANK_V8: Readonly<Record<"easy" | "normal" | "hard" | "expert", readonly number[]>> = {
${rows.join("\n")}
};

/** The skill-band tool's seed index n → a poolRev 8 bank seed at a level. */
export function poolBankV8SeedFor(n: number, level: keyof typeof POOL_BANK_V8 = "normal"): number {
  return POOL_BANK_V8[level][n % POOL_BANK_V8[level].length]!;
}
`;
  const wBody = JSON.stringify(witness) + "\n";
  if (args.includes("--check")) {
    const same = readFileSync(BANK, "utf8") === body && readFileSync(POOL_WITNESS_V8, "utf8") === wBody;
    console.log(same ? "PASS: poolRev 8's banks rebuild byte for byte" : "FAIL: poolRev 8's banks differ from a rebuild");
    process.exit(same ? 0 : 1);
  }
  writeFileSync(BANK, body);
  writeFileSync(POOL_WITNESS_V8, wBody);
  console.log(`built in ${((Date.now() - started) / 1000).toFixed(0)} s`);
}
