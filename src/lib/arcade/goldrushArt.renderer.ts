/**
 * Gold Rush's own pictures for the deep dig (goldrushRev 3; the signed December 2026 look): the ground of the four layers
 * baked pixel by pixel, the raw finds, rocks and crates, the spiral digger, dynamite and the depot. Ported from the signed
 * mockup's source, with everything that stands in a cell held to that cell (22 art px, 2 screen px over at most).
 * Display only: never imported by the sim, a grader or the server.
 */
import { artCanvas, artContext, type ArtCanvas } from "./cache.renderer";
import { goldrush2LayerTop, GR2_BED, GR2_COLS, GR2_CRATE, GR2_EMPTY, GR2_GEM, GR2_ROCK } from "./goldrush2";
import { clamp, css, fbm, hash, lerp, mix, noise, pixelArt, ramp, rgb, sheet, smooth, type Ctx, type Rgb } from "./retroGlow.renderer";

/** Art pixels a cell. */
export const N = 22;
/** Four layers of ground, shallowest first: base, light, dark, accent. */
export const STRATA = [
  ["#9A5230", "#CE7E48", "#5C2F1C", "#E9A866"],
  ["#83394A", "#B65C68", "#42182A", "#E79098"],
  ["#663F62", "#8E5E8A", "#33223A", "#B58CB4"],
  ["#1D5562", "#378A94", "#0A2029", "#86F2E8"],
] as const;
/** The glow of each find, least value first. */
export const GEM_LIGHT = ["#3DFF9A", "#2FE6FF", "#FF3F86", "#FFD02E"] as const;
const STONE = ["#1C1218", "#3E2C34", "#6A5054", "#9C7E78", "#CDB2A2"] as const;
type P2 = readonly [number, number];
type Tone = readonly string[];

