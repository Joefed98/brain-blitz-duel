/**
 * pipeline-valve-check (pipesRev 6, 22 Dec 2026, docs/gameplay/games/pipes.md): the player lets the water in.
 *
 *  1. Every bank board: size, one layout by reasoning alone, the source dealt right and par the fewest quarter turns; Hard's
 *     branches end at different depths, Expert's are short beside a long trunk.
 *  2. Early and late release on the same board, at a person's pace (PIPES_PACE): in par turns, opening early fills every
 *     pipe in time and scores 200 as 150 + speed 30 + turns 20 in a room and in practice; opening last still finishes but
 *     never scores 200.
 *  3. The water: off until opened, a layer at a time, wet pipes locked, locks before a turn at the same instant; a spill
 *     shuts the valve, drains for the level's time and keeps every turn; Reset drains first; the valve is no turn.
 *  4. Unfinished is 130 x the properly sealed pipes joined to the source beyond the deal's: water, spills and repeats add
 *     nothing, an untouched board is 0, a sealed board the water never filled is not a finish.
 *  5. A log can't run ahead of the time that has passed; the answer survives its own encoding and junk.
 *  6. Rooms deal by seed; the solution stays on the server; pipesRev 5 deals and grades as before.
 */
import { PIPES_VALVE_LEVELS } from "../src/lib/levels/pattern/pipes.levels";
import { rotateMask } from "../src/lib/duel/logic";
import { deducePipes } from "../src/lib/duel/pipesSolve.server";
import { PIPES_VALVE_BANK } from "../src/lib/duel/pipesValveBank.server";
import { readValveBoard } from "../src/lib/duel/pipesValve.server";
import { decodePipesLog, encodePipesLog, runPipes, sealedPipes, type PipesEvent } from "../src/lib/duel/pipesValve";
import { pinPrePatternDec22 } from "../src/lib/duel/patternDec22";
import { pinPrePuzzlesB } from "../src/lib/duel/puzzlesB";
import { splitPuzzle } from "../src/lib/duel/secrets";
import type { PipesPuzzleData } from "../src/lib/duel/types";
import { pacedLog, pipeShape, pipeTree, VALVE_LEVELS } from "./pipeline-valve-bank";
import { checker, is200, partsOf, practiceGrade, roomDeal, roomGrade } from "./pattern-dec22-lib";

const c = checker("pipeline-valve-check");
pinPrePatternDec22(false);
pinPrePuzzlesB(true); // 26 Dec 2026: rooms deal pipesRev 7 (pipeline-auto-check proves it); this check stays on pipesRev 6.
type Dealt = PipesPuzzleData & { solution: number[] };
const deals = {} as Record<(typeof VALVE_LEVELS)[number], Dealt>;
const END = 120_000;
const answerOf = (p: PipesPuzzleData, log: readonly PipesEvent[], until = END) => encodePipesLog(runPipes(p, log, until).sides, log);
const near = (a: number, b: number) => Math.abs(a - b) <= 1;

