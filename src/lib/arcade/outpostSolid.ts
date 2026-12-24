/**
 * Outpost's small model painter (display only; December 2026 look). It turns a low-poly model written as plain numbers
 * into one shaded picture seen from the valley's camera, with its painted-metal grain, worn edges, camouflage and cast
 * shadow. The renderer keeps each picture (a model at one heading) and draws it as a sprite, so the game ships no image
 * files, needs no WebGL and draws the same on every phone. Pure: numbers in, RGBA out.
 *
 * Units: 1 unit is 1 css px at the look's own scale (56 px to the sim's metre). x runs along the model's heading, y to its
 * left, z up.
 */
export type V3 = readonly [number, number, number];
/** 0 painted (a fine grain), 1 camouflage, 2 lit (its own light), 3 rough (stone, leaves), 4 broad camouflage (the base). */
export type Skin = 0 | 1 | 2 | 3 | 4;
interface Tri {
  p: readonly [V3, V3, V3];
  n: V3;
  col: readonly [number, number, number];
  skin: Skin;
  /** Which of the three edges (opposite each corner) are real edges of the solid: they wear pale. */
  edge: number;
}
export type Solid = Tri[];

/** The camera: how far above the horizon it looks from (sine, cosine). */
const ELEV = (57 * Math.PI) / 180;
export const SEE_Y = Math.sin(ELEV);
export const SEE_Z = Math.cos(ELEV);
const EYE: V3 = [0, -Math.cos(ELEV), Math.sin(ELEV)];
/** Towards the sun: high, from the upper left, so shadows fall down and to the right. */
const SUN: V3 = (() => {
  const v: V3 = [-0.46, 0.1, 0.88];
  const l = Math.hypot(...v);
  return [v[0] / l, v[1] / l, v[2] / l];
})();

