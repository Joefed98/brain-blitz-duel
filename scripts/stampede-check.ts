/**
 * Stampede (Action, stampedeRev 1, 27 Dec 2026; docs/arcade-standard/stampede.md): the deal, the sim and the score, through
 * the server's own path.
 *
 *  1. Every proved seed of every level is 200 through the server replay, played by the perfect player inside a thumb's reach.
 *  2. The sim: integers only, the same run twice, its log replayed to the same state, and drawing it changes nothing.
 *  3. The rules the game stands on: what a man takes depends on which gate he runs through; the best split beats either gate
 *     alone on about half the rows; a wall takes four men in five; a squad short of a wall ends the run.
 *  4. Nothing done is 0, any touch at least 1; a better player scores more at every level; the parts sum to 200.
 *  5. The levels ask for better splits, never quicker thumbs: the squad steers across a gap in time at all of them.
 *
 *   bun scripts/stampede-check.ts
 */
import { TICKS_PER_SECOND } from "../src/lib/arcade/engine";
import { ST_EDGE, ST_FAN, ST_GATE, ST_MAN, ST_MOB, ST_RUN_TICKS, ST_SAW, ST_START, ST_STD_SPEC, ST_STEER, ST_WALL, STAMPEDE_REV, stBest, stCuts, stGateOut, stInit, stPast, stRoad, stSplit, stStdParts, stStep, stampedeGameFor, type StState } from "../src/lib/arcade/stampede";
import { STAMPEDE_LEVELS } from "../src/lib/arcade/stampedeLevels";
import { gradeAnswer } from "../src/lib/duel/gradeAnswer.server";
import { generatePuzzle } from "../src/lib/duel/generate.server";
import { replayStampedeRun } from "../src/lib/duel/stampede";
import { STAMPEDE_DEAL, generateStampede } from "../src/lib/duel/stampedeDeal.server";
import type { PuzzleData } from "../src/lib/duel/types";
import type { Level } from "../src/lib/levels/levels";
import { ARCADE_NO_EVENTS, stampedeLog, stampedePlay, type StPlayer } from "./stampede-players";

let failures = 0;
let assertions = 0;
const ok = (cond: boolean, label: string) => {
  assertions++;
  if (cond) return;
  failures++;
  if (failures <= 40) console.log(`FAIL ${label}`);
};
const LEVELS: readonly Level[] = ["easy", "normal", "hard", "expert"];

const puzzleOf = (seed: number, level: Level) => ({ type: "stampede", seed, stampedeRev: STAMPEDE_REV, ...(level === "normal" ? {} : { level }) }) as unknown as PuzzleData;
const serverScore = (seed: number, level: Level, raw: string) => gradeAnswer(puzzleOf(seed, level), raw, 0);

/* 1. 200 on every dealt seed. */
for (const level of LEVELS) {
  const deal = STAMPEDE_DEAL[level];
  ok(deal.length === 120 && new Set(deal).size === 120, `${level}: 120 different seeds`);
  let longest = 0;
  let flagged = 0;
  for (const seed of deal) {
    const run = stampedePlay(seed, level, "oracle");
    const log = stampedeLog(seed, level, run.events);
    longest = Math.max(longest, log.state.endTick);
    const g = serverScore(seed, level, log.raw);
    if ((g.extra as { flagged?: boolean }).flagged) flagged++;
    ok(g.score === 200 && g.isCorrect === true, `${level} seed ${seed}: 200 through the server replay (${g.score})`);
  }
  ok(flagged === 0, `${level}: no proved run is flagged (${flagged})`);
  ok(longest < ST_RUN_TICKS - 2 * TICKS_PER_SECOND, `${level}: the longest road ends inside the clock (${(longest / 60).toFixed(1)} s)`);
  console.log(`${level}: ${deal.length} of ${deal.length} deals 200 through the server replay, the longest ${(longest / 60).toFixed(1)} s`);
}
for (let room = 0; room < 400; room += 7) {
  const level = LEVELS[room % 4]!;
  const p = generateStampede(room * 104729, level);
  ok(STAMPEDE_DEAL[level].includes(p.seed) && p.stampedeRev === STAMPEDE_REV && (level === "normal") === !("level" in p), `room ${room}: deals a proved ${level} seed`);
}
ok((generatePuzzle("stampede", { gameSeed: 5 } as never) as { type: string }).type === "stampede", "the room's generator deals it");

