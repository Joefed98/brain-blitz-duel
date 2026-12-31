/**
 * Computer players for Meteor's snakeRev 19 (the rush). Each finds the quickest route in ticks with a search over squares,
 * headings and a skim's burst, then plays it through the real step function under a person's limits: a wait before it acts
 * on anything new, and a least time between presses. The weaker ones know fewer of the ways to be quick, see less and slip.
 * Bots, not people: they show how far apart different play lands, never what a person will score.
 */
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import { rngBelow } from "../src/lib/arcade/engine";
import {
  isMeteorRush,
  meteorRushAhead,
  meteorRushBeside,
  meteorRushFalling,
  meteorRushFar,
  meteorRushFast,
  meteorRushFor,
  meteorRushGoldWorth,
  meteorRushLv,
  meteorRushOnLane,
  meteorRushPace,
  meteorRushScore,
  meteorRushStepTicks,
  meteorRushWorth,
  RUSH_CELLS,
  type SnakeRushState,
} from "../src/lib/arcade/meteorRush";
import { RUSH_GOLD_POINTS, RUSH_SKIM_OLD, RUSH_SKIM_SQUARES, RUSH_STAR_POINTS, RUSH_WARP_TICKS } from "../src/lib/arcade/meteorRushTuning";
import type { Level } from "../src/lib/levels/levels";

export interface RushPlayer {
  name: string;
  /** Ticks before it acts on a new star, a gold star or a falling rock, and up to this many more. */
  react: number;
  reactMore: number;
  /** Ticks between presses. */
  gap: number;
  /** What it uses on purpose. */
  lanes: boolean;
  warps: boolean;
  skims: boolean;
  /** Turns in a thousand that come a square late, and that go the wrong way. */
  late: number;
  wrong: number;
  /** Plans in a thousand made without looking where the tail is. */
  blind: number;
  /** How it treats a gold star: weighs it up, or always goes for it. */
  gold: "weigh" | "always";
  /** Of a thousand times it is about to hit something it can see, how often it swerves. */
  swerve: number;
  /** Looks for room round the star before it goes. */
  room: number;
  /** How much it minds arriving with something close ahead. */
  care: number;
  /** What a tick is worth when it weighs two routes, in ten-thousandths of a point. */
  haste: number;
}

const base: RushPlayer = { name: "", react: 15, reactMore: 0, gap: 9, lanes: true, warps: true, skims: true, late: 0, wrong: 0, blind: 0, gold: "weigh", swerve: 1000, room: 60, care: 0.6, haste: 500 };
/** The one that proves 200: a person's limits and no slips. */
export const PROVER: RushPlayer = { ...base, name: "prover" };
/** The three Joe asked to see. */
export const BEGINNER: RushPlayer = { ...base, name: "beginner", react: 34, reactMore: 22, gap: 15, lanes: false, warps: false, skims: false, late: 170, wrong: 25, blind: 140, gold: "always", swerve: 620, room: 0 };
export const STEADY: RushPlayer = { ...base, name: "steady", react: 24, reactMore: 14, gap: 12, lanes: true, warps: true, skims: false, late: 60, wrong: 5, blind: 25, gold: "always", swerve: 880, room: 30 };
export const STRONG: RushPlayer = { ...base, name: "strong", react: 18, reactMore: 6, gap: 10, late: 18, wrong: 0, blind: 4, swerve: 970 };
export const PLAYERS = [BEGINNER, STEADY, STRONG] as const;

const HORIZON = 900;
const KEYS = RUSH_CELLS * 4 * (RUSH_SKIM_SQUARES + 1) * 2;

interface Route { ticks: number; dirs: number[]; end: number; endDir: number; moves: number }