/* ── the finds, raw, each still in the ground it formed in ── */
const n1 = noise(41);
interface Chip { chip?: number; size?: number; seed?: number; lift?: number }
/** Chipped, not polished: a height for every pixel, cut into small uneven planes, lit from the upper left. */
class Find {
  private d: Uint8ClampedArray<ArrayBuffer>;
  readonly W: number;
  readonly H: number;
  /** Drawn on a `w` × `h` board, brought to `s` of its size as it is cut, so its pixels stay whole. */
  constructor(w: number, h: number, private s: number) {
    this.W = Math.ceil(w * s);
    this.H = Math.ceil(h * s);
    this.d = new Uint8ClampedArray(this.W * this.H * 4);
  }
  private px(x: number, y: number, v: Rgb): void {
    if (x < 0 || y < 0 || x >= this.W || y >= this.H) return;
    this.d.set([v[0], v[1], v[2], 255], (y * this.W + x) * 4);
  }
  private solid(f: (x: number, y: number) => number, tone: Tone, dark: string, { chip = 0.5, size = 3.4, seed = 1, lift = 0 }: Chip = {}): this {
    const s = this.s;
    const high = (x: number, y: number): number => {
      const v = f(x, y);
      if (v < 0) return v;
      let b = 9;
      let id = 0;
      const i = Math.floor(x / size);
      const j = Math.floor(y / size);
      for (let q = -1; q < 2; q++) {
        for (let p = -1; p < 2; p++) {
          const cx = (i + p + hash(i + p, j + q, seed)) * size;
          const cy = (j + q + hash(i + p, j + q, seed + 7)) * size;
          const d = Math.hypot(x - cx, y - cy);
          if (d >= b) continue;
          b = d;
          id = hash(i + p, j + q, seed + 3) + (x - cx) * (hash(i + p, j + q, seed + 4) - 0.5) * 0.5 + (y - cy) * (hash(i + p, j + q, seed + 5) - 0.5) * 0.5;
        }
      }
      return v + chip * id * 2;
    };
    const inn = (x: number, y: number) => f((x + 0.5) / s, (y + 0.5) / s) >= 0;
    for (let y = 0; y < this.H; y++) for (let x = 0; x < this.W; x++) if (!inn(x, y) && (inn(x + 1, y) || inn(x - 1, y) || inn(x, y + 1) || inn(x, y - 1))) this.px(x, y, rgb(dark));
    for (let y = 0; y < this.H; y++) {
      for (let x = 0; x < this.W; x++) {
        if (!inn(x, y)) continue;
        const X = (x + 0.5) / s;
        const Y = (y + 0.5) / s;
        const at = (a: number, b: number) => {
          const v = high(a, b);
          return v < 0 ? -0.6 : v;
        };
        const gx = (at(X + 1, Y) - at(X - 1, Y)) / 2;
        const gy = (at(X, Y + 1) - at(X, Y - 1)) / 2;
        const l = clamp((gx * 0.62 + gy * 0.72 + 0.58) / Math.hypot(gx, gy, 1.15) + 0.06 + lift + (n1(X / 2.3 + seed, Y / 2.3) - 0.5) * 0.16);
        this.px(x, y, ramp(tone, l));
      }
    }
    return this;
  }
  lumps(L: readonly (readonly [number, number, number, number])[], tone: Tone, dark: string, o?: Chip): this {
    return this.solid((x, y) => {
      let s = -1;
      for (const [a, b, r, q] of L) {
        const d = 1 - ((x - a) / r) ** 2 - ((y - b) / (r * q)) ** 2;
        if (d > 0) s = Math.max(s, Math.sqrt(d) * Math.min(r, 5));
      }
      return s;
    }, tone, dark, o);
  }
  /** An uncut crystal: a rough six-sided bar from its root to its broken tip. */
  bar(x0: number, y0: number, x1: number, y1: number, r: number, tone: Tone, dark: string, o: Chip = {}): this {
    const L = Math.hypot(x1 - x0, y1 - y0);
    const ux = (x1 - x0) / L;
    const uy = (y1 - y0) / L;
    return this.solid((x, y) => {
      const t = (x - x0) * ux + (y - y0) * uy;
      const s = -(x - x0) * uy + (y - y0) * ux;
      const end = L - t - Math.abs(s - r * 0.25) * 0.8;
      if (t < 0 || end < 0) return -1;
      const w = r * (1 + 0.1 * Math.sin(t * 1.4)) - Math.abs(s);
      return w < 0 ? -1 : 0.6 + Math.min(w, r * 0.55) * 1.5 + Math.min(end, 2) * 0.4;
    }, tone, dark, { chip: 0.22, size: 3, ...o });
  }
  /** A rough many-sided lump, higher towards the middle. */
  chunk(P: readonly P2[], tone: Tone, dark: string, o?: Chip): this {
    return this.solid((x, y) => {
      let m = 9;
      for (let i = 0; i < P.length; i++) {
        const [a, b] = P[i]!;
        const [p, q] = P[(i + 1) % P.length]!;
        m = Math.min(m, ((p - a) * (y - b) - (q - b) * (x - a)) / Math.hypot(p - a, q - b));
      }
      return m < 0 ? -1 : Math.min(m, 4) * 0.9;
    }, tone, dark, o);
  }
  /** The ground still gripping it. */
  bed(L: readonly (readonly P2[])[], seed: number): this {
    L.forEach((P, i) => this.chunk(P, STONE, "#120A10", { chip: 0.7, size: 4, seed: seed + i }));
    return this;
  }
  glint(x: number, y: number, r: number): this {
    const X = Math.round(x * this.s);
    const Y = Math.round(y * this.s);
    for (let i = -r; i <= r; i++) {
      this.px(X + i, Y, [255, 255, 255]);
      this.px(X, Y + i, [255, 255, 255]);
    }
    return this;
  }
  paint(c: Ctx): void {
    c.putImageData(new ImageData(this.d, this.W, this.H), 0, 0);
  }
}
const ORE = ["#02301C", "#077040", "#14BE6C", "#5CF7A2", "#DFFFEC"];
const ICE = ["#063A60", "#1088BC", "#2FDCFA", "#A6F8FF", "#FFFFFF"];
const ICE2 = ["#052C4E", "#0C78A8", "#22C8EE", "#8CF4FF", "#F4FFFF"];
const PINK = ["#5A0430", "#C01C66", "#FF3F8A", "#FF8ABB", "#FFF0F8"];
const NUGGET = ["#6A2E02", "#C47206", "#FFBA18", "#FFE266", "#FFFDE0"];
/** How much of its own board each is drawn at where it must fit its cell (goldrushRev 3); goldrushRev 4 draws it whole, the signed size. */
const FIND_FIT = [0.84, 0.84, 0.74, 0.63] as const;
/** Each find at `k` of its board. */
const FINDS: readonly ((k: number) => Find)[] = [
  // rough green ore, veined with plain stone
  (k) =>
    new Find(27, 23, k)
      .chunk([[1.6, 20], [4.4, 5.4], [13.6, 1.2], [25.4, 9.6], [22.4, 21.4]], ORE, "#021A10", { chip: 1.3, size: 6.6, seed: 6, lift: -0.1 })
      .bed([[[16.6, 3.4], [19.6, 5.6], [14.6, 11], [13.4, 17.4], [10.6, 17], [11.6, 10]], [[0.6, 15.6], [6, 13.6], [10.6, 17.4], [9.6, 22.4], [2, 22]], [[19, 17], [24.4, 14.6], [26.4, 19], [23, 22.4], [17.6, 22]]], 5)
      .glint(8, 7, 2)
      .glint(20, 11, 1),
  // blue crystal, uncut: a fan of rough bars out of the rock
  (k) =>
    new Find(28, 28, k)
      .bar(10, 24, 3.4, 9, 3.2, ICE2, "#021628", { seed: 9, lift: -0.05 })
      .bar(18, 24, 25, 10.6, 3.2, ICE2, "#021628", { seed: 12, lift: -0.08 })
      .bar(14, 26, 13.4, 1.4, 4.6, ICE, "#021628", { seed: 15 })
      .bed([[[3, 21], [9, 19.4], [14.4, 23], [13, 27.4], [4, 27]], [[14.6, 24.4], [20, 20.6], [25.6, 23], [24, 27.4], [14, 27.6]]], 8)
      .glint(12, 9, 2)
      .glint(5, 14, 1),
  // a broken geode, packed with raw pink crystal
  (k) =>
    new Find(32, 27, k)
      .chunk([[1.6, 11], [7, 4], [15, 1.6], [25, 3.4], [30.6, 10.6], [29, 19], [21, 25.4], [9, 25], [2.6, 19]], STONE, "#120A10", { chip: 0.9, size: 4.4, seed: 21 })
      .lumps([[16, 13, 12, 0.78]], ["#3A0220", "#8A0F4C", "#C41E6C", "#E8488C", "#FF7CB2"], "#2A0216", { chip: 0.8, seed: 23 })
      .bar(8.6, 19, 7.4, 6.4, 3.2, PINK, "#30021A", { seed: 24, lift: -0.04 })
      .bar(23.6, 19, 25, 6.8, 3.2, PINK, "#30021A", { seed: 25, lift: -0.08 })
      .bar(16.2, 22, 16, 2.4, 4.4, PINK, "#30021A", { seed: 28 })
      .bed([[[2, 17], [8, 16.4], [14, 20.6], [12.6, 26], [6, 24.6]], [[13.6, 22], [20, 19.6], [26.6, 16.4], [30, 17.6], [25, 24.4], [14, 26.2]]], 13)
      .glint(15, 9, 2)
      .glint(24, 11, 1),
  // the most valuable: one great gold nugget
  (k) =>
    new Find(38, 32, k)
      .lumps([[12, 17, 9.8, 0.94], [22, 11.6, 9.8, 0.94], [28, 19, 8.4, 0.96], [18, 21, 9.4, 0.88], [13.4, 9, 5.4, 0.9]], NUGGET, "#3A1802", { chip: 1.1, size: 5.4, seed: 31 })
      .bed([[[1.6, 21], [7, 19.6], [12.6, 24.6], [11, 30.4], [3, 29]], [[24, 27], [30, 21.8], [36, 22], [36.4, 27.4], [31, 30.6], [24, 30.8]]], 17)
      .glint(17, 8, 2)
      .glint(29, 14, 1)
      .glint(9, 13, 1),
];

