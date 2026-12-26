/**
 * gridlock-joint-check (unblockRev 6, 22 Dec 2026, docs/gameplay/games/unblock.md): every marked car home at once.
 *
 *  1. Every board each level can deal: its shape (crossing lanes, Hard's lorry in the line, Expert's shared blocker, no
 *     marked car home at the start), and its stored line is 200 as 150 + speed 30 + moves 20 through the room and practice.
 *  2. A sample (every board with CHECKS_FULL=1): the par from an independent search, and getting the gold car out first
 *     costs at least the level's margin.
 *  3. One marked car home doesn't finish and it can still be moved; any clear distance in one drag is one move; Undo and
 *     Reset refund.
 *  4. Unfinished is 130 x (par - slides still needed) / par from the final lot: a car home earns nothing by itself, going
 *     back takes it away, nothing goes below 0 and an untouched round is 0.
 *  5. Easy keeps the gold car alone; rooms deal the bank by seed; unblockRev 5 deals and grades as before.
 */
import { UNBLOCK_JOINT_LEVELS, type UnblockJointLevel } from "../src/lib/levels/pattern/unblock.levels";
import { applyMove, encodeMoves, gateHome, isSolved, position } from "../src/lib/duel/unblock";
import { UNBLOCK_JOINT_BANK } from "../src/lib/duel/unblockJointBank.server";
import { readJointBoard } from "../src/lib/duel/unblock.server";
import { unblockLot, type UnblockMove, type UnblockPuzzleData, type UnblockVehicle } from "../src/lib/duel/types";
import { FULL, checker, is200, partsOf, practiceGrade, roomDeal, roomGrade } from "./pattern-dec22-lib";
import { goldFirst, jointTable, laneOf } from "./unblock-joint-bank";

const c = checker("gridlock-joint-check");
/** `--level=hard` runs one level alone. */
const ONLY = process.argv.find((a) => a.startsWith("--level="))?.slice(8);
const LEVELS = (["normal", "hard", "expert"] as UnblockJointLevel[]).filter((l) => !ONLY || l === ONLY);
const UNDO: UnblockMove = { id: -1, to: 0 };
const RESET: UnblockMove = { id: -2, to: 0 };
const PACE = 700;

/** The fewest slides, by an own search over the lot drawn as text. */
function ownPar(p: UnblockPuzzleData): number {
  const lot = unblockLot(p);
  const { cols, rows } = lot;
  const vs = p.vehicles;
  const grid = new Uint8Array(cols * rows);
  const draw = (at: readonly number[]) => {
    grid.fill(0);
    vs.forEach((v, i) => { for (let k = 0; k < v.len; k++) grid[v.axis === "h" ? v.row * cols + at[i]! + k : (at[i]! + k) * cols + v.col] = 1; });
  };
  const goal = p.gates!.map((g) => {
    const i = vs.findIndex((v) => v.id === g.id);
    return [i, g.side === 1 ? (vs[i]!.axis === "h" ? cols : rows) - vs[i]!.len : 0] as const;
  });
  const first = vs.map(position);
  const text = (at: readonly number[]) => String.fromCharCode(...at.map((x) => 48 + x));
  const seen = new Set([text(first)]);
  let edge = [first];
  for (let d = 0; edge.length; d++) {
    if (edge.some((at) => goal.every(([i, x]) => at[i] === x))) return d;
    const next: number[][] = [];
    for (const at of edge) {
      draw(at);
      vs.forEach((v, i) => {
        const cell = (x: number) => (v.axis === "h" ? v.row * cols + x : x * cols + v.col);
        const end = (v.axis === "h" ? cols : rows) - v.len;
        const go = (x: number) => {
          const to = [...at];
          to[i] = x;
          const k = text(to);
          if (!seen.has(k)) { seen.add(k); next.push(to); }
        };
        for (let x = at[i]! - 1; x >= 0 && !grid[cell(x)]; x--) go(x);
        for (let x = at[i]! + 1; x <= end && !grid[cell(x + v.len - 1)]; x++) go(x);
      });
    }
    edge = next;
  }
  return -1;
}

