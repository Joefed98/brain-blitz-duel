import type { PuzzleData } from "../../../src/lib/duel/types";
import { encodeSudoku } from "../../../src/lib/duel/logic";
import { LEVELS, LOSS, WIN, boxOf, deal, type Scene } from "../looks-logic-c-scenes";

const digits = (rows: string) => rows.replace(/\s/g, "").split("").map((ch) => (ch === "." ? 0 : Number(ch)));
/** The signed sheet's own boards: the grid, its givens, the cages by letter, and the digits filled in the picture. */
const EASY = {
  solution: digits("345162 126534 531246 462315 653421 214653"),
  givens: digits(".....2 1.6... ..1.4. 4..3.. ....2. ......"),
  cages: "aaabbc dddeec ffggic jklmin jklmpn qqrrpn",
  look: digits("345..2 126..4 5.1.46 4..315 ..342. .146.."),
  loss: digits("3451.2 1265.4 531.46 46.315 6.3421 .1465."),
};
const EXPERT = {
  solution: digits("213645 564321 435216 621453 352164 146532"),
  givens: digits("...... ...... ...... ...... ...... ......"),
  cages: "aaabbc addecc fddegc ffhhgi fjjkgi fjkkgg",
  look: digits("213... 56...1 4...16 ...453 ..216. .465.."),
  loss: digits("213... 56...1 4...16 ...453 ..216. .465.."),
};
type Case = typeof EASY;
function board(b: Case, extra: Record<string, unknown>): PuzzleData {
  const by = new Map<string, number[]>();
  b.cages.replace(/\s/g, "").split("").forEach((ch, c) => by.set(ch, [...(by.get(ch) ?? []), c]));
  const cages = [...by.values()].map((cells) => ({ cells, sum: cells.reduce((t, c) => t + b.solution[c]!, 0) }));
  return { type: "sudoku", depthRev: 2, sudokuRev: 3, givens: b.givens, cages, solution: b.solution, timeLimitMs: 120_000, ...extra } as unknown as PuzzleData;
}

/** The digits tapped in by hand (the stage keeps no stored state), then the last square picked. */
const fill = (b: { givens: readonly number[] }, want: readonly number[], pick: number | null, marks: number[] = []): NonNullable<Scene["act"]> => async (page) => {
  const todo = want.map((v, c) => [c, v] as const).filter(([c, v]) => v && !b.givens[c]);
  await page.evaluate(
    ([list, sel, notes]) => {
      const cell = (c: number) => document.querySelector<HTMLElement>(`[data-game-stage] [data-killer-cell="${c}"]`)!;
      const step = (fn: () => void) => new Promise<void>((done) => { fn(); requestAnimationFrame(() => done()); });
      const key = (v: number) => document.querySelectorAll<HTMLElement>(".killer-pad .killer-key")[v - 1]!;
      return (async () => {
        for (const [c, v] of list) { await step(() => cell(c).click()); await step(() => key(v).click()); }
        if (sel !== null) await step(() => cell(sel).click());
        if (notes.length) {
          await step(() => document.querySelector<HTMLElement>(".look-actions .look-btn")!.click());
          for (const v of notes) await step(() => key(v).click());
        }
      })();
    },
    [todo, pick, marks] as [[number, number][], number | null, number[]],
  );
  await page.waitForTimeout(700);
};

export function sudokuScenes(): Scene[] {
  const easy = board(EASY, { hideUsed: true });
  const easyTall = board(EASY, {});
  const expert = board(EXPERT as Case, { clashes: "check" });
  const win = boxOf(true, 189, [["Finish", 150, 150], ["Speed", 29, 30], ["Accuracy", 10, 20]], "Solved in 58.4 s");
  const loss = boxOf(false, 94, [["Digits right", 90, 120], ["Early", 4, 10]], "20 of 28 squares right");
  const out: Scene[] = [
    { name: "easy", mount: { puzzle: easy }, act: fill(EASY, EASY.look, 3, [1, 2]) },
    { name: "easytall", mount: { puzzle: easyTall }, act: fill(EASY, EASY.look, 3, [1, 2]) },
    { name: "expert", mount: { puzzle: expert }, act: fill(EXPERT, EXPERT.look, 3, [1, 6]) },
    { name: "wrong", mount: { puzzle: easyTall }, act: fill(EASY, EASY.look.map((v, c) => (c === 3 ? 3 : v)), 4) },
    { name: "start", mount: { puzzle: easy } },
    ...LEVELS.map((level): Scene => ({ name: `deal-${level}`, mount: { puzzle: deal("sudoku", level) } })),
  ];
  const last = (b: Case, c: number) => b.solution.map((v, i) => (i === c ? 0 : v));
  const place = (b: Case, c: number): NonNullable<Scene["act"]> => async (page) => {
    await fill(b, last(b, c), c)(page);
    await page.locator(".killer-pad .killer-key").nth(b.solution[c]! - 1).click();
    await page.waitForTimeout(400);
  };
  for (const [name, puzzle, b, c] of [["easy", easy, EASY, 10], ["tall", easyTall, EASY, 10], ["expert", expert, EXPERT as Case, 3]] as const) {
    for (const at of [900, 1900, 2800, 3700]) out.push({ name: `win-${name}-${at}`, mount: { puzzle }, act: place(b, c), end: { ...WIN, ms: 3700 }, at });
    for (const at of [1050, 3200]) out.push({ name: `loss-${name}-${at}`, mount: { puzzle, left: 0 }, act: fill(b, b.loss, 4), end: { ...LOSS, ms: 3200 }, at });
  }
  for (const boxAt of [330, 900, 3000]) {
    out.push({ name: `box-win-${boxAt}`, mount: { puzzle: easyTall }, act: place(EASY, 10), end: { ...WIN, phase: "box" }, box: win, boxAt });
    out.push({ name: `box-loss-${boxAt}`, mount: { puzzle: easyTall, left: 0 }, act: fill(EASY, EASY.loss, 4), end: { ...LOSS, phase: "box" }, box: loss, boxAt });
  }
  out.push(
    { name: "reveal-win", wait: 2500, mount: { puzzle: easy, reveal: { answer: encodeSudoku(EASY.solution), correct: true, score: 189 } } },
    { name: "reveal-loss", wait: 2500, mount: { puzzle: expert, reveal: { answer: encodeSudoku(EXPERT.loss.map((v, c) => (c === 0 ? 4 : v))), correct: false, score: 94 } } },
    { name: "intro", mount: { puzzle: easy, intro: true } },
  );
  return out;
}
