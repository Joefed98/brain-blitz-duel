/**
 * The Pattern redesign for Chroma Lines (flow, 14 Dec 2026; gallery #720, Joe's sign-off): bridges and one-way squares
 * on flowRev 4.
 *
 *  1. New deals carry flowRev 4 at every level; with pinPrePatternDec14 the deal is flowRev 3, byte for byte the board
 *     the base tree dealt for the same seed and level (the legacy fixture's boards).
 *  2. Every answer recorded on the base tree (flowRev 3 at every level and flowRev 2) grades exactly as recorded
 *     (scripts/fixtures/pattern-redesign-flow-legacy.json.gz, scripts/pattern-redesign-flow-record.ts); a flowRev 3
 *     puzzle never reads bridges or one-ways, even if given some.
 *  3. The squares: Easy none; Normal one bridge and two one-ways; Hard and Expert two and two; every bridge on a free
 *     square off the board's edge across its lane, never a dot or wall; every one-way on a straight square of its line,
 *     pointing the line's way; the stored solution keeps every rule and solves the board.
 *  4. The proof: every dealt board (a sample of each bank by default, every entry with CHECKS_FULL=1) has exactly one
 *     solution under the new rules (the exhaustive solver on the board's graph), and Hard and Expert boards are also
 *     finished by the human-style solver; the squares are the same every time for the same board (rooms identical).
 *  5. The rules (flow.ts), on a hand-made board: two lines share a bridge only one across and one up and down, straight
 *     through; a line can't turn on a bridge or end on one; a one-way is crossed only its way, read from the start dot;
 *     a solved board fills both lanes of every bridge.
 *  6. The drawing rule (flowDrawStep) agrees: across a bridge another line's other lane is free and its own lane is cut
 *     back; a turn off a bridge and a step against a one-way are refused, the way read from the dot the line began on.
 *  7. Grading: a solve scores as a finish; a half-drawn board earns partial credit below the finish; quick spam lines stay
 *     as far under a finish as on flowRev 3; the extra's `filled` counts a bridge's two lanes.
 *  8. The board draws the squares (one-way plates with their direction, bridge squares, the start and the ringed end
 *     ball), the help names them, and every new sound slot is in the manifest.
 *
 *   bun scripts/pattern-redesign-flow-check.ts
 */
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { generatePuzzle, gradeAnswer } from "../src/lib/duel/generate.server";
import {
  encodeFlowPaths,
  flowDrawStep,
  flowFillTotal,
  flowGrid,
  flowLaneAt,
  flowSquares,
  verifyFlow,
  type FlowSquares,
} from "../src/lib/duel/flow";
import { pinPrePatternDec14 } from "../src/lib/duel/patternDec14";
import { withSeededRandom } from "../src/lib/duel/random";
import { addFlowSquares, countFlowSquaresSolutions, flowGraph, flowSquareCounts, flowSquaresProved } from "../src/lib/duel/flowSquares.server";
import { FLOW_BANK } from "../src/lib/duel/flowBank.server";
import { FLOW_EASY_BANK } from "../src/lib/duel/flowEasyBank.server";
import { FLOW_HARD_BANK } from "../src/lib/duel/flowHardBank.server";
import { FLOW_EXPERT_BANK } from "../src/lib/duel/flowExpertBank.server";
import { PUZZLE_INSTRUCTIONS } from "../src/lib/duel/instructions";
import { SOUND_MANIFEST } from "../src/lib/fx/manifest";
import { puzzleTimeLimitMs } from "../src/lib/duel/registry";
import { flowPuzzle } from "../src/puzzles/flow";
import type { FlowColour, FlowPuzzleData, PuzzleData } from "../src/lib/duel/types";
import { hashText, makeRng, SKILLS } from "./puzzle-fairness/kit";
import { KITS } from "./puzzle-fairness/kits";
import { pinPrePatternDec22 } from "../src/lib/duel/patternDec22";

// These are the stamps before flowRev 5 (22 Dec 2026), which has chroma-lanes-check.ts.
pinPrePatternDec22(true);

let failures = 0;
let passes = 0;
function check(ok: boolean, message: string): void {
  if (ok) passes++;
  else {
    failures++;
    console.log(`  FAIL ${message}`);
  }
}
const FULL = process.env.CHECKS_FULL === "1";
type Flow = FlowPuzzleData & { level?: string };
const LEVELS = ["easy", "normal", "hard", "expert"] as const;

