/**
 * Gold Rush's art (goldrushRev 1, Retro, Dec 2026; docs/arcade-standard/goldrush.md), to the signed round-3 mockup
 * (docs/mockups/new-games-dec-2026/games/goldrush.md): a pixel cave drawn into a real low-res buffer, 10 × 10 art pixels
 * a cell, shown at a whole-ish scale (about 3 CSS px an art pixel) with nearest-neighbour sampling, so every pixel stays
 * crisp. Lighting is per pixel and ordered (4 × 4 Bayer) dithered into bands: the helmet lamp throws a cone ahead of the
 * digger and shrinks as the lamp runs down, daylight spills down the shaft, gems and the chamber's doors glow. A dusk sky
 * with two parallax ridges sits over the surface. Words over the world (the pills, LOOSE, LOCKED, the EXIT / DEEPER
 * signs and the finishes) are drawn in CSS px over the buffer.
 *
 * Display only: everything here reads the sim's state (src/lib/arcade/goldrush.ts) and never writes to it. Each cell
 * is drawn on its own 10 × 10 tile (the sprites fill their cell), so what the player sees is what the sim collides.
 */
import { withArcadeFx, type ArcadeFxSpec } from "./arcadeFx.renderer";
import { reducedMotion } from "./art.renderer";
import type { ArcadeGame, ArcadeInputEvent, CanvasSize } from "./engine";
import { drawHudPill, HUD_PILL_GAP, HUD_PILL_H, hudPillWidth } from "./hudPill.renderer";
import { hudInWorld } from "./hudPlacement";
import type { ArenaSceneView } from "./arenaScene.renderer";
import { RETRO_FONT } from "./retro.renderer";
import {
  goldrushGameFor,
  goldrushInChamber,
  goldrushOpen,
  goldrushQuota,
  goldrushScore,
  goldrushTrailHas,
  GR_ARM_PROP,
  GR_ARM_TNT,
  GR_BED,
  GR_DEPTHS,
  GR_DIRT,
  GR_EMPTY,
  GR_FALL_TICKS,
  GR_GEM,
  GR_HATCH,
  GR_LADDER,
  GR_LIVES,
  GR_PROP,
  GR_ROCK,
  GR_WOBBLE_TICKS,
  type GoldrushState,
} from "./goldrush";
import { isGoldrush2, type Goldrush2State } from "./goldrush2";
import type { Level } from "@/lib/levels/levels";

/** The world the stage maps pointers in (the art itself draws at the canvas's own size: portraitFill). */
export const GOLDRUSH_WORLD_W = 390;
/**
 * The world's height (Joe's review of #771, 19 Dec 2026: the live cave runs down to the controls, as the mockup): the
 * arena box of a 390 × 844 screen (header 52, control band 158, 8 + 16 px gaps), so there the cave fills it edge to
 * edge and to the controls. Every phone shows this same world at its own aspect (the arcade play-screen rule); where a
 * screen's box is wider for its height (375 × 667, a home-screen app) the cave's rock walls (goldrushScene) continue
 * beside it. The sim has no world size: the camera follows the digger whatever this is.
 */
export const GOLDRUSH_WORLD_H = 610;
export const GOLDRUSH_BG = "#07041a";

/** A cell, in art pixels. */
const T = 10;
/** Sky shown above the cave's top row at most (art px). */
const SKY = 34;

/* ───────────────────────── the pixel kit ───────────────────────── */

const BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
const bay = (x: number, y: number): number => BAY[((y & 3) << 2) | (x & 3)]!;
type Rgb = readonly [number, number, number];
const CCACHE = new Map<string, Rgb>();
function rgb(c: string | Rgb): Rgb {
  if (typeof c !== "string") return c;
  let v = CCACHE.get(c);
  if (!v) {
    v = [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
    CCACHE.set(c, v);
  }
  return v;
}
function mix(a: string | Rgb, b: string | Rgb, f: number): Rgb {
  const p = rgb(a);
  const q = rgb(b);
  return [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f, p[2] + (q[2] - p[2]) * f];
}
const clamp = (v: number, a: number, b: number): number => (v < a ? a : v > b ? b : v);

/** A deterministic hash in [0, 1) (no Math.random anywhere in the art). */
function hash2(x: number, y: number, s = 0): number {
  let n = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 2246822519 | 0)) | 0;
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}
/** Smooth value noise on a hashed lattice. */
function noise(seed: number): (x: number, y: number) => number {
  return (x, y) => {
    const i = Math.floor(x);
    const j = Math.floor(y);
    const fx = x - i;
    const fy = y - j;
    const sx = fx * fx * (3 - 2 * fx);
    const sy = fy * fy * (3 - 2 * fy);
    const a = hash2(i, j, seed);
    const b = hash2(i + 1, j, seed);
    const c = hash2(i, j + 1, seed);
    const d = hash2(i + 1, j + 1, seed);
    return a + (b - a) * sx + (c - a + (d - c - b + a) * sx) * sy;
  };
}

interface Pix {
  W: number;
  H: number;
  d: Float32Array;
  px(x: number, y: number, c: string | Rgb, a?: number): void;
  dpx(x: number, y: number, c: string | Rgb, a: number): void;
  add(x: number, y: number, c: string | Rgb, k: number): void;
  rect(x: number, y: number, w: number, h: number, c: string | Rgb, a?: number): void;
  line(x0: number, y0: number, x1: number, y1: number, c: string | Rgb): void;
  ring(cx: number, cy: number, r: number, c: string | Rgb): void;
  glow(cx: number, cy: number, r: number, c: string | Rgb, k: number, steps?: number): void;
  sprite(rows: readonly string[], pal: Readonly<Record<string, string>>, x: number, y: number, o?: { flip?: boolean; dark?: number; grey?: boolean }): void;
}

function makePix(W: number, H: number, d: Float32Array): Pix {
  const P: Pix = {
    W,
    H,
    d,
    px(x, y, c, a = 1) {
      x = Math.round(x);
      y = Math.round(y);
      if (x < 0 || y < 0 || x >= W || y >= H || a <= 0) return;
      const v = rgb(c);
      const i = (y * W + x) * 3;
      if (a >= 1) {
        d[i] = v[0];
        d[i + 1] = v[1];
        d[i + 2] = v[2];
      } else {
        d[i] = d[i]! + (v[0] - d[i]!) * a;
        d[i + 1] = d[i + 1]! + (v[1] - d[i + 1]!) * a;
        d[i + 2] = d[i + 2]! + (v[2] - d[i + 2]!) * a;
      }
    },
    dpx(x, y, c, a) {
      if (bay(Math.round(x) & 1023, Math.round(y) & 1023) < a) P.px(x, y, c);
    },
    add(x, y, c, k) {
      x = Math.round(x);
      y = Math.round(y);
      if (x < 0 || y < 0 || x >= W || y >= H || k <= 0) return;
      const v = rgb(c);
      const i = (y * W + x) * 3;
      d[i] = d[i]! + v[0] * k;
      d[i + 1] = d[i + 1]! + v[1] * k;
      d[i + 2] = d[i + 2]! + v[2] * k;
    },
    rect(x, y, w, h, c, a = 1) {
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) P.px(x + i, y + j, c, a);
    },
    line(x0, y0, x1, y1, c) {
      x0 = Math.round(x0);
      y0 = Math.round(y0);
      x1 = Math.round(x1);
      y1 = Math.round(y1);
      const dx = Math.abs(x1 - x0);
      const dy = -Math.abs(y1 - y0);
      const sx = x0 < x1 ? 1 : -1;
      const sy = y0 < y1 ? 1 : -1;
      let e = dx + dy;
      for (let n = 0; n < 4000; n++) {
        P.px(x0, y0, c);
        if (x0 === x1 && y0 === y1) break;
        const e2 = 2 * e;
        if (e2 >= dy) {
          e += dy;
          x0 += sx;
        }
        if (e2 <= dx) {
          e += dx;
          y0 += sy;
        }
      }
    },
    ring(cx, cy, r, c) {
      const n = Math.max(12, Math.round(r * 7));
      for (let i = 0; i <= n; i++) {
        const t = (i / n) * Math.PI * 2;
        P.px(cx + Math.cos(t) * r, cy + Math.sin(t) * r, c);
      }
    },
    glow(cx, cy, r, c, k, steps = 5) {
      for (let y = Math.floor(cy - r); y <= cy + r; y++)
        for (let x = Math.floor(cx - r); x <= cx + r; x++) {
          const dd = Math.hypot(x - cx, y - cy) / r;
          if (dd >= 1) continue;
          const v = k * (1 - dd) * (1 - dd);
          const q = Math.floor(v * steps + bay(x & 1023, y & 1023)) / steps;
          if (q > 0) P.add(x, y, c, q);
        }
    },
    sprite(rows, pal, x, y, o = {}) {
      const w = rows[0]!.length;
      x = Math.round(x);
      y = Math.round(y);
      for (let j = 0; j < rows.length; j++)
        for (let i = 0; i < w; i++) {
          const ch = rows[j]![o.flip ? w - 1 - i : i]!;
          if (ch === "." || !pal[ch]) continue;
          let c: Rgb = rgb(pal[ch]!);
          if (o.grey) {
            const g = c[0] * 0.3 + c[1] * 0.55 + c[2] * 0.15;
            c = [g * 0.8, g * 0.78, g * 0.72];
          }
          if (o.dark) c = mix(c, "#000000", o.dark);
          P.px(x + i, y + j, c);
        }
    },
  };
  return P;
}

