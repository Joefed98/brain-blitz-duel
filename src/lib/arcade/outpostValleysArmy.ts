/**
 * Outpost's models for outpostRev 3 (2 January 2027), as numbers (display only), beside the signed army's (outpostArmy.ts):
 * the Lance, the Arc, the Flame, the Tar and the Radar with their two upgrades each, and the medics' van. The Bolt, the
 * Frost, the Mortar and the other raiders keep their painted pictures (outpostPaint.ts). Same units and camera.
 */
import { gun } from "./outpostArmy";
import { ball, bar, box, turned, type Solid } from "./outpostSolid";

/* design-lint-ignore-start: game art */
const IRON = "#3C444A";
const BLACK = "#24282C";
const CAMO = "#6A6C44";
const all = (...s: Solid[]): Solid => s.flat();
const sides = (f: (k: 1 | -1) => Solid): Solid => all(f(1), f(-1));
const near = (a: readonly number[], b: readonly number[]) => Math.abs(a[0]! - b[0]!) + Math.abs(a[1]! - b[1]!) + Math.abs(a[2]! - b[2]!) < 30;
const repaint = (s: Solid, from: [number, number, number][], to: [number, number, number]): Solid => s.map((f) => (from.some((c) => near(f.col, c)) ? { ...f, col: to } : f));
const foot = (): Solid => box(-1, 0, 11, 17, 21, 6, CAMO, 1, 1, 1);

