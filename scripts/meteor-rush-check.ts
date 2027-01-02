/**
 * Meteor snakeRev 19 (the rush, 31 Dec 2026; docs/arcade-standard/snake.md "snakeRev 19"):
 *  1. older stamps: 332 runs recorded on the code before this stamp replay and score exactly as they did;
 *  2. the skim: beside a rock or its own older tail, never its own neck, never touching; what the burst is worth;
 *  3. speed lanes, wormholes and the joined edges;
 *  4. a star's worth and a gold star's, falling as they wait; the score's two parts, and no loops;
 *  5. the tail: growth, the crash, the forgiven crash;
 *  6. two turns kept for the squares ahead; 7. the end, 200 and an untouched run;
 *  8. the deal: lanes, wormholes, rocks and stars on 400 boards a level, and no two boards alike.
 * The 200 proof of every dealt seed is meteor-rush-deal-check.
 */
import {
  isMeteorRush, METEOR_RUSH_STD_SPEC, meteorRushAhead, meteorRushBeside, meteorRushFar, meteorRushFast, meteorRushFor, meteorRushGoldWorth, meteorRushOnLane,
  meteorRushPace, meteorRushParts, meteorRushSkim, meteorRushStepTicks, meteorRushTurns, meteorRushWorth, RUSH_CELLS, SNAKE_REV_RUSH, type SnakeRushState,
} from "@/lib/arcade/meteorRush";
import {
  METEOR_RUSH_LEVELS, RUSH_FAST_MIN, RUSH_GOLD_MAX, RUSH_GOLD_MIN, RUSH_GOLD_POINTS, RUSH_HOLD_TICKS, RUSH_KEEP_PCT, RUSH_LANES, RUSH_SAFE_STEPS, RUSH_SKIM_OLD,
  RUSH_SKIM_SQUARES, RUSH_STAR_POINTS, RUSH_START_LEN, RUSH_WARP_TICKS, RUSH_WORTH_MAX, RUSH_WORTH_MIN,
} from "@/lib/arcade/meteorRushTuning";
import { SNAKE_INPUT_TURN, SNAKE_RUN_TICKS, SNAKE_V9_COLS as COLS, SNAKE_V9_ROWS as ROWS, snakeCheckpoint, snakeGameFor } from "@/lib/arcade/snake";
import { LEVELS, type Level } from "@/lib/levels/levels";
import { readLegacy, replayLegacy } from "./ladder-legacy-lib";
import { METEOR_RUSH_LEGACY } from "./meteor-rush-legacy-record";

let failed = 0;
let passed = 0;
const ok = (cond: boolean, label: string) => {
  if (cond) passed += 1;
  else { failed += 1; console.log(`FAIL ${label}`); }
};
const section = (name: string) => console.log(`\n== ${name}`);
const at = (row: number, col: number) => ((row + ROWS) % ROWS) * COLS + ((col + COLS) % COLS);

