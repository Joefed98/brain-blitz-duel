/**
 * Paints the two pictures Swerve's race is drawn with (swerveRev 6), from arithmetic alone:
 *   bun scripts/swerve-race/art.ts
 *  - public/action/swerve/race-rock.webp: a rock skin that repeats without a seam. Red is its tone, green its glowing veins,
 *    blue its height (for the bumps). The shader lays it on every rock from three sides.
 *  - public/action/swerve/race-sky.webp: the nebula all the way round (longitude across, latitude down).
 */
import { createCanvas } from "@napi-rs/canvas";
import { writeFileSync } from "node:fs";

const hash = (x: number, y: number, z: number, s: number): number => {
  let h =
    Math.imul(x, 374761393) ^
    Math.imul(y, 668265263) ^
    Math.imul(z, 2147483647) ^
    Math.imul(s, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
};
const fade = (t: number): number => t * t * t * (t * (t * 6 - 15) + 10);
const mix = (a: number, b: number, t: number): number => a + (b - a) * t;
const mod = (a: number, n: number): number => ((a % n) + n) % n;
/** Value noise that repeats every `p` cells (p = 0: never). */
function noise(x: number, y: number, z: number, p: number, s: number): number {
  const X = Math.floor(x),
    Y = Math.floor(y),
    Z = Math.floor(z),
    u = fade(x - X),
    v = fade(y - Y),
    w = fade(z - Z),
    c = (a: number): number => (p ? mod(a, p) : a);
  const g = (i: number, j: number, k: number): number => hash(c(X + i), c(Y + j), c(Z + k), s);
  return mix(
    mix(mix(g(0, 0, 0), g(1, 0, 0), u), mix(g(0, 1, 0), g(1, 1, 0), u), v),
    mix(mix(g(0, 0, 1), g(1, 0, 1), u), mix(g(0, 1, 1), g(1, 1, 1), u), v),
    w,
  );
}
const fbm = (x: number, y: number, z: number, p: number, s: number, oct: number): number => {
  let a = 0.5,
    n = 0,
    t = 0;
  for (let i = 0; i < oct; i++) {
    n += a * noise(x, y, z, p, s + i);
    t += a;
    a *= 0.5;
    x *= 2;
    y *= 2;
    z *= 2;
    p *= 2;
  }
  return n / t;
};
/** Distance to the nearest cell wall of a repeating cell pattern, and that wall's own number. */
function wall(x: number, y: number, p: number, s: number): { d: number; id: number } {
  const X = Math.floor(x),
    Y = Math.floor(y);
  let a = 9,
    b = 9,
    ax = 0,
    ay = 0,
    bx = 0,
    by = 0,
    ia = 0,
    ib = 0;
  const pts: [number, number, number][] = [];
  for (let j = -2; j <= 2; j++)
    for (let i = -2; i <= 2; i++) {
      const cx = mod(X + i, p),
        cy = mod(Y + j, p);
      pts.push([
        X + i + 0.15 + 0.7 * hash(cx, cy, 1, s),
        Y + j + 0.15 + 0.7 * hash(cx, cy, 2, s),
        cy * p + cx,
      ]);
    }
  for (const [u, v, id] of pts) {
    const d = Math.hypot(u - x, v - y);
    if (d < a) {
      b = a;
      bx = ax;
      by = ay;
      ib = ia;
      a = d;
      ax = u;
      ay = v;
      ia = id;
    } else if (d < b) {
      b = d;
      bx = u;
      by = v;
      ib = id;
    }
  }
  const l = Math.hypot(bx - ax, by - ay) || 1;
  return {
    d: Math.abs(((ax + bx) / 2 - x) * ((bx - ax) / l) + ((ay + by) / 2 - y) * ((by - ay) / l)),
    id: Math.min(ia, ib) * 1000 + Math.max(ia, ib),
  };
}
const clamp = (v: number): number => Math.max(0, Math.min(1, v));
const step = (a: number, b: number, v: number): number => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};

