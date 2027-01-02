/**
 * pool-v7-check (19 Dec 2026, Joe's round-2 review of #764: "the balls are bigger"; docs/arcade-standard/pool.md
 * "poolRev 7"): Cue Ball poolRev 7, poolRev 6 with the gallery's bigger ball, and that every older stamp is untouched.
 *
 *  - legacy identity: 40 poolRev 6 runs recorded on the branch before poolRev 7 (scripts/fixtures/pool-v6-legacy.json,
 *    scripts/pool-v6-legacy-record.ts at 056e7ab49 in a separate worktree: 16 at Normal and 8 at each other level,
 *    oracle clearances and seeded wild shots) replay on poolRev 6 through the server's replay to the stored score and
 *    positions, unflagged (the recorded checkpoints match), at their level; poolRev 1–6 keep the 8 px ball;
 *  - the ball: poolRev 7's radius is POOL_BALL_R_V7_UNITS (2234 units, 8.727 px), the 1/256 px nearest the gallery's
 *    3.4 cm on its 1.27 m cloth over the sim's 326 px cloth; the sim's contacts and cushions use it on poolRev 7 only;
 *  - the layouts: every bank layout (dealt at 8 px) has every gap clear at the bigger ball;
 *  - the deal: rooms deal poolRev 7 from its own bank (poolBankV7.server.ts) at every level; with poolPreBigBall pinned
 *    they deal poolRev 6 from its bank exactly as before (and poolPreZones poolRev 5);
 *  - every dealt deal reaches 200: every layout of the bank, its witness played at a person's pace at every level and
 *    on both sets, through the server's replay: exactly 200, unflagged, every part full, no foul; the stored witnesses
 *    replay as stored;
 *  - the rules are poolRev 6's: the same parts (140 / 10 / 30 / 20), foul costs (3 / 5 / 8 / 10), zone rule and parts
 *    that sum to the score;
 *  - determinism: random shots on poolRev 7 replay to the live score and the same checkpoints, twice.
 *
 *   bun scripts/pool-v7-check.ts
 */
import { readFileSync } from "node:fs";
import { STD_MAX, stdFinal } from "../src/lib/arcade/arcadeStandard";
import { recordInput, type ArcadeInputEvent } from "../src/lib/arcade/engine";
import {
  POOL_AIM,
  POOL_BALL_R,
  POOL_BALL_R_V7_UNITS,
  POOL_CB,
  POOL_CL,
  POOL_CR,
  POOL_CT,
  POOL_CUE,
  POOL_INPUT_SHOT,
  POOL_POSITION_FULL,
  POOL_REV,
  POOL_REV_BIG_BALL,
  POOL_REV_FIFTH,
  POOL_REV_ZONES,
  POOL_SET_SPOTS,
  POOL_SET_STRIPES,
  POOL_V6_FOUL,
  poolBallRFor,
  poolBallRUnits,
  poolCheckpoint,
  poolFoulPts,
  poolGameFor,
  poolLayout,
  poolRevOf,
  poolRollTick,
  poolStdParts,
  poolStdSpecFor,
  poolZoneFor,
  type PoolBall,
  type PoolState,
} from "../src/lib/arcade/pool";
import { decodeSportsRun, encodeSportsRun, SPORTS_CHECKPOINT_INTERVAL, type SportsCheckpoint } from "../src/lib/arcade/sportsKit";
import { setDealPin } from "../src/lib/duel/dealEra";
import { generatePuzzle } from "../src/lib/duel/generate.server";
import { replayPoolRun } from "../src/lib/duel/pool";
import { POOL_BANK_V3 } from "../src/lib/duel/poolBankV3.server";
import { POOL_BANK_V6 } from "../src/lib/duel/poolBankV6.server";
import { POOL_BANK_V7 } from "../src/lib/duel/poolBankV7.server";
import { playV6 } from "./pool-bank-v6";

let failures = 0;
let passes = 0;
function ok(cond: boolean, label: string): void {
  if (cond) passes++;
  else {
    failures++;
    console.log(`  FAIL ${label}`);
  }
}

const LEVELS = [null, "easy", "hard", "expert"] as const;
const levelName = (lv: string | null) => lv ?? "normal";
const REV = POOL_REV_BIG_BALL;

