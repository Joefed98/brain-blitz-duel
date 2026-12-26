/**
 * regions-agreed-check (Regions, fillominoRev 4, 22 Dec 2026; docs/gameplay/games/fillomino.md):
 *  1. Every banked board: one solution with its links and two or more without any one of them (searched to the end),
 *     every size given, the level's size, links and numbers, link ends in different regions of one size and never side by
 *     side, and a person-style solver finishing inside the clock.
 *  2. Every banked board, dealt: filled region by region it is 200 through the server; the phone's half has no solution.
 *  3. The clean bonus: 5 off for a stroke that makes a region too big, a link differ or a link join up; once a stroke;
 *     erasing and Undo free, and Undo never gives a charge back.
 *  4. A board that is legal but breaks a link is no finish. Two equal regions that touch only at a corner are legal.
 *  5. Unfinished: 130 × (right − wrong) ÷ blanks, never below 0. Others see finished regions only.
 *
 *   bun scripts/regions-agreed-check.ts [--part=k/n]
 */
import { REGIONS_AGREED, REGIONS_NUMBERS_FROM, regionViolationStrokes } from "../src/lib/duel/agreed/regions";
import { REGIONS_BANK } from "../src/lib/duel/agreed/regionsBank.data";
import { solveRegions } from "../src/lib/duel/agreed/regionsSolve";
import { encodeFillomino, fillominoGroups, fillominoNeighbours, fillominoSolvedGrid } from "../src/lib/duel/fillomino";
import { personSeconds, solveLikePerson } from "../src/lib/duel/logicHuman.server";
import { solutionProgress } from "../src/lib/duel/progressFigures";
import { turnSquare } from "../src/lib/duel/agreed/squareTurns";
import type { FillominoPuzzleData } from "../src/lib/duel/types";
import { LEVELS, deal, dealBasics, done, grade, ok, partsOf, roomSeeds, timed } from "./logic-agreed-b-kit";

const [part = 1, parts = 1] = (process.argv.find((a) => a.startsWith("--part="))?.slice(7) ?? "1/1").split("/").map(Number);
const enc = encodeFillomino;

/** The boards after each region is filled in one stroke, in the order given. */
function strokes(p: FillominoPuzzleData): string[] {
  const vals = [...p.givens];
  return fillominoGroups(p.size, p.solution!).cells.flatMap((m) => {
    if (m.every((c) => vals[c])) return [];
    for (const c of m) vals[c] = p.solution![c]!;
    return [enc(vals)];
  });
}
const play = (p: FillominoPuzzleData, drafts: string[], gap = 200) => {
  const run = timed(drafts, gap);
  return grade(p, run.answer, p.timeLimitMs! - run.endMs, p.timeLimitMs! - run.endMs);
};

