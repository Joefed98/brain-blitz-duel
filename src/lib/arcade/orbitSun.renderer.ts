/**
 * Orbit's signed look (the December 2026 looks build; docs/design/signed-dec-2026/orbit, camera A): the race to the sun
 * (orbitRev 20) seen from well above the course, every world lit, its orbit a ring of light, the river of dust running on
 * to a sun that grows as the race nears it. Older revisions keep orbit.renderer.ts's flat view.
 *
 * Display only: it reads the sim's state and never writes it. The course, the orbits, the rocks and the craft stand where
 * the sim has them, put through one camera; the finish is orbitFinish.renderer.ts.
 */
import { arcadeReducedEffects } from "@/lib/fx/lowEnd";
import { reducedMotion as prefersReducedMotion } from "./art.renderer";
import { roundEndNow, roundEndProgress } from "@/lib/roundEnd/moment";

import type { ArenaSceneView } from "./arenaScene.renderer";
import { courseGhostsNow, drawGhostFigure, ghostHeading, nearestCourseGhosts } from "./courseGhosts.renderer";
import { beginWorlds, BITS, BOOMS, CRAFT, dimRocks, glowOf, orbitArtVersion, orbitImage, plumeOf, RIVER, riverStrip, ROCKS, SMOKE, worldSprite, type World } from "./orbitArt.renderer";
import { ORBIT_BELT_SPAN, ORBIT_EIGHT, ORBIT_TOTAL, orbitBeltOffset, orbitBeltStart, orbitLobes, orbitPos, pathOffset, type Planet } from "./orbit";
import { paintOrbitLoss, paintOrbitWin } from "./orbitFinish.renderer";
import { OR, orbitShown, raceLit, raceNumbers, raceVel, raceAssist, raceBeltCut, raceBelted, raceGrow, type OrbitRaceState } from "./orbitRace";
import { racePower } from "./orbitRace.renderer";
import { orbitCrossingSegments } from "./orbitSlips";
import { framesBehind } from "./slowFrames";
import type { CanvasSize } from "./engine";

export type Ctx = CanvasRenderingContext2D;
const FP = 256;
const TAU = Math.PI * 2;
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
const hash = (a: number, b: number) => {
  let h = Math.imul(Math.imul(a | 0, 0x9e3779b1) ^ (b | 0), 0x85ebca6b) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35) >>> 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

/* ================================ Live models ================================ */

/** What the 3D view (src/lib/three/games/orbitSun3d.ts) stands in for, in picture px, listed far to near. */
export type SunPiece =
  | { is: "world"; key: string; world: World; x: number; y: number; r: number; lean: number; turn: number; dim: number }
  | { is: "rock"; x: number; y: number; r: number; h: number; spin: number }
  | { is: "craft"; x: number; y: number; heading: number; bank: number; px: number; alpha: number }
  | { is: "light"; shape: LightShape; rgb: string; x: number; y: number; rx: number; ry: number; a: number };
/** Light added on: a soft glow, a flat round (the sun's flare), or the win's front running out from the sun, or its flare (whole to
 *  half way out, then soft to nothing). A shade is laid over. */
export type LightShape = "glow" | "round" | "front" | "flare" | "shade";
export interface SunCast {
  fit: Fit;
  /** The sun, how bright it is, and the light round it (R from its middle to the picture's edge). */
  sun: { x: number; y: number; r: number; light: number; halo: HTMLCanvasElement | null; R: number } | null;
  pieces: SunPiece[];
  /** How much of the stage's foot fades into the page, in picture px. */
  foot: number;
}
let cast: SunCast | null = null;
/** The canvas being cast: a ghost's own small layer is drawn as ever. */
let castOn: Ctx | null = null;
/**
 * Draws a frame with the models left out: each is listed for the 3D canvas underneath, and its place on this canvas is
 * cleared, so a ring behind a world stays behind it. The sky and the sun's disc go to that canvas too.
 */
export function castOrbitSun(ctx: Ctx, s: OrbitRaceState, size: CanvasSize): SunCast {
  const list: SunCast = (cast = { fit: fitOf(size.width, size.height), sun: null, pieces: [], foot: FOOT });
  castOn = ctx;
  try {
    drawOrbitSun(ctx, s, size);
  } finally {
    cast = castOn = null;
  }
  return list;
}
const listed = (p: SunPiece): void => void cast!.pieces.push(p);
/** Light that is added on, given to the 3D canvas when there is one: over a clear canvas it could only cover what is under it. */
export function castLight(ctx: Ctx, shape: LightShape, rgb: string, x: number, y: number, rx: number, ry: number, a: number): boolean {
  if (!cast || ctx !== castOn) return false;
  listed({ is: "light", shape, rgb, x, y, rx, ry, a: Math.min(1, a) * ctx.globalAlpha });
  return true;
}
/** Clears a round place on the canvas. */
function cleared(ctx: Ctx, x: number, y: number, r: number): void {
  const was = ctx.globalCompositeOperation;
  ctx.globalCompositeOperation = "destination-out";
  ctx.fillStyle = "#000";
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
  ctx.globalCompositeOperation = was;
}

/** The glow sheet with its black taken out to nothing: the same light on a painted sky, and no dark box on a clear canvas. */
let lit: { c: HTMLCanvasElement; from: unknown } | null = null;
function lightSheet(ctx: Ctx): CanvasImageSource | null {
  const sheet = orbitImage("glow");
  if (!sheet || lit?.from === sheet) return sheet && lit!.c;
  const c = (ctx.canvas as HTMLCanvasElement | undefined)?.ownerDocument?.createElement("canvas"), g = c?.getContext("2d", { willReadFrequently: true });
  if (!c || !g) return sheet;
  [c.width, c.height] = [sheet.width, sheet.height];
  g.drawImage(sheet, 0, 0);
  const pic = g.getImageData?.(0, 0, c.width, c.height);
  if (!pic) return sheet;
  const d = pic.data;
  for (let i = 0; i < d.length; i += 4) {
    const a = Math.max(d[i]!, d[i + 1]!, d[i + 2]!);
    if (a === 0) d[i + 3] = 0;
    else for (let k = 0; k < 4; k++) d[i + k] = k === 3 ? a : (d[i + k]! * 255) / a;
  }
  g.putImageData(pic, 0, 0);
  lit = { c, from: sheet };
  return c;
}

/* ================================ The camera ================================ */

/** The signed picture's play area: 390 across, 792 down. A shorter screen sees the part from `cut` down. */
export const PICTURE = { w: 390, h: 792, tall: 640 } as const;
const PITCH = 0.74, FOCAL = 760, HIGH = 600, ROW = 640, CENTRE = 0.82 * PICTURE.h;
const COS = Math.cos(PITCH), SIN = Math.sin(PITCH), BACK = HIGH / Math.tan(PITCH + Math.atan((ROW - CENTRE) / FOCAL));
/**
 * The craft's length in world px: the sim's 20 px body and the 2 px either side the bounds rule allows, so what is seen is
 * what crashes. The signed picture draws it 61 px long on screen, about three times this; that needs a rule change first.
 */
export const CRAFT_LONG = 24;
/** Its length in the model's own units, nose to bell with its dark edge: what `px` long means in paintCraft. */
export const CRAFT_UNITS = 2.88;
/** The craft's length on this course: orbitRev 21's body is 30 px, so it is drawn 34 px long. */
export const craftLong = (s: { race: { body?: number | undefined } }): number => CRAFT_LONG + (2 * raceGrow(s.race)) / FP;
/** Near the end the camera stops climbing, so the last worlds, the sun's ring and the sun are all in the picture. */
const LAST_FOCUS = 37;

/** How the picture sits in a drawn view: its scale, its left edge and the first row shown. */
export interface Fit {
  k: number;
  left: number;
  cut: number;
}
export function fitOf(width: number, height: number): Fit {
  const k = Math.min(width / PICTURE.w, height / PICTURE.tall);
  return { k, left: (width / k - PICTURE.w) / 2, cut: 0.408 * Math.max(0, PICTURE.h - height / k) };
}

export interface Eye {
  x: number;
  y: number;
  yaw: number;
}
export interface Spot {
  x: number;
  y: number;
  /** Picture px to a world px there, and how far off it is. */
  s: number;
  d: number;
}
export class Lens {
  readonly ux: number;
  readonly uy: number;
  private readonly ex: number;
  private readonly ey: number;
  constructor(readonly eye: Eye) {
    this.ux = Math.sin(eye.yaw);
    this.uy = -Math.cos(eye.yaw);
    this.ex = eye.x - this.ux * BACK;
    this.ey = eye.y - this.uy * BACK;
  }
  /** World (x, y), `up` px above the course's plane, on the picture. */
  at(x: number, y: number, up = 0): Spot {
    const dx = x - this.ex, dy = y - this.ey, on = dx * this.ux + dy * this.uy, d = Math.max(40, on * COS + (HIGH - up) * SIN);
    return { x: PICTURE.w / 2 + (FOCAL * (dy * this.ux - dx * this.uy)) / d, y: CENTRE + (FOCAL * ((HIGH - up) * COS - on * SIN)) / d, s: FOCAL / d, d };
  }
}