interface Board { level?: Level; head?: number; dir?: number; path?: number[]; rocks?: number[]; warps?: number[]; laneRows?: number[]; laneCols?: number[]; star?: number; over?: Partial<SnakeRushState>; ru?: Partial<SnakeRushState["ru"]> }
/** An empty board with one straight comet (or `path`, head first), its star out of the way. */
function board(b: Board = {}): SnakeRushState {
  const s = meteorRushFor(b.level ?? "normal").init(1) as SnakeRushState;
  const dir = b.dir ?? 0;
  const body = b.path ?? [b.head ?? at(20, 9)];
  if (!b.path) while (body.length < RUSH_START_LEN) body.push(meteorRushBeside(body[body.length - 1]!, (dir + 2) % 4));
  const star = b.star ?? at(1, 1);
  return {
    ...s, body, dir, nextDir: dir, rocks: b.rocks ?? [], rockSlots: [], warps: b.warps ?? [], golds: [], gold: -1, queue: [star, at(1, 17), at(32, 17)], cursor: 0, pellet: star, ...b.over,
    ru: { ...s.ru, laneRows: b.laneRows ?? [], laneCols: b.laneCols ?? [], ...b.ru },
  };
}
const stepper = (s: SnakeRushState) => meteorRushFor(s.ru.level);
/** Plays `n` squares, the turns pressed on the tick before each square's move; gives the state and the ticks each took. */
function squares(from: SnakeRushState, n: number, turns: Record<number, number> = {}): { s: SnakeRushState; ticks: number[] } {
  let s = from;
  const ticks: number[] = [];
  for (let i = 0; i < n && !s.dead; i++) {
    const head = s.body[0];
    const used = s.graceUsed;
    const from = s.tick;
    let first = true;
    while (s.body[0] === head && !s.dead && s.graceUsed === used) {
      const turn = first && turns[i] !== undefined ? { t: s.tick + 1, k: SNAKE_INPUT_TURN, a: turns[i]!, b: 0, c: 0, d: 0 } : null;
      first = false;
      s = stepper(s).step(s, turn) as SnakeRushState;
    }
    ticks.push(s.tick - from);
    if (s.graceUsed !== used) break;
  }
  return { s, ticks };
}
const crashed = (s: SnakeRushState) => s.dead || (s.graceUsed ?? 0) > 0;

section("1. older stamps");
{
  const runs = readLegacy(METEOR_RUSH_LEGACY).runs;
  ok(runs.length === 332, `332 legacy runs are on file (${runs.length})`);
  const revs = new Set(runs.map((r) => (r.puzzle as { snakeRev?: number }).snakeRev ?? 0));
  ok(Array.from({ length: SNAKE_REV_RUSH }, (_, i) => i).every((r) => revs.has(r)), `every stamp from none to ${SNAKE_REV_RUSH - 1} is on file (${[...revs].sort((a, b) => a - b).join(" ")})`);
  for (const [good, label] of replayLegacy(METEOR_RUSH_LEGACY)) { ok(good, label); console.log(label); }
}

