/**
 * pipeline-auto-check (pipesRev 7, 26 Dec 2026, puzzlesB.ts, docs/gameplay/games/pipes.md): the water opens by itself at 35 s.
 *
 *  1. Every board that can be dealt: size, one layout by reasoning alone, par the fewest quarter turns, and three rounds:
 *     opened by hand at a person's pace before 35 s, no spill, in par, 200 in a room and in practice; the same player who
 *     waits for the water finishes with no spill but never scores 200; a slower person who waits finishes in time.
 *  2. The opening: exactly at 35 s when the valve is untouched, never earlier than a hand and never twice; after 35 s the
 *     water comes back by itself 2 s after a drain, so neither a spill nor Reset buys a dry board.
 *  3. The dry route is worth less: the first joint left broken until every other pipe is right costs turns and speed.
 *  4. A spill counts as 4 turns; an untouched board still scores 0 though the water ran; no log runs ahead of the clock.
 *  5. Rooms deal by their seed; the solution stays on the server; the help and the round's clock say today's numbers.
 */
import { LEVEL_PACE } from "../src/lib/duel/levelPace.data";
import { PIPES_AUTO, PIPES_AUTO_LEVELS } from "../src/lib/levels/pattern/pipes.levels";
import { rotateMask } from "../src/lib/duel/logic";
import { PUZZLE_INSTRUCTIONS } from "../src/lib/duel/instructions";
import { deducePipes } from "../src/lib/duel/pipesSolve.server";
import { encodePipesLog, runPipes, type PipesEvent } from "../src/lib/duel/pipesValve";
import { autoBoard } from "../src/lib/duel/puzzlesB/pipes.server";
import { PIPES_AUTO_BANK } from "../src/lib/duel/puzzlesB/pipesBank.server";
import { puzzleTimeLimitMs } from "../src/lib/duel/registry";
import { splitPuzzle } from "../src/lib/duel/secrets";
import type { PipesPuzzleData } from "../src/lib/duel/types";
import { openedLog, slowLog, waitedLog } from "./pipeline-auto-bank";
import { VALVE_LEVELS } from "./pipeline-valve-bank";
import { checker, is200, partsOf, practiceGrade, roomDeal, roomGrade } from "./pattern-dec22-lib";

const c = checker("pipeline-auto-check");
type Dealt = PipesPuzzleData & { solution: number[] };
const deals = {} as Record<(typeof VALVE_LEVELS)[number], Dealt>;
const answerOf = (p: PipesPuzzleData, log: readonly PipesEvent[]) => encodePipesLog(runPipes(p, log, puzzleTimeLimitMs(p)).sides, log);
const mid = (x: number[]) => ([...x].sort((a, b) => a - b)[x.length >> 1]! / 1000).toFixed(1);
const max = (x: number[]) => (Math.max(...x) / 1000).toFixed(1);