for (const level of VALVE_LEVELS) {
  const s = PIPES_VALVE_LEVELS[level];
  const first = roomDeal("pipes", level, 5) as Dealt;
  deals[level] = first;
  const boards = PIPES_VALVE_BANK[level].map((e): Dealt => ({ ...first, ...readValveBoard(e, level) }));
  let built = 0, shaped = 0, room = 0, practice = 0, late200 = 0, lateDone = 0, inPar = 0;
  const early: number[] = [], late: number[] = [];
  for (const p of boards) {
    const masks = p.tiles.map((t) => t.sides), solved = deducePipes(masks, s.cols, s.rows);
    // Fewest turns, by trying: each tile alone, one way or the other.
    const fewest = masks.reduce((sum, m, i) => sum + [0, 1, 2, 3].filter((t) => rotateMask(m, t) === p.solution[i]).reduce((a, t) => Math.min(a, t, 4 - t), 9), 0);
    if (masks.length === s.cols * s.rows && solved?.join() === p.solution.join() && masks[p.source] === p.solution[p.source] && p.par === fewest) built++;
    const shape = pipeShape(p.solution, p.source, s.cols, s.rows);
    const ends = new Set(shape.branches.map((b) => b.end)).size;
    if (level === "hard" ? ends >= 4 && shape.branches.filter((b) => b.height > 1).length >= 4 : level === "expert" ? shape.trunk >= 28 && shape.branches.length >= 8 && shape.branches.every((b) => b.height <= 5) : true) shaped++;
    const e = pacedLog(p, p.solution, false), l = pacedLog(p, p.solution, true);
    const eAt = runPipes(p, e, END).filledAt, lAt = runPipes(p, l, END).filledAt;
    if (eAt === null || lAt === null) continue;
    early.push(eAt);
    late.push(lAt);
    const g = roomGrade(p, answerOf(p, e), eAt), q = practiceGrade(p, answerOf(p, e), eAt), z = roomGrade(p, answerOf(p, l), lAt);
    if (is200(g)) room++;
    if (is200(q)) practice++;
    if (g.extra?.["turns"] === p.par && g.extra?.["spills"] === 0) inPar++;
    if (z.isCorrect) lateDone++;
    if (z.score === 200) late200++;
  }
  const n = boards.length, mid = (x: number[]) => ([...x].sort((a, b) => a - b)[x.length >> 1]! / 1000).toFixed(1);
  c.ok(first.pipesRev === 6 && n === s.bank && built === n, `${level}: ${built} of ${n} boards are ${s.cols} x ${s.rows}, have one layout by reasoning alone and the exact par`);
  if (level === "hard" || level === "expert") c.ok(shaped === n, `${level}: ${shaped} of ${n} have the level's trunk and branches`);
  c.ok(room === n && practice === n && inPar === n, `${level}: opened early at a person's pace, ${room} of ${n} score 200 in a room and ${practice} in practice, in par turns with no spill (median ${mid(early)} s)`);
  c.ok(lateDone === n && late200 === 0, `${level}: opened last at the same pace, ${lateDone} of ${n} finish and ${late200} score 200 (median ${mid(late)} s, full speed by ${s.fullByS} s)`);
}

/* 3. The water, on Easy's 2 s layers and 1 s drain, and on a hand-made 3 x 2 board: a line of pipes along the top, back along the bottom. */
{
  const E = 2, S = 4, W = 8, N = 1;
  const solution = [E, E | W, W | S, E, E | W, W | N];
  const hand = (tiles: number[]): Dealt => ({ ...deals.easy, cols: 3, rows: 2, source: 0, layerMs: 1_000, drainMs: 3_000, tiles: tiles.map((sides) => ({ sides })), solution, par: 0 });
  const p = hand(solution);
  const open: PipesEvent = { t: 1_000, k: "open" };
  const at = (q: Dealt, log: PipesEvent[], t: number) => runPipes(q, log, t);
  c.ok(at(p, [], 60_000).wet.size === 0 && at(p, [], 60_000).filledAt === null, "the water stays off until the source is opened");
  c.ok([1_000, 1_999, 2_000, 3_000, 5_999].map((t) => at(p, [open], t).wet.size).join() === "1,1,2,3,5" && at(p, [open], 9_000).filledAt === 6_000, "it takes in one layer at a time and finishes when the last pipe fills");
  c.ok(at(p, [open], 2_500).front.join() === "2", "the next pipes it reaches are known");
  c.ok(at(p, [open], 60_000).turns === 0, "opening the valve is no turn");
  // Pipe 4 (a straight) lies wrong: turned in time, at the very instant it goes wet, and after.
  const q = hand(solution.map((m, i) => (i === 3 ? S : m)));
  const turn = (t: number, cell = 3): PipesEvent => ({ t, k: "turn", cell, dir: -1 });
  c.ok(at(q, [open, turn(5_500)], 9_000).filledAt === 6_000 && at(q, [open, turn(5_500)], 9_000).turns === 1, "a dry pipe ahead of the water still turns");
  c.ok(at(p, [open, turn(2_000, 1)], 2_500).turns === 0 && at(p, [open, turn(1_999, 1)], 2_500).turns === 1, "a pipe the water reaches at the same instant is locked first");
  const spill = at(q, [open], 6_000);
  c.ok(spill.water === "drain" && spill.spills === 1 && spill.nextAt === 9_000, "water at an opening nothing answers spills and shuts the valve");
  c.ok(at(q, [open, turn(7_000, 1)], 8_000).turns === 0, "wet pipes stay locked while the board drains");
  const dry = at(q, [open, turn(7_000)], 9_000);
  c.ok(dry.water === "off" && dry.wet.size === 0 && dry.sides.join() === solution.join(), "after the drain every pipe is dry and keeps its turn");
  c.ok(at(q, [open, turn(7_000), { t: 8_000, k: "open" }], 20_000).filledAt === null && at(q, [open, turn(7_000), { t: 9_000, k: "open" }], 20_000).filledAt === 14_000, "the valve opens again only when the drain is over, and the clock has run on");
  const r = [turn(500, 4), open, { t: 1_500, k: "reset" } as PipesEvent];
  c.ok(at(p, r, 2_000).water === "drain" && at(p, r, 4_499).sides[4] !== solution[4] && at(p, r, 4_500).sides.join() === solution.join() && at(p, r, 4_500).turns === 2, "Reset drains first, then turns every pipe back, each turn back counted");
  const early = pacedLog(deals.easy, deals.easy.solution, false);
  c.ok(deals.easy.layerMs === 2_000 && deals.easy.drainMs === 1_000 && [deals.normal, deals.hard, deals.expert].every((d) => d.layerMs === 1_000 && d.drainMs === 3_000) && early.length > 0, "each level's water runs and drains at its own pace");
}

