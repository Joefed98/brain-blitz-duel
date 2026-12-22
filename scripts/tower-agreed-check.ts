/**
 * tower-agreed-check (Hanoi, towerRev 3, 22 Dec 2026; docs/gameplay/games/tower.md): on every room deal it draws:
 *  1. The deal: four posts, nothing on gold, the level's rings and par band, par exact (the full table up to ten rings,
 *     the full 4^12 search for Expert's), the opening as the level's rule asks, no secret on the phone's half.
 *  2. The stored route, played with the phone's timeline, is 200 through the server.
 *  3. Moves over par: 20 at par, evenly to 0 at twice par; a move there and back counts twice; an Undone one not at all.
 *  4. Unfinished: 130 × the moves no longer needed ÷ par, from the board as left; nothing for no moves, for shuffling a
 *     ring to and fro, or past an illegal drop; the moves left are stored for the reveal.
 *
 *   bun scripts/tower-agreed-check.ts [--full]
 */
import { TOWER_AGREED, TOWER_REV_AGREED, towerOpeningFits } from "../src/lib/duel/agreed/tower";
import { towerOpening } from "../src/lib/duel/agreed/towerOpening";
import { decodeTowerMoves, encodeTowerMoves, replayTower, towerCanMove, towerStacksLegal, type TowerMove } from "../src/lib/duel/tower";
import { TOWER_SCATTER_LEVELS } from "../src/lib/duel/towerScatter";
import { scatterCode, scatterTable } from "../src/lib/duel/towerScatterSolve";
import type { TowerPuzzleData } from "../src/lib/duel/types";
import { FULL, LEVELS, deal, dealBasics, done, grade, ok, partsOf, roomSeeds, timed } from "./logic-agreed-b-kit";
import { fullScatterTable, seededRng } from "./tower-scatter-lib";

const enc = encodeTowerMoves;
/** The answer after each move, as the phone sends it, all inside the full-speed time. */
function play(p: TowerPuzzleData, moves: readonly TowerMove[], gapMs: number) {
  const run = timed(moves.map((_, i) => enc(moves.slice(0, i + 1))), gapMs);
  return grade(p, run.answer, p.timeLimitMs - run.endMs, p.timeLimitMs - run.endMs);
}