type RaceView = Pick<OrbitRaceState, "planets" | "cur" | "flying" | "x" | "y">;
function wantedEye(s: RaceView): Eye {
  const c = Math.min(s.cur, LAST_FOCUS), p = s.planets[c]!, n = (k: number) => s.planets[Math.min(ORBIT_TOTAL, c + k)]!;
  const mx = (n(1).x + n(2).x + n(3).x) / 3;
  const y = s.flying > 0 && s.cur < LAST_FOCUS ? lerp(p.y, s.y, 0.6) : p.y;
  return { x: lerp(p.x, mx, 0.52) / FP, y: y / FP, yaw: clamp(Math.atan2(n(3).x - p.x, Math.max(1, p.y - n(3).y)) * 0.35, -0.16, 0.16) };
}

/** What the view remembers between frames, by canvas: the camera, the craft's way, and where a flight was lost. */
interface Memory {
  tick: number;
  eye: Eye;
  way: { x: number; y: number; e: number; t: number }[];
  lost: { at: number; why: number; x: number; y: number; vx: number; vy: number } | null;
  vx: number;
  vy: number;
  bank: number;
  heading: number;
}
const memories = new WeakMap<object, Memory>();
const WAY = 150;
/** The finish shows more of it: the last orbits and the flights between them. */
const WAKE = 420;
function remember(ctx: object, s: OrbitRaceState): Memory {
  const want = wantedEye(s), x = s.x / FP, y = s.y / FP;
  let m = memories.get(ctx);
  if (!m || s.tick < m.tick || s.tick - m.tick > 90) {
    m = { tick: s.tick, eye: want, way: [], lost: null, vx: 0, vy: 0, bank: 0, heading: headingOf(s) };
    // A picture drawn once has no way behind it yet: the orbit it has just come round.
    if (s.flying === 0 && !(s.warp ?? 0) && !(s.hold ?? 0)) {
      const n = Math.min(70, Math.max(0, s.tick - Math.max(0, s.race.caught)));
      for (let k = n; k > 0; k -= 3) {
        const p = orbitPos(s.race.here, (s.angle - s.race.here.dir * s.race.here.omega * k) & 65535);
        m.way.push({ x: p.x / FP, y: p.y / FP, e: racePower(s) * (1 - k / 90), t: s.tick - k });
      }
    }
    memories.set(ctx, m);
  }
  const dt = s.tick - m.tick;
  if (dt > 0) {
    const ease = 1 - Math.exp(-dt / 24), turn = 1 - Math.exp(-dt / 60);
    m.eye = { x: lerp(m.eye.x, want.x, ease), y: lerp(m.eye.y, want.y, ease), yaw: lerp(m.eye.yaw, want.yaw, turn) };
    if (s.race.lostAt > m.tick && s.race.lostAt <= s.tick) {
      const last = m.way[m.way.length - 1];
      if (last) m.lost = { at: s.race.lostAt, why: s.race.why, x: last.x + m.vx * 0.5, y: last.y + m.vy * 0.5, vx: m.vx, vy: m.vy };
      m.way = [];
    }
    if ((s.warp ?? 0) > 0) m.way = [];
    const h = headingOf(s), d = Math.atan2(Math.sin(h - m.heading), Math.cos(h - m.heading));
    m.bank = lerp(m.bank, clamp((d / dt) * 7, -0.7, 0.7), 1 - Math.exp(-dt / 5));
    m.heading = h;
  }
  if (s.flying > 0) {
    m.vx = s.vx / FP;
    m.vy = s.vy / FP;
  }
  // A slow phone draws few frames: the bend between two of them is the orbit's own, not a straight line.
  if (dt > 3 && s.flying === 0 && m.way.length && !(s.hold ?? 0) && !(s.warp ?? 0) && s.tick - s.race.caught >= dt)
    for (let step = arcadeReducedEffects() ? 6 : 3, k = dt - step; k > 1; k -= step) {
      const p = orbitPos(s.race.here, (s.angle - s.race.here.dir * s.race.here.omega * k) & 65535);
      m.way.push({ x: p.x / FP, y: p.y / FP, e: racePower(s), t: s.tick - k });
    }
  const last = m.way[m.way.length - 1];
  if (!(s.hold ?? 0) && !(s.warp ?? 0) && (!last || (last.t < s.tick && Math.hypot(last.x - x, last.y - y) > 2.5))) m.way.push({ x, y, e: racePower(s), t: s.tick });
  while (m.way.length && s.tick - m.way[0]!.t > WAKE) m.way.shift();
  if (m.lost && s.tick - m.lost.at > 90) m.lost = null;
  m.tick = s.tick;
  return m;
}
/** Which way the craft points, a turn from straight up the course (clockwise). */
function headingOf(s: OrbitRaceState): number {
  if (s.flying > 0) return Math.atan2(s.vx, -s.vy);
  const p = s.race.here, a = pathOffset(p, s.angle), b = pathOffset(p, (s.angle + p.dir * 256) & 65535);
  return Math.atan2(b.u - a.u, -(b.v - a.v));
}
/** The craft kept in the picture: where it would pass 150 px from the middle or run off the foot, the eye moves with it. */
function heldLens(eye: Eye, x: number, y: number, fit: Fit, height: number): Lens {
  const lens = new Lens(eye), p = lens.at(x, y);
  const out = Math.max(0, Math.abs(p.x - PICTURE.w / 2) - 150) * Math.sign(p.x - PICTURE.w / 2), foot = fit.cut + height / fit.k - 40;
  const low = Math.max(0, p.y - foot);
  if (!out && !low) return lens;
  return new Lens({ x: eye.x - (lens.uy * out) / p.s, y: eye.y + (lens.ux * out) / p.s + (low / p.s) * 1.45, yaw: eye.yaw });
}

/* ================================ The worlds ================================ */

const KINDS: readonly (readonly [World, string])[] = [["terran", "84,228,134"], ["rose", "255,112,160"], ["ice", "116,207,255"], ["amber", "255,180,84"]];
export function worldOf(p: Planet, i: number): { world: World; rgb: string } {
  if (i === ORBIT_TOTAL) return { world: "amber", rgb: "255,210,122" };
  if (i % 7 === 5) return { world: "lava", rgb: "255,138,74" };
  if (i % 7 === 3) return { world: "violet", rgb: "168,132,255" };
  const [world, rgb] = KINDS[p.colour % 4]!;
  return { world, rgb };
}
const WARM = new Set(["255,112,160", "255,180,84", "255,138,74", "255,210,122"]);
/** The exhaust and the trail wear the colour the ring does not have. */
const burnOf = (rgb: string) => (WARM.has(rgb) ? "0,200,255" : "255,106,0");

const PATH = 64;
const paths = new WeakMap<Planet, Float32Array>();
/** The orbit the sim flies, as points round its planet (world px). */
export function ringPath(p: Planet): Float32Array {
  let pts = paths.get(p);
  if (!pts) {
    pts = new Float32Array(PATH * 2);
    for (let k = 0; k < PATH; k++) {
      const o = pathOffset(p, (k * 65536) / PATH);
      pts[k * 2] = o.u / FP;
      pts[k * 2 + 1] = o.v / FP;
    }
    paths.set(p, pts);
  }
  return pts;
}
export const CROSSING = "#FF4B35";
const crossings = new WeakMap<Planet, ReturnType<typeof orbitCrossingSegments>>();
function crossingOf(p: Planet): ReturnType<typeof orbitCrossingSegments> {
  let segs = crossings.get(p);
  if (!segs) crossings.set(p, (segs = orbitCrossingSegments(p)));
  return segs;
}
export function glow(ctx: Ctx, rgb: string, x: number, y: number, rx: number, ry: number, a: number): void {
  if (a <= 0.004 || castLight(ctx, ctx.globalCompositeOperation === "lighter" ? "glow" : "shade", rgb, x, y, rx, ry, a)) return;
  puff(ctx, rgb, x, y, rx, ry, a);
}
/** The same light laid on this picture itself, over its rings and lines: fire and smoke in front of them. */
export function puff(ctx: Ctx, rgb: string, x: number, y: number, rx: number, ry: number, a: number): void {
  const g = a <= 0.004 ? null : glowOf(rgb);
  if (!g) return;
  const was = ctx.globalAlpha;
  ctx.globalAlpha = was * Math.min(1, a);
  ctx.drawImage(g, x - rx, y - ry, rx * 2, ry * 2);
  ctx.globalAlpha = was;
}
const pale = (rgb: string, t: number) => rgb.split(",").map((v) => Math.round(lerp(Number(v), 255, t))).join();

export interface Scene {
  ctx: Ctx;
  s: OrbitRaceState;
  lens: Lens;
  /** Seconds of the round (still under reduced motion), the round's tick and the device px to a picture px. */
  sec: number;
  ratio: number;
  lite: boolean;
  /** The finish or the box is up: nothing moves fast now, so the rings are drawn whole even where frames are dear. */
  end: boolean;
  still: boolean;
  /** What is shown past the picture's sides, and its rows. */
  left: number;
  top: number;
  foot: number;
  /** The finish's own light on world `i`: 0 to 1 of gold, and how much of its own light is left. */
  gold: (i: number) => number;
  dim: number;
}

