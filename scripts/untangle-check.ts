/**
 * untangle-check (Untangle, Pattern, Dec 2026, untangleRev 1): the rules, the par proof, and every deal reaching 200
 * through the SERVER's own grade at every level, on the paths a registered game is dealt and graded by. No browser.
 *
 *  1. Crossings: the strict segment test against an independent one (exact rationals by cross products, shared ends
 *     never cross) on random layouts.
 *  2. Par, proved exact on every deal: at least `par` drags are needed (an independent search over bead sets, smallest
 *     first: a crossing whose four beads all stay put is still there, and pinned beads never move), and `par` drags do
 *     it (the dealt home layout, each bead dropped home in the dealt order, is a legal drop and leaves no crossing).
 *  3. The log: encode → decode round-trips; an unreadable move and a move after the receipt are dropped; out-of-order
 *     times are clamped; a pinned bead, a drop onto another bead, off the board or where it was is refused and is not a
 *     move; Undo and Reset with nothing to undo are refused.
 *  4. Rooms and practice: room seeds at every level (Easy 1,000; Normal 400, Hard 200, Expert 80; 1,000 each with
 *     CHECKS_FULL=1), dealt by the round engine (dealRounds), played by the par drags (one every 1.5 s) and graded by
 *     the room's grade (gradeRound) and practice's (gradeAnswer): 200 every time (150 + 30 speed + 20 moves); every deal
 *     is sound for its level (beads, pins, clock, start count); the deal is deterministic and spreads.
 *  5. The graders agree (gradeAnswer and the standalone gradeUntangleAnswer), finished or not.
 *  6. The grade is not a constant: a wasted move costs moves points; Undo and Reset are free; the par drags less the
 *     last are unfinished and at most 130; an empty log scores 0; any layout with no crossing is a finish.
 *  7. Nothing private reaches the phone: the home layout and the order are server-only (secrets.ts).
 *  8. The board: units ↔ px round-trip; a touch within 22 px picks the nearest bead.
 *  9. Registered: an active Pattern game, drawn by the room's selection.
 *
 *   bun scripts/untangle-check.ts          (CHECKS_FULL=1: 1,000 room seeds at every level)
 */
import { ACTIVE_PUZZLE_TYPES, isPlayable, puzzleInfo, puzzleTimeLimitMs, typesInCategory } from "../src/lib/duel/catalogue";
import {
  UNTANGLE_EDGE,
  UNTANGLE_U,
  decodeUntangleLog,
  encodeUntangleLog,
  isUntanglePuzzle,
  replayUntangle,
  untangleCount,
  untangleDealProblems,
  untangleSegCross,
  type UntangleEvent,
  type UntanglePuzzleData,
} from "../src/lib/duel/untangle";
import { UNTANGLE_LEVEL_NAMES, UNTANGLE_LEVELS, untangleMinPar, type UntangleLevelName } from "../src/lib/duel/untangleLevels";
import { dealRounds, gradeAnswer } from "../src/lib/duel/generate.server";
import { gradeRound } from "../src/lib/duel/roomGrade.server";
import { splitPuzzle } from "../src/lib/duel/secrets";
import { pickRoundOrder } from "../src/lib/duel/selection";
import { gradeUntangleAnswer } from "../src/lib/duel/standard/untangle.server";
import type { PuzzleData } from "../src/lib/duel/types";
import { seededRng } from "../src/lib/duel/seededRng";
import { pinPrePatternDec22 } from "../src/lib/duel/patternDec22";
import { UT_TOUCH, untangleLayout, untanglePick, utToPx, utToUnits } from "../src/puzzles/untangleScene";

// These are untangleRev 1's own rules; untangleRev 2 (22 Dec 2026) has untangle-legal-check.ts.
pinPrePatternDec22(true);