/* ── rocks, bedrock, dynamite and its crate ── */
const poly = (x: Ctx, P: readonly P2[], f: string): void => {
  x.fillStyle = f;
  x.beginPath();
  P.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b)));
  x.closePath();
  x.fill();
};
const outline = (x: Ctx, P: readonly P2[], col: string, w: number): void => {
  x.strokeStyle = col;
  x.lineWidth = w;
  x.beginPath();
  P.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b)));
  x.closePath();
  x.stroke();
};
function facets(x: Ctx, P: readonly P2[], k: number, tone: Tone, dark: string): void {
  const cx = P.reduce((a, p) => a + p[0], 0) / P.length;
  const cy = P.reduce((a, p) => a + p[1], 0) / P.length;
  const T = P.map(([a, b]): P2 => [lerp(cx, a, k), lerp(cy, b, k) - 0.4]);
  outline(x, P, dark, 2.4);
  P.forEach((p, i) => {
    const n = P[(i + 1) % P.length]!;
    const mx = (p[0] + n[0]) / 2 - cx;
    const my = (p[1] + n[1]) / 2 - cy;
    const d = Math.hypot(mx, my);
    poly(x, [p, n, T[(i + 1) % P.length]!, T[i]!], css(ramp(tone, clamp(0.5 - 0.5 * ((mx / d) * 0.6 + (my / d) * 0.8)))));
  });
  poly(x, T, css(ramp(tone, 0.62)));
  poly(x, [...T.slice(0, Math.ceil(T.length / 2) + 1), [cx, cy]], css(ramp(tone, 0.8)));
}
const box = (x: Ctx, a: number, b: number, w: number, h: number, q: string | Rgb): void => {
  x.fillStyle = typeof q === "string" ? q : css(q);
  x.fillRect(a, b, w, h);
};
/** Rocks come in two kinds by where they lie: a cracked brown block and a round grey boulder. Both blast alike. */
const rock = (kind: number): ArtCanvas | null =>
  pixelArt(`gr-rock${kind}`, N, N, 1, (x) => {
    x.lineJoin = "round";
    if (kind) {
      facets(x, [[6, 2], [14, 1.2], [19.6, 5], [20.8, 12], [18, 18.6], [11, 20.8], [4, 18.6], [1.2, 12], [2.2, 6]], 0.62, ["#2C2836", "#5A5468", "#8A849A", "#BCB6C6", "#E4E0EA"], "#120E1C");
      poly(x, [[12, 11], [15, 10], [16.4, 13], [13, 14.6]], "rgba(40,34,52,.75)");
      poly(x, [[6, 8], [8, 7.4], [8.6, 9.4], [6.6, 10]], "rgba(40,34,52,.6)");
      return;
    }
    facets(x, [[2, 3], [9, 1.2], [20, 2], [20.8, 12], [20, 20], [11, 20.8], [2, 20], [1.2, 11]], 0.7, ["#4A3428", "#7E5C44", "#AE8462", "#D8B08A", "#F2D8B8"], "#1E120C");
    x.strokeStyle = "#2A1910";
    x.lineWidth = 1.5;
    x.beginPath();
    for (const [first, ...L] of [[[8, 2], [10, 8], [6, 12], [9, 20]], [[10, 8], [16, 10], [20, 8]], [[16, 10], [15, 17]]] as P2[][]) {
      x.moveTo(...first!);
      for (const p of L) x.lineTo(...p);
    }
    x.stroke();
  });
export const bedrock = (): ArtCanvas | null =>
  sheet("gr-bed", N, N, 1, (x) => {
    box(x, 0, 0, N, N, "#070A1C");
    for (const [a, b, w, h] of [[1, 1, 12, 9], [14, 1, 7, 9], [1, 11, 7, 10], [9, 11, 12, 10]] as const) {
      for (let j = 0; j < h; j++) box(x, a, b + j, w, 1, ramp(["#566494", "#333E68", "#28325A", "#1B2242"], j / h));
      box(x, a, b, w, 1, "#93A4DC");
      box(x, a, b, 1, h, "#93A4DC");
      box(x, a, b + h - 1, w, 1, "#10152E");
      box(x, a + w - 1, b, 1, h, "#10152E");
    }
    for (const [a, b, w] of [[4, 4, 2], [12, 15, 3], [16, 5, 2]] as const) box(x, a, b, w, 1, "#6F80BA");
  });
/** Three sticks, a strap and a burning fuse: 19 × 22 art px from (a, b). The button, the crate and a placed charge draw it. */
export function dynamite(x: Ctx, a: number, b: number): void {
  for (const [i, u] of [[0, 1], [2, 1], [1, 0]] as const) {
    const X = a + i * 6;
    const Y = b + 6 + u;
    box(x, X - 1, Y - 1, 7, 15, "#2A0610");
    ["#FF9A84", "#FF5442", "#E22A28", "#B0161E", "#7C0C18"].forEach((q, k) => box(x, X + k, Y, 1, 13, q));
    box(x, X, Y, 5, 2, "#FFE3B4");
    box(x, X + 3, Y, 2, 2, "#D8A070");
    box(x, X, Y + 12, 5, 1, "#6A0A14");
  }
  box(x, a - 1, b + 11, 19, 4, "#1C0A14");
  box(x, a, b + 12, 17, 1, "#8A5A34");
  box(x, a, b + 13, 17, 1, "#5C3620");
  for (const [u, v] of [[8, 5], [8, 4], [9, 3], [10, 2], [11, 2]] as const) box(x, a + u, b + v, 1, 1, "#F2DDB0");
  for (const [u, v, q] of [[12, 0, "#FFB52E"], [11, 1, "#FFB52E"], [13, 1, "#FFB52E"], [12, 2, "#FF7A2E"], [14, 0, "#FF8A2E"], [12, 1, "#FFFFFF"], [13, 2, "#FFE46A"]] as const) box(x, a + u, b + v, 1, 1, q);
}
export const charge = (): ArtCanvas | null => sheet("gr-charge", 20, 22, 1, (x) => dynamite(x, 1, 1));
/** The supply crate: open, its planks split, held by broken stone, the dynamite standing up out of it. */
const crate = (whole: boolean): ArtCanvas | null =>
  pixelArt(whole ? "gr-crate4" : "gr-crate", 32, 32, whole ? 1 : 32 / 23, (x) => {
    const WOOD = ["#4A220C", "#7C4218", "#B06A2A", "#DC9A4C", "#FFD08A"];
    box(x, 4, 17, 24, 6, "#1E0C06");
    box(x, 5, 17, 22, 1, "#8A4E20");
    dynamite(x, 7, 1);
    box(x, 3, 20, 26, 11, "#1E0C06");
    for (const [Y, H0] of [[21, 4], [26, 4]] as const)
      for (let j = 0; j < H0; j++)
        for (let i = 4; i < 28; i++) box(x, i, Y + j, 1, 1, ramp(WOOD, clamp((j === 0 ? 0.95 : j === H0 - 1 ? 0.22 : 0.6 - j * 0.05) + (hash(i >> 2, Y + j, 5) - 0.5) * 0.28 - (i > 22 ? 0.1 : 0))));
    for (const a of [4, 24]) {
      box(x, a - 1, 19, 6, 12, "#1E0C06");
      for (let j = 0; j < 10; j++) for (let i = 0; i < 4; i++) box(x, a + i, 20 + j, 1, 1, ramp(WOOD, clamp(i === 0 || j === 0 ? 1 : i === 3 ? 0.35 : 0.72 - j * 0.02)));
    }
    for (const [a, b, q, z] of [[0, 24, 8, 7], [22, 25, 9, 6], [7, 27, 7, 4]] as const)
      for (let j = 0; j < z; j++)
        for (let i = 0; i < q; i++) {
          const e = (i === 0 || i === q - 1 ? 1 : 0) + (j === 0 || j === z - 1 ? 1 : 0);
          if (e < 2) box(x, a + i, b + j, 1, 1, e ? "#120A10" : ramp(["#3E2C34", "#6A5054", "#9C7E78", "#CDB2A2", "#E8D2C0"], clamp(0.85 - (j / z) * 0.7 - (i / q) * 0.3)));
        }
  });