section("2. the skim");
{
  const slow = METEOR_RUSH_LEVELS.normal.stepStart;
  const quick = meteorRushFast(slow);
  ok(quick * 2 === slow, `a burst's square takes half the time at the start (${quick} against ${slow})`);
  // Head at 20,9 going up; a rock beside the second square ahead.
  for (const [name, col, side] of [["left", 8, 1], ["right", 10, 2]] as const) {
    const s = board({ rocks: [at(18, col)] });
    const run = squares(s, 11);
    ok(!crashed(run.s) && run.s.ru.skims === 1, `a rock on the ${name} is one skim (${run.s.ru.skims})`);
    ok(run.ticks.join() === [slow, slow, ...Array(RUSH_SKIM_SQUARES).fill(quick), slow, slow].join(), `${name}: the burst starts on the very next square and lasts ${RUSH_SKIM_SQUARES} (${run.ticks.join(" ")})`);
    ok(squares(s, 2).s.ru.side === side, `${name}: the state says which side`);
  }
  ok(squares(board({ rocks: [at(18, 7), at(18, 11), at(21, 8 - 1)] }), 6).s.ru.skims === 0, "two squares away is no skim");
  ok(squares(board({ rocks: [at(18, 8), at(18, 10)] }), 2).s.ru.side === 3, "a gate between two rocks skims both sides");
  ok(crashed(squares(board({ rocks: [at(18, 9)] }), 2).s), "a rock dead ahead is a crash, not a skim");
  const wall = squares(board({ rocks: [at(18, 8), at(17, 8), at(16, 8), at(15, 8)] }), 13);
  ok(wall.s.ru.skims === 1 && wall.ticks.filter((t) => t === quick).length === 3 + RUSH_SKIM_SQUARES, `along a wall the burst is kept going, and is one skim (${wall.ticks.join(" ")})`);
  const second = squares(board({ rocks: [at(18, 8), at(9, 8)] }), 13);
  ok(second.s.ru.skims === 2, "a rock past the burst's end is a second skim");
  // Its own tail: a comet that turned back beside itself. The square beside the head is k squares old.
  const beside = (k: number) => {
    const path = [at(20, 9)];
    // Up beside an older leg going the other way: the leg one column right, k squares back along the body.
    const down = Math.trunc((k - 1) / 2);
    for (let i = 1; i <= down; i++) path.push(at(20 + i, 9));
    for (let i = down; i >= -6; i--) path.push(at(20 + i, 10));
    return path;
  };
  for (const down of [2, 3, 4, 5]) {
    const path = beside(2 * down + 1);
    const old = path.indexOf(at(20, 10));
    ok(old === 2 * down + 1 && meteorRushSkim([], path, 0) === (old >= RUSH_SKIM_OLD ? 2 : 0), `its tail ${old} squares old beside the head ${old >= RUSH_SKIM_OLD ? "is" : "is not"} a skim (from ${RUSH_SKIM_OLD})`);
  }
  // Turning on the spot can never be one: a U turn's neck is 3 squares old.
  const u = squares(board(), 6, { 1: 1, 2: 2 });
  ok(!crashed(u.s) && u.s.ru.skims === 0, "a quick U turn beside its own neck is no skim");
  // Across a joined edge the square beside is still beside.
  ok(meteorRushSkim([at(10, 18)], [at(10, 0), at(11, 0)], 0) === 1, "a rock across the joined edge is beside the comet too");
  const warp = squares(board({ warps: [at(18, 9), at(8, 5)], rocks: [at(8, 6)] }), 2);
  ok(warp.s.body[0] === at(8, 5) && warp.s.ru.skims === 0, "coming out of a wormhole beside a rock is no skim");
  ok(LEVELS.every((l) => METEOR_RUSH_LEVELS[l].stepMin - meteorRushFast(METEOR_RUSH_LEVELS[l].stepMin) >= 1 && meteorRushFast(METEOR_RUSH_LEVELS[l].stepMin) >= RUSH_FAST_MIN), "a burst is quicker than the quickest pace at every level, and never under three ticks a square");
}

section("3. lanes, wormholes, edges");
{
  const slow = METEOR_RUSH_LEVELS.normal.stepStart, quick = meteorRushFast(slow);
  ok(squares(board({ laneCols: [9] }), 4).ticks.every((t) => t === quick), "up a lane is quick");
  ok(squares(board({ laneCols: [9], dir: 2 }), 4).ticks.every((t) => t === quick), "down it too");
  ok(squares(board({ laneRows: [18] }), 4).ticks.every((t) => t === slow), "crossing a lane is not");
  const turn = squares(board({ laneRows: [18] }), 5, { 2: 1 });
  ok(turn.ticks.join() === [slow, slow, quick, quick, quick].join(), `turning on to a lane is quick from that turn (${turn.ticks.join(" ")})`);
  const w = squares(board({ warps: [at(18, 9), at(8, 5)] }), 3);
  ok(w.s.body[0] === at(7, 5) && w.s.dir === 0 && w.ticks[2] === slow + RUSH_WARP_TICKS && w.s.warpsUsed === 1, "a wormhole brings it out of its twin, still going the same way, after a short wait");
  for (const [dir, head, to] of [[0, at(0, 9), at(33, 9)], [1, at(20, 18), at(20, 0)], [2, at(33, 9), at(0, 9)], [3, at(20, 0), at(20, 18)]] as const) {
    const s = squares(board({ dir, head }), 1).s;
    ok(s.body[0] === to && !crashed(s), `off the ${["top", "right", "bottom", "left"][dir]} edge is on at the other side`);
  }
}

