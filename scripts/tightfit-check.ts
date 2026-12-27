/**
 * Tight Fit (Dec 2026, tightFitRev 1): the rules, the levels, the picture's fit to the hole, and that a guess does not pay.
 *
 *  1. The turns: 24 ways round, each turn undone by its opposite and by four of itself, left/right/up/down the way a thumb rolls it.
 *  2. The run: an outline that is not exactly the hole crashes and costs a shield; a turn while a wall goes by does nothing; a charge
 *     carries on into the next wall and turns go on working in it; the last shield ends the run. A turn takes 8 ticks, one more
 *     can wait for it, and a crystal still turning fits nothing. A pair's second wall meets the crystal as the first left it.
 *  3. The deal: every wall keeps its level's rules, no way round slips through a hole it does not fill, the holes
 *     keep changing shape, no wall asks for a turn it
 *     does not need, and each level asks for more thought than the one before.
 *     A pair is one crystal and two holes with one par; the nearest fits of its first hole are not all right.
 *  4. Skill: turning at random, flurries of swipes, trying every turn, and reading one wall at a time each earn what they should.
 *  5. The picture: a crystal that fits is drawn inside the hole, reaching its edges, within 2 px, on every wall.
 *  6. The sim and the deal are functions of the seed: no clock, no Math.random, no floats in the sim.
 *
 *   bun scripts/tightfit-check.ts     (every deal to 200: tightfit-200-check)
 */
import { readFileSync } from "node:fs";

import { rngBelow, type ArcadeInputEvent } from "../src/lib/arcade/engine";
import { TF_CCW, TF_CHARGE, TF_CLEAN_MAX, TF_CRASH_PAUSE, TF_CW, TF_DOWN, TF_EASE, TF_LEFT, TF_NEXT, TF_PASS_PAUSE, TF_RIGHT, TF_TURN_TICKS, TF_TURNS, TF_UP, TF_WALLS_MAX, TF_WAYS, tfCubes, tfHoleSquares, tfOutline, tfPlan, tfRunTicks, tfSolve, TIGHT_FIT_LEVEL_SPECS, TIGHT_FIT_LEVELS, tightFitGameFor, tightFitScoreParts, type TightFitCube, type TightFitState } from "../src/lib/arcade/tightfit";
import { dealTightFit, tfPairFault, tfPairPlaces, tfReadPair, tfShape, tfSlips, tfWallFault, tfWinEvents } from "../src/lib/arcade/tightfitDeal";
import { drawCrystal, tightFitHoleLoops } from "../src/lib/arcade/tightfit.renderer";
import { TIGHTFIT_TIME_MS } from "../src/lib/duel/tightfit";
import { lazyFit, type LazyFit } from "./tightfit-run";

let passed = 0;
let failed = 0;
function ok(cond: boolean, msg: string): void {
  if (cond) passed++;
  else {
    failed++;
    console.log(`  FAIL ${msg}`);
  }
}

