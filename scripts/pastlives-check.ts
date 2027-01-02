/**
 * pastlives-check: Past Lives on pastRev 1 (Action, 27 Dec 2026; docs/arcade-standard/pastlives.md).
 *
 *  1. The deck: every life's cells lie on the deck clear of the walls, of the life's start and of each other; the same for everyone.
 *  2. The rules: a life lived runs again exactly as it was run, from its first step, at the first tick of the next life; Expert's
 *     ghosts run back and never leave; a touch costs a shield and burns that ghost out; cover; the last cell of the last life ends it.
 *  3. The scoring: 150 + 20 + 30; shields and speed only for living every life; nothing without a touch of the screen.
 *  4. The levels climb in lives, cells, pace, walls and what a ghost shows, not only in speed, and the help says the same.
 *  5. The deal: 120 seeds a level, each proved at exactly 200 through the server's grade (a sample; all with --full).
 *  6. The server: a strong and a careless run replay unflagged at every level and store what the round reads.
 *
 *  7. The plan and the lazy plays (Codex's review, 27 Dec 2026): the hollow ring shows with two cells left, on the next life's cell
 *     nearest him; a crossing ghost is called on Hard and Expert; one shield burnt keeps a run off 200; and running straight,
 *     waiting the ghosts out or pausing for them stays far below it on every dealt seed (a sample; all with --full).
 *
 *   bun scripts/pastlives-check.ts [--full]
 */
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import {
  PAST_BODY, PAST_BOTTOM, PAST_CELL, PAST_COVER_HIT, PAST_CROSS_NEAR, PAST_INPUT_TARGET, PAST_LEFT, PAST_LEVELS, PAST_LEVELS_V3, PAST_RIGHT, PAST_RUN_TICKS, PAST_START_X, PAST_START_Y, PAST_TOP, pastCrossing, pastGameFor, pastGhostAt, pastPlan, pastRingCell, pastStdParts, pastStep, type PastState,
} from "../src/lib/arcade/pastlives";
import { gradeAnswer } from "../src/lib/duel/generate.server";
import { PUZZLE_INSTRUCTIONS } from "../src/lib/duel/instructions";
import { encodePastRun, pastDealOf, replayPastRun } from "../src/lib/duel/pastlives";
import { generatePastLives } from "../src/lib/duel/pastlives.server";
import { PAST_DEALS } from "../src/lib/duel/pastlivesDeal.server";
import { LEVELS } from "../src/lib/levels/levels";
import { Human } from "./arcade-skill-bands/human";
import { pastBotEvents } from "./pastlives-bots";
import { PAST_LAZY, PAST_LAZY_MOST, pastLazyRun } from "./pastlives-lazy";
import { pastOracleEvents, pastOracleRun, pastProve } from "./pastlives-oracle";

console.error = () => {};
console.warn = () => {};
const FULL = process.env["CHECKS_FULL"] === "1" || process.argv.includes("--full");
const U = 256;
let checks = 0;
const failures: string[] = [];
function ok(cond: boolean, label: string): void {
  checks++;
  if (!cond) failures.push(label);
}

/* 1. The deck. */
for (const level of LEVELS) {
  for (const seed of PAST_DEALS[level].slice(0, FULL ? 120 : 30)) {
    const plan = pastPlan(seed, level);
    const t = `deck: ${level} ${seed}`;
    ok(plan.walls.length === PAST_LEVELS[level].walls, `${t}: ${PAST_LEVELS[level].walls} walls`);
    ok(plan.lives.map((l) => l.length).join() === PAST_LEVELS[level].lives.join(), `${t}: each life has its cells`);
    ok(plan.lives.flat().every((c) => c.x > PAST_LEFT && c.x < PAST_RIGHT && c.y > PAST_TOP && c.y < PAST_BOTTOM), `${t}: every cell is on the deck`);
    ok(plan.lives.flat().every((c) => plan.walls.every((w) => c.x < w.x - PAST_CELL || c.x > w.x + w.w + PAST_CELL || c.y < w.y - PAST_CELL || c.y > w.y + w.h + PAST_CELL)), `${t}: no cell touches a wall`);
    ok(plan.lives.every((l) => l.every((a, i) => l.every((b, j) => i === j || Math.hypot(a.x - b.x, a.y - b.y) > 2 * PAST_CELL))), `${t}: no two of a life's cells touch`);
    ok(plan.walls.every((w) => PAST_START_X < w.x - PAST_BODY || PAST_START_X > w.x + w.w + PAST_BODY || PAST_START_Y < w.y - PAST_BODY || PAST_START_Y > w.y + w.h + PAST_BODY), `${t}: the start is clear`);
    ok(JSON.stringify(plan) === JSON.stringify(pastPlan(seed, level)), `${t}: the same for every player`);
  }
}

