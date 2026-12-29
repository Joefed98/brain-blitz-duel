import type { Play, Pt } from "../lib";
import { UT_LIFT, utToPx } from "../../../src/puzzles/untangleScene";
import { slideFinger } from "./unblock";

/** The example's own three moves (beads 0, 4 and 3 to their places) in one take, a carried bead riding above the thumb. */
export default (async (d) => {
  const at = `[data-game-region] [data-ut-board]`;
  const board = (await d.page.locator(at).boundingBox())!;
  const [bw, bh, pad] = (await d.page.locator(at).getAttribute("data-ut-layout"))!.split(",").map(Number) as [number, number, number];
  const spot = (q: readonly number[], lift = 0): Pt => {
    const [x, y] = utToPx({ bw, bh, pad }, q);
    return [board.x + x, board.y + y + lift];
  };
  const dots = (d.puzzle.dots as number[][]).map((q) => q.slice());
  const home = d.puzzle.home as number[][];
  const carry = async (k: number, to: readonly number[], ms: number, after: number) => {
    await slideFinger(d, spot(dots[k]!), spot(to, UT_LIFT), ms, { hold: 180, end: 200, after });
  };
  const solve = async (k: number, ms: number, after: number) => {
    await carry(k, home[k]!, ms, after);
    dots[k] = home[k]!;
  };
  await d.clip("Drag a bead, threads follow", async () => {
    await d.wait(800);
    await solve(0, 1500, 1200);
  });
  await d.clip("Steel beads can't move", async () => {
    await d.wait(500);
    const pin = dots[1]!;
    await slideFinger(d, spot(pin), [spot(pin)[0] + 46, spot(pin)[1] + 30], 600, { hold: 300, end: 200, after: 1000 });
  });
  await d.clip("Beads can't sit on beads", async () => {
    await d.wait(400);
    await carry(2, dots[6]!, 1300, 1700);
  });
  await d.clip("No crossings, you're done", async () => {
    await d.wait(400);
    await solve(4, 1100, 700);
    await solve(3, 1200, 2300);
  });
}) satisfies Play;
