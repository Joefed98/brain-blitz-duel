/**
 * pool-v6-check (the signed Sports redesign, gallery #715, Dec 2026; docs/arcade-standard/pool.md "poolRev 6"):
 * Cue Ball poolRev 6, and that every older stamp is untouched. Since 19 Dec 2026 rooms deal poolRev 7 (pool-v7-check);
 * this check proves poolRev 6 as it was dealt (its deal with poolPreBigBall pinned, its bank and witnesses on poolRev 6).
 *
 *  - legacy identity: 40 poolRev 5 runs recorded from main's code before poolRev 6 (scripts/fixtures/pool-v5-legacy.json,
 *    scripts/pool-v5-legacy-record.ts: 16 at Normal and 8 at each other level, oracle clearances and seeded wild shots)
 *    replay on poolRev 5 through the server's replay to the stored score, unflagged, at their level;
 *  - the deal: rooms deal poolRev 6 from its own bank (poolBankV6.server.ts) at every level; with poolPreZones pinned
 *    they deal poolRev 5 from poolRev 3's bank exactly as before;
 *  - every dealt deal reaches 200: every layout of the bank (a room can deal no other), its witness played at a
 *    person's pace at every level (Normal, Easy, Hard, Expert) and on both sets, through the server's replay: exactly
 *    200, unflagged, with every part full; the witness file's own runs replay as stored;
 *  - the parts: Your balls 140 + Black 10 + Pots in a row 30 + Position 20 = 200 (arcadeStandard's spec), each a server
 *    count summing to the score; Speed is gone on poolRev 6 and unchanged on poolRev 5;
 *  - fouls: poolRev 6 costs Easy 3, Normal 5, Hard 8, Expert 10 a foul; poolRev 5's 5 / 10 / 10 / 15 unchanged;
 *  - the zone rule: the zone's ball (two or more of yours up: the one nearest a pocket once the one nearest the cue ball
 *    is set aside; one up: the black; none: no zone), its centre inside the cushions, POOL_ZONE_R its radius; a position
 *    counts only for a clean pot of yours with the cue ball resting in the zone set at the strike;
 *  - determinism: random shots on poolRev 6 replay to the live score and the same checkpoints, twice.
 *
 *   bun scripts/pool-v6-check.ts
 */
