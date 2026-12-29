import { rcRate, RC_KEY_COOL, RC_KEY_RODS, RC_KEY_STEAM, RC_KEY_VENT, type RcState } from "../../../src/lib/arcade/reactor";
import { reactor2Layout } from "../../../src/lib/arcade/reactor2.renderer";
import type { Play, Pt } from "../lib";

/**
 * reactorRev 3's example: the turbine goes live at 480, the alarms come at 360 (heat) and 1078 (power), and the first Peak
 * Demand (900 to 1500) pushes power up. The gold stripe and the cut come from a second go at the same round.
 */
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
      if (s.alarm < 0 || s.done !== i) throw new Error(`off the plan at ${s.tick}: step ${i}, done ${s.done}`);
      await d.press(on(L.panel.x + 12 + i * (w + 6) + w / 2, L.panel.y + 41 + 24));
      await d.step(Math.min(7, gap - 2));
      await d.release();
      await d.step(gap - Math.min(7, gap - 2));
    }
  };
  const check = async (what: string, is: (s: RcState) => boolean) => {
    const s = await d.state<RcState>();
    if (!is(s)) throw new Error(`the clip does not show ${what} (tick ${s.tick}: ${s.v.join(" ")}, ×${rcRate(s)}, cut ${s.cut})`);
  };
  await hold(RC_KEY_COOL, 40, 96);
  await hold(RC_KEY_VENT, 98, 178);
  await till(180);
  await d.clip("Hold Rods to raise power", async () => {
    await hold(RC_KEY_RODS, 214, 330);
    await till(350);
  }, { place: 1 });
  await till(356);
  await d.clip("Alarm: tap the gold step", async () => {
    await till(390);
    await steps(16);
    await till(476);
  }, { place: 6 });
  await check("the alarm cleared", (s) => s.alarm < 0 && s.outcome[0] === 1);
  await till(482);
  await d.clip("Keep all three in range", async () => {
    await hold(RC_KEY_COOL, 494, 574);
    await hold(RC_KEY_VENT, 590, 630);
    await till(638);
  }, { place: 4 });
  await hold(RC_KEY_RODS, 640, 704);
  await d.clip("Steam spins it, but costs pressure", async () => {
    await hold(RC_KEY_STEAM, 720, 788);
    await till(806);
  }, { place: 5 });
  await hold(RC_KEY_COOL, 808, 862);
  await hold(RC_KEY_VENT, 864, 878);
  await d.clip("Peak Demand: gold pays four times", async () => {
    await hold(RC_KEY_RODS, 880, 982);
    await till(1070);
  }, { place: 7 });
  await check("the gold at four times", (s) => rcRate(s) === 4);
  await d.open();
  await till(20);
  await d.clip("The gold stripe pays double", async () => {
    await hold(RC_KEY_RODS, 56, 136);
    await till(188);
  }, { place: 2 });
  await check("the gold at double", (s) => rcRate(s) === 2);
  await d.clip("Over the red line: output cuts out", async () => {
    await hold(RC_KEY_RODS, 214, 276);
    await till(350);
  }, { place: 3 });
  await check("the cut", (s) => s.cuts === 1);
}) satisfies Play;