/**
 * The rings' haze, drawn small and laid over the sky in one go: wide soft strokes are the dearest thing in the picture, and
 * nothing in them is finer than this.
 */
const HAZE = 0.25;
const hazes = new WeakMap<object, CanvasRenderingContext2D>();
function hazeOf(v: Scene, w: number, h: number): CanvasRenderingContext2D | null {
  const c = v.ctx.canvas as HTMLCanvasElement | undefined;
  if (v.lite || !c?.ownerDocument) return null;
  let g = hazes.get(c);
  if (!g) {
    const made = c.ownerDocument.createElement("canvas").getContext("2d");
    if (!made) return null;
    hazes.set(c, (g = made));
  }
  const W = Math.ceil(w * HAZE), H = Math.ceil(h * HAZE);
  if (g.canvas.width !== W || g.canvas.height !== H) [g.canvas.width, g.canvas.height] = [W, H];
  else {
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, W, H);
  }
  return g;
}

/**
 * A world's orbit as light: a pale line in a soft glow of its colour. `clear`: the craft, round which it falls dark. `part`:
 * its haze alone, its line alone, or (left out) both.
 */
export function paintRing(v: Scene, i: number, strength: number, pulse: number, rgb: string, clear?: Spot, part?: "haze" | "line"): void {
  const { ctx, s, lens } = v, p = orbitShown(s, i), pts = ringPath(p), cx = p.x / FP, cy = p.y / FP;
  const mid = lens.at(cx, cy), px = (p.ring / FP) * mid.s;
  if (px < 1.5 || (part === "haze" && px < 18)) return;
  // Drawn from the point nearest the craft, where it is dark, so no join shows.
  let first = 0;
  if (clear) {
    let near = Infinity;
    for (let k = 0; k < PATH; k++) {
      const q = lens.at(cx + pts[k * 2]!, cy + pts[k * 2 + 1]!), d = Math.hypot(q.x - clear.x, q.y - clear.y);
      if (d < near) [near, first] = [d, k];
    }
  }
  const step = px > 60 ? 1 : px > 22 ? 2 : 4, sx: number[] = [], sy: number[] = [];
  for (let k = 0; k < PATH; k += v.lite && !clear && !v.end ? step * 2 : step) {
    const j = (k + first) % PATH, q = lens.at(cx + pts[j * 2]!, cy + pts[j * 2 + 1]!);
    sx.push(q.x);
    sy.push(q.y);
  }
  const n = sx.length, core = Math.max(0.7, (1.1 + mid.d * 0.0022) * mid.s), a = Math.min(1.25, strength);
  ctx.globalCompositeOperation = "lighter";
  // The well inside it: a breath of its colour, deepest at the world.
  if (px > 14 && !v.lite && part !== "line") glow(ctx, rgb, mid.x, mid.y, px * 1.34, px * 0.84, 0.42 * a + 0.4 * pulse);
  const all: [number, number, string][] = px < 18 ? [[core + 0.4, 0.8 * a + pulse, pale(rgb, 0.25)]] : v.lite ? [[core * 1.5, 0.7 * a + pulse, pale(rgb, 0.16)]] : px < 44 ? [[core + 10 * mid.s, 0.17 * a + 0.3 * pulse, rgb], [core + 3.5 * mid.s, 0.24 * a + 0.4 * pulse, rgb], [core * 1.1, 0.6 * a + pulse, pale(rgb, 0.46)]] : [[core + 21 * mid.s, 0.075 * a + 0.2 * pulse, rgb], [core + 14 * mid.s, 0.09 * a + 0.2 * pulse, rgb], [core + 8.5 * mid.s, 0.12 * a + 0.25 * pulse, rgb], [core + 4 * mid.s, 0.18 * a + 0.3 * pulse, rgb], [core * 1.1, 0.62 * a + pulse, pale(rgb, 0.42)]];
  const passes: [number, number, string][] = part === "haze" ? (px < 44 ? [[core + 8 * mid.s, 0.34 * a + 0.6 * pulse, rgb]] : [[core + 19 * mid.s, 0.13 * a + 0.28 * pulse, rgb], [core + 8 * mid.s, 0.25 * a + 0.45 * pulse, rgb]]) : part === "line" ? all.slice(-1) : all;
  ctx.lineJoin = v.lite ? "bevel" : "round";
  for (const [w, alpha, col] of passes) {
    ctx.lineWidth = w;
    ctx.strokeStyle = `rgb(${col})`;
    if (!clear) {
      ctx.globalAlpha = Math.min(1, alpha);
      ctx.beginPath();
      ctx.moveTo(sx[0]!, sy[0]!);
      for (let k = 1; k < n; k++) ctx.lineTo(sx[k]!, sy[k]!);
      ctx.closePath();
      ctx.stroke();
      continue;
    }
    // Lit runs of the ring, each as bright as it is clear of the craft.
    let k = 0;
    const lit = (j: number) => Math.round(6 * smooth(0.4 * craftLong(v.s) * clear.s, 0.95 * craftLong(v.s) * clear.s, Math.hypot(sx[j % n]! - clear.x, (sy[j % n]! - clear.y) * 1.15)));
    while (k < n) {
      const at = lit(k);
      let e = k + 1;
      while (e < n && lit(e) === at) e++;
      if (at > 0) {
        ctx.globalAlpha = Math.min(1, (alpha * at) / 6);
        ctx.beginPath();
        ctx.moveTo(sx[k]!, sy[k]!);
        for (let j = k + 1; j <= e; j++) ctx.lineTo(sx[j % n]!, sy[j % n]!);
        ctx.stroke();
      }
      k = e;
    }
  }
  // Letting go where a pair's path crosses itself is a crash: just that part of it burns red.
  if (p.kind === ORBIT_EIGHT && px > 14 && part !== "haze") {
    ctx.globalAlpha = Math.min(1, a);
    ctx.lineWidth = core * 1.5;
    ctx.strokeStyle = CROSSING;
    for (const seg of crossingOf(p)) {
      ctx.beginPath();
      seg.forEach((o, k) => {
        const q = lens.at(cx + o.u, cy + o.v);
        if (k) ctx.lineTo(q.x, q.y);
        else ctx.moveTo(q.x, q.y);
      });
      ctx.stroke();
    }
    glow(ctx, "255,60,40", mid.x, mid.y, 9 * mid.s + 3, 6 * mid.s + 2, 0.5);
  }
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = "source-over";
}

/** The rings far up the course, each a thin line: those of one colour and strength go down in one stroke, under every world. */
function paintFarRings(v: Scene, ring: (i: number) => { a: number; pulse: number }, near: number): Set<number> {
  const { ctx, s, lens } = v, done = new Set<number>(), runs = new Map<string, { a: number; rgb: string; w: number; path: Path2D }>();
  if (typeof Path2D === "undefined") return done;
  const small = v.lite ? 40 : 18;
  for (let i = near + 1; i <= ORBIT_TOTAL; i++) {
    const p = orbitShown(s, i), mid = lens.at(p.x / FP, p.y / FP), px = (p.ring / FP) * mid.s, r = ring(i);
    if (px >= small || r.pulse > 0 || v.gold(i) > 0.02 || p.kind === ORBIT_EIGHT && px > 14 || mid.d <= 80 || mid.d >= 6200) continue;
    done.add(i);
    if (px < 1.5 || mid.y + px < v.top || mid.y - px > v.foot) continue;
    const { rgb } = worldOf(s.planets[i]!, i), coarse = v.lite ? 3 : 8, a = Math.round(Math.min(1.25, r.a * v.dim) * coarse) / coarse, w = v.lite ? 1.4 : Math.round((Math.max(0.7, (1.1 + mid.d * 0.0022) * mid.s) + 0.4) * 3) / 3, key = `${rgb}/${a}/${w}`;
    let run = runs.get(key);
    if (!run) runs.set(key, (run = { a, rgb, w, path: new Path2D() }));
    const pts = ringPath(p), step = px > 22 ? 2 : 4;
    for (let k = 0; k < PATH; k += step) {
      const q = lens.at(p.x / FP + pts[k * 2]!, p.y / FP + pts[k * 2 + 1]!);
      if (k) run.path.lineTo(q.x, q.y);
      else run.path.moveTo(q.x, q.y);
    }
    run.path.closePath();
  }
  ctx.globalCompositeOperation = "lighter";
  for (const { a, rgb, w, path } of runs.values()) {
    ctx.globalAlpha = Math.min(1, 0.8 * a);
    ctx.lineWidth = w;
    ctx.strokeStyle = `rgb(${pale(rgb, 0.25)})`;
    ctx.stroke(path);
  }
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = "source-over";
  return done;
}