/* ───────────────────────── sprites (the mockup's own) ───────────────────────── */

const SPR = {
  rock: {
    rows: ["...oooo...", ".ooHhhboo.", ".oHhhbbbso", "oHhhbbbbso", "ohhbbbcbso", "obbbbcbsdo", "obbbbbssdo", "obsbssddo.", ".oossdddo.", "..oooooo.."],
    pal: { o: "#120c22", H: "#f4f0ff", h: "#cfc8ec", b: "#958dc0", s: "#655d94", d: "#40386a", c: "#241e44" },
  },
  nugget: { rows: ["..oooo..", ".oWYYYo.", "oWYYYYGo", "oYYYYGGo", "oYYGGGDo", ".oGGGDo.", "..oooo.."], pal: { o: "#4a3008", W: "#fffbe0", Y: "#ffd84a", G: "#d9a21f", D: "#9a6a10" } },
  gem: { rows: ["..oooo..", ".oWwcCo.", "oWwccCdo", "oooooooo", ".owcCdo.", "..ocdo..", "...oo..."], pal: { o: "#05324a", W: "#ffffff", w: "#bff8ff", c: "#3de6ff", C: "#14a8d8", d: "#0a6aa0" } },
  digger: {
    rows: ["...hhhh...", "..hHHhhhL.", "..hhhhhhd.", "..sssses..", "..ssssss..", ".poooooop.", "ppoOooOop.", "ppoOooOok.", "..oo..oo..", "..bb..bb.."],
    pal: { h: "#ffd23f", H: "#fff6b0", L: "#ffffff", d: "#b88a14", s: "#f2b98d", e: "#1a1426", o: "#ff7a2f", O: "#c4501a", p: "#8a5a32", k: "#d3dbf0", b: "#2b2140" },
  },
  beetle: {
    rows: ["..........", "...oooo...", "..owwmmo..", ".owwmmmmoo", "owmmmmmMoe", "ommmmmMMoo", ".ommMMMMo.", "..oooooo..", ".l.l..l.l.", "l.l.l.l.l."],
    pal: { o: "#2a1038", w: "#ffa6e6", m: "#ff3fb4", M: "#a3126f", e: "#ffffff", l: "#2a1038" },
  },
  beetleR: { pal: { o: "#2a0a10", w: "#ff9a8a", m: "#ff3b3b", M: "#8f0f1c", e: "#ffffff", l: "#2a0a10" } },
  hatch: {
    rows: ["..oooooo..", ".oMmmmmMo.", "oMmRmmRmMo", "omm.ww.mmo", "omRwWWwRmo", "omRwWWwRmo", "omm.ww.mmo", "oMmRmmRmMo", ".oMmmmmMo.", "..oooooo.."],
    pal: { o: "#0a0818", M: "#9a96b8", m: "#5c5875", R: "#c9c4e0", w: "#3a3652", W: "#8f8aa8" },
  },
  /** Scenery: gold ore half-sunk in the dirt (never a gem: it digs away with its cell and counts for nothing). */
  ore: { rows: [".oooo.", "oWYYGo", "oYGGDo", ".oDDo."], pal: { o: "#3a2606", W: "#fff0b0", Y: "#e8c040", G: "#b8901c", D: "#7a5410" } },
  tnt: { rows: ["....f..", "...f...", ".RRRRR.", ".RwRwR.", ".RRRRR.", ".RwRwR.", ".RRRRR."], pal: { f: "#d9c08a", R: "#e0303c", w: "#ffd0d0" } },
} as const;
export const GOLDRUSH_TNT_SPRITE = SPR.tnt;
/**
 * Each cell sprite with where it sits in its 10 × 10 tile (art px) and how far it moves off it in play (a shaking
 * rock 1 px either way, a walking beetle's 1 px bob): goldrush-check holds every one inside its tile, give or take 2 px.
 */
export const GOLDRUSH_CELL_SPRITES: Readonly<Record<string, { rows: readonly string[]; x: number; y: number; move: number }>> = {
  rock: { rows: SPR.rock.rows, x: 0, y: 0, move: 1 },
  nugget: { rows: SPR.nugget.rows, x: 1, y: 2, move: 0 },
  gem: { rows: SPR.gem.rows, x: 1, y: 2, move: 0 },
  beetle: { rows: SPR.beetle.rows, x: 0, y: 0, move: 1 },
  hatch: { rows: SPR.hatch.rows, x: 0, y: 0, move: 0 },
  digger: { rows: SPR.digger.rows, x: 0, y: 0, move: 0 },
  /** Scenery ore sits 1–4 px in and 2–5 px down its dirt cell (oreSpot); this is the furthest. */
  ore: { rows: SPR.ore.rows, x: 4, y: 5, move: 0 },
};

/**
 * Where scenery ore sits (Joe's review of #771: "plenty of gold nuggets, so it never looks empty"): about one dealt dirt
 * cell in six, from the cave's own seed and depth, still dirt now. Display only: the sim never sees it, it scores
 * nothing and it digs away with its cell (gold crumbs). The gems are the bright nuggets that glint and glow.
 */
export function goldrushOreSpot(s: Pick<GoldrushState, "cave" | "grid" | "seed" | "depth">, c: number): { x: number; y: number } | null {
  if (s.cave.grid[c] !== GR_DIRT) return null;
  const C = s.cave.cols;
  const h = hash2(c % C, Math.floor(c / C), ((s.seed * 13 + s.depth * 101) | 0) & 0xffff);
  if (h >= 0.17) return null;
  return { x: 1 + Math.floor((h / 0.17) * 4), y: 2 + Math.floor(hash2(c, 7, s.depth) * 4) };
}
/** The Prop key's icon (8 × 8 art px), as the mockup's control band draws it. */
export const GOLDRUSH_PROP_ICON = {
  rows: ["hhhhhhhh", "HHHHHHHH", "..wBBb..", "..wBBb..", "..wBBb..", "..wBBb..", "..wBBb..", ".FFFFFF."],
  pal: { h: "#e0a060", H: "#b0743a", w: "#e0a060", B: "#b0743a", b: "#6a3a18", F: "#8a5428" },
} as const;

/** Dirt strata, top to bottom: [base, light, dark, speck]. */
const STRATA: readonly (readonly [string, string, string, string])[] = [
  ["#8e4c2c", "#bd7444", "#5c2f1c", "#e0a060"],
  ["#7c4033", "#a8604a", "#4a2420", "#cc8062"],
  ["#5a3a52", "#81607c", "#33223a", "#a98aa8"],
  ["#3f3a5c", "#625c86", "#24203a", "#8f8ac0"],
];

/**
 * The play screen past the world (ARENA_SCENE_GAMES; display only, painted once per size): the cave's dark rock walls
 * beside it and the bedrock under it, in the cave's own blocky pixels (3 world px a pixel, as the world's), the night
 * above, never a play object.
 */
export function goldrushScene(ctx: CanvasRenderingContext2D, view: ArenaSceneView): void {
  ctx.fillStyle = GOLDRUSH_BG;
  ctx.fillRect(view.left, view.top, view.right - view.left, Math.max(0, -view.top));
  const px = 3;
  const bed = STRATA[STRATA.length - 1]!;
  const x0 = Math.floor(view.left / px) * px;
  const y0 = 0;
  for (let y = y0; y < view.bottom; y += px) {
    // Deeper is darker: a quarter darker 200 world px down.
    const fade = Math.min(0.45, ((y - GOLDRUSH_WORLD_H) / 200) * 0.25);
    for (let x = x0; x < view.right; x += px) {
      if (y + px <= GOLDRUSH_WORLD_H && x >= 0 && x + px <= GOLDRUSH_WORLD_W) continue;
      const h = hash2(x / px, y / px, 31);
      // Beside the world: the rock the cave is cut into (the world's own margin colours); under it, bedrock.
      const tone = y < GOLDRUSH_WORLD_H ? (h < 0.7 ? "#1a0f22" : "#2a1a34") : h < 0.62 ? bed[2] : h < 0.9 ? bed[0] : h < 0.985 ? bed[1] : bed[3];
      ctx.fillStyle = tone!;
      ctx.fillRect(x, y, px, px);
    }
    if (fade > 0) {
      ctx.fillStyle = `rgba(7,4,26,${fade.toFixed(3)})`;
      ctx.fillRect(view.left, y, view.right - view.left, px);
    }
  }
}