function deal(seed: number, level: string): Flow {
  return withSeededRandom(seed, () => generatePuzzle("flow", level === "normal" ? { bankSeed: seed } : ({ bankSeed: seed, level } as never))) as Flow;
}

/* ------------------------------------------------------------------ 1. the stamp and the deal before it */
const fixture = JSON.parse(gunzipSync(readFileSync("scripts/fixtures/pattern-redesign-flow-legacy.json.gz")).toString()) as {
  puzzles: PuzzleData[];
  deals: { seed: number; level: string; era: string }[];
  cases: { p: number; answer: string; msLeft: number; score: number; correct: boolean; extra: unknown }[];
};
for (const level of LEVELS) {
  const p = deal(4242, level);
  check(p.flowRev === 4, `${level}: a new deal carries flowRev 4 (got ${String(p.flowRev)})`);
}
{
  const before = pinPrePatternDec14(true);
  try {
    let same = 0;
    let rev3 = 0;
    fixture.deals.forEach((d, i) => {
      if (d.era !== "rev3") return;
      rev3++;
      if (JSON.stringify(deal(d.seed, d.level)) === JSON.stringify(fixture.puzzles[i])) same++;
    });
    check(rev3 === 16 && same === rev3, `pinned, every recorded flowRev 3 deal is dealt again byte for byte (${same} of ${rev3})`);
  } finally {
    pinPrePatternDec14(before);
  }
}

/* ------------------------------------------------------------------ 2. the legacy answers */
{
  let same = 0;
  for (const c of fixture.cases) {
    const g = gradeAnswer(fixture.puzzles[c.p]!, c.answer, c.msLeft);
    const ok = g.score === c.score && g.isCorrect === c.correct && JSON.stringify(g.extra ?? null) === JSON.stringify(c.extra);
    if (ok) same++;
    else if (same + 3 > fixture.cases.length) console.log(`    case ${c.p}: ${c.score} → ${g.score}`);
  }
  check(fixture.cases.length > 150 && same === fixture.cases.length, `every recorded answer grades exactly as recorded (${same} of ${fixture.cases.length})`);
  const old = { ...(fixture.puzzles[0] as Flow), bridges: [10], oneways: [{ cell: 11, dir: "E" as const }] };
  check(flowSquares(old).bridges.length === 0 && flowSquares(old).oneways.length === 0, "a flowRev 3 puzzle reads no squares, even if given some");
}

/* ------------------------------------------------------------------ 3 and 4. the squares and the proof */
function checkBoard(p: Flow, label: string, expect: { bridges: number; oneways: number } | null): void {
  const grid = flowGrid(p);
  const sq = flowSquares(p);
  const cells = grid.cols * grid.rows;
  if (!expect) {
    check(!p.bridges && !p.oneways, `${label}: no bridges or one-ways`);
    return;
  }
  check(sq.bridges.length === expect.bridges, `${label}: ${expect.bridges} bridge(s) (got ${sq.bridges.length})`);
  check(sq.oneways.length === expect.oneways, `${label}: ${expect.oneways} one-way(s) (got ${sq.oneways.length})`);
  const dots = new Set(p.pairs.flatMap((x) => [x.a, x.b]));
  const walls = new Set(p.walls ?? []);
  const sol = p.solution ?? [];
  for (const b of sq.bridges) {
    check(!dots.has(b) && !walls.has(b) && b >= 0 && b < cells, `${label}: bridge ${b} on a free square`);
    const lanes = sol.flatMap((path) => path.map((c, i) => (c === b ? flowLaneAt(path, i) : null)).filter(Boolean));
    check(lanes.length === 2 && lanes.includes("H") && lanes.includes("V"), `${label}: bridge ${b} crossed once across and once up and down by the solution`);
  }
  for (const o of sq.oneways) {
    check(!dots.has(o.cell) && !walls.has(o.cell) && !sq.bridges.includes(o.cell), `${label}: one-way ${o.cell} on a plain square`);
  }
  const v = verifyFlow(p.pairs, sol, p.walls ?? [], grid, sq);
  check(v.solved && v.filled === flowFillTotal(grid, p.walls ?? [], sq), `${label}: the stored solution keeps every rule and solves the board`);
  const reversed = sol.map((path) => [...path].reverse());
  check(verifyFlow(p.pairs, reversed, p.walls ?? [], grid, sq).solved, `${label}: the solution drawn from either dot solves`);
  check(new Set(p.pairs.map((x) => x.colour)).size === p.pairs.length, `${label}: every pair its own colour`);
}