/** One search's working space, used again and again. */
const seen = new Int32Array(KEYS);
let stamp = 0;
const buckets: number[][] = Array.from({ length: HORIZON + 80 }, () => []);
const nCell = new Int32Array(1 << 17), nDir = new Int32Array(1 << 17), nBurst = new Int32Array(1 << 17), nMoves = new Int32Array(1 << 17), nPrev = new Int32Array(1 << 17), nLast = new Int32Array(1 << 17);
const rockAt = new Int32Array(RUSH_CELLS);
const tailAt = new Int32Array(RUSH_CELLS);
const pairOf = new Int32Array(RUSH_CELLS);
const BESIDE = new Int32Array(RUSH_CELLS * 4);
for (let c = 0; c < RUSH_CELLS; c++) for (let d = 0; d < 4; d++) BESIDE[c * 4 + d] = meteorRushBeside(c, d);

interface From { cell: number; dir: number; burst: number; moves: number; wait: number; last: number }

/**
 * The quickest ways to `goal`: up to four, one for each way of arriving, soonest first. `who` says what it knows of; `tail`
 * false forgets the tail. `wait` is ticks already spent on the square being left.
 */
function routes(s: SnakeRushState, who: RushPlayer, goal: number, from: From, tail: boolean, most = 4): Route[] {
  const pace = meteorRushPace(s);
  const fast = meteorRushFast(pace);
  rockAt.fill(1 << 30);
  for (const c of s.rocks ?? []) rockAt[c] = -1;
  for (const f of meteorRushFalling(s)) rockAt[f.cell] = f.tick - s.tick;
  tailAt.fill(-1);
  for (let i = s.body.length - 1; i >= 0; i--) tailAt[s.body[i]!] = i;
  const full = s.body.length + s.ru.grow;
  pairOf.fill(-1);
  const warps = s.warps ?? [];
  warps.forEach((c, i) => { pairOf[c] = warps[i ^ 1]!; });
  stamp += 1;
  for (const b of buckets) b.length = 0;
  let count = 0;
  const push = (t: number, cell: number, dir: number, burst: number, moves: number, prev: number, last: number) => {
    if (t >= HORIZON || count >= nCell.length) return;
    nCell[count] = cell; nDir[count] = dir; nBurst[count] = burst; nMoves[count] = moves; nPrev[count] = prev; nLast[count] = last;
    buckets[t]!.push(count++);
  };
  push(0, from.cell, from.dir, from.burst, from.moves, -1, -from.last);
  const found: Route[] = [];
  const came = [false, false, false, false];
  const rows = s.ru.laneRows, cols = s.ru.laneCols;
  for (let t = 0; t < HORIZON && found.length < most; t++) {
    const list = buckets[t]!;
    for (let q = 0; q < list.length; q++) {
      const n = list[q]!;
      const cell = nCell[n]!, dir = nDir[n]!, burst = nBurst[n]!, moves = nMoves[n]!, last = nLast[n]!;
      const close = t - last < who.gap ? 1 : 0;
      const key = ((cell * 4 + dir) * (RUSH_SKIM_SQUARES + 1) + burst) * 2 + close;
      if (seen[key] === stamp) continue;
      seen[key] = stamp;
      if (cell === goal && nPrev[n]! >= 0) {
        if (came[dir]) continue;
        came[dir] = true;
        const dirs: number[] = [];
        for (let x = n; nPrev[x]! >= 0; x = nPrev[x]!) dirs.push(nDir[x]!);
        found.push({ ticks: t, dirs: dirs.reverse(), end: cell, endDir: dir, moves });
        if (found.length >= most) break;
        continue;
      }
      for (const turn of [0, 1, 3]) {
        if (turn && close) continue;
        const nd = (dir + turn) & 3;
        const mouth = BESIDE[cell * 4 + nd]!;
        const pair = pairOf[mouth]!;
        if (pair >= 0 && !who.warps) continue;
        const to = pair >= 0 ? pair : mouth;
        const lane = nd % 2 ? rows.includes(Math.trunc(cell / 19)) : cols.includes(cell % 19);
        const quick = burst > 0 || (lane && who.lanes);
        let cost = quick ? fast : pace;
        if (moves === from.moves) cost = Math.max(1, cost - from.wait);
        const arrive = t + cost;
        if (rockAt[to]! <= arrive + 2) continue;
        const i = tailAt[to]!;
        if (tail && i >= 0 && i + (moves - from.moves) + 1 < full + from.moves && i + moves < full) continue;
        let nb = Math.max(0, burst - 1);
        if (pair < 0 && who.skims) {
          for (const side of [1, 3]) {
            const by = BESIDE[to * 4 + ((nd + side) & 3)]!;
            const j = tailAt[by]!;
            if (rockAt[by]! <= arrive || (j >= 0 && j + moves + 1 >= RUSH_SKIM_OLD && j + moves + 1 < full)) nb = RUSH_SKIM_SQUARES;
          }
        }
        push(arrive + (pair >= 0 ? RUSH_WARP_TICKS : 0), to, nd, nb, moves + 1, n, turn ? t : last);
      }
    }
  }
  return found;
}