const failures: string[] = [];
let assertions = 0;
const ok = (cond: boolean, label: string) => {
  assertions++;
  if (!cond) failures.push(label);
  console.log(`${cond ? "PASS" : "FAIL"} ${label}`);
};
const FULL = process.env["CHECKS_FULL"] === "1";
const levelOpt = (name: UntangleLevelName) => (name === "normal" ? {} : { level: name as "easy" | "hard" | "expert" });
const T0 = Date.UTC(2026, 11, 18, 12);
const STEP_MS = 1_500;

/* An independent crossing test: two threads cross when each one's ends lie strictly on opposite sides of the other. */
function side(a: readonly number[], b: readonly number[], c: readonly number[]): number {
  return Math.sign((b[0]! - a[0]!) * (c[1]! - a[1]!) - (b[1]! - a[1]!) * (c[0]! - a[0]!));
}
function crosses(a: readonly number[], b: readonly number[], c: readonly number[], d: readonly number[]): boolean {
  return side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0;
}
function crossingSets(dots: readonly number[][], edges: readonly number[][]): number[][] {
  const out: number[][] = [];
  for (let i = 0; i < edges.length; i++)
    for (let j = i + 1; j < edges.length; j++) {
      const [a, b] = edges[i]!;
      const [c, d] = edges[j]!;
      if (a === c || a === d || b === c || b === d) continue;
      if (crosses(dots[a!]!, dots[b!]!, dots[c!]!, dots[d!]!)) out.push([a!, b!, c!, d!]);
    }
  return out;
}
/** The fewest free beads touching every crossing, by sets of growing size (not the bitmask sweep the game uses). */
function fewestTouching(dots: readonly number[][], edges: readonly number[][], pins: readonly number[], n: number): number {
  const sets = crossingSets(dots, edges);
  if (!sets.length) return 0;
  const free = Array.from({ length: n }, (_, k) => k).filter((k) => !pins.includes(k));
  const pick: number[] = [];
  const tryK = (k: number, from: number): boolean => {
    if (pick.length === k) return sets.every((s) => s.some((v) => pick.includes(v)));
    for (let i = from; i < free.length; i++) {
      pick.push(free[i]!);
      if (tryK(k, i + 1)) return true;
      pick.pop();
    }
    return false;
  };
  for (let k = 1; k <= free.length; k++) if (tryK(k, 0)) return k;
  return Infinity;
}

/* 1. Crossings. */
{
  const rng = seededRng(31);
  let bad = 0;
  for (let i = 0; i < 20_000; i++) {
    const p = () => [UNTANGLE_EDGE + rng.below(UNTANGLE_U - 2 * UNTANGLE_EDGE), UNTANGLE_EDGE + rng.below(UNTANGLE_U - 2 * UNTANGLE_EDGE)] as [number, number];
    // Small grids too, so touching and collinear cases come up.
    const q = () => (i % 2 ? p() : ([UNTANGLE_EDGE + 100 * rng.below(5), UNTANGLE_EDGE + 100 * rng.below(5)] as [number, number]));
    const a = q(), b = q(), c = q(), d = q();
    if (untangleSegCross(a, b, c, d) !== crosses(a, b, c, d)) bad++;
  }
  ok(bad === 0, `the thread crossing test agrees with an independent one on 20,000 pairs (${bad} differ)`);
}

