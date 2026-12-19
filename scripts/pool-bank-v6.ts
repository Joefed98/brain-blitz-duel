/**
 * Cue Ball poolRev 6's bank (the signed Sports redesign, Dec 2026; docs/arcade-standard/pool.md "poolRev 6"): every
 * poolRev 3 bank layout (POOL_BANK_V3, the layouts rooms have dealt since poolRev 3) searched again for a clearance on
 * poolRev 6 that also earns the Position part in full (at least POOL_POSITION_FULL clean pots that leave the cue ball in
 * the strike's zone, poolZoneFor), without a miss, a foul or a scratch. Each found clearance is played through the game at
 * a person's pace (each shot POOL_HUMAN_WAIT ticks after the balls stop, as poolRev 5's proof) and must score exactly
 * 200 through the server's replay at every level (Normal, Easy, Hard, Expert) and on both sets; a layout without one is
 * left out of the bank. Writes src/lib/duel/poolBankV6.server.ts and scripts/fixtures/pool-witness-v6.json.
 *
 * --rev=7 (19 Dec 2026, poolRev 7: poolRev 6 with the gallery's bigger ball, POOL_BALL_R_V7_UNITS) searches and proves
 * the same layouts on poolRev 7 (the search aims with the revision's ball) and writes src/lib/duel/poolBankV7.server.ts
 * and scripts/fixtures/pool-witness-v7.json instead; without it the poolRev 6 outputs are as before, byte for byte.
 *
 *   bun scripts/pool-bank-v6.ts [--rev=7] [--jobs=4] [--check]
 *
 * --jobs splits the layouts over child processes (the result does not depend on it: each layout's search is its own).
 */
import { readFileSync, writeFileSync } from "node:fs";
import { cpus } from "node:os";
import { inputAt, recordInput, type ArcadeInputEvent } from "../src/lib/arcade/engine";
import {
  poolCheckpoint,
  poolGameFor,
  poolInZone,
  poolIsSpot,
  poolLayout,
  poolSetFor,
  poolZoneFor,
  POOL_AIM,
  POOL_BLACK,
  POOL_CUE,
  POOL_POSITION_FULL,
  POOL_REV_BIG_BALL,
  POOL_REV_ZONES,
  type PoolBall,
} from "../src/lib/arcade/pool";
import { SPORTS_CHECKPOINT_INTERVAL } from "../src/lib/arcade/sportsKit";
import { encodePoolRun, replayPoolRun } from "../src/lib/duel/pool";
import { POOL_BANK_V3 } from "../src/lib/duel/poolBankV3.server";
import { candidates, legalPot, leaveQuality, powerFor, shotFor, simShot, type Shot, type Spin } from "./pool-oracle";

const args = process.argv.slice(2);
const opt = (name: string) => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const JOBS = Math.max(1, Number(opt("jobs") ?? Math.min(4, cpus().length)));
const CHECK = args.includes("--check");
const WORKER = opt("worker");
const REV = opt("rev") === "7" ? POOL_REV_BIG_BALL : POOL_REV_ZONES;
/** A person's pace (poolRev 5's proof): 0.25 s to react and 0.15 s to move after the balls stop. */
export const POOL_HUMAN_WAIT = 24;
export const POOL_V6_LEVELS = [null, "easy", "hard", "expert"] as const;

const SPINS: Spin[] = [
  { tb: 0, side: 0 },
  { tb: 50, side: 0 },
  { tb: -50, side: 0 },
  { tb: 100, side: 0 },
  { tb: -100, side: 0 },
  { tb: 25, side: 0 },
  { tb: -25, side: 0 },
  { tb: 75, side: 0 },
  { tb: -75, side: 0 },
  { tb: 0, side: 70 },
  { tb: 0, side: -70 },
  { tb: 70, side: 70 },
  { tb: -70, side: -70 },
  { tb: 70, side: -70 },
  { tb: -70, side: 70 },
];
const NUDGES = [0, 0.15, -0.15, 0.35, -0.35];
const POWER_K = [1, 0.8, 1.25, 0.65, 1.55, 0.5, 1.9, 0.4];

interface Pot {
  shot: Shot;
  balls: PoolBall[];
  pos: boolean;
  leave: number;
}