/* 1. The turns. */
{
  ok(TF_WAYS.length === 24 && new Set(TF_WAYS.map((m) => m.join())).size === 24, "a crystal has 24 ways round");
  const go = (way: number, ...turns: number[]) => turns.reduce((w, k) => TF_NEXT[w]![k]!, way);
  for (let w = 0; w < 24; w++) {
    ok([[TF_LEFT, TF_RIGHT], [TF_UP, TF_DOWN], [TF_CW, TF_CCW]].every(([a, b]) => go(w, a!, b!) === w && go(w, b!, a!) === w), `way ${w}: each turn is undone by its opposite`);
    for (let k = 0; k < TF_TURNS; k++) ok(go(w, k, k, k, k) === w && go(w, k, k) !== w, `way ${w}: four of turn ${k} come back, two do not`);
  }
  // One cube to the right of the middle, seen from the front (x right, y down, z away).
  const arm: TightFitCube[] = [[1, 1, 1], [2, 1, 1]];
  const where = (k: number) => {
    const c = tfCubes(arm, TF_NEXT[0]![k]!);
    return [c[1]![0] - c[0]![0], c[1]![1] - c[0]![1], c[1]![2] - c[0]![2]].join();
  };
  ok(where(TF_CW) === "0,1,0" && where(TF_CCW) === "0,-1,0", "a clockwise spin takes the right side to the foot");
  ok(where(TF_LEFT) === "0,0,-1" && where(TF_RIGHT) === "0,0,1", "a swipe left rolls the right side to the front, a swipe right to the back");
  const top: TightFitCube[] = [[1, 1, 1], [1, 0, 1]];
  const tip = (k: number) => {
    const c = tfCubes(top, TF_NEXT[0]![k]!);
    return [c[1]![0] - c[0]![0], c[1]![1] - c[0]![1], c[1]![2] - c[0]![2]].join();
  };
  ok(tip(TF_UP) === "0,0,1" && tip(TF_DOWN) === "0,0,-1", "a swipe up rolls the top away, a swipe down brings it to the front");
  ok(tfSlips(1, 11) === false && tfSlips(16, 511) && !tfSlips(3, 3) && !tfSlips(7, 3), "drawn on the hole's middle, a crystal inside it slips through; one that clips it, the hole itself and a bigger one do not");
  ok(tfShape(19) === tfShape(25) && tfShape(19) !== tfShape(7), "a hole turned on the spot is the same shape, another hole is not");
}

/* 2. The run. */
const walls = dealTightFit(4242, "normal");
const game = tightFitGameFor("normal", walls);
type Move = [t: number, a: number];
function play(moves: Move[], until: (s: TightFitState) => boolean): TightFitState {
  let s = game.init(1);
  while (!until(s) && !game.isOver(s)) {
    const m = moves.find(([t]) => t === s.tick + 1);
    s = game.step(s, m ? { t: m[0], k: 7, a: m[1], b: 0, c: 0, d: 0 } : null);
  }
  return s;
}
{
  const spec = TIGHT_FIT_LEVEL_SPECS.normal;
  const met = play([], (s) => s.done.length > 0);
  ok(met.tick === spec.arrive && met.done[0]!.ok === false && met.shields === spec.shields - 1 && met.pause === TF_CRASH_PAUSE, "an outline that is not the hole crashes and costs a shield");
  const win: Move[] = tfWinEvents(walls, 0, 10).map((e) => [e.t, e.a]);
  const fit = play(win, (s) => s.done.length > 0);
  ok(fit.done[0]!.ok && fit.neat === 1 && fit.shields === spec.shields && fit.pause === TF_PASS_PAUSE, "the wall's own turns pass it, with none wasted");
  ok(fit.tick < spec.arrive / 3, "a charge brings the wall in much sooner");
  const at = fit.tick;
  const during = play([...win, [at + 3, TF_LEFT]], (s) => s.tick >= at + TF_PASS_PAUSE + 1);
  ok(!walls[0]!.pair, "a run begins with a wall by itself");
  ok(during.i === 1 && during.way === 0 && during.turns === 0, "a turn while a wall goes by does nothing to the next crystal");
  ok(during.charge === 1 && play([...win, [at + 5, TF_EASE]], (s) => s.tick >= at + TF_PASS_PAUSE + 1).charge === 0, "a held charge carries on to the next wall, and letting go ends it");
  const inCharge = play([[2, TF_CHARGE], [6, TF_CW]], (s) => s.tick >= 8);
  ok(inCharge.charge === 1 && inCharge.way === TF_NEXT[0]![TF_CW], "a turn works while charging");
  let idle = game.init(1);
  while (!game.isOver(idle)) idle = game.step(idle, null);
  ok(idle.shields === 0 && idle.done.length === spec.shields && game.score(idle) === 0, "with the last shield gone the run ends, and a run nobody played scores 0");
}