for (const level of LEVELS) {
  for (const seed of [11, 4242, 90210]) {
    const p = deal(seed, level);
    const counts = flowSquareCounts(flowGrid(p));
    checkBoard(p, `${level} seed ${seed}`, counts);
    check(JSON.stringify(deal(seed, level)) === JSON.stringify(p), `${level} seed ${seed}: the same deal every time`);
  }
}

function proveBank(name: string, bank: readonly FlowPuzzleData[], sample: number): void {
  const n = FULL ? bank.length : Math.min(sample, bank.length);
  const step = Math.max(1, Math.floor(bank.length / n));
  let ok = 0;
  let full = 0;
  let tried = 0;
  for (let i = 0; i < bank.length && tried < n; i += step) {
    tried++;
    const stamped = { ...bank[i]!, flowRev: 4 } as FlowPuzzleData;
    const made = addFlowSquares(stamped);
    const counts = flowSquareCounts(flowGrid(made));
    if (!counts) {
      if (!made.bridges && !made.oneways) ok++;
      continue;
    }
    const sq: FlowSquares = { bridges: made.bridges ?? [], oneways: made.oneways ?? [] };
    const solves = verifyFlow(made.pairs, made.solution ?? [], made.walls ?? [], flowGrid(made), sq).solved;
    if (solves && flowSquaresProved(made, counts)) ok++;
    if (sq.bridges.length === counts.bridges && sq.oneways.length === counts.oneways) full++;
  }
  check(ok === tried, `${name}: every board checked is proved (${ok} of ${tried}${FULL ? ", the whole bank" : ""})`);
  console.log(`  ${name}: ${full} of ${tried} with the level's full count of squares`);
  if (name !== "easy") check(full === tried, `${name}: every board checked has its full count of squares (${full} of ${tried})`);
}
proveBank("normal", FLOW_BANK, 40);
proveBank("easy", FLOW_EASY_BANK, 10);
proveBank("hard", FLOW_HARD_BANK, 20);
proveBank("expert", FLOW_EXPERT_BANK, 20);

/* ------------------------------------------------------------------ 5. the rules on a hand-made board */
// A 5 × 3 board: red across the middle row (5 → 9) over the bridge at 7, blue down the middle column (2 → 12) under it;
// the other squares are walls.
const G3 = { cols: 5, rows: 3 };
const p2 = [
  { colour: "RED" as FlowColour, a: 5, b: 9 },
  { colour: "BLUE" as FlowColour, a: 2, b: 12 },
];
const walls3 = [0, 1, 3, 4, 10, 11, 13, 14];
const sqB: FlowSquares = { bridges: [7], oneways: [] };
const r3 = [5, 6, 7, 8, 9];
const b3 = [2, 7, 12];
check(verifyFlow(p2, [r3, b3], walls3, G3, sqB).solved, "a bridge carries one line across and one up and down: solved");
check(verifyFlow(p2, [[9, 8, 7, 6, 5], [12, 7, 2]], walls3, G3, sqB).solved, "drawn from either end, still solved");
check(!verifyFlow(p2, [r3, b3], walls3, G3, { bridges: [], oneways: [] }).solved, "without the bridge the two lines clash");
check(verifyFlow(p2, [r3, []], walls3, G3, sqB).filled === 5 && flowFillTotal(G3, walls3, sqB) === 8, "a bridge's two lanes count apart (5 of 8 filled)");
check(!verifyFlow(p2, [r3, []], walls3, G3, sqB).solved, "an empty lane on a bridge leaves the board unsolved");
// A turn on a bridge: on a 3 × 3 board, a line 0 → 1 → 4 → 3 turning at the bridge 4.
const G33 = { cols: 3, rows: 3 };
const turn = verifyFlow([{ colour: "RED" as FlowColour, a: 0, b: 3 }], [[0, 1, 4, 3]], [], G33, { bridges: [4], oneways: [] });
check(!turn.joined[0], "a line can't turn on a bridge");
// One-ways: red 5 → 9 through a one-way at 7 pointing E is fine, pointing W is refused (read from the start dot 5).
const vE = verifyFlow(p2, [r3, b3], walls3, G3, { bridges: [7], oneways: [{ cell: 6, dir: "E" }] });
const vW = verifyFlow(p2, [r3, b3], walls3, G3, { bridges: [7], oneways: [{ cell: 6, dir: "W" }] });
const vWrev = verifyFlow(p2, [[9, 8, 7, 6, 5], b3], walls3, G3, { bridges: [7], oneways: [{ cell: 6, dir: "W" }] });
check(vE.solved, "a one-way crossed its way (start → end): solved");
check(!vW.joined[0] && !vWrev.joined[0], "a one-way crossed against it is refused, however the line was drawn");
const vN = verifyFlow(p2, [r3, b3], walls3, G3, { bridges: [7], oneways: [{ cell: 6, dir: "N" }] });
check(!vN.joined[0], "a one-way crossed sideways is refused");