/* 4. Unfinished. */
{
  const p = deals.normal, cols = p.cols!, rows = p.rows!, n = p.tiles.length;
  const start = sealedPipes(p.tiles.map((t) => t.sides), p.source, cols, rows).sealed;
  const { depth } = pipeTree(p.solution, p.source, cols, rows);
  const log = pacedLog(p, p.solution, true), turns = log.filter((e) => e.k === "turn"), lastTurn = turns.at(-1)!.t;
  c.ok(practiceGrade(p, "").score === 0 && practiceGrade(p, answerOf(p, [{ t: 100, k: "open" }])).score === 0, "an untouched board scores 0, and so does only opening the valve");
  let fair = 0;
  for (const share of [0.3, 0.5, 0.8]) {
    const part = turns.slice(0, Math.round(turns.length * share)), sides = runPipes(p, part, END).sides;
    const sealed = sealedPipes(sides, p.source, cols, rows).sealed;
    // By hand: pipes on the source's network whose every opening is answered.
    const plain = practiceGrade(p, answerOf(p, part));
    const spilled = practiceGrade(p, answerOf(p, [...part, ...[0, 1, 2, 3].map((k) => ({ t: lastTurn + k * 9_000, k: "open" as const }))].filter((e) => e.t < END)));
    if (near(plain.score, (130 * (sealed - start)) / (n - start)) && spilled.score === plain.score && partsOf(plain).kind !== "finish") fair++;
  }
  c.ok(fair === 3, "unfinished is the share of sealed pipes on the source, and spills bank nothing");
  const all = practiceGrade(p, answerOf(p, turns));
  c.ok(!all.isCorrect && all.score === 130, `every pipe joined with the water off is not a finish (${all.score})`);
  c.ok(depth.size === n, "the network reaches every pipe");
  const extra = [...turns, { t: lastTurn, k: "turn", cell: turns[0]!.k === "turn" ? turns[0]!.cell : 0, dir: 1 } as PipesEvent];
  for (let i = 0; i < 3; i++) extra.push({ ...extra.at(-1)! });
  const over = [...extra, { t: lastTurn + 500, k: "open" as const }], done = runPipes(p, over, END).filledAt!;
  const o = roomGrade(p, answerOf(p, over), done);
  c.ok(o.isCorrect && o.extra?.["turns"] === p.par! + 4 && near(partsOf(o).efficiency!, 20 - (20 * 4) / p.par!), "each turn over par takes its share of the 20");
}

/* 5. The log. */
{
  const p = deals.hard, log = pacedLog(p, p.solution, false), text = answerOf(p, log), fill = runPipes(p, log, END).filledAt!;
  c.ok(JSON.stringify(decodePipesLog(text, p.tiles.length)) === JSON.stringify(log) && text.length < 4_000, `the answer reads back as it was made (${text.length} characters)`);
  const rushed: PipesEvent[] = log.map((e) => ({ ...e }));
  c.ok(!practiceGrade(p, answerOf(p, rushed), fill - 5_000).isCorrect, "a log that claims water five seconds ahead of the clock is not a finish");
  c.ok(["~", "~x", "zz~9!!", "~1+zz,2-,3*3", `~${"1+1,".repeat(3000)}`, "abc"].every((junk) => { const g = practiceGrade(p, junk); return !g.isCorrect && g.score >= 0 && g.score <= 130; }), "junk is read as nothing");
}

/* 6. */
{
  c.ok(VALVE_LEVELS.every((l) => JSON.stringify(roomDeal("pipes", l, 5)) === JSON.stringify(deals[l])), "rooms deal by their seed");
  const pub = splitPuzzle(deals.expert).pub as PipesPuzzleData;
  c.ok(!pub.solution && pub.hideLeaks === undefined && pub.par === deals.expert.par, "the phone never gets the solution, and no level hides its open ends");
  c.legacy("pipes");
}
c.done();