section("4. worth and score");
{
  ok(meteorRushWorth(100, 100) === RUSH_WORTH_MAX && meteorRushWorth(100, 101) === RUSH_WORTH_MAX - 1 && meteorRushWorth(0, 9999) === RUSH_WORTH_MIN, "a star falls by one every tick to its least");
  const life = METEOR_RUSH_LEVELS.normal.goldLife;
  ok(meteorRushGoldWorth(0, life, 0) === RUSH_GOLD_MAX && meteorRushGoldWorth(0, life, life) === RUSH_GOLD_MIN, "a gold star falls to its least as it goes");
  ok(RUSH_GOLD_MAX === 2 * RUSH_WORTH_MAX, "a gold star starts at two fresh stars");
  // Straight at a star 5 squares ahead.
  const near = squares(board({ star: at(15, 9) }), 5).s;
  const lateStar = squares(board({ star: at(15, 9), ru: { starAt: -100 } }), 5).s;
  ok(near.eaten === 1 && near.ru.worth === RUSH_WORTH_MAX - near.tick && near.ru.starAt === near.tick, `a star pays what it is worth on the tick it is reached (${near.ru.worth})`);
  ok(lateStar.ru.worth === near.ru.worth - 100, "a hundred ticks later it pays a hundred less");
  const gold = squares(board({ over: { gold: at(15, 9), goldEnd: 200, golds: [{ cell: at(15, 9), tick: 0 }], goldAt: 1 } }), 5).s;
  ok(gold.goldsEaten === 1 && gold.eaten === 0 && gold.ru.goldWorth === meteorRushGoldWorth(0, life, gold.tick) && gold.ru.grow === 0, "a gold star pays into its own part and adds no tail");
  ok(METEOR_RUSH_STD_SPEC.parts.map((p) => `${p.key} ${p.max}`).join() === `core ${RUSH_STAR_POINTS},gold ${RUSH_GOLD_POINTS}` && RUSH_STAR_POINTS + RUSH_GOLD_POINTS === 200, "two parts, 150 + 50 = 200, and none for loops");
  // Every step up in worth is worth points: no shelf anywhere below the top.
  for (const level of LEVELS) {
    const lv = METEOR_RUSH_LEVELS[level];
    const s = board({ level });
    const score = (worth: number, g: number) => stepper(s).score({ ...s, acted: 1, ru: { ...s.ru, worth, goldWorth: g } });
    let shelf = 0;
    for (let w = 200; w <= lv.starsFull; w += 200) if (score(w, 0) <= score(w - 200, 0) && score(w, 0) < RUSH_STAR_POINTS && w > 200) shelf += 1;
    ok(shelf === 0 && score(lv.starsFull, lv.goldFull) === 200 && score(lv.starsFull - 80, lv.goldFull) < 200, `${level}: every half star more is more points, right up to 200`);
    ok(score(lv.starsFull * 3, 0) === RUSH_STAR_POINTS && score(0, lv.goldFull * 3) === RUSH_GOLD_POINTS, `${level}: neither part stands in for the other`);
  }
  // A closed loop round a star is just tail: it takes nothing and pays nothing.
  const ring = squares(board({ star: at(18, 10) }), 12, { 4: 1, 6: 2 }).s;
  ok(ring.eaten === 0 && ring.ru.worth === 0, "going round a star pays nothing");
}

