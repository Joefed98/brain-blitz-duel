import type { Locator } from "playwright";
import type { Driver } from "../../../../scripts/staged-demos/lib";

export type Box = [number, number, number, number];
const TOP = 52;
const r1 = (v: number) => Math.round(v * 10) / 10;

/** A box of an arcade world, in px of the play region (the arena stands still, so its place is read once). */
const arenas = new WeakMap<Driver, { x: number; y: number; kx: number; ky: number }>();
export async function worldBox(d: Driver, x: number, y: number, w: number, h: number): Promise<Box> {
  let a = arenas.get(d);
  if (!a) {
    const [x0, y0] = await d.world(0, 0);
    const [x1, y1] = await d.world(100, 100);
    arenas.set(d, (a = { x: x0, y: y0 - TOP, kx: (x1 - x0) / 100, ky: (y1 - y0) / 100 }));
  }
  return [r1(a.x + x * a.kx), r1(a.y + y * a.ky), r1(w * a.kx), r1(h * a.ky)];
}
/** A box round elements on the page, in px of the play region. */
export async function pageBox(d: Driver, targets: (string | Locator)[], pad = 0): Promise<Box> {
  const o = (await d.page.locator("[data-game-region]").last().boundingBox())!;
  const boxes = await Promise.all(targets.map((t) => (typeof t === "string" ? d.page.locator(`[data-game-region] ${t}`).filter({ visible: true }).first() : t).boundingBox()));
  const x = Math.min(...boxes.map((b) => b!.x)) - o.x - pad;
  const y = Math.min(...boxes.map((b) => b!.y)) - o.y - pad;
  return [r1(x), r1(y), r1(Math.max(...boxes.map((b) => b!.x + b!.width)) - o.x + pad - x), r1(Math.max(...boxes.map((b) => b!.y + b!.height)) - o.y + pad - y)];
}
/** ms of a clip that started on tick `from`, at tick `t`. */
export const msAt = (t: number, from: number): number => Math.round(((t - from) * 1000) / 60);