console.log("1. poolRev 6's legacy runs replay exactly (recorded at 056e7ab49 before poolRev 7)");
{
  const legacy = JSON.parse(readFileSync("scripts/fixtures/pool-v6-legacy.json", "utf8")) as { seed: number; level: string | null; raw: string; score: number; positions: number }[];
  ok(legacy.length === 40, `40 legacy runs (${legacy.length})`);
  const byLevel = new Map<string, number>();
  let same = 0;
  for (const r of legacy) {
    byLevel.set(levelName(r.level), (byLevel.get(levelName(r.level)) ?? 0) + 1);
    const res = replayPoolRun(r.seed, r.raw, POOL_REV_ZONES, r.level ?? undefined);
    if (res.score === r.score && !res.flagged && (res.state.positions ?? 0) === r.positions && res.state.rev === 6) same++;
    else console.log(`    seed ${r.seed} ${levelName(r.level)}: stored ${r.score} (${r.positions} positions), replayed ${res.score} (${res.state.positions ?? 0})${res.flagged ? " (flagged)" : ""}`);
  }
  ok(same === legacy.length, `every poolRev 6 run replays to its stored score and positions, unflagged (${same} of ${legacy.length})`);
  ok(byLevel.get("normal") === 16 && byLevel.get("easy") === 8 && byLevel.get("hard") === 8 && byLevel.get("expert") === 8, "16 Normal and 8 each at Easy, Hard and Expert");
  ok(new Set(legacy.map((r) => r.score)).size >= 12, "the legacy scores spread (clears, partial runs, fouls)");
  ok(legacy.some((r) => r.positions > 0), "the legacy runs hold positions");
  // The same runs read as poolRev 7 are a different game (the bigger ball moves every contact): the fixture is not a no-op.
  let differ = 0;
  for (const r of legacy) {
    const res = replayPoolRun(r.seed, r.raw, REV, r.level ?? undefined);
    if (res.flagged || res.score !== r.score) differ++;
  }
  ok(differ >= 30, `the poolRev 6 runs do not replay as poolRev 7 (${differ} of ${legacy.length} differ or are flagged)`);
  ok([1, 2, 3, 4, 5, 6].every((r) => poolBallRUnits(r) === POOL_BALL_R * 256 && poolBallRFor(r) === POOL_BALL_R) && poolBallRUnits(undefined) === 2048, "poolRev 1–6 (and unstamped) keep the 8 px ball");
}

console.log("2. The ball: poolRev 7's radius, in every contact and cushion");
{
  const want = (326 * 0.034) / 1.27;
  ok(POOL_BALL_R_V7_UNITS === 2234 && poolBallRUnits(7) === 2234 && Math.abs(poolBallRFor(7) - 2234 / 256) < 1e-12, `poolRev 7's ball is 2234 units (${(2234 / 256).toFixed(4)} px)`);
  ok(POOL_CR - POOL_CL === 326 && Math.abs(POOL_BALL_R_V7_UNITS - want * 256) <= 0.5, `it is the 1/256 px nearest the gallery's 3.4 cm on 1.27 m over the 326 px cloth (${want.toFixed(4)} px)`);
  ok(POOL_REV === 10 && poolRevOf(7) === 7 && poolRevOf(8) === 8 && poolRevOf(9) === 9 && poolRevOf(10) === 10 && poolRevOf(11) === 1, "poolRev 7 is a stored revision of its own");
  // A cue ball passing a still ball 17 px off its line: poolRev 7 (2 × 8.727 px reach) hits it, poolRev 6 (16 px) passes.
  const pass = (rev: number) => {
    const g = poolGameFor(rev);
    let s = g.init(POOL_BANK_V3[0]!);
    const cue: PoolBall = { id: POOL_CUE, x: 100 * 256, y: 400 * 256, vx: 0, vy: 0, down: 0 };
    const obj: PoolBall = { id: 1, x: 220 * 256, y: 417 * 256, vx: 0, vy: 0, down: 0 };
    s = { ...s, balls: [cue, obj] };
    s = g.step(s, { t: 1, k: POOL_INPUT_SHOT, a: 4096, b: 0, c: 300, d: 20100 });
    while (s.phase !== POOL_AIM && !s.over) s = g.step(s, null);
    return s;
  };
  const s7 = pass(7);
  const s6 = pass(6);
  ok(s7.fouls === 0 && s7.balls.find((b) => b.id === 1)!.x !== 220 * 256, "poolRev 7: a cue ball 17 px off a ball's centre hits it (no miss foul)");
  ok(s6.fouls === 1 && s6.balls.find((b) => b.id === 1)!.x === 220 * 256, "poolRev 6: the same shot misses (16 px reach; the touched-no-ball foul)");
  // A ball rolled into the far cushion comes back with its centre a whole radius off the cushion line.
  const cushion = (r: number) => {
    const balls: PoolBall[] = [{ id: POOL_CUE, x: 195 * 256, y: 200 * 256, vx: 0, vy: -6 * 256, down: 0 }];
    let minY = Infinity;
    for (let t = 1; t < 200; t++) {
      poolRollTick(balls, { firstHit: -1, topBack: 0, side: 0, sideLeft: 0, fine: 1, strong: 1 }, t, r);
      minY = Math.min(minY, balls[0]!.y);
      if (balls[0]!.vx === 0 && balls[0]!.vy === 0) break;
    }
    return minY;
  };
  const c7 = cushion(poolBallRUnits(7));
  const c6 = cushion(poolBallRUnits(6));
  ok(c7 >= POOL_CT * 256 + POOL_BALL_R_V7_UNITS - 2 * 256 && c7 > c6, `the far cushion holds poolRev 7's ball further off (centre ${(c7 / 256 - POOL_CT).toFixed(2)} px off, poolRev 6's ${(c6 / 256 - POOL_CT).toFixed(2)} px)`);
}

