import { encodeTowerMoves, type TowerMove } from "../../../src/lib/duel/tower";
import type { PuzzleData } from "../../../src/lib/duel/types";
import { LEVELS, LOSS, WIN, boxOf, deal, type Scene } from "../looks-logic-c-scenes";

/** The signed sheet's own positions, post by post, biggest ring first; the third post is gold. */
const EASY = [[5, 1], [6], [7], [4, 3, 2]];
const EXPERT = [[11], [10, 9], [12, 8], [7, 6, 5, 4, 3, 2, 1], []];
const EASY_LOSS = [[3], [2, 1], [7, 6, 5], [4]];
const EXPERT_LOSS = [[4, 3, 2, 1], [], [12, 11, 10, 9, 8, 5], [7, 6]];
const down = (n: number, to = 1) => Array.from({ length: n - to + 1 }, (_, i) => n - i);

/** A deal whose start is that position; `moves` there-and-back moves of the smallest ring make the count. */
function at(start: number[][], discs: number, par: number, moves: number): { puzzle: PuzzleData; state: Record<string, unknown> } {
  const pegs = start.slice(0, 4);
  const from = pegs.findIndex((p) => p.at(-1) === 1);
  const to = [0, 1, 3].find((p) => p !== from)!;
  const back: TowerMove[] = [];
  // An odd count ends with the ring moved, so the deal starts it one post over.
  const deal = pegs.map((p) => [...p]);
  if (moves % 2) deal[to]!.push(deal[from]!.pop()!);
  for (let i = 0; i < moves; i++) back.push((i + moves) % 2 ? { from: to, to: from } : { from, to });
  return {
    puzzle: { type: "tower", discs, targetPeg: 2, start: deal, minMoves: par, depthRev: 3, towerRev: 3, timeLimitMs: 90_000 } as unknown as PuzzleData,
    state: { towerMoves: back },
  };
}

export function towerScenes(): Scene[] {
  const easy = at(EASY, 7, 19, 9);
  const expert = at(EXPERT, 12, 64, 30);
  const out: Scene[] = [
    { name: "easy", mount: easy },
    { name: "expert", mount: expert },
    { name: "held", mount: { ...easy, state: { ...easy.state, towerLifted: 0 } } },
    { name: "held-expert", mount: { ...expert, state: { ...expert.state, towerLifted: 0 } } },
    ...LEVELS.map((level): Scene => ({ name: `deal-${level}`, mount: { puzzle: deal("tower", level) } })),
    { name: "deal-three", mount: { puzzle: { type: "tower", discs: 9, targetPeg: 2, start: [[9, 7, 4, 2], [8, 6, 5, 3, 1], []], minMoves: 0, timeLimitMs: 90_000 } as unknown as PuzzleData } },
  ];
  for (const [name, discs, par, loss, lossMoves, ms] of [["easy", 7, 19, EASY_LOSS, 14, 19], ["expert", 12, 64, EXPERT_LOSS, 49, 64]] as const) {
    const near = at([[1], [], down(discs, 2), []], discs, par, ms - 1);
    const last: NonNullable<Scene["act"]> = async (page) => {
      await page.locator('[data-game-stage] [data-tower-post="0"]').click();
      await page.locator('[data-game-stage] [data-tower-post="2"]').click();
      await page.waitForTimeout(500);
    };
    const lost = at(loss.map((p) => [...p]), discs, par, lossMoves);
    out.push({ name: `last-${name}`, mount: near });
    for (const t of [300, 1000, 2100, 3600]) out.push({ name: `win-${name}-${t}`, mount: near, act: last, end: { ...WIN, ms: 3600 }, at: t });
    for (const t of [1000, 3600]) out.push({ name: `loss-${name}-${t}`, mount: { ...lost, left: 0 }, end: { ...LOSS, ms: 3600 }, at: t });
    for (const boxAt of [60, 900, 3000]) {
      const shown = boxAt === 60 ? 0 : boxAt === 900 ? 0.69 : 1;
      out.push({ name: `box-win-${name}-${boxAt}`, mount: near, act: last, end: { ...WIN, phase: "box" }, box: boxOf(true, 187, [["Finish", 150, 150], ["Speed", 27, 30], ["Accuracy", 10, 20]], "Solved in 41.2 s", shown), boxAt });
      out.push({ name: `box-loss-${name}-${boxAt}`, mount: { ...lost, left: 0 }, end: { ...LOSS, phase: "box" }, box: boxOf(false, 96, [["Moves closer", 90, 130], ["Early", 6, 10]], "3 of 7 rings on gold", shown), boxAt });
    }
  }
  const real = deal("tower", "easy") as PuzzleData & { solution: string };
  out.push(
    { name: "reveal-win", wait: 2500, mount: { puzzle: real, reveal: { answer: real.solution, correct: true, score: 187 } } },
    { name: "reveal-loss", wait: 2500, mount: { puzzle: expert.puzzle, reveal: { answer: encodeTowerMoves(expert.state["towerMoves"] as TowerMove[]), correct: false, score: 40 } } },
    { name: "intro", mount: { puzzle: real, intro: true } },
  );
  return out;
}