/** World `i` itself: its lit globe (a pair's two), standing on the plane at the sim's own size. */
export function paintWorld(v: Scene, i: number): void {
  if (i === ORBIT_TOTAL) return;
  const { ctx, s, lens } = v, p = s.planets[i]!, { world, rgb } = worldOf(p, i);
  const lobes = p.kind === ORBIT_EIGHT ? [-orbitLobes(p) / FP, orbitLobes(p) / FP] : [0];
  lobes.forEach((off, k) => {
    const at = lens.at(p.x / FP + off, p.y / FP), r = ((p.r / FP) * (lobes.length > 1 ? 0.8 : 1)) * at.s;
    if (at.y + r * 1.4 < v.top || at.y - r * 1.4 > v.foot || at.x < -r * 2 || at.x > PICTURE.w + r * 2) return;
    globe(v, `${i}:${k}`, world, i, at, r, rgb);
    const g = v.gold(i);
    if (g > 0) {
      ctx.globalCompositeOperation = "lighter";
      const wide = Math.max(r, 6);
      glow(ctx, "255,160,44", at.x, at.y, wide * 6, wide * 6, 0.8 * g);
      glow(ctx, "255,206,70", at.x, at.y, wide * 3.2, wide * 3.2, 0.9 * g);
      glow(ctx, "255,232,140", at.x, at.y, wide * 1.7, wide * 1.7, 0.7 * g);
      ctx.globalCompositeOperation = "source-over";
    }
  });
}
function globe(v: Scene, key: string, world: World, i: number, at: Spot, r: number, rgb: string): void {
  const { ctx } = v;
  if (!v.lite && r > 5) {
    ctx.globalCompositeOperation = "lighter";
    glow(ctx, rgb, at.x, at.y, r * 2, r * 2, 0.42);
    ctx.globalCompositeOperation = "source-over";
  }
  if (cast) {
    listed({ is: "world", key, world, x: at.x, y: at.y, r, lean: i % 3, turn: i * 1.7 + v.sec * 0.25, dim: v.dim });
    return cleared(ctx, at.x, at.y, r * 0.99);
  }
  const pic = worldSprite(key, world, i % 3, i * 1.7 + v.sec * 0.25, r * 2 * v.ratio, v.lite);
  if (pic) ctx.drawImage(pic.c, at.x - r * pic.half, at.y - r * pic.half, r * 2 * pic.half, r * 2 * pic.half);
  else {
    ctx.fillStyle = `rgb(${rgb})`;
    ctx.beginPath();
    ctx.arc(at.x, at.y, r, 0, TAU);
    ctx.fill();
  }
}

/** The river from world to world: a slow run of lit dust, warmer the nearer the sun. */
function paintRiver(v: Scene, i: number): void {
  const strip = riverStrip();
  if (!strip) return;
  const { ctx, s, lens } = v, a = s.planets[i]!, b = s.planets[i + 1]!, p0 = s.planets[Math.max(0, i - 1)]!, p3 = s.planets[Math.min(ORBIT_TOTAL, i + 2)]!;
  const A = lens.at(a.x / FP, a.y / FP), B = lens.at(b.x / FP, b.y / FP), len = Math.hypot(B.x - A.x, B.y - A.y);
  if (Math.max(A.y, B.y) < v.top - 10 || Math.min(A.y, B.y) > v.foot + 20 || len < (v.lite ? 24 : 3)) return;
  const parts = v.lite ? 1 : len > 90 ? 5 : len > 34 ? 3 : 1, far = Math.hypot(b.x - a.x, b.y - a.y) / FP;
  const point = (t: number) => {
    // A gentle bend through the worlds either side.
    const m = t * (1 - t) * 0.16, tx = p3.x - b.x - (b.x - a.x), ty = p3.y - b.y - (b.y - a.y), ux = a.x - p0.x - (b.x - a.x), uy = a.y - p0.y - (b.y - a.y);
    return lens.at((lerp(a.x, b.x, t) + m * (ux * (1 - t) - tx * t)) / FP, (lerp(a.y, b.y, t) + m * (uy * (1 - t) - ty * t)) / FP);
  };
  ctx.globalCompositeOperation = "lighter";
  // It runs in under the far world, not over its face.
  const till = i + 1 === ORBIT_TOTAL || b.kind === ORBIT_EIGHT ? 1 : clamp(1 - ((b.r / FP) * B.s * 0.94) / len, 0.3, 1);
  let q0 = point(0);
  const run = far * 1.05 * till;
  for (let k = 0; k < parts; k++) {
    const q1 = point(((k + 1) / parts) * till), dx = q1.x - q0.x, dy = q1.y - q0.y, l = Math.hypot(dx, dy) || 1, w = 24 * q0.s;
    const from = (((i * 71 + (k / parts) * run - v.sec * 34) % RIVER.h) + RIVER.h) % RIVER.h;
    ctx.save();
    ctx.globalAlpha = 0.85 * v.dim * smooth(560, 760, q0.d) * lerp(1, 0.55, smooth(1500, 4200, q0.d)) + 0.0001;
    ctx.translate(q0.x, q0.y);
    ctx.transform(-dy / l, dx / l, dx / l, dy / l, 0, 0);
    ctx.drawImage(strip, 0, from, RIVER.w, run / parts, -w / 2, 0, w, l);
    ctx.restore();
    q0 = q1;
  }
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = "source-over";
}

/* ================================ Rocks, moons, holes ================================ */