console.log("3. The layouts: every bank layout is clear at the bigger ball");
{
  const R = POOL_BALL_R_V7_UNITS;
  let clear = 0;
  for (const seed of POOL_BANK_V7) {
    const balls = poolLayout(seed).balls;
    let good = true;
    for (let i = 0; i < balls.length; i++) {
      const a = balls[i]!;
      if (a.x - R < POOL_CL * 256 || a.x + R > POOL_CR * 256 || a.y - R < POOL_CT * 256 || a.y + R > POOL_CB * 256) good = false;
      for (let j = i + 1; j < balls.length; j++) {
        const b = balls[j]!;
        if (Math.hypot(a.x - b.x, a.y - b.y) < 2 * R + 256) good = false;
      }
    }
    if (good) clear++;
  }
  ok(clear === POOL_BANK_V7.length, `every layout: each ball a radius inside the cushions and a pixel clear of every other (${clear} of ${POOL_BANK_V7.length})`);
}

console.log("4. The deal: poolRev 7 from its bank at every level; poolPreBigBall deals poolRev 6 as before");
{
  const bank7 = new Set(POOL_BANK_V7);
  // Rooms deal poolRev 8 since 22 Dec 2026 (pool-v8-check); this check holds poolRev 7 under its pin.
  setDealPin("poolPreAgreed", true);
  const bank6 = new Set(POOL_BANK_V6);
  const bank3 = new Set(POOL_BANK_V3);
  ok(POOL_BANK_V7.length >= 40 && POOL_BANK_V7.every((s) => bank3.has(s)), `the bank is poolRev 3's layouts re-proved on poolRev 7 (${POOL_BANK_V7.length} of ${POOL_BANK_V3.length})`);
  for (const lv of LEVELS) {
    let good = 0;
    for (let i = 0; i < 80; i++) {
      const p = generatePuzzle("pool", lv ? { level: lv } : {}) as { type: string; seed: number; poolRev?: number; level?: string };
      if (p.type === "pool" && p.poolRev === 7 && bank7.has(p.seed) && (p.level ?? null) === lv) good++;
    }
    ok(good === 80, `${levelName(lv)}: 80 of 80 deals are poolRev 7 bank layouts stamped at the level (${good})`);
  }
  setDealPin("poolPreBigBall", true);
  try {
    let good = 0;
    for (let i = 0; i < 40; i++) {
      const p = generatePuzzle("pool", {}) as { seed: number; poolRev?: number };
      if (p.poolRev === POOL_REV_ZONES && bank6.has(p.seed)) good++;
    }
    ok(good === 40, `poolPreBigBall pinned: poolRev 6 from its bank, as before (${good} of 40)`);
  } finally {
    setDealPin("poolPreBigBall", false);
  }
  setDealPin("poolPreZones", true);
  try {
    let good = 0;
    for (let i = 0; i < 40; i++) {
      const p = generatePuzzle("pool", {}) as { seed: number; poolRev?: number };
      if (p.poolRev === POOL_REV_FIFTH && bank3.has(p.seed)) good++;
    }
    ok(good === 40, `poolPreZones pinned: poolRev 5 from poolRev 3's bank, as before (${good} of 40)`);
  } finally {
    setDealPin("poolPreZones", false);
  }
}

