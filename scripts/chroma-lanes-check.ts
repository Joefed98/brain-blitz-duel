/**
 * chroma-lanes-check (flowRev 5, 22 Dec 2026, docs/gameplay/games/flow.md): contested lanes and unbroken lines.
 *
 *  1. Every board each level can deal: its size, bridges and one-ways; its solved lines, drawn one after another with the
 *     phone's own step, never break one another and score 200 as 150 + speed 30 + clean 20 in a room and in practice.
 *  2. A short line really strands another colour: drawn on the board, the stranded pair has no legal way to join (an own
 *     search), for the level's number of colours; Expert's chain.
 *  3. A sample (all with CHECKS_FULL=1): exactly one solution.
 *  4. Each finished connection broken costs 4 once, by a cut, a redraw, Undo or Reset; trimming a loose line is free.
 *  5. Unfinished is 130 x half closed pairs + half the squares on them, a bridge's two lanes apart; loose lines and an
 *     untouched board are 0; a fully paired board with an empty square isn't finished.
 *  6. Easy keeps its plain board; rooms deal by seed; flowRev 4 deals and grades as before.
 */
import { FLOW_LANE_LEVELS, type FlowLaneLevel } from "../src/lib/levels/pattern/flow.levels";
import { FLOW_LANE_BANK } from "../src/lib/duel/flowLaneBank.server";
import { readLaneBoard } from "../src/lib/duel/flowLevels.server";
import { countFlowSquaresSolutions, flowGraph } from "../src/lib/duel/flowSquares.server";
import { encodeFlowPaths, flowDirStep, flowDrawStep, flowFillTotal, flowGrid, flowSquares, verifyFlow } from "../src/lib/duel/flow";
import type { FlowPuzzleData } from "../src/lib/duel/types";
import { FULL, checker, partsOf, practiceGrade, roomDeal, roomGrade } from "./pattern-dec22-lib";
import { flowStrands } from "./flow-lanes-bank";
import { sentAnswer } from "./standard-lib";

const c = checker("chroma-lanes-check");
const LEVELS: FlowLaneLevel[] = ["normal", "hard", "expert"];
type Paths = number[][];
const is200 = (g: { score: number; isCorrect: boolean; extra: Record<string, unknown> | null }) => {
  const q = partsOf(g);
  return g.score === 200 && g.isCorrect && q.base === 150 && q.speed === 30 && Math.round((g.score - 180)) === 20;
};

/** Draws pair `i` along `line` with the phone's step, cutting whatever is in the way. */
function draw(p: FlowPuzzleData, at: Paths, i: number, line: readonly number[]): Paths {
  let paths = at;
  line.slice(1).forEach((cell, k) => {
    const s = flowDrawStep(paths, i, cell, p.pairs, p.walls ?? [], k === 0 ? line[0]! : null, true, flowGrid(p), flowSquares(p));
    paths = s.paths;
  });
  return paths;
}
const joined = (p: FlowPuzzleData, at: Paths) => verifyFlow(p.pairs, at, p.walls ?? [], flowGrid(p), flowSquares(p));
/** The answer a phone sends after these boards. */
const sent = (p: FlowPuzzleData, boards: Paths[], gap = 900) => sentAnswer(p, boards.map((b, k) => ({ answer: encodeFlowPaths(b), atMs: (k + 1) * gap })));