/* ───────────────────────── the view ───────────────────────── */

export interface GoldrushView {
  /** CSS px an art pixel, the buffer's size in art px, the buffer's CSS offset. */
  K: number;
  aw: number;
  ah: number;
  ox: number;
  oy: number;
  /** The cave's left edge (art px) and the camera (art px from the cave's top row; negative shows the sky). */
  x0: number;
  cam: number;
}

/** The digger's drawn position (art px, cave space), easing from his last cell to this one over the move. */
function diggerAt(s: GoldrushState): { x: number; y: number } {
  const W = s.cave.cols;
  const f = s.moveTicks > 0 && s.busy > s.tick ? 1 - (s.busy - s.tick) / s.moveTicks : 1;
  const ax = (s.at % W) * T;
  const ay = Math.floor(s.at / W) * T;
  const fx = (s.from % W) * T;
  const fy = Math.floor(s.from / W) * T;
  return { x: fx + (ax - fx) * f, y: fy + (ay - fy) * f };
}

export function goldrushView(s: GoldrushState, size: CanvasSize, whole = false): GoldrushView {
  const C = s.cave.cols;
  const R = s.cave.rows;
  // About 3 CSS px an art pixel on a phone (the mockup's K), the cave across the width with a margin either side.
  let K = clamp(size.width / (12 * T + 6), 2, 4);
  if (whole) K = clamp(Math.min(size.width / (C * T + 8), size.height / (R * T + SKY + 8)), 1, 4);
  const aw = Math.ceil(size.width / K);
  const ah = Math.ceil(size.height / K);
  const ox = (size.width - aw * K) / 2;
  const oy = 0;
  const x0 = Math.floor((aw - C * T) / 2);
  const camMin = -SKY;
  const camMax = R * T + 6 - ah;
  let cam: number;
  if (whole || camMax < camMin) cam = Math.min(camMin, camMax);
  else cam = Math.round(clamp(diggerAt(s).y + 5 - 0.42 * ah, camMin, camMax));
  return { K, aw, ah, ox, oy, x0, cam };
}

/* ───────────────────────── the ground (cached per grid) ───────────────────────── */

interface Ground {
  grid: readonly number[];
  aw: number;
  seed: number;
  depth: number;
  /** RGB of every art pixel from the cave's top (y 0) to 12 px below its floor, aw wide. */
  rgb: Float32Array;
  h: number;
}
let groundCache: Ground | null = null;

const isOpenCell = (cell: number) => cell === GR_EMPTY || cell === GR_LADDER || cell === GR_HATCH || cell === GR_PROP;
const isDirtCell = (cell: number) => cell === GR_DIRT || cell === GR_GEM;

function groundFor(s: GoldrushState, v: GoldrushView): Ground {
  const g = groundCache;
  if (g && g.grid === s.grid && g.aw === v.aw) return g;
  const C = s.cave.cols;
  const R = s.cave.rows;
  const grid = s.grid;
  const h = R * T + 16;
  const out = new Float32Array(v.aw * h * 3);
  const nz = noise(((s.seed * 31 + s.depth * 7) | 0) & 0xffff);
  const at = (r: number, c: number): number => (r < 0 ? GR_EMPTY : c < 0 || c >= C || r >= R ? GR_BED : grid[r * C + c]!);
  const open = (r: number, c: number) => r < 0 || (c >= 0 && c < C && r < R && isOpenCell(at(r, c)));
  const dirt = (r: number, c: number) => r >= 0 && c >= 0 && c < C && r < R && isDirtCell(at(r, c));
  const strata = (wy: number) => {
    const f = clamp(wy / (R * T), 0, 0.999) * (STRATA.length - 1) + (nz(wy / 9, 1.3) - 0.5) * 0.6 + s.depth * 0.5;
    return STRATA[clamp(Math.floor(f), 0, STRATA.length - 1)]!;
  };
  const put = (x: number, y: number, c: string | Rgb) => {
    const p = rgb(c);
    const i = (y * v.aw + x) * 3;
    out[i] = p[0];
    out[i + 1] = p[1];
    out[i + 2] = p[2];
  };
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < v.aw; x++) {
      const c = Math.floor((x - v.x0) / T);
      const r = Math.floor(y / T);
      const lx = x - v.x0 - c * T;
      const ly = y - r * T;
      if (y >= R * T) {
        const n = nz(x / 4, y / 4);
        put(x, y, y === R * T ? "#3de6ff" : n > 0.62 ? "#3a2a5e" : n > 0.4 ? "#24183e" : "#150e28");
        continue;
      }
      if (c < 0 || c >= C) {
        const n = nz(x / 3, y / 3);
        put(x, y, n > 0.6 ? "#2a1a34" : "#1a0f22");
        continue;
      }
      const cell = at(r, c);
      const pal = strata(y);
      if (cell === GR_BED) {
        const n = nz(x / 3, y / 3);
        put(x, y, n > 0.6 ? "#3a2a5e" : n > 0.35 ? "#24183e" : "#150e28");
        continue;
      }
      if (!isDirtCell(cell)) {
        // The back wall: dark, a little texture, darker against the dirt (occlusion), rounded inner corners.
        let base = mix(pal[2], "#08050c", 0.7);
        if (nz(x / 4, y / 4) > 0.62) base = mix(pal[2], "#08050c", 0.5);
        let ao = 0;
        if (dirt(r - 1, c) && ly < 2) ao = 1;
        if (dirt(r, c - 1) && lx < 2) ao = 1;
        if (dirt(r, c + 1) && lx > T - 3) ao = 1;
        if (dirt(r + 1, c) && ly > T - 2) ao = 0.6;
        const corner = (dr: number, dc: number, cx: number, cy: number) => dirt(r + dr, c) && dirt(r, c + dc) && Math.abs(lx - cx) + Math.abs(ly - cy) <= 2;
        if (corner(-1, -1, 0, 0) || corner(-1, 1, T - 1, 0) || corner(1, -1, 0, T - 1) || corner(1, 1, T - 1, T - 1)) put(x, y, pal[2]);
        else put(x, y, ao ? mix(base, "#000000", 0.45 * ao) : base);
        continue;
      }
      // Dirt: embossed clods, a speck here and there, strata lines, pebbles, eroded edges and lit lips.
      const n = nz(x / 4, y / 4);
      const e = n - nz((x - 1) / 4, (y - 1) / 4);
      let cc: string | Rgb = n > 0.64 ? pal[1] : n < 0.32 ? pal[2] : pal[0];
      if (e > 0.06) cc = mix(cc, pal[3], 0.55);
      else if (e < -0.07) cc = mix(cc, pal[2], 0.6);
      if (hash2(x >> 1, y >> 1, 11) > 0.985) cc = pal[3];
      if ((y + Math.round(nz(x / 11, 9) * 6)) % 13 === 0) cc = mix(cc, pal[2], 0.6);
      if (hash2(Math.floor((x - v.x0) / 5), Math.floor(y / 5), 21) > 0.93) {
        const qx = (x - v.x0) % 5;
        const qy = y % 5;
        if (qx > 0 && qx < 4 && qy > 1 && qy < 4) cc = qy === 2 && qx === 1 ? "#d8d0e8" : qy === 3 ? "#5a5070" : "#9a90b0";
      }
      const oU = open(r - 1, c) || at(r - 1, c) === GR_ROCK;
      const oD = open(r + 1, c);
      const oL = open(r, c - 1);
      const oR = open(r, c + 1);
      const bite = (k: number) => hash2(x, y, k) > 0.72;
      if ((oU && ly === 0 && bite(1)) || (oD && ly === T - 1 && bite(2)) || (oL && lx === 0 && bite(3)) || (oR && lx === T - 1 && bite(4))) {
        put(x, y, mix(pal[2], "#0a0610", 0.6));
        continue;
      }
      if (oU && ly <= 1) cc = r === 0 ? (ly === 0 ? "#7dffd0" : "#1f8a68") : ly === 0 ? pal[3] : pal[1];
      else if (oD && ly === T - 1) cc = mix(pal[2], "#000000", 0.35);
      else if ((oL && lx === 0) || (oR && lx === T - 1)) cc = pal[2];
      put(x, y, cc);
    }
  }
  const made: Ground = { grid, aw: v.aw, seed: s.seed, depth: s.depth, rgb: out, h };
  groundCache = made;
  return made;
}

/* ───────────────────────── the frame ───────────────────────── */

interface Light {
  x: number;
  y: number;
  r: number;
  c: readonly [number, number, number];
  cone?: readonly [number, number];
}