/* 2. The sim. */
const ints = (v: unknown): boolean => (typeof v === "number" ? Number.isInteger(v) : Array.isArray(v) ? v.every(ints) : v && typeof v === "object" ? Object.values(v).every(ints) : true);
for (const level of LEVELS) {
  const seed = STAMPEDE_DEAL[level][3]!;
  const { events } = stampedePlay(seed, level, "good", 4);
  const a = stampedeLog(seed, level, events);
  const b = replayStampedeRun(seed, a.raw, level);
  ok(JSON.stringify(a.state) === JSON.stringify(b.state) && b.desyncTick === null, `${level}: the log replays to the same state`);
  let s: StState = stInit(seed, level);
  const at = new Map(events.map((e) => [e.t, e]));
  let whole = true;
  let reach = true;
  while (!s.ended) {
    const n = stStep(s, at.get(s.tick + 1) ?? null);
    whole &&= ints(n);
    reach &&= Math.abs(n.x - s.x) <= ST_STEER * 256 && Math.abs(n.x) <= ST_EDGE * 256 && Math.abs(n.f - s.f) <= 1 && n.f <= ST_FAN;
    s = n;
  }
  ok(whole, `${level}: every number in the state is whole`);
  ok(reach, `${level}: the squad never moves faster than its steering or off the road`);
}

/* 3. The rules. */
{
  ok(stGateOut({ k: "+", v: 10 } as never, 1) === 11 && stGateOut({ k: "+", v: 10 } as never, 0) === 0, "+10 gives ten to however few go through, and nothing to nobody");
  ok(stGateOut({ k: "x", v: 3 } as never, 7) === 21 && stGateOut({ k: "/", v: 2 } as never, 9) === 5 && stGateOut({ k: "-", v: 5 } as never, 3) === 0, "×, ÷ and − count only the men who go through");
  ok(stPast(4) === ST_START && stPast(100) === 20, "one in five runs on over a wall, never fewer than the start");
  for (const level of LEVELS) {
    let rows = 0;
    let better = 0;
    let shares = 0;
    for (const seed of STAMPEDE_DEAL[level].slice(0, 40)) {
      let n = ST_START;
      let t = 0;
      for (const row of stRoad(seed, level).rows) {
        t += 200;
        if (row.t === ST_WALL) { n = stPast(n); continue; }
        if (row.t !== ST_GATE) continue;
        const cuts = stCuts(row, t);
        const best = stBest(n, row.gates!, cuts);
        const all = Math.max(...row.gates!.map((g) => stGateOut(g, n)));
        rows++;
        if (best.v > all) better++;
        shares += Math.min(3, best.v / Math.max(1, all));
        const split = stSplit(n, 0, ST_FAN, cuts);
        ok(split.reduce((a, b) => a + b, 0) === n, `${level} seed ${seed}: every man goes through one gate`);
        n = Math.max(1, best.v);
      }
    }
    console.log(`${level}: the best split beats taking one gate on ${Math.round((100 * better) / rows)}% of ${rows} rows, by ×${(shares / rows).toFixed(2)} on average`);
    // The rest have a gate to keep everyone out of (− or ÷), so whether to split is a choice at every row, not a habit.
    ok(better * 100 >= rows * 45 && better * 100 <= rows * 65, `${level}: about half the rows want a split, the rest one gate (${better} of ${rows})`);
  }
  // Short at the first wall.
  for (const level of ["hard", "expert"] as const) {
    const ends = STAMPEDE_DEAL[level].slice(0, 30).map((seed) => stampedePlay(seed, level, "random", seed).state.ended);
    ok(ends.every((e) => e !== 1) && ends.includes(2) && ends.includes(3), `${level}: a careless squad never gets over all three walls: it falls short of one, or loses everyone (${ends.join("")})`);
  }
}

