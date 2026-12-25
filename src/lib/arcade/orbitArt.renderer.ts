/**
 * Orbit's signed look, the pictures (the December 2026 looks build; docs/design/signed-dec-2026/orbit): the nebula, the
 * sun, the bare-metal craft, rocks and blasts rendered from the mockup's own scene, and its planets' maps, which are lit
 * here as the mockup's surface shader lights them (docs/design/game-art/action/orbit). orbitSun.renderer.ts places them.
 *
 * Display only. A picture is asked for the first time it is wanted and drawn once it has arrived; until then, and where
 * there is no `Image` (a check in Bun), the callers paint plain shapes.
 */
export type OrbitSheet = "sky" | "wide" | "sun" | "glow" | "kit" | "worlds" | "relief";
export type World = "terran" | "rose" | "ice" | "amber" | "lava" | "violet" | "moon";
type Ctx = CanvasRenderingContext2D;

type Sheet = HTMLCanvasElement | HTMLImageElement;
const images = new Map<OrbitSheet, Sheet | null>();
const waiting = new Set<() => void>();
let version = 0;
const arrived = () => {
  version++;
  for (const tell of waiting) tell();
};
/** Rises as pictures arrive: a scene painted once is painted again with them. */
export const orbitArtVersion = (): number => version;
/** Called as each picture arrives. Returns its undo. */
export function onOrbitArt(tell: () => void): () => void {
  waiting.add(tell);
  return () => waiting.delete(tell);
}
/**
 * A loaded sheet kept as a canvas: a browser scales a picture file's piece afresh for every new size it is drawn at, and
 * here every piece is a new size on every frame.
 */
function kept(img: HTMLImageElement): Sheet {
  const on = canvasOf(img.naturalWidth, img.naturalHeight);
  on?.g.drawImage(img, 0, 0);
  return on?.c ?? img;
}
/** A sheet once it has loaded, else null (its load is started). */
export function orbitImage(name: OrbitSheet): Sheet | null {
  if (!images.has(name)) {
    if (typeof Image === "undefined") return null;
    images.set(name, null);
    const img = new Image();
    img.decoding = "async";
    img.onload = () => {
      images.set(name, kept(img));
      arrived();
    };
    img.onerror = arrived;
    img.src = `/action/orbit/${name}.webp`;
  }
  return images.get(name) ?? null;
}
const PLAY_SHEETS: OrbitSheet[] = ["sky", "sun", "glow", "kit", "worlds", "relief"];
/** Asks for the play screen's pictures; each tells onOrbitArt's listeners as it arrives. */
export function preloadOrbitArt(): void {
  for (const n of PLAY_SHEETS) orbitImage(n);
}
/** Resolves once every picture the play screen uses has loaded or failed (at most four seconds). */
export function orbitArtReady(): Promise<void> {
  if (typeof Image === "undefined") return Promise.resolve();
  let left = PLAY_SHEETS.filter((n) => !orbitImage(n)).length;
  if (!left) return Promise.resolve();
  return new Promise((done) => {
    const undo = onOrbitArt(() => {
      if (--left <= 0) finish();
    });
    const timer = setTimeout(() => finish(), 4000);
    const finish = () => {
      undo();
      clearTimeout(timer);
      done();
    };
  });
}

function canvasOf(w: number, h: number): { c: HTMLCanvasElement; g: Ctx } | null {
  if (typeof document === "undefined") return null;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d");
  return g ? { c, g } : null;
}

/** A soft round light in one colour, drawn at any size. */
const glows = new Map<string, HTMLCanvasElement | null>();
export function glowOf(rgb: string): HTMLCanvasElement | null {
  let made = glows.get(rgb);
  if (made === undefined) {
    const on = canvasOf(96, 96);
    if (on) {
      const f = on.g.createRadialGradient(48, 48, 0, 48, 48, 48);
      for (const [t, a] of [[0, 1], [0.16, 0.66], [0.36, 0.3], [0.62, 0.09], [1, 0]] as const) f.addColorStop(t, `rgba(${rgb},${a})`);
      on.g.fillStyle = f;
      on.g.fillRect(0, 0, 96, 96);
    }
    made = on?.c ?? null;
    glows.set(rgb, made);
  }
  return made;
}