for (const level of LEVELS) {
  const L = REGIONS_AGREED.levels[level];
  const seen = new Map<string, FillominoPuzzleData>();
  let tried = 0;
  for (const seed of roomSeeds(4000)) {
    if (seen.size >= REGIONS_BANK[level].length) break;
    tried++;
    const p = deal<FillominoPuzzleData>("fillomino", level, seed);
    // One key for all eight turns of a board.
    const key = Array.from({ length: 8 }, (_, t) => {
      const at = turnSquare(p.size, t);
      return p.givens.reduce<number[]>((out, v, c) => ((out[at(c)] = v), out), []).join();
    }).sort()[0]!;
    if (!seen.has(key)) seen.set(key, p);
    if (tried === 1) dealBasics("fillomino", level, seed, ["solution"]);
  }
  ok(seen.size === REGIONS_BANK[level].length, `${level}: ${seen.size} of ${REGIONS_BANK[level].length} banked boards dealt in ${tried} rooms`);
  ok(Math.min(...[...seen.values()].map((p) => p.givens.filter(Boolean).length)) === REGIONS_NUMBERS_FROM[level], `${level}: the level picture says ${REGIONS_NUMBERS_FROM[level]} or more numbers`);
  let top = 0;
  let n = 0;
  const people: number[] = [];
  for (const [i, p] of [...seen.values()].entries()) {
    if (i % parts !== part - 1) continue;
    n++;
    const at = `${level} board ${i}`;
    const sol = p.solution!;
    const { cells, group } = fillominoGroups(p.size, sol);
    // 1. The board.
    ok(p.fillominoRev === 4 && p.size === L.size && p.timeLimitMs === L.timeLimitMs && L.timeLimitMs <= 120_000 && p.levelFullByS === L.fullByS, `${at}: stamp, size and clock`);
    const count = p.givens.filter(Boolean).length;
    ok(count >= L.givens[0] && count <= L.givens[1] && p.givens.every((g, c) => !g || g === sol[c]), `${at}: ${count} numbers, all right`);
    ok([...new Set(sol)].every((v) => p.givens.includes(v)), `${at}: every size is given`);
    ok(JSON.stringify(p.links!.map((l) => l.length)) === JSON.stringify(L.links), `${at}: the level's links`);
    for (const l of p.links!) {
      ok(new Set(l.map((c) => sol[c])).size === 1 && new Set(l.map((c) => group[c])).size === l.length, `${at}: a link joins different regions of one size`);
      ok(!l.some((a) => l.some((b) => fillominoNeighbours(p.size, a).includes(b))), `${at}: linked squares are not side by side`);
      const fixed = l.filter((c) => p.givens[c]).length;
      ok(L.fixedEnd === "either" ? fixed <= 1 : fixed === (L.fixedEnd ? 1 : 0), `${at}: ${fixed} fixed ends`);
    }
    const proof = solveRegions(p.size, p.givens, p.links!, 2, 3_000_000);
    ok(!proof.exhausted && proof.count === 1 && proof.solutions[0]!.every((v, c) => v === sol[c]), `${at}: one solution, the stored one`);
    p.links!.forEach((_, j) => {
      const without = solveRegions(p.size, p.givens, p.links!.filter((_l, k) => k !== j), 2, 3_000_000);
      ok(without.count >= 2, `${at}: without link ${j} there are two answers`);
      // 4. A legal board that breaks the link is no finish.
      const other = without.solutions.find((s) => s.some((v, c) => v !== sol[c]));
      if (other) ok(fillominoSolvedGrid(p.size, other) && !grade(p, enc(other), 10_000).isCorrect, `${at}: the other answer breaks link ${j} and is no finish`);
    });
    // The person-style solver works along the rows, so its time swings with the way a board is turned; a player's does
    // not. The board is timed on its best turn, as the builder timed it.
    const person = Math.min(...Array.from({ length: 8 }, (_, t) => {
      const at8 = turnSquare(p.size, t);
      const turn = (vs: readonly number[]) => vs.reduce<number[]>((out, v, c) => ((out[at8(c)] = v), out), []);
      const q = { ...p, givens: turn(p.givens), solution: turn(sol), links: p.links!.map((l) => l.map(at8)) };
      const r = solveLikePerson(q);
      return r.solved ? personSeconds(q, r) : Infinity;
    }));
    people.push(person);
    ok(person <= L.timeLimitMs / 1000, `${at}: a person finishes in time (${person.toFixed(0)} s)`);
    // 2. 200.
    const route = strokes(p);
    const g = play(p, route);
    ok(regionViolationStrokes(p, route.map((draft, k) => ({ t: k, draft }))) === 0, `${at}: filling it region by region never turns anything red`);
    if (g.score === 200 && g.isCorrect) top++;
    else ok(false, `${at}: a clean fast fill is 200 (got ${g.score})`);

    // 3. The clean bonus.
    const start = enc(p.givens);
    const blanks = p.givens.flatMap((v, c) => (v ? [] : [c]));
    const put = (cs: readonly number[], v: number) => enc(p.givens.map((x, c) => (cs.includes(c) ? v : x)));
    const loose = blanks.filter((c) => !p.links!.some((l) => l.includes(c)));
    const two = loose.flatMap((a) => fillominoNeighbours(p.size, a).filter((b) => b > a && loose.includes(b)).map((b) => [a, b])).find(([a, b]) => ![a!, b!].some((c) => fillominoNeighbours(p.size, c).some((x) => p.givens[x] === 1)) && sol[a!] !== 1 && sol[b!] !== 1);
    if (two) {
      const bad = put(two, 1);
      ok(partsOf(play(p, [bad, start, ...route])).efficiency === 15, `${at}: one stroke, a region too big: 15`);
      ok(partsOf(play(p, [put([two[0]!], 1), bad, start, ...route])).efficiency === 15, `${at}: a legal wrong number is free, the clash after it is one charge`);
      ok(partsOf(play(p, [bad, start, bad, start, ...route])).efficiency === 10, `${at}: done again it costs again, and Undo gives nothing back`);
      ok(partsOf(play(p, [bad, start, bad, start, bad, start, bad, start, bad, start, ...route])).efficiency === 0, `${at}: never below 0`);
    }
    const l = p.links!.find((x) => x.filter((c) => !p.givens[c]).length >= 2);
    if (l) {
      const [a, b] = l.filter((c) => !p.givens[c]);
      const da = put([a!], 8);
      const both = enc(p.givens.map((x, c) => (c === a ? 8 : c === b ? 7 : x)));
      ok(partsOf(play(p, [da, both, da, start, ...route])).efficiency === 15, `${at}: linked squares that differ: 15`);
    }
    // 5. Unfinished.
    for (const k of [0, 1, Math.floor(route.length / 2), route.length - 1]) {
      const body = k ? route[k - 1]! : start;
      const right = [...body].filter((ch, c) => !p.givens[c] && Number(ch) === sol[c]).length;
      const u = grade(p, body, 0);
      ok(!u.isCorrect && u.score === Math.round((130 * right) / blanks.length), `${at}: ${right} right scores ${u.score}`);
      const text = solutionProgress(p, body)?.text ?? "";
      const whole = fillominoGroups(p.size, [...body].map(Number)).cells.filter((m) => m.length === Number(body[m[0]!]) && m.some((c) => !p.givens[c])).length;
      ok(text === `${whole} region${whole === 1 ? "" : "s"}`, `${at}: others see "${text}"`);
    }
    ok(grade(p, put(blanks, 9), 0).score <= Math.round((130 * sol.filter((v) => v === 9).length) / blanks.length), `${at}: filling it with one number scores next to nothing`);
  }
  ok(top === n, `${level}: ${top}/${n} boards reach 200`);
  people.sort((a, b) => a - b);
  console.log(`  ${level}: ${top}/${n} boards reach 200; a person-style solver takes ${people[0]?.toFixed(0)}–${people.at(-1)?.toFixed(0)} s (middle ${people[people.length >> 1]?.toFixed(0)} s) of ${L.timeLimitMs / 1000} s`);
}

// Two equal regions that touch only at a corner are legal; sharing an edge they are one region of the wrong size.
ok(fillominoSolvedGrid(3, [2, 2, 3, 1, 3, 3, 2, 2, 1]) && fillominoSolvedGrid(2, [1, 2, 2, 1]) === false && fillominoSolvedGrid(3, [2, 2, 1, 1, 3, 3, 2, 2, 3]), "equal regions may touch at a corner");
{
  // Row 0: 3 3 1 / row 1: 3 1 3 / row 2: 1 3 3: the two threes meet only at corners.
  ok(fillominoSolvedGrid(3, [3, 3, 1, 3, 1, 3, 1, 3, 3]), "two threes that meet only at corners are two regions");
  ok(!fillominoSolvedGrid(3, [3, 3, 1, 3, 3, 3, 1, 3, 2]), "sharing an edge they are one region, too big");
}
done(`regions-agreed${parts > 1 ? `@${part}/${parts}` : ""}`);
