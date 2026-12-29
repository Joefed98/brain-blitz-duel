import type { Play, Pt } from "../lib";
import { squareAt, topsyGeo, topsyPoint } from "../../../src/components/puzzles/pattern/looks/topsyPaint";
import { slideFinger } from "./unblock";

/** The first board: up and down roll all six, then its own route (L U R U R L), the wall turning on the third tilt. */
export default (async (d) => {
  const by = { U: [0, -1], D: [0, 1], L: [-1, 0], R: [1, 0] } as const;
  const space = (await d.page.locator("[data-game-region] [data-topsy-swipe]").boundingBox())!;
  const mid: Pt = [space.x + space.width / 2, space.y + space.height / 2];
  const swipe = async (dir: keyof typeof by, ms: number, after: number) => {
    const [x, y] = by[dir];
    await slideFinger(d, [mid[0] - x * 60, mid[1] - y * 60], [mid[0] + x * 60, mid[1] + y * 60], ms, { hold: ms > 200 ? 100 : 0, end: ms > 200 ? 120 : 0, after });
  };
  await d.clip("Swipe to roll every marble", async () => {
    await d.wait(600);
    await swipe("U", 350, 1000);
    await swipe("D", 350, 1100);
  });
  await d.tap(`[data-topsy-dock="reset"]`, { after: 700 });
  await d.clip("Same colour, it drops in", async () => {
    await d.wait(600);
    await swipe("L", 350, 1000);
    await swipe("U", 350, 1300);
  });
  await d.clip("This marble turns the wall", async () => {
    // The purple marble, ringed: its hole sets the wall off.
    const tray = (await d.page.locator("[data-game-region] [data-topsy-canvas]").boundingBox())!;
    const g = topsyGeo(tray.width);
    const mark = (cell: number) => {
      const [x, y] = topsyPoint(g, ...(squareAt(cell) as [number, number]), 0.3);
      return { box: [tray.x + x - g.cell * 0.55, tray.y + y - g.cell * 0.55, g.cell * 1.1, g.cell * 1.1] as [number, number, number, number] };
    };
    await d.light("pulse", [mark(70), mark(72)], 1300, { round: true, delay: 100 });
    await d.wait(1300);
    await swipe("R", 350, 2000);
  });
  await swipe("U", 80, 900);
  await d.clip("Get them all home", async () => {
    await d.wait(500);
    await swipe("R", 350, 900);
    await swipe("L", 350, 2300);
  });
}) satisfies Play;