/** What stands in a cell, in column `at`: a rock's kind goes by its column, so it keeps its look all the way down. `whole`
 * (goldrushRev 4): finds and crates at the signed size, drawn round the middle of their cell and out over its edges. */
export function objectArt(cell: number, at: number, whole = false): ArtCanvas | null {
  if (cell === GR2_ROCK) return rock(hash(at, 3, 71) < 0.45 ? 1 : 0);
  if (cell === GR2_CRATE) return crate(whole);
  const tier = cell - GR2_GEM;
  const make = FINDS[tier];
  if (!make) return null;
  if (whole) {
    const f = make(1);
    return sheet(`gr-find4${tier}`, f.W, f.H, 1, (c) => f.paint(c));
  }
  return sheet(`gr-find${tier}`, N + 2, N + 2, 1, (c) => {
    const f = make(FIND_FIT[tier]!);
    const own = artCanvas(f.W, f.H);
    const x = own && (artContext(own) as Ctx | null);
    if (!own || !x) return;
    f.paint(x);
    c.drawImage(own, Math.round((N + 2 - f.W) / 2), N + 2 - f.H);
  });
}

/** One find on its own, `k` times as fine (the performance box). */
export function findArt(tier: number, k: number): ArtCanvas | null {
  const f = FINDS[tier]?.((FIND_FIT[tier] ?? 1) * k);
  const art = f && artCanvas(f.W, f.H);
  const c = art && (artContext(art) as Ctx | null);
  if (!f || !art || !c) return null;
  f.paint(c);
  return art;
}

/* ── the digger: tracks, a gold body with one lamp-lit port, and most of all the drill, a steel spiral as wide as the tunnel ── */
const STEEL = ["#2B3360", "#5E6CA4", "#A8B8E4", "#EEF4FF", "#FFFFFF"];
const GOLD = ["#FFFBD0", "#FFE46A", "#FFBE1C", "#D07E0A", "#8A4604"];
/** Art px from the digger's middle to where the drill starts, and its length at rest: 24 px in all, its cell and 2 px over. */
export const DRILL_AT = 3;
export const DRILL_REST = 9;
const DRILL_R = 10;
const PHASES = 4;
const nuggets = (x: Ctx, L: readonly P2[]): void => {
  for (const [a, b] of L) {
    box(x, a - 1, b, 6, 4, "#7A3E02");
    box(x, a, b - 1, 4, 6, "#7A3E02");
    box(x, a, b, 4, 4, "#FFC21E");
    box(x, a, b, 2, 2, "#FFFBD0");
    box(x, a + 3, b + 3, 1, 1, "#D07E0A");
  }
};
/** The spiral, `len` long from its root on the left edge: broad steel turns stand proud of dark gold-lit grooves. */
export function drillArt(len: number, spin: number, upright: boolean): ArtCanvas | null {
  const L = DRILL_REST + Math.max(0, Math.round((len - DRILL_REST) / 3)) * 3;
  const ph = (((Math.round(spin * PHASES) % PHASES) + PHASES) % PHASES) / PHASES;
  const across = (DRILL_R + 1) * 2 + 1;
  return sheet(`gr-drill:${L}:${ph}:${upright}`, upright ? across : L + 1, upright ? L + 1 : across, 1, (x) => {
    const put = (i: number, v: number, q: string) => (upright ? box(x, v + DRILL_R + 1, i, 1, 1, q) : box(x, i, v + DRILL_R + 1, 1, 1, q));
    const turns = 1.4 + L * 0.095;
    const at = (i: number, v: number): readonly [number, number, boolean] | null => {
      const t = i / L;
      if (i < 0 || t >= 1) return null;
      const e = DRILL_R * (1 - t) ** 0.8 + 0.5;
      const u = v / e;
      const p = (((t * turns + u * 0.2 + ph) % 1) + 1) % 1;
      const on = p < 0.6;
      return Math.abs(v) <= (on ? e : e * 0.74) ? [u, p, on] : null;
    };
    for (let i = 0; i <= L; i++) {
      for (let v = -DRILL_R - 1; v <= DRILL_R + 1; v++) {
        const h = at(i, v);
        if (!h) {
          if (at(i, v - 1) || at(i, v + 1) || at(i - 1, v) || at(i + 1, v)) put(i, v, "#0A0C20");
          continue;
        }
        const [u, p, on] = h;
        const l = clamp(0.62 - u * 0.52 + (on ? (p < 0.14 ? 0.3 : p > 0.48 ? -0.22 : 0.04) : 0));
        put(i, v, css(on ? ramp(STEEL, Math.round(l * 6) / 6) : mix("#3A1E10", "#C87814", clamp(0.42 - u * 0.5))));
      }
    }
  });
}
/** The digger's body, 16 × 24: seen from the side (driving across) or from behind (on the shaft, drill at the foot). */
export function bodyArt(upright: boolean, load: number, hurt: boolean): ArtCanvas | null {
  const full = Math.min(3, load);
  return sheet(`gr-body:${upright}:${full}:${hurt}`, upright ? 24 : 16, upright ? 16 : 24, 1, (x) => {
    const gold = hurt ? ["#FFD8B0", "#F2A45A", "#D8702A", "#9C4414", "#5E2408"] : GOLD;
    if (upright) {
      nuggets(x, ([[5, 1], [14, 1], [10, 0]] as const).slice(0, full));
      for (const a of [0, 19]) {
        box(x, a, 1, 5, 14, "#0A0C20");
        for (let k = 2; k < 14; k += 3) {
          box(x, a + 1, k, 3, 2, "#8A98CC");
          box(x, a + 1, k, 3, 1, "#C8D4F4");
        }
      }
      box(x, 4, 3, 16, 11, "#2A1404");
      gold.forEach((q, i) => box(x, [5, 6, 9, 14, 17][i]!, 4, [1, 3, 5, 3, 2][i]!, 9, q));
      box(x, 5, 4, 14, 1, gold[0]!);
      box(x, 8, 5, 8, 7, "#2A1404");
      box(x, 9, 6, 6, 5, "#1470B4");
      box(x, 9, 6, 5, 4, "#35C4F4");
      box(x, 9, 6, 3, 2, "#BDF6FF");
      box(x, 9, 6, 1, 1, "#FFFFFF");
      box(x, 2, 12, 20, 4, "#0A0C20");
      ([["#FFFFFF", 3, 2], ["#EEF4FF", 5, 4], ["#A8B8E4", 9, 5], ["#5E6CA4", 14, 4], ["#2B3360", 18, 3]] as const).forEach(([q, a, w]) => box(x, a, 13, w, 2, q));
      return;
    }
    nuggets(x, ([[2, 2], [7, 2], [4, 0]] as const).slice(0, full));
    box(x, 0, 5, 14, 12, "#2A1404");
    gold.forEach((q, i) => box(x, 1, [6, 7, 9, 12, 15][i]!, 12, [1, 2, 3, 3, 1][i]!, q));
    box(x, 1, 6, 1, 9, gold[1]!);
    for (const k of [2, 5]) {
      box(x, k + 1, 13, 2, 1, "#2A1404");
      box(x, k, 14, 2, 1, "#2A1404");
    }
    box(x, 5, 6, 7, 6, "#2A1404");
    box(x, 6, 7, 5, 4, "#1470B4");
    box(x, 6, 7, 4, 3, "#35C4F4");
    box(x, 6, 7, 3, 1, "#BDF6FF");
    box(x, 6, 7, 1, 1, "#FFFFFF");
    box(x, 12, 2, 4, 19, "#0A0C20");
    (["#FFFFFF", "#EEF4FF", "#A8B8E4", "#5E6CA4", "#2B3360"] as const).forEach((q, i) => box(x, 13, [3, 5, 9, 13, 17][i]!, 2, [2, 4, 4, 4, 3][i]!, q));
    box(x, 0, 17, 15, 7, "#0A0C20");
    box(x, 1, 17, 13, 1, "#A8B8E4");
    for (let k = 1; k < 13; k += 4) {
      box(x, k, 19, 3, 3, "#8A98CC");
      box(x, k + 1, 20, 1, 1, "#1B2146");
    }
    for (let k = 1; k < 14; k += 2) box(x, k, 23, 1, 1, "#5E6CA4");
  });
}