console.log("5. Every dealt layout reaches 200 at every level and on both sets through the server's replay");
{
  const witness = JSON.parse(readFileSync("scripts/fixtures/pool-witness-v7.json", "utf8")) as Record<string, string>;
  ok(Object.keys(witness).length === POOL_BANK_V7.length && POOL_BANK_V7.every((s) => !!witness[String(s)]), `a witness for every bank layout (${Object.keys(witness).length})`);
  let stored = 0;
  let full = 0;
  let total = 0;
  let positions = 0;
  for (const seed of POOL_BANK_V7) {
    const raw = witness[String(seed)];
    if (!raw) continue;
    const st = replayPoolRun(seed, raw, REV, undefined);
    if (st.score === 200 && !st.flagged && st.state.rev === 7) stored++;
    const shots = decodeSportsRun(raw, 99999).events.map((e) => ({ a: e.a ?? 0, b: e.b ?? 0, c: e.c ?? 0, d: e.d ?? 0 }));
    for (const lv of LEVELS)
      for (const set of [POOL_SET_SPOTS, POOL_SET_STRIPES]) {
        total++;
        const run = playV6(seed, shots, lv, set, REV);
        const res = replayPoolRun(seed, run.raw, REV, lv ?? undefined);
        const parts = poolStdParts(res.state);
        const allFull = !!parts && parts.every((p) => p.points === p.max);
        if (res.score === 200 && !res.flagged && allFull && res.state.fouls === 0 && res.state.rev === 7) full++;
        else console.log(`    seed ${seed} ${levelName(lv)} set ${set}: ${res.score}${res.flagged ? " (flagged)" : ""}`);
        if (lv === null && set === POOL_SET_SPOTS) positions += res.state.positions ?? 0;
      }
  }
  ok(stored === POOL_BANK_V7.length, `every stored witness replays to 200 on poolRev 7, unflagged (${stored} of ${POOL_BANK_V7.length})`);
  ok(full === total && total === POOL_BANK_V7.length * 8, `every layout at every level and on both sets: exactly 200 with every part full, no foul (${full} of ${total})`);
  ok(positions >= POOL_BANK_V7.length * POOL_POSITION_FULL, `the witnesses play the signature: at least ${POOL_POSITION_FULL} positions each (${positions} in all)`);
  // The witnesses are poolRev 7's own: most of them do not clear poolRev 6 the same way (the ball size matters).
  let differ = 0;
  for (const seed of POOL_BANK_V7) {
    const res = replayPoolRun(seed, witness[String(seed)] ?? "", POOL_REV_ZONES, undefined);
    if (res.flagged || res.score !== 200) differ++;
  }
  ok(differ > 0, `the bigger ball changes play: ${differ} of ${POOL_BANK_V7.length} poolRev 7 witnesses do not replay to 200 as poolRev 6`);
}