/** The exhaust: a plume 64 wide and 128 long, its root at the top, white-hot inside its own colour. */
const plumes = new Map<string, HTMLCanvasElement | null>();
export function plumeOf(rgb: string): HTMLCanvasElement | null {
  let made = plumes.get(rgb);
  if (made === undefined) {
    const on = canvasOf(64, 128);
    if (on) {
      const [r, g, b] = rgb.split(",").map(Number) as [number, number, number];
      const id = on.g.createImageData(64, 128);
      for (let y = 0; y < 128; y++) {
        const t = (y + 0.5) / 128;
        const w = 0.4 + (0.05 - 0.4) * t ** 0.75;
        for (let x = 0; x < 64; x++) {
          const d = Math.abs((x + 0.5) / 32 - 1);
          const outer = Math.exp(-((d / w) ** 2) * 1.8) * (1 - t) ** 1.3;
          const inner = Math.exp(-((d / (w * 0.7)) ** 2) * 2) * (1 - t) ** 2;
          const core = Math.exp(-((d / (w * 0.42)) ** 2) * 2) * Math.max(1 - t * 1.7, 0) ** 1.1;
          const a = Math.min(1, outer + inner * 0.7 + core) * Math.min(1, t / 0.03);
          const white = Math.min(1, inner * 0.45 + core * 0.9);
          const o = (y * 64 + x) * 4;
          id.data[o] = r + (255 - r) * white;
          id.data[o + 1] = g + (255 - g) * white;
          id.data[o + 2] = b + (255 - b) * white;
          id.data[o + 3] = a * 255;
        }
      }
      on.g.putImageData(id, 0, 0);
    }
    made = on?.c ?? null;
    plumes.set(rgb, made);
  }
  return made;
}

/** The river of lit dust between worlds: 32 wide, 256 long, running on from its foot to its head. */
let river: HTMLCanvasElement | null | undefined;
export const RIVER = { w: 32, h: 256 } as const;
export function riverStrip(): HTMLCanvasElement | null {
  if (river !== undefined) return river;
  const on = canvasOf(RIVER.w, RIVER.h * 2);
  if (on) {
    const id = on.g.createImageData(RIVER.w, RIVER.h * 2);
    const hash = (x: number, y: number) => {
      const h = Math.imul((x * 374761 + (((y % 64) + 64) % 64) * 668265) ^ 0x5bf03635, 0x85ebca6b) >>> 0;
      return ((h ^ (h >>> 13)) >>> 0) / 4294967295;
    };
    const noise = (x: number, y: number, wrap: number) => {
      const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
      const at = (i: number, j: number) => hash(xi + i + wrap * 97, (yi + j) % wrap);
      return (at(0, 0) * (1 - sx) + at(1, 0) * sx) * (1 - sy) + (at(0, 1) * (1 - sx) + at(1, 1) * sx) * sy;
    };
    for (let y = 0; y < RIVER.h * 2; y++)
      for (let x = 0; x < RIVER.w; x++) {
        const u = (x + 0.5) / 16 - 1, s = (y % RIVER.h) / RIVER.h;
        const flow = noise(u * 1.6 + 3, s * 6, 6) * 0.65 + noise(u * 3 + 7, s * 13, 13) * 0.35;
        const fine = noise(u * 6 + 11, s * 26, 26);
        const k = (1 - Math.min(1, Math.abs(u))) ** 1.8 * (0.45 + 0.95 * Math.min(1, Math.max(0, (flow - 0.3) / 0.5))) * (0.7 + 0.6 * fine);
        const o = (y * RIVER.w + x) * 4;
        id.data.set([58 + 60 * k, 118 + 62 * k, 255, Math.min(1, k * 0.8) * 255], o);
      }
    on.g.putImageData(id, 0, 0);
  }
  river = on?.c ?? null;
  return river;
}

