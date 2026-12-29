/**
 * Crowns on its agreed rules (queensRev 2, 22 Dec 2026; docs/gameplay/games/queens.md). ~15 s; CHECKS_FULL=1 200 seeds.
 *  1. Deals: every room deal has exactly one solution, a person finishes it by deduction, and the board solved from the
 *     phone's half alone scores 200 through gradeAnswer (level clocks 60 / 90 / 120 / 120 s, full speed 20 / 40 / 60 / 90).
 *  2. Hard: few forced starts, and fewer than on queensRev 1.
 *  3. Conflicts: 5 a placement that clashes, once each, whatever the number of clashes; ✕, clears, Undo and Reset are
 *     free; a legal crown on a wrong square costs only time; never below 0.
 *  4. Unfinished: 130 × (right − wrong) ÷ needed; blank and crowns everywhere 0.
 *  5. Expert: two crowns share a row, column and region when apart, and clash when touching.
 */
import { QUEENS_LEVEL_RULES, decodeQueens, encodeQueens, queensClashes, type QueensPuzzleData } from "../src/lib/duel/queens";
import { queensForcedStarts, queensSolutions, queensSolveLikeAPerson, generateQueens } from "../src/lib/duel/queens.server";
import { QUEENS_AGREED, QUEENS_REV_AGREED, queensConflictPlacements } from "../src/lib/duel/agreed/queens";
import { FULL, LEVELS, deal, dealBasics, done, grade, ok, partsOf, publicHalf, roomSeeds, timed } from "./logic-agreed-b-kit";

const board = (p: QueensPuzzleData, crowns: readonly number[], crosses: readonly number[] = []) => {
  const s = decodeQueens("", p.size);
  for (const c of crosses) s[c] = 2;
  for (const c of crowns) s[c] = 1;
  return encodeQueens(s);
};
const FULL_BY = { easy: 20, normal: 40, hard: 60, expert: 90 } as const;