for (const level of LEVELS) {
  const L = TOWER_SCATTER_LEVELS.find((l) => l.level === level)!;
  const table = L.discs === 12 ? fullScatterTable(12) : scatterTable(L.discs);
  const seeds = roomSeeds((level === "expert" ? 175 : 150) * (FULL ? 5 : 1));
  let top = 0;
  let split = 0;
  let slowest = 0;
  const starts = new Set<string>();
  for (const [i, seed] of seeds.entries()) {
    const p = deal<TowerPuzzleData>("tower", level, seed);
    const at = `${level} seed ${seed}`;
    if (i === 0) dealBasics("tower", level, seed, ["solution"]);
    const start = p.start!;
    starts.add(JSON.stringify(start));
    const code = scatterCode(start, p.targetPeg, p.discs);
    const o = towerOpening(code, p.discs, (c) => table[c]!);
    if (o.splitsTidyStack) split++;
    ok(p.towerRev === TOWER_REV_AGREED && p.discs === L.discs && start.length === 4 && start[p.targetPeg]!.length === 0 && towerStacksLegal(start) && start.flat().length === p.discs, `${at}: stamp, rings and a legal start off gold`);
    ok(p.timeLimitMs === TOWER_AGREED.timeLimitMs[level] && p.timeLimitMs <= 120_000 && p.levelFullByS === TOWER_AGREED.fullByS[level], `${at}: clock and full-speed time`);
    ok(p.minMoves === table[code] && p.minMoves >= L.minMoves[0] && p.minMoves <= L.minMoves[1], `${at}: par ${p.minMoves} is exact and in the level's band`);
    ok(towerOpeningFits(o, TOWER_AGREED.openings[level]), `${at}: the opening fits the level ${JSON.stringify(o)}`);
    const route = decodeTowerMoves(p.solution!);
    const gap = Math.floor((TOWER_AGREED.fullByS[level] * 1000) / route.length);
    const g = play(p, route, gap);
    if (g.score === 200 && g.isCorrect) top++;
    else ok(false, `${at}: par in the full-speed time scores 200 (got ${g.score})`);
    if (i >= 6) continue;

    // 3. Moves over par: a ring moved there and back first.
    const [first] = route;
    const back = (n: number): TowerMove[] => Array.from({ length: n }, () => [first!, { from: first!.to, to: first!.from }]).flat();
    for (const extra of [1, Math.floor(p.minMoves / 4), Math.ceil(p.minMoves / 2)]) {
      const s = play(p, [...back(extra), ...route], 500);
      const want = Math.round(20 * Math.max(0, 1 - (2 * extra) / p.minMoves));
      ok(s.isCorrect && partsOf(s).efficiency === want, `${at}: ${2 * extra} moves over par take the moves points to ${partsOf(s).efficiency} (want ${want})`);
    }
    // An Undone move leaves the list: the drafts show it, the answer does not.
    const undone = timed([enc([first!]), "", ...route.map((_, k) => enc(route.slice(0, k + 1)))], 500);
    ok(partsOf(grade(p, undone.answer, p.timeLimitMs - undone.endMs)).efficiency === 20, `${at}: an Undone move costs nothing`);

    // 4. Unfinished.
    let before = 0;
    for (let k = 0; k < route.length; k += Math.max(1, Math.floor(route.length / 6))) {
      const t0 = performance.now();
      const s = grade(p, enc(route.slice(0, k)), 0);
      slowest = Math.max(slowest, performance.now() - t0);
      const want = Math.round((130 * k) / p.minMoves);
      ok(!s.isCorrect && s.score === want && s.score >= before && s.score <= 130, `${at}: ${k} right moves score ${s.score} (want ${want})`);
      ok((s.extra as { movesLeft: number }).movesLeft === p.minMoves - k, `${at}: ${p.minMoves - k} moves left are stored`);
      before = s.score;
    }
    ok(grade(p, enc(back(20)), 0).score === 0, `${at}: to and fro scores nothing`);
    const near = grade(p, enc([...route.slice(0, 8), { from: route[7]!.to, to: route[7]!.from }, route[7]!, { from: route[7]!.to, to: route[7]!.from }]), 0);
    ok(near.score === Math.round((130 * 7) / p.minMoves), `${at}: taking a move back takes its credit back`);
    // Random legal play ends wherever it ends: the exact distance, never below 0.
    const rnd = seededRng(seed);
    const walk: TowerMove[] = [];
    let pegs = start;
    for (let k = 0; k < 60; k++) {
      const legal: TowerMove[] = [];
      for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) if (towerCanMove(pegs, a, b)) legal.push({ from: a, to: b });
      walk.push(legal[Math.floor(rnd() * legal.length)]!);
      pegs = replayTower(start, p.targetPeg, p.discs, walk).pegs;
    }
    const t0 = performance.now();
    const s = grade(p, enc(walk), 0);
    slowest = Math.max(slowest, performance.now() - t0);
    const left = table[scatterCode(pegs, p.targetPeg, p.discs)]!;
    ok((s.extra as { movesLeft: number }).movesLeft === left && s.score === Math.round((130 * Math.max(0, p.minMoves - left)) / p.minMoves), `${at}: random play scores its exact distance (${left} left, ${s.score})`);
    // An illegal drop ends the replay.
    const big = start.findIndex((s2) => s2.at(-1) === Math.max(...start.map((x) => x.at(-1) ?? 0)));
    const small = start.findIndex((s2) => s2.at(-1) === 1);
    ok(grade(p, enc([{ from: big, to: small }, ...route]), 0).score === 0, `${at}: a larger ring on a smaller one ends the replay`);
  }
  ok(top === seeds.length, `${level}: ${top}/${seeds.length} deals reach 200`);
  const most = L.minMoves[1];
  console.log(`  ${level}: ${top}/${seeds.length} deals reach 200, ${starts.size} different starts, ${split} split the tidy stack; the longest par needs a move every ${(TOWER_AGREED.timeLimitMs[level] / 1000 / most).toFixed(1)} s to finish and every ${(TOWER_AGREED.fullByS[level] / most).toFixed(1)} s for full speed; slowest grade ${slowest.toFixed(0)} ms`);
}
done("tower-agreed");