/** The dim rocks far below the course: the kit's own, in the dark. */
let dim: HTMLCanvasElement | null | undefined;
export function dimRocks(): HTMLCanvasElement | null {
  if (dim) return dim;
  const kit = orbitImage("kit");
  const on = kit ? canvasOf(ROCKS.n * ROCKS.cell, ROCKS.cell) : null;
  if (!kit || !on) return null;
  on.g.drawImage(kit, ROCKS.x, ROCKS.y, ROCKS.n * ROCKS.cell, ROCKS.cell, 0, 0, ROCKS.n * ROCKS.cell, ROCKS.cell);
  on.g.globalCompositeOperation = "source-atop";
  on.g.fillStyle = "rgba(10,7,26,0.72)";
  on.g.fillRect(0, 0, ROCKS.n * ROCKS.cell, ROCKS.cell);
  dim = on.c;
  return dim;
}

/* The kit sheet's places (docs/design/game-art/action/orbit/pack.py). */
export const CRAFT = { cell: 148, headings: 24, unit: (148 * 0.82) / 2.62 } as const;
export const ROCKS = { x: 0, y: 888, cell: 72, n: 8, unit: 72 * 0.36 } as const;
export const BITS = { x: 576, y: 888, cell: 148 } as const;
export const BOOMS = [[1024, 888, 130, 120], [1156, 888, 130, 120], [1288, 888, 130, 120]] as const;
export const SMOKE = [1424, 888, 120, 120] as const;

/* ============================== The worlds, lit ============================== */

export interface Look {
  air: readonly [number, number, number];
  h: number;
  bump: number;
  gloss?: number;
  sea?: 1;
  hot?: 1;
}
export const ORDER: readonly World[] = ["terran", "rose", "ice", "amber", "lava", "violet", "moon"];
export const LOOKS: Record<World, Look> = {
  violet: { air: [167, 123, 255], h: 0.1, bump: 0.5 },
  amber: { air: [255, 194, 122], h: 0.1, bump: 0.5 },
  rose: { air: [255, 143, 192], h: 0.085, bump: 1 },
  ice: { air: [143, 220, 255], h: 0.1, bump: 0.9, gloss: 0.5 },
  terran: { air: [95, 180, 255], h: 0.12, bump: 1, sea: 1 },
  lava: { air: [255, 122, 58], h: 0.09, bump: 1, hot: 1 },
  moon: { air: [136, 144, 184], h: 0.02, bump: 1 },
};
const LINEAR = Float32Array.from({ length: 256 }, (_, i) => (i / 255 <= 0.04045 ? i / 255 / 12.92 : ((i / 255 + 0.055) / 1.055) ** 2.4));
const ENCODE = Uint8Array.from({ length: 1025 }, (_, i) => {
  const v = i / 1024;
  return Math.round(255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055));
});
const step01 = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const unit = (v: readonly number[]): [number, number, number] => {
  const l = Math.hypot(v[0]!, v[1]!, v[2]!) || 1;
  return [v[0]! / l, v[1]! / l, v[2]! / l];
};
/** The play camera looks down on a world by about this much; a world direction (x right, y up, z towards us) as it sees it. */
const TILT = 0.7;
const seen = ([x, y, z]: readonly [number, number, number]) => unit([x, y * Math.cos(TILT) - z * Math.sin(TILT), y * Math.sin(TILT) + z * Math.cos(TILT)]);
const KEY = seen([0.62, 0.78, 0.26]);
const cross = (a: readonly number[], b: readonly number[]) => [a[1]! * b[2]! - a[2]! * b[1]!, a[2]! * b[0]! - a[0]! * b[2]!, a[0]! * b[1]! - a[1]! * b[0]!] as const;