for (const level of VALVE_LEVELS) {
  const s = PIPES_AUTO_LEVELS[level], first = roomDeal("pipes", level, 5) as Dealt, end = s.timeLimitS * 1000;
  deals[level] = first;
  const boards = PIPES_AUTO_BANK[level].map((e): Dealt => ({ ...first, ...autoBoard(e, level) }));
  let built = 0, room = 0, practice = 0, clean = 0, waits = 0, wait200 = 0, slowDone = 0, held200 = 0, heldLess = 0;
  const open: number[] = [], hand: number[] = [], wait: number[] = [], slow: number[] = [];
  for (const p of boards) {
    const masks = p.tiles.map((t) => t.sides), solved = deducePipes(masks, s.cols, s.rows);
    const fewest = masks.reduce((sum, m, i) => sum + [0, 1, 2, 3].filter((t) => rotateMask(m, t) === p.solution[i]).reduce((a, t) => Math.min(a, t, 4 - t), 9), 0);
    if (masks.length === s.cols * s.rows && solved?.join() === p.solution.join() && masks[p.source] === p.solution[p.source] && p.par === fewest) built++;
    const byHand = openedLog(p, p.solution), run = runPipes(p, byHand, end), at = byHand.find((e) => e.k === "open")!.t;
    if (run.filledAt !== null) {
      open.push(at);
      hand.push(run.filledAt);
      const r = roomGrade(p, answerOf(p, byHand), run.filledAt), q = practiceGrade(p, answerOf(p, byHand), run.filledAt);
      if (is200(r)) room++;
      if (is200(q)) practice++;
      if (at < PIPES_AUTO.openMs && r.extra?.["turns"] === p.par && r.extra?.["spills"] === 0) clean++;
    }
    const idle = waitedLog(p, p.solution), w = runPipes(p, idle, end);
    if (w.filledAt !== null && w.spills === 0) {
      wait.push(w.filledAt);
      const g = roomGrade(p, answerOf(p, idle), w.filledAt);
      if (g.isCorrect && g.score >= 170) waits++;
      if (g.score === 200) wait200++;
    }
    const late = slowLog(p, p.solution, s.slowMs), l = runPipes(p, late, end);
    if (l.filledAt !== null && roomGrade(p, answerOf(p, late), l.filledAt).isCorrect) { slowDone++; slow.push(l.filledAt); }
    // The dry grind: the first joint left broken, so every opening of the valve spills, until the rest is right.
    const dry = slowLog(p, p.solution, s.slowMs, true), d = runPipes(p, dry, end), dg = roomGrade(p, answerOf(p, dry), d.filledAt ?? end);
    if (dg.score === 200) held200++;
    if (d.filledAt === null || d.spills > 0 ? dg.score < 185 : true) heldLess++;
  }
  const n = boards.length;
  c.ok(first.pipesRev === 7 && n === s.bank && built === n, `${level}: ${built} of ${n} boards are ${s.cols} x ${s.rows}, have one layout by reasoning alone and the exact par`);
  c.ok(room === n && practice === n && clean === n, `${level}: opened by hand before ${PIPES_AUTO.openMs / 1000} s, ${room} of ${n} score 200 in a room and ${practice} in practice, in par with no spill (opened ${mid(open)} s, latest ${max(open)}; filled ${mid(hand)} s, latest ${max(hand)}; full speed by ${s.fullByS} s)`);
  c.ok(waits === n && wait200 === 0, `${level}: never touching the valve, ${waits} of ${n} still fill with no spill and score 170 or more, and none scores 200 (${mid(wait)} s, latest ${max(wait)})`);
  c.ok(slowDone === n, `${level}: a slower person who waits fills ${slowDone} of ${n} inside ${s.timeLimitS} s (${mid(slow)} s, latest ${max(slow)})`);
  c.ok(held200 === 0 && heldLess === n, `${level}: holding the water back with a broken first joint never scores 200, and a round that spilled for it stays under 185`);
  c.ok(first.timeLimitMs === end && puzzleTimeLimitMs(first) === end && end <= 120_000, `${level}: the round runs ${s.timeLimitS} s`);
}

/* The water, on a hand-made 3 x 2 board: a line of pipes along the top, back along the bottom. */
{
  const E = 2, S = 4, W = 8, N = 1, O = PIPES_AUTO.openMs;
  const solution = [E, E | W, W | S, E, E | W, W | N];
  const hand = (tiles: number[]): Dealt => ({ ...deals.easy, cols: 3, rows: 2, source: 0, layerMs: 1_000, drainMs: 3_000, tiles: tiles.map((sides) => ({ sides })), solution, par: 1 });
  const p = hand(solution), q = hand(solution.map((m, i) => (i === 3 ? S : m)));
  const at = (d: Dealt, log: PipesEvent[], t: number) => runPipes(d, log, t);
  const turn = (t: number, cell = 3): PipesEvent => ({ t, k: "turn", cell, dir: -1 });
  c.ok(O === 35_000 && at(p, [], O - 1).water === "off" && at(p, [], O - 1).nextAt === O, "nothing runs before 35 s, and the phone knows when it will");
  c.ok(at(p, [], O).wet.size === 1 && at(p, [], 60_000).filledAt === O + 5_000, "at 35 s the water comes on by itself, and a joined board fills");
  c.ok(at(p, [{ t: 10_000, k: "open" }], 60_000).filledAt === 15_000 && at(p, [{ t: 34_900, k: "open" }], 60_000).filledAt === 39_900, "opened by hand it runs from then, and 35 s changes nothing");
  c.ok(at(p, [{ t: O + 1_000, k: "open" }], 60_000).filledAt === O + 5_000, "a tap on the valve after it opened does nothing");
  const spill = at(q, [], O + 5_000);
  c.ok(spill.spills === 1 && spill.water === "drain" && spill.nextAt === O + 8_000, "it spills at an opening nothing answers");
  c.ok(at(q, [], O + 9_999).water === "off" && at(q, [], O + 10_000).wet.size === 1 && at(q, [], O + 9_000).nextAt === O + 10_000, `the water comes back by itself ${PIPES_AUTO.restMs / 1000} s after the drain`);
  c.ok(at(q, [turn(O + 9_000)], 60_000).filledAt === O + 15_000, "a pipe put right in between fills on the next run");
  c.ok(at(q, [turn(O + 7_000), { t: O + 8_200, k: "open" }], 60_000).filledAt === O + 13_200, "or sooner, opened by hand once the drain is over");
  c.ok(at(p, [{ t: 20_000, k: "open" }, { t: 21_000, k: "reset" }], 34_999).water === "off" && at(p, [{ t: 20_000, k: "open" }, { t: 21_000, k: "reset" }], 60_000).filledAt === O + 5_000, "a Reset before 35 s leaves the board dry until 35 s and no longer");
  const early = at(q, [{ t: 5_000, k: "open" }], 34_999);
  c.ok(early.water === "off" && early.spills === 1 && at(q, [{ t: 5_000, k: "open" }], O).wet.size === 1, "after an early spill the board stays dry until 35 s, as before");
  c.ok(at(q, [], 75_000).spills <= 5, "left alone it spills a few times, never without end");
  c.ok(at(q, [turn(O + 9_000)], 60_000).turns === 1 && at(q, [turn(O + 9_000)], 60_000).counted === 1 + PIPES_AUTO.spillTurns, `a spill counts as ${PIPES_AUTO.spillTurns} turns beside the turns made`);
  c.ok(at(p, [turn(O + 1_000, 1)], O + 1_500).turns === 0, "a pipe the self-opened water has reached is locked");
}

