/**
 * Tenfall beside its signed pictures, by real play: the deal's own proved route (src/lib/duel/tenDropRoute.ts) tapped tile
 * by tile. The win makes every target; the loss stops one short and lets the clock run out; mid-play makes four, then
 * holds a tile of the fifth.
 */
import { tenDropInit } from "../../../src/lib/arcade/tenDrop";
import { tdLaneMap } from "../../../src/lib/arcade/tenDrop.renderer";
import { tenStagesOf } from "../../../src/lib/duel/tenDrop";
import { tdRoute } from "../../../src/lib/duel/tenDropRoute";
import type { TenDropPuzzleData } from "../../../src/lib/duel/types";

import type { DriverCtx } from "../driver";
import type { Recipe, Recipes } from "./recipe";
import { cssOnTheHeldClock, letItEnd, letTimeCatchUp, stageDeal } from "./stageDeal";

const BOARD = "[data-game-stage] [data-play-area]";
type Probe = { __arcadeProbe?: (s: object, over: boolean) => void; __tdOver?: boolean; __tdLeft?: number };
type Page = DriverCtx["page"];

const routeOf = async (page: Page) => {
  const p = await stageDeal<TenDropPuzzleData>(page, BOARD);
  const stages = tenStagesOf(p)!;
  return tdRoute(tenDropInit(p.seed, p.tenRev, stages).plan, stages)!.taps;
};

/** Taps each tile where it is drawn, from the sim's own state, at the route's tick; the last one can stay held. */
async function follow(page: Page, taps: { tile: number; tick: number }[], hold: boolean): Promise<void> {
  const box = (await page.locator(BOARD).first().boundingBox())!;
  const strip = (await page.locator(".tdl-strip").first().boundingBox())!;
  const map = tdLaneMap(box, Math.max(0, strip.y + strip.height - box.y));
  const lane = { x: box.x, w: box.width, top: box.y + map.y(0) + map.tileH / 2, per: (map.y(100) - map.y(0)) / 100 };
  await page.evaluate(
    ({ taps, hold, lane, selector }) => {
      const w = window as unknown as Probe;
      const board = document.querySelector(selector)!;
      let next = 0;
      w.__tdLeft = taps.length;
      w.__arcadeProbe = (state, over) => {
        const s = state as { tick: number; tiles: { id: number; col: number; y: number }[] };
        w.__tdOver = over;
        const tap = taps[next];
        const at = tap && s.tick >= tap.tick ? s.tiles.find((t) => t.id === tap.tile) : undefined;
        if (!at) return;
        const init = { clientX: lane.x + ((at.col + 0.5) * lane.w) / 4, clientY: lane.top + (at.y / 256) * lane.per, pointerId: 1, bubbles: true };
        board.dispatchEvent(new PointerEvent("pointerdown", init));
        if (++next < taps.length || !hold) board.dispatchEvent(new PointerEvent("pointerup", init));
        w.__tdLeft = taps.length - next;
      };
    },
    { taps, hold, lane, selector: BOARD },
  );
}

/** The whole round on its held clock, played on to its own end (never jumped), so all of it is graded. */
const run = (leave: number): Recipe => ({
  level: "medium",
  play: async ({ page }) => {
    const route = await routeOf(page);
    const taps = route.slice(0, route.length - leave).flat();
    await page.clock.pauseAt((await page.evaluate(() => Date.now())) + 400);
    await cssOnTheHeldClock(page);
    await letTimeCatchUp(page, (taps.at(-1)!.tick / 60) * 1000);
    await follow(page, taps, false);
    const over = () => page.evaluate(() => (window as unknown as Probe).__tdOver === true);
    for (let i = 0; i < 1000 && !(await over()); i++) await page.clock.runFor(100);
    await letItEnd(page);
  },
});

/** In real time: the tool takes the picture 1.5 s after the last tile is held. */
const mid = (level: "easy" | "expert"): Recipe => ({
  level,
  play: async ({ page }) => {
    const route = await routeOf(page);
    await follow(page, [...route.slice(0, 4).flat(), ...route[4]!.slice(0, 2)], true);
    await page.waitForFunction(() => (window as unknown as Probe).__tdLeft === 0, null, { timeout: 60_000 });
  },
});

const recipes: Recipes = { easy: mid("easy"), expert: mid("expert"), win: run(0), "loss-clock": run(1) };
export default recipes;