/** What of the light does not change as a world turns: worked out once for a size and a lean. */
interface Globe {
  n: number;
  /** Of the box's half, the share the globe's radius takes. */
  half: number;
  at: Int32Array;
  lon: Float32Array;
  row: Uint8Array;
  /** The light along the surface's own east, north and out; the half-way direction the same. */
  le: Float32Array;
  ln: Float32Array;
  lo: Float32Array;
  he: Float32Array;
  hn: Float32Array;
  ho: Float32Array;
  nv: Float32Array;
}
const HALF = 1.3;
const globes = new Map<string, Globe>();
function globeOf(n: number, lean: number): Globe {
  const id = `${n}:${lean}`;
  const had = globes.get(id);
  if (had) return had;
  const axis = seen([0.35 - lean * 0.3, 0.9, 0.2]);
  // The axes across a world leaning this way: Y taken to `axis` by the shortest turn (as the mockup's quaternion does).
  const w = 1 + axis[1], qx = axis[2], qz = -axis[0], ql = Math.hypot(w, qx, qz) || 1, W = w / ql, X = qx / ql, Z = qz / ql;
  const back = (v: readonly number[]) => {
    // v turned by the inverse of (X, 0, Z, W).
    const x = -X, z = -Z, tx = 2 * (0 * v[2]! - z * v[1]!), ty = 2 * (z * v[0]! - x * v[2]!), tz = 2 * (x * v[1]! - 0 * v[0]!);
    return [v[0]! + W * tx + (0 * tz - z * ty), v[1]! + W * ty + (z * tx - x * tz), v[2]! + W * tz + (x * ty - 0 * tx)] as const;
  };
  const H = unit([KEY[0], KEY[1], KEY[2] + 1]);
  const at: number[] = [], lon: number[] = [], row: number[] = [], le: number[] = [], ln: number[] = [], lo: number[] = [], he: number[] = [], hn: number[] = [], ho: number[] = [], nv: number[] = [];
  const dot = (a: readonly number[], b: readonly number[]) => a[0]! * b[0]! + a[1]! * b[1]! + a[2]! * b[2]!;
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const x = ((i + 0.5) / n * 2 - 1) * HALF, y = -((j + 0.5) / n * 2 - 1) * HALF, r2 = x * x + y * y;
      if (r2 >= 1) continue;
      const N = [x, y, Math.sqrt(1 - r2)] as const, E = unit(cross(axis, N)), U = cross(N, E), l = back(N);
      at.push(j * n + i);
      lon.push(Math.atan2(l[2], -l[0]) / (2 * Math.PI));
      row.push(Math.min(127, Math.floor((Math.acos(Math.max(-1, Math.min(1, l[1]))) / Math.PI) * 128)));
      le.push(dot(E, KEY));
      ln.push(dot(U, KEY));
      lo.push(dot(N, KEY));
      he.push(dot(E, H));
      hn.push(dot(U, H));
      ho.push(dot(N, H));
      nv.push(N[2]);
    }
  const f = (a: number[]) => Float32Array.from(a);
  const made: Globe = { n, half: HALF, at: Int32Array.from(at), lon: f(lon), row: Uint8Array.from(row), le: f(le), ln: f(ln), lo: f(lo), he: f(he), hn: f(hn), ho: f(ho), nv: f(nv) };
  globes.set(id, made);
  return made;
}

interface Maps {
  colour: Uint8ClampedArray;
  relief: Uint8ClampedArray;
}
let maps: Maps | null = null;
const CW = 512, CH = 256, RW = 256, RH = 128;
function mapsNow(): Maps | null {
  if (maps) return maps;
  const a = orbitImage("worlds"), b = orbitImage("relief");
  if (!a || !b) return null;
  const ca = canvasOf(a.width, a.height), cb = canvasOf(b.width, b.height);
  if (!ca || !cb) return null;
  ca.g.drawImage(a, 0, 0);
  cb.g.drawImage(b, 0, 0);
  maps = { colour: ca.g.getImageData(0, 0, a.width, a.height).data, relief: cb.g.getImageData(0, 0, b.width, b.height).data };
  return maps;
}