/* 2. The rules. */
const drag = (t: number, a: number, b: number): ArcadeInputEvent => ({ t, k: PAST_INPUT_TARGET, a, b, c: 0, d: 0 });
for (const level of LEVELS) {
  const o = PAST_LEVELS[level];
  const game = pastGameFor(level);
  const seed = PAST_DEALS[level][3]!;
  const { events } = pastOracleEvents(seed, level);
  // Where he stood on every tick of every life, taken from the run itself.
  const stood: [number, number][][] = [[]];
  let s = game.init(seed);
  let at = 0;
  let exact = true;
  let gone = 0;
  while (!game.isOver(s)) {
    const life = s.life;
    const before = s;
    s = game.step(s, events[at]?.t === s.tick + 1 ? events[at++]! : null);
    if (s.life !== life) stood.push([]);
    else stood[life]!.push([s.x, s.y]);
    if (s.life === life && !s.ended)
      s.ghosts.forEach((g, i) => {
        const p = pastGhostAt(g, s.lt, o.back);
        const own = stood[i]![s.lt - 1];
        if (own && p && (Math.abs(p.x - own[0]) > 2 * o.speed || Math.abs(p.y - own[1]) > 2 * o.speed)) exact = false;
        if (own && !p && s.lt < stood[i]!.length - 4) exact = false;
        if (!p) gone++;
      });
    if (s.life !== life) ok(s.ghosts.length === before.ghosts.length + 1 && s.cover > 0, `rules: ${level}, a life lived leaves one ghost and starts the next under cover`);
  }
  ok(s.ended === 1 && s.count === s.plan.total, `rules: ${level}, the last life's last cell finishes the run`);
  ok(exact, `rules: ${level}, a ghost runs its life again step for step`);
  ok(o.back ? gone === 0 : gone > 0, `rules: ${level}, a ghost at its end ${o.back ? "turns back" : "leaves the deck"}`);
}
{
  // Stand in a ghost's way: a shield each time, that ghost burnt for good, then the end.
  const game = pastGameFor("normal");
  const seed = PAST_DEALS.normal[5]!;
  const { events } = pastOracleEvents(seed, "normal");
  let s: PastState = game.init(seed);
  let at = 0;
  while (s.life < 6) s = game.step(s, events[at]?.t === s.tick + 1 ? events[at++]! : null);
  let last = s;
  let touches = 0;
  for (let n = 0; n < 6 && !s.ended; n++) {
    while (!s.ended && s.shields === last.shields && s.tick < PAST_RUN_TICKS) {
      const live = s.ghosts.find((g) => !g.burnt && pastGhostAt(g, s.lt + 8, false));
      const p = live ? pastGhostAt(live, s.lt + 8, false)! : { x: s.x, y: s.y };
      s = pastStep(s, drag(s.tick + 1, Math.round(p.x / U), Math.round(p.y / U)));
    }
    if (s.shields < last.shields) {
      touches++;
      const burnt = (v: PastState) => v.ghosts.filter((g) => g.burnt).length;
      ok(s.shields === last.shields - 1 && burnt(s) === burnt(last) + 1, `rules: touch ${touches} costs one shield and burns one ghost out`);
      if (!s.ended) ok(s.cover >= PAST_COVER_HIT - 1, `rules: touch ${touches} gives cover`);
    }
    last = s;
  }
  ok(touches >= 2, `rules: chasing the ghosts was touched ${touches} times`);
}

