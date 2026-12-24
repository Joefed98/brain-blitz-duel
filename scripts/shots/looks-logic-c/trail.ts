import { trEncode } from "../../../src/lib/duel/trail";
import type { PuzzleData, TrailPuzzleData } from "../../../src/lib/duel/types";
import { LEVELS, LOSS, WIN, boxOf, deal, type Scene } from "../looks-logic-c-scenes";

type Deal = TrailPuzzleData & { solution: number[]; givens: (number | null)[] };

/** The signed sheet's own boards: the squares in the path's order, the fixed numbers, the regions. */
const EASY_PATH = [12, 13, 9, 4, 3, 8, 14, 18, 24, 19, 23, 22, 17, 21, 20, 16, 10, 15, 11, 5, 0, 1, 7, 2, 6];
const EASY_FIXED = [1, 5, 6, 10, 13, 16, 17, 23, 25];
const EASY_REGIONS = Array.from({ length: 25 }, (_, c) => (c % 5 < 2 ? 0 : 1));
const EXPERT_PATH = [46, 47, 48, 41, 34, 27, 33, 40, 39, 45, 44, 43, 42, 36, 35, 28, 21, 14, 7, 0, 1, 2, 3, 4, 5, 6, 13, 20, 26, 32, 38, 37, 31, 30, 29, 22, 23, 24, 25, 19, 12, 11, 18, 10, 17, 16, 15, 8, 9];
const EXPERT_FIXED = [1, 8, 14, 22, 31, 38, 44, 49];
const EXPERT_REGIONS = ["0001111", "0001111", "0000333", "0022333", "2233333", "2233333", "2233333"].flatMap((r) => [...r].map(Number));

function board(path: number[], fixed: number[], regions: number[], crossings: number[]): Deal {
  const givens: (number | null)[] = path.map(() => null);
  for (const n of fixed) givens[path[n - 1]!] = n;
  return { type: "trail", givens, solution: path, regions, crossings, trailRev: 1, depthRev: 3, timeLimitMs: 120_000 } as unknown as Deal;
}

export function trailScenes(): Scene[] {
  const easy = board(EASY_PATH, EASY_FIXED, EASY_REGIONS, [3, 3]);
  const expert = board(EXPERT_PATH, EXPERT_FIXED, EXPERT_REGIONS, [5, 6, 6, -1]);
  const upTo = (p: Deal, n: number) => ({ puzzle: p as unknown as PuzzleData, state: { trailPath: p.solution.slice(0, n) } });
  const out: Scene[] = [
    { name: "easy0", mount: upTo(easy, 1) },
    { name: "easy", mount: upTo(easy, 14) },
    { name: "expert0", mount: upTo(expert, 1) },
    { name: "expert", mount: upTo(expert, 24) },
    ...LEVELS.map((level): Scene => ({ name: `deal-${level}`, mount: { puzzle: deal("trail", level) } })),
    { name: "old", mount: { puzzle: { ...easy, regions: undefined, crossings: undefined, trailRev: undefined } as unknown as PuzzleData, state: { trailPath: EASY_PATH.slice(0, 11) } } },
  ];
  for (const [name, p, lost, line] of [["easy", easy, 20, "15 of 16 squares right"], ["expert", expert, 38, "30 of 41 squares right"]] as const) {
    const near = upTo(p, p.solution.length - 1);
    const goal = p.solution.at(-1)!;
    const last: NonNullable<Scene["act"]> = async (page) => {
      await page.locator(`[data-game-stage] [data-trail-cell="${goal}"]`).click({ force: true });
      await page.waitForTimeout(500);
    };
    out.push({ name: `last-${name}`, mount: near });
    for (const t of [450, 1100, 2050, 3700]) out.push({ name: `win-${name}-${t}`, mount: near, act: last, end: { ...WIN, ms: 3700 }, at: t });
    for (const t of [1500, 3500]) out.push({ name: `loss-${name}-${t}`, mount: { ...upTo(p, lost), left: 0 }, end: { ...LOSS, ms: 3500 }, at: t });
    for (const boxAt of [60, 800, 3000]) {
      const shown = boxAt === 60 ? 0 : boxAt === 800 ? 0.69 : 1;
      out.push({ name: `box-win-${name}-${boxAt}`, mount: near, act: last, end: { ...WIN, phase: "box" }, box: boxOf(true, 191, [["Finish", 150, 150], ["Speed", 31, 40], ["Accuracy", 10, 10]], "Solved in 41.2 s", shown), boxAt });
      out.push({ name: `box-loss-${name}-${boxAt}`, mount: { ...upTo(p, lost), left: 0 }, end: { ...LOSS, phase: "box" }, box: boxOf(false, 102, [["Squares", 98, 140], ["Early", 4, 10]], line, shown), boxAt });
    }
  }
  const real = deal("trail", "easy") as unknown as Deal;
  const wrong = [...expert.solution.slice(0, 20), 8, 9];
  out.push(
    { name: "reveal-win", wait: 2500, mount: { puzzle: real as unknown as PuzzleData, reveal: { answer: trEncode(real.solution), correct: true, score: 191 } } },
    { name: "reveal-loss", wait: 2500, mount: { puzzle: expert as unknown as PuzzleData, reveal: { answer: trEncode(wrong), correct: false, score: 60 } } },
    { name: "intro", wait: 3500, mount: { puzzle: real as unknown as PuzzleData, intro: true } },
  );
  return out;
}
