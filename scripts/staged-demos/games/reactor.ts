import { rcDoubling, RC_KEY_COOL, RC_KEY_RODS, RC_KEY_STEAM, RC_KEY_VENT, type RcState } from "../../../src/lib/arcade/reactor";
import { reactor2Layout } from "../../../src/lib/arcade/reactor2.renderer";
import type { Play, Pt } from "../lib";

/** The example's alarms come at 360 (heat), 1010 (pressure) and 1709 (power), its first Peak at 900, and its demand moves up at 1699. */
export default (async (d) => {
  const box = (await d.page.locator("[data-game-region] [data-game-arena]").boundingBox())!;
  const L = reactor2Layout(Math.round(box.width), Math.round(box.height), 4);
  const on = (x: number, y: number): Pt => [box.x + x * L.k, box.y + y * L.k];
  const till = async (t: number) => {
    const now = await d.tick();
    if (t - now > 6) await d.step(t - now - 4);
    while ((await d.tick()) < t) await d.step();
  };
  /** Holds a key from `from` until `to`. */
  const hold = async (key: number, from: number, to: number) => {
    const k = L.keys.find((q) => q.key === key)!;
    await till(from);
    await d.press(on(k.x + k.w / 2, k.y + k.h / 2));
    await till(to);
    await d.release();
  };
  /** Taps the alarm's steps, the gold one each time, `gap` ticks apart. */
  const steps = async (gap: number) => {
    const w = (L.panel.w - 24 - 3 * 6) / 4;
    for (let i = 0; i < 4; i++) {
      const s = await d.state<RcState>();
      if (s.alarm < 0 || s.done !== i) d.log(`off the plan at ${s.tick}: step ${i}, done ${s.done}`);
      await d.press(on(L.panel.x + 12 + i * (w + 6) + w / 2, L.panel.y + 41 + 24));
      await d.step(Math.min(7, gap - 2));
      await d.release();
      await d.step(gap - Math.min(7, gap - 2));
    }
  };
  await hold(RC_KEY_COOL, 62, 98);
  await hold(RC_KEY_VENT, 100, 194);
  await till(196);
  await d.clip("Hold Rods to raise power", async () => {
    await hold(RC_KEY_RODS, 224, 326);
    await till(356);
  });
  await till(358);
  await d.clip("Alarm: tap the gold step", async () => {
    await till(410);
    await steps(32);
    await till(590);
  }, { place: 4 });
  await hold(RC_KEY_COOL, 592, 646);
  await hold(RC_KEY_VENT, 648, 706);
  await hold(RC_KEY_STEAM, 708, 774);
  await till(776);
  await d.clip("Peak: gold stripe doubles it", async () => {
    await hold(RC_KEY_RODS, 832, 932);
    await till(1006);
  }, { place: 5 });
  if (!rcDoubling(await d.state<RcState>())) d.log("the Peak never doubled");
  await till(1024);
  await steps(4);
  await hold(RC_KEY_VENT, 1044, 1066);
  await till(1230);
  await d.clip("Keep all three in range", async () => {
    await hold(RC_KEY_COOL, 1262, 1332);
    await hold(RC_KEY_VENT, 1364, 1456);
    await till(1500);
  }, { place: 2 });
  await hold(RC_KEY_RODS, 1504, 1560);
  await hold(RC_KEY_COOL, 1562, 1614);
  await hold(RC_KEY_VENT, 1616, 1660);
  await hold(RC_KEY_RODS, 1662, 1700);
  await till(1712);
  await steps(4);
  await till(1732);
  await d.clip("Hold Steam to meet demand", async () => {
    await hold(RC_KEY_STEAM, 1766, 1894);
    await till(1940);
  }, { place: 3 });
}) satisfies Play;