/** Clean pots from a still table on poolRev 6, each marked when it earns a position (positions first, then by leave). */
function pots(balls: readonly PoolBall[]): Pot[] {
  const zone = poolZoneFor(balls);
  const out: Pot[] = [];
  for (const cand of candidates(balls, 78, 0, REV).slice(0, 6)) {
    const base = Math.max(60, Math.round((powerFor(cand.cueDist, cand.objDist, cand.cut) * 16) / 20));
    let found = 0;
    let posFound = 0;
    for (const nudge of NUDGES) {
      for (const k of POWER_K) {
        const power = Math.max(40, Math.min(1000, Math.round(base * k)));
        for (const spin of SPINS) {
          const shot = shotFor(cand.angle + (nudge * Math.PI) / 180, power, spin, REV);
          const end = simShot(balls, shot, REV);
          if (!legalPot(balls, end, 0)) {
            if (spin === SPINS[0] && !end.dropped.includes(cand.target)) break;
            continue;
          }
          const cue = end.balls.find((b) => b.id === POOL_CUE)!;
          const pos = !!zone && !end.dropped.includes(POOL_BLACK) && end.balls.some((b) => b.id === zone.ball && !b.down) && poolInZone(cue.x, cue.y, zone);
          found++;
          if (pos) posFound++;
          if (pos || found <= 4) out.push({ shot, balls: end.balls, pos, leave: leaveQuality(end.balls, REV) });
          if (posFound >= 3) break;
        }
        if (posFound >= 3) break;
      }
      if (posFound >= 3 || (found >= 8 && nudge !== 0)) break;
    }
  }
  out.sort((a, b) => Number(b.pos) - Number(a.pos) || a.leave - b.leave);
  return out;
}

const mineUp = (balls: readonly PoolBall[]) => balls.filter((b) => !b.down && poolIsSpot(b.id)).length;

/** A clearance with at least `need` positions (depth first, positions first), or null within the budget. */
function clearWithPositions(balls: readonly PoolBall[], need: number, budget: { n: number; max: number }): Shot[] | null {
  if (!balls.some((b) => !b.down && b.id === POOL_BLACK)) return need <= 0 ? [] : null;
  // Every shot while any of yours are up can earn a position (the black's shot can't).
  if (need > mineUp(balls)) return null;
  if (budget.n++ > budget.max) return null;
  const list = pots(balls);
  let tried = 0;
  for (const p of list) {
    if (!p.pos && need > mineUp(p.balls)) continue;
    if (tried++ >= 4) break;
    const rest = clearWithPositions(p.balls, need - (p.pos ? 1 : 0), budget);
    if (rest) return [p.shot, ...rest];
    if (budget.n > budget.max) return null;
  }
  return null;
}

/** Shots played through the game at a person's pace on a level and set (and revision, poolRev 6 or 7); the encoded run and the sim's score. */
export function playV6(seed: number, shots: readonly { a: number; b: number; c: number; d: number }[], level: string | null = null, set?: number, rev: number = REV): { raw: string; score: number; positions: number } {
  const game = poolGameFor(rev, set, level);
  let s = game.init(seed);
  const events: ArcadeInputEvent[] = [];
  const checkpoints = [];
  let next = 0;
  let stillFor = 0;
  while (!game.isOver(s)) {
    const t = s.tick + 1;
    stillFor = s.phase === POOL_AIM ? stillFor + 1 : 0;
    if (s.phase === POOL_AIM && next < shots.length && stillFor > POOL_HUMAN_WAIT) {
      const sh = shots[next++]!;
      recordInput(events, { t, k: 1, a: sh.a, b: sh.b, c: sh.c, d: sh.d }, game.inputRanges);
      stillFor = 0;
    }
    s = game.step(s, inputAt(events, t));
    if (s.tick % SPORTS_CHECKPOINT_INTERVAL === 0) checkpoints.push(poolCheckpoint(s));
  }
  return { raw: encodePoolRun({ seed, claimedScore: game.score(s), events, endTick: s.tick, checkpoints }), score: game.score(s), positions: s.positions ?? 0 };
}

interface Tried {
  seed: number;
  raw?: string;
  note: string;
}

function trySeed(seed: number): Tried {
  let shots: Shot[] | null = null;
  // Wider budgets in turn: most layouts clear with the first.
  for (const max of [300, 1500, 6000]) {
    shots = clearWithPositions(poolLayout(seed).balls, POOL_POSITION_FULL, { n: 0, max });
    if (shots) break;
  }
  if (!shots) return { seed, note: `seed ${seed}: no clearance with ${POOL_POSITION_FULL} positions found, left out` };
  const own = playV6(seed, shots);
  for (const level of POOL_V6_LEVELS) {
    const r = replayPoolRun(seed, playV6(seed, shots, level).raw, REV, level);
    if (r.score !== 200 || r.flagged) return { seed, note: `seed ${seed}: ${level ?? "normal"} scores ${r.score}, left out` };
  }
  const other = playV6(seed, shots, null, 1 - poolSetFor(seed, REV));
  if (other.score !== 200 || other.raw !== own.raw) return { seed, note: `seed ${seed}: the other set scores ${other.score}, left out` };
  return { seed, raw: own.raw, note: `seed ${seed}: cleared in ${shots.length} shots, ${own.positions} positions → 200 at every level` };
}