/* 2b. A turn takes its time: the crystal fits nothing until it is done, and one more can wait for it. */
{
  // Every swipe a tick apart: the first turns it, the second waits, the rest are lost.
  const flurry: Move[] = Array.from({ length: 6 }, (_, i) => [2 + i, TF_CW]);
  const after = (tick: number) => play(flurry, (s) => s.tick >= tick);
  ok(after(8).turns === 1 && after(8).next === TF_CW && after(8).way === TF_NEXT[0]![TF_CW], "a turn made during a turn waits for it");
  ok(after(1 + TF_TURN_TICKS).turns === 1 && after(2 + TF_TURN_TICKS).turns === 2 && after(60).turns === 2, "only one waits: the rest of a flurry is lost, and lost turns are not counted");
  const spec = TIGHT_FIT_LEVEL_SPECS.normal;
  const turns = tfSolve(walls[0]!.cubes, walls[0]!.hole)!;
  const onTime = (last: number) => play(turns.map((k, i) => [last - (turns.length - 1 - i) * 12, k] as Move), (s) => s.done.length > 0).done[0]!;
  ok(onTime(spec.arrive - TF_TURN_TICKS).ok && !onTime(spec.arrive - TF_TURN_TICKS + 1).ok && onTime(spec.arrive - TF_TURN_TICKS + 1).mid, "a crystal still turning when the wall comes crashes; one tick sooner it fits");
  const spin: Move[] = Array.from({ length: spec.arrive }, (_, i) => [1 + i, TF_CW]);
  ok(play(spin, (s) => s.done.length > 0).done[0]!.turns <= Math.ceil(spec.arrive / TF_TURN_TICKS), "a swipe a tick turns it no more often than a turn takes");
}

/* 2c. A pair: one crystal, two walls, one par. */
{
  const at = walls.findIndex((w) => w.pair === 1);
  const pair = walls.slice(at, at + 2);
  const spec = TIGHT_FIT_LEVEL_SPECS.normal;
  const g = tightFitGameFor("normal", [...pair, walls[0]!]);
  const go = (moves: Move[], until: (s: TightFitState) => boolean) => {
    let s = g.init(1);
    while (!until(s) && !g.isOver(s)) {
      const m = moves.find(([t]) => t === s.tick + 1);
      s = g.step(s, m ? { t: m[0], k: 7, a: m[1], b: 0, c: 0, d: 0 } : null);
    }
    return s;
  };
  const [one, two] = tfPlan(pair) as [number[], number[]];
  const from = spec.first + TF_PASS_PAUSE;
  const moves = (a: number[], b: number[]): Move[] => [...a.map((k, i) => [10 + i * 12, k] as Move), ...b.map((k, i) => [from + 10 + i * 12, k] as Move)];
  const first = go(moves(one, two), (s) => s.done.length > 0);
  ok(first.tick === spec.first && first.passed === 1 && first.neat === 0, "the first wall of a pair pays for itself at once, and says nothing yet of turns");
  const seam = go(moves(one, []), (s) => s.i === 1);
  ok(seam.way === first.way && seam.turns === one.length && seam.z === spec.second * 2, "the crystal goes on as it stood, with its turns counted, and the second wall follows sooner");
  const both = go(moves(one, two), (s) => s.done.length > 1);
  ok(both.passed === 2 && both.neat === 2 && one.length + two.length === pair[0]!.par && tightFitScoreParts(both).neat === Math.trunc((TF_CLEAN_MAX * 2) / 3), "both walls in the pair's par are two walls with no wasted turn");
  const waste = go([[10, TF_CW], [22, TF_CCW], ...moves(one, two).map(([t, k]) => [t + 24, k] as Move)], (s) => s.done.length > 1);
  ok(waste.passed === 2 && waste.neat === 0, "a turn wasted at either wall costs the pair");
  const half = go(moves(one, []), (s) => s.done.length > 1);
  ok(half.passed === 1 && half.neat === 0 && half.shields === spec.shields - 1 && tightFitScoreParts(half).core === Math.trunc(TF_WALLS_MAX / 3), "crashing at the second keeps what the first paid");
  const seen = go([...moves(one, []), [spec.first + 5, two[0]!]], (s) => s.i === 1 && s.z < spec.second * 2);
  ok(seen.turns === one.length + 1, "a turn asked for while the first wall goes by is made as the second starts");
  const next = go(moves(one, two), (s) => s.i === 2);
  ok(next.way === 0 && next.turns === 0, "after the pair a new crystal starts afresh");
}