/* 4. The score. */
ok(ST_STD_SPEC.parts.reduce((a, p) => a + p.max, 0) === 200, "the parts sum to 200");
for (const level of LEVELS) {
  const seeds = STAMPEDE_DEAL[level].slice(0, 24);
  const idle = seeds.map((seed) => serverScore(seed, level, stampedeLog(seed, level, ARCADE_NO_EVENTS).raw).score);
  ok(idle.every((x) => x === 0), `${level}: nothing done is 0 (${Math.max(...idle)})`);
  const touch = seeds.map((seed) => serverScore(seed, level, stampedeLog(seed, level, [{ t: 30, k: 1, a: 0, b: 1, c: 0, d: 0 }]).raw).score);
  ok(touch.every((x) => x >= 1), `${level}: one touch is at least 1`);
  const med: Record<string, number> = {};
  for (const who of ["random", "beginner", "good", "great"] as const satisfies readonly StPlayer[]) {
    const scores = seeds.map((seed, i) => {
      const { state } = stampedePlay(seed, level, who, i + 1);
      const parts = stStdParts(state)!;
      const sum = parts.reduce((a, p) => a + p.points, 0);
      const score = stampedeGameFor(level).score(state);
      ok(score === Math.max(1, sum) && parts.every((p) => p.points <= p.max), `${level} ${who}: the parts add up to the score`);
      return score;
    });
    med[who] = scores.sort((a, b) => a - b)[scores.length >> 1]!;
  }
  console.log(`${level}: median of ${seeds.length}: ${Object.entries(med).map(([k, v]) => `${k} ${v}`).join(", ")}`);
  ok(med["random"]! < 40 && med["random"]! < med["beginner"]! && med["beginner"]! < med["good"]! && med["good"]! < med["great"]!, `${level}: a better player scores more`);
  ok(med["great"]! >= 185, `${level}: a top player reaches the high scores (${med["great"]})`);
}

/* 5. The levels. */
for (let i = 1; i < LEVELS.length; i++) {
  const a = STAMPEDE_LEVELS[LEVELS[i - 1]!];
  const b = STAMPEDE_LEVELS[LEVELS[i]!];
  ok(b.help <= a.help && b.traps > a.traps && b.aside + b.slide + b.triple > a.aside + a.slide + a.triple && b.wall.every((w, k) => w >= a.wall[k]!), `${LEVELS[i]} asks for more than ${LEVELS[i - 1]}`);
}
for (const level of LEVELS) {
  const speed = STAMPEDE_LEVELS[level].speed;
  const cross = Math.ceil((2 * ST_EDGE) / ST_STEER);
  let least = Infinity;
  for (const seed of STAMPEDE_DEAL[level]) {
    const rows = stRoad(seed, level).rows.filter((r) => r.t === ST_GATE || r.t === ST_WALL);
    for (let k = 1; k < rows.length; k++) least = Math.min(least, Math.floor((rows[k]!.z - rows[k - 1]!.z) / speed));
  }
  ok(least > cross, `${level}: time to cross the whole road between gates (${least} ticks, ${cross} needed)`);
}
ok([ST_SAW, ST_MOB, ST_MAN].every((k) => LEVELS.every((l) => STAMPEDE_DEAL[l].slice(0, 12).some((s) => stRoad(s, l).rows.some((r) => r.t === k)))), "every level has saws, mobs and waiting men");

console.log(failures ? `${failures} of ${assertions} assertions FAILED` : `stampede-check: all ${assertions} assertions passed`);
process.exit(failures ? 1 : 0);