/* 3. The scoring. */
{
  const game = pastGameFor("normal");
  const s = game.init(9);
  const pts = (over: Partial<PastState>) => Object.fromEntries((pastStdParts({ ...s, acted: 1, ...over }) ?? []).map((p) => [p.key, p.points]));
  const all = { count: s.plan.total, ended: 1 as const, shields: PAST_LEVELS.normal.shields, endTick: PAST_LEVELS.normal.fullAt };
  ok(game.score({ ...s, acted: 1, ...all }) === 200 && pts(all)["core"] === 150, "scoring: every cell, every shield and the target time make 200");
  ok(game.score({ ...s, acted: 1, ...all, shields: 1, endTick: PAST_RUN_TICKS }) === 155, "scoring: finishing slowly on the last shield is 155");
  ok(game.score({ ...s, acted: 1, ...all, count: s.plan.total - 1, ended: 3, endTick: PAST_RUN_TICKS }) < 150, "scoring: a run that never finishes stays under 150");
  let idle = game.init(9);
  while (!game.isOver(idle)) idle = game.step(idle, null);
  ok(game.score(idle) === 0 && idle.ended === 3, "scoring: a phone nobody touches scores 0");
}

/* 4. The levels. */
{
  const L = LEVELS.map((l) => PAST_LEVELS[l]);
  const cells = L.map((l) => l.lives.reduce((a, b) => a + b, 0));
  ok(L.every((l, i) => i === 0 || (l.lives.length >= L[i - 1]!.lives.length && cells[i]! >= cells[i - 1]! && l.walls >= L[i - 1]!.walls && l.look <= L[i - 1]!.look && l.speed > L[i - 1]!.speed)), "levels: each asks as much or more of lives, cells, walls and memory");
  ok(L.map((l) => l.look).join() === "60,30,0,0" && L.map((l) => l.back).join() === "false,false,false,true", "levels: the trails shorten, then go, then the ghosts run back");
  const how = JSON.stringify(PUZZLE_INSTRUCTIONS.pastlives);
  const now = LEVELS.map((l) => PAST_LEVELS_V3[l].lives.length);
  ok(how.includes(`Easy is ${now[0]} lives`) && how.includes(`Normal is ${now[1]}`) && how.includes(`Hard is ${now[2]}`), "levels: the help says the same lives");
  ok(how.includes("hollow ring") && how.includes("once two cells are left"), "levels: the help says what the hollow ring is");
  ok(how.includes(`finish the last life in ${PAST_LEVELS_V3.normal.fullAt / 60} s`), "levels: the help's target time is Normal's own");
}

/* 5. The deal, through the server's own grade. */
for (const level of LEVELS) {
  const list = PAST_DEALS[level];
  ok(list.length === 120 && new Set(list).size === 120, `deal: ${level} has 120 different seeds`);
  for (const [i, seed] of list.entries()) {
    if (!FULL && i % 24 !== LEVELS.indexOf(level)) continue;
    const puzzle = { type: "pastlives", seed, pastRev: 1, ...(level === "normal" ? {} : { level }) } as never;
    const graded = gradeAnswer(puzzle, pastOracleRun(seed, level).answer, 0);
    ok(graded.score === 200, `deal: ${level} seed ${seed} is proved at 200 (got ${graded.score})`);
  }
}
{
  const dealt = LEVELS.map((level) => generatePastLives(123456, level));
  ok(dealt.every((p, i) => PAST_DEALS[LEVELS[i]!].includes(p.seed) && pastDealOf(p)?.seed === p.seed), "deal: a room is dealt from its level's proved list");
  ok(JSON.stringify(generatePastLives(77)) === JSON.stringify(generatePastLives(77)) && generatePastLives(77).level === undefined, "deal: the same room seed deals the same round, and Normal stores no level");
  ok(pastDealOf({ type: "pastlives", seed: 5, pastRev: 4 } as never) === null, "deal: a revision this app does not know is refused");
}

