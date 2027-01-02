/**
 * untangle-legal-check (untangleRev 2, 22 Dec 2026, docs/gameplay/games/untangle.md): legal layouts only, exact par under
 * those rules, 200 on every dealt deal through the room's and practice's grade, and untangleRev 1 untouched.
 *
 *  1. Every deal: untangleRev 2, no thread through a bead at the start, after each par drag or at the end; par is the
 *     independent lower bound (no smaller set of free beads touches every starting crossing) and par legal drags do it.
 *  2. The whole bank, and room seeds at every level: 200 as 150 + 30 + 20.
 *  3. A drop through a bead, onto a bead and a tiny slip are refused and cost nothing; Undo and Reset refund the drag.
 *  4. Unfinished: 130 x the share of the starting crossings gone from the final layout, never the best passed through.
 *  5. The near-thread test is whole numbers and agrees with an exact one.
 *  6. untangleRev 1 deals and grades as before (pattern-dec22-legacy-lib.ts).
 */
import { setDealPin } from "../src/lib/duel/dealEra";
import { UNTANGLE_EDGE, UNTANGLE_MIN_DRAG, UNTANGLE_THREAD_GAP, UNTANGLE_U, encodeUntangleLog, replayUntangle, untangleCount, untangleDealProblems, untangleNearThread, type UntangleEvent, type UntanglePuzzleData } from "../src/lib/duel/untangle";
import { UNTANGLE_BANK } from "../src/lib/duel/untangleBank.server";
import { UNTANGLE_PACE_BANK } from "../src/lib/duel/untanglePaceBank.server";
import { UNTANGLE_PACE_BANK_SIZE, UNTANGLE_BANK_SIZE, turnUntangle, unpackUntangle } from "../src/lib/duel/untangleDeal.server";
import { UNTANGLE_FINAL_MAX } from "../src/lib/duel/standard/untangleRules";
import { seededRng } from "../src/lib/duel/seededRng";
import type { PuzzleData } from "../src/lib/duel/types";
import { DEC22_LEVELS, FULL, checker, is200, partsOf, practiceGrade, roomDeal, roomGrade } from "./pattern-dec22-lib";

// The level pace (2 Jan 2027) has its own check (level-pace-check); this one keeps reading the deals it was written for.
setDealPin("preLevelPace", true);

const c = checker("untangle-legal-check");
const STEP_MS = 1_500;
const side = (a: readonly number[], b: readonly number[], q: readonly number[]) => Math.sign((b[0]! - a[0]!) * (q[1]! - a[1]!) - (b[1]! - a[1]!) * (q[0]! - a[0]!));

/** The fewest free beads touching every crossing, by sets of growing size, with its own crossing test. */
function lowerBound(p: UntanglePuzzleData): number {
  const sets: number[][] = [];
  for (let i = 0; i < p.edges.length; i++)
    for (let j = i + 1; j < p.edges.length; j++) {
      const v = [...p.edges[i]!, ...p.edges[j]!];
      if (new Set(v).size < 4) continue;
      const [A, B, C, D] = v.map((k) => p.dots[k]!) as [number[], number[], number[], number[]];
      if (side(A, B, C) * side(A, B, D) < 0 && side(C, D, A) * side(C, D, B) < 0) sets.push(v);
    }
  const can = (k: number, taken: Set<number>): boolean => {
    const open = sets.find((s) => !s.some((v) => taken.has(v)));
    if (!open) return true;
    if (k === 0) return false;
    return open.some((v) => !p.pins.includes(v) && can(k - 1, new Set([...taken, v])));
  };
  for (let k = 0; ; k++) if (can(k, new Set())) return k;
}
/** The nearest any thread comes to a bead it does not join, by plain geometry. */
function nearest(dots: readonly number[][], edges: readonly number[][]): number {
  let least = Infinity;
  for (const [a, b] of edges)
    for (let v = 0; v < dots.length; v++) {
      if (v === a || v === b) continue;
      const [A, B, C] = [dots[a!]!, dots[b!]!, dots[v]!];
      const len2 = (B[0]! - A[0]!) ** 2 + (B[1]! - A[1]!) ** 2;
      const t = Math.max(0, Math.min(1, ((C[0]! - A[0]!) * (B[0]! - A[0]!) + (C[1]! - A[1]!) * (B[1]! - A[1]!)) / len2));
      least = Math.min(least, Math.hypot(C[0]! - A[0]! - t * (B[0]! - A[0]!), C[1]! - A[1]! - t * (B[1]! - A[1]!)));
    }
  return least;
}
const parEvents = (p: UntanglePuzzleData, upTo = p.par, stepMs = STEP_MS): UntangleEvent[] => p.order!.slice(0, upTo).map((k, i) => ({ k: "m", d: k, x: p.home![k]![0]!, y: p.home![k]![1]!, t: (i + 1) * stepMs }));