const hex = (c: string): [number, number, number] => {
  const n = parseInt(c.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/** One flat face (3 or more corners, in order seen from outside). */
function face(out: Solid, pts: readonly V3[], c: string, skin: Skin, round = false): void {
  const n0 = cross(sub(pts[1]!, pts[0]!), sub(pts[2]!, pts[0]!));
  const l = Math.hypot(...n0) || 1;
  const n: V3 = [n0[0] / l, n0[1] / l, n0[2] / l];
  const col = hex(c);
  for (let i = 1; i + 1 < pts.length; i++) {
    const edge = round ? 0 : 1 | (i + 2 === pts.length ? 2 : 0) | (i === 1 ? 4 : 0);
    out.push({ p: [pts[0]!, pts[i]!, pts[i + 1]!], n, col, skin, edge });
  }
}

export interface Turn {
  /** Turn about z, then tilt nose up (about y), both in radians, round `at`. */
  yaw?: number;
  up?: number;
  roll?: number;
  at?: V3;
}
export function turned(s: Solid, t: Turn, move: V3 = [0, 0, 0]): Solid {
  const at = t.at ?? [0, 0, 0];
  const [cy, sy, cu, su, cr, sr] = [Math.cos(t.yaw ?? 0), Math.sin(t.yaw ?? 0), Math.cos(t.up ?? 0), Math.sin(t.up ?? 0), Math.cos(t.roll ?? 0), Math.sin(t.roll ?? 0)];
  const spin = (v: V3): V3 => {
    const y1 = v[1] * cr - v[2] * sr, z1 = v[1] * sr + v[2] * cr;
    const x2 = v[0] * cu - z1 * su, z2 = v[0] * su + z1 * cu;
    return [x2 * cy - y1 * sy, x2 * sy + y1 * cy, z2];
  };
  const put = (v: V3): V3 => {
    const q = spin(sub(v, at));
    return [q[0] + at[0] + move[0], q[1] + at[1] + move[1], q[2] + at[2] + move[2]];
  };
  return s.map((f) => ({ ...f, p: [put(f.p[0]), put(f.p[1]), put(f.p[2])], n: spin(f.n) }));
}

/** A box round (x, y, z) `l` along, `w` across, `h` tall; the top pulled in by `inX`, `inY` a side and slid along by `slide`. */
export function box(x: number, y: number, z: number, l: number, w: number, h: number, c: string, skin: Skin = 0, inX = 0, inY = 0, slide = 0): Solid {
  const out: Solid = [];
  const [a, b] = [l / 2, w / 2];
  const B: V3[] = [[x - a, y - b, z], [x + a, y - b, z], [x + a, y + b, z], [x - a, y + b, z]];
  const T: V3[] = [[x - a + inX + slide, y - b + inY, z + h], [x + a - inX + slide, y - b + inY, z + h], [x + a - inX + slide, y + b - inY, z + h], [x - a + inX + slide, y + b - inY, z + h]];
  face(out, T, c, skin);
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    face(out, [B[i]!, B[j]!, T[j]!, T[i]!], c, skin);
  }
  return out;
}

/** A round bar from `a` to `b`, radius `r` (and `r2` at b), `n` sides, its two ends in `cap` if given. */
export function bar(a: V3, b: V3, r: number, c: string, n = 8, r2 = r, cap?: string, skin: Skin = 0): Solid {
  const out: Solid = [];
  const d = sub(b, a);
  const l = Math.hypot(...d) || 1;
  const f: V3 = [d[0] / l, d[1] / l, d[2] / l];
  const h: V3 = Math.abs(f[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1];
  const u0 = cross(h, f);
  const ul = Math.hypot(...u0);
  const u: V3 = [u0[0] / ul, u0[1] / ul, u0[2] / ul];
  const v = cross(f, u);
  const ring = (o: V3, q: number): V3[] => Array.from({ length: n }, (_, i) => {
    const t = ((i + 0.5) / n) * Math.PI * 2;
    const [p, s] = [Math.cos(t) * q, Math.sin(t) * q];
    return [o[0] + u[0] * p + v[0] * s, o[1] + u[1] * p + v[1] * s, o[2] + u[2] * p + v[2] * s];
  });
  const A = ring(a, r), B = ring(b, r2);
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    face(out, [A[i]!, A[j]!, B[j]!, B[i]!], c, skin);
  }
  face(out, B, cap ?? c, cap ? 0 : skin);
  face(out, [...A].reverse(), cap ?? c, cap ? 0 : skin);
  return out;
}

/** A faceted ball (or an egg: `sx`, `sy`, `sz`), `n` round and `m` up. */
export function ball(x: number, y: number, z: number, sx: number, sy: number, sz: number, c: string, n = 8, m = 5, skin: Skin = 0, from = 0): Solid {
  const out: Solid = [];
  const at = (i: number, j: number): V3 => {
    const t = (i / n) * Math.PI * 2, q = -Math.PI / 2 + (from + (1 - from) * (j / m)) * Math.PI;
    return [x + Math.cos(t) * Math.cos(q) * sx, y + Math.sin(t) * Math.cos(q) * sy, z + Math.sin(q) * sz];
  };
  for (let j = 0; j < m; j++)
    for (let i = 0; i < n; i++) {
      const q = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)];
      if (j === 0 && from === 0) face(out, [q[0]!, q[2]!, q[3]!], c, skin, true);
      else if (j === m - 1) face(out, [q[0]!, q[1]!, q[2]!], c, skin, true);
      else face(out, q, c, skin, true);
    }
  return out;
}

/** A crystal point: `n` sides, radius `r` at `waist` of the way from foot to tip. */
export function spike(foot: V3, tip: V3, r: number, c: string, n = 5, waist = 0.35, skin: Skin = 2): Solid {
  const mid: V3 = [foot[0] + (tip[0] - foot[0]) * waist, foot[1] + (tip[1] - foot[1]) * waist, foot[2] + (tip[2] - foot[2]) * waist];
  return [...bar(foot, mid, r * 0.55, c, n, r, undefined, skin), ...bar(mid, tip, r, c, n, 0.05, undefined, skin)];
}