/** Wall-clock ms since the run ended, kept per canvas (display only: the finishes play out over it). */
const endedAt = new WeakMap<object, { tick: number; at: number }>();
function nowMs(): number {
  return typeof performance !== "undefined" ? performance.now() : 0;
}
function sinceEnd(ctx: object, s: GoldrushState): number {
  if (!s.ended) {
    endedAt.delete(ctx);
    return 0;
  }
  let e = endedAt.get(ctx);
  if (!e || e.tick !== s.endTick) {
    e = { tick: s.endTick, at: nowMs() };
    endedAt.set(ctx, e);
  }
  return nowMs() - e.at;
}

let surface: { canvas: HTMLCanvasElement | OffscreenCanvas; w: number; h: number } | null = null;
function surfaceFor(w: number, h: number): { canvas: HTMLCanvasElement | OffscreenCanvas; ctx: OffscreenCanvasRenderingContext2D | CanvasRenderingContext2D } | null {
  if (!surface || surface.w !== w || surface.h !== h) {
    let canvas: HTMLCanvasElement | OffscreenCanvas | null = null;
    if (typeof OffscreenCanvas !== "undefined") canvas = new OffscreenCanvas(w, h);
    else if (typeof document !== "undefined") {
      canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
    }
    if (!canvas) return null;
    surface = { canvas, w, h };
  }
  const ctx = surface.canvas.getContext("2d") as OffscreenCanvasRenderingContext2D | CanvasRenderingContext2D | null;
  return ctx ? { canvas: surface.canvas, ctx } : null;
}

let buffer: Float32Array | null = null;

export interface GoldrushDrawOpts {
  /** The reveal's map: the whole cave lit, the route walked in gold, no HUD. */
  reveal?: boolean;
  /** The game's tile and poster (scripts/shots/tile-scenes): the pixel cave alone, no words. */
  tile?: boolean;
}

