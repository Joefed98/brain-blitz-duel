import type { PuzzleData } from "../../../src/lib/duel/types";
import { encodeShikaku } from "../../../src/lib/duel/shikaku";
import { LEVELS, LOSS, WIN, boxOf, deal, type Scene } from "../looks-logic-c-scenes";

type R = [r0: number, c0: number, r1: number, c1: number, row: number, col: number, n: number];
/** The signed sheet's own boards: each rectangle, then its number's square. Laid order first. */
const EASY: R[] = [[0, 0, 3, 1, 0, 1, 8], [0, 2, 3, 3, 0, 2, 8], [0, 4, 0, 7, 0, 6, 4], [0, 8, 3, 9, 3, 8, 8], [1, 4, 4, 5, 4, 5, 8], [1, 6, 3, 7, 1, 7, 6], [4, 0, 4, 3, 4, 2, 4], [4, 6, 4, 9, 4, 8, 4], [5, 0, 5, 6, 5, 0, 7], [6, 0, 6, 6, 6, 6, 7], [5, 7, 6, 9, 6, 7, 6]];
const EXPERT: R[] = [[0, 0, 2, 2, 0, 2, 9], [0, 3, 7, 4, 7, 3, 16], [0, 5, 0, 8, 0, 6, 4], [1, 5, 2, 8, 2, 8, 8], [0, 9, 14, 9, 9, 9, 15], [3, 0, 8, 0, 3, 0, 6], [3, 1, 5, 1, 4, 1, 3], [3, 2, 9, 2, 9, 2, 7], [3, 5, 9, 6, 5, 6, 14], [3, 7, 5, 7, 4, 7, 3], [3, 8, 8, 8, 7, 8, 6], [6, 1, 12, 1, 11, 1, 7], [6, 7, 10, 7, 6, 7, 5], [8, 3, 11, 3, 8, 3, 4], [8, 4, 12, 4, 10, 4, 5], [10, 2, 13, 2, 11, 2, 4], [11, 7, 14, 7, 11, 7, 4], [9, 8, 14, 8, 14, 8, 6], [9, 0, 14, 0, 14, 0, 6], [13, 1, 13, 1, 13, 1, 1], [14, 1, 14, 2, 14, 1, 2], [12, 3, 14, 3, 13, 3, 3], [13, 4, 14, 4, 14, 4, 2], [10, 5, 14, 6, 13, 6, 10]];
const board = (rs: R[], height: number): PuzzleData =>
  ({ type: "shikaku", size: 10, height, depthRev: 3, shikakuRev: 1, clues: rs.map((r) => ({ cell: r[4] * 10 + r[5], n: r[6] })), solution: rs.map(([r0, c0, r1, c1]) => ({ r0, c0, r1, c1 })) }) as unknown as PuzzleData;
const laid = (rs: R[], n: number) => ({ shikakuRects: rs.slice(0, n).map(([r0, c0, r1, c1]) => ({ r0, c0, r1, c1 })) });

/** A drag held down, so the green outline of a fitting rectangle is up. */
const drag = (cols: number, rows: number, a: [number, number], b: [number, number]): Scene["act"] => async (page) => {
  const box = (await page.locator(".shk-board").boundingBox())!;
  const at = ([r, c]: [number, number]) => [box.x + ((c + 0.5) * box.width) / cols, box.y + ((r + 0.5) * box.height) / rows] as const;
  await page.mouse.move(...at(a));
  await page.mouse.down();
  await page.mouse.move(...at([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]), { steps: 3 });
  await page.mouse.move(...at(b), { steps: 3 });
};

export function shikakuScenes(): Scene[] {
  const easy = board(EASY, 7);
  const expert = board(EXPERT, 15);
  const win = boxOf(true, 189, [["Finish", 150, 150], ["Speed", 29, 30], ["Accuracy", 10, 20]], "Solved in 53.2 s");
  const loss = boxOf(false, 89, [["Squares covered", 86, 120], ["Early progress", 3, 10]], "50 of 70 squares");
  const out: Scene[] = [
    // Easy is drawn a quarter turn round (square cells): the drag runs along the drawn board's own squares.
    { name: "easy", mount: { puzzle: easy, state: laid(EASY, 5) }, act: drag(7, 10, [6, 5], [7, 3]) },
    { name: "expert", mount: { puzzle: expert, state: laid(EXPERT, 11) }, act: drag(10, 15, [6, 1], [12, 1]) },
    ...LEVELS.map((level): Scene => {
      const puzzle = deal("shikaku", level) as PuzzleData & { solution: unknown[] };
      return { name: `deal-${level}`, mount: { puzzle, state: { shikakuRects: puzzle.solution.slice(0, Math.floor(puzzle.solution.length * 0.55)) } } };
    }),
  ];
  for (const [name, puzzle, rects, part] of [["easy", easy, EASY, 8], ["expert", expert, EXPERT, 20]] as const) {
    for (const at of [0, 700, 1700, 2700, 3900]) out.push({ name: `win-${name}-${at}`, mount: { puzzle, state: laid(rects, rects.length) }, end: { ...WIN, ms: 3900 }, at });
    for (const at of [1000, 3100]) out.push({ name: `loss-${name}-${at}`, mount: { puzzle, state: laid(rects, part), left: 0 }, end: { ...LOSS, ms: 3100 }, at });
  }
  for (const boxAt of [250, 900, 3000]) {
    out.push({ name: `box-win-${boxAt}`, mount: { puzzle: easy, state: laid(EASY, 11) }, end: { ...WIN, phase: "box" }, box: win, boxAt });
    out.push({ name: `box-loss-${boxAt}`, mount: { puzzle: easy, state: laid(EASY, 8), left: 0 }, end: { ...LOSS, phase: "box" }, box: loss, boxAt });
  }
  const answer = (rs: R[], n: number) => encodeShikaku(rs.slice(0, n).map(([r0, c0, r1, c1]) => ({ r0, c0, r1, c1 })));
  out.push(
    { name: "reveal-win", wait: 2500, mount: { puzzle: easy, reveal: { answer: answer(EASY, 11), correct: true, score: 189 } } },
    { name: "reveal-loss", wait: 2500, mount: { puzzle: expert, reveal: { answer: answer(EXPERT, 20), correct: false, score: 89 } } },
    { name: "intro", mount: { puzzle: easy, intro: true } },
  );
  return out;
}
