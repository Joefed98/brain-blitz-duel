import { tdLaneMap } from "../../../src/lib/arcade/tenDrop.renderer";
import type { Play, Pt } from "../lib";

/**
 * The example's tiles fall on one schedule whoever plays, so the run is planned by tile number: +3 +7 +9 and a held +4
 * make 23, then +4 +5 ×2 come to 18 of 19, and +8 goes over.
 */
export default (async (d) => {
  const at = async (id: number): Promise<Pt> => {
    const g = await d.page.evaluate(() => {
      const region = document.querySelector("[data-game-region]")!;
      const box = region.querySelector("[data-game-arena]")!.getBoundingClientRect();
      const strip = region.querySelector("[data-td-strip]")?.getBoundingClientRect();
      return { x: box.left, y: box.top, w: box.width, h: box.height, top: strip ? Math.max(0, strip.bottom - box.top) : 0 };
    });
    const tile = (await d.state())["tiles"].find((t: { id: number }) => t.id === id) as { col: number; y: number };
    const map = tdLaneMap({ width: g.w, height: g.h }, g.top);
    return [g.x + ((tile.col + 0.5) * g.w) / 4, g.y + map.y(tile.y / 256) + map.tileH / 2];
  };
  const does = new Map<number, () => Promise<void>>();
  /** Taps a tile (or holds it for `ticks`) from sim tick `from`. */
  const tap = (from: number, id: number, ticks = 5) => {
    does.set(from, async () => d.press(await at(id)));
    does.set(from + ticks, () => d.release());
  };
  tap(480, 9);
  tap(535, 11);
  tap(590, 12);
  tap(704, 15, 78);
  tap(945, 23);
  tap(1005, 24);
  tap(1080, 28);
  tap(1236, 32, 40);
  tap(1370, 33);
  const to = (tick: number) => d.follow(does, tick);
  await to(432);
  await d.clip("Tap tiles to change your total", () => to(662));
  await d.clip("Hold to see where it lands", () => to(890));
  await d.clip("×2 saves you tiles", () => to(1160));
  await d.clip("Go over and you are back to 0", () => to(1430));
}) satisfies Play;