/** Whether pair `i` can still join with `shut` squares taken: an own walk over (square, way in). */
function canJoin(p: FlowPuzzleData, i: number, shut: ReadonlySet<number>): boolean {
  const { cols, rows } = flowGrid(p);
  const { a, b } = p.pairs[i]!;
  const others = new Set(p.pairs.flatMap((x, k) => (k === i ? [] : [x.a, x.b])));
  const steps = [1, -1, cols, -cols];
  const seen = new Set([`${a}:0`]);
  const queue: [number, number][] = [[a, 0]];
  for (const [cell, came] of queue) {
    if (cell === b) return true;
    for (const d of steps) {
      const to = cell + d;
      if (to < 0 || to >= cols * rows || (Math.abs(d) === 1 && Math.floor(to / cols) !== Math.floor(cell / cols))) continue;
      if (shut.has(to) || others.has(to) || (p.walls ?? []).includes(to)) continue;
      if ((p.bridges ?? []).includes(cell) && d !== came) continue;
      const out = p.oneways!.find((o) => o.cell === cell), into = p.oneways!.find((o) => o.cell === to);
      if ((out && flowDirStep(out.dir, cols) !== d) || (into && flowDirStep(into.dir, cols) !== d)) continue;
      if (seen.has(`${to}:${d}`)) continue;
      seen.add(`${to}:${d}`);
      queue.push([to, d]);
    }
  }
  return false;
}
/** A shortest legal line for pair `i` on the open board that leaves pair `victim` no way to join, if there is one of the first few hundred. */
function strandingLine(p: FlowPuzzleData, i: number, victim: number): number[] | null {
  const { cols, rows } = flowGrid(p);
  const { a, b } = p.pairs[i]!;
  const others = new Set(p.pairs.flatMap((x, k) => (k === i ? [] : [x.a, x.b])));
  let edge: number[][] = [[a]];
  const depth = new Map([[`${a}`, 0]]);
  for (let d = 0; edge.length && d < 40; d++) {
    const ends = edge.filter((l) => l.at(-1) === b);
    if (ends.length) return ends.find((l) => !canJoin(p, victim, new Set(l.filter((x) => !(p.bridges ?? []).includes(x))))) ?? null;
    const next: number[][] = [];
    for (const l of edge) {
      const cell = l.at(-1)!, came = l.length > 1 ? cell - l.at(-2)! : 0;
      for (const step of [1, -1, cols, -cols]) {
        const to = cell + step;
        if (to < 0 || to >= cols * rows || (Math.abs(step) === 1 && Math.floor(to / cols) !== Math.floor(cell / cols)) || l.includes(to)) continue;
        if (others.has(to) || (p.walls ?? []).includes(to) || ((p.bridges ?? []).includes(cell) && step !== came)) continue;
        const out = p.oneways!.find((o) => o.cell === cell), into = p.oneways!.find((o) => o.cell === to);
        if ((out && flowDirStep(out.dir, cols) !== step) || (into && flowDirStep(into.dir, cols) !== step)) continue;
        const id = (p.bridges ?? []).includes(to) ? `${to}:${step}` : `${to}`;
        if ((depth.get(id) ?? 99) < d + 1) continue;
        depth.set(id, d + 1);
        next.push([...l, to]);
      }
    }
    edge = next.slice(0, 20_000);
  }
  return null;
}