/** Draws Gold Rush at `size` CSS px (the stage renders at canvas size). */
export function drawGoldrush(ctx: CanvasRenderingContext2D, s: GoldrushState, size: CanvasSize, opts: GoldrushDrawOpts = {}): void {
  const reveal = Boolean(opts.reveal);
  const v = goldrushView(s, size, reveal);
  const { aw, ah, x0, cam, K } = v;
  const C = s.cave.cols;
  const R = s.cave.rows;
  const grid = s.grid;
  const tick = s.tick;
  const since = sinceEnd(ctx, s);
  const crushed = s.ended === 2 && s.why === 1;
  const dark = s.ended === 2 && s.why === 3;
  const won = s.ended === 1;
  const need = aw * ah * 3;
  if (!buffer || buffer.length !== need) buffer = new Float32Array(need);
  const P = makePix(aw, ah, buffer);
  const sy = (y: number) => y - cam;
  const hz = sy(0);
  const X = (c: number) => x0 + c * T;
  const Y = (r: number) => sy(r * T);

  // 1. Sky and the parallax ridges over the surface (dusk, an outrun sun, stars).
  if (hz > 0) {
    const stops = ["#07041a", "#140a3a", "#2c1258", "#5a1d72", "#9a2f78", "#e0587a"];
    for (let y = 0; y < hz; y++) {
      const f = (y / Math.max(1, hz - 1)) * (stops.length - 1);
      const i0 = Math.min(stops.length - 2, Math.floor(f));
      for (let x = 0; x < aw; x++) P.px(x, y, f - i0 > bay(x, y) ? stops[i0 + 1]! : stops[i0]!);
    }
    for (let i = 0; i < 50; i++) {
      const x = Math.floor(hash2(i, 1, 9) * aw);
      const y = Math.floor(hash2(i, 2, 9) * Math.max(4, hz - 20));
      const b = hash2(i, 3, 9);
      P.px(x, y, b > 0.8 ? "#a9f4ff" : "#d6d0ff", 0.35 + b * 0.5);
    }
    const sxp = Math.round(aw * 0.76);
    const sr = 13;
    const syp = hz - 9 + Math.round(-cam * 0.25 - 8);
    for (let y = -sr; y <= 0; y++)
      for (let x = -sr; x <= sr; x++) {
        if (x * x + y * y > sr * sr) continue;
        if (y > -9 && ((y + 40) % 4 === 0 || (y > -4 && (y + 40) % 2 === 0))) continue;
        P.px(sxp + x, syp + y, -y / sr > 0.55 + 0.25 * bay(x & 3, y & 3) ? "#ffd84a" : -y / sr > 0.25 ? "#ff8a5c" : "#ff4d9a");
      }
    P.glow(sxp, syp - 4, 30, "#ff4d9a", 0.35, 4);
    const ridge = (base: number, amp: number, seed: number, c: string, rim: string, par: number, pines: boolean) => {
      const off = Math.round(-cam * par);
      const nr = noise(seed);
      for (let x = 0; x < aw; x++) {
        const top = Math.round(base + off - amp * nr(x / 14, 0.5) - amp * 0.4 * nr(x / 5, 3.5));
        for (let y = Math.max(0, top); y < hz; y++) P.px(x, y, c);
        if (top < hz) P.px(x, top, rim);
        if (pines && hash2(x, 3, seed) < 0.16) {
          const ph = 3 + Math.floor(hash2(x, 5, seed) * 4);
          for (let k = 0; k < ph; k++) {
            P.px(x, top - k, c);
            if (k < ph - 1 && k % 2 === 0) {
              P.px(x - 1, top - k + 1, c);
              P.px(x + 1, top - k + 1, c);
            }
          }
        }
      }
    };
    ridge(hz - 4, 16, 31, "#2a1250", "#7a3a9a", 0.18, false);
    ridge(hz - 1, 7, 47, "#170a30", "#4a2470", 0.08, true);
  }

  // 2. The ground, from the cache (redrawn only when the grid changes).
  const ground = groundFor(s, v);
  for (let y = Math.max(0, hz); y < ah; y++) {
    const wy = y + cam;
    const src = Math.min(ground.h - 1, wy);
    const row = src * aw * 3;
    const dst = y * aw * 3;
    if (wy >= ground.h) {
      for (let x = 0; x < aw; x++) {
        const n = hash2(x >> 2, wy >> 2, 77);
        P.px(x, y, n > 0.6 ? "#24183e" : "#150e28");
      }
      continue;
    }
    buffer.set(ground.rgb.subarray(row, row + aw * 3), dst);
  }

  // 3. Things in the cave.
  const r0 = Math.max(0, Math.floor(cam / T) - 1);
  const r1 = Math.min(R - 1, Math.ceil((cam + ah) / T) + 1);
  const gems: [number, number][] = [];
  const glints: [number, number, number][] = [];
  const nuggets: [number, number][] = [];
  const open = goldrushOpen(s) || reveal;
  for (let r = r0; r <= r1; r++)
    for (let c = 0; c < C; c++) {
      const cell = grid[r * C + c]!;
      const x = X(c);
      const y = Y(r);
      if (cell === GR_GEM) {
        // The deeper the depth the richer the find: gold nuggets at the first, cyan gems below.
        if (s.depth === 0) {
          // Drawn over the light (step 5) with a warm halo: a gem is the brightest gold in the cave, never the ore.
          nuggets.push([x, y]);
          glints.push([x + 2, y + 3, (r * 7 + c * 3) % 10]);
        } else {
          P.sprite(SPR.gem.rows, SPR.gem.pal, x + 1, y + 2);
          gems.push([x + 5, y + 5]);
        }
      } else if (cell === GR_PROP) {
        P.rect(x + 1, y, 8, 2, "#b0743a");
        P.rect(x + 1, y, 8, 1, "#e0a060");
        P.px(x + 2, y + 1, "#c8c0d8");
        P.px(x + 7, y + 1, "#c8c0d8");
        for (let j = 2; j < T; j++) {
          P.px(x + 3, y + j, "#e0a060");
          P.px(x + 4, y + j, "#b0743a");
          P.px(x + 5, y + j, "#b0743a");
          P.px(x + 6, y + j, "#6a3a18");
        }
        P.rect(x + 2, y + T - 2, 6, 2, "#8a5428");
        P.line(x + 3, y + 4, x + 6, y + 7, "#6a3a18");
      } else if (cell === GR_LADDER) {
        // The ladder runs from the chamber up out of sight (the way out).
        for (let j = -T * 2; j < T; j++) {
          P.px(x + 2, y + j, open ? "#c98a4a" : "#6a5a50");
          P.px(x + 7, y + j, open ? "#c98a4a" : "#6a5a50");
          P.px(x + 1, y + j, open ? "#7a4a20" : "#3a302c");
        }
        for (let j = -T * 2 + 2; j < T; j += 4) P.rect(x + 2, y + j, 6, 1, open ? "#f2c98a" : "#7a6a60");
      } else if (cell === GR_HATCH) {
        P.sprite(SPR.hatch.rows, { ...SPR.hatch.pal, M: open ? "#ffd27a" : "#9a96b8", R: open ? "#fff0c8" : "#c9c4e0", W: open ? "#ffb547" : "#8f8aa8" }, x, y);
      }
    }
  // Rocks (a wobbling rock shakes; a falling one slides between cells).
  const loose: { c: number; land: number }[] = [];
  for (const rock of s.rocks) {
    const r = Math.floor(rock.c / C);
    const c = rock.c % C;
    if (r < r0 - 1 || r > r1 + 1) continue;
    let dx = 0;
    let dy = 0;
    if (rock.st === 1) {
      dx = (tick >> 1) % 2 === 0 ? 1 : -1;
      let land = r + 1;
      while (land + 1 < R && grid[(land + 1) * C + c] === GR_EMPTY && s.at !== (land + 1) * C + c) land++;
      loose.push({ c: rock.c, land });
    } else if (rock.st === 2) dy = Math.round(((GR_FALL_TICKS - rock.t) / GR_FALL_TICKS) * T);
    P.sprite(SPR.rock.rows, SPR.rock.pal, X(c) + dx, Y(r) + dy);
  }
  // The red loop route on Expert.
  s.cave.beetles.forEach((b, i) => {
    if (!b.loop || !s.bugs[i]?.alive) return;
    for (let k = 0; k < b.route.length; k++) {
      const a = b.route[k]!;
      const n = b.route[(k + 1) % b.route.length]!;
      const ax = X(a % C) + 5;
      const ay = Y(Math.floor(a / C)) + 5;
      const nx = X(n % C) + 5;
      const ny = Y(Math.floor(n / C)) + 5;
      for (let q = 0; q < 10; q += 3) P.px(ax + ((nx - ax) * q) / 10, ay + ((ny - ay) * q) / 10, "#ff5a6e");
    }
  });
  // Beetles (each on its cell; a loop beetle is red).
  const eyes: [number, number, string][] = [];
  s.bugs.forEach((b, i) => {
    if (!b.alive) return;
    const beetle = s.cave.beetles[i]!;
    const cell = beetle.route[b.i]!;
    const x = X(cell % C);
    const y = Y(Math.floor(cell / C)) + ((tick >> 3) % 2);
    const next = beetle.route[(b.i + b.dir + beetle.route.length) % beetle.route.length]!;
    const left = next % C < cell % C;
    const pal = beetle.loop ? SPR.beetleR.pal : SPR.beetle.pal;
    P.sprite(SPR.beetle.rows, pal, x, y, { flip: left });
    eyes.push([left ? x + 1 : x + 8, y + 4, beetle.loop ? "#ff3b3b" : "#ff3fb4"]);
  });
  // The reveal's route, drawn into the ground before the light.
  if (reveal) {
    let prev = -1;
    for (let c = 0; c < C * R; c++) {
      if (!goldrushTrailHas(s.trail, c)) continue;
      const x = X(c % C);
      const y = Y(Math.floor(c / C));
      P.rect(x + 3, y + 3, 4, 4, "#ffd84a");
      P.px(x + 4, y + 4, "#fffbe0");
      prev = c;
    }
    void prev;
  }

  // 4. Light: ambient, daylight down the shaft, the lamp (a disc and a cone ahead), the doors and the gems.
  const dg = diggerAt(s);
  const dgx = x0 + dg.x;
  const dgy = sy(dg.y);
  const lampFrac = clamp(s.lamp / s.lv.lamp[s.depth]!, 0, 1);
  const lampR = 62 * (0.35 + 0.65 * lampFrac) * (crushed ? 0.25 : 1) * (dark ? 0 : 1);
  const LX = dgx + 5;
  const LY = dgy + 2;
  const facing = s.want || s.queued || s.face;
  let face: [number, number] = facing === 1 ? [0, -1] : facing === 3 ? [0.2, 1] : facing === 4 ? [-1, 0.15] : [1, 0.15];
  const fl = Math.hypot(face[0], face[1]);
  face = [face[0] / fl, face[1] / fl];
  const lights: Light[] = [];
  if (!crushed && !dark) {
    lights.push({ x: LX, y: LY, r: lampR, c: [1.45, 1.2, 0.85] });
    lights.push({ x: LX, y: LY, r: lampR * 1.8, c: [1.35, 1.1, 0.72], cone: face });
  } else if (crushed) {
    lights.push({ x: LX + 7, y: LY + 7, r: 34, c: [1.3, 0.85, 0.5], cone: [1, 0.15] });
  }
  const lad = s.cave.ladder;
  const hat = s.cave.hatch;
  const ex = X(lad % C);
  const ey = Y(Math.floor(lad / C));
  if (open) {
    lights.push({ x: ex + 5, y: ey, r: 34, c: [0.35, 1.1, 0.6] });
    if (hat >= 0) lights.push({ x: X(hat % C) + 5, y: Y(Math.floor(hat / C)) + 5, r: 30, c: [1.1, 0.7, 0.3] });
  }
  for (const [gx, gy] of gems) lights.push({ x: gx, y: gy, r: 14, c: [0.25, 0.8, 1.0] });
  const blast = s.pops.find((p) => p.k === 5 && tick - p.t < 24);
  if (blast) lights.push({ x: X(blast.c % C) + 5, y: Y(Math.floor(blast.c / C)) + 5, r: 46, c: [1.6, 0.9, 0.4] });
  const startX = X(s.cave.start % C) + 5;
  const steps = 6;
  if (!reveal) {
    for (let y = 0; y < ah; y++) {
      const dy = y - hz;
      for (let x = 0; x < aw; x++) {
        let o0 = 1;
        let o1 = 1;
        let o2 = 1;
        if (dy >= 0) {
          // Warm lamp-lit soil near the surface, cooler and darker deeper down (the mockup's light).
          const deep = clamp((y + cam) / (R * T), 0, 1);
          const amb = dark ? 0.16 : 0.62 - 0.3 * deep;
          o0 = amb * (1.05 - 0.25 * deep);
          o1 = amb * (0.86 - 0.08 * deep);
          o2 = amb * (0.8 + 0.45 * deep);
          const day = Math.max(0, 1 - dy / 22) * 0.9 + (Math.abs(x - startX) < 7 ? Math.max(0, 1 - dy / 60) * 0.55 : 0);
          o0 += day;
          o1 += day * 0.85;
          o2 += day * 0.95;
          for (const l of lights) {
            const ddx = x - l.x;
            const ddy = y - l.y;
            if (ddx > l.r || ddx < -l.r || ddy > l.r || ddy < -l.r) continue;
            const d = Math.hypot(ddx, ddy);
            if (d >= l.r) continue;
            let f = 1 - d / l.r;
            f *= f;
            if (l.cone) {
              const cs = d < 1 ? 1 : (ddx * l.cone[0] + ddy * l.cone[1]) / d;
              f *= clamp((cs - 0.55) / 0.3, 0, 1);
            }
            o0 += l.c[0] * f;
            o1 += l.c[1] * f;
            o2 += l.c[2] * f;
          }
        } else continue;
        const b = bay(x, y);
        const i = (y * aw + x) * 3;
        const q = (o: number) => Math.max(0, Math.floor(o * steps + 0.5 + (b - 0.5) * 0.85)) / steps;
        buffer[i] = buffer[i]! * q(o0);
        buffer[i + 1] = buffer[i + 1]! * q(o1);
        buffer[i + 2] = buffer[i + 2]! * q(o2);
      }
    }
  }

  // 5. Emissive things over the light. Scenery ore first (dim but always readable, as the mockup's nuggets).
  for (let r = r0; r <= r1; r++)
    for (let c = 0; c < C; c++) {
      if (grid[r * C + c] !== GR_DIRT || reveal) continue;
      const o = goldrushOreSpot(s, r * C + c);
      if (!o) continue;
      const deep = clamp(r / R, 0, 1);
      P.sprite(SPR.ore.rows, SPR.ore.pal, X(c) + o.x, Y(r) + o.y, { dark: dark ? 0.6 : 0.12 + 0.28 * deep });
    }
  for (const [x, y] of nuggets) {
    P.glow(x + 5, y + 5, 9, "#ffb020", 0.45, 4);
    P.sprite(SPR.nugget.rows, SPR.nugget.pal, x + 1, y + 2, { dark: dark ? 0.5 : 0 });
  }
  for (const [x, y, ph] of glints) {
    if (((tick >> 3) + ph) % 10 < 3) {
      P.px(x, y, "#fffbe0");
      P.add(x + 1, y, "#ffd84a", 0.5);
    }
  }
  for (const [x, y] of gems) {
    P.glow(x, y, 9, "#3de6ff", 0.55, 4);
    P.px(x - 1, y - 2, "#ffffff");
  }
  for (const [x, y, c] of eyes) {
    P.px(x, y, c);
    P.glow(x, y, 4, c, 0.5, 3);
  }
  if (open && !reveal) {
    P.glow(ex + 5, ey + 2, 20, "#3dff8a", 0.45, 4);
    if (hat >= 0) P.glow(X(hat % C) + 5, Y(Math.floor(hat / C)) + 5, 18, "#ffb547", 0.5, 4);
  }
  // Loose rocks: shake marks, the red dashed drop line and where it lands.
  for (const l of loose) {
    const x = X(l.c % C);
    const y = Y(Math.floor(l.c / C));
    for (let yy = y + T + 1; yy < Y(l.land) + T - 1; yy += 2) P.px(x + 5, yy, "#ff5a6e");
    for (let i = 0; i < 8; i++) P.px(x + 1 + i, Y(l.land) + T - 2, "#ff5a6e");
    for (const sx of [-1, 1]) {
      const bx = sx < 0 ? x - 2 : x + T + 1;
      P.px(bx, y + 3, "#ffffff");
      P.px(bx + sx, y + 4, "#ffffff");
      P.px(bx + sx, y + 5, "#ffffff");
      P.px(bx, y + 6, "#ffffff");
    }
    for (let i = 0; i < 3; i++) P.px(x + 3 + Math.floor(hash2(tick >> 2, i, 5) * 5), y + T + 1 + Math.floor(hash2(tick >> 2, i, 6) * 6), "#d8b890");
  }
  // Recent pops: dig crumbs, a prop's chips, a blast's fireball.
  for (const p of s.pops) {
    const age = tick - p.t;
    const px = X(p.c % C) + 5;
    const py = Y(Math.floor(p.c / C)) + 5;
    if (p.k === 2 && age < 9) {
      const pal: readonly string[] = goldrushOreSpot(s, p.c) ? ["#e8c040", "#ffd84a", "#b8901c", "#fff0b0"] : STRATA[Math.min(3, s.depth + 1)]!;
      for (let i = 0; i < 8; i++) {
        const a = hash2(p.t, i, 3) * Math.PI * 2;
        const rr = 2 + hash2(p.t, i, 4) * 6 * (0.5 + age / 18);
        P.px(px + Math.cos(a) * rr, py + Math.sin(a) * rr * 0.7 + age * 0.3, i % 3 === 0 ? pal[3]! : pal[1]!);
      }
    } else if (p.k === 4 && age < 30) {
      for (let i = 0; i < 9; i++) {
        const a = -Math.PI * hash2(p.t, i, 8);
        const rr = 2 + (age / 30) * 9;
        P.px(px + Math.cos(a) * rr, py - 3 + Math.sin(a) * rr, i % 2 ? "#e0a060" : "#fff0c8");
      }
    } else if (p.k === 5 && age < 24) {
      const k = 1 - age / 24;
      P.glow(px, py, 30 * k + 6, "#ff7a2f", 1.0 * k, 5);
      P.glow(px, py, 15 * k + 3, "#ffd84a", 1.2 * k, 4);
      P.ring(px, py, 8 + age, "#fff0c8");
      for (let i = 0; i < 30; i++) {
        const a = hash2(p.t, i, 41) * Math.PI * 2;
        const rr = 6 + hash2(p.t, i, 42) * 10 + age;
        P.px(px + Math.cos(a) * rr, py + Math.sin(a) * rr, i % 3 === 0 ? "#ffffff" : i % 3 === 1 ? "#ffd84a" : "#c98a58");
      }
    } else if (p.k === 1 && age < 20) {
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + age * 0.2;
        P.px(px + Math.cos(a) * (3 + age * 0.6), py + Math.sin(a) * (3 + age * 0.6), s.depth === 0 ? "#ffd84a" : "#7ff0ff");
      }
    }
  }
  // The digger, over the light (blinking while hurt; under the rock when crushed).
  const hurt = s.hurt > tick && !s.ended && (tick >> 2) % 2 === 0;
  const flip = (s.face === 4 && facing !== 2) || facing === 4;
  if (crushed) {
    P.sprite(SPR.digger.rows.slice(5), SPR.digger.pal, dgx, dgy + 5, { flip, dark: 0.35 });
    P.sprite(SPR.rock.rows, SPR.rock.pal, dgx, dgy - 1);
    for (let i = 0; i < 60; i++) {
      const a = Math.PI + hash2(i, 1, 13) * Math.PI;
      const rr = 4 + hash2(i, 2, 13) * 22;
      P.dpx(dgx + 5 + Math.cos(a) * rr * 1.5, dgy + 8 + Math.sin(a) * rr * 0.7, i % 2 ? "#c8b8a8" : "#8a7a70", 0.8);
    }
    P.ring(dgx + 5, dgy + 6, 13, "#ff5a6e");
    for (let i = 0; i < Math.min(8, s.pack); i++) P.sprite(SPR.nugget.rows, SPR.nugget.pal, dgx - 9 + i * 4, dgy + 6 + (i % 2) * 3, { grey: true });
  } else if (!reveal || s.ended === 1) {
    if (!hurt) {
      P.sprite(SPR.digger.rows, SPR.digger.pal, dgx, dgy - bob(s, tick), { flip, dark: dark ? 0.55 : 0 });
      if (!dark) {
        const lx = flip ? dgx + 1 : dgx + 8;
        P.px(lx, dgy + 1, "#ffffff");
        P.glow(lx, dgy + 1, 5, "#fff0b0", 0.6, 3);
      }
    }
    // The pack he carries, a nugget at his back per few gems.
    if (s.pack > 0 && !reveal) P.sprite(SPR.nugget.rows, SPR.nugget.pal, flip ? dgx + 7 : dgx - 4, dgy + 5 - bob(s, tick));
  }
  // The win: a pillar of light up the ladder, sparks and nuggets thrown up.
  if (won && !reveal) {
    const k = clamp(since / 600, 0, 1);
    for (let y = 0; y < ey + T; y++)
      for (let x = ex - 2; x < ex + 12; x++) {
        const f = 1 - Math.abs(x - (ex + 5)) / 7;
        if (f > 0) P.add(x, y, "#9affc0", 0.22 * k * f * (bay(x & 3, y & 3) < f ? 1 : 0.3));
      }
    const lift = (since / 1000) * 30;
    for (let i = 0; i < 36; i++) {
      const a = -Math.PI / 2 + (hash2(i, 1, 77) - 0.5) * 2.6;
      const d = (4 + hash2(i, 2, 77) * 34) * k;
      const q = hash2(i, 3, 77);
      P.px(ex + 5 + Math.cos(a) * d, ey - 8 + Math.sin(a) * d * 1.1 - lift * hash2(i, 4, 77), q < 0.3 ? "#ffffff" : q < 0.7 ? "#ffd84a" : q < 0.85 ? "#3de6ff" : "#ff5ab0");
    }
  }
  // The loss's red vignette (crushed, out of lives, the lamp out, the clock).
  if (s.ended === 2 && !reveal) {
    const k = clamp(since / 500, 0, 1);
    for (let y = 0; y < ah; y++)
      for (let x = 0; x < aw; x++) {
        const e = Math.max(Math.abs(x / aw - 0.5) * 2, Math.abs(y / ah - 0.5) * 2);
        if (e > 0.7) P.dpx(x, y, "#3a0612", (e - 0.7) * 2.6 * k);
      }
  }

  // 6. Out to the canvas: the buffer at K CSS px an art pixel, nearest neighbour.
  const surf = surfaceFor(aw, ah);
  ctx.save();
  ctx.fillStyle = GOLDRUSH_BG;
  ctx.fillRect(0, 0, size.width, size.height);
  if (surf && typeof surf.ctx.createImageData === "function") {
    const im = surf.ctx.createImageData(aw, ah);
    const data = im.data;
    for (let i = 0, j = 0; i < need; i += 3, j += 4) {
      data[j] = buffer[i]!;
      data[j + 1] = buffer[i + 1]!;
      data[j + 2] = buffer[i + 2]!;
      data[j + 3] = 255;
    }
    surf.ctx.putImageData(im, 0, 0);
    ctx.imageSmoothingEnabled = false;
    // Shake (display only): a TNT blast and a crush jolt the view a pixel.
    const shake = !reducedMotion() && ((blast && tick - blast.t < 8) || (crushed && since < 250)) ? K * ((tick + Math.floor(since / 40)) % 2 ? 1 : -1) : 0;
    ctx.drawImage(surf.canvas as CanvasImageSource, v.ox + shake, v.oy, aw * K, ah * K);
  }
  ctx.restore();

  if (reveal) {
    drawRevealMarks(ctx, s, v);
    return;
  }
  if (opts.tile) return;
  drawWords(ctx, s, v, size, loose, since);
}

