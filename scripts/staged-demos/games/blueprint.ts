import type { Play, Pt } from "../lib";
import { blueLayout, bluePick, bluePoint } from "../../../src/components/puzzles/pattern/looks/blueprintLook";
import { slideFinger } from "./unblock";

/** The goal is [1,0,1,3, 0,0,3,0, 0,0,0,0, 1,0,0,1]; column 14 is the planned miss (only the top view is wrong). */
export default (async (d) => {
  const board = (await d.page.locator("[data-game-region] [data-blu-board]").boundingBox())!;
  const X = blueLayout(d.puzzle.n, d.puzzle.hm, 3, board.width, board.height);
  const heights = Array<number>(16).fill(0);
  let turn = 0;
  const add = async (c: number, after: number) => {
    const p = bluePoint(X, turn, Math.floor(c / 4) + 0.5, (c % 4) + 0.5, heights[c]!);
    if (bluePick(X, turn, heights, p[0], p[1]) !== c) throw new Error(`column ${c} is hidden`);
    heights[c]!++;
    await d.tap([board.x + p[0], board.y + p[1]], { hold: 90, after });
  };
  const swipe = async (by: 1 | -1, ms: number, after: number) => {
    const y = board.y + X.cy, mid = board.x + board.width / 2;
    await slideFinger(d, [mid - by * 75, y], [mid + by * 75, y] as Pt, ms, { hold: 120, end: 120, after });
    turn += by;
  };
  await d.clip("Tap a square to add a cube", async () => {
    await d.wait(700);
    await add(6, 900);
    await add(6, 900);
    await add(6, 1100);
  });
  await d.clip("Light one shadow to follow it", async () => {
    await d.wait(500);
    await d.tap(`[data-blu-lamp-btn="Front"]`, { hold: 110, after: 1400 });
    await add(0, 1500);
  });
  await d.clip("Swipe to see the other sides", async () => {
    await d.wait(500);
    await swipe(1, 700, 900);
    await add(3, 1300);
  });
  await add(3, 500);
  await add(3, 500);
  await add(2, 500);
  await swipe(-1, 300, 700);
  await add(15, 500);
  await add(14, 600);
  await d.clip("Check shows what is wrong", async () => {
    await d.wait(700);
    await d.tap("[data-blu-check]", { hold: 110, after: 2700 });
  });
  await d.clip("Match them all to finish", async () => {
    await d.wait(200);
    await d.tap("[data-blu-remove]", { hold: 110, after: 900 });
    await add(12, 900);
    await d.tap("[data-blu-check]", { hold: 110, after: 2400 });
  });
}) satisfies Play;