async function runAll(seeds: readonly number[]): Promise<Tried[]> {
  if (JOBS <= 1) return seeds.map(trySeed);
  const per = Math.ceil(seeds.length / JOBS);
  const parts: Promise<Tried[]>[] = [];
  for (let k = 0; k < JOBS; k++) {
    const a = k * per;
    const b = Math.min(seeds.length, a + per);
    if (a >= b) continue;
    const proc = Bun.spawn(["bun", new URL(import.meta.url).pathname, `--worker=${a}:${b}`, `--rev=${REV}`], { stdout: "pipe", stderr: "inherit" });
    parts.push(new Response(proc.stdout).text().then((text) => JSON.parse(text.trim().split("\n").filter(Boolean).pop() ?? "[]") as Tried[]));
  }
  const all = (await Promise.all(parts)).flat();
  return seeds.map((seed) => all.find((t) => t.seed === seed)!);
}

if (import.meta.main && WORKER) {
  const [a, b] = WORKER.split(":").map(Number);
  console.log(JSON.stringify(POOL_BANK_V3.slice(a!, b!).map(trySeed)));
} else if (import.meta.main) {
  const results = await runAll(POOL_BANK_V3);
  const bank: number[] = [];
  const witness: Record<string, string> = {};
  for (const r of results) {
    console.log(r.note);
    if (!r.raw) continue;
    bank.push(r.seed);
    witness[String(r.seed)] = r.raw;
  }
  const body6 = `/**
 * Cue Ball poolRev 6's bank (what rooms deal since the signed Sports redesign, Dec 2026): ${bank.length} of poolRev 3's
 * ${POOL_BANK_V3.length} layouts for which the shot search (scripts/pool-bank-v6.ts) found a clearance on poolRev 6 with
 * at least ${POOL_POSITION_FULL} positions and no miss, foul or scratch. Every layout's witness run
 * (scripts/fixtures/pool-witness-v6.json, each shot 0.4 s after the balls stop) scores exactly 200 through the server's
 * replay at every level and on both sets (pool-v6-check). Built by \`bun scripts/pool-bank-v6.ts\`. Server-only.
 */
export const POOL_BANK_V6: readonly number[] = [${bank.join(",")}];

/** The skill-band tool's seed index n → a poolRev 6 bank seed. */
export function poolBankV6SeedFor(n: number): number {
  return POOL_BANK_V6[n % POOL_BANK_V6.length]!;
}
`;
  const body7 = `/**
 * Cue Ball poolRev 7's bank (what rooms deal since 19 Dec 2026: poolRev 6 with the gallery's bigger ball): ${bank.length} of
 * poolRev 3's ${POOL_BANK_V3.length} layouts for which the shot search (\`bun scripts/pool-bank-v6.ts --rev=7\`) found a
 * clearance on poolRev 7 with at least ${POOL_POSITION_FULL} positions and no miss, foul or scratch. Every layout's witness
 * run (scripts/fixtures/pool-witness-v7.json, each shot 0.4 s after the balls stop) scores exactly 200 through the
 * server's replay at every level and on both sets (pool-v7-check). Server-only.
 */
export const POOL_BANK_V7: readonly number[] = [${bank.join(",")}];

/** The skill-band tool's seed index n → a poolRev 7 bank seed. */
export function poolBankV7SeedFor(n: number): number {
  return POOL_BANK_V7[n % POOL_BANK_V7.length]!;
}
`;
  const body = REV === POOL_REV_BIG_BALL ? body7 : body6;
  const out = new URL(`../src/lib/duel/poolBankV${REV}.server.ts`, import.meta.url);
  const wOut = new URL(`./fixtures/pool-witness-v${REV}.json`, import.meta.url);
  const wBody = JSON.stringify(witness) + "\n";
  if (CHECK) {
    let same = false;
    try {
      same = readFileSync(out, "utf8") === body && readFileSync(wOut, "utf8") === wBody;
    } catch {
      same = false;
    }
    console.log(same ? `pool bank (poolRev ${REV}): rebuilt byte for byte` : `FAIL: pool bank (poolRev ${REV}) differs from a rebuild`);
    process.exit(same ? 0 : 1);
  }
  writeFileSync(out, body);
  writeFileSync(wOut, wBody);
  console.log(`pool bank (poolRev ${REV}): ${bank.length} layouts of ${POOL_BANK_V3.length}`);
}