for (const level of LEVELS) {
  const s = FLOW_LANE_LEVELS[level];
  const base = roomDeal("flow", level, 5) as FlowPuzzleData;
  const bank = FLOW_LANE_BANK[level];
  const N = bank.length;
  const n = { shape: 0, top: 0, calm: 0, strand: 0, cut: 0, again: 0, reset: 0, part: 0, one: 0, oneOf: 0 };
  const every = FULL ? 1 : Math.ceil(N / 40);
  bank.forEach((entry, e) => {
    const p = { ...base, ...readLaneBoard(entry) } as FlowPuzzleData;
    const grid = flowGrid(p), squares = flowSquares(p), P = p.pairs.length;
    const total = flowFillTotal(grid, p.walls ?? [], squares);
    if (grid.cols === 9 && grid.rows === { normal: 9, hard: 11, expert: 13 }[level] && squares.bridges.length === s.bridges && squares.oneways.length === s.oneways) n.shape++;
    const lines = p.solution!.map((l, i) => (l[0] === p.pairs[i]!.a ? l : [...l].reverse()));
    const boards: Paths[] = [];
    let at: Paths = p.pairs.map(() => []);
    let calm = true;
    lines.forEach((l, i) => {
      at = draw(p, at, i, l);
      boards.push(at);
      const v = joined(p, at);
      if (v.pairsJoined !== i + 1) calm = false;
    });
    if (calm && joined(p, at).solved) n.calm++;
    const ms = P * 900;
    if (is200(roomGrade(p, sent(p, boards), ms)) && is200(practiceGrade(p, sent(p, boards), ms))) n.top++;
    const strands = flowStrands(p).filter(([i, v]) => {
      const l = strandingLine(p, i, v);
      return l !== null && l.length < lines[i]!.length && canJoin(p, v, new Set());
    });
    if (new Set(strands.map(([, v]) => v)).size >= s.stranded && (!s.chained || strands.some(([, v]) => strands.some(([a]) => a === v)))) n.strand++;
    // Breaks: the first line trimmed by a redraw, then every line by Reset, then all drawn again.
    const clean = (b: Paths[]) => practiceGrade(p, sent(p, b, 200), b.length * 200).score;
    const first = boards[0]!;
    const redraw = [...boards.slice(0, 2), boards[1]!.map((l, i) => (i === 0 ? l.slice(0, 2) : l)), boards[1]!, ...boards.slice(2)];
    if (clean(redraw) === 196) n.cut++;
    const undo = [first, p.pairs.map(() => []), ...boards];
    const loose = [p.pairs.map((_, i) => (i === 0 ? lines[0]!.slice(0, 2) : [])), p.pairs.map(() => []), ...boards];
    if (clean(undo) === 196 && clean(loose) === 200) n.again++;
    const reset = [...boards.slice(0, 3), p.pairs.map(() => []), ...boards];
    const many = [...boards.slice(0, 7), p.pairs.map(() => []), ...boards];
    if (clean(reset) === 188 && clean(many) === 180) n.reset++;
    // Unfinished.
    let part = practiceGrade(p, "").score === 0 && practiceGrade(p, sent(p, [p.pairs.map((_, i) => lines[i]!.slice(0, -1))])).score === 0;
    for (const k of [1, Math.floor(P / 2), P - 1]) {
      const on = lines.slice(0, k).reduce((m, l) => m + l.length, 0);
      if (Math.abs(practiceGrade(p, sent(p, boards.slice(0, k))).score - Math.round(130 * (k / P + on / total) / 2)) > 1) part = false;
    }
    if (part) n.part++;
    if (e % every === 0) {
      n.oneOf++;
      if (countFlowSquaresSolutions(p.pairs, p.walls ?? [], flowGraph(grid, squares), 2, 400_000) === 1) n.one++;
    }
  });
  c.ok(N === s.bank && new Set(bank).size === N && n.shape === N, `${level}: ${n.shape} of ${N} different boards have the level's size, bridges and one-ways`);
  c.ok(n.calm === N, `${level}: the solved lines draw one after another with no break (${n.calm} of ${N})`);
  c.ok(n.top === N, `${level}: they score 200 (150 + 30 + 20) in a room and in practice (${n.top} of ${N})`);
  c.ok(n.strand === N, `${level}: a shorter line of one colour leaves ${s.stranded}+ others no way to join${s.chained ? ", one of them a blocker itself" : ""} (${n.strand} of ${N})`);
  c.ok(n.one === n.oneOf, `${level}: exactly one solution on ${n.one} of ${n.oneOf} sampled boards`);
  c.ok(n.cut === N && n.again === N && n.reset === N, `${level}: 4 off for each finished line broken, by drawing, Undo or Reset, to 0 at five; a loose line is free (${n.cut}, ${n.again}, ${n.reset} of ${N})`);
  c.ok(n.part === N, `${level}: unfinished is half closed pairs, half their squares; loose lines 0 (${n.part} of ${N})`);
  const boards = new Set<string>();
  let same = true;
  for (let seed = 1; seed <= 40; seed++) {
    const a = roomDeal("flow", level, seed) as FlowPuzzleData;
    same &&= a.flowRev === 5 && JSON.stringify(a) === JSON.stringify(roomDeal("flow", level, seed));
    boards.add(JSON.stringify(a.pairs));
  }
  c.ok(same && boards.size > 25, `${level}: rooms deal flowRev 5 by seed (${boards.size} boards from 40 seeds)`);
}
let easy = 0;
for (let seed = 1; seed <= 40; seed++) {
  const p = roomDeal("flow", "easy", seed) as FlowPuzzleData;
  const boards = p.pairs.map((_, k) => p.solution!.map((l, i) => (i <= k ? l : [])));
  if (p.flowRev === 5 && p.cols === 6 && p.pairs.length >= 5 && p.pairs.length <= 6 && !p.bridges && !p.oneways && is200(roomGrade(p, sent(p, boards), boards.length * 900)) && practiceGrade(p, "").score === 0) easy++;
}
c.ok(easy === 40, `easy: 6 by 6, five or six pairs, no special squares, and 200 (${easy} of 40)`);
{
  // Every pair joined, four squares empty.
  const p = { ...(roomDeal("flow", "easy", 1) as FlowPuzzleData), cols: 3, rows: 3, walls: [], pairs: [{ colour: "RED", a: 0, b: 2 }, { colour: "BLUE", a: 3, b: 6 }], solution: [[0, 1, 2], [3, 4, 5, 8, 7, 6]] } as FlowPuzzleData;
  const g = practiceGrade(p, sent(p, [[[0, 1, 2], [3, 6]]]));
  c.ok(joined(p, [[0, 1, 2], [3, 6]]).pairsJoined === 2 && !g.isCorrect && g.score === Math.round(130 * (1 + 5 / 9) / 2) && practiceGrade(p, sent(p, [p.solution!])).isCorrect, `every pair joined with squares empty isn't finished (${g.score})`);
}
c.legacy("flow");
c.done();