const lance = (path: number): Solid => {
  const s = repaint(gun(0, 1), [[233, 169, 28]], [206, 216, 232]), long = (k: number, z = 0): Solid => turned(all(bar([30, k, 21 + z], [44, k, 21 + z], 3.2, "#7C8698", 8), bar([42, k, 21 + z], [47, k, 21 + z], 4, "#3FD3FF", 8, 4, undefined, 2)), { up: 0.2, at: [4, 0, 20] });
  if (path === 0) return all(s, long(0), turned(box(14, 0, 25, 16, 3, 4, "#3FD3FF", 2, 2, 0.6), { up: 0.2, at: [4, 0, 20] }));
  if (path === 1) return all(s, turned(all(bar([8, 6.4, 21], [36, 6.4, 21], 3.6, "#7C8698", 8), bar([8, -6.4, 21], [36, -6.4, 21], 3.6, "#7C8698", 8), bar([30, 6.4, 21], [37, 6.4, 21], 4.6, IRON, 8), bar([30, -6.4, 21], [37, -6.4, 21], 4.6, IRON, 8)), { up: 0.2, at: [4, 0, 20] }));
  return s;
};
const VIOLET = "#7B4BE0", SPARK = "#D6B8FF";
const arc = (path: number): Solid => {
  const coil = (x: number, y: number, z: number, h: number, r: number, n: number): Solid => all(bar([x, y, z], [x, y, z + h], r * 0.5, IRON, 8), ...Array.from({ length: n }, (_, i) => bar([x, y, z + 1 + (i * h) / n], [x, y, z + 1 + ((i + 0.6) * h) / n], r * (1 - 0.35 * (i / n)), VIOLET, 11)));
  const core = all(foot(), box(0, 0, 16, 18, 18, 4, VIOLET, 0, 2, 2), sides((k) => box(0, k * 10, 13, 12, 4, 7, IRON)));
  if (path === 0) return all(core, coil(0, 0, 20, 17, 7, 4), ball(0, 0, 42, 6, 6, 6, SPARK, 10, 6, 2), ...[0, 2.1, 4.2].map((a) => all(bar([0, 0, 30], [Math.cos(a) * 15, Math.sin(a) * 15, 34], 1.5, IRON, 5), ball(Math.cos(a) * 16, Math.sin(a) * 16, 36, 4, 4, 4, SPARK, 8, 5, 2))));
  if (path === 1) return all(core, coil(0, 0, 20, 11, 9, 3), ball(0, 0, 40, 10, 10, 10, SPARK, 12, 7, 2), ...[0.8, 2.37, 3.94, 5.5].map((a) => all(bar([Math.cos(a) * 8, Math.sin(a) * 8, 20], [Math.cos(a) * 13, Math.sin(a) * 13, 38], 1.7, "#4A2BA0", 6), bar([Math.cos(a) * 13, Math.sin(a) * 13, 38], [Math.cos(a) * 7, Math.sin(a) * 7, 50], 1.5, "#4A2BA0", 6))));
  return all(core, coil(0, 0, 20, 13, 7, 3), ball(0, 0, 38, 6.6, 6.6, 6.6, SPARK, 10, 6, 2));
};
const PINK = "#E0356B";
const flame = (path: number): Solid => {
  const nozzle = (y: number, up: number, w: number, tip: string): Solid => turned(all(bar([2, y, 20], [17, y, 20], w * 0.7, IRON, 8), bar([15, y, 20], [22, y, 20], w, PINK, 9, w * 1.25, BLACK), ball(22.5, y, 20, 2.6, 2.6, 2.6, tip, 7, 4, 2)), { yaw: up, at: [2, y, 20] });
  const tanks = sides((k) => all(bar([-9, k * 7, 13], [-9, k * 7, 27], 5.4, PINK, 10, 5.4), ball(-9, k * 7, 27, 5.2, 5.2, 4, PINK, 9, 5), bar([-9, k * 7, 19], [-9, k * 7, 21], 5.9, "#FFD9A0", 10)));
  const body = all(foot(), box(0, 0, 16, 17, 14, 8, PINK, 0, 1.6, 1.4), box(1, 0, 24, 9, 7, 1.4, IRON), tanks);
  if (path === 0) return all(body, nozzle(0, 0, 5.6, "#8FE6FF"), sides((k) => bar([-9, k * 7, 30], [-9, k * 7, 34], 2, "#8FE6FF", 7, 2, undefined, 2)));
  if (path === 1) return all(body, nozzle(0, 0, 3.4, "#FFD15A"), nozzle(5, 0.5, 3.2, "#FFD15A"), nozzle(-5, -0.5, 3.2, "#FFD15A"));
  return all(body, nozzle(0, 0, 4.2, "#FFB44A"));
};
const tar = (path: number): Solid => {
  const WOOD = "#7A4B2C", top = path === 1 ? "#8BEA3A" : "#15121A", lit = path === 1 ? 2 : 0, r = path === 0 ? 15 : 12.5;
  const vat = all(bar([-3, 0, 12], [-3, 0, 30], r, WOOD, 13, r * 1.06), ...[15, 25].map((z) => bar([-3, 0, z], [-3, 0, z + 2.4], r * 1.07, IRON, 13)), bar([-3, 0, 30], [-3, 0, 31.2], r * 0.9, top, 13, r * 0.88, undefined, lit as 0 | 2));
  const spout = (y: number) => all(bar([7, y, 20], [20, y, 29], 4.4, IRON, 9, 4.8, BLACK), bar([18, y, 27.6], [21, y, 29.8], 5.4, WOOD, 9, 5.4, top));
  return all(foot(), vat, path === 0 ? sides((k) => spout(k * 6)) : spout(0), path === 1 ? all(ball(-6, 4, 32, 3, 3, 2.4, "#C9FF7A", 7, 4, 2), ball(1, -4, 32, 2.4, 2.4, 2, "#C9FF7A", 7, 4, 2)) : []);
};
const GREEN = "#2FB36E";
const radar = (path: number): Solid => {
  const face = path === 1 ? "#F0B429" : "#DDEBE4", dish = (z: number, r: number, y = 0): Solid => turned(all(bar([2, y, z], [6, y, z], r * 0.45, face, 14, r, face), bar([6, y, z], [6.6, y, z], r * 0.9, path === 1 ? "#FFE08A" : "#9FC9B6", 14), bar([6, y, z], [15, y, z], 1, IRON, 5), ball(15.5, y, z, 2.6, 2.6, 2.6, path === 1 ? "#FFF2A8" : "#5CFFB0", 7, 4, 2)), { up: 0.45, at: [0, 0, z] });
  const mast = all(foot(), box(0, 0, 16, 15, 15, 6, GREEN, 0, 2, 2), bar([0, 0, 21], [0, 0, 33], 3, IRON, 8));
  if (path === 0) return all(mast, dish(36, 15), box(-5, 0, 30, 5, 12, 8, GREEN, 0, 1, 1), sides((k) => all(bar([-6, k * 7, 16], [-6, k * 7, 46], 1, BLACK, 5), ball(-6, k * 7, 47, 2, 2, 2, "#5CFFB0", 6, 4, 2))));
  return all(mast, dish(35, 12.5), box(-4, 0, 30, 5, 9, 7, GREEN, 0, 1, 1));
};
/** The medics' van: a white box on the armoured car's wheels, a green cross on its roof (the red one is a protected emblem). */
export const medicVan = (): Solid => {
  const W = "#F2EFE6", R = "#E42A22", X = "#149A55";
  return all(
    sides((k) => all(...[-13, 13].map((x) => all(bar([x, k * 9.5, 7], [x, k * 15, 7], 7, BLACK, 10), bar([x, k * 14.9, 7], [x, k * 15.5, 7], 3.6, "#80868A", 8))))),
    box(0, 0, 5, 42, 20, 7, BLACK), box(-5, 0, 11, 30, 23, 17, W, 0, 1, 1.4), box(15, 0, 11, 12, 22, 10, R, 0, 2, 1.4, -1), box(17.6, 0, 15, 5, 17, 5, "#22374A", 0, 1.4, 1),
    box(-5, 0, 28, 20, 6.6, 1.6, X), box(-5, 0, 28, 6.6, 18, 1.6, X), sides((k) => all(box(-5, k * 11.7, 17, 11, 0.8, 4, X), box(-5, k * 11.7, 13.4, 4, 0.8, 11, X))), box(10, 0, 28, 3, 12, 3, "#FF6A5C", 2),
  );
};
/* design-lint-ignore-end */
/** A tower's model by the sim's own number (Lance 1, Arc 3, Flame 4, Tar 6, Radar 7), with no upgrade (-1) or on a path. */
export const newTower = (k: number, path: number): Solid => (k === 1 ? lance : k === 3 ? arc : k === 4 ? flame : k === 6 ? tar : radar)(path);
