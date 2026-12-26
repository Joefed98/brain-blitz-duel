/**
 * loopline-agreed-check (Loopline, fencesRev 2, 22 Dec 2026; docs/gameplay/games/fences.md):
 *  1. Every banked board: one loop with its pairs, two or more without any one of them; the level's size, numbers and
 *     pairs; Hard's remote pair has no number beside it; a person-style solver finishes inside the clock.
 *  2. Every banked board, dealt: drawn edge by edge round the loop it is never charged and is 200 through the server.
 *  3. The clean bonus: 5 off for a stroke that makes a branch, an overfilled number or a loop too soon, once a stroke;
 *     ✕, taking lines away and Undo free; a tap on its way from line to ✕ free.
 *  4. A loop that breaks a pair is no finish. A blank partner is undecided, not broken.
 *  5. Unfinished: 130 × (right − extra) ÷ loop; ✕ marks and met zeros score nothing. Others see numbers met only.
 *
 *   bun scripts/loopline-agreed-check.ts [--part=k/n]
 */
import { LOOPLINE_AGREED, looplineNumbersMet, looplineViolationStrokes } from "../src/lib/duel/agreed/loopline";
import { LOOPLINE_BANK } from "../src/lib/duel/agreed/looplineBank.data";
import { loopTieBroken } from "../src/lib/duel/agreed/loopTies";
import { FENCES_CROSS, FENCES_EMPTY, FENCES_LINE, cellEdges, dotEdges, edgeDots, encodeFences, fencesEdgeCount } from "../src/lib/duel/fences";
import { solveFencesTied } from "../src/lib/duel/fences.server";
import { personSeconds, solveLikePerson } from "../src/lib/duel/logicHuman.server";
import { solutionProgress } from "../src/lib/duel/progressFigures";
import { turnSquare } from "../src/lib/duel/agreed/squareTurns";
import type { FencesPuzzleData } from "../src/lib/duel/types";
import { LEVELS, deal, dealBasics, done, grade, ok, partsOf, roomSeeds, timed } from "./logic-agreed-b-kit";

const [part = 1, parts = 1] = (process.argv.find((a) => a.startsWith("--part="))?.slice(7) ?? "1/1").split("/").map(Number);

const board = (p: FencesPuzzleData, lines: readonly number[], crosses: readonly number[] = []) => {
  const s = new Array<number>(fencesEdgeCount(p.size)).fill(FENCES_EMPTY);
  for (const e of crosses) s[e] = FENCES_CROSS;
  for (const e of lines) s[e] = FENCES_LINE;
  return encodeFences(s);
};
/** The loop's edges in drawing order, dot to dot. */
function walk(p: FencesPuzzleData): number[] {
  const on = new Set(p.solution!);
  const order = [p.solution![0]!];
  let dot = edgeDots(p.size, order[0]!)[1];
  while (order.length < on.size) {
    const next = dotEdges(p.size, dot).find((e) => on.has(e) && !order.includes(e))!;
    const [a, b] = edgeDots(p.size, next);
    dot = a === dot ? b : a;
    order.push(next);
  }
  return order;
}
const play = (p: FencesPuzzleData, drafts: string[], gap = 200) => {
  const run = timed(drafts, gap);
  return grade(p, run.answer, p.timeLimitMs! - run.endMs, p.timeLimitMs! - run.endMs);
};
const clean = (g: ReturnType<typeof play>) => partsOf(g).efficiency;