/** Squares that can be reached from `cell` once `moves` moves have been made (up to `most`). */
const mark = new Int32Array(RUSH_CELLS);
let markAt = 0;
function room(s: SnakeRushState, cell: number, moves: number, path: readonly number[], most: number): number {
  markAt += 1;
  const full = s.body.length + s.ru.grow;
  for (const c of s.rocks ?? []) mark[c] = markAt;
  for (const f of meteorRushFalling(s)) mark[f.cell] = markAt;
  for (let i = 0; i < s.body.length; i++) if (i + moves < full) mark[s.body[i]!] = markAt;
  let c = s.body[0]!;
  for (const d of path) { c = meteorRushAhead(s, d, c).cell; mark[c] = markAt; }
  const stack = [cell];
  mark[cell] = markAt;
  let n = 0;
  while (stack.length && n < most) {
    const at = stack.pop()!;
    n += 1;
    for (let d = 0; d < 4; d++) {
      const to = BESIDE[at * 4 + d]!;
      if (mark[to] === markAt) continue;
      mark[to] = markAt;
      stack.push(to);
    }
  }
  return n;
}

export interface RushRun {
  events: ArcadeInputEvent[];
  state: SnakeRushState;
  score: number;
  /** Times the quickest way to a new star was blocked by the tail, of how many looked at. */
  blocked: number;
  looked: number;
  /** Gold stars left for the star, of those that could have been reached. */
  leftGold: number;
  couldGold: number;
  /** Squares moved in a burst, along a lane, in all. */
  burstSquares: number;
  laneSquares: number;
  squares: number;
  /** Crashes: into the tail, a rock. */
  tailCrashes: number;
  rockCrashes: number;
}