/* 3. The log. */
{
  const evs: UntangleEvent[] = [{ k: "m", d: 3, x: 512, y: 640, t: 100 }, { k: "u", t: 200 }, { k: "r", t: 300 }];
  ok(JSON.stringify(decodeUntangleLog(encodeUntangleLog(evs), 1_000).events) === JSON.stringify(evs), "the log round-trips");
  const d = decodeUntangleLog("ut1:1>100.100@10,zz@20,2>300.300@5000,u@30", 4_000);
  ok(d.events.length === 2 && d.diag.dropped === 2, `an unreadable move and a move past the receipt are dropped (${JSON.stringify(d.diag)})`);
  const c = decodeUntangleLog("ut1:1>100.100@500,u@100", 1_000);
  ok(c.diag.clamped === 1 && c.events[1]!.t === 500, "out-of-order times are clamped");
  ok(decodeUntangleLog("3>1.1@1", 1_000).events.length === 0, "a log without its prefix is not read");
  const p = { n: 4, pins: [0], dots: [[100, 100], [900, 100], [100, 900], [900, 900]], edges: [[0, 3], [1, 2]] };
  const r = replayUntangle(p, [
    { k: "u", t: 1 },
    { k: "r", t: 2 },
    { k: "m", d: 0, x: 500, y: 100, t: 3 }, // pinned
    { k: "m", d: 1, x: 120, y: 120, t: 4 }, // onto bead 0
    { k: "m", d: 1, x: 10, y: 500, t: 5 }, // off the board
    { k: "m", d: 1, x: 900, y: 100, t: 6 }, // where it was
    { k: "m", d: 7, x: 500, y: 500, t: 7 }, // no such bead
  ]);
  ok(r.refused === 7 && r.moves === 0 && r.drops === 0 && r.crossings === 1, `a pinned bead, onto a bead, off the board, where it was, no bead, and Undo/Reset with nothing to undo are refused (${JSON.stringify(r)})`);
  const w = replayUntangle(p, [{ k: "m", d: 1, x: 100, y: 500, t: 9 }]);
  ok(w.finished && w.finishMs === 9 && w.moves === 1, "the drop that leaves no crossing is the finish");
}