/* 3. The deal and the levels. */
const SEEDS = Array.from({ length: 40 }, (_, i) => 7001 + i * 7919);
for (const level of TIGHT_FIT_LEVELS) {
  const spec = TIGHT_FIT_LEVEL_SPECS[level];
  let pars = 0;
  let count = 0;
  let near = 0;
  let kinds = 0;
  let trap = 0;
  for (const [i, seed] of SEEDS.entries()) {
    const deal = dealTightFit(seed, level);
    ok(deal.length === spec.walls, `${level} deal ${i}: ${spec.walls} walls`);
    if (i < 6) ok(JSON.stringify(dealTightFit(seed, level)) === JSON.stringify(deal), `${level} deal ${i}: the same seed deals the same walls`);
    const shapes = deal.map((wall) => tfShape(wall.hole));
    ok(shapes.every((v, n) => v !== shapes[n - 1] && shapes.filter((o) => o === v).length <= spec.same), `${level} deal ${i}: no hole's shape twice running, or more than ${spec.same} times`);
    kinds += new Set(shapes).size;
    ok(deal.filter((w) => w.pair === 1).length === spec.pairs && deal.every((w, n) => (w.pair === 1) === (deal[n + 1]?.pair === 2)), `${level} deal ${i}: ${spec.pairs} pairs`);
    deal.forEach((wall, n) => {
      if (wall.pair === 2) return;
      const fault = wall.pair ? tfPairFault(wall, deal[n + 1]!, spec) : tfWallFault(wall, spec);
      ok(fault === null, `${level} deal ${i} wall ${n + 1}: ${fault}`);
      if (wall.pair) {
        // The two ways through the first are as near as each other: which is right can only be read from the second hole.
        const read = tfReadPair(wall.cubes, wall.hole, deal[n + 1]!.hole)!;
        ok(read.right >= 1 && read.nearest > read.right && read.trap >= spec.trap, `${level} deal ${i} wall ${n + 1}: ${read.right} of the ${read.nearest} nearest fits is right, the wrong one ${read.trap} turns longer`);
        trap += read.trap;
      }
      ok(wall.par >= 1 && tfOutline(wall.cubes, 0) !== wall.hole, `${level} deal ${i} wall ${n + 1}: never fits as it arrives`);
      pars += wall.par;
      count++;
      near += TF_WAYS.filter((_, w) => tfOutline(wall.cubes, w) === wall.hole).length;
    });
  }
  console.log(`  tightfit ${level}: ${(pars / count).toFixed(2)} turns a wall, ${(near / count).toFixed(1)} of 24 ways fit, ${(kinds / SEEDS.length).toFixed(1)} shapes of hole a run${spec.pairs ? `, the wrong fit in a pair costs ${(trap / SEEDS.length / spec.pairs).toFixed(1)} turns` : ""}`);
  ok(tfRunTicks(level) * (1000 / 60) <= TIGHTFIT_TIME_MS, `${level}: the round's clock holds the longest run`);
}
{
  const specs = TIGHT_FIT_LEVELS.map((l) => TIGHT_FIT_LEVEL_SPECS[l]);
  const mean = (l: readonly number[]) => l.reduce((a, b) => a + b, 0) / l.length;
  for (let i = 1; i < specs.length; i++) {
    const [a, b] = [specs[i - 1]!, specs[i]!];
    ok(mean(b.cubes) > mean(a.cubes) && mean(b.pars) > mean(a.pars) && b.fits < a.fits, `${TIGHT_FIT_LEVELS[i]}: more cubes, more turns and fewer ways that fit than ${TIGHT_FIT_LEVELS[i - 1]}`);
  }
  ok(specs.map((s) => s.solid).join() === "false,false,true,true" && specs.map((s) => s.hidden).join() === "false,false,false,true" && specs[3]!.near > 0, "Hard is never flat; Expert hides a cube and starts from a near miss");
  ok(specs.map((s) => s.pairs).join() === "0,3,5,7" && specs[3]!.trap > specs[2]!.trap && specs.slice(1).every((s) => tfPairPlaces(s).at(-1) && !tfPairPlaces(s)[0]), "pairs from Normal up, more at each level, the last crystal always one; a wrong fit costs most on Expert");
}

