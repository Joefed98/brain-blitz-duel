import { minesViewGeo } from "../../../src/lib/arcade/minesweeperView";
import type { Play } from "../lib";

/** Squares by row and column from 0. The 1s under the covered block prove the mine at (6, 7) and the safe square beside it. */
export default (async (d) => {
  const slot = await d.page.evaluate(() => {
    const el = document.querySelector("[data-game-region] [data-arena-slot]") as HTMLElement;
    return { w: el.clientWidth, h: el.clientHeight };
  });
  const g = minesViewGeo((d.puzzle as { minesRev: number }).minesRev, slot.w, slot.h, false);
  const at = (r: number, c: number) => d.world(g.boardX + (c + 0.5) * g.cellW, g.boardY + (r + 0.5) * g.cellH);
  const box = async (r: number, c: number) => {
    const [x, y] = await d.world(g.boardX + c * g.cellW, g.boardY + r * g.cellH);
    const [right, foot] = await d.world(g.boardX + (c + 1) * g.cellW, g.boardY + (r + 1) * g.cellH);
    return { box: [x, y, right - x, foot - y] as [number, number, number, number] };
  };
  await d.clip("Tap a safe square to open it", async () => {
    await d.wait(400);
    await d.light("pulse", [await box(7, 8), await box(6, 7)], 1500);
    await d.wait(1650);
    await d.light("pulse", [await box(7, 7), await box(6, 7)], 1300);
    await d.wait(1500);
    await d.tap(await at(6, 6), { after: 1500 });
  });
  await d.clip("Hold to flag a mine", async () => {
    await d.wait(500);
    await d.tap(await at(6, 7), { hold: 800, after: 1600 });
  });
  await d.clip("Mine flagged? Tap the number", async () => {
    await d.wait(800);
    await d.tap(await at(5, 8), { after: 2200 });
  });
  await d.clip("A mine costs points, play on", async () => {
    await d.wait(700);
    await d.tap(await at(7, 4), { after: 2400 });
  });
}) satisfies Play;
