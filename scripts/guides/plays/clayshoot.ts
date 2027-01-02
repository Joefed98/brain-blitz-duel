import { CLAY_TALL_H, CLAY_W, clayGameFor, clayGravity, type ClayState } from "../../../src/lib/arcade/clayShoot";
import type { Pt } from "../../staged-demos/lib";
import type { GuidePlay } from "../record";

/** A single late in the round, one shell left, two marks up: the reload with a shell still in, then the pair. */
export default (async (d) => {
  const g = await d.page.evaluate(() => {
    const board = document.querySelector("[data-game-region] .pull-sky")!;
    const b = board.getBoundingClientRect();
    return { x: b.left, y: b.top, w: b.width, h: b.height, foot: board.closest("[data-arcade-play]")?.getBoundingClientRect().bottom ?? Infinity };
  });
  // The sky as the stage draws it (clayShoot.tsx, signedSky), as the demo's own script reads it.
  const k = Math.max(0.9, 1 - Math.max(0, g.y + g.h - (g.foot - 16)) / g.h);
  const sky = (x: number, y: number): Pt => [g.x + (g.w * (1 - k)) / 2 + (x / CLAY_W) * g.w * k, g.y + (y / CLAY_TALL_H) * g.h * k];
  const does = new Map<number, () => Promise<void>>();
  const shots: Record<number, number> = { 2642: 15, 2925: 16, 2967: 17 };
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
  const from = 2712;
  for (let i = 0; i <= 18; i++) {
    const p: Pt = [g.x + g.w / 2, g.y + g.h * 0.87 + (i / 18) * 78];
    does.set(from + i, () => (i ? d.move(p) : d.press(p)));
  }
  does.set(from + 19, () => d.release());
  await d.follow(does, 2604);
  await d.clip("plan", () => d.follow(does, 3030));
  const end = (await d.state()) as { status: number[]; shots: number; birdHits: number; sh: number };
  d.log({ hit: [15, 16, 17].map((i) => end.status[i]), shots: end.shots, birds: end.birdHits, shells: end.sh });
  if ([15, 16, 17].some((i) => end.status[i] !== 2) || end.birdHits || end.shots !== 3) throw new Error("a clay was lost");
}) satisfies GuidePlay;