/* ------------------------------------------------------------------ 6. the drawing rule */
{
  const sq: FlowSquares = { bridges: [7], oneways: [] };
  // Red already across the bridge; blue steps 2 → 7 (the other lane): allowed, no cut.
  const s1 = flowDrawStep([r3, [2]], 1, 7, p2, walls3, null, true, G3, sq);
  check(s1.moved && !s1.rejected && s1.cut === null && s1.paths[0]!.length === 5, "onto a bridge across another line's other lane: allowed, nothing cut");
  // Blue on the bridge must go straight: 7 → 6 is refused, 7 → 12 joins.
  const s2 = flowDrawStep([[5], [2, 7]], 1, 6, p2, walls3, null, true, G3, sq);
  check(s2.rejected, "turning off a bridge is refused");
  const s3 = flowDrawStep([[5], [2, 7]], 1, 12, p2, walls3, null, true, G3, sq);
  check(s3.moved && s3.completed, "straight off a bridge onto the partner dot joins");
  // Same lane: a second line across the bridge cuts the first back; one up and down beside it is left alone.
  const pr = [...p2, { colour: "GREEN" as FlowColour, a: 1, b: 11 }];
  const s4 = flowDrawStep([[9, 8, 7], [2, 7], [1, 6]], 2, 7, pr, [], null, true, G3, sq);
  check(s4.moved && s4.cut === 0 && JSON.stringify(s4.paths[0]) === "[9,8]" && s4.paths[1]!.length === 2, "across a bridge on a taken lane: that line is cut back, the other lane's line left alone");
  const s5 = flowDrawStep([[9, 8, 7], [2, 7], [1, 6]], 2, 7, pr, [], null, false, G3, sq);
  check(s5.rejected, "without the cut rule a taken lane refuses the step");
  // One-ways: a one-way at 6 pointing E. Red drawn from its start (5) steps 5 → 6 → 7 fine; drawn from its end (9)
  // the line reaches 7 then 6 then 5: allowed (the same way); a line drawn from 5 with the arrow W is refused.
  const sE: FlowSquares = { bridges: [7], oneways: [{ cell: 6, dir: "E" }] };
  const sW: FlowSquares = { bridges: [7], oneways: [{ cell: 6, dir: "W" }] };
  check(!flowDrawStep([[5], []], 0, 6, p2, walls3, null, true, G3, sE).rejected, "from the start dot, into a one-way its way: allowed");
  check(flowDrawStep([[5], []], 0, 6, p2, walls3, null, true, G3, sW).rejected, "from the start dot, into a one-way against it: refused");
  check(!flowDrawStep([[9, 8, 7], []], 0, 6, p2, walls3, null, true, G3, sE).rejected, "from the end dot, backwards through a one-way its way: allowed");
  check(flowDrawStep([[9, 8, 7], []], 0, 6, p2, walls3, null, true, G3, sW).rejected, "from the end dot, against it: refused");
  // An older board (no squares) draws exactly as before: a step onto another colour's line is cut back.
  const plain = flowDrawStep([r3, [2]], 1, 7, p2, walls3, null, true, G3);
  check(plain.cut === 0, "without squares the old rule holds: the crossing cuts the other line back");
}