/** A flat many-sided plate with its face along +x (a shield): corners (y, z), `t` thick. */
export function plate(x: number, corners: readonly (readonly [number, number])[], t: number, c: string, skin: Skin = 0): Solid {
  const out: Solid = [];
  const F: V3[] = corners.map(([y, z]) => [x + t, y, z]);
  const K: V3[] = corners.map(([y, z]) => [x, y, z]);
  face(out, F, c, skin);
  face(out, [...K].reverse(), c, skin);
  for (let i = 0; i < F.length; i++) {
    const j = (i + 1) % F.length;
    face(out, [K[i]!, K[j]!, F[j]!, F[i]!], c, skin);
  }
  return out;
}

/* ================================ The picture ================================ */

const PERM = (() => {
  const t = new Uint8Array(4096);
  let a = 0x51ed;
  for (let i = 0; i < 4096; i++) {
    a = (Math.imul(a, 1103515245) + 12345) & 0x7fffffff;
    t[i] = (a >> 12) & 255;
  }
  return t;
})();
const cell = (x: number, y: number, z: number) => PERM[(x * 73 + y * 157 + z * 291) & 4095]! / 255;
/** Smooth value noise. */
function grain(x: number, y: number, z: number): number {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const s = (t: number) => t * t * (3 - 2 * t);
  const fx = s(x - xi), fy = s(y - yi), fz = s(z - zi);
  const m = (a: number, b: number, t: number) => a + (b - a) * t;
  const L = (k: number) => m(m(cell(xi, yi, k), cell(xi + 1, yi, k), fx), m(cell(xi, yi + 1, k), cell(xi + 1, yi + 1, k), fx), fy);
  return m(L(zi), L(zi + 1), fz);
}
const CAMO: readonly (readonly [number, number, number])[] = [[40, 44, 30], [84, 88, 54], [126, 120, 78], [62, 66, 40]];
const BROAD: typeof CAMO = [[66, 68, 44], [128, 138, 78], [186, 162, 108], [104, 108, 66]];

export interface Shot {
  w: number;
  h: number;
  /** Where the model's origin sits in the picture (px). */
  ox: number;
  oy: number;
  rgba: Uint8ClampedArray;
}
export interface Look {
  /** Device px to a unit. */
  scale: number;
  /** The heading on the ground (radians, anticlockwise from screen right). */
  yaw?: number;
  /** The picture's box round the origin, in units: left, right, up, down. */
  box: readonly [number, number, number, number];
  /** The cast shadow's strength (0 none). */
  shadow?: number;
  /** Power off: the paint goes to dull iron. */
  dull?: number;
}

/** A picture being painted: `work` runs it on for about `ms` and says when it is done; `shot` is the finished picture. */
export interface Painting {
  work: (ms: number) => boolean;
  shot: () => Shot;
}
/**
 * Sets a model up to be painted: which face shows at each point (a depth buffer at twice the size) and its shadow are found
 * at once, which is quick; the paint itself goes on a few rows at a time, so a phone can fit it between frames.
 */
