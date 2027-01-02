import { tdLabel, type TenDropState } from "../../../src/lib/arcade/tenDrop";
import { tdLaneMap } from "../../../src/lib/arcade/tenDrop.renderer";
import type { Pt } from "../../staged-demos/lib";
import type { GuidePlay } from "../record";

/**
 * The tiles fall on one schedule whoever plays, so the run is planned by tile number. 23 is 3 + 7 + 9 + 4 (held), 19 is
 * 3 + 4 + 5 + 7, 21 is 10 × 2 + 1, and 44 is worked back from a ×2: 10 + 6 + 6 is 22, and the ×2 makes it. Each but the
 * first is the fewest tiles its deal needs (19 takes one more).
 */
export default (async (d, notes) => {
  const box = async (id: number): Promise<[number, number, number, number]> => {
    const g = await d.page.evaluate(() => {
      const region = document.querySelector("[data-game-region]")!;
      const o = region.getBoundingClientRect();
      const b = region.querySelector("[data-game-arena]")!.getBoundingClientRect();
      const strip = region.querySelector("[data-td-strip]")?.getBoundingClientRect();
      return { x: b.left, y: b.top, w: b.width, h: b.height, ox: o.left, oy: o.top, top: strip ? Math.max(0, strip.bottom - b.top) : 0 };
    });
    const tile = (await d.state<TenDropState>()).tiles.find((t) => t.id === id)!;
    const map = tdLaneMap({ width: g.w, height: g.h }, g.top);
    return [g.x + (tile.col * g.w) / 4, g.y + map.y(tile.y / 256), g.w / 4, map.tileH];
  };
  const at = async (id: number): Promise<Pt> => {
    const [x, y, w, h] = await box(id);
    return [x + w / 2, y + h / 2];
  };
  const does = new Map<number, () => Promise<void>>();
  const tap = (from: number, id: number, says: string, ticks = 5) => {
    does.set(from, async () => {
      const tile = (await d.state<TenDropState>()).tiles.find((t) => t.id === id);
      if (!tile || tdLabel(tile.tile) !== says) throw new Error(`tile ${id} is ${tile ? tdLabel(tile.tile) : "gone"}, not ${says}`);
      await d.press(await at(id));
    });
    does.set(from + ticks, () => d.release());
  };
  tap(480, 9, "3");
  tap(535, 11, "7");
  tap(590, 12, "9");
  tap(704, 15, "4", 78);
  tap(820, 16, "3");
  tap(845, 23, "4");
  tap(870, 24, "5");
  tap(915, 26, "7");
  tap(960, 19, "10");
  tap(985, 21, "×2");
  tap(1012, 17, "1");
  tap(1120, 27, "10");
  tap(1160, 31, "6");
  tap(1200, 33, "6");
  tap(1255, 35, "×2");
  const to = (tick: number) => d.follow(does, tick);
  const is = async (cleared: number, total: number) => {
    const s = await d.state<TenDropState>();
    if (s.cleared !== cleared || s.total !== total) throw new Error(`tick ${s.tick}: ${s.cleared} made and ${s.total}, not ${cleared} and ${total}`);
  };
  await to(432);
  await d.clip("control", () => to(662));
  await is(0, 19);
  await d.clip("hold", () => to(812));
  await is(1, 0);
  await to(940);
  await is(2, 0);
  await d.clip("goal", () => to(1075));
  await is(3, 0);
  await to(1100);
  const o = (await d.page.locator("[data-game-region]").last().boundingBox())!;
  const note = async (id: number) => (([x, y, w, h]) => [x - o.x, y - o.y, w, h].map(Math.round))(await box(id));
  await d.clip("back", async () => {
    await to(1246);
    await is(3, 22);
    notes.double = await note(35);
    await to(1345);
  });
  await is(4, 0);
}) satisfies GuidePlay;