/* ── goldrushRev 4's digger, the signed size: two and a half cells long ── */
/** The drill alone, `L` long and `R` half as wide at its root, its root on the left edge (or the top, upright). */
function auger4(upright: boolean, spin: number): ArtCanvas | null {
  const [L, R, turns] = upright ? [24, 12, 4] : [22, 13, 3.6];
  const ph = (((Math.round(spin * PHASES) % PHASES) + PHASES) % PHASES) / PHASES;
  const across = (R + 1) * 2 + 1;
  return sheet(`gr-auger4:${ph}:${upright}`, upright ? across : L, upright ? L : across, 1, (x) => {
    const put = (i: number, v: number, q: string) => (upright ? box(x, v + R + 1, i, 1, 1, q) : box(x, i, v + R + 1, 1, 1, q));
    const at = (i: number, v: number): readonly [number, number, boolean] | null => {
      const t = i / L;
      if (i < 0 || t >= 1) return null;
      const e = R * (1 - t) ** 0.86 + 0.6;
      const u = v / e;
      const p = (((t * turns + u * 0.2 + ph) % 1) + 1) % 1;
      const on = p < 0.6;
      return Math.abs(v) <= (on ? e : e * 0.74) ? [u, p, on] : null;
    };
    for (let i = 0; i <= L; i++) {
      for (let v = -R - 1; v <= R + 1; v++) {
        const h = at(i, v);
        if (!h) {
          if (at(i, v - 1) || at(i, v + 1) || at(i - 1, v) || at(i + 1, v)) put(i, v, "#0A0C20");
          continue;
        }
        const [u, p, on] = h;
        const l = clamp(0.62 - u * 0.52 + (on ? (p < 0.14 ? 0.3 : p > 0.48 ? -0.22 : 0.04) : 0));
        put(i, v, css(on ? ramp(STEEL, Math.round(l * 6) / 6) : mix("#3A1E10", "#C87814", clamp(0.42 - u * 0.5))));
      }
    }
  });
}
/** The body, collar on its right edge (33 × 30 dots, the drill's line 16 down) or at its foot (28 × 28, the drill's line 14 in). */
function body4(upright: boolean, load: number, hurt: boolean): ArtCanvas | null {
  const full = Math.min(3, load);
  return sheet(`gr-body4:${upright}:${full}:${hurt}`, upright ? 28 : 33, upright ? 28 : 30, 1, (x) => {
    const gold = hurt ? ["#FFD8B0", "#F2A45A", "#D8702A", "#9C4414", "#5E2408"] : GOLD;
    const steel = ["#FFFFFF", "#EEF4FF", "#A8B8E4", "#5E6CA4", "#2B3360"];
    if (upright) {
      for (const a of [0, 23]) {
        box(x, a, 1, 5, 24, "#0A0C20");
        box(x, a + 1, 0, 3, 26, "#0A0C20");
        for (let k = 2; k < 24; k += 3) {
          box(x, a + 1, k, 3, 2, "#8A98CC");
          box(x, a + 1, k, 3, 1, "#C8D4F4");
        }
      }
      box(x, 4, 1, 20, 24, "#2A1404");
      gold.forEach((q, i) => box(x, [5, 6, 9, 16, 20][i]!, 2, [1, 3, 7, 4, 3][i]!, 22, q));
      box(x, 5, 2, 18, 1, gold[0]!);
      box(x, 6, 4, 16, 1, gold[4]!);
      for (const [a, b, w, h, q] of [[9, 7, 11, 13, "#2A1404"], [8, 9, 13, 9, "#2A1404"], [10, 8, 9, 11, "#1470B4"], [9, 10, 11, 7, "#1470B4"], [10, 9, 8, 8, "#35C4F4"], [10, 9, 5, 4, "#BDF6FF"], [10, 9, 2, 2, "#FFFFFF"]] as const) box(x, a, b, w, h, q);
      for (const k of [6, 20]) box(x, k, 21, 2, 2, "#FFFBE0");
      nuggets(x, ([[7, 2], [16, 2], [12, 1]] as const).slice(0, full));
      box(x, 2, 23, 24, 5, "#0A0C20");
      steel.forEach((q, i) => box(x, [3, 5, 9, 16, 21][i]!, 24, [2, 4, 7, 5, 4][i]!, 3, q));
      return;
    }
    nuggets(x, ([[8, 4], [13, 4], [18, 5]] as const).slice(0, full));
    box(x, 1, 8, 27, 16, "#2A1404");
    gold.forEach((q, i) => box(x, 2, [9, 10, 13, 18, 21][i]!, 25, [1, 3, 5, 3, 2][i]!, q));
    box(x, 2, 9, 1, 14, gold[1]!);
    for (const k of [3, 7, 11]) {
      box(x, k + 1, 19, 2, 1, "#2A1404");
      box(x, k, 20, 2, 2, "#2A1404");
    }
    for (const [a, b, w, h, q] of [[13, 8, 11, 11, "#2A1404"], [12, 10, 13, 7, "#2A1404"], [14, 9, 9, 9, "#1470B4"], [13, 11, 11, 5, "#1470B4"], [14, 10, 8, 6, "#35C4F4"], [15, 10, 5, 3, "#BDF6FF"], [15, 10, 2, 2, "#FFFFFF"]] as const) box(x, a, b, w, h, q);
    box(x, 5, 2, 3, 7, "#2A1404");
    box(x, 6, 3, 1, 6, "#8A96C4");
    box(x, 27, 3, 6, 27, "#0A0C20");
    steel.forEach((q, i) => box(x, 28, [4, 6, 11, 18, 24][i]!, 4, [2, 5, 7, 6, 5][i]!, q));
    box(x, 28, 9, 4, 1, "#3A4474");
    box(x, 28, 23, 4, 1, "#171C3C");
    box(x, 0, 23, 29, 7, "#0A0C20");
    box(x, 1, 23, 27, 1, "#A8B8E4");
    for (let k = 3; k < 27; k += 5) {
      box(x, k, 25, 4, 4, "#8A98CC");
      box(x, k + 1, 26, 2, 2, "#1B2146");
    }
    for (let k = 2; k < 28; k += 3) box(x, k, 29, 1, 1, "#5E6CA4");
  });
}
/** Draws it round its middle, heading right (turned by the caller) or down: `back`, `front` and `tip` are the sim's (Gr4Body), so what
 * shows is what touches. Against rock the drill slides back behind the collar. */
