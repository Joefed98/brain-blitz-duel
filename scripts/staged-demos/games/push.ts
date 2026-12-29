import type { Play, Pt } from "../lib";
import { heaveLayout } from "../../../src/components/puzzles/pattern/looks/HeaveBoard";
import { slideFinger } from "./unblock";

/** The dealt five-crate room on pushRev 6: a tap walks to the square behind a crate, a swipe pushes it. */
export default (async (d) => {
  const by = { U: [0, -1], D: [0, 1], L: [-1, 0], R: [1, 0] } as const;
  type Dir = keyof typeof by;
  const { walls, pusher } = d.puzzle as { walls: number[]; pusher: number };
  const canvas = (await d.page.locator("[data-game-region] .hv-board canvas").boundingBox())!;
  const room = heaveLayout({ walls, cols: 9, square: false }, canvas.width, canvas.height);
  const at = (cell: number): Pt => [canvas.x + room.ox + ((cell % 9) + 0.5) * room.cw, canvas.y + room.oy + (Math.floor(cell / 9) + 0.5) * room.ch];
  let worker = pusher;
  const step = (cell: number, dir: Dir, n = 1) => cell + n * (by[dir][0] + 9 * by[dir][1]);
  /** Walks behind the crate on `cell` and pushes it `n` squares; `slow` for a clip. */
  const push = async (cell: number, dir: Dir, n = 1, slow = 0) => {
    const behind = step(cell, dir, -1);
    if (worker !== behind) await d.tap(at(behind), slow ? { hold: 90, after: 900 } : { hold: 40, after: 380 });
    for (let k = 0; k < n; k++) {
      const [x, y] = by[dir], mid = at(step(cell, dir, k - 1)), to: Pt = [mid[0] + x * 58, mid[1] + y * 58];
      if (slow) await slideFinger(d, mid, to, 220, { hold: 60, end: 60, after: k === n - 1 ? slow : 260 });
      else await slideFinger(d, mid, to, 48, { after: 170 });
    }
    worker = step(cell, dir, n - 1);
  };
  await d.clip("Tap to walk, swipe to push", async () => {
    await d.wait(700);
    await push(29, "L", 1, 900);
  });
  await push(21, "L");
  await push(20, "U");
  await push(11, "L");
  await d.clip("Gold holds the shutter open", async () => {
    await d.wait(600);
    await push(23, "L", 1, 1600);
  });
  await d.clip("Send crates through first", async () => {
    await d.wait(300);
    await push(28, "D", 3, 1200);
  });
  await push(57, "D");
  await push(66, "R", 3);
  await push(55, "D");
  await push(50, "L");
  await d.clip("Then bring the gold crate home", async () => {
    await d.wait(600);
    await push(22, "U", 1, 3400);
  });
}) satisfies Play;