export function playRush(level: Level, seed: number, who: RushPlayer, luck = 1, measure = false): RushRun {
  const game = meteorRushFor(level);
  const lv = meteorRushLv(game.init(seed) as SnakeRushState);
  let rng = (seed * 31 + luck * 7919) | 0;
  const draw = (n: number) => { const d = rngBelow(rng, n); rng = d.state; return d.value; };
  const starRate = RUSH_STAR_POINTS / lv.starsFull;
  const goldRate = RUSH_GOLD_POINTS / lv.goldFull;
  let s = game.init(seed) as SnakeRushState;
  const events: ArcadeInputEvent[] = [];
  const run: RushRun = { events, state: s, score: 0, blocked: 0, looked: 0, leftGold: 0, couldGold: 0, burstSquares: 0, laneSquares: 0, squares: 0, tailCrashes: 0, rockCrashes: 0 };
  let plan: number[] = [];
  let think = who.react + (who.reactMore ? draw(who.reactMore) : 0);
  let asked = true;
  let lastPress = -99;
  let slot = s.rockSlot ?? 0;
  let warned = 0;
  const ask = (more: number) => { asked = true; think = Math.max(asked ? 0 : think, s.tick + more); };
  const reaction = () => who.react + (who.reactMore ? draw(who.reactMore) : 0);

  /** What the comet would hit going `d` next: a rock or its tail. */
  const hits = (d: number) => {
    const { cell } = meteorRushAhead(s, d);
    const i = s.body.indexOf(cell);
    return (s.rocks ?? []).includes(cell) || (s.ru.safe <= 0 && i > 0 && (i < s.body.length - 1 || s.ru.grow > 0)) || meteorRushFalling(s).some((f) => f.cell === cell && f.tick - s.tick < 30);
  };
  /** Whether a square will be a rock or tail once a route is flown. */
  const shut = (route: Route, cell: number) => {
    if ((s.rocks ?? []).includes(cell) || meteorRushFalling(s).some((f) => f.cell === cell)) return true;
    const i = s.body.indexOf(cell);
    return i >= 0 && i + route.moves < s.body.length + s.ru.grow;
  };
  let faced = -1;
  let calm = true;

  const choose = () => {
    const from: From = { cell: s.body[0]!, dir: s.dir, burst: s.ru.burst, moves: 0, wait: s.sinceMove, last: s.tick - lastPress };
    const inside = s.ru.inside;
    if (inside) from.wait -= inside;
    if (s.stunTo !== undefined && s.tick < s.stunTo) from.wait = -(s.stunTo - s.tick);
    const tail = !(who.blind && draw(1000) < who.blind);
    const pick = (goal: number): Route | null => {
      const list = routes(s, who, goal, from, tail, who.room ? 4 : 1);
      if (!list.length) return null;
      if (!who.room) return list[0]!;
      // The way of arriving that leaves room to go on: a clear way straight ahead while it finds the next star, and space.
      const pace = meteorRushPace(s);
      const cost = (r: Route) => {
        const space = room(s, r.end, r.moves, r.dirs, who.room * 3);
        let clear = 0;
        for (let c = r.end; clear < 4; clear++) { c = BESIDE[c * 4 + r.endDir]!; if (shut(r, c)) break; }
        return r.ticks + (4 - clear) * pace * who.care + (space < who.room ? 2000 : space < who.room * 2 ? 200 : 0);
      };
      const best = list.map((r) => ({ r, c: cost(r) })).sort((a, b) => a.c - b.c)[0]!;
      return best.c >= 2000 ? null : best.r;
    };
    const star = pick(s.pellet);
    if (measure && s.ru.starAt === s.tick - who.react) {
      run.looked += 1;
      const free = routes(s, who, s.pellet, from, false, 1)[0];
      if (free && (!star || star.ticks > free.ticks + 1)) run.blocked += 1;
    }
    let best = star;
    const gold = s.gold ?? -1;
    if (gold >= 0) {
      const toGold = pick(gold);
      const left = (s.goldEnd ?? 0) - s.tick;
      if (toGold && toGold.ticks < left - 1) {
        if (who.gold === "always") best = toGold;
        else {
          const pace = meteorRushPace(s) * 0.8;
          const legTicks = meteorRushFar(gold, s.pellet) * pace;
          const now = s.tick;
          const starWorth = (t: number) => starRate * meteorRushWorth(s.ru.starAt, Math.round(now + t));
          const goldWorth = (t: number) => (t < left - 1 ? goldRate * meteorRushGoldWorth(s.ru.goldFrom, lv.goldLife, Math.round(now + t)) : 0);
          const haste = who.haste / 10_000;
          const goldFirst = goldWorth(toGold.ticks) + starWorth(toGold.ticks + legTicks) - haste * (toGold.ticks + legTicks);
          const st = star?.ticks ?? 1e6;
          const starOnly = star ? starWorth(st) - haste * st : -1e6;
          const both = star ? starWorth(st) + goldWorth(st + legTicks) - haste * (st + legTicks) : -1e6;
          run.couldGold += 1;
          if (goldFirst > Math.max(starOnly, both)) best = toGold;
          else run.leftGold += 1;
        }
      }
    }
    if (best) { plan = best.dirs; return; }
    // Nothing reached: the way with the most room, one square at a time.
    plan = [];
    let most = -1, way = s.dir;
    for (const turn of [0, 1, 3]) {
      const d = (s.dir + turn) & 3;
      const { cell } = meteorRushAhead(s, d);
      if ((s.rocks ?? []).includes(cell) || meteorRushFalling(s).some((f) => f.cell === cell) || (s.body.includes(cell) && s.body.indexOf(cell) < s.body.length - 1)) continue;
      const n = room(s, cell, 1, [d], 400) + (turn ? 0 : 3);
      if (n > most) { most = n; way = d; }
    }
    plan = [way];
    ask(1);
  };

  while (!game.isOver(s)) {
    if (asked && s.tick >= think) { asked = false; choose(); }
    // The press for the square ahead.
    let press = -1;
    const want = plan[0];
    const coming = s.ru.turns[0] ?? s.dir;
    if (want !== undefined && want !== coming && s.ru.turns.length === 0 && s.tick + 1 - lastPress >= who.gap) {
      const roll = who.late || who.wrong ? draw(1000) : 1000;
      if (roll < who.late) { plan = []; ask(10 + draw(8)); }
      else if (roll < who.late + who.wrong) { press = (want + 2) % 4; plan = []; ask(12 + draw(10)); if (press === (s.dir + 2) % 4) press = -1; }
      else press = want;
    } else if (want === undefined && !asked) ask(who.name === "prover" ? 0 : 4);
    // About to hit something it has long been able to see: a swerve to the roomier side, no plan needed.
    const next = press >= 0 ? press : coming;
    if (press < 0 && s.ru.turns.length === 0 && s.tick + 1 - lastPress >= who.gap && hits(next)) {
      if (faced !== s.body[0]) { faced = s.body[0]!; calm = draw(1000) < who.swerve; }
      if (calm) {
        const ways = [1, 3].map((t) => (s.dir + t) & 3).filter((d) => !hits(d)).map((d) => ({ d, n: room(s, meteorRushAhead(s, d).cell, 1, [d], 400) })).sort((a, b) => b.n - a.n);
        if (ways[0]) { press = ways[0].d; plan = []; if (!asked) ask(who.name === "prover" ? 1 : 6); }
      }
    }
    let input: ArcadeInputEvent | null = null;
    if (press >= 0) { input = { t: s.tick + 1, k: 4, a: press, b: 0, c: 0, d: 0 }; events.push(input); lastPress = s.tick + 1; }
    const before = s;
    s = game.step(s, input) as SnakeRushState;
    if (!isMeteorRush(s)) throw new Error("not snakeRev 19");
    if (s.body !== before.body && s.body[0] !== before.body[0]) {
      run.squares += 1;
      if (before.ru.burst > 0) run.burstSquares += 1;
      if (meteorRushOnLane(before.ru, before.body[0]!, s.dir)) run.laneSquares += 1;
      if (plan.length) { if (plan[0] === s.dir) plan.shift(); else { plan = []; ask(3); } }
    }
    if ((s.graceUsed ?? 0) > (before.graceUsed ?? 0) || (s.dead && !before.dead)) { if (s.rockHit) run.rockCrashes += 1; else run.tailCrashes += s.ru.mark?.kind === "crash" ? 1 : 0; plan = []; ask(reaction()); }
    if (s.eaten !== before.eaten) { plan = plan.length && s.gold !== undefined && s.gold >= 0 ? plan : []; ask(reaction()); }
    if (s.gold !== before.gold) { if ((s.gold ?? -1) < 0) { plan = s.goldsEaten !== before.goldsEaten || plan.length === 0 ? [] : plan; ask(s.goldsEaten !== before.goldsEaten ? 2 : 6); } else ask(reaction()); }
    // A new shadow on the way.
    const falling = meteorRushFalling(s).length + (s.rockSlot ?? 0);
    if (falling > warned) { warned = falling; ask(reaction()); }
    slot = s.rockSlot ?? slot;
  }
  run.state = s;
  run.score = meteorRushScore(s);
  return run;
}

export const meanOf = (a: readonly number[]) => a.reduce((x, y) => x + y, 0) / Math.max(1, a.length);
export { meteorRushStepTicks };
