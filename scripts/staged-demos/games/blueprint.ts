import type { Play, Pt } from "../lib";
import { blueLayout, bluePick, bluePoint } from "../../../src/components/puzzles/pattern/looks/blueprintLook";
import { slideFinger } from "./unblock";

/** The fewest cubes for the example's shadows (14), and the two spare ones the demo builds first and then takes off. */
const PAR = [1, 1, 1, 3, 1, 0, 2, 0, 0, 0, 0, 0, 3, 0, 1, 1];
const SPARE = [0, 15];
/** The last cube the shadows need. */
const LAST = 4;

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
    turn = (turn + by + 4) % 4;
  };
  const add = async (c: number, after: number) => {
    const at = spot(c);
    if (!at) throw new Error(`column ${c} is hidden`);
    await d.tap(at, { hold: 90, after });
    heights[c]!++;
  };
  /** A flick down takes a stack's top cube off. */
  const take = async (c: number, after: number) => {
    const at = spot(c);
    if (!at) throw new Error(`column ${c} is hidden`);
    await slideFinger(d, [at[0], at[1]], [at[0], at[1] + 62], 260, { hold: 160, end: 60, after });
    heights[c]!--;
  };
  await d.clip("Tap a square to add a cube", async () => {
    await d.wait(600);
    for (const c of [6, 6, 0]) await add(c, 700);
  });
  await d.clip("Light one shadow to follow it", async () => {
    await d.wait(400);
    await d.tap(`[data-blu-lamp-btn="Front"]`, { hold: 110, after: 1100 });
    await add(12, 1100);
  });
  await d.clip("Swipe to see the other sides", async () => {
    await d.wait(300);
    await swipe(1, 700, 800);
    await add(3, 900);
  });
  // The rest go down between clips, but for the last one the shadows need.
  const goal = PAR.map((h, c) => (c === LAST ? 0 : h + (SPARE.includes(c) ? 1 : 0)));
  for (let guard = 0; goal.some((h, c) => heights[c]! < h); guard++) {
    if (guard > 60) throw new Error("a column stays hidden");
    const next = goal.findIndex((h, c) => heights[c]! < h && spot(c));
    if (next >= 0) await add(next, 220);
    else await swipe(1, 500, 1100);
  }
  // Each clip opens on the platform's front, so the round goes on from there.
  while (turn !== 0) await swipe(1, 500, 1100);
  await d.clip("Every shadow matched: it is kept", async () => {
    await d.wait(500);
    await add(LAST, 2300);
  });
  const said = await d.page.locator("[data-game-region]").innerText();
  if (!/Kept 16/.test(said)) throw new Error(`no match was kept: ${said.slice(0, 80)}`);
  await d.clip("Flick cubes off, down to par", async () => {
    await d.wait(300);
    for (const c of SPARE) await take(c, 1100);
    await d.wait(1600);
  });
}) satisfies Play;
