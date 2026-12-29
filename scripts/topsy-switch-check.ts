/**
 * topsy-switch-check (gravityRev 10, 22 Dec 2026, docs/gameplay/games/gravity.md): switch cups and no tilt limits.
 *
 *  1. Every bank board: counts, distinct squares, clear ground round the pivoting wall, no ball home on the opening tilt, and
 *     par is exact: the shared rules clear it on the stored route and a breadth-first search with the real switches finds
 *     nothing shorter. The switches change the plan: with any one dead, or the wall turned from the start, par can't be met.
 *  2. The search and the shared rules agree tilt for tilt on random play (Undo and Reset included).
 *  3. Every board scores 200 (150 + speed 30 + tilts 20) through the room's and practice's grading, at a person's pace.
 *  4. The rules: a waiting wall, the order of several switches, a chain to rest, a filled switch never fires twice, Undo and
 *     Reset through a chain, automatic rolls never counted, no limit however many tilts, a tilt that moves nothing is free.
 *  5. Unfinished: 0 untouched, never over 130, wasted tilts take it down. Efficiency is 0 at 1.5 x par.
 *  6. Rooms deal by seed, easiest board first; the routes stay on the server; gravityRev 8 and 9 deal and grade as before.
 */
import { TOPSY_BAR_MS, TOPSY_PACE, TOPSY_SPIN_MS, TOPSY_SWITCH_LEVELS } from "../src/lib/levels/pattern/gravity.levels";
import { pinPrePatternDec22 } from "../src/lib/duel/patternDec22";
import { splitPuzzle } from "../src/lib/duel/secrets";
import { TOPSY_HOME, replayTopsy, replayTopsyPuzzle, topsyBarCells, topsyBarPath, topsyMove, topsyStart, trayDir, type TopsyBoard, type TopsyState } from "../src/lib/duel/topsy";
import { TOPSY_SWITCH_BANK } from "../src/lib/duel/topsySwitchBank.server";
import { readTopsySwitchEntry } from "../src/lib/duel/topsySwitch.server";
import type { GravityDir, GravityPuzzleData } from "../src/lib/duel/types";
import { TOPSY_BANK_LEVELS, fastSim, fewestTilts, switchTests } from "./topsy-switch-bank";
import { checker, is200, partsOf, practiceGrade, roomDeal, roomGrade } from "./pattern-dec22-lib";

const c = checker("topsy-switch-check");
pinPrePatternDec22(false);
type Dealt = GravityPuzzleData & { boards: TopsyBoard[] };
const DIRS: GravityDir[] = ["U", "R", "D", "L"];
let seed = 7;
const rnd = (n: number) => { seed = (Math.imul(seed, 1103515245) + 12345) >>> 0; return (seed >>> 8) % n; };
/** How long a route takes at a person's pace, with every roll, wall turn and tray turn shown to its end. */
function paced(b: TopsyBoard, route: string): number {
  let s = topsyStart(b), ms = TOPSY_PACE.boardMs;
  for (const d of route) {
    const m = topsyMove(b, s, d as GravityDir);
    s = m.state;
    ms += TOPSY_PACE.tiltMs;
    // A lone roll can be watched while the next tilt is chosen; a chain can't.
    if (m.phases.length > 1) for (const p of m.phases) ms += p.kind === "roll" ? 90 + 45 * Math.max(0, ...p.out.paths.map((q) => q.length - 1)) : p.kind === "bar" ? TOPSY_BAR_MS : TOPSY_SPIN_MS;
  }
  return ms;
}
const HOLD = 900;