section("5. the tail");
{
  for (const level of LEVELS) {
    const lv = METEOR_RUSH_LEVELS[level];
    const s = squares(board({ level, star: at(18, 9) }), 12).s;
    ok(s.body.length === RUSH_START_LEN + lv.growth && s.eaten === 1, `${level}: a star adds ${lv.growth} squares (${s.body.length - RUSH_START_LEN})`);
  }
  ok(METEOR_RUSH_LEVELS.normal.growth === 3, "three a star on Normal");
  // A long comet across its own way.
  const across = [at(20, 9), at(21, 9), at(22, 9), at(22, 8), at(21, 8), at(20, 8), at(19, 8), at(18, 8), at(18, 9), at(18, 10), at(18, 11)];
  const hit = squares(board({ path: [...across] }), 3).s;
  ok((hit.graceUsed ?? 0) === 1 && !hit.dead && hit.body.length === Math.max(6, Math.ceil((across.length * RUSH_KEEP_PCT) / 100)) && hit.stunTo === hit.tick + RUSH_HOLD_TICKS && hit.ru.safe === RUSH_SAFE_STEPS, "its own tail ahead is a crash: held a second, the tail halved, a few squares safe");
  ok(squares(board({ path: [...across], over: { grace: 0 } }), 3).s.dead, "with no saves left it ends the run");
  const freed = squares(hit, RUSH_SAFE_STEPS).s;
  ok((freed.graceUsed ?? 0) === 1 && !freed.dead, "the way out of the crash is safe");
  const score = stepper(hit).score(hit);
  ok(score === stepper(hit).score({ ...hit, graceUsed: 0 }) , "a forgiven crash takes no points");
}

section("6. the turns kept");
{
  ok(meteorRushTurns(0, [], 1).join() === "1" && meteorRushTurns(0, [1], 2).join() === "1,2", "two turns are kept, so a quick U turn is two swipes");
  ok(meteorRushTurns(0, [], 2).length === 0 && meteorRushTurns(0, [], 0).length === 0, "straight back and straight on are nothing");
  ok(meteorRushTurns(0, [1, 2], 0).join() === "1,0", "a third swipe changes the last one");
  ok(meteorRushTurns(0, [1], 3).join() === "3", "the opposite of the queued turn replaces it");
  const s = squares(board(), 1).s;
  const pressed = stepper(s).step(s, { t: s.tick + 1, k: SNAKE_INPUT_TURN, a: 1, b: 0, c: 0, d: 0 }) as SnakeRushState;
  const played = squares(pressed, 1).s;
  ok(played.dir === 1 && played.body[0] === at(19, 10), "a swipe turns the comet on the very next square");
}

section("7. the end, 200 and an untouched run");
{
  for (const level of LEVELS) {
    const lv = METEOR_RUSH_LEVELS[level];
    const s = board({ level, star: at(15, 9), ru: { worth: lv.starsFull - 100, goldWorth: lv.goldFull } });
    const end = squares({ ...s, acted: 1 }, 5).s;
    ok(end.ru.done === 1 && !end.dead && stepper(s).isOver(end) && stepper(s).score(end) === 200 && end.endedTick === end.tick, `${level}: the run ends at 200 the moment both parts are full`);
    const game = meteorRushFor(level);
    let idle = game.init(12) as SnakeRushState;
    while (!game.isOver(idle)) idle = game.step(idle, null) as SnakeRushState;
    ok(game.score(idle) === 0, `${level}: an untouched run scores 0 (${game.score(idle)})`);
  }
  ok(snakeGameFor(SNAKE_REV_RUSH, "hard").init(7).ru?.level === "hard" && !isMeteorRush(snakeGameFor(18, "hard").init(7)), "snakeGameFor plays the rush on snakeRev 19 and only there");
}

