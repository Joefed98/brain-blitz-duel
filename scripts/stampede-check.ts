/**
 * Stampede (Action, stampedeRev 1, 27 Dec 2026; docs/arcade-standard/stampede.md): the deal, the sim and the score, through
 * the server's own path.
 *
 *  1. Every proved seed of every level is 200 through the server replay, played by the perfect player inside a thumb's reach.
 *  2. The sim: integers only, the same run twice, its log replayed to the same state, and drawing it changes nothing.
 *  3. The rules the game stands on: a gate with a limit loses the men over it, so how many go each way matters on most rows
 *     (sending a man or two to the gate that adds and the rest to the other is well short of the best); a gate pays on who is
 *     left past the saw or mob after it; a stretch nobody steered pays nothing; a wall takes four men in five; a squad
 *     short of a wall ends the run.
 *  4. Nothing done is 0, any touch at least 1; a better player scores more at every level; the parts sum to 200. The lazy
 *     plays Codex found (PR 1015: no input 125 of 200, any split as good as another) are gone: no input is 0, one tap or one
 *     drag and then nothing is 5 at most, and always leaving a man or two behind stays under a good split.
 *  5. The levels ask for better splits, never quicker thumbs: the squad steers across a gap in time at all of them.
 *
 *   bun scripts/stampede-check.ts
 */