function rock({ ctx, top, foot, lite }: Scene, at: Spot, r: number, h: number, spin: number): void {
  if (at.y < top - 12 || at.y > foot + 12) return;
  if (cast && r * at.s > 1) {
    listed({ is: "rock", x: at.x, y: at.y, r: r * at.s, h, spin });
    return cleared(ctx, at.x, at.y, r * at.s * 0.8);
  }
  const kit = orbitImage("kit"), d = (r * at.s * ROCKS.cell) / ROCKS.unit;
  if (!kit) {
    ctx.fillStyle = "#8A7460";
    ctx.beginPath();
    ctx.arc(at.x, at.y, Math.max(0.5, r * at.s), 0, TAU);
    ctx.fill();
    return;
  }
  const k = (h * 8) | 0;
  if (lite || r * at.s < 2.4) {
    ctx.drawImage(kit, ROCKS.x + k * ROCKS.cell, ROCKS.y, ROCKS.cell, ROCKS.cell, at.x - d / 2, at.y - d / 2, d, d);
    return;
  }
  ctx.save();
  ctx.translate(at.x, at.y);
  ctx.rotate(Math.sin(spin + h * 40) * 0.5);
  ctx.drawImage(kit, ROCKS.x + k * ROCKS.cell, ROCKS.y, ROCKS.cell, ROCKS.cell, -d / 2, -d / 2, d, d);
  ctx.restore();
}
/** Planet `i`'s belt: a quarter-ring of rocks inside the band the sim crashes in (2 px either side of its line, and 2 px of art). */
export function paintBelt(v: Scene, i: number): void {
  // orbitRev 21's belt stands in a little and is a little shorter, as the sim meets it (orbitRace.ts raceBelted).
  const p = raceBelted(v.s.planets[i]!, v.s.race), from = orbitBeltStart(p, v.s.tick), cut = raceBeltCut(p, v.s.race);
  if (from < 0) return;
  const start = from + cut, span = ORBIT_BELT_SPAN - 2 * cut;
  const mid = v.lens.at(p.x / FP, p.y / FP);
  if (mid.s < 0.12) return;
  if (mid.s < (v.lite ? 0.5 : 0.28)) return paintFarBelt(v, p, start, span);
  const n = mid.s > 0.42 ? 34 : 18;
  for (let k = 0; k <= n; k++) {
    const o = orbitBeltOffset(p, (start + Math.trunc((span * k) / n)) & 65535), h = hash(p.x ^ p.y, k * 7 + 1), big = k % 4 === 0 ? 3.5 : 2.2 + h * 1.1;
    rock(v, v.lens.at((p.x + o.u) / FP, (p.y + o.v) / FP), big, hash(p.x, k * 3), v.still ? 0 : v.sec * 0.7);
  }
}
/** A belt too far off to tell one rock's face from another's: the same rocks, each a chip of one shape with its lit side. */
function paintFarBelt(v: Scene, p: Planet, start: number, span: number): void {
  const { ctx, lens } = v, n = 18;
  for (const [fill, up, wide] of [["#4A3A30", 0, 1], ["#A08A74", 0.35, 0.6]] as const) {
    ctx.fillStyle = fill;
    ctx.beginPath();
    for (let k = 0; k <= n; k++) {
      const o = orbitBeltOffset(p, (start + Math.trunc((span * k) / n)) & 65535), at = lens.at((p.x + o.u) / FP, (p.y + o.v) / FP), r = (k % 4 ? 2.4 : 3.3) * at.s * wide, y = at.y - r * up;
      ctx.moveTo(at.x - r, y);
      ctx.lineTo(at.x - r * 0.2, y - r);
      ctx.lineTo(at.x + r, y - r * 0.2);
      ctx.lineTo(at.x + r * 0.3, y + r);
    }
    ctx.fill();
  }
}
function paintField(v: Scene, f: number): void {
  for (const [k, r] of v.s.fields![f]!.rocks.entries()) rock(v, v.lens.at(r.x / FP, r.y / FP), r.r / FP, hash(r.x, k), v.still ? 0 : v.sec * 0.35);
}
/** A slingshot moon in its pale ring: the reach of its pull. It turns gold once it has slung the craft on. */
function paintMoon(v: Scene, i: number): void {
  const { ctx, lens, s } = v, m = s.moons![i]!, x = m.x / FP, y = m.y / FP, at = lens.at(x, y), used = ((s.slung ?? 0) >> i) & 1, reach = raceAssist(s.race) / FP, r = (OR.moon / FP) * at.s;
  if (at.y < v.top - 40 || at.y > v.foot + 60 || at.s < 0.08) return;
  const rgb = used ? "255,209,122" : "206,220,255";
  ctx.globalCompositeOperation = "lighter";
  if (!v.lite) glow(ctx, rgb, at.x, at.y, reach * at.s, reach * at.s * 0.62, 0.13);
  for (const [w, a] of [[v.lite ? 1.1 : 1.9 * at.s, 0.85]]) {
    ctx.globalAlpha = a!;
    ctx.strokeStyle = `rgb(${rgb})`;
    ctx.lineWidth = Math.max(0.6, w!);
    ctx.beginPath();
    for (let k = 0; k < 28; k++) {
      const q = lens.at(x + Math.cos((k / 28) * TAU) * reach, y + Math.sin((k / 28) * TAU) * reach);
      if (k) ctx.lineTo(q.x, q.y);
      else ctx.moveTo(q.x, q.y);
    }
    ctx.closePath();
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = "source-over";
  globe(v, `m${i}`, "moon", i, at, r, "136,144,184");
}
/** A black hole: a dark heart, the sim's own size, in a bright bent disc. One already passed is spent. */
function paintHole(v: Scene, i: number): void {
  const { ctx, lens, s } = v, h = s.holes![i]!, at = lens.at(h.x / FP, h.y / FP), live = h.to > s.cur, sheet = lightSheet(ctx), R = 60 * at.s;
  if (at.y < v.top - R || at.y > v.foot + R || at.s < 0.08) return;
  if (sheet) {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.globalAlpha = live ? 0.62 : 0.2;
    ctx.translate(at.x, at.y);
    ctx.scale(1, 0.66);
    ctx.rotate(-v.sec * 0.5);
    ctx.drawImage(sheet, 512, 0, 256, 256, -R, -R, R * 2, R * 2);
    ctx.restore();
  }
  const r = (OR.hole / FP) * at.s * 0.86;
  ctx.fillStyle = "#000004";
  ctx.beginPath();
  ctx.ellipse(at.x, at.y - r * 0.14, r, r * 0.9, 0, 0, TAU);
  ctx.fill();
}

/* ================================ The sky ================================ */

/** The nebula, over any part of the picture's plane: x from -900 to 1290, rows from -60 to 960. */
function paintSky(ctx: Ctx, x0: number, y0: number, x1: number, y1: number): void {
  const wide = x0 < -125 || x1 > 515 || y1 > 920, sheet = orbitImage(wide ? "wide" : "sky");
  ctx.fillStyle = "#04030F";
  ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
  if (!sheet) return;
  const [ox, k] = wide ? [-900, 0.7] : [-125, 1.5], w = sheet.width / k, h = sheet.height / k;
  const a = Math.max(x0, ox), b = Math.min(x1, ox + w), c = Math.max(y0, -60), d = Math.min(y1, -60 + h);
  if (b > a && d > c) ctx.drawImage(sheet, (a - ox) * k, (c + 60) * k, (b - a) * k, (d - c) * k, a, c, b - a, d - c);
  // The mockup's plane ends there; beyond it the sky's own edge runs on.
  if (x1 > ox + w) ctx.drawImage(sheet, sheet.width - 2, (c + 60) * k, 1, (d - c) * k, ox + w - 1, c, x1 - ox - w + 1, d - c);
  if (x0 < ox) ctx.drawImage(sheet, 1, (c + 60) * k, 1, (d - c) * k, x0, c, ox - x0 + 1, d - c);
}
/** The same sky kept at the canvas's own size, so a frame lays it down without scaling it again. */
const skies = new WeakMap<object, { key: string; c: HTMLCanvasElement }>();
function laySky(v: Scene, sun: Sun | null): boolean {
  if (cast) return false;
  const { ctx } = v, node = ctx.canvas as HTMLCanvasElement | undefined, x0 = -v.left, x1 = PICTURE.w + v.left;
  const t = ctx.getTransform?.(), W = Math.round((x1 - x0) * (t?.a ?? 1)), H = Math.round((v.foot - v.top) * (t?.d ?? 1));
  // A picture drawn once, or on a canvas that is no element, is painted straight on.
  if (!node?.isConnected || !t || W < 8 || H < 8 || W * H > 4e6) {
    paintSky(ctx, x0, v.top, x1, v.foot);
    return false;
  }
  // A slow phone keeps the sun's light in it too, a step behind the sun.
  const lit = sun && { x: Math.round(sun.x / 14) * 14, y: Math.round(sun.y / 14) * 14, r: Math.round(sun.r / 12) * 12 };
  const key = [W, H, v.left, v.top, orbitArtVersion(), lit?.x, lit?.y, lit?.r].join();
  let kept = skies.get(node);
  if (kept?.key !== key) {
    const c = kept?.c ?? node.ownerDocument.createElement("canvas"), g = c.getContext("2d");
    if (!g) {
      paintSky(ctx, x0, v.top, x1, v.foot);
      return false;
    }
    [c.width, c.height] = [W, H];
    g.scale(W / (x1 - x0), H / (v.foot - v.top));
    g.translate(-x0, -v.top);
    paintSky(g, x0, v.top, x1, v.foot);
    if (lit) paintHalo(g, lit, 1);
    skies.set(node, (kept = { key, c }));
  }
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, Math.round(t.e + x0 * t.a), Math.round(t.f + v.top * t.d));
  ctx.drawImage(kept.c, 0, 0);
  ctx.restore();
  return Boolean(lit);
}
export interface Sun {
  x: number;
  y: number;
  r: number;
}
/** Where the sun stands: low over the course's end, nearer and larger as the race climbs to it. */
export function sunOf(lens: Lens, s: Pick<OrbitRaceState, "planets" | "best">): Sun {
  const end = lens.at(s.planets[ORBIT_TOTAL]!.x / FP, s.planets[ORBIT_TOTAL]!.y / FP), t = s.best / ORBIT_TOTAL;
  const near = smooth(0.4, 0.95, t);
  return { x: clamp(end.x, 110, PICTURE.w - 110), y: lerp(26 + 10 * Math.min(1, t * 2.4), 112, near), r: lerp(84 + 16 * Math.min(1, t * 2.4), 150, near) };
}
/** The sun's light round it: the mockup's own corona and rays, twelve of its radii across. */
let halo: { c: HTMLCanvasElement; from: unknown } | null = null;
function sunHalo(ctx: Ctx, sheet: CanvasImageSource | null): HTMLCanvasElement | null {
  if (halo && halo.from === sheet) return halo.c;
  const c = (ctx.canvas as HTMLCanvasElement | undefined)?.ownerDocument?.createElement("canvas"), g = c?.getContext("2d");
  if (!c || !g) return null;
  c.width = c.height = 512;
  if (sheet) {
    g.globalAlpha = 0.9;
    g.drawImage(sheet, 0, 0, 512, 512, 0, 0, 512, 512);
    g.globalAlpha = 1;
    // The bright rim its disc throws round itself.
    g.globalCompositeOperation = "lighter";
    glow(g, "255,196,120", 256, 256, 64, 64, 0.5);
  } else glow(g, "214,138,26", 256, 256, 162, 162, 0.42);
  halo = { c, from: sheet };
  return c;
}
function paintHalo(ctx: Ctx, sun: Sun, light: number, lite = false): void {
  const pic = light > 0.02 ? sunHalo(ctx, lightSheet(ctx)) : null, R = sun.r * (lite ? 4.4 : 6);
  if (!pic) return;
  if (cast) return void (cast.sun = { ...sun, light, halo: pic, R });
  ctx.save();
  // Laid on as light over light: bright sky takes less of it, so nothing burns out.
  ctx.globalCompositeOperation = "screen";
  ctx.globalAlpha = Math.min(1, light);
  ctx.drawImage(pic, sun.x - R, sun.y - R, R * 2, R * 2);
  ctx.restore();
}
/** The sun. `bare`: its light round it is already down (it goes in with the rings' haze). */
export function paintSun(ctx: Ctx, sun: Sun, light: number, flare: number, bare = false): void {
  const disc = orbitImage("sun"), away = cast;
  if (away) away.sun ??= { ...sun, light, halo: null, R: 0 };
  if (!bare) paintHalo(ctx, sun, light, arcadeReducedEffects());
  if (away) cleared(ctx, sun.x, sun.y, sun.r * 0.995);
  else if (disc) {
    const R = sun.r * 1.02;
    ctx.drawImage(disc, sun.x - R, sun.y - R, R * 2, R * 2);
  } else {
    ctx.fillStyle = "#F7A94A";
    ctx.beginPath();
    ctx.arc(sun.x, sun.y, sun.r, 0, TAU);
    ctx.fill();
  }
  if (light < 1 && !away) {
    ctx.fillStyle = `rgba(14,10,6,${((1 - light) * 0.68).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(sun.x, sun.y, sun.r * 1.005, 0, TAU);
    ctx.fill();
  }
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  glow(ctx, "255,214,140", sun.x, sun.y, sun.r, sun.r, 0.16 * light);
  if (flare > 0) {
    // The disc burns through to pale yellow and swells past its own edge into orange.
    for (const [rgb, k, a] of [["255,150,44", 1.78, 0.5], ["255,226,96", 1.42, 0.5]] as const) {
      const R = sun.r * k;
      if (castLight(ctx, "flare", rgb, sun.x, sun.y, R, R, a * flare)) continue;
      const g = ctx.createRadialGradient(sun.x, sun.y, R * 0.5, sun.x, sun.y, R);
      for (const t of [0, 0.25, 0.5, 0.75, 1]) g.addColorStop(t, `rgba(${rgb},${(1 - t) ** 2 * (1 + 2 * t)})`);
      ctx.globalAlpha = a * flare;
      ctx.fillStyle = g;
      ctx.fillRect(sun.x - R, sun.y - R, R * 2, R * 2);
      ctx.globalAlpha = 1;
    }
  }
  ctx.restore();
}

/** Rocks far below the course, in the dark, and grains of dust near the eye: the size of the place. */
function paintDepths(v: Scene): void {
  const dark = dimRocks(), { ctx, lens } = v, e = lens.eye;
  if (dark && !v.lite)
    for (let k = 0; k < 40; k++) {
      const span = 3600, y = e.y + 500 - ((((hash(k, 3) * span + e.y + 500) % span) + span) % span), side = hash(k, 5) < 0.5 ? -1 : 1;
      const at = lens.at(e.x + side * (150 + hash(k, 7) * 900), y, -240 - hash(k, 9) * 420), r = (3 + 17 * hash(k, 11) ** 3) * at.s, d = (r * ROCKS.cell) / ROCKS.unit;
      if (at.y < v.top - 10 || at.y > v.foot + 10 || at.x < -10 || at.x > PICTURE.w + 10) continue;
      ctx.drawImage(dark, ((hash(k, 13) * 8) | 0) * ROCKS.cell, 0, ROCKS.cell, ROCKS.cell, at.x - d / 2, at.y - d / 2, d, d);
    }
  if (v.lite) return;
  ctx.fillStyle = "#B9D2FF";
  for (let k = 0; k < 44; k++) {
    const wrap = (n: number, to: number) => ((n % to) + to) % to;
    const x = e.x - 350 + wrap(hash(k, 21) * 700 - e.x, 700), y = e.y - 700 + wrap(hash(k, 23) * 1000 - e.y, 1000), at = lens.at(x, y, 20 + hash(k, 25) * 300);
    if (at.y < v.top || at.y > v.foot) continue;
    const r = 0.35 + hash(k, 27) ** 3 * 0.8;
    ctx.globalAlpha = 0.45;
    ctx.fillRect(at.x - r, at.y - r, r * 2, r * 2);
  }
  ctx.globalAlpha = 1;
}

/* ================================ The craft ================================ */

/** The bare-metal craft at a spot, pointing `heading` (a turn from up the course) and leaning `bank`. */
export function paintCraft(ctx: Ctx, at: { x: number; y: number }, heading: number, bank: number, px: number): void {
  const kit = orbitImage("kit"), turn = (((heading / TAU) * CRAFT.headings) % CRAFT.headings + CRAFT.headings) % CRAFT.headings, h = Math.round(turn) % CRAFT.headings;
  const units = px / CRAFT_UNITS, away = cast !== null && ctx === castOn;
  // The 3D view turns the model itself; its picture here only clears its place.
  if (away) listed({ is: "craft", x: at.x, y: at.y, heading, bank, px, alpha: ctx.globalAlpha });
  ctx.save();
  if (away) {
    ctx.globalCompositeOperation = "destination-out";
    ctx.globalAlpha = 1;
  }
  ctx.translate(at.x, at.y);
  if (!kit) {
    ctx.rotate(heading);
    ctx.fillStyle = "#D5DAE6";
    ctx.beginPath();
    ctx.moveTo(0, -px * 0.42);
    ctx.lineTo(px * 0.26, px * 0.36);
    ctx.lineTo(0, px * 0.24);
    ctx.lineTo(-px * 0.26, px * 0.36);
    ctx.closePath();
    ctx.fill();
  } else {
    // Between two pictures the nearer one turns the rest of the way (as steeply as the plane shows it).
    const rest = ((turn - Math.round(turn)) * TAU) / CRAFT.headings, a = (h * TAU) / CRAFT.headings;
    ctx.rotate(Math.atan2(Math.sin(a + rest), Math.cos(a + rest) * 0.67) - Math.atan2(Math.sin(a), Math.cos(a) * 0.67));
    const row = bank < -0.3 ? 0 : bank > 0.3 ? 2 : 1, d = (CRAFT.cell * units) / CRAFT.unit;
    ctx.drawImage(kit, (h % 12) * CRAFT.cell, (row * 2 + (h >= 12 ? 1 : 0)) * CRAFT.cell, CRAFT.cell, CRAFT.cell, -d / 2, -d / 2, d, d);
    // Small, its dark metal is lost against the sky: lit again.
    if (px < 40 && !away) {
      ctx.globalCompositeOperation = "lighter";
      ctx.globalAlpha *= 0.85;
      ctx.drawImage(kit, (h % 12) * CRAFT.cell, (row * 2 + (h >= 12 ? 1 : 0)) * CRAFT.cell, CRAFT.cell, CRAFT.cell, -d / 2, -d / 2, d, d);
    }
  }
  ctx.restore();
}
/** Its exhaust: longer and wider with the charge. `long` in lengths of the model. */
export function paintPlume(v: Scene, x: number, y: number, heading: number, rgb: string, long: number, wide: number, a: number, size: number): void {
  const plume = plumeOf(rgb), { ctx, lens } = v, at = lens.at(x, y), k = size / 2.3 / at.s, dx = Math.sin(heading), dy = -Math.cos(heading);
  if (!plume || a <= 0) return;
  const p0 = lens.at(x - dx * k * 0.86, y - dy * k * 0.86), p1 = lens.at(x - dx * k * (0.86 + long * 1.7), y - dy * k * (0.86 + long * 1.7)), l = Math.hypot(p1.x - p0.x, p1.y - p0.y) || 1, w = 2.1 * wide * (size / 2.3);
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  glow(ctx, rgb, p0.x, p0.y, w * 1.5, w * 1.5, 0.5 * a);
  ctx.globalAlpha = Math.min(1, a);
  ctx.translate(p0.x, p0.y);
  ctx.transform((p1.y - p0.y) / l, -(p1.x - p0.x) / l, (p1.x - p0.x) / l, (p1.y - p0.y) / l, 0, 0);
  ctx.drawImage(plume, -w / 2, 0, w, l);
  ctx.drawImage(plume, -w * 0.3, 0, w * 0.6, l * 0.8);
  ctx.restore();
}
/** A lit ribbon through picture points, oldest first: it fades and thins towards its tail. */
export function paintRibbon(ctx: Ctx, pts: readonly { x: number; y: number; w: number; a: number }[], rgb: string, chunks = 7, lite = false): void {
  if (pts.length < 2) return;
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  ctx.lineJoin = "round";
  ctx.lineCap = "butt";
  const per = Math.max(1, Math.ceil((pts.length - 1) / chunks));
  for (let i = 0; i < pts.length - 1; i += per) {
    const e = Math.min(pts.length - 1, i + per), m = pts[(i + e) >> 1]!, mid = (k: number) => ({ x: (pts[k]!.x + pts[k + 1]!.x) / 2, y: (pts[k]!.y + pts[k + 1]!.y) / 2 });
    ctx.beginPath();
    // Rounded through the halfway points, so it is one curve however far apart they are.
    if (i > 0) {
      const a = mid(i - 1), b = mid(i);
      ctx.moveTo(a.x, a.y);
      ctx.quadraticCurveTo(pts[i]!.x, pts[i]!.y, b.x, b.y);
    } else ctx.moveTo(pts[0]!.x, pts[0]!.y);
    for (let k = i + 1; k < e; k++) {
      const b = mid(k);
      ctx.quadraticCurveTo(pts[k]!.x, pts[k]!.y, b.x, b.y);
    }
    if (e === pts.length - 1) ctx.lineTo(pts[e]!.x, pts[e]!.y);
    for (const [w, a, col] of lite ? ([[0.7, 0.8, pale(rgb, 0.3)]] as const) : ([[2, 0.22, rgb], [0.95, 0.5, rgb], [0.36, 0.95, pale(rgb, 0.62)]] as const)) {
      ctx.lineWidth = Math.max(0.6, m.w * w);
      ctx.globalAlpha = Math.min(1, m.a * a);
      ctx.strokeStyle = `rgb(${col})`;
      ctx.stroke();
    }
  }
  ctx.restore();
}
function paintWay(v: Scene, m: Memory, rgb: string, head?: Spot): void {
  const pts = m.way.filter((q) => v.s.tick - q.t <= WAY).map((q) => {
    const at = v.lens.at(q.x, q.y), u = 1 - (v.s.tick - q.t) / WAY;
    return { x: at.x, y: at.y, w: (4 + 4.2 * q.e) * (0.35 + 0.65 * u) * at.s, a: Math.max(0, u) ** 1.5 };
  });
  // It ends at the craft's tail, not under its nose.
  if (head && pts.length > 1) {
    const tail = craftLong(v.s) * head.s * 0.4, off = (q: { x: number; y: number }) => Math.hypot(q.x - head.x, q.y - head.y);
    while (pts.length > 1 && off(pts[pts.length - 1]!) < tail) pts.pop();
    const q = pts[pts.length - 1]!, t = 1 - tail / Math.max(tail, off(q));
    if (t > 0.05) pts.push({ ...q, x: lerp(q.x, head.x, t), y: lerp(q.y, head.y, t) });
  }
  paintRibbon(v.ctx, pts, rgb, v.lite ? 3 : 8, v.lite);
}

/** orbitRev 22: where a launch now would go and how far its charge carries it, as a dotted line that grows while it circles. */
function paintReach(v: Scene, rgb: string): void {
  const { ctx, s, lens } = v, o = raceNumbers(s.race), vel = raceVel(s.race.here, s.angle, s.race.charge, o);
  const n = Math.floor((Math.hypot(vel.vx, vel.vy) * o.flight) / FP / 22);
  for (let k = 2; k <= n; k++) {
    const t = (k * 22 * FP) / Math.hypot(vel.vx, vel.vy), p = lens.at((s.x + vel.vx * t) / FP, (s.y + vel.vy * t) / FP), last = k === n;
    ctx.fillStyle = `rgba(${last ? "255,255,255" : rgb},${last ? 0.95 : (0.7 - (0.4 * k) / n).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(p.x, p.y, Math.max(1, (last ? 3.2 : 1.7) * p.s), 0, TAU);
    ctx.fill();
  }
}

/** A blast by its age (0 to 1): fire, then smoke, with the craft's three pieces thrown out of it. */
export function paintBlast(v: Pick<Scene, "ctx" | "still">, at: { x: number; y: number }, age: number, size: number, drift: { x: number; y: number }, pieces = 0): void {
  const { ctx } = v, kit = orbitImage("kit");
  if (age >= 1 || age < 0) return;
  if (kit) {
    const [sx, sy, sw, sh] = SMOKE, r = size * (0.5 + age * 0.7);
    ctx.globalAlpha = 0.5 * smooth(0.08, 0.3, age) * (1 - smooth(0.7, 1, age));
    ctx.drawImage(kit, sx, sy, sw, sh, at.x - r, at.y - r - size * 0.35 * age, r * 2, r * 2);
    const f = age * 3.6, k = Math.min(2, f | 0);
    if (f < 3) {
      const [bx, by, bw, bh] = BOOMS[k]!, d = size * (0.8 + 0.35 * age * 3.6);
      ctx.globalAlpha = 1 - smooth(2.2, 3, f);
      ctx.drawImage(kit, bx, by, bw, bh, at.x - d, at.y - (d * bh) / bw, d * 2, (d * 2 * bh) / bw);
    }
    ctx.globalAlpha = 1;
  }
  ctx.globalCompositeOperation = "lighter";
  glow(ctx, "255,150,50", at.x, at.y, size * 1.7, size * 1.7, 0.9 * (1 - smooth(0, 0.5, age)));
  glow(ctx, "255,245,215", at.x, at.y, size * 0.8, size * 0.8, 1 - smooth(0, 0.22, age));
  ctx.globalCompositeOperation = "source-over";
  if (kit && pieces > 0)
    for (const [k, [px, py]] of ([[0.62, -0.78], [-0.8, -0.4], [0.34, 0.7]] as const).entries()) {
      const go = 1 - (1 - age) ** 2.2, x = at.x + (px * size * 1.5 + drift.x) * go, y = at.y + (py * size * 1.4 + drift.y) * go, d = (BITS.cell * (pieces / CRAFT_UNITS)) / CRAFT.unit;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate((k - 1) * 1.6 * go + k);
      ctx.globalAlpha = 1 - smooth(0.72, 1, age);
      ctx.drawImage(kit, BITS.x + k * BITS.cell, BITS.y, BITS.cell, BITS.cell, -d / 2, -d / 2, d, d);
      ctx.restore();
    }
}

/* ================================ The picture ================================ */

/** The sun, its light and its flare, then everything but the craft, far to near. */
export function paintCourse(v: Scene, [sun, light, flare, sunlit = false]: readonly [Sun, number, number, boolean?], craft: Spot | undefined, ring: (i: number) => { a: number; pulse: number }): void {
  const { s, lens, ctx } = v, things: { y: number; draw: () => void }[] = [];
  const add = (x: number, y: number, draw: () => void) => {
    const d = lens.at(x / FP, y / FP).d;
    if (d > 80 && d < 6200) things.push({ y: d, draw });
  };
  const left = v.left, across = PICTURE.w + 2 * left, haze = hazeOf(v, across, v.foot - v.top);
  if (haze) {
    haze.setTransform(HAZE, 0, 0, HAZE, left * HAZE, -v.top * HAZE);
    paintHalo(haze, sun, light);
    const far: Scene = { ...v, ctx: haze };
    for (let i = ORBIT_TOTAL; i >= Math.max(0, s.cur - 4); i--) {
      const p = s.planets[i]!, at = lens.at(p.x / FP, p.y / FP), reach = (p.ring / FP) * at.s * 1.7, r = ring(i), g = v.gold(i);
      if (at.d <= 80 || at.d >= 6200 || at.y + reach < v.top || at.y - reach > v.foot) continue;
      paintRing(far, i, r.a * v.dim, r.pulse, worldOf(p, i).rgb, i === s.cur && craft ? craft : undefined, "haze");
      if (g > 0.02) paintRing(far, i, 0.5 * g, 0, "255,206,96", undefined, "haze");
    }
    ctx.globalCompositeOperation = "screen";
    ctx.drawImage(haze.canvas, -left, v.top, haze.canvas.width / HAZE, haze.canvas.height / HAZE);
    ctx.globalCompositeOperation = "source-over";
  }
  paintSun(ctx, sun, light, flare, sunlit || Boolean(haze));
  paintDepths(v);
  const line = haze ? "line" : undefined, ringed = paintFarRings(v, ring, s.cur);
  for (let i = Math.max(0, s.cur - 4); i <= ORBIT_TOTAL; i++) {
    const p = s.planets[i]!, { rgb } = worldOf(p, i), r = ring(i);
    if (i < ORBIT_TOTAL && i >= Math.min(s.cur, LAST_FOCUS)) add((p.x + s.planets[i + 1]!.x) / 2, (p.y + s.planets[i + 1]!.y) / 2 - 1, () => paintRiver(v, i));
    add(p.x, p.y, () => {
      const at = lens.at(p.x / FP, p.y / FP), wide = (p.ring / FP) * at.s * 1.7;
      if (at.y + wide < v.top || at.y - wide > v.foot) return;
      const g = v.gold(i);
      if (!ringed.has(i)) paintRing(v, i, r.a * v.dim, r.pulse, rgb, i === s.cur && craft ? craft : undefined, line);
      if (g > 0.02 && !haze) paintRing(v, i, 0.3 * g, 0, "255,206,96", undefined, line);
      paintWorld(v, i);
      paintBelt(v, i);
    });
  }
  (s.moons ?? []).forEach((m, i) => add(m.x, m.y, () => paintMoon(v, i)));
  (s.holes ?? []).forEach((h, i) => add(h.x, h.y, () => paintHole(v, i)));
  (s.fields ?? []).forEach((f, i) => add((f.ax + f.bx) / 2, (f.ay + f.by) / 2, () => paintField(v, i)));
  things.sort((a, b) => b.y - a.y);
  for (const t of things) t.draw();
  ctx.globalAlpha = 1;
}
export const ringStrength = (i: number, cur: number): number => (i < cur ? 0.35 : lerp(0.42, 1.25, 1 - smooth(1, 9, i - cur)));

/** Whether this canvas stands on the arcade play screen, over the painted scene (orbitSunScene) that carries on past it. */
const onPlay = new WeakMap<object, boolean>();
function overScene(ctx: Ctx): boolean {
  const node = (ctx as { canvas?: { closest?: (q: string) => unknown } }).canvas;
  if (!node?.closest) return false;
  let is = onPlay.get(node);
  if (is === undefined) onPlay.set(node, (is = Boolean(node.closest("[data-arcade-play]"))));
  return is;
}
/** The world's edges let the scene behind show through, so nothing on the course is cut by a line. */
/** The stage's foot fades into the page over this much; under the win's light, which the page has none of, over more. */
const FOOT = 14;
const FOOT_WON = 60;
function soften(ctx: Ctx, w: number, h: number, fit: Fit, foot: number): void {
  if (cast && castOn === ctx) cast.foot = foot;
  if (!overScene(ctx)) return;
  const wide = pageWide();
  ctx.save();
  ctx.globalCompositeOperation = "destination-out";
  const fade = (x0: number, y0: number, x1: number, y1: number, rx: number, ry: number, rw: number, rh: number) => {
    const g = ctx.createLinearGradient(x0, y0, x1, y1);
    g.addColorStop(0, "rgba(0,0,0,1)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(rx, ry, rw, rh);
  };
  fade(0, h, 0, h - foot * fit.k, 0, h - foot * fit.k, w, foot * fit.k);
  if (wide) {
    const e = 44 * fit.k;
    fade(0, 0, e, 0, 0, 0, e, h);
    fade(w, 0, w - e, 0, w - e, 0, e, h);
  }
  ctx.restore();
}

/** The race as signed: the play screen, the reveal, the still, the desktop board and the TV view all draw through this. */
export function drawOrbitSun(ctx: Ctx, s: OrbitRaceState, size: CanvasSize): void {
  const fit = fitOf(size.width, size.height), still = prefersReducedMotion(), lite = arcadeReducedEffects() || framesBehind(ctx);
  const m = remember(ctx, s), x = s.x / FP, y = s.y / FP, end = roundEndNow("orbit");
  const lens = heldLens(m.eye, x, y, fit, size.height);
  const t = typeof (ctx as { getTransform?: () => DOMMatrix }).getTransform === "function" ? ctx.getTransform() : null;
  const v: Scene = {
    ctx, s, lens, still, lite, end: Boolean(end),
    sec: still ? 0 : s.tick / 60,
    ratio: (t ? Math.hypot(t.a, t.b) : 1) * fit.k || fit.k,
    left: fit.left,
    top: fit.cut,
    foot: fit.cut + size.height / fit.k,
    gold: () => 0,
    dim: 1,
  };
  ctx.save();
  ctx.clearRect(0, 0, size.width, size.height);
  ctx.beginPath();
  ctx.rect(0, 0, size.width, size.height);
  ctx.clip();
  ctx.save();
  ctx.scale(fit.k, fit.k);
  ctx.translate(fit.left, -fit.cut);
  beginWorlds();
  const sun = sunOf(lens, s), sunlit = laySky(v, lite && !end ? sun : null);
  if (end) {
    const ms = roundEndProgress(end, performance.now()) * (end.phase === "finish" ? end.ms : 1);
    const p = end.still || end.phase !== "finish" ? 1 : ms / end.ms;
    (end.outcome.result === "win" ? paintOrbitWin : paintOrbitLoss)(v, sun, p, burnOf(worldOf(s.planets[s.cur]!, s.cur).rgb), m.heading, m.way);
  } else {
    paintPlay(v, m, sun, sunlit);
  }
  ctx.restore();
  soften(ctx, size.width, size.height, fit, end?.outcome.result === "win" ? FOOT_WON : FOOT);
  ctx.restore();
}

function paintPlay(v: Scene, m: Memory, sun: Sun, sunlit: boolean): void {
  const { ctx, s, lens, still } = v, x = s.x / FP, y = s.y / FP, at = lens.at(x, y), long = craftLong(s), size = long * at.s, since = s.tick - s.race.caught, holding = s.hold ?? 0;
  const pulse = since >= 0 && since < 26 && s.flying === 0 && !still ? (1 - since / 26) ** 1.6 : 0;
  paintCourse(v, [sun, 1, 0, sunlit], holding ? undefined : at, (i) => ({ a: ringStrength(i, s.cur), pulse: i === s.cur ? pulse : 0 }));
  const rgb = burnOf(worldOf(s.planets[s.cur]!, s.cur).rgb), power = racePower(s);
  if (m.lost) {
    const age = s.tick - m.lost.at, L = m.lost;
    if (L.why === 1) paintBlast(v, lens.at(L.x, L.y), age / (still ? 40 : 66), 26, { x: L.vx * 5, y: L.vy * 3.4 }, long * 1.5 * lens.at(L.x, L.y).s);
    else if (age < 40 && !still) {
      // Nothing there to catch it: it drifts on into the dark.
      const p = lens.at(L.x + L.vx * age * 0.8, L.y + L.vy * age * 0.8);
      ctx.globalAlpha = 1 - age / 40;
      paintCraft(ctx, p, Math.atan2(L.vx, -L.vy), 0, long * p.s * (1 - age / 160));
      ctx.globalAlpha = 1;
    }
  }
  paintWay(v, m, rgb, at);
  if (s.race.paced && s.flying === 0 && !holding && !(s.warp ?? 0) && raceLit(s.race)) paintReach(v, rgb);
  // Drop a fading shock front at the launch point. Project the
  // recorded tail through today's camera so the flash stays on the ring.
  if (!still && !v.lite && s.flying > 0 && s.flying < 17 && !holding) {
    const t = s.flying / 17;
    for (let i = m.way.length - 1; i >= 0; i--) {
      const mark = m.way[i]!;
      if (mark.t > s.tick - s.flying) continue;
      const launch = lens.at(mark.x, mark.y);
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.strokeStyle = `rgba(${rgb},${(1 - t) ** 2})`;
      ctx.lineWidth = 2.4 - 1.8 * t;
      ctx.beginPath();
      ctx.ellipse(launch.x, launch.y, size * (0.3 + t), size * (0.2 + t * 0.6), 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      break;
    }
  }
  // The other players' craft, under the player's own.
  const ghosts = courseGhostsNow();
  if (ghosts.length)
    for (const g of nearestCourseGhosts(ghosts, s.x, s.y)) {
      const p = lens.at(g.gx / FP, g.gy / FP), px = Math.min(38, long * p.s);
      if (p.y < v.top - 10 || p.y > v.foot + 10) continue;
      drawGhostFigure(ctx, g, { x: p.x - px / 2, y: p.y - px / 2, w: px, h: px }, (c) => paintCraft(c, p, ghostHeading(g) + Math.PI / 2, 0, px), PICTURE.w);
    }
  if ((s.warp ?? 0) > 2) {
    const k = 1 - s.warp! / OR.warp;
    ctx.globalCompositeOperation = "lighter";
    glow(ctx, "170,120,255", at.x, at.y, 60 * (1 - k) + 14, 40 * (1 - k) + 10, 0.9 * (1 - k) + 0.1);
    ctx.globalCompositeOperation = "source-over";
    paintCraft(ctx, at, m.heading, m.bank, size * (0.25 + 0.75 * k));
    return;
  }
  const kick = s.flying > 0 ? Math.exp(-s.flying / 14) : 0, flicker = still ? 1 : 0.94 + 0.12 * hash(s.tick >> 1, 5);
  if (holding) ctx.globalAlpha = 0.25 + 0.75 * (1 - holding / raceNumbers(s.race).recover);
  else {
    // A dark well under the craft and a pale light round it, so it reads over the brightest ring and the darkest sky.
    glow(ctx, "4,4,16", at.x, at.y, size * 1.2, size * 1.05, 0.9);
    ctx.globalCompositeOperation = "lighter";
    glow(ctx, "190,215,255", at.x, at.y, size * 1.5, size * 1.3, 0.5);
    ctx.globalCompositeOperation = "source-over";
    paintPlume(v, x, y, m.heading, rgb, (s.flying > 0 ? 2 + power * 2.6 + kick * 2.6 : 2.1 + power * 2.4) * flicker, 1.05 + power * 0.5 + kick * 0.4, 0.85 + power * 0.3 + kick * 0.3, size);
  }
  if (!holding && !s.flying) {
    // Mark the local tangent, using the same foreshortening as the ship.
    ctx.save();
    ctx.translate(at.x, at.y);
    ctx.rotate(Math.atan2(Math.sin(m.heading), Math.cos(m.heading) * 0.67));
    const tip = size * 0.64 + 10;
    ctx.beginPath();
    ctx.moveTo(-6, 6 - tip);
    ctx.lineTo(0, -tip);
    ctx.lineTo(6, 6 - tip);
    ctx.strokeStyle = "#10122C";
    ctx.lineWidth = 6;
    ctx.stroke();
    ctx.strokeStyle = "#FFF2BA";
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();
  }
  paintCraft(ctx, at, m.heading, m.bank, size);
  ctx.globalAlpha = 1;
}

const pageWide = () => typeof window !== "undefined" && window.innerWidth > window.innerHeight;
/** The scene past the world on the play screen: the same sky on the same camera, and on a wide page the sun's light on it. */
export function orbitSunScene(ctx: Ctx, view: ArenaSceneView, state?: OrbitRaceState): void {
  const fit = fitOf(view.worldW, view.worldH);
  ctx.save();
  ctx.scale(fit.k, fit.k);
  ctx.translate(fit.left, -fit.cut);
  paintSky(ctx, view.left / fit.k - fit.left, (view.boxTop ?? view.top) / fit.k + fit.cut, view.right / fit.k - fit.left, view.bottom / fit.k + fit.cut);
  if (state?.planets && pageWide()) paintSun(ctx, sunOf(new Lens(wantedEye(state)), state), 1, 0);
  ctx.restore();
}
/** Painted again as the pictures arrive and, on a wide page, as the race reaches each world and the sun grows. */
export const orbitSunSceneKey = (state?: Pick<OrbitRaceState, "best">): string => `sun${orbitArtVersion()}${pageWide() ? `:${state?.best ?? 0}` : ""}`;
