import type { PuzzleData } from "../../../src/lib/duel/types";
import { countTentSolutions, encodeTentsCamp } from "../../../src/lib/duel/tents";
import { LEVELS, LOSS, WIN, boxOf, deal, type Scene } from "../looks-logic-c-scenes";

/** The signed sheet's own boards, read square by square: P a tree, T a tent of the answer, "." grass. */
const EASY = ["..TP....", "T....T..", "P.PT.PP.", "PT....T.", ".....P..", "TP...T.."];
const EASY_LOOK = [2, 30, 40, 45];
const EASY_LOSS = [2, 13, 25, 30, 40, 45];
const EXPERT = ["T.TPP...", "P...T.PT", "PT......", "........", "P..PT.PT", "T.......", "..TPTP..", "..P...TP", "..TPT...", "......T.", "PTPT..P.", "........"];
const HEDGES: [number, number][] = [[19, 20], [27, 28], [53, 61], [54, 62], [54, 55]];
const EXPERT_LOOK = [12, 15, 17, 36 + 3, 40, 62, 68, 83];

function board(rows: string[], gate: number, extra: Record<string, unknown> = {}): PuzzleData & { solution: number[] } {
  const all = rows.join("");
  const at = (ch: string) => all.split("").flatMap((c, i) => (c === ch ? [i] : []));
  const solution = at("T");
  return {
    type: "tents", depthRev: 1, tentsRev: 1, size: 8, height: rows.length, trees: at("P"), solution,
    rowCounts: rows.map((row) => row.split("T").length - 1),
    colCounts: Array.from({ length: 8 }, (_, c) => rows.filter((row) => row[c] === "T").length),
    gates: [{ cell: gate, side: "s" }], fullByS: 30, timeLimitMs: 115_000, ...extra,
  } as unknown as PuzzleData & { solution: number[] };
}

export function tentsScenes(): Scene[] {
  const easy = board(EASY, 43);
  const expert = board(EXPERT, 91, { hedges: HEDGES });
  // The sheet's Expert board has more than one answer; the pictures play the one the shared solver finds first.
  countTentSolutions(expert as never, 1, (tents) => { expert.solution = [...tents]; });
  const expertLoss = expert.solution.filter((_, i) => i % 4 !== 1);
  const marks = (rows: string[], tents: readonly number[], grass: readonly number[] = []) => {
    const m = new Array(rows.length * 8).fill(0);
    for (const c of tents) m[c] = 1;
    for (const c of grass) m[c] = 2;
    return m;
  };
  const put = (rows: string[], puzzle: PuzzleData, tents: readonly number[], grass: readonly number[] = []) => ({ puzzle, state: { tentsMarks: marks(rows, tents, grass), tentsMoves: tents.length } });
  const out: Scene[] = [
    { name: "easy", mount: put(EASY, easy, EASY_LOOK) },
    { name: "expert", mount: put(EXPERT, expert, EXPERT_LOOK) },
    { name: "marks", mount: put(EASY, easy, [2, 10, 12, 45, 36, 43], [0, 1, 20]) },
    { name: "start", mount: { puzzle: easy } },
    ...LEVELS.map((level): Scene => ({ name: `deal-${level}`, mount: { puzzle: deal("tents", level) } })),
    { name: "deal-north", mount: { puzzle: deal("tents", "hard", 1) } },
    { name: "deal-west", mount: { puzzle: deal("tents", "expert", 1) } },
    { name: "deal-old", mount: { puzzle: { ...easy, tentsRev: undefined, gates: undefined, fullByS: undefined } as unknown as PuzzleData, state: { tentsMarks: marks(EASY, EASY_LOOK), tentsMoves: 4 } } },
  ];
  for (const [name, puzzle, rows, loss] of [["easy", easy, EASY, EASY_LOSS], ["expert", expert, EXPERT, expertLoss]] as const) {
    // The win is the last tent, tapped in by hand.
    const last = puzzle.solution[puzzle.solution.length - 1]!;
    const place: NonNullable<Scene["act"]> = async (page) => {
      await page.locator(`[data-game-stage] [data-tent-cell="${last}"]`).click();
      await page.waitForTimeout(400);
    };
    for (const at of [600, 1700, 2700, 4000]) out.push({ name: `win-${name}-${at}`, mount: put(rows, puzzle, puzzle.solution.slice(0, -1)), act: place, end: { ...WIN, ms: 4000 }, at });
    for (const at of [1050, 3500]) out.push({ name: `loss-${name}-${at}`, mount: { ...put(rows, puzzle, loss), left: 0 }, end: { ...LOSS, ms: 3500 }, at });
    for (const boxAt of [240, 900, 3000]) {
      out.push({ name: `box-win-${name}-${boxAt}`, mount: put(rows, puzzle, puzzle.solution.slice(0, -1)), act: place, end: { ...WIN, phase: "box" }, box: boxOf(true, 188, [["Finish", 150, 150], ["Speed", 28, 30], ["Accuracy", 10, 20]], "Solved in 41.2 s"), boxAt });
      out.push({ name: `box-loss-${name}-${boxAt}`, mount: { ...put(rows, puzzle, loss), left: 0 }, end: { ...LOSS, phase: "box" }, box: boxOf(false, 94, [["Tents right", 90, 120], ["Early", 4, 10]], "6 of 8 tents right"), boxAt });
    }
  }
  const wrong = [...EASY_LOSS.slice(0, 4), 9];
  out.push(
    { name: "loss-wrong-1050", mount: { ...put(EASY, easy, wrong), left: 0 }, end: { ...LOSS, ms: 3500 }, at: 1050 },
    { name: "loss-wrong-3500", mount: { ...put(EASY, easy, wrong), left: 0 }, end: { ...LOSS, ms: 3500 }, at: 3500 },
    { name: "reveal-win", wait: 2500, mount: { puzzle: easy, reveal: { answer: encodeTentsCamp(easy.solution, []), correct: true, score: 188 } } },
    { name: "reveal-loss", wait: 2500, mount: { puzzle: expert, reveal: { answer: encodeTentsCamp([...expertLoss.slice(0, 11), 90], []), correct: false, score: 94 } } },
    { name: "intro", mount: { puzzle: easy, intro: true } },
  );
  return out;
}