import { readFileSync } from "node:fs";
import { STD_MAX, stdFinal } from "../src/lib/arcade/arcadeStandard";
import { recordInput, type ArcadeInputEvent } from "../src/lib/arcade/engine";
import {
  POOL_AIM,
  POOL_BLACK,
  POOL_CB,
  POOL_CL,
  POOL_CR,
  POOL_CT,
  POOL_CUE,
  POOL_INPUT_SHOT,
  POOL_LEVEL_FOUL,
  POOL_POSITION_EACH,
  POOL_POSITION_FULL,
  POOL_POSITION_PTS,
  POOL_REV,
  POOL_REV_FIFTH,
  POOL_REV_ZONES,
  POOL_SET_SPOTS,
  POOL_SET_STRIPES,
  POOL_V6_FOUL,
  POOL_ZONE_MARGIN,
  POOL_ZONE_R,
  poolCheckpoint,
  poolFoulPts,
  poolGameFor,
  poolInZone,
  poolLayout,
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

console.log("1. poolRev 5's legacy runs replay exactly (recorded from main bf811eed before poolRev 6)");
{
  const legacy = JSON.parse(readFileSync("scripts/fixtures/pool-v5-legacy.json", "utf8")) as { seed: number; level: string | null; raw: string; score: number }[];
  ok(legacy.length === 40, `40 legacy runs (${legacy.length})`);
  const byLevel = new Map<string, number>();
  let same = 0;
  for (const r of legacy) {
    byLevel.set(levelName(r.level), (byLevel.get(levelName(r.level)) ?? 0) + 1);
    const res = replayPoolRun(r.seed, r.raw, POOL_REV_FIFTH, r.level ?? undefined);
    if (res.score === r.score && !res.flagged) same++;
    else console.log(`    seed ${r.seed} ${levelName(r.level)}: stored ${r.score}, replayed ${res.score}${res.flagged ? " (flagged)" : ""}`);
  }
  ok(same === legacy.length, `every poolRev 5 run replays to its stored score, unflagged (${same} of ${legacy.length})`);
  ok(byLevel.get("normal") === 16 && byLevel.get("easy") === 8 && byLevel.get("hard") === 8 && byLevel.get("expert") === 8, "16 Normal and 8 each at Easy, Hard and Expert");
  ok(new Set(legacy.map((r) => r.score)).size >= 12, "the legacy scores spread (full clears, partial runs, fouls)");
}

console.log("2. The deal: poolRev 6 from its bank at every level; poolPreZones deals poolRev 5 as before");
{
  const bank6 = new Set(POOL_BANK_V6);
  const bank3 = new Set(POOL_BANK_V3);
  ok(POOL_REV_ZONES === 6 && POOL_REV === 9, "poolRev 6 is dealt with poolPreBigBall pinned (rooms deal poolRev 9 since 23 Dec 2026: pool-v9-check)");
  ok(POOL_BANK_V6.length === 60 && POOL_BANK_V6.every((s) => bank3.has(s)), `the bank is poolRev 3's layouts re-proved (${POOL_BANK_V6.length})`);
  setDealPin("poolPreBigBall", true);
  try {
    for (const lv of LEVELS) {
      let good = 0;
      for (let i = 0; i < 80; i++) {
        const p = generatePuzzle("pool", lv ? { level: lv } : {}) as { type: string; seed: number; poolRev?: number; level?: string };
        if (p.type === "pool" && p.poolRev === 6 && bank6.has(p.seed) && (p.level ?? null) === lv) good++;
      }
      ok(good === 80, `${levelName(lv)}: 80 of 80 deals are poolRev 6 bank layouts stamped at the level (${good})`);
    }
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

console.log("3. Every dealt layout reaches 200 at every level and on both sets through the server's replay");
{
  const witness = JSON.parse(readFileSync("scripts/fixtures/pool-witness-v6.json", "utf8")) as Record<string, string>;
  ok(Object.keys(witness).length === POOL_BANK_V6.length, `a witness for every bank layout (${Object.keys(witness).length})`);
  let stored = 0;
  let full = 0;
  let total = 0;
  let positions = 0;
  for (const seed of POOL_BANK_V6) {
    const raw = witness[String(seed)];
    if (!raw) {
      ok(false, `seed ${seed}: no witness`);
      continue;
    }
    const st = replayPoolRun(seed, raw, POOL_REV_ZONES, undefined);
    if (st.score === 200 && !st.flagged) stored++;
    const shots = decodeSportsRun(raw, 99999).events.map((e) => ({ a: e.a ?? 0, b: e.b ?? 0, c: e.c ?? 0, d: e.d ?? 0 }));
    for (const lv of LEVELS)
      for (const set of [POOL_SET_SPOTS, POOL_SET_STRIPES]) {
        total++;
        const run = playV6(seed, shots, lv, set);
        const res = replayPoolRun(seed, run.raw, POOL_REV_ZONES, lv ?? undefined);
        const parts = poolStdParts(res.state);
        const allFull = !!parts && parts.every((p) => p.points === p.max);
        if (res.score === 200 && !res.flagged && allFull && res.state.fouls === 0) full++;
        else console.log(`    seed ${seed} ${levelName(lv)} set ${set}: ${res.score}${res.flagged ? " (flagged)" : ""}`);
        if (lv === null && set === POOL_SET_SPOTS) positions += res.state.positions ?? 0;
      }
  }
  ok(stored === POOL_BANK_V6.length, `every stored witness replays to 200, unflagged (${stored} of ${POOL_BANK_V6.length})`);
  ok(full === total, `every layout at every level and on both sets: exactly 200 with every part full, no foul (${full} of ${total})`);
  ok(positions >= POOL_BANK_V6.length * POOL_POSITION_FULL, `the witnesses play the signature: at least ${POOL_POSITION_FULL} positions each (${positions} in all)`);
}

console.log("4. The parts sum to 200; Speed is cut on poolRev 6 and unchanged on poolRev 5");
{
  const spec6 = poolStdSpecFor(6);
  const spec5 = poolStdSpecFor(5);
  ok(spec6.parts.reduce((a, p) => a + p.max, 0) === STD_MAX, `poolRev 6's parts sum to ${STD_MAX} (${spec6.parts.map((p) => `${p.label} ${p.max}`).join(" + ")})`);
  ok(spec6.parts.map((p) => p.key).join(",") === "core,black,streak,position", "poolRev 6: Your balls, Black, Pots in a row, Position");
  ok(spec6.parts.find((p) => p.key === "position")?.max === POOL_POSITION_PTS && POOL_POSITION_PTS === POOL_POSITION_EACH * POOL_POSITION_FULL, "Position: 20, 5 a position, all of it at 4");
  ok(spec5.parts.map((p) => p.key).join(",") === "core,black,streak,speed" && spec5.parts.reduce((a, p) => a + p.max, 0) === STD_MAX, "poolRev 5 keeps its Speed part");
  // Every part is a count the server replays: the parts sum to the score on random runs too.
  let summed = 0;
  for (let i = 0; i < 12; i++) {
    const r = randomRun(POOL_BANK_V6[i * 5]!, 1000 + i, i % 2 ? "hard" : null);
    const parts = poolStdParts(r.state)!;
    if (stdFinal(parts.reduce((a, p) => a + p.points, 0) - r.state.fouls * poolFoulPts(r.state), r.state.acted === 1) === r.score) summed++;
  }
  ok(summed === 12, `the parts less the fouls are the score on 12 random runs (${summed})`);
}

console.log("5. Fouls: poolRev 6 Easy 3, Normal 5, Hard 8, Expert 10; poolRev 5 unchanged");
{
  ok(POOL_V6_FOUL.easy === 3 && POOL_V6_FOUL.normal === 5 && POOL_V6_FOUL.hard === 8 && POOL_V6_FOUL.expert === 10, "poolRev 6's foul costs");
  ok(poolFoulPts({ rev: 6 }) === 5 && poolFoulPts({ level: "expert", rev: 6 }) === 10 && poolFoulPts({ level: "easy", rev: 6 }) === 3 && poolFoulPts({ level: "hard", rev: 6 }) === 8, "poolFoulPts reads them on poolRev 6");
  ok(POOL_LEVEL_FOUL.easy === 5 && POOL_LEVEL_FOUL.normal === 10 && POOL_LEVEL_FOUL.hard === 10 && POOL_LEVEL_FOUL.expert === 15, "poolRev 5's costs unchanged");
  ok(poolFoulPts({ rev: 5 }) === 10 && poolFoulPts({ level: "expert", rev: 5 }) === 15 && poolFoulPts({}) === 10, "poolFoulPts on poolRev 5 and unstamped");
  // A foul on a real run costs the level's points: a run with fouls loses exactly that.
  let seen = 0;
  for (let i = 0; i < 40 && seen < 4; i++) {
    const lv = (["easy", null, "hard", "expert"] as const)[i % 4]!;
    const r = randomRun(POOL_BANK_V6[i]!, 77 + i, lv);
    if (r.state.fouls === 0) continue;
    const parts = poolStdParts(r.state)!;
    const before = parts.reduce((a, p) => a + p.points, 0);
    if (r.score === stdFinal(before - r.state.fouls * POOL_V6_FOUL[lv ?? "normal"], true)) seen++;
    else console.log(`    seed ${POOL_BANK_V6[i]} ${levelName(lv)}: parts ${before}, fouls ${r.state.fouls}, score ${r.score}`);
  }
  ok(seen >= 4, `fouled runs lose the level's cost a foul (${seen})`);
}

console.log("6. The zone rule");
{
  const ball = (id: number, x: number, y: number): PoolBall => ({ id, x: x * 256, y: y * 256, vx: 0, vy: 0, down: 0 });
  const inside = (z: { x: number; y: number }) => z.x >= (POOL_CL + POOL_ZONE_MARGIN) * 256 && z.x <= (POOL_CR - POOL_ZONE_MARGIN) * 256 && z.y >= (POOL_CT + POOL_ZONE_MARGIN) * 256 && z.y <= (POOL_CB - POOL_ZONE_MARGIN) * 256;
  // Two of yours: the one nearest the cue ball is set aside, the other (nearest a pocket) is the zone's ball.
  const a = poolZoneFor([ball(POOL_CUE, 195, 600), ball(1, 195, 500), ball(2, 80, 120), ball(POOL_BLACK, 300, 300)]);
  ok(a?.ball === 2 && inside(a), "two up: the zone sets up the ball the cue ball isn't nearest");
  // One of yours: the black.
  const b = poolZoneFor([ball(POOL_CUE, 195, 600), ball(3, 195, 500), ball(POOL_BLACK, 300, 300)]);
  ok(b?.ball === POOL_BLACK && inside(b), "one up: the zone sets up the black");
  const c = poolZoneFor([ball(POOL_CUE, 195, 600), ball(POOL_BLACK, 300, 300)]);
  ok(c === null, "none up: no zone");
  ok(poolZoneFor([ball(POOL_BLACK, 300, 300), ball(1, 100, 100), ball(2, 200, 200)]) === null, "no cue ball on the table: no zone");
  // Every layout's opening zone is inside the cushions, behind its ball from the pocket.
  let good = 0;
  for (const seed of POOL_BANK_V6) {
    const z = poolZoneFor(poolLayout(seed).balls);
    if (z && inside(z) && z.ball >= 1 && z.ball <= 7) good++;
  }
  ok(good === POOL_BANK_V6.length, `every bank layout opens with a zone inside the cushions for one of your balls (${good})`);
  const z = { x: 200 * 256, y: 300 * 256 };
  ok(poolInZone(z.x + POOL_ZONE_R * 256, z.y, z) && !poolInZone(z.x + POOL_ZONE_R * 256 + 1, z.y, z), `the zone's radius is exactly ${POOL_ZONE_R} px`);
  // On real runs a position never counts without a pot of yours, and never more often than your pots.
  let sound = 0;
  for (let i = 0; i < 30; i++) {
    const r = randomRun(POOL_BANK_V6[(i * 7) % POOL_BANK_V6.length]!, 300 + i, null);
    if ((r.state.positions ?? 0) <= r.state.spotsDown) sound++;
  }
  ok(sound === 30, `positions never outnumber your pots (${sound} of 30 random runs)`);
}

console.log("7. Determinism: random shots replay to the live score and the same checkpoints, twice");
{
  let same = 0;
  for (let i = 0; i < 16; i++) {
    const seed = POOL_BANK_V6[(i * 11) % POOL_BANK_V6.length]!;
    const lv = (LEVELS as readonly (string | null)[])[i % 4]!;
    const r1 = randomRun(seed, 900 + i, lv);
    const a = replayPoolRun(seed, r1.raw, POOL_REV_ZONES, lv ?? undefined);
    const b = replayPoolRun(seed, r1.raw, POOL_REV_ZONES, lv ?? undefined);
    if (a.score === r1.score && b.score === r1.score && !a.flagged && JSON.stringify(a.checkpoints) === JSON.stringify(b.checkpoints)) same++;
  }
  ok(same === 16, `16 of 16 random runs (${same})`);
}

/** A run of seeded random shots (a person's pace), its raw answer, live score and end state. */
function randomRun(seed: number, salt: number, level: string | null): { raw: string; score: number; state: PoolState } {
  const game = poolGameFor(POOL_REV_ZONES, undefined, level);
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
      // Mostly at one of your balls (or the black), sometimes anywhere.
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

console.log(`\npool-v6-check: ${passes} passed, ${failures} failed`);
if (failures > 0) {
  console.log("FAIL");
  process.exit(1);
}