/* 6. The server. */
for (const level of LEVELS) {
  const seed = PAST_DEALS[level][7]!;
  for (const skill of ["weak", "good"] as const) {
    const r = pastBotEvents(seed, level, skill, new Human("pastlives", seed, skill));
    const proved = pastProve(seed, level, r.events, r.state);
    ok(!proved.result.flagged && proved.result.score === pastGameFor(level).score(r.state), `server: a ${skill} ${level} run replays as it was played`);
  }
}
{
  const seed = PAST_DEALS.normal[2]!;
  const graded = gradeAnswer({ type: "pastlives", seed, pastRev: 1 } as never, pastOracleRun(seed, "normal").answer, 0);
  const x = graded.extra as unknown as Record<string, unknown>;
  ok(x["finished"] === true && x["livesDone"] === x["lives"] && x["cells"] === x["cellsDealt"] && x["shields"] === 4 && Number(x["part_core"]) === 150, "server: what the box, the summary and the challenges read is stored");
  const forged = replayPastRun(seed, encodePastRun({ seed: seed + 1, claimedScore: 200, events: [drag(1, 10, 10)], endTick: 4500, checkpoints: [] } as never));
  ok(forged.score < 200, "server: a claimed score is never believed");
}

/* 7. The plan, and the lazy plays. */
for (const level of LEVELS) {
  const game = pastGameFor(level);
  const seed = PAST_DEALS[level][4]!;
  const { events } = pastOracleEvents(seed, level);
  let s = game.init(seed);
  let at = 0;
  let right = true;
  let shown = 0;
  while (!game.isOver(s)) {
    s = game.step(s, events[at]?.t === s.tick + 1 ? events[at++]! : null);
    if (s.ended) break;
    const ring = pastRingCell(s);
    const left = s.plan.lives[s.life]!.filter((_, i) => !(s.got & (1 << i))).length;
    const next = s.plan.lives[s.life + 1];
    if ((ring >= 0) !== (left <= 2 && !!next)) right = false;
    if (ring >= 0 && next) {
      shown++;
      if (!next[ring]) right = false;
    }
  }
  ok(right && shown > 100, `plan: ${level}, the ring for the next life shows exactly while two cells or fewer are left`);
  const o = PAST_LEVELS[level];
  const burnt = { ...game.init(seed), acted: 1, ended: 1 as const, count: s.plan.total, shields: o.shields - 1, endTick: 600 };
  ok(game.score(burnt) === 195, `lazy: ${level}, one shield burnt caps a run at 195 however fast it is (${game.score(burnt)})`);
}
{
  // Every call on Hard is a ghost whose own steps do reach him.
  let calls = 0;
  let wrong = 0;
  let r = pastGameFor("hard").init(PAST_DEALS.hard[0]!);
  let n = 0;
  const { events } = pastOracleEvents(PAST_DEALS.hard[0]!, "hard");
  while (!r.ended) {
    r = pastGameFor("hard").step(r, events[n]?.t === r.tick + 1 ? events[n++]! : null);
    for (const g of r.ghosts) {
      const k = pastCrossing(r, g);
      if (!k) continue;
      calls++;
      const p = pastGhostAt(g, r.lt + k, false);
      // No further off than he can run by then, and the crossing's own width.
      if (!p || Math.hypot(p.x - r.x, p.y - r.y) > k * PAST_LEVELS.hard.speed + PAST_CROSS_NEAR * U) wrong++;
    }
  }
  ok(calls > 0 && wrong === 0, `plan: a ghost is called only when its steps reach him (${calls} calls, ${wrong} wrong)`);
}
for (const level of LEVELS) {
  const list = PAST_DEALS[level].filter((_, i) => FULL || i % 8 === LEVELS.indexOf(level));
  const game = pastGameFor(level);
  for (const play of PAST_LAZY) {
    const got = list.map((seed) => game.score(pastLazyRun(seed, level, play)));
    const mean = got.reduce((a, b) => a + b, 0) / got.length;
    ok(Math.max(...got) < PAST_LAZY_MOST, `lazy: ${level}, ${play} never reaches ${PAST_LAZY_MOST} on a dealt seed (best ${Math.max(...got)})`);
    ok(play !== "wait" || mean < 80, `lazy: ${level}, waiting the ghosts out pays under 80 (${mean.toFixed(0)})`);
    if (process.argv.includes("--show")) console.log(`${level} ${play}: mean ${mean.toFixed(0)}, best ${Math.max(...got)}`);
  }
}

if (failures.length) {
  for (const f of [...new Set(failures)].slice(0, 30)) console.log(`  - ${f}`);
  console.log(`FAIL pastlives-check: ${failures.length} of ${checks} checks failed`);
  process.exit(1);
}
console.log(`PASS pastlives-check: ${checks} checks${FULL ? " (every dealt seed)" : ""}`);