export function painting(solid: Solid, look: Look): Painting {
  const S = look.scale;
  const [L, R, U, D] = look.box;
  const w = Math.max(1, Math.ceil((L + R) * S)), h = Math.max(1, Math.ceil((U + D) * S));
  const W = w * 2, H = h * 2, k = S * 2;
  const ox = L * k, oy = U * k;
  const deep = new Float32Array(W * H).fill(-1e9);
  const who = new Int16Array(W * H).fill(-1);
  const cs = Math.cos(look.yaw ?? 0), sn = Math.sin(look.yaw ?? 0);
  const shade = look.shadow ?? 0;
  const mask = shade > 0 ? new Float32Array(w * h) : null;
  const dull = look.dull ?? 0;
  /** Per face: the screen corners, 1/area, light, the three edges' lengths over the area, how wide its worn edge is. */
  const G = new Float64Array(solid.length * 14);
  let [x0, y0, x1, y1] = [w, h, -1, -1];
  solid.forEach((f, n) => {
    const nx = f.n[0] * cs - f.n[1] * sn, ny = f.n[0] * sn + f.n[1] * cs, nz = f.n[2];
    const sun = nx * SUN[0] + ny * SUN[1] + nz * SUN[2];
    const seen = ny * EYE[1] + nz * EYE[2] > 0;
    if (!seen && !(mask && sun > 0)) return;
    const X = [0, 0, 0], Y = [0, 0, 0], Z = [0, 0, 0];
    for (let i = 0; i < 3; i++) {
      const v = f.p[i]!;
      X[i] = v[0] * cs - v[1] * sn;
      Y[i] = v[0] * sn + v[1] * cs;
      Z[i] = v[2];
    }
    if (mask && sun > 0) {
      // Its shadow on the ground, at the picture's own size.
      const g = [0, 1, 2].map((i): [number, number] => [(L + X[i]! - (SUN[0] / SUN[2]) * Z[i]!) * S, (U - (Y[i]! - (SUN[1] / SUN[2]) * Z[i]!) * SEE_Y) * S]);
      fillMask(mask, w, h, g[0]!, g[1]!, g[2]!);
    }
    if (!seen) return;
    const ax = ox + X[0]! * k, bx = ox + X[1]! * k, cx = ox + X[2]! * k;
    const ay = oy - (Y[0]! * SEE_Y + Z[0]! * SEE_Z) * k, by = oy - (Y[1]! * SEE_Y + Z[1]! * SEE_Z) * k, cy = oy - (Y[2]! * SEE_Y + Z[2]! * SEE_Z) * k;
    const az = Z[0]! * SEE_Y - Y[0]! * SEE_Z, bz = Z[1]! * SEE_Y - Y[1]! * SEE_Z, cz = Z[2]! * SEE_Y - Y[2]! * SEE_Z;
    const area = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay);
    if (Math.abs(area) < 1e-6) return;
    const lit = f.skin === 2 ? 0.86 + 0.32 * Math.max(0, sun) + 0.12 * nx : 0.4 + 0.18 * Math.max(0, nz) + 0.72 * Math.max(0, sun);
    const e = Math.abs(area);
    G.set([ax, ay, bx, by, cx, cy, 1 / area, lit, f.edge & 1 ? e / (Math.hypot(cx - bx, cy - by) || 1) : 1e6, f.edge & 2 ? e / (Math.hypot(cx - ax, cy - ay) || 1) : 1e6, f.edge & 4 ? e / (Math.hypot(bx - ax, by - ay) || 1) : 1e6, f.skin >= 2 ? 0 : 0.55 * k], n * 14);
    const left = Math.max(0, Math.floor(Math.min(ax, bx, cx))), right = Math.min(W - 1, Math.ceil(Math.max(ax, bx, cx)));
    const top = Math.max(0, Math.floor(Math.min(ay, by, cy))), foot = Math.min(H - 1, Math.ceil(Math.max(ay, by, cy)));
    for (let y = top; y <= foot; y++)
      for (let x = left; x <= right; x++) {
        const wa = ((bx - x - 0.5) * (cy - y - 0.5) - (cx - x - 0.5) * (by - y - 0.5)) / area;
        if (wa < -0.0005) continue;
        const wb = ((cx - x - 0.5) * (ay - y - 0.5) - (ax - x - 0.5) * (cy - y - 0.5)) / area;
        const wc = 1 - wa - wb;
        if (wb < -0.0005 || wc < -0.0005) continue;
        const z = wa * az + wb * bz + wc * cz, i = y * W + x;
        if (z <= deep[i]!) continue;
        deep[i] = z;
        who[i] = n;
      }
  });
  const soft = mask ? blur(mask, w, h, Math.max(1, Math.round(1.6 * S))) : null;
  // Only the painted part is kept: a sprite is a good deal smaller than the box it may turn in.
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = y * 2 * W + x * 2;
      if (!(soft && soft[y * w + x]! * shade > 0.004) && who[i]! < 0 && who[i + 1]! < 0 && who[i + W]! < 0 && who[i + W + 1]! < 0) continue;
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      y1 = y;
    }
  if (x1 < 0) [x0, y0, x1, y1] = [0, 0, 0, 0];
  const cw = x1 - x0 + 1, ch = y1 - y0 + 1;
  const rgba = new Uint8ClampedArray(cw * ch * 4);
  let r = 0, g = 0, b = 0;
  /** Adds the colour of face `n` at the sub-pixel (x, y) to r, g, b. */
  const tint = (n: number, x: number, y: number): void => {
    const f = solid[n]!, o = n * 14, inv = G[o + 6]!, qx = x + 0.5, qy = y + 0.5;
    const wa = ((G[o + 2]! - qx) * (G[o + 5]! - qy) - (G[o + 4]! - qx) * (G[o + 3]! - qy)) * inv;
    const wb = ((G[o + 4]! - qx) * (G[o + 1]! - qy) - (G[o]! - qx) * (G[o + 5]! - qy)) * inv;
    const wc = 1 - wa - wb;
    let cr = f.col[0], cg = f.col[1], cb = f.col[2], q = G[o + 7]!;
    if (f.skin !== 2) {
      // The grain sits on the model, so it turns with it.
      const [A, B, C] = f.p;
      const mx = wa * A[0] + wb * B[0] + wc * C[0], my = wa * A[1] + wb * B[1] + wc * C[1], mz = wa * A[2] + wb * B[2] + wc * C[2];
      if (f.skin === 1) {
        const t = CAMO[Math.min(3, Math.max(0, Math.floor(grain(mx * 0.27 + 9, my * 0.27 + 5, mz * 0.42 + 3) * 4.6 - 0.3)))]!;
        cr += (t[0] - cr) * 0.82;
        cg += (t[1] - cg) * 0.82;
        cb += (t[2] - cb) * 0.82;
      }
      if (f.skin === 4) {
        const t = BROAD[Math.min(3, Math.max(0, Math.floor((grain(mx * 0.1 + 9, my * 0.17 + 5, mz * 0.14 + 3) * 0.75 + grain(mx * 0.34, my * 0.4, mz * 0.4) * 0.25) * 5.4 - 0.7)))]!;
        // The face's own green says how dark its camouflage is (108: as painted).
        const k = f.col[1] / 108;
        cr += (t[0] * k - cr) * 0.86;
        cg += (t[1] * k - cg) * 0.86;
        cb += (t[2] * k - cb) * 0.86;
      }
      const fine = grain(mx * 1.6, my * 1.6, mz * 1.6);
      q *= 0.76 + 0.46 * fine;
      if (f.skin === 3) q *= 0.7 + 0.6 * grain(mx * 0.55 + 40, my * 0.55, mz * 0.55);
      // Darker low down, where less sky reaches.
      if (mz >= 0 && mz < 14) q *= 0.74 + (0.26 * mz) / 14;
      const worn = G[o + 11]!;
      if (worn > 0) {
        const d = Math.min(wa * G[o + 8]!, wb * G[o + 9]!, wc * G[o + 10]!);
        if (d < worn) {
          const t = (1 - d / worn) * (0.25 + 0.6 * fine) * 0.62;
          cr += (236 - cr) * t;
          cg += (214 - cg) * t;
          cb += (176 - cb) * t;
        }
      }
    }
    cr *= q;
    cg *= q;
    cb *= q;
    if (dull > 0) {
      const y1 = (0.3 * cr + 0.55 * cg + 0.15 * cb) * 0.42;
      cr += (y1 * 1.08 + 8 - cr) * dull;
      cg += (y1 + 7 - cg) * dull;
      cb += (y1 * 0.98 + 9 - cb) * dull;
    }
    r += cr > 255 ? 255 : cr;
    g += cg > 255 ? 255 : cg;
    b += cb > 255 ? 255 : cb;
  };
  let row = 0;
  const work = (ms: number): boolean => {
    const from = performance.now();
    while (row < ch) {
      const y = row + y0;
      for (let x = x0; x <= x1; x++) {
        const i0 = y * 2 * W + x * 2;
        let n = 0;
        r = g = b = 0;
        for (let q = 0; q < 4; q++) {
          const f = who[i0 + (q & 1) + (q >> 1) * W]!;
          if (f < 0) continue;
          tint(f, x * 2 + (q & 1), y * 2 + (q >> 1));
          n += 1;
        }
        const a = n / 4, s = soft ? Math.min(1, soft[y * w + x]!) * shade * (1 - a) : 0;
        const t = a + s;
        if (t <= 0.004) continue;
        const o = (row * cw + x - x0) * 4;
        const kk = n ? a / n / t : 0;
        rgba[o] = r * kk + (24 * s) / t;
        rgba[o + 1] = g * kk + (30 * s) / t;
        rgba[o + 2] = b * kk + (16 * s) / t;
        rgba[o + 3] = t * 255;
      }
      row += 1;
      if ((row & 3) === 0 && performance.now() - from >= ms) break;
    }
    return row >= ch;
  };
  return { work, shot: () => ({ w: cw, h: ch, ox: L * S - x0, oy: U * S - y0, rgba }) };
}
/** Paints a model at once. */
export function paint(solid: Solid, look: Look): Shot {
  const p = painting(solid, look);
  p.work(Infinity);
  return p.shot();
}

