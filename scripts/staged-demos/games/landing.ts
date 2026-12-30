import { LL_FP, LL_H, LL_W, type LandingState } from "../../../src/lib/arcade/landing";
import { landingConflict } from "../../../src/lib/arcade/landingForecast";
import type { Play, Pt } from "../lib";

/** The first two flights on the left need the same strip at almost the same time. Send the one with fuel around. */
export default (async (d) => {
  const box = (await d.page.locator("[data-slot-touch]").last().boundingBox())!;
  const k = Math.min(box.width / LL_W, box.height / LL_H);
  const at = (x: number, y: number): Pt => [box.x + (box.width - LL_W * k) / 2 + x * k, box.y + (box.height - LL_H * k) / 2 + y * k];
  const plane = async (id: number) => {
    const p = (await d.state<LandingState>()).planes.find((q) => q.id === id);
    if (!p) throw new Error(`Flight ${id} is missing`);
    return at(p.x / LL_FP, p.y / LL_FP);
  };
  const actions = new Map<number, () => Promise<void>>();
  const touch = (tick: number, id: number, points: Pt[] = []) => {
    actions.set(tick, async () => d.press(await plane(id)));
    points.forEach(([x, y], i) => actions.set(tick + (i + 1) * 8, () => d.move(at(x, y))));
    actions.set(tick + (points.length + 1) * 8, () => d.release());
  };
  // Make each press and release once, even if the last display frame advanced two ticks.
  let sent = 0;
  const to = async (until: number) => {
    for (const [tick, act] of actions) {
      if (tick <= sent || tick > until) continue;
      await d.step(tick - (await d.tick()) - 1);
      await act();
      sent = tick;
    }
    await d.step(until - (await d.tick()));
  };
  touch(104, 0);
  touch(195, 0);
  touch(276, 1);
  touch(384, 1);
  touch(420, 2);
  touch(472, 2);
  touch(521, 1, [[110, 180], [80, 205], [65, 234], [70, 260]]);
  touch(682, 3);
  touch(778, 3);
  await d.clip("Tap a plane to preview its route", () => to(168));
  await d.clip("Tap again to send it in", () => to(363));
  await d.clip("Watch for crossing paths", async () => {
    await to(494);
    if (landingConflict(await d.state<LandingState>(), null)?.kind !== "touch") throw new Error("Direct flights should conflict here");
  });
  await d.clip("Drag a detour to avoid a crash", () => to(609));
  await d.clip("Let the low-fuel plane land first", () => to(739));
  await d.clip("Match each plane to its strip", () => to(1054));
  const s = await d.state<LandingState>();
  const order = s.landings.map((p) => p.id);
  d.log({ order, close: s.close, near: s.rec?.near });
  if (s.crash || s.close || order[0] !== 0 || order[1] !== 2 || !order.includes(1) || !order.includes(3)) throw new Error("Check the landing order and separation");
}) satisfies Play;
