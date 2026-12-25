import { CLAY_TALL_H, CLAY_W, clayGameFor, clayGravity, type ClayState } from "../../../src/lib/arcade/clayShoot";
import type { Play, Pt } from "../lib";

/** The example's clays and birds fly on one schedule; each shot is aimed at its clay on the tick it lands. */
export default (async (d) => {
  const g = await d.page.evaluate(() => {
    const board = document.querySelector("[data-game-region] .pull-sky")!;
    const b = board.getBoundingClientRect();
    return { x: b.left, y: b.top, w: b.width, h: b.height, foot: board.closest("[data-arcade-play]")?.getBoundingClientRect().bottom ?? Infinity };
  });
  // The sky as the stage draws it (clayShoot.tsx, signedSky): a little narrower where its foot runs past the screen's.
  const k = Math.max(0.9, 1 - Math.max(0, g.y + g.h - (g.foot - 16)) / g.h);
  const sky = (x: number, y: number): Pt => [g.x + (g.w * (1 - k)) / 2 + (x / CLAY_W) * g.w * k, g.y + (y / CLAY_TALL_H) * g.h * k];

  const does = new Map<number, () => Promise<void>>();
  const shoot = (shots: Record<number, number>) => {
    const game = clayGameFor(d.puzzle.clayRev, null);
    let s = game.init(d.puzzle.seed) as ClayState;
    while (s.tick < 3000) {
      const t = s.tick + 1;
      const i = shots[t];
      if (i !== undefined) {
        const aim = sky((s.x[i]! + s.schedule.vx[i]!) / 256, (s.y[i]! + s.vy[i]! + clayGravity(s)) / 256);
        does.set(t, () => d.press(aim));
        does.set(t + 5, () => d.release());
      }
      s = game.step(s, null) as ClayState;
    }
  };
  /** The finger goes down the gun over `ticks`; the reload counts from 16 px down. */
  const reload = (from: number, ticks = 18) => {
    for (let i = 0; i <= ticks; i++) {
      const p: Pt = [g.x + g.w / 2, g.y + g.h * 0.87 + (i / ticks) * 78];
      does.set(from + i, () => (i ? d.move(p) : d.press(p)));
    }
    does.set(from + ticks + 1, () => d.release());
  };
  shoot({ 119: 0, 344: 1, 611: 2, 645: 3, 2921: 16, 2967: 17 });
  reload(446);
  reload(760);
  const to = (tick: number) => d.follow(does, tick);

  await to(62);
  await d.clip("Tap a clay to shoot it", () => to(392));
  await d.clip("Swipe down to reload", () => to(540));
  await d.clip("Two marks, two clays", () => to(745));
  await to(2834);
  await d.clip("Never hit a bird", () => to(3055));
  const s = (await d.state()) as { status: number[]; shots: number; birdHits: number };
  const hit = [0, 1, 2, 3, 16, 17].map((i) => s.status[i]);
  d.log({ hit, shots: s.shots, birds: s.birdHits });
  if (hit.some((v) => v !== 2) || s.birdHits) throw new Error("clayshoot: a clay was lost or a bird hit, record again");
}) satisfies Play;
