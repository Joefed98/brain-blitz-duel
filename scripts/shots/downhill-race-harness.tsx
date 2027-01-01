/** The page behind scripts/shots/downhill-race-frames.ts: Downhill's own two views, stepped through a run and drawn at the ticks asked for. */
import { drawDownhill } from "../../src/lib/arcade/downhill.renderer";
import { downhillGameFor, type DownhillState } from "../../src/lib/arcade/downhill";
import { DOWNHILL_FLAT_URL } from "../../src/lib/arcade/downhillFlat.data";
import { loadDownhillRaceFlat } from "../../src/lib/arcade/downhillRaceFlat.renderer";
import { flatSheet } from "../../src/lib/arcade/flatSheet";
import type { ArcadeInputEvent } from "../../src/lib/arcade/engine";
import type { Level } from "../../src/lib/levels/levels";
import { threeView } from "../../src/lib/three/games/downhill3d";

export interface RaceShot {
  level: Level;
  seed: number;
  parAt: number[];
  events: ArcadeInputEvent[];
  ticks: number[];
  w: number;
  h: number;
  flat: boolean;
}
(window as unknown as { shoot: (o: RaceShot) => Promise<string[]> }).shoot = async (o) => {
  const game = downhillGameFor(o.level, 5, o.parAt), by = new Map(o.events.map((e) => [e.t, e])), out: string[] = [];
  let s: DownhillState = game.init(o.seed);
  const canvas = document.createElement("canvas");
  canvas.style.cssText = `width:${o.w}px;height:${o.h}px;display:block`;
  document.body.replaceChildren(canvas);
  await threeView.preload?.();
  const view = o.flat ? null : await threeView.create(canvas, s, () => undefined);
  if (!o.flat && !view) throw new Error("no 3D here");
  if (o.flat) {
    loadDownhillRaceFlat();
    while (!(["race", "land", "sky"] as const).every((k) => flatSheet(DOWNHILL_FLAT_URL[k]))) await new Promise((r) => setTimeout(r, 50));
  }
  const size = { width: o.w, height: o.h }, last = o.ticks[o.ticks.length - 1]!, ctx = o.flat ? canvas.getContext("2d")! : null;
  if (ctx) (canvas.width = o.w), (canvas.height = o.h);
  while (s.tick <= last && !s.ended) {
    const want = o.ticks.includes(s.tick), near = o.ticks.some((t) => s.tick <= t && s.tick > t - 160);
    if (want || near) {
      const now = (s.tick * 1000) / 60;
      if (ctx) {
        if (want || s.tick % 2 === 0) drawDownhill(ctx, s, size);
      } else if (want) {
        view!.draw(s, size, 1, now);
        // The snow in the air is drawn a few times on the way, so its puffs are where a phone would have them.
      } else if (s.tick % 4 === 0) view!.draw(s, { width: 24, height: 48 }, 1, now);
      if (want) out.push(canvas.toDataURL("image/jpeg", 0.92));
    }
    s = game.step(s, by.get(s.tick + 1) ?? null);
  }
  view?.dispose();
  return out;
};
document.body.dataset["ready"] = "1";