const lineOf = (p: UnblockPuzzleData): UnblockMove[] => p.solution!.split(",").map((m) => { const [id, to] = m.split(":").map(Number); return { id: id!, to: to! }; });

for (const level of LEVELS) {
  const s = UNBLOCK_JOINT_LEVELS[level];
  const base = roomDeal("unblock", level, 5) as UnblockPuzzleData;
  const bank = UNBLOCK_JOINT_BANK[level];
  let shape = 0, top = 0, sample = 0, exact = 0, margin = 0, order = 0, orderOf = 0, loose = 0, refund = 0, early = 0, part = 0, partOf = 0;
  const step = FULL ? 1 : Math.ceil(bank.length / (level === "normal" ? 10 : 4));
  let slowest = 0;
  for (const [n, entry] of bank.entries()) {
    const p = { ...base, ...readJointBoard(entry, level) } as UnblockPuzzleData;
    const lot = unblockLot(p);
    const gates = p.gates!;
    const line = lineOf(p);
    const states: UnblockVehicle[][] = [p.vehicles];
    for (const m of line) states.push(applyMove(states.at(-1)!, m, lot)!);
    const lanes = gates.map((g) => laneOf(p.vehicles.find((v) => v.id === g.id)!, g.side, lot.cols, lot.rows));
    const shared = p.vehicles.some((v) => !gates.some((g) => g.id === v.id) && lanes.filter((l) => l.some((x) => (v.axis === "h" ? Math.floor(x / lot.cols) === v.row && (x % lot.cols) - v.col < v.len && x % lot.cols >= v.col : x % lot.cols === v.col && Math.floor(x / lot.cols) >= v.row && Math.floor(x / lot.cols) < v.row + v.len))).length >= 2);
    if (
      lot.cols === s.cols && lot.rows === s.rows && lot.exit === s.exit &&
      p.vehicles[0]!.row === s.exit && gates[0]!.id === 0 && gates[0]!.side === 1 && gates.length === (level === "expert" ? 3 : 2) &&
      lanes[1]!.some((x) => lanes[0]!.includes(x)) && gates.every((g) => !gateHome(p.vehicles, g, lot)) &&
      line.length === p.minMoves && line.length >= s.minMoves[0] && line.length <= s.minMoves[1] &&
      (level !== "hard" || line.some((m) => p.vehicles.find((v) => v.id === m.id)!.len === 3)) && (level !== "expert" || shared)
    ) shape++;
    const answer = encodeMoves(line);
    if (is200(roomGrade(p, answer, line.length * PACE)) && is200(practiceGrade(p, answer, line.length * PACE))) top++;
    // A marked car home before the finish: the round goes on and the car still moves.
    const at = states.findIndex((x, i) => i < line.length && gates.some((g) => gateHome(x, g, lot)));
    if (at > 0) {
      orderOf++;
      const t0 = performance.now();
      const mid = practiceGrade(p, encodeMoves(line.slice(0, at)));
      slowest = Math.max(slowest, performance.now() - t0);
      if (!isSolved(states[at]!, lot) && !mid.isCorrect) early++;
      const g = gates.find((x) => gateHome(states[at]!, x, lot))!;
      const v = states[at]!.find((x) => x.id === g.id)!;
      if (applyMove(states[at]!, { id: g.id, to: position(v) - g.side }, lot) || line.slice(at).length) order++;
    }
    const wander = encodeMoves([line[0]!, UNDO, ...line.slice(0, 3), RESET, ...line]);
    const back = practiceGrade(p, wander, line.length * PACE);
    if (is200(back) && back.extra?.["moves"] === line.length) refund++;
    // One slide too many (the last car away from its gate and home again, two slides): the shared moves curve.
    const last = states.at(-2)!;
    const spare = last.flatMap((v) => [-1, 1].flatMap((d) => { const m = { id: v.id, to: position(v) + d }; const x = applyMove(last, m, lot); return x && !isSolved(x, lot) ? [[m, { id: v.id, to: position(v) }]] : []; }))[0];
    if (spare) {
      const over = partsOf(practiceGrade(p, encodeMoves([...line.slice(0, -1), ...spare, line.at(-1)!]), 15_000)).efficiency ?? -1;
      if (Math.abs(over - 20 * (1 - 2 / line.length)) < 0.51) loose++;
    } else loose++;
    if (n % step === 0) {
      sample++;
      if (ownPar(p) === p.minMoves) exact++;
      const t = jointTable(p.vehicles, gates, lot.cols, lot.rows, s.states * 2)!;
      if (goldFirst(t, t.startKey) >= p.minMoves! + s.poorPlan) margin++;
      const zero = practiceGrade(p, "");
      partOf++;
      let good = zero.score === 0;
      for (const k of [1, Math.floor(line.length / 2), line.length - 1]) {
        const want = Math.round((130 * k) / line.length);
        if (Math.abs(practiceGrade(p, encodeMoves(line.slice(0, k))).score - want) > 1) good = false;
        // Back to the start by hand or Reset: nothing kept.
        if (practiceGrade(p, encodeMoves([...line.slice(0, k), RESET])).score !== 0) good = false;
      }
      if (good) part++;
    }
  }
  c.ok(shape === bank.length && bank.length === s.bank, `${level}: ${shape} of ${bank.length} boards have the level's shape and an in-range par`);
  c.ok(new Set(bank.map((e) => e.split("|")[0])).size === bank.length, `${level}: no board repeats`);
  c.ok(top === bank.length, `${level}: ${top} of ${bank.length} boards' lines score 200 (150 + 30 + 20) in a room and in practice`);
  c.ok(exact === sample, `${level}: an own search gives the stored par on ${exact} of ${sample} sampled boards`);
  c.ok(margin === sample, `${level}: gold car first costs ${s.poorPlan}+ extra slides on ${margin} of ${sample}`);
  c.ok(early === orderOf && order === orderOf, `${level}: a marked car home early never finishes and can move on (${order} of ${orderOf} boards)`);
  c.ok(refund === bank.length, `${level}: Undo and Reset give every slide back (${refund} of ${bank.length})`);
  c.ok(loose === bank.length, `${level}: two slides over par cost their share of 20 (${loose} of ${bank.length})`);
  c.ok(part === partOf, `${level}: unfinished is 130 x the slides saved, from the final lot; Reset and an untouched lot 0 (${part} of ${partOf}; slowest solver grade ${Math.round(slowest)} ms)`);
  const dealt = new Set<string>();
  let same = true;
  for (let seed = 1; seed <= 40; seed++) {
    const a = roomDeal("unblock", level, seed) as UnblockPuzzleData;
    same &&= JSON.stringify(a) === JSON.stringify(roomDeal("unblock", level, seed)) && a.unblockRev === 6 && a.gates?.length === (level === "expert" ? 3 : 2);
    dealt.add(JSON.stringify(a.vehicles));
  }
  c.ok(same && dealt.size > 20, `${level}: rooms deal unblockRev 6 by seed (${dealt.size} boards from 40 seeds)`);
}

if (!ONLY) {
  // Any clear distance in one drag is one move.
  const p = roomDeal("unblock", "easy", 3) as UnblockPuzzleData;
  const lot = unblockLot(p);
  c.ok(p.unblockRev === 6 && !p.gates && lot.cols === 6, "easy: unblockRev 6, the 6 by 6 lot and the gold car alone");
  let far: UnblockMove | null = null;
  for (const v of p.vehicles) for (const d of [2, 3, -2, -3]) if (applyMove(p.vehicles, { id: v.id, to: position(v) + d }, lot)) far = { id: v.id, to: position(v) + d };
  c.ok(far !== null && practiceGrade(p, encodeMoves([far!])).extra?.["moves"] === 1, "a slide of several bays is one move");
  const line = lineOf(p);
  c.ok(is200(practiceGrade(p, encodeMoves(line), line.length * PACE)) && is200(roomGrade(p, encodeMoves(line), line.length * PACE)), "easy: the line scores 200");
  c.ok(practiceGrade(p, "").score === 0, "easy: untouched is 0");
}
if (!ONLY) c.legacy("unblock");
c.done();