/* 4. Rooms and practice: every deal reaches 200 at every level. */
function roomGrade(p: PuzzleData, answer: string, lastMs: number, lagMs = 150) {
  const limit = puzzleTimeLimitMs(p);
  return gradeRound(p, { mode: "phase", phase: "puzzle", phaseStartedAt: new Date(T0).toISOString(), nowMs: T0 + lastMs + lagMs }, answer, limit - lastMs).graded;
}
const is200 = (g: { score: number; isCorrect: boolean; extra: Record<string, unknown> | null }) => {
  const parts = g.extra?.["parts"] as { kind?: string; base?: number; speed?: number; efficiency?: number } | undefined;
  return g.score === 200 && g.isCorrect && parts?.kind === "finish" && parts.base === 150 && parts.speed === 30 && parts.efficiency === 20 && g.extra?.["standard"] === 1;
};
/** The par drags: each bead in the order dropped home, one every STEP_MS. */
function parEvents(p: UntanglePuzzleData, upTo = p.order!.length): UntangleEvent[] {
  return p.order!.slice(0, upTo).map((k, i) => ({ k: "m" as const, d: k, x: p.home![k]![0]!, y: p.home![k]![1]!, t: (i + 1) * STEP_MS }));
}
const SEEDS_OF: Record<UntangleLevelName, number> = FULL ? { easy: 1000, normal: 1000, hard: 1000, expert: 1000 } : { easy: 1000, normal: 400, hard: 200, expert: 80 };
const deals = new Map<UntangleLevelName, UntanglePuzzleData[]>();
const proof: string[] = [];
for (const name of UNTANGLE_LEVEL_NAMES) {
  const L = UNTANGLE_LEVELS[name];
  const seeds = Array.from({ length: SEEDS_OF[name] }, (_, i) => 6_007 + i * 7_919);
  let dealt = 0, legal = 0, lower = 0, upper = 0, room200 = 0, practice200 = 0;
  const first: string[] = [];
  const seen = new Set<string>();
  const list: UntanglePuzzleData[] = [];
  for (const seed of seeds) {
    const [p] = dealRounds(["untangle"], { seed, unblockRow: null, ...levelOpt(name) });
    if (!p || !isUntanglePuzzle(p) || !p.home || !p.order) {
      first.push(`seed ${seed}: not an Untangle deal`);
      continue;
    }
    dealt++;
    list.push(p);
    seen.add(JSON.stringify(p.dots));
    const pinsOk = p.pins.length === L.pins && new Set(p.pins).size === L.pins && p.pins.every((k) => k >= 0 && k < p.n);
    if ((p.level ?? "normal") === name && p.untangleRev === 1 && p.n === L.n && pinsOk && p.timeLimitMs === L.timeLimitMs && p.fullByMs === L.fullByMs && p.timeLimitMs <= 120_000 && p.par >= untangleMinPar(L) && p.par <= L.moved && untangleDealProblems(p).length === 0) legal++;
    else if (first.length < 3) first.push(`seed ${seed}: ${untangleDealProblems(p).join(", ") || "the level's shape"}`);
    if (fewestTouching(p.dots, p.edges, p.pins, p.n) === p.par) lower++;
    else if (first.length < 3) first.push(`seed ${seed}: par ${p.par} is not the independent lower bound`);
    const evs = parEvents(p);
    const rp = replayUntangle(p, evs);
    if (rp.finished && rp.moves === p.par && p.order.length === p.par && crossingSets(rp.dots, p.edges).length === 0) upper++;
    else if (first.length < 3) first.push(`seed ${seed}: the par drags leave ${rp.crossings}`);
    const answer = encodeUntangleLog(evs);
    const last = evs[evs.length - 1]!.t;
    const room = roomGrade(p, answer, last);
    if (is200(room)) room200++;
    else if (first.length < 3) first.push(`seed ${seed}: room ${room.score} ${JSON.stringify(room.extra?.["parts"])} at ${last} ms`);
    const practice = gradeAnswer(p, answer, puzzleTimeLimitMs(p) - last);
    if (is200(practice)) practice200++;
    else if (first.length < 3) first.push(`seed ${seed}: practice ${practice.score}`);
  }
  deals.set(name, list);
  const n = seeds.length;
  ok(dealt === n && legal === dealt, `${name}: ${legal} of ${n} room deals carry the level's ${L.n} beads, ${L.pins} pins, a par of ${untangleMinPar(L)}–${L.moved} and fixed ${L.timeLimitMs / 1000} s clock${first.length ? `: ${first.join("; ")}` : ""}`);
  ok(lower === dealt, `${name}: no untangling takes fewer than par drags on ${lower} of ${dealt} deals (the independent search)`);
  ok(upper === dealt, `${name}: par drags untangle it on ${upper} of ${dealt} deals (so par is exact)`);
  ok(room200 === dealt, `${name}: ${room200} of ${dealt} room deals reach 200 through the room's grade (the par drags, one every 1.5 s)`);
  ok(practice200 === dealt, `${name}: ${practice200} of ${dealt} reach 200 through practice's grade`);
  ok(seen.size === dealt, `${name}: the deal spreads (${seen.size} different layouts in ${dealt})`);
  const a = dealRounds(["untangle"], { seed: seeds[0]!, unblockRow: null, ...levelOpt(name) })[0];
  const b = dealRounds(["untangle"], { seed: seeds[0]!, unblockRow: null, ...levelOpt(name) })[0];
  ok(JSON.stringify(a) === JSON.stringify(b), `${name}: a room seed deals the same beads every time`);
  const pars = list.map((p) => p.par);
  const starts = list.map((p) => p.start);
  proof.push(`${name} ${room200}/${n} room, ${practice200}/${dealt} practice, par ${Math.min(...pars)}–${Math.max(...pars)}, start ${Math.min(...starts)}–${Math.max(...starts)} crossings`);
}

/* 5. The graders agree. */
{
  let bad = 0, tried = 0;
  for (const name of UNTANGLE_LEVEL_NAMES)
    for (const p of deals.get(name)!.slice(0, 40)) {
      for (const answer of [encodeUntangleLog(parEvents(p)), encodeUntangleLog(parEvents(p, 1)), ""]) {
        tried++;
        const a = gradeAnswer(p as PuzzleData, answer, 0);
        const b = gradeUntangleAnswer(p, answer, 0);
        if (a.score !== b.score || a.isCorrect !== b.isCorrect) bad++;
      }
    }
  ok(bad === 0, `gradeAnswer and gradeUntangleAnswer agree on ${tried} answers (${bad} differ)`);
}