console.log("6. The rules are poolRev 6's: parts, fouls, zones");
{
  const spec7 = poolStdSpecFor(7);
  const spec6 = poolStdSpecFor(6);
  ok(JSON.stringify(spec7.parts) === JSON.stringify(spec6.parts) && spec7.rev === 7 && spec7.field === "poolRev", `poolRev 7's parts are poolRev 6's (${spec7.parts.map((p) => `${p.label} ${p.max}`).join(" + ")})`);
  ok(spec7.parts.reduce((a, p) => a + p.max, 0) === STD_MAX && spec7.parts.map((p) => p.key).join(",") === "core,black,streak,position", "Your balls 140, Black 10, Pots in a row 30, Position 20: 200");
  ok(LEVELS.every((lv) => poolFoulPts(lv ? { level: lv, rev: 7 } : { rev: 7 }) === POOL_V6_FOUL[lv ?? "normal"]), "fouls cost poolRev 6's 3 / 5 / 8 / 10 by level");
  let summed = 0;
  for (let i = 0; i < 12; i++) {
    const r = randomRun(POOL_BANK_V7[(i * 5) % POOL_BANK_V7.length]!, 1000 + i, i % 2 ? "hard" : null);
    const parts = poolStdParts(r.state)!;
    if (stdFinal(parts.reduce((a, p) => a + p.points, 0) - r.state.fouls * poolFoulPts(r.state), r.state.acted === 1) === r.score) summed++;
  }
  ok(summed === 12, `the parts less the fouls are the score on 12 random runs (${summed})`);
  let fouled = 0;
  for (let i = 0; i < 40 && fouled < 4; i++) {
    const lv = (["easy", null, "hard", "expert"] as const)[i % 4]!;
    const r = randomRun(POOL_BANK_V7[i % POOL_BANK_V7.length]!, 77 + i, lv);
    if (r.state.fouls === 0) continue;
    const before = poolStdParts(r.state)!.reduce((a, p) => a + p.points, 0);
    if (r.score === stdFinal(before - r.state.fouls * POOL_V6_FOUL[lv ?? "normal"], true)) fouled++;
  }
  ok(fouled >= 4, `fouled runs lose the level's cost a foul (${fouled})`);
  let zones = 0;
  for (const seed of POOL_BANK_V7) {
    const z = poolZoneFor(poolLayout(seed).balls);
    if (z && z.ball >= 1 && z.ball <= 7) zones++;
  }
  ok(zones === POOL_BANK_V7.length, `every bank layout opens with a zone for one of your balls (${zones})`);
  let sound = 0;
  for (let i = 0; i < 30; i++) {
    const r = randomRun(POOL_BANK_V7[(i * 7) % POOL_BANK_V7.length]!, 300 + i, null);
    if ((r.state.positions ?? 0) <= r.state.spotsDown) sound++;
  }
  ok(sound === 30, `positions never outnumber your pots (${sound} of 30 random runs)`);
}

console.log("7. Determinism: random shots replay to the live score and the same checkpoints, twice");
{
  let same = 0;
  for (let i = 0; i < 16; i++) {
    const seed = POOL_BANK_V7[(i * 11) % POOL_BANK_V7.length]!;
    const lv = (LEVELS as readonly (string | null)[])[i % 4]!;
    const r1 = randomRun(seed, 900 + i, lv);
    const a = replayPoolRun(seed, r1.raw, REV, lv ?? undefined);
    const b = replayPoolRun(seed, r1.raw, REV, lv ?? undefined);
    if (a.score === r1.score && b.score === r1.score && !a.flagged && JSON.stringify(a.checkpoints) === JSON.stringify(b.checkpoints)) same++;
  }
  ok(same === 16, `16 of 16 random runs (${same})`);
}

/** A run of seeded random shots (a person's pace) on poolRev 7, its raw answer, live score and end state. */
function randomRun(seed: number, salt: number, level: string | null): { raw: string; score: number; state: PoolState } {
  const game = poolGameFor(REV, undefined, level);
  let s = game.init(seed);
  let r = (seed ^ (salt * 2654435761)) >>> 0;
  const rnd = () => {
    r = (r + 0x6d2b79f5) >>> 0;
    let t = r;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const events: ArcadeInputEvent[] = [];
  const checkpoints: SportsCheckpoint[] = [];
  let still = 0;
  while (!game.isOver(s)) {
    const t = s.tick + 1;
    still = s.phase === POOL_AIM ? still + 1 : 0;
    if (s.phase === POOL_AIM && still > 30) {
      const cue = s.balls.find((b) => b.id === POOL_CUE && !b.down);
      const live = s.balls.filter((b) => !b.down && b.id !== POOL_CUE);
      const target = live[Math.floor(rnd() * live.length)];
      let ang = rnd() * Math.PI * 2;
      if (cue && target && rnd() < 0.8) ang = Math.atan2(target.y - cue.y, target.x - cue.x) + (rnd() - 0.5) * 0.08;
      const p = 150 + Math.floor(rnd() * 700);
      recordInput(events, { t, k: POOL_INPUT_SHOT, a: Math.round(Math.cos(ang) * 4096), b: Math.round(Math.sin(ang) * 4096), c: p, d: 20100 }, game.inputRanges);
      still = 0;
    }
    s = game.step(s, events.find((e) => e.t === t) ?? null);
    if (s.tick % SPORTS_CHECKPOINT_INTERVAL === 0) checkpoints.push(poolCheckpoint(s));
  }
  const score = game.score(s);
  return { raw: encodeSportsRun({ seed, claimedScore: score, events, endTick: s.tick, checkpoints }), score, state: s };
}

console.log(`\npool-v7-check: ${passes} passed, ${failures} failed`);
if (failures > 0) {
  console.log("FAIL");
  process.exit(1);
}