for (const level of TOPSY_BANK_LEVELS) {
  const L = TOPSY_SWITCH_LEVELS[level], bank = TOPSY_SWITCH_BANK[level].map(readTopsySwitchEntry);
  let shape = 0, exact = 0, plan = 0, same = 0, room = 0, practice = 0, parts150 = 0;
  const times: number[] = [];
  const deal = roomDeal("gravity", level, 3) as Dealt;
  bank.forEach(({ board: b, min, route }, at) => {
    const ground = b.bar ? [...topsyBarCells(b.bar, false), ...topsyBarPath(b.bar)] : [];
    const all = [...b.walls, ...b.starts, ...b.holes];
    const drops = DIRS.some((d) => topsyMove(b, topsyStart(b), d).dropped.length);
    if (b.starts.length === L.balls && b.holes.length === L.balls && Boolean(b.bar) === L.bar && (b.spins?.length ?? 0) === L.spins && new Set(all).size === all.length && all.every((x) => x >= 0 && x < 100 && !ground.includes(x)) && min >= L.minTilts[0] && min <= L.minTilts[1] && !drops) shape++;
    const r = replayTopsy([b], route.split("") as GravityDir[], undefined, undefined, true);
    if (r.solved && r.tilts === min && route.length === min && fewestTilts(b, min - 1) === null) exact++;
    const t = switchTests(b, min);
    if (!L.bar && !L.spins ? true : t.dead && t.early && t.order && t.chain) plan++;
    // Random play, both ways.
    const sim = fastSim(b);
    let s: TopsyState = topsyStart(b), f = sim.start(), ok = true;
    for (let i = 0; i < 40 && ok; i++) {
      const d = rnd(4), m = topsyMove(b, s, DIRS[d]!), g = sim.move(f, d);
      s = m.state; f = g.state;
      ok = m.moved === g.moved && s.balls.join() === f.balls.map((x) => (x === 100 ? TOPSY_HOME : x)).join() && ((((s.turns ?? 0) % 4) + 4) % 4) === f.turns && (s.bar === "turned" ? 2 : s.bar === "waits" ? 1 : 0) === f.bar;
    }
    if (ok) same++;
    // A round of this board and the next ones, graded.
    const made = Array.from({ length: L.boards }, (_, i) => bank[(at + i) % bank.length]!);
    const pars = made.map((m) => m.min), par = pars.reduce((x, y) => x + y, 0);
    const p: Dealt = { ...deal, boards: made.map((m) => m.board), boardMins: pars, boardPars: pars, par, minMoves: par };
    const ms = made.reduce((n, m) => n + paced(m.board, m.route), 0) + HOLD * (L.boards - 1);
    times.push(ms);
    const answer = made.map((m) => m.route).join(""), g = roomGrade(p, answer, ms), q = practiceGrade(p, answer, ms);
    if (is200(g)) room++;
    if (is200(q)) practice++;
    if (partsOf(roomGrade(p, answer, 119_000)).base === 150) parts150++;
  });
  const n = bank.length, sorted = [...times].sort((x, y) => x - y).map((x) => (x / 1000).toFixed(1));
  c.ok(n === L.bank && shape === n, `${level}: ${shape} of ${n} boards have the level's balls, switches and clear ground, and no ball goes home on the opening tilt`);
  c.ok(exact === n, `${level}: ${exact} of ${n} pars are the exact fewest tilts`);
  if (L.bar || L.spins) c.ok(plan === n, `${level}: on ${plan} of ${n} par needs every switch, the wall's first place too, and not a switch before every other cup`);
  c.ok(same === n, `${level}: the search and the game play ${same} of ${n} boards the same`);
  c.ok(room === n && practice === n && parts150 === n, `${level}: ${room} of ${n} rounds score 200 in a room and ${practice} in practice at a person's pace (median ${sorted[n >> 1]} s, slowest ${sorted[n - 1]} s, full by ${L.fullByS} s)`);
}