/* 4. What a guess earns. */
for (const level of TIGHT_FIT_LEVELS) {
  let total = 0;
  let wins = 0;
  for (const seed of SEEDS) {
    const deal = dealTightFit(seed, level);
    const g = tightFitGameFor(level, deal);
    let state = seed | 0;
    const roll = (n: number) => {
      const next = rngBelow(state, n);
      state = next.state;
      return next.value;
    };
    let s = g.init(1);
    let wall = -1;
    let todo: Move[] = [];
    while (!g.isOver(s)) {
      if (s.i !== wall) {
        wall = s.i;
        // One to three turns at random, then waits.
        todo = Array.from({ length: 1 + roll(3) }, (_, n) => [s.tick + 20 + n * 12, roll(TF_TURNS)] as Move);
      }
      const m = todo.find(([t]) => t === s.tick + 1);
      s = g.step(s, m ? ({ t: m[0], k: 7, a: m[1], b: 0, c: 0, d: 0 } satisfies ArcadeInputEvent) : null);
    }
    total += tightFitScoreParts(s).score;
    if (s.shields > 0) wins++;
  }
  console.log(`  tightfit ${level}: turning at random scores ${Math.round(total / SEEDS.length)}, ${wins} of ${SEEDS.length} reach the end`);
  ok(total / SEEDS.length < 80 && wins <= SEEDS.length / 10, `${level}: turning at random stays far below a win (${Math.round(total / SEEDS.length)}, ${wins} wins)`);
}

/* 4b. What the lazy plays earn (Codex's review, 27 Dec 2026): a flurry of swipes, and a player who reads one wall at a time. */
for (const level of TIGHT_FIT_LEVELS) {
  const deals = SEEDS.slice(0, 20).map((seed) => ({ seed, level, walls: dealTightFit(seed, level) }));
  const mean = (how: LazyFit) => {
    const runs = deals.map((d, i) => lazyFit(d, how, i + 1));
    return { score: Math.round(runs.reduce((n, s) => n + tightFitScoreParts(s).score, 0) / runs.length), wins: runs.filter((s) => s.shields > 0).length };
  };
  const [burst, look, turn, single] = [mean("burst"), mean("burst, then look"), mean("turn and look"), mean("one wall at a time")];
  console.log(`  tightfit ${level}: a flurry scores ${burst.score}, flurries with a look between ${look.score}, trying every turn ${turn.score}, reading one wall at a time ${single.score}, reading both 200`);
  ok(burst.score <= 10 && burst.wins === 0, `${level}: a flurry of swipes fits nothing (${burst.score})`);
  ok(look.score <= 75 && look.score < turn.score, `${level}: flurries earn less than looking after each turn (${look.score} and ${turn.score})`);
  if (level === "easy") ok(turn.score <= 140 && single.score === 200, `easy: trying every turn stays far below reading the shape (${turn.score}), and one wall at a time is all there is to read`);
  else ok(turn.score <= 100 && turn.wins <= deals.length / 2 && single.score <= 195, `${level}: trying every turn does not get a run through (${turn.score}, ${turn.wins} wins), and the second hole is worth reading (${single.score} without)`);
}