export function drawDigger4(ctx: Ctx, upright: boolean, place: { back: number; front: number; tip: number }, load: number, hurt: boolean, spin: number): void {
  const body = body4(upright, load, hurt);
  const drill = auger4(upright, spin);
  if (!body || !drill) return;
  const out = place.tip - place.front;
  const long = upright ? drill.height : drill.width;
  if (upright) {
    if (out > 0) ctx.drawImage(drill, 0, long - out, drill.width, out, -13, place.front, drill.width, out);
    ctx.drawImage(body, -14, place.front - 28);
  } else {
    if (out > 0) ctx.drawImage(drill, long - out, 0, out, drill.height, place.front, -14, out, drill.height);
    ctx.drawImage(body, place.front - 33, -16);
  }
}

/* ── the depot and the dusk over it ── */
/** The roof, 92 × 22, and under it the two posts that carry it down to the ground (one cell more). */
export const depot = (): ArtCanvas | null =>
  sheet("gr-depot", 92, N * 2, 1, (c) => {
    for (const a of [12, 74]) {
      box(c, a, 21, 6, 23, "#1A0E2C");
      box(c, a + 1, 21, 4, 22, "#7A2A48");
      box(c, a + 1, 21, 1, 22, "#FF9A6A");
      for (let y = 26; y < 42; y += 6) box(c, a + 1, y, 4, 1, "#2A1838");
    }
    const roof = pixelArt("gr-roof", 92, 22, 1, (x) => {
      const g = x.createLinearGradient(0, 6, 0, 18);
      g.addColorStop(0, "#FF8A5A");
      g.addColorStop(0.4, "#D0463E");
      g.addColorStop(1, "#6A1A38");
      poly(x, [[0, 19], [13, 5.6], [79, 5.6], [92, 19]], "#1A0E2C");
      x.fillStyle = g;
      x.beginPath();
      for (const [a, b] of [[2, 18], [14, 6.8], [78, 6.8], [90, 18]] as const) x.lineTo(a, b);
      x.fill();
      for (let k = 0; k < 9; k++) poly(x, [[14 + k * 7.1, 6.8], [15 + k * 7.1, 6.8], [4 + k * 9.6, 18], [2.6 + k * 9.6, 18]], "rgba(60,8,40,.55)");
      box(x, 13, 5.4, 66, 1.4, "#FFE9A0");
      box(x, 36, 0.6, 20, 9, "#2A1838");
      box(x, 37, 1.4, 18, 7.4, "#FFD23A");
      box(x, 39, 3, 14, 4.2, "#8A4A04");
      poly(x, [[42, 6.6], [43.4, 3.6], [48.6, 3.6], [50, 6.6]], "#FFF6B8");
      box(x, 0, 18, 92, 4, "#2A1838");
      box(x, 1, 18.4, 90, 1.2, "#8C98C8");
    });
    if (roof) c.drawImage(roof, 0, 0);
  });
/** The dusk, `w` × `h` art px: violet down to warm red at the ground. */
export const dusk = (w: number, h: number): ArtCanvas | null =>
  sheet(`gr-dusk:${w}:${h}`, w, h, 1, (c) => {
    for (let y = 0; y < h; y++) box(c, 0, y, w, 1, ramp(["#1A0B4A", "#5A1C78", "#A83A84", "#FF7A6A"], y / h));
    for (let y = 0; y < h * 0.6; y++) for (let x = 0; x < w; x++) if (hash(x, y, 4) > 0.985) box(c, x, y, 1, 1, css("#FFF0E6", 0.4 + 0.6 * hash(x, y, 5)));
  });