function fillMask(m: Float32Array, w: number, h: number, a: readonly [number, number], b: readonly [number, number], c: readonly [number, number]): void {
  const area = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]);
  if (Math.abs(area) < 1e-6) return;
  const x0 = Math.max(0, Math.floor(Math.min(a[0], b[0], c[0]))), x1 = Math.min(w - 1, Math.ceil(Math.max(a[0], b[0], c[0])));
  const y0 = Math.max(0, Math.floor(Math.min(a[1], b[1], c[1]))), y1 = Math.min(h - 1, Math.ceil(Math.max(a[1], b[1], c[1])));
  for (let y = y0; y <= y1; y++)
    for (let x = x0; x <= x1; x++) {
      const qx = x + 0.5, qy = y + 0.5;
      const wa = ((b[0] - qx) * (c[1] - qy) - (c[0] - qx) * (b[1] - qy)) / area;
      const wb = ((c[0] - qx) * (a[1] - qy) - (a[0] - qx) * (c[1] - qy)) / area;
      if (wa >= -0.02 && wb >= -0.02 && wa + wb <= 1.02) m[y * w + x] = 1;
    }
}

/** A box blur each way, twice. */
function blur(m: Float32Array, w: number, h: number, r: number): Float32Array {
  let a = m;
  for (let pass = 0; pass < 2; pass++) {
    const b = new Float32Array(w * h);
    for (let y = 0; y < h; y++) {
      let t = 0;
      for (let x = -r; x < w; x++) {
        if (x + r < w) t += a[y * w + x + r]!;
        if (x - r - 1 >= 0) t -= a[y * w + x - r - 1]!;
        if (x >= 0) b[y * w + x] = t / (2 * r + 1);
      }
    }
    const c = new Float32Array(w * h);
    for (let x = 0; x < w; x++) {
      let t = 0;
      for (let y = -r; y < h; y++) {
        if (y + r < h) t += b[(y + r) * w + x]!;
        if (y - r - 1 >= 0) t -= b[(y - r - 1) * w + x]!;
        if (y >= 0) c[y * w + x] = t / (2 * r + 1);
      }
    }
    a = c;
  }
  return a;
}