/** One world lit as the mockup's shader lights it (planets.js), painted into `out`. */
function paintGlobe(out: Ctx, id: ImageData, world: World, globe: Globe, turn: number, m: Maps): void {
  const look = LOOKS[world], which = ORDER.indexOf(world), d = id.data, n = globe.n;
  const [ar, ag, ab] = look.air.map((v) => LINEAR[v]!) as [number, number, number];
  d.fill(0);
  // The air: a thin shell of light round the edge, strongest towards the sun.
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const x = ((i + 0.5) / n * 2 - 1) * HALF, y = -((j + 0.5) / n * 2 - 1) * HALF, r = Math.hypot(x, y);
      if (r < 0.985 || r > HALF) continue;
      const nl = (x * KEY[0] + y * KEY[1]) / r;
      const edge = 1 - step01(0.75, 1, (r - 1) / Math.min(HALF - 1, look.h * 2.2));
      const a = Math.min(1, Math.exp((-Math.max(r - 1, 0) / look.h) * 3.2) * edge * (step01(-0.55, 0.75, nl) * 1.15 + 0.05));
      const o = (j * n + i) * 4;
      d[o] = look.air[0];
      d[o + 1] = look.air[1];
      d[o + 2] = look.air[2];
      d[o + 3] = a * 255;
    }
  const spin = turn / (2 * Math.PI), soft = 2.4 / (n / (2 * HALF));
  for (let k = 0; k < globe.at.length; k++) {
    let u = globe.lon[k]! - spin;
    u -= Math.floor(u);
    const row = globe.row[k]!, cx = (u * CW) | 0, co = ((which * CH + row * 2) * CW + cx) * 4, rx = (u * RW) | 0;
    const ro = ((which * RH + row) * RW + rx) * 4;
    const cr = LINEAR[m.colour[co]!]!, cg = LINEAR[m.colour[co + 1]!]!, cb = LINEAR[m.colour[co + 2]!]!;
    let nx = (m.relief[ro]! / 127.5 - 1) * look.bump * 2.2, ny = (m.relief[ro + 1]! / 127.5 - 1) * look.bump * 2.2, nz = m.relief[ro + 2]! / 127.5 - 1;
    const len = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
    nx /= len;
    ny /= len;
    nz /= len;
    const nl0 = globe.lo[k]!, nl = nx * globe.le[k]! + ny * globe.ln[k]! + nz * nl0;
    let lit = Math.max(nl, 0) * step01(-0.1, 0.12, nl0);
    const cloud = look.sea ? m.relief[((7 * RH + row) * RW + ((rx + 5) % RW)) * 4]! / 255 : 0;
    if (cloud) lit *= 1 - 0.2 * cloud * (1 - cloud);
    const sea = look.sea ? step01(0.02, 0.16, cb - Math.max(cr, cg * 0.82)) : 0;
    const shine = sea * 1.3 + (look.gloss ?? 0) * 0.35;
    const sp = shine ? Math.max(nx * globe.he[k]! + ny * globe.hn[k]! + nz * globe.ho[k]!, 0) ** (sea ? 80 : 38) * shine * step01(-0.12, 0.28, nl0) * (1 - cloud) : 0;
    const warm = step01(0, 0.45, nl0), wg = 0.62 + 0.38 * warm, wb = 0.38 + 0.62 * warm, on = lit * 1.85;
    let r = cr * (1.12 * on + 0.0103) + sp * 1.12, g = cg * (1.03 * wg * on + 0.0176) + sp * 1.03, b = cb * (0.94 * wb * on + 0.0802) + sp * 0.94;
    if (cloud) {
      const kk = cloud * 0.92, white = Math.max(nl0, 0) * 1.45 + 0.03;
      r += (1.12 * white + 0.01 - r) * kk;
      g += (1.03 * wg * white + 0.018 - g) * kk;
      b += (0.94 * wb * white + 0.08 - b) * kk;
    }
    if (look.hot) {
      const eo = ((8 * RH + row) * RW + rx) * 4, e = 2.1 * (1 - 0.35 * step01(-0.12, 0.28, nl0));
      r += LINEAR[m.relief[eo]!]! * e;
      g += LINEAR[m.relief[eo + 1]!]! * e;
      b += LINEAR[m.relief[eo + 2]!]! * e;
    }
    const nv = globe.nv[k]!, rim = (1 - nv) ** 2.6 * 0.85 * step01(-0.35, 0.35, nl0), sky = 0.15 + 1.25 * step01(-0.25, 0.7, nl0);
    r += (ar * sky * 1.12 - r) * rim;
    g += (ag * sky * 1.03 - g) * rim;
    b += (ab * sky * 0.94 - b) * rim;
    // The mockup's neutral tone curve.
    const low = Math.min(r, g, b), off = low < 0.08 ? low - 6.25 * low * low : 0.04;
    r -= off;
    g -= off;
    b -= off;
    const peak = Math.max(r, g, b);
    if (peak > 0.76) {
      const top = 1 - 0.0576 / (peak + 0.24 - 0.76), q = top / peak, to = 1 - 1 / (0.15 * (peak - top) + 1);
      r = r * q + (top - r * q) * to;
      g = g * q + (top - g * q) * to;
      b = b * q + (top - b * q) * to;
    }
    const o = globe.at[k]! * 4, edge = Math.min(1, nv / soft + 0.25);
    d[o] = ENCODE[Math.min(1024, Math.max(0, (r * 1024) | 0))]!;
    d[o + 1] = ENCODE[Math.min(1024, Math.max(0, (g * 1024) | 0))]!;
    d[o + 2] = ENCODE[Math.min(1024, Math.max(0, (b * 1024) | 0))]!;
    d[o + 3] = Math.max(d[o + 3]!, edge * 255);
  }
  out.putImageData(id, 0, 0);
}