/* 6. The grade is not a constant. */
{
  const at = (p: UntanglePuzzleData, evs: UntangleEvent[]) => gradeAnswer(p as PuzzleData, encodeUntangleLog(evs), 0);
  /** A spot for bead k that the rules allow and that is neither where it is nor its home. */
  const elsewhere = (p: UntanglePuzzleData, dots: readonly number[][], k: number): [number, number] | null => {
    for (let x = UNTANGLE_EDGE; x <= UNTANGLE_U - UNTANGLE_EDGE; x += 37)
      for (let y = UNTANGLE_EDGE; y <= UNTANGLE_U - UNTANGLE_EDGE; y += 41) {
        if (x === p.home![k]![0] && y === p.home![k]![1]) continue;
        const r = replayUntangle({ ...p, dots: dots.map((q) => q.slice()) }, [{ k: "m", d: k, x, y, t: 0 }]);
        if (r.moves === 1 && !r.finished) return [x, y];
      }
    return null;
  };
  let wasted = 0, undoFree = 0, resetFree = 0, partial = 0, emptyZero = 0, anyLayout = 0, tried = 0;
  for (const name of UNTANGLE_LEVEL_NAMES)
    for (const p of deals.get(name)!.slice(0, 40)) {
      tried++;
      const par = parEvents(p);
      const k0 = p.order![0]!;
      const spot = elsewhere(p, p.dots, k0);
      // A wasted move: the first bead somewhere else first, then the par drags (par + 1 moves).
      if (spot) {
        const evs: UntangleEvent[] = [{ k: "m", d: k0, x: spot[0], y: spot[1], t: 500 }, ...par];
        const g = at(p, evs);
        const parts = g.extra?.["parts"] as { efficiency?: number } | undefined;
        if (g.isCorrect && g.score < 200 && g.score >= 150 && (parts?.efficiency ?? 20) < 20) wasted++;
        // The same wasted move taken back with Undo: free.
        const u = at(p, [{ k: "m", d: k0, x: spot[0], y: spot[1], t: 500 }, { k: "u", t: 700 }, ...par]);
        if (is200(u)) undoFree++;
        // Everything taken back with Reset, then the par drags: free.
        const T = STEP_MS * par.length;
        const r = at(p, [...par.slice(0, -1), { k: "r", t: T }, ...par.map((e) => ({ ...e, t: e.t + T }))]);
        if (is200(r)) resetFree++;
      }
      // The par drags less the last: unfinished, at most 130.
      const u = at(p, par.slice(0, -1));
      if (!u.isCorrect && u.score <= 130 && u.score >= 0) partial++;
      if (at(p, []).score === 0) emptyZero++;
      // Another layout with no crossing: the home layout reached in reverse order is still a finish (or an earlier one).
      const rev = [...par].reverse().map((e, i) => ({ ...e, t: (i + 1) * STEP_MS }));
      const g = at(p, rev);
      if (g.isCorrect && g.score >= 150) anyLayout++;
    }
  ok(wasted === tried, `a wasted move is a finish below 200 with fewer moves points (${wasted} of ${tried})`);
  ok(undoFree === tried, `a move taken back with Undo costs nothing (${undoFree} of ${tried})`);
  ok(resetFree === tried, `moves taken back with Reset cost no moves points (${resetFree} of ${tried})`);
  ok(partial === tried, `the par drags less the last are unfinished and at most 130 (${partial} of ${tried})`);
  ok(emptyZero === tried, `an empty log scores 0 (${emptyZero} of ${tried})`);
  ok(anyLayout === tried, `the same drags in another order still finish (${anyLayout} of ${tried})`);
  // Unfinished credit rises with the crossings cleared.
  let rises = 0, pairs = 0;
  for (const p of deals.get("expert")!.slice(0, 30)) {
    const par = parEvents(p);
    if (par.length < 3) continue;
    pairs++;
    const one = at(p, par.slice(0, 1));
    const two = at(p, par.slice(0, par.length - 1));
    const r1 = replayUntangle(p, par.slice(0, 1)), r2 = replayUntangle(p, par.slice(0, par.length - 1));
    if ((r2.least < r1.least ? two.score > one.score : two.score >= one.score - 10) && two.score > 0) rises++;
  }
  ok(rises === pairs && pairs > 0, `unfinished credit follows the crossings cleared (${rises} of ${pairs})`);
}