async function save(
  name: string,
  W: number,
  H: number,
  q: number,
  at: (x: number, y: number) => [number, number, number],
): Promise<void> {
  const c = createCanvas(W, H),
    g = c.getContext("2d"),
    d = g.createImageData(W, H);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const [r, k, b] = at(x, y),
        i = (y * W + x) * 4;
      d.data[i] = clamp(r) * 255;
      d.data[i + 1] = clamp(k) * 255;
      d.data[i + 2] = clamp(b) * 255;
      d.data[i + 3] = 255;
    }
  g.putImageData(d, 0, 0);
  const out = await c.encode("webp", q);
  writeFileSync(new URL(`../../public/action/swerve/${name}.webp`, import.meta.url), out);
  console.log(name, `${W} × ${H}`, `${Math.round(out.length / 1024)} KB`);
}

const R = 512;
await save("race-rock", R, R, 82, (px, py) => {
  const u = px / R,
    v = py / R,
    wx = fbm(u * 5, v * 5, 3.3, 5, 11, 4) - 0.5,
    wy = fbm(u * 5, v * 5, 7.7, 5, 23, 4) - 0.5;
  // Crags: big soft faces broken by ridges, then grain.
  const big = fbm(u * 4 + wx, v * 4 + wy, 0, 4, 31, 4),
    ridge = 1 - Math.abs(fbm(u * 6 + wx * 2, v * 6 + wy * 2, 5, 6, 41, 4) * 2 - 1),
    grain = fbm(u * 32, v * 32, 1, 32, 51, 3);
  const chip = wall(u * 9 + wx * 2.2, v * 9 + wy * 2.2, 9, 61),
    facet = hash(chip.id, 5, 0, 7);
  const height =
    0.42 * big +
    0.3 * ridge * ridge +
    0.14 * grain +
    0.14 * facet -
    0.16 * (1 - step(0, 0.07, chip.d));
  // Veins: some walls of a wide, bent cell pattern, thick here and hair-thin there, each in a soft glow.
  const c = wall(u * 3 + wx * 1.5, v * 3 + wy * 1.5, 3, 71),
    lit = hash(c.id, 9, 0, 3) > 0.3 ? 1 : 0,
    thick = 0.006 + 0.03 * Math.max(0, fbm(u * 6, v * 6, 9, 6, 81, 2) - 0.3);
  const f = wall(u * 7 + wx * 2.6, v * 7 + wy * 2.6, 7, 91),
    thin = hash(f.id, 2, 0, 5) > 0.72 ? 1 : 0;
  const vein =
    lit *
      (0.95 * (1 - step(thick * 0.5, thick * 1.5, c.d)) + 0.24 * (1 - step(0, 0.16, c.d)) ** 2) +
    thin * step(0.45, 0.6, big) * 0.7 * (1 - step(0.008, 0.035, f.d));
  return [
    0.2 + 0.72 * height + 0.12 * (grain - 0.5) - 0.25 * lit * (1 - step(0, 0.05, c.d)),
    vein,
    height - 0.2 * lit * (1 - step(0, 0.05, c.d)),
  ];
});
const SW = 1536,
  SH = 768;
await save("race-sky", SW, SH, 86, (px, py) => {
  const a = (px / SW) * Math.PI * 2,
    b = (py / SH - 0.5) * Math.PI,
    x = Math.cos(b) * Math.cos(a),
    y = Math.sin(b),
    z = Math.cos(b) * Math.sin(a),
    k = 2.1;
  const wx = fbm(x * k + 9, y * k, z * k, 0, 5, 4) - 0.5,
    wy = fbm(x * k, y * k + 9, z * k, 0, 6, 4) - 0.5;
  const n = fbm(x * k + wx * 2.4 + 20, y * k * 1.5 + wy * 2.4 + 20, z * k + wx * 2 + 20, 0, 7, 6),
    m = fbm(x * 1.3 + wy * 2 + 40, y * 1.3 + 40, z * 1.3 + 40, 0, 8, 5),
    cloud = step(0.4, 0.74, n),
    deep = step(0.36, 0.66, m),
    hot = step(0.62, 0.86, n);
  // Plum dark, violet cloud, a little rose where it is thickest; quiet everywhere, so that the rocks stand out.
  return [
    0.095 + 0.2 * cloud * (0.45 + 0.55 * deep) + 0.22 * hot,
    0.04 + 0.055 * cloud + 0.07 * hot,
    0.22 + 0.36 * cloud * (0.5 + 0.5 * deep) + 0.14 * hot,
  ];
});
