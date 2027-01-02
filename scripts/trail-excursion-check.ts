/**
 * Trail's smaller grids and the clean path charged once a turn back (trailRev 2, 26 Dec 2026; docs/gameplay/games/trail.md).
 * Under a minute; CHECKS_FULL=1 plays every board in all eight turns.
 *  1. Every bank board: its level's grid, regions, clues and counts; exactly one path with the counts shown (two
 *     solvers), more than one without; places in the first half of the path where only the counts choose the way; a
 *     person-style solver finishes inside the full-speed time.
 *  2. Rooms deal the stamp, one board a seed and many boards over seeds, its answer kept back; the eight turns of a board
 *     are eight boards with the same rules; clocks are shorter than before.
 *  3. A clean play of every board scores 200 through gradeAnswer, as a room's receipt and as a practice round.
 *  4. The charge: once an unbroken run of taking squares back, however far and however it is done; again after a square is
 *     put down; never won back; 0 at worst. The buzzer, the unfinished share, an untouched round.
 *  5. The words: the help, the intro and the reveal's figure state the new rule.
 */
import { LEVEL_PACE } from "../src/lib/duel/levelPace.data";
import { gameSeconds } from "../src/components/games/gameMeta";
import { shownTimeLimitMs } from "../src/lib/duel/catalogue";
import { withDealOptions } from "../src/lib/duel/dealEra";
import { PUZZLE_INSTRUCTIONS } from "../src/lib/duel/instructions";
import { INTRO_SCORE } from "../src/lib/duel/introScore";
import { isL } from "../src/lib/duel/logicDec22/trail.server";
import { countPaths } from "../src/lib/duel/logicDec22/trailCount.server";
import { TRAIL_LEVELS } from "../src/lib/duel/logicDec22/trailRules";
import { personSeconds, solveLikePerson } from "../src/lib/duel/logicHuman.server";
import { TRAIL_PER_TURN, TRAIL_TURNS_LEVELS, trailTurned, trTurnsBack } from "../src/lib/duel/puzzlesB/trail";
import { TRAIL_TURNINGS, TRAIL_TURNS_BANK, trailCountChoices, trailTurnsPuzzle } from "../src/lib/duel/puzzlesB/trail.server";
import { trComplete, trCountSolutions, trCrossingsUsed, trDragPath, trEncode, trRules, trTapPath, trUndoPlayer } from "../src/lib/duel/trail";
import type { TrailPuzzleData } from "../src/lib/duel/types";
import { FULL, LEVELS, deal, done, grade, ok, publicHalf, roomSeeds, timed } from "./logic-agreed-b-kit";

const BOARDS = { easy: 60, normal: 100, hard: 60, expert: 40 } as const;

/** The paths of tapping the solution in, one of the player's squares at a time, as the stage does. */
function taps(p: TrailPuzzleData): number[][] {
  const out: number[][] = [];
  let path = [p.solution![0]!];
  for (const cell of p.solution!) {
    const next = path.includes(cell) ? null : trTapPath(p.givens, path, cell);
    if (next) out.push((path = next));
  }
  return out;
}
const keyOf = (p: TrailPuzzleData) => JSON.stringify([p.givens, p.regions, p.crossings]);