for (const level of LEVELS) {
  const L = LOOPLINE_AGREED.levels[level];
  const seen = new Map<string, FencesPuzzleData>();
  let tried = 0;
  for (const seed of roomSeeds(6000)) {
    if (seen.size >= LOOPLINE_BANK[level].length) break;
    tried++;
    const p = deal<FencesPuzzleData>("fences", level, seed);
    // One key for all eight turns of a board.
    const key = Array.from({ length: 8 }, (_, t) => {
      const at = turnSquare(p.size, t);
      return p.clues.reduce<number[]>((out, v, c) => ((out[at(c)] = v), out), []).join();
    }).sort()[0]!;
    if (!seen.has(key)) seen.set(key, p);
    if (tried === 1) dealBasics("fences", level, seed, ["solution"]);
  }
  ok(seen.size === LOOPLINE_BANK[level].length, `${level}: ${seen.size} of ${LOOPLINE_BANK[level].length} banked boards dealt in ${tried} rooms`);
  let top = 0;
  let n = 0;
  const people: number[] = [];
  for (const [i, p] of [...seen.values()].entries()) {
    if (i % parts !== part - 1) continue;
    n++;
    const at = `${level} board ${i}`;
    const on = new Set(p.solution!);
    // 1. The board.
    ok(p.fencesRev === 2 && p.size === L.size && p.timeLimitMs === L.timeLimitMs && L.timeLimitMs <= 120_000 && p.levelFullByS === L.fullByS, `${at}: stamp, size and clock`);
    ok(p.clues.every((v, c) => v < 0 || v === cellEdges(p.size, c).filter((e) => on.has(e)).length) && p.clues.filter((v) => v >= 0).length >= L.minClues, `${at}: numbers all right`);
    const ties = p.ties!;
    ok(ties.length === L.ties.length && ties.every((t) => Boolean(t.opposite) === (L.ties[0] === "opposite") && (on.has(t.a) === on.has(t.b)) !== Boolean(t.opposite)), `${at}: the level's pairs, all true`);
    if (level === "normal") ok(ties.filter((t) => on.has(t.a)).length === 1, `${at}: one pair on the loop and one off it`);
    if (level === "hard") {
      const bare = (e: number) => p.clues.every((v, c) => v < 0 || !(cellEdges(p.size, c) as number[]).includes(e));
      ok(ties.some((t) => bare(t.a) && bare(t.b)), `${at}: a pair with no number beside it`);
    }
    const proof = solveFencesTied(p.size, p.clues, ties);
    ok(proof.solutions === 1, `${at}: one loop with the pairs`);
    ties.forEach((_, j) => ok(solveFencesTied(p.size, p.clues, ties.filter((_t, k) => k !== j)).solutions >= 2, `${at}: without pair ${j} there are two`));
    const person = solveLikePerson(p);
    people.push(personSeconds(p, person));
    ok(person.solved && people.at(-1)! <= L.timeLimitMs / 1000, `${at}: a person finishes in time (${people.at(-1)!.toFixed(0)} s)`);
    // 2. 200.
    const order = walk(p);
    const route = order.map((_, k) => board(p, order.slice(0, k + 1)));
    ok(looplineViolationStrokes(p, route.map((draft, k) => ({ t: k * 200, draft }))) === 0, `${at}: drawing along the loop never costs anything`);
    // Any order is legal too: every part of the right loop keeps its dots, numbers and pieces open.
    const odd = [...order.filter((_, k) => k % 2 === 0), ...order.filter((_, k) => k % 2)];
    ok(looplineViolationStrokes(p, odd.map((_, k) => ({ t: k * 200, draft: board(p, odd.slice(0, k + 1)) }))) === 0, `${at}: separate pieces cost nothing`);
    const g = play(p, route);
    if (g.score === 200 && g.isCorrect) top++;
    else ok(false, `${at}: a clean fast loop is 200 (got ${g.score})`);

    // 3. The clean bonus. A branch: a third line at a dot the loop passes.
    const start = board(p, []);
    const dot = Array.from({ length: (p.size + 1) ** 2 }, (_, d) => d).find((d) => dotEdges(p.size, d).length > 2 && dotEdges(p.size, d).some((e) => on.has(e)))!;
    const two = dotEdges(p.size, dot).filter((e) => on.has(e));
    const three = dotEdges(p.size, dot).find((e) => !on.has(e))!;
    const onward = [board(p, two), start, ...route];
    const branch = board(p, [...two, three]);
    ok(clean(play(p, [board(p, two), branch, ...onward])) === 15, `${at}: a branch costs 5 and taking it away is free`);
    const swipe = [...dotEdges(p.size, dot)];
    ok(clean(play(p, [board(p, swipe), start, ...route])) === 15, `${at}: a swipe that crosses a corner is one stroke, one charge`);
    ok(clean(play(p, [board(p, two), branch, board(p, two), branch, ...onward])) === 10, `${at}: done again it costs again; Undo gives nothing back`);
    // Tap to ✕ passes through a line: free when quick, one charge when the line stood.
    const cross = board(p, two, [three]);
    ok(clean(play(p, [board(p, two), branch, cross, ...onward])) === 20, `${at}: a line on its way to a ✕ is free`);
    ok(clean(play(p, [board(p, two), branch, cross, ...onward], 1_100)) === 15, `${at}: a line that stood before the ✕ is charged`);
    const cell = Array.from({ length: p.size * p.size }, (_, c) => c).find((c) => p.clues[c]! >= 0 && p.clues[c]! < 3 && cellEdges(p.size, c).filter((e) => on.has(e)).length === p.clues[c]);
    if (cell !== undefined) {
      const over = cellEdges(p.size, cell).slice(0, p.clues[cell]! + 1);
      ok(clean(play(p, [board(p, over), start, ...route])) === 15, `${at}: an overfilled number costs 5`);
    }
    const open = Array.from({ length: p.size * p.size }, (_, c) => c).find((c) => p.clues[c]! < 0 && cellEdges(p.size, c).every((e) => p.clues.every((v, k) => k === c || v !== 0 || !(cellEdges(p.size, k) as number[]).includes(e))));
    if (open !== undefined) ok(clean(play(p, [board(p, cellEdges(p.size, open)), start, ...route])) === 15, `${at}: a loop closed too soon costs 5`);
    // 4. Pairs.
    const t = ties[0]!;
    const states = (a: number, b: number) => Array.from({ length: fencesEdgeCount(p.size) }, (_, e) => (e === t.a ? a : e === t.b ? b : FENCES_EMPTY));
    ok(!loopTieBroken(t, states(FENCES_LINE, FENCES_EMPTY)) && loopTieBroken(t, states(FENCES_LINE, t.opposite ? FENCES_LINE : FENCES_CROSS)), `${at}: a blank partner is undecided; a clash shows`);
    const other = solveFencesTied(p.size, p.clues, ties.slice(1)).first;
    if (other?.some((e) => !on.has(e))) ok(!grade(p, board(p, other), 10_000).isCorrect, `${at}: a loop that breaks the pair is no finish`);
    // 5. Unfinished.
    for (const k of [0, 1, order.length >> 1, order.length - 1]) {
      const body = board(p, order.slice(0, k), [three]);
      const u = grade(p, body, 0);
      ok(!u.isCorrect && u.score === Math.round((130 * k) / order.length), `${at}: ${k} right edges score ${u.score}; a ✕ adds nothing`);
      const { met, of } = looplineNumbersMet(p, body);
      ok(solutionProgress(p, body)?.text === `${met}/${of} numbers met`, `${at}: others see numbers met only`);
    }
    const every = Array.from({ length: fencesEdgeCount(p.size) }, (_, e) => e);
    ok(grade(p, board(p, every), 0).score <= 1, `${at}: every edge drawn scores nothing (${grade(p, board(p, every), 0).score})`);
  }
  ok(top === n, `${level}: ${top}/${n} boards reach 200`);
  people.sort((a, b) => a - b);
  console.log(`  ${level}: ${top}/${n} boards reach 200; a person-style solver takes ${people[0]?.toFixed(0)}–${people.at(-1)?.toFixed(0)} s (middle ${people[people.length >> 1]?.toFixed(0)} s) of ${L.timeLimitMs / 1000} s`);
}
done(`loopline-agreed${parts > 1 ? `@${part}/${parts}` : ""}`);