/* 4. The rules, on hand-made boards. Rows of ten; ball 0 fills the switch. */
{
  const at = (r: number, col: number) => r * 10 + col;
  const base = { walls: [] as number[], stars: [], homeBlocks: true as const };
  // The wall lies across row 4 (3-5) and stands up clockwise over 3,4 / 5,4 past 3,3 and 5,5.
  const bar = { at: at(4, 4), across: true, dir: 1 as const, ball: 0 };
  c.ok(topsyBarPath(bar).sort((x, y) => x - y).join() === [at(3, 3), at(3, 4), at(5, 4), at(5, 5)].join(), "a clockwise wall sweeps the corners it passes over");
  c.ok(topsyBarPath({ ...bar, dir: -1 }).sort((x, y) => x - y).join() === [at(3, 4), at(3, 5), at(5, 3), at(5, 4)].join(), "an anticlockwise one sweeps the other two");
  // Ball 1 stands in the wall's path, held by a block; ball 0 goes home on the right.
  const wait: TopsyBoard = { ...base, walls: [at(5, 6)], starts: [at(0, 0), at(5, 5)], holes: [at(0, 5), at(9, 0)], bar };
  const m1 = topsyMove(wait, topsyStart(wait), "R");
  c.ok(m1.dropped.join() === "0" && m1.state.bar === "waits" && m1.phases.length === 1, "a ball in the wall's path makes it wait");
  const m2 = topsyMove(wait, m1.state, "D");
  c.ok(m2.state.bar === "turned" && m2.phases.map((p) => p.kind).join() === "roll,bar", "it turns at the end of the first roll that leaves the path clear");
  c.ok(topsyMove(wait, m2.state, "U").state.bar === "turned", "and only once");
  // Two tray switches filled on one roll fire in colour order; the ball left rolls to the bottom each time.
  const both: TopsyBoard = { ...base, starts: [at(0, 0), at(1, 0), at(9, 5)], holes: [at(0, 4), at(1, 4), at(5, 2)], spins: [{ ball: 0, dir: 1 }, { ball: 1, dir: 1 }] };
  const b1 = topsyMove(both, topsyStart(both), "R");
  c.ok(b1.phases.filter((p) => p.kind === "spin").map((p) => (p.kind === "spin" ? p.ball : -1)).join() === "0,1" && b1.state.turns === 2, "switches filled on one roll fire one at a time in colour order");
  c.ok(trayDir("D", 1) === "R" && trayDir("D", -1) === "L" && trayDir("D", 5) === "R", "after a clockwise turn the old right edge is the bottom");
  const chained = TOPSY_SWITCH_BANK.expert.map(readTopsySwitchEntry).find(({ board, route }) => { let s = topsyStart(board); return route.split("").some((d) => { const m = topsyMove(board, s, d as GravityDir); s = m.state; return m.phases.some((p) => p.kind === "roll" && p.auto && p.out.dropped.some((i) => i === board.bar?.ball || board.spins!.some((q) => q.ball === i))); }); });
  c.ok(Boolean(chained), "some Expert routes have an automatic roll fill another switch");
  const { board, route } = chained!, dirs = route.split("") as GravityDir[], states: TopsyState[] = [];
  const full = replayTopsy([board], dirs, undefined, (_, s) => states.push(s), true);
  const undone = replayTopsy([board], [...dirs.slice(0, -1), "X"], undefined, undefined, true), back = replayTopsy([board], [...dirs.slice(0, -1), "Y", ...dirs], undefined, undefined, true);
  c.ok(full.tilts === dirs.length && states.length === dirs.length, "a chain is one tilt, however much it sets off");
  c.ok(JSON.stringify(undone.boards[0]!.state) === JSON.stringify(states[dirs.length - 3]!) && undone.tilts === dirs.length - 2, "Undo restores balls, cups, tray, wall and a waiting turn from before the chain, and gives the tilt back");
  c.ok(back.solved && back.tilts === dirs.length, "Reset restores the deal and the board's tilts");
}
{
  const p = roomDeal("gravity", "normal", 11) as Dealt, route = p.boardSolutions!;
  // Two tilts to and fro on board one that finish nothing.
  const first = replayTopsyPuzzle(p, []);
  let waste = "";
  let s = first.boards[0]!.state;
  for (let i = 0; i < 400 && waste.length < 200; i++) {
    const opts = DIRS.filter((d) => { const m = topsyMove(p.boards[0]!, s, d); return m.moved && !m.dropped.length; });
    if (!opts.length) break;
    const d = opts[rnd(opts.length)]!;
    s = topsyMove(p.boards[0]!, s, d).state;
    waste += d;
  }
  const long = replayTopsyPuzzle(p, waste.split("") as GravityDir[]);
  c.ok(p.tiltLimits === undefined && waste.length === 200 && long.current === 0 && long.tilts === 200, "200 tilts on one board end nothing");
  c.ok(replayTopsyPuzzle(p, [...waste, "Y", ...route.join("")] as GravityDir[]).tilts === p.par && is200(roomGrade(p, `${waste}Y${route.join("")}`, 30_000)), "and Reset still leaves 200 to play for");
  const still = DIRS.find((d) => !topsyMove(p.boards[0]!, topsyStart(p.boards[0]!), d).moved);
  c.ok(!still || replayTopsyPuzzle(p, [still]).tilts === 0, "a tilt that moves nothing isn't counted");
  c.ok(roomGrade(p, "", 60_000).score === 0, "an untouched round scores 0");
  const two = roomGrade(p, route[0]! + route[1]!, 60_000).score, wasted = roomGrade(p, `${waste}`, 60_000).score;
  c.ok(two > 60 && two <= 130 && wasted <= 5, `unfinished: two of three boards ${two}, 200 wasted tilts ${wasted}`);
  // Over par: to and fro before the route, on the last board, by an even number of tilts.
  let over = 0;
  for (let sd = 1; sd < 40 && !over; sd++) {
    const q = roomDeal("gravity", "easy", sd) as Dealt, extra = Math.ceil(q.par! / 2);
    const b = q.boards[0]!, tail = q.boardSolutions!.join("");
    const go = (st: TopsyState, line: string): string | null => {
      if (line.length === extra) return fromState(b, st, q.boardMins![0]!) ? line : null;
      for (const d of DIRS) { const m = topsyMove(b, st, d); if (m.moved && !m.dropped.length) { const r = go(m.state, line + d); if (r) return r; } }
      return null;
    };
    const lead = go(topsyStart(b), "");
    if (!lead) continue;
    let st = topsyStart(b);
    for (const d of lead) st = topsyMove(b, st, d as GravityDir).state;
    const finish = fromState(b, st, q.boardMins![0]!)!;
    const g = roomGrade(q, lead + finish + tail.slice(q.boardMins![0]!), 10_000);
    if (g.isCorrect && Number(g.extra?.["tilts"]) >= 1.5 * q.par!) over = g.score;
  }
  c.ok(over === 180, `one and a half times par earns no tilt points (${over})`);
}
/** A route home of exactly `n` tilts from a state, by trying. */
function fromState(b: TopsyBoard, s: TopsyState, n: number): string | null {
  if (s.balls.every((x) => x === TOPSY_HOME)) return n === 0 ? "" : null;
  if (n === 0) return null;
  for (const d of DIRS) { const m = topsyMove(b, s, d); if (m.moved) { const r = fromState(b, m.state, n - 1); if (r !== null) return d + r; } }
  return null;
}

for (const level of TOPSY_BANK_LEVELS) {
  const deals = Array.from({ length: 12 }, (_, i) => roomDeal("gravity", level, i * 977 + 1) as Dealt), again = roomDeal("gravity", level, 1);
  c.ok(JSON.stringify(deals[0]) === JSON.stringify(again) && new Set(deals.map((d) => JSON.stringify(d.boards))).size > 9, `${level}: the room's seed picks the boards`);
  c.ok(deals.every((d) => d.gravityRev === 10 && d.boards.length === TOPSY_SWITCH_LEVELS[level].boards && d.boardPars!.every((x, i, a) => i === 0 || a[i - 1]! <= x) && d.par === d.boardPars!.reduce((x, y) => x + y, 0)), `${level}: the easiest board comes first, with every par shown`);
  const { pub } = splitPuzzle(deals[0]!);
  c.ok(!JSON.stringify(pub).includes("olution") && !("boardMins" in (pub as object)) && "boardPars" in (pub as object), `${level}: the routes stay on the server`);
}
c.legacy("gravity");
c.done();