function bob(s: GoldrushState, tick: number): number {
  return s.busy > tick ? (tick >> 2) % 2 : 0;
}

/* ───────────────────────── words over the world ───────────────────────── */

const LEVEL_TAG: Record<Level, string> = { easy: "Easy", normal: "Normal", hard: "Hard", expert: "Expert" };

function tag(ctx: CanvasRenderingContext2D, x: number, y: number, word: string, colour: string): void {
  ctx.save();
  ctx.font = `10px ${RETRO_FONT}`;
  const w = ctx.measureText(word).width + 12;
  const h = 20;
  const left = Math.max(4, x - w / 2);
  ctx.fillStyle = "rgba(6,4,14,0.88)";
  ctx.strokeStyle = colour;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect?.(left, y - h, w, h, 4);
  if (!ctx.roundRect) ctx.rect(left, y - h, w, h);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = colour;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText(word, left + 6, y - h / 2 + 1);
  ctx.restore();
}

function heart(ctx: CanvasRenderingContext2D, x: number, y: number, on: boolean): void {
  // The mockup's 7 × 6 pixel heart at 2 CSS px a pixel.
  const rows = [".XX.XX.", "XXXXXXX", "XXXXXXX", ".XXXXX.", "..XXX..", "...X..."];
  ctx.fillStyle = on ? "#ff5a6e" : "rgba(255,255,255,0.2)";
  rows.forEach((row, j) => [...row].forEach((ch, i) => ch === "X" && ctx.fillRect(x + i * 2, y + j * 2, 2, 2)));
  if (on) {
    ctx.fillStyle = "#ffd0d6";
    ctx.fillRect(x + 2, y + 2, 2, 2);
  }
}

