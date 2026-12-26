import { replayVials, type VialRules } from "../../../src/lib/duel/agreed/vials";
import { encodeTubeLog, type TubeMove, type TubeState } from "../../../src/lib/duel/tubes";
import type { PuzzleData } from "../../../src/lib/duel/types";
import { LEVELS, LOSS, WIN, boxOf, deal, type Scene } from "../looks-logic-c-scenes";

/** Colours by their first letter (n = brown, k = pink, w = pearl). */
const COLOURS = "rbgpkonytw";
const flasks = (text: string): number[][] => text.split("/").map((f) => [...f.trim()].map((c) => COLOURS.indexOf(c)));
const m = (from: number, to: number): TubeMove => ({ from, to });
const pairs = (n: number, a: TubeMove, b: TubeMove): TubeMove[] => Array.from({ length: n }, () => [a, b]).flat();

interface Board {
  puzzle: PuzzleData;
  state: Record<string, unknown>;
}

/** A deal and the pours on it; `shows` is the signed sheet's board the pours must reach. */
function board(start: string, moves: TubeMove[], par: number, rules: VialRules, shows: string): Board {
  const tubes = flasks(start);
  const got = replayVials(tubes as TubeState, rules, moves, null);
  if (got.moves !== moves.length || JSON.stringify(got.tubes) !== JSON.stringify(flasks(shows))) throw new Error(`tubes scene: ${got.moves} of ${moves.length} pours, ${JSON.stringify(got.tubes)}`);
  return {
    puzzle: { type: "tubes", tubes, minMoves: par, par, solution: "", depthRev: 1, tubesRev: 4, pourLimit: par + 6, timeLimitMs: 90_000, ...rules } as unknown as PuzzleData,
    state: { tubeMoves: moves },
  };
}

const EASY: VialRules = { vial: { flask: 1, uses: 2 } };
const EXPERT: VialRules = { vial: { flask: 2, uses: 1 }, only: { flask: 4, colour: 6 } };

export function tubesScenes(): Scene[] {
  const easy = board("bgbb/gy/gry/rbrr/gy/y", [m(1, 5), m(2, 5), m(4, 5), m(4, 1)], 10, EASY, "bgbb/gg/gr/rbrr//yyyy");
  const expert = board(
    "ppppy/kptt/yyy/ttkkk/nnnnn/ggggg/bbbpg/yynro/orrrrr/kwwooo/oktwww/wtbbb",
    [m(0, 2), m(9, 7), ...pairs(7, m(7, 9), m(9, 7))],
    35,
    EXPERT,
    "pppp/kptt/yyyy/ttkkk/nnnnn/ggggg/bbbpg/yynroo/orrrrr/kwwoo/oktwww/wtbbb",
  );
  const nearEasy = board("bbbb//ggg/rrrr/g/yyyy", [m(4, 1), m(1, 4), m(4, 1), ...pairs(3, m(5, 4), m(4, 5))], 10, EASY, "bbbb/g/ggg/rrrr//yyyy");
  const nearExpert = board(
    "pppppp/rrrrrr//tttttt/nnnnnn/gggggg/bbbbbb/yyyyyy/ooooo/kkkkkk/o/wwwwww",
    [m(10, 2), ...pairs(16, m(11, 10), m(10, 11)), m(2, 10)],
    35,
    EXPERT,
    "pppppp/rrrrrr//tttttt/nnnnnn/gggggg/bbbbbb/yyyyyy/ooooo/kkkkkk/o/wwwwww",
  );
  const lossEasy = board("b//grrr/rbbb/ggg/yyyy", [m(4, 1), m(1, 4), m(4, 1), ...pairs(2, m(5, 4), m(4, 5))], 10, EASY, "b/ggg/grrr/rbbb//yyyy");
  const lossExpert = board(
    "pppppp/rrrrrr/yyy/ttkkkk/nnnnnn/gggggg/bbbbbb/yy/oooy/kwwoo/oktwww/wttt",
    [m(8, 2)],
    35,
    EXPERT,
    "pppppp/rrrrrr/yyyy/ttkkkk/nnnnnn/gggggg/bbbbbb/yy/ooo/kwwoo/oktwww/wttt",
  );
  const out: Scene[] = [
    { name: "easy", mount: easy },
    { name: "expert", mount: expert },
    { name: "held", mount: { ...easy, state: { ...easy.state, tubeLifted: 0 } } },
    ...LEVELS.map((level): Scene => ({ name: `deal-${level}`, mount: { puzzle: deal("tubes", level) } })),
    { name: "deal-old", mount: { puzzle: { type: "tubes", tubes: [[0, 1, 2, 3, 0], [1, 2, 3, 0, 1], [2, 3, 0, 1, 2], [3, 0, 1, 2, 3], [], []], timeLimitMs: 90_000 } as unknown as PuzzleData } },
    { name: "deal-hidden", mount: { puzzle: { type: "tubes", tubes: [[0, 1, 2, 3, 0], [1, 2, 3, 0, 1], [2, 3, 0, 1, 2], [3, 0, 1, 2, 3], [], []], hidden: true, tubesRev: 3, pourLimit: 20, timeLimitMs: 90_000 } as unknown as PuzzleData } },
    { name: "stuck", mount: { ...easy, puzzle: { ...easy.puzzle, pourLimit: 4 } as unknown as PuzzleData } },
  ];
  for (const [name, near, from, to, lost, colours] of [["easy", nearEasy, 1, 2, lossEasy, 1], ["expert", nearExpert, 8, 10, lossExpert, 6]] as const) {
    const last: NonNullable<Scene["act"]> = async (page) => {
      await page.locator(`[data-game-stage] .logic-potions > button`).nth(from).click();
      await page.locator(`[data-game-stage] .logic-potions > button`).nth(to).click();
      await page.waitForTimeout(900);
    };
    const parts = [["Rack sorted", 150, 150], ["Speed", 28, 30], ["Par pours", 15, 20]] as [string, number, number][];
    for (const t of [250, 1000, 1700, 3800]) out.push({ name: `win-${name}-${t}`, mount: near, act: last, end: { ...WIN, ms: 3800 }, at: t });
    for (const t of [700, 3500]) out.push({ name: `loss-${name}-${t}`, mount: { ...lost, left: 0 }, end: { ...LOSS, ms: 3500 }, at: t });
    for (const boxAt of [60, 900, 3000]) {
      const shown = boxAt === 60 ? 0 : boxAt === 900 ? 0.69 : 1;
      out.push({ name: `box-win-${name}-${boxAt}`, mount: near, act: last, end: { ...WIN, phase: "box" }, box: boxOf(true, 193, parts, name === "easy" ? "Four colours in 10 pours." : "Ten colours in 35 pours.", shown), boxAt });
      out.push({ name: `box-loss-${name}-${boxAt}`, mount: { ...lost, left: 0 }, end: { ...LOSS, phase: "box" }, box: boxOf(false, 74, [["Flasks sorted", colours * 11, 65], ["Colours apart", 63, 65]], `${colours} of ${name === "easy" ? 4 : 10} flasks sorted.`, shown), boxAt });
    }
  }
  const real = deal("tubes", "easy") as PuzzleData & { solution: string };
  out.push(
    { name: "reveal-win", wait: 2500, mount: { puzzle: real, reveal: { answer: real.solution, correct: true, score: 187 } } },
    { name: "reveal-loss", wait: 2500, mount: { puzzle: expert.puzzle, reveal: { answer: encodeTubeLog(expert.state["tubeMoves"] as TubeMove[]), correct: false, score: 40 } } },
    { name: "intro", mount: { puzzle: real, intro: true } },
  );
  return out;
}