/* ------------------------------------------------------------------ 7. grading */
{
  const p = deal(4242, "normal");
  const limit = puzzleTimeLimitMs(p);
  const answer = encodeFlowPaths(p.solution ?? []);
  const g = gradeAnswer(p, answer, limit - 15_000);
  check(g.isCorrect && g.score >= 150, `a solve on flowRev 4 scores as a finish (${g.score})`);
  const extra = g.extra as { filled?: number } | undefined;
  check(extra?.filled === flowFillTotal(flowGrid(p), p.walls ?? [], flowSquares(p)), "the extra's filled counts a bridge's two lanes");
  const half = encodeFlowPaths((p.solution ?? []).map((path, i) => (i % 2 ? [] : path)));
  const gh = gradeAnswer(p, half, 0);
  check(!gh.isCorrect && gh.score > 0 && gh.score < g.score, `half the lines drawn: partial credit below a finish (${gh.score})`);
  const kit = KITS.flow!;
  const spam = kit.spam(p, makeRng(hashText("prf-spam")), limit).map((s) => gradeAnswer(p, s.answer, 0).score);
  // Straight-to-the-twin lines already earned up to 87 on flowRev 3 (short pairs whose shortest way is their route);
  // the redesign must not raise that.
  check(spam.every((s) => s <= 90), `quick spam lines stay far under a finish, as on flowRev 3 (${spam.join(", ")})`);
  const play = kit.play(p, makeRng(hashText("prf-play")), SKILLS.near ?? Object.values(SKILLS)[0]!, limit);
  check(play.steps.length > 0, "the fairness kit plays a flowRev 4 board");
}

/* ------------------------------------------------------------------ 8. the look, the help and the sounds */
{
  const p = deal(4242, "normal");
  const html = renderToStaticMarkup(createElement(flowPuzzle.Reveal!, {
    puzzle: p,
    timeLimitMs: puzzleTimeLimitMs(p),
    myAnswer: encodeFlowPaths(p.solution ?? []),
    myCorrect: true,
    myMsRemaining: 30_000,
    myExtra: null,
  } as never));
  const plates = (html.match(/data-flow-oneway="[NESW]"/g) ?? []).length;
  check(plates === 2 * (p.oneways?.length ?? 0), `the boards draw each one-way's plate with its way (${plates})`);
  check((html.match(/data-flow-bridge=""/g) ?? []).length === 2 * (p.bridges?.length ?? 0), "the boards mark each bridge square");
  check(html.includes('data-flow-end="end"') && html.includes('data-flow-end="start"') && html.includes("data-flow-redesign"), "start and ringed end balls on the redesign's board");
  const older = fixture.puzzles[0] as Flow;
  const oldHtml = renderToStaticMarkup(createElement(flowPuzzle.Reveal!, { puzzle: older, timeLimitMs: 75_000, myAnswer: "", myCorrect: false, myExtra: null } as never));
  check(!oldHtml.includes("data-flow-redesign") && !oldHtml.includes("data-flow-oneway"), "a flowRev 3 reveal draws as before (no redesign marks)");
  const help = JSON.stringify(PUZZLE_INSTRUCTIONS.flow);
  check(/bridge/i.test(help) && /Arrows/.test(help), "the help names bridges and one-way arrows");
  check(PUZZLE_INSTRUCTIONS.flow.how.filter((h) => !(h as { helpOnly?: boolean }).helpOnly).length <= 4, "at most four intro lines");
  for (const slot of ["flow.bridge", "flow.oneway", "flow.undo", "flow.reset", "flow.lossEnds"]) check(slot in SOUND_MANIFEST, `sound slot ${slot}`);
}

/* the graph solver agrees on the hand board: exactly one solution */
check(countFlowSquaresSolutions(p2, walls3, flowGraph(G3, { bridges: [7], oneways: [] })) === 1, "the graph solver finds the hand board's one solution");
check(countFlowSquaresSolutions(p2, walls3, flowGraph(G3, { bridges: [], oneways: [] })) === 0, "without its bridge the hand board has none");

console.log(`pattern-redesign-flow-check: ${failures} failure(s), ${passes} passed`);
if (failures) {
  console.log("FAIL pattern-redesign-flow-check");
  process.exit(1);
}