/* Scores. */
{
  const p = deals.normal, over = (n: number): PipesEvent[] => {
    const log = openedLog(p, p.solution);
    // A spill before the round proper: the valve opened on the untouched board, the plan played after the drain.
    let t = 0;
    while (runPipes(p, [{ t: 0, k: "open" }], t).water !== "drain") t += 100;
    const wait = n ? runPipes(p, [{ t: 0, k: "open" }], t).nextAt! + 200 : 0;
    return n ? [{ t: 0, k: "open" }, ...log.map((e) => ({ ...e, t: e.t + wait }))] : log;
  };
  const once = over(1), run = runPipes(p, once, p.timeLimitMs!);
  c.ok(run.spills === 1 && run.filledAt !== null, "a spill at the start still leaves time to finish");
  const g = roomGrade(p, answerOf(p, once), run.filledAt!);
  c.ok(g.isCorrect && g.extra?.["turns"] === p.par! + PIPES_AUTO.spillTurns && Math.abs(partsOf(g).efficiency! - (20 - (20 * PIPES_AUTO.spillTurns) / p.par!)) <= 1, `that spill takes its ${PIPES_AUTO.spillTurns} turns' share of the 20 (${partsOf(g).efficiency})`);
  c.ok(VALVE_LEVELS.every((l) => roomGrade(deals[l], "", puzzleTimeLimitMs(deals[l])).score === 0 && practiceGrade(deals[l], "").score === 0), "an untouched board scores 0, though the water ran");
  const log = openedLog(p, p.solution), fill = runPipes(p, log, 75_000).filledAt!;
  c.ok(!practiceGrade(p, answerOf(p, log), fill - 5_000).isCorrect, "a log that claims water five seconds ahead of the clock is not a finish");
  const strip = { ...p } as Partial<Dealt>;
  delete strip.autoOpenMs;
  c.ok(runPipes(strip as Dealt, [], 75_000).water === "off", "a stored board without the time (every stamp before) never opens by itself");
}

/* The deal and the words. */
{
  c.ok(VALVE_LEVELS.every((l) => JSON.stringify(roomDeal("pipes", l, 5)) === JSON.stringify(deals[l])), "rooms deal by their seed");
  const pub = splitPuzzle(deals.expert).pub as PipesPuzzleData;
  c.ok(!pub.solution && !JSON.stringify(pub).includes(deals.expert.solution.join()) && pub.autoOpenMs === 35_000 && pub.par === deals.expert.par, "the phone gets the opening time and par, never the solution");
  const text = PUZZLE_INSTRUCTIONS.pipes, how = text.how.map((h) => `${h.action} ${h.detail ?? ""}`).join(" ");
  c.ok(how.includes("by itself at 35 seconds") && how.includes("counts as 4 turns") && how.includes("7 × 7") && how.includes("7 × 9") && how.includes(`${LEVEL_PACE.pipes!.hard.timeS} on Hard, ${LEVEL_PACE.pipes!.expert.timeS} on Expert`), "the help says when the water comes, what a spill costs, and each level's size and clock");
  const score = String(text.score);
  c.ok(VALVE_LEVELS.every((l) => score.includes(`${LEVEL_PACE.pipes![l].fullByS} s`)), "the SCORE text gives each level's full-speed time");
}
c.done();