import { TICKS_PER_SECOND } from "../src/lib/arcade/engine";
import { ST_EDGE, ST_FAN, ST_GATE, ST_MAN, ST_MOB, ST_RUN_TICKS, ST_SAW, ST_START, ST_STD_SPEC, ST_STEER, ST_TURN, ST_WALL, STAMPEDE_REV, stBest, stCuts, stGateOut, stGatePay, stInit, stOut, stPast, stRoad, stSplit, stStdParts, stStep, stampedeGameFor, type StState } from "../src/lib/arcade/stampede";
import { STAMPEDE_LEVELS } from "../src/lib/arcade/stampedeLevels";
import { isDealt, isPlayable, isRanked } from "../src/lib/duel/catalogue";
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
  ok(stGateOut({ k: "x", v: 3, cap: 4 }, 4) === 12 && stGateOut({ k: "x", v: 3, cap: 4 }, 9) === 12 && stGateOut({ k: "x", v: 3, cap: 4 }, 3) === 9, "a limit loses the men over it");
  {
    // Codex's own sum: twelve men, ×3 for four of them, +6 opposite.
    const gates = [{ k: "x", v: 3, cap: 4 }, { k: "+", v: 6 }] as const;
    ok([3, 4, 5, 11].map((m) => stOut(gates, [m, 12 - m])).join() === "24,26,25,19", "×3 for four and +6: 3/9 is 24, 4/8 is 26, 5/7 is 25, 11/1 is 19");
  }
  for (const level of LEVELS) {
    let rows = 0;
    let better = 0;
    let shares = 0;
    let limits = 0;
    let lazy = 0;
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
        if (row.gates!.some((g) => g.cap)) {
          limits++;
          // The habit: a man or two to every other gate, the crowd to the one that multiplies.
          const blind = stBest(n, row.gates!.map((g) => ({ k: g.k, v: g.v })), cuts);
          if (stGatePay(n, row.gates!, stOut(row.gates!, stSplit(n, blind.x * 256, blind.f, cuts)), best.v) < 80) lazy++;
        }
        if (best.v > all) better++;
        shares += Math.min(3, best.v / Math.max(1, all));
        const split = stSplit(n, 0, ST_FAN, cuts);
        ok(split.reduce((a, b) => a + b, 0) === n, `${level} seed ${seed}: every man goes through one gate`);
        n = Math.max(1, best.v);
      }
    }
    console.log(`${level}: the best split beats taking one gate on ${Math.round((100 * better) / rows)}% of ${rows} rows, by ×${(shares / rows).toFixed(2)} on average`);
    ok(better * 100 >= rows * 60 && better * 100 <= rows * 90, `${level}: most rows want a split, the rest one gate (${better} of ${rows})`);
    ok(limits * 100 >= rows * 50, `${level}: at least half the rows have a gate with a limit (${limits} of ${rows})`);
    ok(lazy * 100 >= limits * 60, `${level}: leaving a man or two and sending the crowd is short at most of them (${lazy} of ${limits})`);
  }
  // A gate pays on who is left past the trap after it, and nothing pays on a stretch nobody steered.
  {
    const seed = STAMPEDE_DEAL.normal.find((x) => stRoad(x, "normal").rows.some((r, i, all) => i > 12 && r.t === ST_GATE && (all[i + 1]?.t === ST_SAW || all[i + 1]?.t === ST_MOB)))!;
    const road = stRoad(seed, "normal").rows;
    const at = road.findIndex((r, i) => i > 12 && r.t === ST_GATE && (road[i + 1]?.t === ST_SAW || road[i + 1]?.t === ST_MOB));
    const gate = road[at]!;
    const trap = road[at + 1]!;
    const start = (turn: number): StState => ({ ...stInit(seed, "normal"), acted: 1, n: 60, turn, ri: at, z: gate.z - 256, tick: 600 });
    const run = (s: StState, x: number): StState => {
      // Through the gate as they are, then away to `x`.
      while (s.ri < at + 1 && !s.ended) s = stStep(s, null);
      while (s.ri < at + 2 && !s.ended) s = stStep(s, { t: 0, k: 1, a: x, b: 1, c: 0, d: 0 });
      return s;
    };
    const best = stBest(60, gate.gates!, stCuts(gate, 601));
    const from = { ...start(ST_TURN), x: best.x * 256, tx: best.x * 256, f: best.f };
    const hit = run(from, Math.round(trap.x));
    const miss = run(from, trap.x > 0 ? -100 : 100);
    ok(hit.gate!.lost > 0 && miss.gate!.lost === 0 && miss.gate!.pay === 100 && hit.gate!.pay < miss.gate!.pay, `a gate pays on who is left past the trap after it (${hit.gate!.pay} with ${hit.gate!.lost} lost, ${miss.gate!.pay} with none)`);
    const idle = run({ ...start(0), x: best.x * 256, tx: best.x * 256, f: best.f }, best.x);
    ok(idle.gate!.led === 0 && idle.gate!.pay === 0 && idle.pay === 0, "the best split of a gate nobody steered to pays nothing");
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
  // The lazy plays: one tap or one drag at any point early on, then nothing.
  const lazy = seeds.flatMap((seed) => [-120, 0, 60, 140].map((a, i) => serverScore(seed, level, stampedeLog(seed, level, [{ t: 1 + i * 40, k: 1, a, b: i & 1, c: 0, d: 0 }]).raw).score));
  ok(lazy.every((x) => x <= 12), `${level}: one tap or drag, then nothing, is near zero (${Math.max(...lazy)} at best)`);
  const med: Record<string, number> = {};
  for (const who of ["random", "beginner", "good", "great", "sendone", "wiggle"] as const satisfies readonly StPlayer[]) {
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
  ok(med["sendone"]! <= 160 && med["sendone"]! < med["great"]! - 35, `${level}: a perfect thumb that ignores the limits is well short (${med["sendone"]} against ${med["great"]})`);
  ok(med["wiggle"]! < 60, `${level}: twitching in the middle of the road earns little (${med["wiggle"]})`);
  ok(med["great"]! >= 185, `${level}: a top player reaches the high scores (${med["great"]})`);
}

/* 5. The levels. */
for (let i = 1; i < LEVELS.length; i++) {
  const a = STAMPEDE_LEVELS[LEVELS[i - 1]!];
  const b = STAMPEDE_LEVELS[LEVELS[i]!];
  ok(b.help <= a.help && b.traps > a.traps && b.near > a.near && b.aside + b.slide + b.triple > a.aside + a.slide + a.triple && b.wall.every((w, k) => w >= a.wall[k]!), `${LEVELS[i]} asks for more than ${LEVELS[i - 1]}`);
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

// Practice only (Joe, 27 Dec 2026); roster-moves-check deals every kind of match and looks for it.
ok(!isPlayable("stampede") && !isDealt("stampede") && !isRanked("stampede"), "Stampede is retired: out of Practice, and never dealt in rooms, the Daily, tournaments or Ranked");

console.log(failures ? `${failures} of ${assertions} assertions FAILED` : `stampede-check: all ${assertions} assertions passed`);
process.exit(failures ? 1 : 0);