/* ── the ground ── */
const f1 = fbm(3, 4);
const f2 = noise(8);
const f3 = fbm(21, 3);
const STONES = STRATA.map((s) => s.map((c) => rgb(c)));
/** Loose soil, packed clay full of stones, slate in beds, then great blocks of hard rock: it looks as hard as it is. */
function groundOf(v: Rgb, x: number, y: number, n: number, S: (k: number) => Rgb): Rgb {
  if (n === 0) return v;
  if (n === 1) {
    const i = Math.floor(x / 11);
    const j = Math.floor(y / 9);
    if (hash(i, j, 41) < 0.5) return v;
    const a = x - i * 11 - 3 - 5 * hash(i, j, 42);
    const b = y - j * 9 - 3 - 3 * hash(i, j, 43);
    const r = 1.6 + 1.9 * hash(i, j, 44);
    const d = Math.hypot(a / 1.3, b) - r;
    return d < 0 ? mix(S(0), S(b < -r * 0.15 ? 3 : 1), 0.55) : d < 1 && b > 0 ? mix(v, S(2), 0.75) : v;
  }
  if (n === 2) {
    const w = y + Math.sin(x / 19) * 2.4 + Math.sin(x / 7 + y / 40) * 0.8;
    const j = Math.floor(w / 8);
    const b = w - j * 8;
    const L = 19 + 12 * hash(j, 3, 51);
    const u = x + 40 * hash(j, 7, 52);
    const i = Math.floor(u / L);
    const k = hash(i, j, 53);
    if (b < 1 || u - i * L < 1) return mix(v, S(2), 0.9);
    const q = mix(v, S(k > 0.5 ? 1 : 2), 0.16 + 0.26 * Math.abs(k - 0.5));
    return b < 2 ? mix(q, S(3), 0.5) : b > 7 ? mix(q, S(2), 0.4) : q;
  }
  const z = 17;
  const I = Math.floor(x / z);
  const J = Math.floor(y / z);
  let m = 99;
  let m2 = 99;
  let id = 0;
  let up = false;
  for (let q = -1; q < 2; q++) {
    for (let p = -1; p < 2; p++) {
      const cx = (I + p + 0.15 + 0.7 * hash(I + p, J + q, 61)) * z;
      const cy = (J + q + 0.15 + 0.7 * hash(I + p, J + q, 62)) * z;
      const d = Math.abs(x - cx) * 0.86 + Math.abs(y - cy);
      if (d < m) {
        m2 = m;
        m = d;
        id = hash(I + p, J + q, 63);
        up = x - cx + y - cy < 0;
      } else if (d < m2) m2 = d;
    }
  }
  const e = m2 - m;
  if (e < 1.5) return mix(S(2), "#04060F", 0.35);
  if (e < 3.4) return up ? mix(S(1), S(3), 0.55) : mix(S(2), S(0), 0.25);
  const q = mix(mix(S(0), S(2), 0.35), S(1), 0.08 + 0.5 * id);
  return hash(x >> 1, y >> 1, 64) > 0.992 ? mix(S(3), "#FFFFFF", 0.4) : q;
}
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

export interface CaveCells {
  grid: readonly number[];
  rows: number;
}
/** How far (art px) a point lies from the middle line of the open tunnels round it; 99 when none is near. */
function tunnelDistance(cave: CaveCells, x: number, y: number, i: number, j: number): number {
  const open = (c: number, r: number) => r <= 0 || (c >= 0 && c < GR2_COLS && r < cave.rows && cave.grid[r * GR2_COLS + c] === GR2_EMPTY);
  let best = 99;
  for (let r = j - 1; r <= j + 1; r++) {
    for (let c = i - 1; c <= i + 1; c++) {
      if (r < 1 ? !(r === 0 && open(c, 1)) || c < 0 || c >= GR2_COLS : !open(c, r)) continue;
      const u = x - (c + 0.5) * N;
      const v = y - (r + 0.5) * N;
      const right = u >= 0 && open(c + 1, r) && r > 0;
      const left = u < 0 && open(c - 1, r) && c > 0 && r > 0;
      const under = v >= 0 && open(c, r + 1);
      const over = v < 0 && open(c, r - 1);
      const across = right || left;
      const along = under || over;
      const a = Math.abs(u);
      const b = Math.abs(v);
      // A square of four open cells is open right through (a blast's hole).
      if (across && along && a <= N && b <= N && open(c + (right ? 1 : -1), r + (under ? 1 : -1))) return 0;
      const a2 = Math.max(0, a - N);
      const b2 = Math.max(0, b - N);
      let d = Math.cbrt(a * a * a + b * b * b);
      if (across) d = Math.min(d, Math.cbrt(a2 * a2 * a2 + b * b * b));
      if (along) d = Math.min(d, Math.cbrt(a * a * a + b2 * b2 * b2));
      if (d < best) best = d;
    }
  }
  return best;
}
/** Bakes one cell of the cave, column `i` (−1 and 13 are the walls), row `j` (1 down; past the last is the floor). */
export function bakeCell(c: Ctx, cave: CaveCells, i: number, j: number): void {
  const im = c.createImageData(N, N);
  const X0 = i * N;
  const Y0 = j * N;
  const cell = i < 0 || i >= GR2_COLS || j >= cave.rows ? GR2_BED : cave.grid[j * GR2_COLS + i]!;
  const solid = cell === GR2_ROCK || cell === GR2_BED || cell >= GR2_GEM;
  // The ground's height, a pixel wider all round, for its slope.
  const w = N + 2;
  const high = new Float32Array(w * w);
  for (let b = 0; b < w; b++) for (let a = 0; a < w; a++) high[b * w + a] = f1((X0 + a - 1) / 11, (Y0 + b - 1) / 11) * 1.5 + f3((X0 + a - 1) / 4, (Y0 + b - 1) / 4) * 0.55;
  for (let a = 0; a < N; a++) {
    const x = X0 + a;
    const wave = (f1(x / 40, 3) - 0.5) * 26;
    for (let b = 0; b < N; b++) {
      const y = Y0 + b;
      const row = (y + wave) / N;
      let s0 = 0;
      while (s0 < 3 && row >= goldrush2LayerTop(s0 + 1, cave.rows)) s0++;
      const next = s0 < 3 ? goldrush2LayerTop(s0 + 1, cave.rows) - row : 99;
      const into = smooth(0.7, 0, next);
      const S = (k: number): Rgb => (into > 0 ? mix(STONES[s0]![k]!, STONES[s0 + 1]![k]!, into) : STONES[s0]![k]!);
      const deep = clamp((y - N) / 2000);
      const day = Math.exp(-Math.max(0, y - N) / 34) * 0.75;
      const lit = lerp(0.62, 0.42, deep);
      const lr = lit * 1.02 + day;
      const lg = lit * 0.94 + day * 0.86;
      const lb = lit * 1.12 + day * 0.86;
      const e = tunnelDistance(cave, x + 0.5, y + 0.5, i, j) - 9.9 - (f2(x / 5, y / 5) - 0.5) * 3;
      let v: Rgb;
      let q = 1;
      if (e < 0) {
        const n = f3(x / 7 + 40, y / 7);
        v = mix(S(2), "#0A0618", 0.52);
        q = (0.5 + 0.75 * n) * lerp(0.5, 1, clamp(-e / 5));
      } else {
        const o = (b + 1) * w + a + 1;
        const slope = clamp(0.5 - ((high[o + 1]! - high[o - 1]!) * 0.7 + high[o + w]! - high[o - w]!) * 1.15, 0, 1.2);
        const t = f1(x / 15 + 9, y / 9);
        v = mix(S(2), S(0), 0.35 + 0.65 * clamp(slope * 1.35));
        v = mix(v, S(1), clamp((slope - 0.55) * 1.5));
        if (t > 0.6) v = mix(v, S(3), (t - 0.6) * 1.2);
        const bi = Math.floor(x / 17);
        const bj = Math.floor(y / 15);
        if (hash(bi, bj, 12) > 0.72) {
          const ox = x - bi * 17 - 5 - 7 * hash(bi, bj, 13);
          const oy = y - bj * 15 - 5 - 5 * hash(bi, bj, 14);
          const rr = 2 + 2.2 * hash(bi, bj, 15);
          const dd = Math.hypot(ox / 1.25, oy) - rr;
          if (dd < 0) v = mix(S(1), S(oy < -rr * 0.2 ? 3 : 0), 0.6);
          else if (dd < 1 && oy > 0) v = mix(v, S(2), 0.7);
        }
        v = groundOf(v, x, y, s0, S);
        if (next < 0.12) v = mix(v, S(3), 0.45);
        // The tunnel's lip: a lit edge, then a dark seam.
        if (e < 1.3) q = 1.62;
        else if (e < 3.4) q = 0.72;
        if (y < N + 3) {
          v = mix(v, y < N + 1 ? "#7CF5C8" : "#1E9A86", 0.85);
          q = y < N + 1 ? 1.1 : 0.9;
        }
      }
      if (solid && e >= 0) {
        const o = Math.hypot(a + 0.5 - N / 2, b + 0.5 - N / 2);
        if (o < 13) q *= lerp(0.4, 1, smooth(8, 13, o));
      }
      const r = v[0] * lr * q;
      const g = v[1] * lg * q;
      const u = v[2] * lb * q;
      // Each tone a flat patch, with a checker where two meet.
      const l = Math.max(1, (r + g + u) / 3);
      const s = 15 + l * 0.05;
      const z = l / s;
      const f = z - Math.floor(z);
      const k = ((Math.floor(z) + (f > 0.3 + 0.4 * ((BAYER[(y & 3) * 4 + (x & 3)]! + 0.5) / 16) ? 1 : 0)) * s + 2) / l;
      const p = (b * N + a) * 4;
      im.data[p] = r * k;
      im.data[p + 1] = g * k;
      im.data[p + 2] = u * k;
      im.data[p + 3] = 255;
    }
  }
  c.putImageData(im, (i + 1) * N, j * N);
  if (cell !== GR2_BED) return;
  const stone = bedrock();
  if (stone) c.drawImage(stone, (i + 1) * N, j * N);
}