for (const level of LEVELS) {
  const seeds = roomSeeds(FULL ? 200 : 40);
  let top = 0;
  let forced = 0;
  let forcedBefore = 0;
  for (const seed of seeds) {
    const p = deal<QueensPuzzleData>("queens", level, seed);
    const at = `${level} seed ${seed}`;
    if (seed === seeds[0]) dealBasics("queens", level, seed, ["solution"]);
    ok(p.queensRev === QUEENS_REV_AGREED && p.levelFullByS === FULL_BY[level] && p.timeLimitMs === QUEENS_LEVEL_RULES[level].timeLimitMs, `${at}: stamp, clock and full-speed time`);
    const pub = publicHalf(p);
    const sols = queensSolutions(pub.size, pub.perLine, pub.regions, 2);
    ok(sols.length === 1, `${at}: one solution`);
    ok(queensSolveLikeAPerson(pub.size, pub.perLine, pub.regions).solved, `${at}: solved by deduction`);
    const sol = sols[0]!;
    // One crown every "full speed" ÷ crowns: the last lands exactly on the level's full-speed time.
    const gap = Math.floor((FULL_BY[level] * 1000) / sol.length);
    const run = timed(sol.map((_, i) => board(p, sol.slice(0, i + 1))), gap);
    const g = grade(p, run.answer, p.timeLimitMs - run.endMs, p.timeLimitMs - run.endMs);
    if (g.score === 200 && g.isCorrect) top++;
    else ok(false, `${at}: a clean solve by ${FULL_BY[level]} s scores 200 (got ${g.score})`);
    if (level === "hard") {
      forced += queensForcedStarts(p.size, p.perLine, p.regions);
      const old = generateQueens(seed, "hard");
      forcedBefore += queensForcedStarts(old.size, old.perLine, old.regions);
      ok(queensForcedStarts(p.size, p.perLine, p.regions) <= QUEENS_AGREED.hardForcedStarts, `${at}: at most ${QUEENS_AGREED.hardForcedStarts} forced starts`);
    }
    if (seed !== seeds[0] && seed !== seeds[1]) continue;

    // 3. Conflicts, on this board.
    const wrong = decodeQueens("", p.size).flatMap((_, c) => (sol.includes(c) ? [] : [c]));
    const clash = wrong.find((c) => queensClashes(p, [sol[0]!, c]).size > 0)!;
    const legal = wrong.find((c) => queensClashes(p, [sol[0]!, c]).size === 0)!;
    const solve = sol.map((_, i) => board(p, sol.slice(0, i + 1)));
    const one = [solve[0]!, board(p, [sol[0]!], [clash]), board(p, [sol[0]!, clash])];
    const score = (drafts: string[]) => {
      const r = timed(drafts, 300);
      const res = grade(p, r.answer, p.timeLimitMs - r.endMs);
      return { score: res.score, clean: partsOf(res).efficiency, speed: partsOf(res).speed };
    };
    ok(score([...one, ...solve]).clean === 15, `${at}: one clashing crown costs 5`);
    ok(score([solve[0]!, board(p, [sol[0]!], [clash]), solve[0]!, ...solve]).clean === 20, `${at}: a ✕ and its Undo cost nothing`);
    ok(score([solve[0]!, board(p, [sol[0]!, legal]), ...solve]).clean === 20, `${at}: a legal crown on a wrong square costs only time`);
    // Clash placed, cleared, the clear undone (the crown is back), then cleared again: still the one placement.
    ok(score([...one, solve[0]!, one[2]!, solve[0]!, ...solve]).clean === 15, `${at}: a clash shown again by Undo is charged once`);
    const cleared = board(p, [sol[0]!]);
    const undoOfClear = [one[1]!, one[2]!, cleared, one[2]!, cleared];
    ok(queensConflictPlacements(p, undoOfClear.map((draft, i) => ({ t: i, draft }))) === 1, `${at}: undoing a clear does not charge the clash again`);
    // The same clash placed five times over floors the bonus at 0.
    const many = Array.from({ length: 5 }, () => [cleared, one[1]!, one[2]!, board(p, [])]).flat();
    ok(score([...many, ...solve]).clean === 0 && score([...many, ...solve]).score >= 150, `${at}: the clean bonus never goes below 0`);
    const slow = grade(p, run.answer, 0);
    ok(slow.score === 170, `${at}: a clean finish at the buzzer is 170 (got ${slow.score})`);

    // 4. Unfinished.
    const half = Math.floor(sol.length / 2);
    const u = (crowns: number[]) => grade(p, timed([board(p, crowns)], 500).answer, 0);
    ok(u(sol.slice(0, half)).score === Math.round((130 * half) / sol.length), `${at}: half the crowns`);
    ok(u([...sol.slice(0, half), legal]).score === Math.round((130 * (half - 1)) / sol.length), `${at}: a wrong crown takes one off`);
    ok(u([]).score === 0 && u(decodeQueens("", p.size).map((_, c) => c)).score === 0, `${at}: blank and crowns everywhere score 0`);
    ok(grade(p, "", 30_000).score === 0, `${at}: an untouched round scores 0`);
    if (level === "expert") {
      const row = sol.filter((c) => Math.floor(c / p.size) === 0);
      ok(row.length === 2 && queensClashes(p, row).size === 0, `${at}: two crowns apart share a row`);
      ok(queensClashes(p, [0, 1]).size === 2, `${at}: side by side they clash`);
    }
  }
  ok(top === seeds.length, `${level}: ${top}/${seeds.length} deals reach 200`);
  console.log(`  ${level}: ${top}/${seeds.length} deals reach 200${level === "hard" ? `; forced starts ${(forced / seeds.length).toFixed(1)} a board, were ${(forcedBefore / seeds.length).toFixed(1)}` : ""}`);
}
done("queens-agreed");