interface Lit {
  c: HTMLCanvasElement;
  g: Ctx;
  id: ImageData;
  world: World;
  size: number;
  turn: number;
  used: number;
}
const lit = new Map<string, Lit>();
const SIZES = [24, 44, 80, 136, 200] as const;
interface Ask {
  key: string;
  world: World;
  lean: number;
  turn: number;
  size: number;
  need: number;
}
const asks: Ask[] = [];
/** Globe px lit in a frame at the most: about one near world, or a handful of far ones. */
const PER_FRAME = 34_000;
let clock = 0;
function light(ask: Ask, m: Maps): Lit | null {
  const n = Math.ceil(ask.size * HALF);
  let had = lit.get(ask.key);
  if (!had || had.size !== ask.size) {
    const on = canvasOf(n, n);
    if (!on) return null;
    had = { c: on.c, g: on.g, id: on.g.createImageData(n, n), world: ask.world, size: ask.size, turn: ask.turn, used: clock };
    lit.set(ask.key, had);
  }
  paintGlobe(had.g, had.id, ask.world, globeOf(n, ask.lean), ask.turn, m);
  had.world = ask.world;
  had.turn = ask.turn;
  return had;
}
let beganAt = 0;
/** Called once a frame, before the worlds are drawn: lights those most in need of it, as many as a frame can pay for. */
export function beginWorlds(): void {
  const now = performance.now(), gap = now - beganAt;
  beganAt = now;
  clock++;
  // A frame already running late turns no world; a new size still comes at once.
  if (gap > 26 && gap < 600 && clock % 4) for (let k = asks.length - 1; k >= 0; k--) if (asks[k]!.need < 1000) asks.splice(k, 1);
  const m = asks.length ? mapsNow() : null;
  if (m) {
    asks.sort((a, b) => b.need - a.need);
    let cost = 0;
    for (const ask of asks) {
      const px = ask.size * ask.size;
      if (cost && cost + px > PER_FRAME) continue;
      light(ask, m);
      cost += px;
    }
  }
  asks.length = 0;
  if (lit.size > 60) for (const [k, v] of lit) if (clock - v.used > 240) lit.delete(k);
}
/**
 * World `key`'s picture for about `px` device px of diameter, turned to `turn`. It asks to be lit afresh as it turns or
 * grows, and shows its last picture meanwhile (a small one at first). Null until its maps have loaded.
 */
export function worldSprite(key: string, world: World, lean: number, turn: number, px: number, lite: boolean): { c: HTMLCanvasElement; half: number } | null {
  const m = mapsNow();
  if (!m) return null;
  const want = lite ? Math.min(px, 80) : px, size = SIZES.find((s) => s >= want * 0.86) ?? SIZES[SIZES.length - 1]!;
  let had: Lit | null = lit.get(key) ?? null;
  if (!had || had.world !== world) had = light({ key, world, lean, turn, size: SIZES[0], need: 0 }, m);
  if (!had) return null;
  had.used = clock;
  const moved = Math.abs(turn - had.turn) * size;
  // A turn shows once it has moved about a map's texel at this size.
  if (had.size !== size) asks.push({ key, world, lean, turn, size, need: 1000 + size });
  else if (!lite && moved > 2.6) asks.push({ key, world, lean, turn, size, need: moved * size });
  return { c: had.c, half: HALF };
}