/** What is wrong with a deal (empty: sound, par exact, 200 both ways). */
function problems(p: UntanglePuzzleData, stepMs = STEP_MS): string[] {
  const out = [...untangleDealProblems(p)];
  if (p.untangleRev !== 2) out.push(`untangleRev ${p.untangleRev}`);
  if (lowerBound(p) !== p.par || p.order!.length !== p.par) out.push(`par ${p.par} is not the independent bound`);
  const evs = parEvents(p, p.par, stepMs);
  for (let i = 0; i <= evs.length; i++) {
    const r = replayUntangle(p, evs.slice(0, i));
    if (r.refused || r.moves !== i) out.push(`par drag ${i} refused`);
    if (nearest(r.dots, p.edges) < UNTANGLE_THREAD_GAP - 1e-6) out.push(`a thread through a bead after drag ${i}`);
    if (r.finished !== (i === evs.length)) out.push(`finished ${r.finished} after drag ${i}`);
  }
  const answer = encodeUntangleLog(evs);
  const last = evs.length * stepMs;
  if (!is200(roomGrade(p as PuzzleData, answer, last))) out.push("room under 200");
  if (!is200(practiceGrade(p as PuzzleData, answer, last))) out.push("practice under 200");
  return out;
}

const SEEDS = FULL ? 1_000 : 150;
const sample: UntanglePuzzleData[] = [];
for (const level of DEC22_LEVELS) {
  const bad: string[] = [];
  const pars = new Set<number>();
  for (let i = 0; i < SEEDS; i++) {
    const p = roomDeal("untangle", level, 9_001 + i * 7_919) as UntanglePuzzleData;
    if (i < 25) sample.push(p);
    pars.add(p.par);
    const w = problems(p);
    if (w.length) bad.push(`seed ${i}: ${w[0]}`);
  }
  c.ok(bad.length === 0, `${level}: ${SEEDS - bad.length} of ${SEEDS} room deals sound, par exact (${[...pars].sort().join(", ")}) and 200 through the room and practice${bad.length ? `: ${bad.slice(0, 3).join("; ")}` : ""}`);
  c.ok(JSON.stringify(roomDeal("untangle", level, 77)) === JSON.stringify(roomDeal("untangle", level, 77)), `${level}: a room seed deals the same beads every time`);
  if (level === "easy") continue;
  const bank = UNTANGLE_BANK[level];
  const badBank = bank.map((text, i) => [i, problems(turnUntangle(unpackUntangle(text, level), i & 7))] as const).filter(([, w]) => w.length);
  c.ok(bank.length === UNTANGLE_BANK_SIZE[level] && new Set(bank).size === bank.length && badBank.length === 0, `${level}: all ${bank.length} banked boards are different, sound, exact and reach 200${badBank.length ? `: entry ${badBank[0]![0]} ${badBank[0]![1][0]}` : ""}`);
}

/* The level pace (2 Jan 2027): its own banks whole, and room deals at every level, by the same tests at its quicker par. */
setDealPin("preLevelPace", false);
for (const level of ["normal", "hard"] as const) {
  const bank = UNTANGLE_PACE_BANK[level];
  const bad = bank.map((text, i) => [i, problems({ ...(roomDeal("untangle", level, 1, true) as UntanglePuzzleData), ...turnUntangle(unpackUntangle(text, level), i & 7) }, 700)] as const).filter(([, w]) => w.length);
  c.ok(bank.length === UNTANGLE_PACE_BANK_SIZE[level] && new Set(bank).size === bank.length && bad.length === 0, `level pace ${level}: all ${bank.length} banked boards are different, sound, exact and 200${bad.length ? `: ${bad[0]![0]} ${bad[0]![1][0]}` : ""}`);
}
for (const level of DEC22_LEVELS) {
  const bad = Array.from({ length: SEEDS }, (_, i) => problems(roomDeal("untangle", level, 9_001 + i * 7_919, true) as UntanglePuzzleData, 700)).filter((w) => w.length);
  c.ok(bad.length === 0, `level pace ${level}: ${SEEDS - bad.length} of ${SEEDS} room deals sound, par exact and 200${bad.length ? `: ${bad[0]![0]}` : ""}`);
}
setDealPin("preLevelPace", true);