for (const level of LEVELS) {
  const L = TRAIL_TURNS_LEVELS[level];
  const bank = TRAIL_TURNS_BANK[level];
  const clock = L.timeLimitMs;
  const full = L.fullByS * 1000;
  ok(bank.length === BOARDS[level], `${level}: ${bank.length} boards`);
  ok(clock < TRAIL_LEVELS[level].timeLimitMs && L.fullByS < TRAIL_LEVELS[level].fullByS && full < clock, `${level}: a shorter clock`);
  ok(L.size <= TRAIL_LEVELS[level].size && L.regions === TRAIL_LEVELS[level].regions, `${level}: no bigger a grid, as many regions`);
  /** Sends `paths` evenly up to `endMs` and grades them, by a room's receipt and as practice. */
  const send = (p: TrailPuzzleData, paths: readonly (readonly number[])[], endMs = full) => {
    const { answer, endMs: end } = timed(paths.map(trEncode), Math.floor(endMs / paths.length));
    const room = grade(p, answer, clock - end, clock - end);
    const practice = grade(p, answer, clock - end);
    ok(room.score === practice.score && room.isCorrect === practice.isCorrect, `${level}: a room and a practice round score the same (${room.score}, ${practice.score})`);
    return room;
  };

  // A bank board as a room is dealt it: the deal's own score stamps with the board in place of its own.
  const stamps = deal<TrailPuzzleData>("trail", level, 1);
  const board = (e: (typeof bank)[number], turn: number): TrailPuzzleData => ({ ...stamps, ...trailTurnsPuzzle(level, e, turn) });
  let top = 0;
  let early = 0;
  let slowest = 0;
  const boards = new Set<string>();
  for (const [i, e] of bank.entries()) {
    const at = `${level} board ${i}`;
    const p = board(e, 0);
    const rules = trRules(p)!;
    ok(p.givens.length === L.size ** 2 && p.givens.filter((g) => g !== null).length === L.givens && p.givens.includes(1) && p.givens.includes(L.size ** 2), `${at}: the grid and its clues`);
    ok(new Set(rules.regions).size === L.regions && rules.crossings.length === L.regions && rules.crossings.filter((n) => n < 0).length === L.hidden, `${at}: the regions and their counts`);
    ok(trCrossingsUsed(rules, p.solution!).every((n) => n >= 1) && rules.crossings.every((n) => n <= L.mostCrossings), `${at}: every region is crossed, none too often`);
    ok(rules.crossings.filter((n) => n === 1).length >= L.single, `${at}: a region with a single crossing`);
    if (L.irregular) ok([...Array(L.regions).keys()].some((r) => isL(rules.regions.flatMap((x, c) => (x === r ? [c] : [])), L.size)), `${at}: an L-shaped region`);
    ok(trComplete(p.givens, p.solution!, L.size, rules), `${at}: its path is a finish`);
    ok(trCountSolutions(p.givens, 2, L.size, undefined, undefined, rules) === 1 && countPaths(p.givens, L.size, rules, 2, 5_000_000).found === 1, `${at}: one path with the counts shown`);
    ok(countPaths(p.givens, L.size, null, 2, 5_000_000).found === 2, `${at}: more than one without them`);
    const soon = trailCountChoices(e, L.size).filter((step) => step <= L.size ** 2 / 2).length;
    ok(soon >= L.early, `${at}: the counts choose the way ${soon} times in the first half`);
    early += soon;
    const person = solveLikePerson(p);
    const secs = personSeconds(p, person);
    slowest = Math.max(slowest, secs);
    ok(person.solved && person.eliminations >= L.person[0] && secs <= L.fullByS, `${at}: a person finishes in ${secs.toFixed(0)} s (${L.fullByS})`);

    for (let turn = 0; turn < TRAIL_TURNINGS; turn++) {
      const t = board(e, turn);
      boards.add(keyOf(t));
      ok(trComplete(t.givens, t.solution!, L.size, trRules(t)) && t.givens.every((g, c) => g === null || t.solution![g - 1] === c), `${at} turn ${turn}: the turned path is a finish`);
      if (!FULL && turn !== 0 && turn !== 1 + (i % 7)) continue;
      ok(countPaths(t.givens, L.size, trRules(t)!, 2, 5_000_000).found === 1, `${at} turn ${turn}: one path`);
      const g = send(t, taps(t));
      if (g.score === 200 && g.isCorrect) top++;
      else ok(false, `${at} turn ${turn}: a clean play scores 200 (got ${g.score})`);
    }
  }
  ok(top === bank.length * (FULL ? TRAIL_TURNINGS : 2), `${level}: ${top} clean plays score 200`);
  ok(boards.size === bank.length * TRAIL_TURNINGS, `${level}: ${boards.size} different boards`);

  // 2. The deal.
  const seeds = roomSeeds(120);
  const dealt = new Set<string>();
  for (const [n, seed] of seeds.entries()) {
    const p = deal<TrailPuzzleData>("trail", level, seed);
    if (n < 3) {
      const pub = publicHalf(p);
      ok(pub.solution === undefined && !JSON.stringify(pub).includes(p.solution!.join()), `trail ${level} seed ${seed}: the path stays on the server`);
      ok(JSON.stringify(p) === JSON.stringify(deal("trail", level, seed)), `trail ${level} seed ${seed}: the same seed deals the same board`);
    }
    ok(p.trailRev === 2 && p.depthRev === 3 && (p as { puzzleScoreRev?: number }).puzzleScoreRev === 3 && p.timeLimitMs === clock && p.fullByS === L.fullByS, `trail ${level} seed ${seed}: the stamps and the clock`);
    ok(boards.has(keyOf(p)), `trail ${level} seed ${seed}: a proved board`);
    dealt.add(keyOf(p));
  }
  ok(dealt.size > 80, `${level}: 120 seeds deal ${dealt.size} boards`);

  // 4. The charge.
  for (const e of bank.slice(0, 4)) {
    const p = board(e, 3);
    const all = taps(p);
    const start = [p.solution![0]!];
    const toPlace = p.givens.filter((g) => g === null).length;
    const mid = 8;
    const undone = (k: number, n: number) => {
      const out: number[][] = [];
      let path = all[k - 1]!;
      for (let i = 0; i < n; i++) out.push((path = trUndoPlayer(p.givens, path)));
      return out;
    };
    const score = (paths: number[][]) => send(p, paths);
    const cases: [string, number[][], number][] = [
      ["one square taken back", [...all.slice(0, mid), ...undone(mid, 1), ...all.slice(mid - 1)], 1],
      ["five undone one by one", [...all.slice(0, mid), ...undone(mid, 5), ...all.slice(mid - 5)], 1],
      ["five in one drag", [...all.slice(0, mid), undone(mid, 5)[4]!, ...all.slice(mid - 5)], 1],
      ["Reset from square eight", [...all.slice(0, mid), start, ...all], 1],
      ["Undo, Undo, then Reset", [...all.slice(0, mid), ...undone(mid, 2), start, ...all], 1],
      ["back, on one square, back again", [...all.slice(0, mid), ...undone(mid, 2), all[mid - 2]!, ...undone(mid - 1, 1), ...all.slice(mid - 2)], 2],
      ["six turns back use up only the clean path", [...all.slice(0, mid), ...Array.from({ length: 6 }, () => [undone(mid, 1)[0]!, all[mid - 1]!]).flat(), ...all.slice(mid)], 6],
    ];
    for (const [name, paths, turns] of cases) {
      ok(trTurnsBack(p.givens, paths) === turns, `${level}: ${name} is ${trTurnsBack(p.givens, paths)} turns back (want ${turns})`);
      const g = score(paths);
      const want = 200 - Math.min(20, TRAIL_PER_TURN * turns);
      ok(g.isCorrect && g.score === want && (g.extra as { mistakes: number }).mistakes === turns, `${level}: ${name} scores ${g.score} (want ${want})`);
      ok((g.extra as { cleanPath: boolean }).cleanPath === false, `${level}: ${name} is no clean path`);
    }
    ok((score(all).extra as { cleanPath: boolean }).cleanPath === true, `${level}: a path never taken back is clean`);
    const last = all[all.length - 1]!;
    ok(grade(p, timed([trEncode(last)], clock).answer, 0).score === 170, `${level}: a clean finish on the buzzer scores 170`);
    ok(grade(p, trEncode(last), clock - full).score === 180, `${level}: with no record of the drawing the clean path is not paid`);
    ok(grade(p, timed([trEncode(all[mid - 1]!)], clock).answer, 0).score === Math.round((120 * mid) / toPlace), `${level}: unfinished is the share of squares right`);
    ok(grade(p, timed([trEncode(start)], clock).answer, 0).score === 0 && grade(p, "", 0).score === 0, `${level}: an untouched round scores 0`);
    // A path through every number that breaks a count is no finish.
    trCountSolutions(p.givens, 3, L.size, (path) => {
      if (path.join() !== p.solution!.join()) ok(!grade(p, trEncode(path), clock - full).isCorrect, `${level}: a path with a wrong count is no finish`);
    });
    ok(trDragPath(p.givens, p.solution!).length === p.givens.length, `${level}: the path can be dragged in one go`);
  }
  console.log(`  ${level}: ${bank.length} boards, ${boards.size} with their turns; ${top} clean plays score 200; the counts choose the way ${(early / bank.length).toFixed(1)} times in the first half; the slowest takes a person ${slowest.toFixed(0)} of ${L.fullByS} s`);
}