/* 5. The picture: the crystal that fits, against the hole it goes through. */
{
  const points: [number, number][] = [];
  const nothing = { addColorStop() {} };
  // Only the faces' corners matter: every other call of the canvas is taken and dropped.
  const ctx = new Proxy({} as Record<string, unknown>, {
    get: (t, key) => (key in t ? t[key as string] : key === "moveTo" || key === "lineTo" ? (x: number, y: number) => void points.push([x, y]) : /Gradient$/.test(String(key)) ? () => nothing : key === "globalAlpha" ? 1 : () => undefined),
    set: (t, key, value) => ((t[key as string] = value), true),
  }) as unknown as CanvasRenderingContext2D;
  const SIDE = 64;
  for (const level of TIGHT_FIT_LEVELS) {
    let out = 0;
    let short = 0;
    for (const seed of SEEDS.slice(0, 12))
      for (const wall of dealTightFit(seed, level)) {
        const way = tfSolve(wall.cubes, wall.hole)!.reduce((w, k) => TF_NEXT[w]![k]!, 0);
        const squares = tfHoleSquares(wall.hole);
        const w = Math.max(...squares.map((q) => q.x)) + 1;
        const h = Math.max(...squares.map((q) => q.y)) + 1;
        points.length = 0;
        drawCrystal(ctx, tfCubes(wall.cubes, way), { x: 0, y: 0, vx: 0, vy: 0, side: SIDE });
        const xs = points.map((p) => p[0]);
        const ys = points.map((p) => p[1]);
        out = Math.max(out, -Math.min(...xs) - (w / 2) * SIDE, Math.max(...xs) - (w / 2) * SIDE, -Math.min(...ys) - (h / 2) * SIDE, Math.max(...ys) - (h / 2) * SIDE);
        // The hole's own loops, on the same grid.
        const loops = tightFitHoleLoops(wall.hole).flat();
        short = Math.max(short, Math.abs(Math.max(...loops.map((p) => p[0])) - w), Math.abs(Math.max(...loops.map((p) => p[1])) - h));
      }
    ok(out <= 2 && short === 0, `${level}: a crystal that fits is drawn inside its hole, within 2 px (${out.toFixed(2)} px out)`);
  }
}

/* The turn as drawn: with all of it left, the crystal still stands as it stood (so the picture rolls the way the thumb went). */
{
  const points: string[] = [];
  let face: string[] = [];
  const nothing = { addColorStop() {} };
  const ctx = new Proxy({} as Record<string, unknown>, {
    get: (t, key) => {
      if (key in t) return t[key as string];
      if (key === "beginPath") return () => void (face = []);
      if (key === "moveTo" || key === "lineTo") return (x: number, y: number) => void face.push(`${Math.round(x)},${Math.round(y)}`);
      if (key === "closePath") return () => void points.push(face.sort().join(" "));
      return /Gradient$/.test(String(key)) ? () => nothing : key === "globalAlpha" ? 1 : () => undefined;
    },
    set: (t, key, value) => ((t[key as string] = value), true),
  }) as unknown as CanvasRenderingContext2D;
  const drawn = (cubes: TightFitCube[], turn?: { k: number; left: number }) => {
    points.length = 0;
    drawCrystal(ctx, cubes, { x: 0, y: 0, vx: 0, vy: 0, side: 640, ...(turn ? { turn } : {}) });
    return [...new Set(points)].sort().join("|");
  };
  // A crystal with no two ways round alike.
  const odd: TightFitCube[] = [[0, 0, 0], [1, 0, 0], [2, 0, 0], [0, 1, 0], [0, 1, 1]];
  for (let k = 0; k < TF_TURNS; k++) ok(drawn(tfCubes(odd, TF_NEXT[0]![k]!), { k, left: 1 }) === drawn(tfCubes(odd, 0)), `turn ${k} is drawn from where the crystal stood`);
}

/* 6. Plain functions of the seed. */
const strip = (file: string) => readFileSync(file, "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
ok(!/Math\.random|Date\.now|performance\.now|new Date|Math\.(sin|cos|atan2|sqrt|hypot|pow)\b/.test(strip("src/lib/arcade/tightfit.ts")), "the sim: no clock, Math.random or float maths");
ok(!/Math\.random|Date\.now|performance\.now|new Date/.test(strip("src/lib/arcade/tightfitDeal.ts")), "the deal: no clock or Math.random");

console.log(`${failed ? "FAIL" : "PASS"}: tightfit-check ${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