section("8. the deal");
for (const level of LEVELS) {
  const lv = METEOR_RUSH_LEVELS[level];
  const game = meteorRushFor(level);
  const bad: Record<string, number[]> = { lanes: [], warps: [], rocks: [], gaps: [], stars: [], golds: [], start: [], shut: [], twice: [] };
  const seen = new Set<string>();
  let same = 0, sameStar = 0, last: SnakeRushState | null = null;
  for (let i = 0; i < 400; i++) {
    const seed = 900_001 + i * 7919;
    const s = game.init(seed) as SnakeRushState;
    if (JSON.stringify(game.init(seed)) !== JSON.stringify(s)) bad.twice!.push(seed);
    const { laneRows, laneCols } = s.ru;
    const warps = s.warps ?? [], rocks = s.rocks ?? [], slots = s.rockSlots ?? [], golds = s.golds ?? [];
    const all = [...rocks, ...slots.map((r) => r.cell)];
    if (laneRows.length + laneCols.length !== RUSH_LANES || !laneRows.length || !laneCols.length) bad.lanes!.push(seed);
    if (warps.length !== lv.warps * 2 || warps.some((m) => meteorRushOnLane(s.ru, m, 0) || meteorRushOnLane(s.ru, m, 1)) || warps.some((m, k) => k % 2 === 0 && meteorRushFar(m, warps[k + 1]!) < 14)) bad.warps!.push(seed);
    if (all.some((c) => meteorRushOnLane(s.ru, c, 0) || meteorRushOnLane(s.ru, c, 1) || warps.includes(c)) || new Set(all).size !== all.length) bad.rocks!.push(seed);
    // No square anywhere is a dead end once every rock is down: each free square has two free sides at least.
    const wall = new Set(all);
    for (let c = 0; c < RUSH_CELLS; c++) if (!wall.has(c) && [0, 1, 2, 3].filter((d) => !wall.has(meteorRushBeside(c, d))).length < 2) { bad.gaps!.push(seed); break; }
    const reach = new Set([s.body[0]!]);
    for (const c of reach) for (let d = 0; d < 4; d++) { const n = meteorRushBeside(c, d); if (!wall.has(n)) reach.add(n); }
    if (reach.size !== RUSH_CELLS - wall.size) bad.shut!.push(seed);
    if (s.queue.length < 60 || s.queue.some((c) => wall.has(c) || warps.includes(c)) || s.queue.some((c, k) => k > 0 && meteorRushFar(c, s.queue[k - 1]!) < 5)) bad.stars!.push(seed);
    if (golds.length < 6 || golds.some((g) => wall.has(g.cell) || warps.includes(g.cell)) || golds.some((g, k) => k > 0 && g.tick < golds[k - 1]!.tick + lv.goldLife)) bad.golds!.push(seed);
    if (Array.from({ length: 3 }, (_, k) => k).reduce<number[]>((a) => [...a, meteorRushAhead(s, s.dir, a[a.length - 1] ?? s.body[0]!).cell], []).some((c) => wall.has(c))) bad.start!.push(seed);
    seen.add(JSON.stringify([laneRows, laneCols, warps, rocks]));
    if (last) {
      same += rocks.filter((c) => last!.rocks!.includes(c)).length / Math.max(1, rocks.length);
      sameStar += s.queue.slice(0, 20).filter((c, k) => c === last!.queue[k]).length;
    }
    last = s;
  }
  for (const [what, seeds] of Object.entries(bad)) ok(seeds.length === 0, `${level}: 400 boards, ${what} (not: ${seeds.slice(0, 4).join(", ")})`);
  ok(seen.size === 400, `${level}: 400 different boards (${seen.size})`);
  ok(same / 399 < 0.12 && sameStar / 399 < 0.2, `${level}: one board says nothing about the next (${Math.round((same / 399) * 100)} % of its rocks shared, ${(sameStar / 399).toFixed(2)} of the first 20 stars)`);
  const s = game.init(5) as SnakeRushState;
  ok(meteorRushPace(s) === lv.stepStart && meteorRushPace({ ...s, eaten: 999 }) === lv.stepMin && meteorRushStepTicks({ ...s, ru: { ...s.ru, laneRows: [], laneCols: [] } }) === lv.stepStart, `${level}: the pace goes from ${lv.stepStart} to ${lv.stepMin} ticks a square`);
  ok(snakeCheckpoint(s).checksum !== snakeCheckpoint({ ...s, ru: { ...s.ru, burst: 1 } }).checksum && s.tick < SNAKE_RUN_TICKS, `${level}: the checksum carries the burst`);
}

console.log(`\n${failed ? "FAIL" : "PASS"} meteor-rush-check: ${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
