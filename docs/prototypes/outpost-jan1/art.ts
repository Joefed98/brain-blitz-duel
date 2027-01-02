/* Paints the prototype's pictures with the app's own Outpost models and painter, plus new ones in the same style (Lance's paint,
   Arc, Flame, Tar, Radar, the medics' van). Run once:  bun docs/prototypes/outpost-jan1/art.ts   (needs ImageMagick for webp) */
import { deflateSync } from "node:zlib";
import { writeFileSync, unlinkSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { ball, bar, box, paint, spike, turned, type Solid, type V3 } from "../../../src/lib/arcade/outpostSolid";
import { base, bike, bush, car, carrier, gun, heli, infantry, mount, socket } from "../../../src/lib/arcade/outpostArmy";

const DIR = import.meta.dir, IRON = "#3C444A", BLACK = "#24282C", CAMO = "#6A6C44";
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
const medic = (): Solid => {
  const W = "#F2EFE6", R = "#E42A22", X = "#149A55";
  return all(
    sides((k) => all(...[-13, 13].map((x) => all(bar([x, k * 9.5, 7], [x, k * 15, 7], 7, BLACK, 10), bar([x, k * 14.9, 7], [x, k * 15.5, 7], 3.6, "#80868A", 8))))),
    box(0, 0, 5, 42, 20, 7, BLACK), box(-5, 0, 11, 30, 23, 17, W, 0, 1, 1.4), box(15, 0, 11, 12, 22, 10, R, 0, 2, 1.4, -1), box(17.6, 0, 15, 5, 17, 5, "#22374A", 0, 1.4, 1),
    box(-5, 0, 28, 20, 6.6, 1.6, X), box(-5, 0, 28, 6.6, 18, 1.6, X), sides((k) => all(box(-5, k * 11.7, 17, 11, 0.8, 4, X), box(-5, k * 11.7, 13.4, 4, 0.8, 11, X))), box(10, 0, 28, 3, 12, 3, "#FF6A5C", 2),
  );
};
const rotor = HELI();
function HELI(): Solid { return heli(); }

type Cell = [number, number, number, number, number, number];
interface Job { key: string; solid: Solid; n: number; scale: number; box: [number, number, number, number]; shadow: number }
const jobs: Record<string, Job[]> = { foes: [], guns: [], place: [] };
const FOE = 1.75, GUN = 2;
const foe = (key: string, solid: Solid, shadow = 0.42) => jobs.foes!.push({ key, solid, n: 24, scale: FOE, box: [48, 62, 66, 48], shadow });
foe("foot0", infantry(1)); foe("foot1", infantry(-1)); foe("bike", bike(0)); foe("tank", car()); foe("heli", rotor, 0.34); foe("shield0", carrier(1, true)); foe("shield1", carrier(-1, true)); foe("medic", medic());
const GUNS: Record<string, (p: number) => Solid> = { bolt: (p) => gun(0, p === 1 ? 0 : -1), lance, mortar: (p) => gun(2, p), arc, flame, frost: (p) => gun(1, p), tar, radar };
// Piercing keeps the Bolt's two barrels and makes them long and dark.
const boltLong = all(gun(0, -1), turned(all(...[4.4, -4.4].map((y) => all(bar([20, y, 21], [34, y, 21], 2, "#4A4436", 8), bar([32, y, 21], [37, y, 21], 3, "#FFE07A", 8, 3, undefined, 2)))), { up: 0.3, at: [4, 0, 20] }));
for (const [k, f] of Object.entries(GUNS)) for (const p of [-1, 0, 1]) jobs.guns!.push({ key: `${k}${p < 0 ? "" : "AB"[p]}`, solid: k === "bolt" && p === 0 ? boltLong : f(p), n: k === "arc" ? 1 : 16, scale: GUN, box: [50, 62, 70, 42], shadow: 0.36 });
const put = (key: string, solid: Solid, scale: number, b: [number, number, number, number]) => jobs.place!.push({ key, solid, n: 1, scale, box: b, shadow: 0.42 });
put("mount", mount(), GUN, [30, 40, 30, 30]); put("socket", socket(), GUN, [34, 44, 34, 34]); put("bush", bush(), 1.9, [20, 30, 24, 20]);
put("base", base(), 2, [70, 84, 84, 62]); put("crystal", all(spike([0, 0, 14], [0, 0, 60], 13, "#57C8FF", 6, 0.45), spike([-2, -3, 14], [-6, -8, 34], 4, "#9BE4FF", 5)), 2, [20, 40, 70, 20]);
put("rock", all(ball(0, 0, 4, 9, 8, 7, "#8F8A78", 7, 4, 3), ball(8, -3, 2, 5, 5, 4, "#7C7868", 6, 4, 3)), 1.9, [16, 26, 18, 14]);

function png(w: number, h: number, px: Uint8Array): Buffer {
  const raw = Buffer.alloc(h * (w * 4 + 1)); for (let y = 0; y < h; y++) Buffer.from(px.buffer, y * w * 4, w * 4).copy(raw, y * (w * 4 + 1) + 1);
  const chunk = (t: string, d: Buffer) => { const b = Buffer.concat([Buffer.from(t), d]), o = Buffer.alloc(b.length + 8); o.writeUInt32BE(d.length, 0); b.copy(o, 4); o.writeUInt32BE(Bun.hash.crc32(b), b.length + 4); return o; };
  const head = Buffer.alloc(13); head.writeUInt32BE(w, 0); head.writeUInt32BE(h, 4); head[8] = 8; head[9] = 6;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", head), chunk("IDAT", deflateSync(raw, { level: 6 })), chunk("IEND", Buffer.alloc(0))]);
}
const book: Record<string, { s: number; c: Cell[] }> = {};
for (const [sheet, list] of Object.entries(jobs)) {
  const shots = list.flatMap((j) => Array.from({ length: j.n }, (_, i) => ({ j, i, s: paint(j.solid, { scale: j.scale, yaw: (i / j.n) * Math.PI * 2, box: j.box, shadow: j.shadow }) })));
  const W = sheet === "place" ? 1024 : 2048; let x = 0, y = 0, row = 0;
  const at = [...shots].sort((a, b) => b.s.h - a.s.h).map((q) => { if (x + q.s.w + 2 > W) { x = 0; y += row + 2; row = 0; } const p = { q, x, y }; x += q.s.w + 2; row = Math.max(row, q.s.h); return p; });
  const H = y + row, px = new Uint8Array(W * H * 4);
  for (const { q, x: X, y: Y } of at) { for (let r = 0; r < q.s.h; r++) px.set(q.s.rgba.subarray(r * q.s.w * 4, (r + 1) * q.s.w * 4), ((Y + r) * W + X) * 4); const b = (book[`${q.j.key}`] ??= { s: q.j.scale, c: [] }); b.c[q.i] = [X, Y, q.s.w, q.s.h, Math.round(q.s.ox), Math.round(q.s.oy)]; (b as { f?: string }).f = sheet; }
  writeFileSync(`${DIR}/${sheet}.png`, png(W, H, px)); execFileSync("convert", [`${DIR}/${sheet}.png`, "-quality", "84", "-define", "webp:alpha-quality=90", `${DIR}/${sheet}.webp`]); unlinkSync(`${DIR}/${sheet}.png`);
  console.log(sheet, W, H, (Bun.file(`${DIR}/${sheet}.webp`).size / 1024).toFixed(0) + " KB", shots.length);
}
writeFileSync(`${DIR}/art.js`, `/* Made by art.ts: where each picture sits in its sheet. s: px to a model unit; c: one cell a heading, [x, y, w, h, foot x, foot y]. */\nwindow.ART = ${JSON.stringify(book)};\n`);