/* 3. Refused drops and refunds. */
{
  const p = { n: 5, pins: [], untangleRev: 2, dots: [[100, 100], [900, 100], [100, 900], [900, 900], [500, 200]], edges: [[0, 3], [1, 2]] };
  const drop = (d: number, x: number, y: number, rev = 2) => replayUntangle({ ...p, untangleRev: rev }, [{ k: "m", d, x, y, t: 5 }]);
  c.ok(drop(4, 300, 300).refused === 1 && drop(4, 300, 300, 1).moves === 1, "a bead dropped on another pair's thread is refused (and was allowed on untangleRev 1)");
  c.ok(drop(0, 200, 100).moves === 1 && drop(1, 120, 120).refused === 1, "a clear drop counts; one onto a bead is refused");
  c.ok(drop(4, 500 + UNTANGLE_MIN_DRAG - 1, 200).refused === 1 && drop(4, 500 + UNTANGLE_MIN_DRAG, 200).moves === 1, `a drop less than ${UNTANGLE_MIN_DRAG} units away is no drag`);
  let refund = 0;
  for (const q of sample) {
    const [one] = parEvents(q, 1);
    const T = STEP_MS;
    const undo = [one!, { k: "u" as const, t: T }, ...parEvents(q).map((e) => ({ ...e, t: e.t + T }))];
    const reset = [...parEvents(q, q.par - 1), { k: "r" as const, t: (q.par - 1) * T }, ...parEvents(q).map((e) => ({ ...e, t: e.t + q.par * T }))];
    if ([undo, reset].every((evs) => is200(practiceGrade(q as PuzzleData, encodeUntangleLog(evs), evs.at(-1)!.t)))) refund++;
  }
  c.ok(refund === sample.length, `Undo and Reset refund the drags: still 200 after them (${refund} of ${sample.length})`);
}

/* 4. The grade's other values. */
{
  let empty = 0, share = 0, wasted = 0, worse = 0;
  for (const q of sample) {
    if (practiceGrade(q as PuzzleData, encodeUntangleLog([])).score === 0 && practiceGrade(q as PuzzleData, "").score === 0) empty++;
    const evs = parEvents(q, q.par - 1);
    const left = untangleCount(replayUntangle(q, evs).dots, q.edges);
    const g = practiceGrade(q as PuzzleData, encodeUntangleLog(evs));
    if (!g.isCorrect && g.score === Math.round((UNTANGLE_FINAL_MAX * (q.start - left)) / q.start)) share++;
    // Putting the beads back where they started, one by one, gives the credit back.
    const back = [...evs].reverse().map((e, i) => ({ k: "m" as const, d: (e as { d: number }).d, x: q.dots[(e as { d: number }).d]![0]!, y: q.dots[(e as { d: number }).d]![1]!, t: (q.par + i) * STEP_MS }));
    const r = replayUntangle(q, [...evs, ...back]);
    if (practiceGrade(q as PuzzleData, encodeUntangleLog([...evs, ...back])).score === Math.round((UNTANGLE_FINAL_MAX * Math.max(0, q.start - r.crossings)) / q.start)) worse++;
    // One spare drag: a finish with fewer moves points.
    const k = q.order![0]!;
    for (let tries = 0, rng = seededRng(q.start * 31 + k); tries < 400; tries++) {
      const spare: UntangleEvent = { k: "m", d: k, x: UNTANGLE_EDGE + rng.below(UNTANGLE_U - 2 * UNTANGLE_EDGE), y: UNTANGLE_EDGE + rng.below(UNTANGLE_U - 2 * UNTANGLE_EDGE), t: 100 };
      const s = replayUntangle(q, [spare, ...parEvents(q)]);
      if (!s.finished || s.moves !== q.par + 1) continue;
      const full = practiceGrade(q as PuzzleData, encodeUntangleLog([spare, ...parEvents(q)]), q.par * STEP_MS);
      if (full.isCorrect && partsOf(full).efficiency === Math.round(20 * (1 - 1 / q.par))) wasted++;
      break;
    }
  }
  const n = sample.length;
  c.ok(empty === n, `an untouched round scores 0 (${empty} of ${n})`);
  c.ok(share === n, `unfinished: ${UNTANGLE_FINAL_MAX} x the share of the starting crossings gone (${share} of ${n})`);
  c.ok(worse === n, `the layout left standing counts, not the best one passed through (${worse} of ${n})`);
  c.ok(wasted === n, `one drag over par costs its share of the 20 (${wasted} of ${n})`);
}

/* 5. The near-thread test. */
{
  const rng = seededRng(5);
  let bad = 0;
  for (let i = 0; i < 20_000; i++) {
    const q = () => [rng.below(1001), rng.below(1001)] as [number, number];
    const [a, b, v] = [q(), q(), q()];
    if (a[0] === b[0] && a[1] === b[1]) continue;
    const d = nearest([a, b, v], [[0, 1]]);
    if (Math.abs(d - UNTANGLE_THREAD_GAP) > 1e-6 && untangleNearThread(v, a, b) !== d < UNTANGLE_THREAD_GAP) bad++;
  }
  c.ok(bad === 0, `the near-thread test agrees with plain geometry on 20,000 cases (${bad} differ)`);
}

c.legacy("untangle");
c.done();