for (const side of [5, 6]) for (let turn = 0; turn < TRAIL_TURNINGS; turn++) ok(new Set(Array.from({ length: side * side }, (_, c) => trailTurned(c, side, turn))).size === side * side, `turn ${turn} of ${side} × ${side} loses no square`);
ok(trTurnsBack([1, null, null, null], [[0], [0, 1], [0, 2]]) === 1 && trTurnsBack([1, null, null, null], [[0], [0, 1], [0, 2], [0, 3]]) === 2, "a square swapped for another is a turn back, and so is the next");

{
  const help = JSON.stringify(PUZZLE_INSTRUCTIONS.trail);
  const N = TRAIL_TURNS_LEVELS.normal;
  ok(help.includes(`${TRAIL_PER_TURN} less each time you turn back`) && help.includes(`${N.fullByS} s`) && help.includes(`${N.size} × ${N.size}`), "the help states the charge, the full-speed time and the grid");
  const older = withDealOptions({ pins: ["prePuzzlesB"] }, () => JSON.stringify([PUZZLE_INSTRUCTIONS.trail, INTRO_SCORE.trail]));
  ok(/2 less for each of your squares taken back/.test(older) && /few squares taken back/.test(older), "pinned to the rules before, the words are the ones from then");
  ok(/not turning back/.test(INTRO_SCORE.trail) && INTRO_SCORE.trail.length <= 90, "the intro's score line");
  ok(shownTimeLimitMs("trail") === LEVEL_PACE.trail!.normal.timeS * 1000, "the game's page shows Normal's clock");
  for (const level of LEVELS) ok(gameSeconds("trail", level) === LEVEL_PACE.trail![level].timeS, `the game's page shows ${level}'s clock (${gameSeconds("trail", level)})`);
}
done("trail-excursion");