/* 7. Nothing private reaches the phone. */
{
  const p = dealRounds(["untangle"], { seed: 4242, unblockRow: null })[0]! as UntanglePuzzleData;
  const split = splitPuzzle(p as PuzzleData);
  const pub = split.pub as Record<string, unknown>;
  const priv = split.priv as Record<string, unknown>;
  ok(!("home" in pub) && !("order" in pub) && JSON.stringify(priv["home"]) === JSON.stringify(p.home) && JSON.stringify(priv["order"]) === JSON.stringify(p.order), "the home layout and the order are server-only: the phone's half has none of them");
  ok(Array.isArray(pub["dots"]) && Array.isArray(pub["edges"]) && Array.isArray(pub["pins"]) && pub["par"] === p.par, "the phone has the beads, threads, pins and par");
}

/* 8. The board. */
{
  let worst = 0, picks = 0, tries = 0;
  const rng = seededRng(77);
  for (const [w, h] of [[359, 420], [374, 520], [440, 640]] as const) {
    const X = untangleLayout(w, h);
    for (let i = 0; i < 200; i++) {
      const q = [UNTANGLE_EDGE + rng.below(UNTANGLE_U - 2 * UNTANGLE_EDGE), UNTANGLE_EDGE + rng.below(UNTANGLE_U - 2 * UNTANGLE_EDGE)];
      const [px, py] = utToPx(X, q);
      const [ux, uy] = utToUnits(X, px, py);
      worst = Math.max(worst, Math.hypot(ux - q[0]!, uy - q[1]!));
    }
    for (const p of deals.get("expert")!.slice(0, 10)) {
      for (let k = 0; k < p.n; k++) {
        tries++;
        const [px, py] = utToPx(X, p.dots[k]!);
        if (untanglePick(X, p.dots, px + 6, py - 6) === k) picks++;
      }
      const [fx, fy] = utToPx(X, p.dots[0]!);
      if (untanglePick(X, [p.dots[0]!], fx + UT_TOUCH + 2, fy) !== -1) picks = -1e9;
    }
  }
  ok(worst < 1e-6, `board px and units round-trip (worst ${worst})`);
  ok(picks === tries, `a touch 8 px off a bead picks it, past 22 px picks nothing (${picks} of ${tries})`);
}

/* 9. Registered. */
{
  ok(isPlayable("untangle") && ACTIVE_PUZZLE_TYPES.includes("untangle") && puzzleInfo("untangle").category === "pattern" && typesInCategory("pattern").includes("untangle"), "Untangle is an active Pattern game");
  let inRooms = 0;
  for (let s = 1; s <= 400; s++) if (pickRoundOrder({ categories: ["pattern"], seed: s }).includes("untangle")) inRooms++;
  ok(inRooms > 0, `the room's selection draws Untangle (${inRooms} of 400 Pattern seeds)`);
}

console.log(proof.map((l) => `  ${l}`).join("\n"));
if (failures.length) {
  console.log(`\nuntangle-check: FAIL (${failures.length} of ${assertions} assertions)`);
  process.exit(1);
}
console.log(`\nuntangle-check: PASS (${assertions} assertions)`);