function drawWords(ctx: CanvasRenderingContext2D, s: GoldrushState, v: GoldrushView, size: CanvasSize, loose: { c: number }[], since: number): void {
  const C = s.cave.cols;
  const cx = (c: number) => v.ox + (v.x0 + (c % C) * T + T / 2) * v.K;
  const cy = (c: number) => v.oy + (Math.floor(c / C) * T - v.cam) * v.K;
  const quota = goldrushQuota(s.lv);
  const open = goldrushOpen(s);
  // The pills: the depth's gems (gold once the quota opens the chamber), the pack, the depth; the level on the right.
  const pills: [string, string, boolean][] = [
    ["Gems", `${s.depthGems}/${s.lv.gems}`, open],
    [s.ended === 2 ? "Lost" : "Pack", String(s.pack), false],
    ["Depth", `${s.depth + 1}/${GR_DEPTHS}`, false],
  ];
  let hudBottom = 0;
  if (hudInWorld()) {
    const h = size.width < 360 ? 24 : HUD_PILL_H;
    let x = 10;
    ctx.save();
    const levelW = hudPillWidth(ctx, "", LEVEL_TAG[s.level], h);
    const rowW = pills.reduce((sum, [label, value]) => sum + hudPillWidth(ctx, label, value, h) + HUD_PILL_GAP, 0) + levelW;
    for (const [label, value, gold] of pills) {
      drawHudPill(ctx, x, 8, label, value, { h, gold });
      x += hudPillWidth(ctx, label, value, h) + HUD_PILL_GAP;
    }
    // The level on the right of the row, or (a narrow world: 375 × 667) on a second row, never over another pill.
    const levelRow = rowW <= size.width - 20 ? 0 : 1;
    if (levelRow === 0) drawHudPill(ctx, size.width - 10, 8, "", LEVEL_TAG[s.level], { h, align: "right" });
    else drawHudPill(ctx, 10, 8 + h + 6, "", LEVEL_TAG[s.level], { h });
    ctx.restore();
    // Hearts and the lamp, in the world's corner under the pills.
    const top = 8 + (h + 6) * (1 + levelRow);
    hudBottom = top + 22;
    ctx.save();
    ctx.fillStyle = "rgba(4,6,12,0.55)";
    ctx.beginPath();
    const lampW = 64;
    ctx.roundRect?.(10, top, 12 + GR_LIVES * 17 + 8 + lampW + 36, 22, 8);
    if (!ctx.roundRect) ctx.rect(10, top, 12 + GR_LIVES * 17 + 8 + lampW + 36, 22);
    ctx.fill();
    for (let i = 0; i < GR_LIVES; i++) heart(ctx, 16 + i * 17, top + 5, i < s.lives);
    const lx = 16 + GR_LIVES * 17 + 6;
    const frac = clamp(s.lamp / s.lv.lamp[s.depth]!, 0, 1);
    const segs = 8;
    for (let i = 0; i < segs; i++) {
      ctx.fillStyle = i < Math.ceil(frac * segs) ? (frac < 0.2 ? "#ff5a6e" : "#3de6ff") : "rgba(255,255,255,0.18)";
      ctx.fillRect(lx + i * (lampW / segs), top + 7, lampW / segs - 2, 8);
    }
    ctx.font = `800 12px 'Archivo', system-ui, sans-serif`;
    ctx.fillStyle = frac < 0.2 ? "#ff9a8a" : "#eaf6ff";
    ctx.textBaseline = "middle";
    ctx.fillText(`${Math.ceil(s.lamp / 60)}s`, lx + lampW + 4, top + 12);
    ctx.restore();
    // The depth gauge on the right edge: a segment a row, the camera's window lit, the digger marked.
    const R = s.cave.rows;
    const seg = 4;
    const gx = size.width - 26;
    const gy = top;
    ctx.save();
    ctx.fillStyle = "rgba(4,3,10,0.66)";
    ctx.strokeStyle = "rgba(255,255,255,0.16)";
    ctx.beginPath();
    ctx.roundRect?.(gx, gy, 22, R * seg + 26, 6);
    if (!ctx.roundRect) ctx.rect(gx, gy, 22, R * seg + 26);
    ctx.fill();
    ctx.stroke();
    const w0 = v.cam / T;
    const w1 = (v.cam + size.height / v.K) / T;
    for (let r = 0; r < R; r++) {
      ctx.fillStyle = r + 1 > w0 && r < w1 ? "#3de6ff" : "rgba(255,255,255,0.18)";
      ctx.fillRect(gx + 6, gy + 5 + r * seg, 10, seg - 1);
    }
    ctx.fillStyle = "#ffd84a";
    ctx.fillRect(gx + 2, gy + 5 + Math.floor(s.at / C) * seg, 18, 3);
    ctx.font = `8px ${RETRO_FONT}`;
    ctx.fillStyle = "#b5c6dd";
    ctx.textAlign = "center";
    ctx.fillText(String(R), gx + 11, gy + R * seg + 18);
    ctx.restore();
  }
  if (s.ended) {
    // OUT over the digger on the ladder (the mockup's win tag).
    if (s.ended === 1) tag(ctx, cx(s.at), cy(s.at) - 6, "OUT", "#3dff8a");
    drawFinish(ctx, s, size, since, hudBottom);
    return;
  }
  // LOOSE over a wobbling rock; BOOM over a blast while its fireball burns.
  for (const l of loose) tag(ctx, cx(l.c), cy(l.c) - 4, "LOOSE", "#ff5a6e");
  for (const p of s.pops) if (p.k === 5 && s.tick - p.t < 40) tag(ctx, cx(p.c), cy(p.c - C) - 2, "BOOM", "#ffd84a");
  // LOCKED on a shut chamber; the EXIT / DEEPER signs at an open one.
  const lad = s.cave.ladder;
  const ly = cy(lad);
  if (!open) {
    if (ly > 60 && ly < size.height - 10) tag(ctx, cx(lad + 2), ly - 4, "LOCKED", "#b5c6dd");
  } else if (goldrushInChamber(s) && s.busy <= s.tick + 1) {
    const signTop = Math.max(70, ly - 120);
    const deeper = s.cave.hatch >= 0;
    const sw = deeper ? Math.floor((size.width - 34) / 2) : Math.min(220, size.width - 20);
    sign(ctx, deeper ? 10 : (size.width - sw) / 2, signTop, sw, "#3dff8a", "EXIT", `Bank ${s.pack} gems now`, "safe: they score");
    if (deeper) {
      sign(ctx, size.width - 10 - sw, signTop, sw, "#ffb547", "DEEPER", `Depth ${s.depth + 2}: gems ×1.5`, "more rocks, pack at risk");
      ctx.save();
      ctx.fillStyle = "#06040e";
      ctx.strokeStyle = "rgba(255,255,255,0.5)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(size.width / 2, signTop + 36, 17, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#ffffff";
      ctx.font = `900 13px 'Archivo', system-ui, sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("OR", size.width / 2, signTop + 37);
      ctx.restore();
    }
  } else if (ly > 60 && ly < size.height - 10 && s.depthGems === quota && s.tick % 120 < 90) {
    tag(ctx, cx(lad + 2), ly - 4, "EXIT OPEN", "#3dff8a");
  }
}

function fitFont(ctx: CanvasRenderingContext2D, text: string, weight: string, px: number, maxW: number, family: string): number {
  let p = px;
  ctx.font = `${weight} ${p}px ${family}`;
  while (p > 10 && ctx.measureText(text).width > maxW) {
    p -= 1;
    ctx.font = `${weight} ${p}px ${family}`;
  }
  return p;
}

function sign(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, colour: string, key: string, l1: string, l2: string): void {
  const h = 72;
  ctx.save();
  ctx.shadowColor = colour;
  ctx.shadowBlur = 16;
  ctx.fillStyle = "rgba(6,4,14,0.93)";
  ctx.strokeStyle = colour;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect?.(x, y, w, h, 14);
  if (!ctx.roundRect) ctx.rect(x, y, w, h);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.stroke();
  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  ctx.fillStyle = colour;
  fitFont(ctx, key, "", 14, w - 20, RETRO_FONT);
  ctx.fillText(key, x + 10, y + 9);
  ctx.fillStyle = "#ffffff";
  fitFont(ctx, l1, "900", 15, w - 20, "'Archivo', system-ui, sans-serif");
  ctx.fillText(l1, x + 10, y + 31);
  ctx.fillStyle = "rgba(200,210,230,0.86)";
  fitFont(ctx, l2, "700", 13, w - 20, "'Archivo', system-ui, sans-serif");
  ctx.fillText(l2, x + 10, y + 51);
  ctx.restore();
}

/**
 * The in-world finishes (Joe's review of #771: the mockup's slim pill, not a boxed card): a green tick, "Out with n
 * gems" and the depths and lives, the score in gold; on a loss a red cross, "Crushed" (or Lamp out, Out of lives, Out
 * of time) and the pack lost, the score in gold.
 */
function drawFinish(ctx: CanvasRenderingContext2D, s: GoldrushState, size: CanvasSize, since: number, hudBottom: number): void {
  const win = s.ended === 1;
  const k = clamp(since / 350, 0, 1);
  const n = s.banked;
  const title = win ? `Out with ${n} gem${n === 1 ? "" : "s"}` : s.why === 1 ? "Crushed" : s.why === 3 ? "Lamp out" : s.why === 2 ? "Out of lives" : "Out of time";
  const depths = ["one depth", "two depths", "three depths"][Math.max(0, Math.min(2, s.reached - 1))]!;
  const lost = GR_LIVES - s.lives;
  const sub = win ? `${depths}, ${lost === 0 ? "no life lost" : `${lost} li${lost === 1 ? "fe" : "ves"} lost`}` : s.pack > 0 ? `pack of ${s.pack} lost` : "nothing banked";
  const score = String(goldrushScore(s));
  const accent = win ? "#3de6c8" : "#ff6a7e";
  const w = Math.min(size.width - 40, win ? 300 : 210 + Math.min(90, sub.length * 3));
  const h = 54;
  const x = (size.width - w) / 2;
  // Just under the hearts and lamp (the mockup's place), clear of the HUD however many rows it took.
  const y = Math.round(Math.max(hudBottom + 14, Math.min(size.height * 0.2, 140) - h / 2 + 20));
  ctx.save();
  ctx.globalAlpha = k;
  ctx.fillStyle = "rgba(8,10,20,0.9)";
  ctx.strokeStyle = accent;
  ctx.lineWidth = 1.5;
  ctx.shadowColor = accent;
  ctx.shadowBlur = 14;
  ctx.beginPath();
  ctx.roundRect?.(x, y, w, h, 14);
  if (!ctx.roundRect) ctx.rect(x, y, w, h);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.stroke();
  // The tick or the cross.
  const r = 15;
  const ix = x + 12 + r;
  const iy = y + h / 2;
  ctx.fillStyle = win ? "#22c55e" : "#c0455a";
  ctx.beginPath();
  ctx.arc(ix, iy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 3;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  if (win) {
    ctx.moveTo(ix - 6, iy);
    ctx.lineTo(ix - 2, iy + 4);
    ctx.lineTo(ix + 6, iy - 5);
  } else {
    ctx.moveTo(ix - 5, iy - 5);
    ctx.lineTo(ix + 5, iy + 5);
    ctx.moveTo(ix + 5, iy - 5);
    ctx.lineTo(ix - 5, iy + 5);
  }
  ctx.stroke();
  // The score, gold, on the right.
  ctx.textBaseline = "middle";
  ctx.textAlign = "right";
  ctx.fillStyle = "#e2c07a";
  const sp = fitFont(ctx, score, "", 20, 80, RETRO_FONT);
  ctx.fillText(score, x + w - 12, iy + 1);
  const scoreW = ctx.measureText(score).width;
  void sp;
  // The two lines between.
  const tx = ix + r + 10;
  const tw = x + w - 12 - scoreW - 10 - tx;
  ctx.textAlign = "left";
  ctx.fillStyle = "#ffffff";
  fitFont(ctx, title, "800", 17, tw, "'Archivo', system-ui, sans-serif");
  ctx.fillText(title, tx, iy - 9);
  ctx.fillStyle = "rgba(210,220,240,0.8)";
  fitFont(ctx, sub, "600", 13, tw, "'Archivo', system-ui, sans-serif");
  ctx.fillText(sub, tx, iy + 11);
  ctx.restore();
}

/** The reveal: the props that held ringed, the ladder or the place he fell marked. */
function drawRevealMarks(ctx: CanvasRenderingContext2D, s: GoldrushState, v: GoldrushView): void {
  const C = s.cave.cols;
  ctx.save();
  ctx.strokeStyle = "#ffd84a";
  ctx.lineWidth = 1.5;
  for (let c = 0; c < s.grid.length; c++) {
    if (s.grid[c] !== GR_PROP) continue;
    const x = v.ox + (v.x0 + (c % C) * T + T / 2) * v.K;
    const y = v.oy + (Math.floor(c / C) * T - v.cam + T / 2) * v.K;
    ctx.beginPath();
    ctx.arc(x, y, T * v.K * 0.7, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

/* ───────────────────────── games ───────────────────────── */

/** The play art at a level: the sim with this renderer's draw. */
export function goldrushArtGame(level?: Level | null): ArcadeGame<GoldrushState, ArcadeInputEvent | null> {
  const g = goldrushGameFor(level);
  return { ...g, draw: (ctx, state, size) => drawGoldrush(ctx, state, size) };
}

/** The reveal's map (the whole last cave, lit, the route in gold). */
export const goldrushRevealArt = {
  draw: (ctx: CanvasRenderingContext2D, state: GoldrushState, size: CanvasSize) => drawGoldrush(ctx, state, size, { reveal: true }),
};

/** The armed tool for the control band (0, the prop, the TNT). */
export function goldrushArmed(state: Pick<GoldrushState, "armed">): "prop" | "tnt" | null {
  return state.armed === GR_ARM_PROP ? "prop" : state.armed === GR_ARM_TNT ? "tnt" : null;
}

/**
 * Gold Rush's success layer (replay moments): a gem into the pack, the chamber opening, a prop that held a loose rock,
 * then the escape; a life lost is the miss. Counters the sim already keeps.
 */
export const GOLDRUSH_FX: ArcadeFxSpec<GoldrushState> = {
  game: "goldrush",
  world: "retro",
  width: GOLDRUSH_WORLD_W,
  height: GOLDRUSH_WORLD_H,
  shake: false,
  textInset: 40,
  events: [
    // goldrushRev 2 (the surface depot) runs on its own sim: gems taken, then each load banked.
    { kind: "pop", count: (s) => (isGoldrush2(s) ? (s as unknown as Goldrush2State).gems : s.pack), label: () => "+GEM", textOnly: true },
    { kind: "streak", count: (s) => (isGoldrush2(s) ? (s as unknown as Goldrush2State).trips : s.propsUsed), label: (s) => (isGoldrush2(s) ? "BANKED" : "BRACED"), neon: true },
    { kind: "clear", count: (s) => (s.ended === 1 ? 1 : 0), label: () => null, sweep: true },
  ],
  misses: [{ count: (s) => (isGoldrush2(s) ? (s as unknown as Goldrush2State).damages + (s as unknown as Goldrush2State).lost : s.touches) }],
};

/** The play art wrapped in the shared success layer (the stage draws this). */
export function goldrushPlayGame(level?: Level | null): ArcadeGame<GoldrushState, ArcadeInputEvent | null> {
  const g = goldrushArtGame(level);
  return { ...g, draw: withArcadeFx(GOLDRUSH_FX, g.draw) };
}
