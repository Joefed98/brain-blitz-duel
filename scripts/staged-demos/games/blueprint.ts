import type { Play, Pt } from "../lib";
import { blueLayout, bluePick, bluePoint } from "../../../src/components/puzzles/pattern/looks/blueprintLook";
import { slideFinger } from "./unblock";

/** The fewest cubes for the example's shadows (14), and the two spare ones the demo builds first and then takes off. */
const PAR = [1, 1, 1, 3, 1, 0, 2, 0, 0, 0, 0, 0, 3, 0, 1, 1];
const SPARE = [0, 15];

export default (async (d) => {
  if (PAR.reduce((a, b) => a + b, 0) !== d.puzzle.par) throw new Error("the example's shadows changed");
  const board = (await d.page.locator("[data-game-region] [data-blu-board]").boundingBox())!;
  const X = blueLayout(d.puzzle.n, d.puzzle.hm, 3, board.width, board.height);
  const heights = Array<number>(16).fill(0);
  let turn = 0;
  const spot = (c: number, at = turn): Pt | null => {
    const p = bluePoint(X, at, Math.floor(c / 4) + 0.5, (c % 4) + 0.5, heights[c]!);
    return bluePick(X, at, heights, p[0], p[1]) === c ? [board.x + p[0], board.y + p[1]] : null;
  };
  const swipe = async (by: 1 | -1, ms: number, after: number) => {
    const y = board.y + X.cy, mid = board.x + board.width / 2;
    await slideFinger(d, [mid - by * 75, y], [mid + by * 75, y] as Pt, ms, { hold: 120, end: 120, after });
    turn += by;
  };
  const tap = async (c: number, by: 1 | -1, after: number) => {
    const at = spot(c);
    if (!at) throw new Error(`column ${c} is hidden`);
    await d.tap(at, { hold: 90, after });
    heights[c]! += by;
  };
  await d.clip("Tap a square to add a cube", async () => {
    await d.wait(600);
    for (const c of [6, 6, 0]) await tap(c, 1, 700);
  });
  await d.clip("Light one shadow to follow it", async () => {
    await d.wait(400);
    await d.tap(`[data-blu-lamp-btn="Front"]`, { hold: 110, after: 1100 });
    await tap(12, 1, 1100);
  });
  await d.clip("Swipe to see the other sides", async () => {
    await d.wait(300);
    await swipe(1, 700, 800);
    await tap(3, 1, 900);
  });
  // The rest go down between clips, but for the last one the shadows need.
  const goal = PAR.map((h, c) => (c === 1 ? 0 : h + (SPARE.includes(c) ? 1 : 0)));
  for (let guard = 0; goal.some((h, c) => heights[c]! < h); guard++) {
    if (guard > 60) throw new Error("a column stays hidden");
    const next = goal.findIndex((h, c) => heights[c]! < h && spot(c));
    if (next >= 0) await tap(next, 1, 220);
    else await swipe(1, 300, 500);
  }
  const sees = (at: number) => [1, ...SPARE].every((c) => spot(c, at));
  for (let k = 0; !sees(turn); k++) {
    if (k > 3) throw new Error("no side shows all three columns");
    await swipe(1, 300, 500);
  }
  await d.clip("Every shadow matched: it is kept", async () => {
    await d.wait(500);
    await tap(1, 1, 2300);
  });
  await d.clip("Take cubes off, down to par", async () => {
    await d.wait(300);
    await d.tap("[data-blu-remove]", { hold: 110, after: 700 });
    for (const c of SPARE) await tap(c, -1, 1000);
    await d.wait(1600);
  });
}) satisfies Play;