/* ── the two round keys and the dots, as pixel art on the mine's own grid ── */
function key(id: string, n: number, rim: Tone, face: Tone, icon: (x: Ctx) => void): ArtCanvas | null {
  return sheet(`gr-key:${id}`, n, n, 1, (x) => {
    const m = n / 2;
    for (let j = 0; j < n; j++) {
      for (let i = 0; i < n; i++) {
        const u = i + 0.5 - m;
        const v = j + 0.5 - m;
        const d = m - Math.hypot(u, v);
        if (d < 0) continue;
        const l = clamp(0.5 - ((u + v * 1.3) / m) * 0.42);
        box(x, i, j, 1, 1, d < 1.1 ? "#0A0716" : d < 3.2 ? ramp(rim, Math.round(l * 5) / 5) : d < 4.2 ? "#0A0716" : ramp(face, Math.round(clamp(0.62 - (v / m) * 0.55 + (d < 5.3 && v < 0 ? 0.3 : 0)) * 4) / 4));
      }
    }
    icon(x);
  });
}
export const TNT_KEY = 31;
export const HOME_KEY = 23;
export const tntKey = (): ArtCanvas | null => key("tnt", TNT_KEY, ["#5A1C10", "#B4501C", "#F0A030", "#FFE08A", "#FFFBE0"], ["#1E0714", "#34101E", "#4C1826", "#6E2630", "#A04438"], (x) => dynamite(x, 7, 3));
export const homeKey = (): ArtCanvas | null =>
  key("home", HOME_KEY, ["#12385C", "#2A78A8", "#58C4E8", "#B4F2FF", "#FFFFFF"], ["#071426", "#0C2440", "#14385C", "#1E527C", "#3C86AC"], (x) => {
    const L: [number, number][] = [];
    for (let k = 0; k <= 5; k++) for (const s of [-1, 1]) L.push([11 + s * k, 5 + k], [11 + s * k, 6 + k]);
    for (let y = 10; y <= 18; y++) L.push([10, y], [11, y], [12, y]);
    for (const [k, y] of [[2, 11], [2, 12], [3, 12], [3, 13]] as const) L.push([11 - k, y], [11 + k, y]);
    for (const [a, b] of L) box(x, a - 1, b, 3, 2, "#04101E");
    for (const [a, b] of L) box(x, a, b, 1, 1, b < 8 ? "#FFFFFF" : b < 14 ? "#D8F8FF" : "#9CE4FF");
  });
export const dotArt = (on: boolean): ArtCanvas | null =>
  sheet(`gr-dot:${on}`, 6, 6, 1, (x) => {
    box(x, 1, 0, 4, 6, "#0A0716");
    box(x, 0, 1, 6, 4, "#0A0716");
    box(x, 1, 1, 4, 4, on ? "#FFC22E" : "#4A3A5E");
    if (!on) return box(x, 2, 2, 2, 2, "#1A1028");
    box(x, 1, 1, 3, 3, "#FFE46A");
    box(x, 1, 1, 2, 2, "#FFFFFF");
    box(x, 4, 4, 1, 1, "#C8780E");
  });
