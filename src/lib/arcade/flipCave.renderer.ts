/**
 * Roofbound's picture on flipRev 16 (flipCave.ts), in the signed look (24 Dec 2026; docs/design/signed-dec-2026/flip): a
 * square cave of dark basalt over cooled lava, seen from behind Captain Joulz through a long lens. The camera rolls with him,
 * so the face he runs on is always down.
 *
 * Every stretch is drawn from its first tick to its last at the depth the Captain meets it, so what is drawn is what he
 * touches. CAVE_VIEW only sets how far ahead can be seen (about six seconds, four or five gates); it changes no timing.
 *
 * The cave is four flat faces meeting at the way ahead. Turned about that point, any face is level and its texture lies in
 * strips across it, each strip at its own distance. The pictures are flipCaveArt.renderer.ts's; flipFinish.renderer.ts
 * draws the two finishes with the same pieces. This file observes the sim and never writes to it.
 */
import { arcadeReducedEffects } from "@/lib/fx/lowEnd";
import { roundEndNow, roundEndProgress } from "@/lib/roundEnd/moment";
import { ACTION_HOLD, actionEdges, actionFoot } from "./action.renderer";
import { reducedMotion } from "./art.renderer";
import { dressPicture } from "./cast/castSuit.renderer";
import { caveAir, CAVE_CRUMBLE, CAVE_CRYSTAL, CAVE_ROUGH, CV, type CaveSpan, type CaveState } from "./flipCave";
import { AIR, bandOf, canvasOf, clusterCell, cvGlow, cvImage, ground, poseCell, rowOf, ROWS, SILL, SPILL, type CvGround, type CvPose } from "./flipCaveArt.renderer";
import { drawFlipFinish, flipOutcome } from "./flipFinish.renderer";
import { framesBehind, framesLate } from "./slowFrames";

type Ctx = CanvasRenderingContext2D;

/** The scene's clock against the run's. */
export const CAVE_VIEW = 0.5;
/** Cave units to one second of the scene's clock, and to one tick of the run's. */
const PACE = 15.75;
export const UNIT = (PACE * CAVE_VIEW) / 60;
/** Half the cave's width; how far off the eye can see. */
export const HALF = 2.8;
export const FAR = 59;
const TAU = Math.PI * 2;
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = (t: number) => t * t * (3 - 2 * t);
const mod = (a: number, n: number) => ((a % n) + n) % n;
const hash = (n: number) => {
  let h = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

/* ================================ The eye ================================ */

/** Where he is: his boots in the cave's own axes (x right, y up, from its middle), which way up (quarter turns), how far through the air. */
export interface Stand {
  x: number;
  y: number;
  q: number;
  air: number;
}
export interface CaveEye {
  ctx: Ctx;
  W: number;
  H: number;
  /** The way ahead on screen, and the px one unit spans one unit off. */
  cx: number;
  cy: number;
  f: number;
  /** He stands this far off; the eye is this far over the cave's middle. */
  back: number;
  over: number;
  /** The eye, from the cave's middle, along the picture's own axes (x right, y up). */
  ex: number;
  ey: number;
  /** The turn the picture is painted at (quarter turns): the camera's roll, or the nearest whole quarter (`turned`). */
  roll: number;
  /** The run's tick (a part of one in a finish). */
  now: number;
  /** Canvas px to a stage px; and the one the rock's pictures are cut for, which a picture painted small to be turned keeps. */
  ratio: number;
  cut: number;
  /** The part of the stage painted. */
  box: readonly [number, number, number, number];
  far: number;
  light: boolean;
}
export function caveEye(ctx: Ctx, W: number, H: number, now: number, roll: number): CaveEye {
  // The two signed sizes, 375 × 615 and 390 × 792, and everything between.
  const tall = clamp((H / W - 1.64) / 0.391);
  const across = Math.min(W, H / 1.64);
  const t = ctx.getTransform?.();
  const over = 1.55 + 0.1 * tall;
  const ratio = Math.max(0.25, t ? Math.hypot(t.a, t.b) || 1 : 1);
  return {
    ctx, W, H, cx: W / 2, cy: H * 0.345, f: across * (2.805 + 0.169 * tall), back: 14 - 2.2 * tall, over, ex: 0, ey: over, roll, now,
    ratio, cut: ratio, box: [0, 0, W, H], far: FAR, light: false,
  };
}
/**
 * flipRev 18: the picture stands still. The eye is set back a little and leans towards the wall he is on (`me`), so his
 * whole way up a wall, along the roof and down again is seen. `k` 1 in play, falling to 0 as a finish takes the eye over.
 */
export function steadyEye(v: CaveEye, me: Pick<Stand, "x" | "y">, k = 1): CaveEye {
  if (k <= 0) return v;
  const to = (a: number, b: number) => a + (b - a) * k;
  v.f = to(v.f, v.f * 0.86);
  v.ex = to(v.ex, 0.38 * me.x);
  v.ey = to(v.ey, 0.3 - 0.22 * me.y);
  v.cy = to(v.cy, v.H * 0.41);
  return v;
}
/** The scene's clock as distance from the eye: he stands where the run's own tick is. */
const clockOf = (v: CaveEye) => ({ zw: (z: number) => v.back + z * PACE - v.now * UNIT });
/** How far off a tick of the course is. */
export function off(v: CaveEye, tick: number): number {
  const sc = clockOf(v);
  const at = (t: number) => sc.zw((t / 60) * CAVE_VIEW);
  return at(tick);
}
/** A stretch of the course, from its first tick to its last, as distances. */
export function reach(v: CaveEye, h: { a: number; b: number }): { a: number; b: number } {
  const sc = clockOf(v);
  const on = { a: (h.a / 60) * CAVE_VIEW, b: (h.b / 60) * CAVE_VIEW };
  return { a: sc.zw(on.a), b: sc.zw(on.b) };
}
/** A place in the cave on screen. */
export function see(v: CaveEye, x: number, y: number, d: number): { x: number; y: number } {
  const a = (v.roll * Math.PI) / 2;
  const c = Math.cos(a);
  const s = Math.sin(a);
  return { x: v.cx + (v.f * (x * c + y * s - v.ex)) / d, y: v.cy - (v.f * (y * c - x * s - v.ey)) / d };
}

/** One face, turned level: its turn on screen, how far under the eye it lies, where its middle is, and the part of the stage it can reach. */
interface Face {
  turn: number;
  down: number;
  mid: number;
  r0: number;
  r1: number;
  x0: number;
  x1: number;
}
function faceOf(v: CaveEye, w: number): Face {
  const a = ((v.roll - w) * Math.PI) / 2;
  const c = Math.cos(a);
  const s = Math.sin(a);
  let r0 = 1e9;
  let r1 = -1e9;
  let x0 = 1e9;
  let x1 = -1e9;
  for (const x of [v.box[0] - v.cx, v.box[2] - v.cx])
    for (const y of [v.box[1] - v.cy, v.box[3] - v.cy]) {
      const r = y * c - x * s;
      const u = x * c + y * s;
      r0 = Math.min(r0, r);
      r1 = Math.max(r1, r);
      x0 = Math.min(x0, u);
      x1 = Math.max(x1, u);
    }
  return { turn: a, down: HALF + v.ex * s + v.ey * c, mid: v.ey * s - v.ex * c, r0, r1, x0, x1 };
}
function onFace(v: CaveEye, f: Face, paint: () => void): void {
  v.ctx.save();
  v.ctx.translate(v.cx, v.cy);
  if (f.turn) v.ctx.rotate(f.turn);
  paint();
  v.ctx.restore();
}
/**
 * What lies flat on a face, painted level and turned once: a canvas lays level strips several times faster than turned ones.
 * Only a face standing on its side needs it; the floor and the roof are level already.
 */
const sides = new WeakMap<Ctx, { c: HTMLCanvasElement; g: Ctx }>();
function flatFace(v: CaveEye, f: Face, paint: (o: CaveEye) => void): void {
  if (f.r1 <= 0) return;
  const r0 = Math.max(f.r0, (v.f * (f.down - 0.6)) / v.far);
  if (Math.abs(Math.sin(f.turn)) < 0.7 || f.r1 <= r0) return onFace(v, f, () => paint(v));
  let on = sides.get(v.ctx);
  if (!on) {
    const made = canvasOf(2, 2);
    if (!made) return onFace(v, f, () => paint(v));
    sides.set(v.ctx, (on = made));
  }
  // Only as much of it as the face fills where it comes nearest.
  const x0 = Math.max(f.x0, ((f.mid - HALF - 0.1) * f.r1) / f.down);
  const x1 = Math.min(f.x1, ((f.mid + HALF + 0.1) * f.r1) / f.down);
  const w = Math.ceil((x1 - x0) * v.ratio);
  const h = Math.ceil((f.r1 - r0) * v.ratio);
  if (w < 1) return;
  if (on.c.width < w || on.c.height < h) {
    on.c.width = Math.max(on.c.width, w);
    on.c.height = Math.max(on.c.height, h);
  }
  const { g } = on;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(0, 0, w, h);
  g.setTransform(v.ratio, 0, 0, v.ratio, -x0 * v.ratio, -r0 * v.ratio);
  paint({ ...v, ctx: g });
  onFace(v, f, () => {
    // A whole quarter turn puts pixel on pixel.
    v.ctx.imageSmoothingEnabled = false;
    v.ctx.drawImage(on.c, 0, 0, w, h, x0, r0, w / v.ratio, h / v.ratio);
  });
}

/** A texture laid on a face from `from` to `to` (units off), `half` wide each way; `at` is the place on the texture that lies `from` off. */
function lay(v: CaveEye, f: Face, name: CvGround, from: number, to: number, at: number, half: number, lift = 0, coarse = 1): boolean {
  const k = v.f * (f.down - lift);
  const near = Math.min(k / Math.max(0.5, from), f.r1);
  let r = Math.max(k / Math.min(v.far, to), f.r0);
  if (r >= near) return true;
  const strip = (v.light ? 1.6 : v.cut < 1.5 ? 1.25 : 1) * coarse;
  const px = v.f * v.cut;
  const mid = f.mid;
  while (r < near) {
    const d0 = k / r;
    const r1 = Math.min(near, r + strip * clamp(r * 0.016, 2.4, 4.6), k / Math.max(1, d0 - SPILL + 1));
    const d1 = k / r1;
    const d = (2 * k) / (r + r1);
    const g = ground(name, bandOf(d), px);
    if (!g) return false;
    const u = at + d1 - from;
    const s = g.repeat ? mod(u, g.repeat) : Math.max(0, u);
    const deep = (d0 - d1) * g.along;
    const y = Math.max(0, g.img.height - s * g.along - deep);
    const one = v.f / d;
    const left = Math.max((mid - half) * one, f.x0);
    const right = Math.min((mid + half) * one, f.x1);
    if (right > left && y < g.img.height) {
      const sx = (left / one - mid + g.wide / 2) * g.across;
      v.ctx.drawImage(g.img, sx, y, Math.max(0.5, ((right - left) / one) * g.across), Math.max(0.5, Math.min(deep, g.img.height - y)), left, r, right - left, r1 - r + 0.7);
    }
    r = r1;
  }
  return true;
}
/** A four-sided piece on a face between two distances, `h` over it, filled in what is set. */
function plate(v: CaveEye, f: Face, x0: number, x1: number, from: number, to: number, h = 0, h1 = h): void {
  const a = v.f / Math.max(0.6, from);
  const b = v.f / Math.max(0.6, Math.min(v.far, to));
  const { ctx } = v;
  ctx.moveTo((f.mid + x0) * a, (f.down - h) * a);
  ctx.lineTo((f.mid + x1) * a, (f.down - h) * a);
  ctx.lineTo((f.mid + x1) * b, (f.down - h1) * b);
  ctx.lineTo((f.mid + x0) * b, (f.down - h1) * b);
  ctx.closePath();
}

/* ================================ The cave ================================ */

const ROCKS: readonly CvGround[] = ["floor", "wall", "roof", "wallM"];
const PLAIN = ["#2A1B1C", "#231A20", "#1C1216", "#231A20"];

let chamberMade: HTMLCanvasElement | null = null;
/** The light at the end of the way. */
function chamberLight(): HTMLCanvasElement | null {
  if (chamberMade) return chamberMade;
  const on = canvasOf(256, 256);
  if (!on) return null;
  const g = on.g.createRadialGradient(128, 128, 0, 128, 128, 128);
  for (const [at, c] of [[0, "206,226,250,1"], [0.3, "184,211,248,1"], [0.56, "152,194,246,.97"], [0.74, "120,180,255,.55"], [1, "95,168,255,0"]] as const) g.addColorStop(at, `rgba(${c})`);
  on.g.fillStyle = g;
  on.g.fillRect(0, 0, 256, 256);
  return (chamberMade = on.c);
}
/** The four faces with everything that lies flat on them, and the chamber of light at the end of the way. */
export function paintFaces(v: CaveEye, c: Course, chamber = 1): void {
  const { ctx } = v;
  ctx.fillStyle = `rgb(${AIR})`;
  ctx.fillRect(v.box[0], v.box[1], v.box[2] - v.box[0], v.box[3] - v.box[1]);
  for (const w of [1, 3, 2, 0]) {
    const f = faceOf(v, w);
    flatFace(v, f, (o) => {
      // One canvas px to a stage px (a computer): the rock is cut to size already, and the browser paints it itself.
      o.ctx.imageSmoothingEnabled = v.ratio >= 1.5;
      if (!lay(o, f, ROCKS[w]!, 1.2, v.far, 1.2 - v.back + v.now * UNIT, HALF + 0.03)) {
        o.ctx.fillStyle = PLAIN[w]!;
        o.ctx.beginPath();
        plate(o, f, -HALF, HALF, 1.2, v.far);
        o.ctx.fill();
      }
      // The warm light he runs in, on whichever face is down.
      const warm = w ? clamp(Math.cos(f.turn) * 1.4 - 0.4) : 0;
      if (warm > 0) {
        const g = o.ctx.createLinearGradient(0, (v.f * f.down) / 26, 0, (v.f * f.down) / 11);
        g.addColorStop(0, "rgb(255,255,255)");
        g.addColorStop(1, `rgb(255,${255 - 78 * warm},${255 - 112 * warm})`);
        o.ctx.globalCompositeOperation = "multiply";
        o.ctx.fillStyle = g;
        o.ctx.beginPath();
        plate(o, f, -HALF, HALF, 1.2, 26);
        o.ctx.fill();
        o.ctx.globalCompositeOperation = "source-over";
      }
      for (const p of c.patches) if (p.w === w) surface(o, f, p, p.gold ? (p.a === c.won ? "goldWon" : "gold") : GROUNDS[p.k]!, p.k === CAVE_CRUMBLE && v.now >= p.a && v.now < p.b ? c.worn : 0);
      for (const h of c.haz)
        if (h.w === w) {
          if (h.k) melt(o, f, h);
          else if (!sunk(v, c, h)) bed(o, f, h);
        }
      for (const q of c.ways) if (q.w === w) rails(o, f, q);
    });
  }
  corners(v);
  if (chamber > 0) {
    const at = see(v, 0, 0, FAR);
    const one = v.f / FAR;
    const r = 7.4 * one;
    const lit = chamberLight();
    ctx.globalAlpha = chamber;
    if (lit) ctx.drawImage(lit, at.x - r, at.y - r, 2 * r, 2 * r);
    ctx.globalAlpha = 1;
  }
}
/** The dark of the four corners, where the faces meet. */
function corners(v: CaveEye): void {
  const { ctx } = v;
  for (const [wide, a] of [[0.17, 0.4], [0.07, 0.6]] as const) {
    ctx.fillStyle = `rgba(14,8,14,${a})`;
    ctx.beginPath();
    for (const x of [-1, 1])
      for (const y of [-1, 1]) {
        const far = see(v, x * HALF, y * HALF, v.far);
        const near = see(v, x * HALF, y * HALF, 2);
        const len = Math.hypot(near.x - far.x, near.y - far.y) || 1;
        const nx = (-(near.y - far.y) / len) * wide * v.f;
        const ny = ((near.x - far.x) / len) * wide * v.f;
        ctx.moveTo(far.x + nx / v.far, far.y + ny / v.far);
        ctx.lineTo(near.x + nx / 2, near.y + ny / 2);
        ctx.lineTo(near.x - nx / 2, near.y - ny / 2);
        ctx.lineTo(far.x - nx / v.far, far.y - ny / v.far);
        ctx.closePath();
      }
    ctx.fill();
  }
}
/** How far a bed of spikes has sunk: one he has passed on his own face or the one over him, so it never hides the way, or the one he crashed in. */
export function sunk(v: CaveEye, c: Course, h: CaveSpan): number {
  const gone = (h.w - c.on) % 2 ? 0 : clamp((v.now - h.b) * UNIT * 0.8);
  return Math.max(gone, h.b <= c.sinkTo ? c.sink : 0);
}

const GROUNDS: Record<number, CvGround> = { [CAVE_CRYSTAL]: "crystal", [CAVE_ROUGH]: "rough", [CAVE_CRUMBLE]: "crumble" };
const RIMS: Record<string, readonly [string, string]> = {
  crystal: ["#8FE6FF", "#2A5AA8"], rough: ["#7C858E", "#2C3036"], crumble: ["#C9A871", "#4A3724"], gold: ["#FFF0A8", "#B87008"], goldWon: ["#B08A3A", "#5A3A10"],
};
/** A dealt surface: set in a low rim, its near edge standing on the tick it begins. */
function surface(v: CaveEye, f: Face, p: CaveSpan, name: CvGround, worn: number): void {
  const { a, b } = reach(v, p);
  if (b < 4 || a > v.far) return;
  const { ctx } = v;
  const lift = 0.12;
  const wide = HALF - 0.16;
  const [lit, dark] = RIMS[name]!;
  ctx.fillStyle = dark;
  ctx.beginPath();
  plate(v, f, -wide, wide, a, a, 0, lift);
  plate(v, f, -wide, wide, a, b, lift);
  ctx.fill();
  ctx.fillStyle = lit;
  ctx.beginPath();
  plate(v, f, -wide, -wide + 0.1, a, b, lift);
  plate(v, f, wide - 0.1, wide, a, b, lift);
  plate(v, f, -wide, wide, a, a + 0.12, lift);
  plate(v, f, -wide, wide, b - 0.12, b, lift);
  ctx.fill();
  lay(v, f, name, a + 0.12, b - 0.12, 0.12, wide - 0.1, lift);
  if (worn > 0) {
    // Crumbling rock underfoot: its cracks open as it goes.
    ctx.strokeStyle = `rgba(12,5,4,${0.35 + 0.6 * worn})`;
    ctx.lineWidth = 1 + 3.4 * worn;
    ctx.beginPath();
    for (let i = 0; i < 9; i++) {
      const from = v.back - 1.2 + hash(i * 7 + p.a) * 1.2;
      let x = (hash(i + p.a) - 0.5) * 1.2;
      let d = from;
      for (let j = 0; j < 4; j++) {
        const one = v.f / d;
        if (j) ctx.lineTo((f.mid + x) * one, (f.down - lift) * one);
        else ctx.moveTo((f.mid + x) * one, (f.down - lift) * one);
        x += (hash(i * 13 + j) - 0.5) * 1.5 * worn;
        d += (hash(i * 17 + j) - 0.2) * 1.3 * worn;
      }
    }
    ctx.stroke();
  }
}
/** Open melt, flush with the face from its first tick to its last. */
function melt(v: CaveEye, f: Face, h: CaveSpan): void {
  const { a, b } = reach(v, h);
  if (b < 4 || a > v.far) return;
  const { ctx } = v;
  if (!lay(v, f, "melt", a, b, v.now * 0.006, HALF - 0.15)) {
    ctx.fillStyle = "#FF8A1E";
    ctx.beginPath();
    plate(v, f, -HALF + 0.15, HALF - 0.15, a, b);
    ctx.fill();
  }
  // Its heat on the stone before it and over it.
  ctx.globalCompositeOperation = "lighter";
  const one = v.f / Math.max(5, (a + b) / 2);
  cvGlow(ctx, "255,74,18", f.mid * one, (f.down - 0.3) * one, 4.2 * one, 0.22, 1.5 * one);
  ctx.globalCompositeOperation = "source-over";
}
/** The melt a bed of spikes broke out of, seen between them. */
function bed(v: CaveEye, f: Face, h: CaveSpan): void {
  const { a, b } = reach(v, h);
  if (b < 5 || a > v.far) return;
  v.ctx.fillStyle = "#43140A";
  v.ctx.beginPath();
  plate(v, f, -HALF + 0.4, HALF - 0.4, a, b);
  v.ctx.fill();
}

/** Something that stands up out of a face, painted from the far end to the near. */
interface Piece {
  d: number;
  paint: () => void;
}
const PITCH = 0.56;
/** A row's picture is 1.6 units tall; this much of it is over its foot. */
const CUT = 0.94;
/** A bed of spikes as its rows. */
function spikes(v: CaveEye, h: CaveSpan, sink: number, out: Piece[]): void {
  const { a, b } = reach(v, h);
  const long = b - a;
  if (a > v.far || a + long < 4 || sink >= 1) return;
  const f = faceOf(v, h.w);
  const rows = Math.max(2, Math.round(long / PITCH));
  const pitch = long / rows;
  const kit = cvImage("kit");
  const { ctx } = v;
  const tall = 1 - sink;
  // The farther off, the more a row hides of the one behind it: rows nobody could tell apart are left out, never the first or last.
  let due = 0;
  for (let r = 0; r < rows; r++) {
    const d = a + (r + 0.5) * pitch;
    if (r < due && r < rows - 1) continue;
    // What a nearer row covers of its foot is left out.
    const keep = r ? 0.8 : 1;
    due = r + Math.max(1, Math.round((d * (v.light ? 1.7 : v.cut < 1.5 ? 1.35 : 1)) / 9));
    if (d < 4 || d > v.far) continue;
    const one = v.f / d;
    const foot = f.down * one;
    if (foot - 1.5 * one * tall > f.r1 || foot < f.r0) continue;
    // On a computer only the row in front, and only while it is near, is worth smoothing.
    const fine = v.ratio >= 1.5 || (r === 0 && d < 15);
    out.push({
      d,
      paint: () =>
        onFace(v, f, () => {
          ctx.imageSmoothingEnabled = fine;
          if (r === 0) {
            // The black lip they broke through; its foot is the bed's first tick.
            const lip = v.f / a;
            if (kit) {
              const [x, y, w, hh] = SILL;
              ctx.drawImage(kit, x, y, w, hh * 0.7, (f.mid - HALF) * lip, (f.down - 0.35 * tall) * lip, 2 * HALF * lip, 0.35 * tall * lip);
            } else {
              ctx.fillStyle = "#17131A";
              ctx.fillRect((f.mid - HALF) * lip, (f.down - 0.2) * lip, 2 * HALF * lip, 0.2 * lip);
            }
          }
          const left = (f.mid - HALF) * one;
          const wide = 2 * HALF * one;
          const high = 1.6 * CUT * one * tall * keep;
          const top = foot - 1.6 * CUT * one * tall;
          const side = Math.abs(Math.sin(f.turn)) > 0.7;
          const row = rowOf(Math.floor(hash(h.a * 5 + r) * ROWS), wide * v.ratio, side);
          if (row) {
            // The same place as in the face's own turn, the turn already in the picture.
            const m = hash(h.a * 3 + r) > 0.5 ? -1 : 1;
            const mid = left + wide / 2;
            ctx.rotate(-f.turn);
            ctx.imageSmoothingEnabled = fine;
            if (side) {
              const s = Math.sin(f.turn) > 0 ? 1 : -1;
              ctx.scale(s, s);
              ctx.translate(0, mid);
              ctx.scale(1, m);
              const from = row.w * (1 - CUT);
              ctx.drawImage(row.img, row.x + from + row.w * CUT * (1 - keep), row.y, row.w * CUT * keep, row.h, -(top + high), -wide / 2, high, wide);
            } else {
              const s = Math.cos(f.turn) > 0 ? 1 : -1;
              ctx.scale(s, s);
              ctx.translate(mid, 0);
              ctx.scale(m, 1);
              ctx.drawImage(row.img, row.x, row.y, row.w, row.h * CUT * keep, -wide / 2, top, wide, high);
            }
          } else {
            ctx.fillStyle = "#1A1016";
            ctx.strokeStyle = "#FF6A1E";
            ctx.lineWidth = Math.max(0.6, 0.03 * one);
            ctx.beginPath();
            for (let i = 0; i < 6; i++) {
              const x0 = left + (wide * (i + 0.08)) / 6;
              ctx.moveTo(x0, foot);
              ctx.lineTo(x0 + wide * 0.07, foot - 1.24 * one * tall);
              ctx.lineTo(x0 + wide * 0.14, foot);
            }
            ctx.fill();
            ctx.stroke();
          }
        }),
    });
  }
}

/** Which way through: a face a gate leaves open is railed in cool light, the harder and richer one in gold. */
function rails(v: CaveEye, f: Face, q: Course["ways"][number]): void {
  const { a, b } = reach(v, q);
  const { w, gold } = q;
  const same = mod(Math.round(v.roll) - w, 4) === 0;
  if (a > v.far - 4 || b < v.back - 2 || (same && a < v.back) || (Math.abs(Math.round(w - v.roll)) % 2 === 0 && a < v.back - 1.2)) return;
  const { ctx } = v;
  const x = HALF - 0.34;
  ctx.globalCompositeOperation = "lighter";
  ctx.fillStyle = gold ? "rgba(255,178,30,.14)" : "rgba(124,203,255,.13)";
  ctx.beginPath();
  plate(v, f, -x, x, a, b, 0.2);
  ctx.fill();
  // The light standing out of the opening.
  const tall = gold ? 1.5 : 0.9;
  ctx.fillStyle = gold ? "rgba(255,212,58,.05)" : "rgba(228,248,255,.035)";
  for (let i = 0; i < 3; i++) {
    const d = a + ((b - a) * i) / 2;
    ctx.beginPath();
    plate(v, f, -x, x, d, d, 0.2, 0.2 + tall);
    ctx.fill();
  }
  ctx.globalCompositeOperation = "source-over";
  ctx.fillStyle = gold ? "#FFD43A" : "#E4F8FF";
  ctx.beginPath();
  plate(v, f, -x - 0.05, -x + 0.05, a, b, 0.2);
  plate(v, f, x - 0.05, x + 0.05, a, b, 0.2);
  plate(v, f, -x, x, a, a, 0.2, 0.26);
  plate(v, f, -x, x, b, b, 0.2, 0.26);
  ctx.fill();
}

/** Cold crystals growing in the roof's corners: which one, where, how far along, its lean and size. */
const CRYSTALS = [
  [1, -HALF + 0.55, HALF - 0.75, 2.2, 0.72, 1.2], [0, HALF - 0.3, HALF - 0.7, 12.6, -0.72, 1.15], [2, -HALF + 0.35, HALF - 0.6, 22, 0.78, 1.25], [1, HALF - 0.5, HALF - 0.75, 33, -0.72, 1.2],
] as const;
function crystals(v: CaveEye, out: Piece[]): void {
  const kit = cvImage("kit");
  for (const [i, x, y, z, lean, size] of CRYSTALS) {
    const d = v.back + mod(z - (v.now * UNIT) + 3, 33) - 3;
    if (d < 5 || d > Math.min(v.far, 44)) continue;
    out.push({
      d,
      paint: () => {
        const { ctx } = v;
        const c = see(v, x, y, d);
        const one = v.f / d;
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        cvGlow(ctx, "47,140,255", c.x, c.y, 1.5 * one, 0.3);
        ctx.globalCompositeOperation = "source-over";
        ctx.translate(c.x, c.y);
        ctx.rotate((v.roll * Math.PI) / 2 + Math.PI + lean * -1);
        if (kit) {
          const [sx, sy, sw, sh] = clusterCell(i);
          const h = 1.2 * size * one;
          ctx.drawImage(kit, sx, sy, sw, sh, -h / 2, -h * 0.86, h, h);
        } else {
          ctx.fillStyle = "#4A9BFF";
          ctx.beginPath();
          ctx.moveTo(-0.3 * one, 0);
          ctx.lineTo(0, -0.9 * one);
          ctx.lineTo(0.3 * one, 0);
          ctx.fill();
        }
        ctx.restore();
      },
    });
  }
}

/** Grit shaken loose over crumbling rock, falling back to it. */
function grit(v: CaveEye, p: CaveSpan): void {
  const { a, b } = reach(v, p);
  if (a > 30 || b < 6) return;
  const { ctx } = v;
  const turn = (p.w * Math.PI) / 2;
  const n = v.light ? 14 : 40;
  for (let i = 0; i < n; i++) {
    const d = a + (b - a) * hash(i * 31 + p.a);
    if (d < 5) continue;
    const x = (hash(i * 37 + p.a) - 0.5) * 2 * (HALF - 0.4);
    const life = mod(hash(i * 41) + v.now / 70, 1);
    const up = 0.25 + 1.7 * hash(i * 43) * 4 * life * (1 - life);
    const at = see(v, x * Math.cos(turn) + (HALF - up) * Math.sin(turn), x * Math.sin(turn) - (HALF - up) * Math.cos(turn), d);
    const r = ((0.02 + hash(i * 47) ** 2.4 * 0.06) * v.f) / d;
    ctx.fillStyle = ["#C9AC7E", "#9A8060", "#6B543C"][i % 3]!;
    ctx.fillRect(at.x - r, at.y - r * 0.7, r * 2, r * 1.4);
  }
}

/** Embers off the rivers, drawn out by his speed. */
export function embers(v: CaveEye, me: Stand, still: boolean, ahead = 22): void {
  const { ctx } = v;
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  const t = still ? 0 : v.now;
  const hot = [new Path2D(), new Path2D()];
  for (let i = 0; i < (v.light ? 12 : 34); i++) {
    const d = v.back - 4 + mod(hash(i * 3) * 26 - v.now * UNIT, 4 + ahead);
    if (d > v.far) continue;
    const side = i % 2 ? 1 : -1;
    const y = -HALF + 0.3 + 4.6 * mod(hash(i * 5) ** 1.3 + t / 900, 1);
    const x = side * (HALF - 0.2 - 2.2 * hash(i * 7) ** 1.6);
    if (Math.hypot(x - me.x, y - me.y) < 1.4 && Math.abs(d - v.back) < 2.5) continue;
    const a = see(v, x, y, d);
    const b = see(v, x, y - 0.03, d - 0.5);
    const one = v.f / d;
    const r = (0.012 + 0.02 * hash(i * 11) ** 2) * one;
    cvGlow(ctx, "255,106,20", a.x, a.y, r * 7, 0.5);
    // Drawn out toward where they came from, thinning.
    const w = Math.max(0.5, r * 0.75);
    const path = hot[i % 3 ? 0 : 1]!;
    path.moveTo(a.x - w, a.y);
    path.lineTo(b.x, b.y);
    path.lineTo(a.x + w, a.y);
    path.lineTo(a.x, a.y - w * 1.6);
    path.closePath();
  }
  ctx.fillStyle = "rgba(255,184,80,.9)";
  ctx.fill(hot[0]!);
  ctx.fillStyle = "rgba(255,240,176,.95)";
  ctx.fill(hot[1]!);
  ctx.restore();
}

/** What the course holds near him, as this frame shows it. */
export interface Course {
  haz: readonly CaveSpan[];
  patches: readonly (CaveSpan & { gold?: boolean })[];
  /** Openings to rail: a face from one tick to another. */
  ways: readonly { w: number; a: number; b: number; gold: boolean }[];
  /** How far the bed a crash happened in has sunk (0 to 1), and where that gate ends. */
  sink: number;
  sinkTo: number;
  /** Ticks on the crumbling rock underfoot, 0 to 1. */
  worn: number;
  /** The gold landing already touched. */
  won: number;
  /** The face he is on, or nearest. */
  on: number;
}
/* ---- The 3D view (src/lib/three/games/flipCave3d.ts) ---- */

/** The day past the cave's mouth in a finish: how far off, and what stands in it. */
export interface CaveMouth {
  d: number;
  /** The day (its white light 0 to 1, and how much of it lies on the floor) or the shutting stone (how far down) over pale light (how dark). */
  day?: { white: number; floor: number; edge: number };
  door?: { shut: number; dark: number };
}
/** What this painter draws for the 3D view: the light, the marks and the trail, with the cave and the Captain noted instead of painted. */
export interface CaveCast {
  eye: CaveEye | null;
  course: Course | null;
  chamber: number;
  mouth: CaveMouth | null;
  him: { me: Stand; pose: CvPose; spin: number } | null;
  /** How far the night has closed in (0 to 1). */
  night: number;
}
let cast: CaveCast | null = null;
export const casting = (): CaveCast | null => cast;
export function castCave(draw: () => void): CaveCast {
  const list: CaveCast = (cast = { eye: null, course: null, chamber: 0, mouth: null, him: null, night: 0 });
  try {
    draw();
  } finally {
    cast = null;
  }
  return list;
}
/** The whole cave as one picture: the four faces, then what stands on them from the far end to the near. */
export function paintCave(v: CaveEye, c: Course, chamber = 1, between?: () => void): void {
  if (cast) {
    Object.assign(cast, { eye: v, course: c, chamber });
    between?.();
    return;
  }
  paintFaces(v, c, chamber);
  between?.();
  const pieces: Piece[] = [];
  for (const h of c.haz) if (!h.k) spikes(v, h, sunk(v, c, h), pieces);
  crystals(v, pieces);
  for (const p of c.patches) if (p.k === CAVE_CRUMBLE && !p.gold) grit(v, p);
  pieces.sort((a, b) => b.d - a.d);
  for (const p of pieces) p.paint();
}
/**
 * The cave with the camera part way round: painted square to the nearest face, then turned once. While it turns it is painted
 * a little small; a turn is a third of a second.
 */
const backs = new WeakMap<Ctx, { c: HTMLCanvasElement; g: Ctx }>();
export function turned(v: CaveEye, paint: (o: CaveEye) => void): void {
  if (cast) return paint(v);
  const base = Math.round(v.roll);
  const by = v.roll - base;
  let on = backs.get(v.ctx);
  if (Math.abs(by) > 1e-4 && !on) {
    const made = canvasOf(2, 2);
    if (made) backs.set(v.ctx, (on = made));
  }
  if (Math.abs(by) <= 1e-4 || !on) return paint(v);
  const a = (by * Math.PI) / 2;
  const f = faceOf({ ...v, roll: by }, 0);
  const ratio = v.ratio * (v.light ? 0.5 : v.cut < 1.5 ? 0.6 : 0.72);
  const w = Math.ceil((f.x1 - f.x0) * ratio);
  const h = Math.ceil((f.r1 - f.r0) * ratio);
  if (on.c.width < w || on.c.height < h) {
    on.c.width = Math.max(on.c.width, w);
    on.c.height = Math.max(on.c.height, h);
  }
  const { g } = on;
  g.setTransform(ratio, 0, 0, ratio, 0, 0);
  paint({ ...v, ctx: g, ratio, roll: base, cx: -f.x0, cy: -f.r0, ex: v.ex * Math.cos(a) - v.ey * Math.sin(a), ey: v.ex * Math.sin(a) + v.ey * Math.cos(a), box: [0, 0, f.x1 - f.x0, f.r1 - f.r0] });
  v.ctx.save();
  v.ctx.translate(v.cx, v.cy);
  v.ctx.rotate(a);
  v.ctx.drawImage(on.c, 0, 0, w, h, f.x0, f.r0, w / ratio, h / ratio);
  v.ctx.restore();
}

/* ================================ Captain Joulz ================================ */

const HIM = 0.92;
/** Where he is on a tick: `a` of the way through a crossing of `turn` quarters from `from`. */
export function standAt(from: number, turn: number, a: number): Stand {
  const air = 4 * a * (1 - a);
  const q = from + turn * ease(a);
  if (Math.abs(turn) === 2) {
    // Over: through the middle of the cave, turning about his own middle.
    const th = (from * Math.PI) / 2;
    const own = (q * Math.PI) / 2;
    const x = Math.sign(turn) * 0.55 * air;
    const y = -HALF + 2 * HALF * a;
    const up = -air * 1.05 * HIM;
    return { x: x * Math.cos(th) - y * Math.sin(th) - up * Math.sin(own), y: x * Math.sin(th) + y * Math.cos(th) + up * Math.cos(own), q, air };
  }
  const own = (q * Math.PI) / 2;
  const r = HALF - (0.95 - 0.35 * HIM) * air;
  return { x: r * Math.sin(own), y: -r * Math.cos(own), q, air };
}
/** The quarter turns from one face to another, the way the cave rolls: 1 right, -1 left, 2 over. */
export const turnTo = (from: number, to: number) => [0, 1, 2, -1][mod(to - from, 4)]!;

/** Him at his own place and distance, his boots on the face; `spin` turns him about his middle. */
export function paintHim(v: CaveEye, me: Stand, pose: CvPose, spin = 0, near = 0, alpha = 1): void {
  const { ctx } = v;
  const d = v.back - near;
  const one = v.f / d;
  const at = see(v, me.x, me.y, d);
  const his = cvImage("captain");
  // With the 3D view up only his shape is asked for (`cast`): it is the same for everyone.
  const sheet = his && !cast ? dressPicture(his) : his;
  ctx.save();
  ctx.translate(at.x, at.y);
  ctx.rotate(((v.roll - me.q) * Math.PI) / 2);
  if (me.air < 0.02) {
    cvGlow(ctx, "5,2,4", 0, 0.02 * one, 0.95 * one, 0.75, 0.3 * one);
    cvGlow(ctx, "5,2,4", 0, 0.02 * one, 0.45 * one, 0.7, 0.13 * one);
  }
  ctx.globalAlpha = alpha;
  if (spin) {
    ctx.translate(0, -HIM * one);
    ctx.rotate(spin);
    ctx.translate(0, HIM * one);
  }
  if (cast) {
    // He stands in the 3D picture: the light painted so far opens round him.
    cast.him = { me, pose, spin };
    ctx.globalCompositeOperation = "destination-out";
  }
  if (sheet) {
    const [x, y, w, h] = poseCell(pose);
    ctx.drawImage(sheet, x, y, w, h, -1.4 * one, -2.45 * one, 2.8 * one, 2.8 * one);
  } else {
    ctx.fillStyle = "#14161C";
    ctx.fillRect(-0.16 * one, -1.7 * one, 0.32 * one, 1.7 * one);
    ctx.fillStyle = "#F2A81C";
    ctx.fillRect(-0.36 * one, -1.35 * one, 0.72 * one, 0.95 * one);
  }
  ctx.restore();
}

/** His last ticks, for the light he leaves: kept a canvas, begun again whenever the run jumps. */
const TAIL = 46;
const pasts = new WeakMap<Ctx, { tick: number; seen: Stand[] }>();
function pastOf(ctx: Ctx, tick: number, me: Stand): Stand[] {
  let had = pasts.get(ctx);
  const gap = had ? tick - had.tick : -1;
  if (!had || gap < 0 || gap > 8) {
    // Nothing seen yet: as if he had run here on the face he is on.
    const flat = standAt(Math.round(me.q), 0, 0);
    pasts.set(ctx, (had = { tick, seen: [me, ...Array.from({ length: TAIL + 12 }, () => flat)] }));
    return had.seen;
  }
  for (let i = 1; i <= gap; i++) {
    const p = had.seen[0]!;
    const t = 1 / (gap - i + 1);
    had.seen.unshift({ x: p.x + (me.x - p.x) * t, y: p.y + (me.y - p.y) * t, q: p.q + (me.q - p.q) * t, air: me.air });
  }
  if (!gap) had.seen[0] = me;
  had.seen.length = Math.min(had.seen.length, TAIL + 13);
  had.tick = tick;
  return had.seen;
}
/** The clean streak: twin lines of light along the very way he came. */
export function paintTrail(v: CaveEye, seen: readonly Stand[], glow: number, from = 0): void {
  if (glow <= 0 || seen.length < 8) return;
  const { ctx } = v;
  const N = v.light ? 10 : 20;
  interface Dot { x: number; y: number; d: number; c: number; s: number }
  const way: Dot[] = [];
  for (let i = 0; i <= N; i++) {
    const back = 1 + (i / N) * (TAIL - 1);
    const w = Math.min(9, 0.4 + (i / N) * TAIL * 1.2);
    let x = 0;
    let y = 0;
    let q = 0;
    let n = 0;
    for (let k = -3; k <= 3; k++) {
      const p = seen[Math.round(clamp(back + (k / 3) * w, 0, seen.length - 1))]!;
      const g = Math.exp(-(k * k) / 5);
      x += p.x * g;
      y += p.y * g;
      q += p.q * g;
      n += g;
    }
    const own = ((q / n) * Math.PI) / 2;
    const up = 0.09;
    const d = v.back - from - 0.55 - (i / N) * TAIL * UNIT;
    if (d < 3) break;
    way.push({ x: x / n - up * Math.sin(own), y: y / n + up * Math.cos(own), d, c: Math.cos(own), s: Math.sin(own) });
  }
  // Beside the way he came, whichever way that ran: across the floor as well as along it.
  const beside = way.map((p, i) => {
    const a = way[Math.max(0, i - 1)]!;
    const b = way[Math.min(way.length - 1, i + 1)]!;
    const over = (a.x - b.x) * p.c + (a.y - b.y) * p.s;
    const along = a.d - b.d;
    const len = Math.hypot(over, along) || 1;
    return [along / len, -over / len] as const;
  });
  const line = (side: number) => way.map((p, i) => {
    const k = side * beside[i]![0];
    return { ...see(v, p.x + k * p.c, p.y + k * p.s, Math.max(1, p.d + side * beside[i]![1])), one: v.f / p.d };
  });
  const ribbon = (pts: ReturnType<typeof line>, wide: number, fill: string) => {
    ctx.fillStyle = fill;
    ctx.beginPath();
    const edge = (i: number, k: number) => {
      const a = pts[Math.max(0, i - 1)]!;
      const b = pts[Math.min(pts.length - 1, i + 1)]!;
      const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      // Thin at his boots, and drawn out to nothing at its old end.
      const w = k * wide * pts[i]!.one * Math.min(1, 0.1 + (i / N) * 3.4) * Math.min(1, (pts.length - 1 - i) / (N * 0.4));
      return [pts[i]!.x - ((b.y - a.y) / len) * w, pts[i]!.y + ((b.x - a.x) / len) * w] as const;
    };
    for (let i = 0; i < pts.length; i++) {
      const [x, y] = edge(i, 1);
      if (i) ctx.lineTo(x, y);
      else ctx.moveTo(x, y);
    }
    for (let i = pts.length - 1; i >= 0; i--) {
      const [x, y] = edge(i, -1);
      ctx.lineTo(x, y);
    }
    ctx.fill();
  };
  if (way.length < 3) return;
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  const [mid, ...lines] = [line(0), line(-0.13), line(0.13)];
  // Fewer soft layers, a little stronger, where the phone is short of time.
  const soft = arcadeReducedEffects() ? [0.52, 0.3] : [0.66, 0.5, 0.36, 0.24];
  for (const w of soft) ribbon(mid!, w, `rgba(10,150,255,${(0.36 / soft.length) * glow})`);
  for (const s of lines) {
    ribbon(s, 0.12, `rgba(24,140,255,${0.42 * glow})`);
    ribbon(s, 0.075, `rgba(48,200,255,${0.72 * glow})`);
  }
  ctx.globalCompositeOperation = "source-over";
  for (const s of lines) ribbon(s, 0.032, `rgba(240,253,255,${0.95 * glow})`);
  ctx.restore();
}

/** Hot stone struck off where he hit; `t` runs 0 to 1. */
export function sparks(v: CaveEye, x: number, y: number, t: number, one: number, up: readonly [number, number]): void {
  if (t >= 1) return;
  const { ctx } = v;
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  cvGlow(ctx, "255,122,36", x, y, 1.7 * one, 0.75 * (1 - t));
  cvGlow(ctx, "255,240,192", x, y, 0.7 * one, 1 - t);
  const out = 1 - (1 - t) ** 2.2;
  for (let i = 0; i < 40; i++) {
    const a = hash(i * 3 + 1) * TAU;
    const far = (0.5 + 1.9 * hash(i * 5 + 2) ** 0.8) * one * out;
    const dx = Math.cos(a) + up[0] * 0.5;
    const dy = Math.sin(a) + up[1] * 0.5;
    const px = x + dx * far;
    const py = y + dy * far + t * t * 0.6 * one;
    const len = (0.1 + 0.2 * hash(i * 7)) * one * (1 - t);
    ctx.strokeStyle = i % 3 ? `rgba(255,${i % 2 ? 214 : 150},${i % 2 ? 130 : 60},${1 - t})` : `rgba(255,250,224,${1 - t})`;
    ctx.lineWidth = Math.max(0.8, (0.012 + 0.014 * hash(i * 11)) * one);
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(px + dx * len, py + dy * len);
    ctx.stroke();
  }
  ctx.restore();
}

/* ================================ The run ================================ */

/** The camera follows his turn a tick behind: half a tick going over. */
const LAG = 1.2;
const LAG_OVER = 0.45;
/** Ticks he takes to rise from a landing. */
const LANDED = 5;

/** flipRev 18: him against a picture that stands still. Off a wall he somersaults over to the roof or floor; round a corner he runs up it. */
function heldMoment(s: CaveState, a: number, turn: number): { me: Stand; pose: CvPose; spin: number } {
  const c = s.cave;
  const me = s.flipT > 0 ? standAt(s.side, turn, a) : standAt(s.side, 0, 0);
  const run = `RUN${Math.floor(s.tick / 3) % 8}` as CvPose;
  if (c.rec) return { me, pose: a < 0.8 ? "TUMBLE" : "LANDED", spin: a < 0.8 ? (turn < 0 ? -1 : 1) * TAU * ease(a / 0.8) : 0 };
  if (s.flipT > 0) return { me, pose: a <= 0 ? run : a < 0.2 ? "PUSH" : a < 0.76 ? "TUCK" : "LANDED", spin: 0 };
  if (!s.tick) return { me, pose: "READY", spin: 0 };
  return { me, pose: c.landAt && s.tick - c.landAt < LANDED ? "LANDED" : run, spin: 0 };
}

/** Where he is, how the camera is turned, and how he holds himself. */
export function caveMoment(s: CaveState): { me: Stand; roll: number; pose: CvPose; spin: number } {
  const c = s.cave;
  const a = caveAir(s);
  const flying = s.flipT > 0;
  const turn = flying ? turnTo(s.side, c.target) : 0;
  if (c.steady) {
    const { me, pose, spin } = heldMoment(s, a, turn);
    return { me, roll: 0, pose, spin };
  }
  const me = flying ? standAt(s.side, turn, a) : standAt(s.side, 0, 0);
  const span = Math.max(1, c.rec ? CV.recover : c.dur - 2 * c.touch);
  const before = clamp(a - (Math.abs(turn) === 2 ? LAG_OVER : LAG) / span);
  const roll = flying ? s.side + turn * ease(before) : s.side;
  const run = `RUN${Math.floor(s.tick / 3) % 8}` as CvPose;
  if (c.rec) return { me, roll, pose: a < 0.8 ? "TUMBLE" : "LANDED", spin: a < 0.8 ? (turn < 0 ? -1 : 1) * TAU * ease(a / 0.8) : 0 };
  if (flying) return { me, roll, pose: a <= 0 ? run : a < 0.26 ? "PUSH" : a < 0.7 ? "TUCK" : "LANDED", spin: 0 };
  if (!s.tick) return { me, roll, pose: "READY", spin: 0 };
  return { me, roll, pose: c.landAt && s.tick - c.landAt < LANDED ? "LANDED" : run, spin: 0 };
}

/** A cave with nothing dealt in it. */
export const BARE: Course = { haz: [], patches: [], ways: [], sink: 0, sinkTo: 0, worn: 0, won: -1, on: 0 };
/** The course as this tick shows it: what is still ahead or underfoot, and the ways it leaves open. */
export function caveCourseShown(s: CaveState): Course {
  const c = s.cave;
  // The gate just behind him still slides by.
  const first = Math.max(0, s.cursor - 1);
  // (flipRev 18: the gate he is at and the next two, so what matters next is what is seen.)
  const near = c.gates.slice(first, s.cursor + (c.steady ? 3 : 7));
  // A lost gate can't touch him: its spikes sink as he is carried off, and are gone when he has the controls again.
  const lostTo = c.lost && !(s.ended) ? (c.gates[s.cursor]?.until ?? 0) : 0;
  const sink = c.lost ? clamp(1 - (c.rec - 2) / 12) : 0;
  const haz = near.flatMap((g) => g.haz);
  const until = (s.tick + (FAR / UNIT));
  const patches: (CaveSpan & { gold?: boolean })[] = c.patches.filter((p) => p.b > s.tick - 60 && p.a < until && !near.some((g) => g.gold && g.gold.w === p.w && g.gold.a === p.a));
  const ways: { w: number; a: number; b: number; gold: boolean }[] = [];
  for (const g of near) {
    if (g.gold) {
      patches.push({ ...g.gold, k: CAVE_CRYSTAL, gold: true });
      if (g.until > s.tick) ways.push({ w: g.gold.w, a: g.gold.a, b: g.gold.b, gold: true });
    }
    if (g.until <= s.tick) continue;
    // Each row's own ways: the faces nothing in it stands on.
    const rows = new Map<number, number>();
    for (const h of g.haz) if (!g.gold || h.w !== g.gold.w) rows.set(h.a, Math.max(rows.get(h.a) ?? 0, h.b));
    for (const [a, b] of rows)
      for (let w = 0; w < 4; w++)
        // A turned gate's last row (flipRev 17) opens on its gold: the gold's own way is laid above.
        if (!(g.gold && w === g.gold.w) && !g.haz.some((h) => h.w === w && h.a < b && h.b > a) && b > s.tick) ways.push({ w, a, b, gold: false });
  }
  patches.sort((p, q) => q.a - p.a);
  return { haz, patches, ways, sink, sinkTo: lostTo, worn: c.crumb / CV.crumble, won: c.gold && !c.lost ? (c.gates[s.cursor]?.gold?.a ?? -1) : -1, on: s.flipT ? c.target : s.side };
}
const feet = new WeakMap<Ctx, HTMLCanvasElement>();
/** The strip under the stage on a phone with a home bar: the same cave, run on down. */
export function paintFoot(v: CaveEye, paint: (low: CaveEye) => void, hold = reducedMotion()): void {
  const edge = actionEdges.get(v.ctx.canvas)?.canvas;
  if (!edge) return;
  // Under the 3D picture the strip is cut from that picture (three/games/actionFoot3d.ts).
  if (cast) return;
  if (!hold) feet.delete(v.ctx);
  actionFoot(v.ctx, v.W, v.H, (foot, end) => {
    // Under reduced motion the strip is held still, and laid again if it is ever cleared.
    const { width, height } = foot.canvas;
    const kept = feet.get(v.ctx);
    if (hold && kept?.width === width && kept.height === height) {
      foot.setTransform(1, 0, 0, 1, 0, 0);
      foot.drawImage(kept, 0, 0);
      return;
    }
    paint({ ...v, ctx: foot, box: [0, v.H, v.W, end], ...(hold ? { roll: 0, now: 0 } : {}) });
    const on = hold ? canvasOf(width, height) : null;
    if (on) {
      on.g.drawImage(foot.canvas, 0, 0);
      feet.set(v.ctx, on.c);
    }
  });
}

/* ------------------------------------------------- flipRev 18: what to do next */

/** The next row of spikes or lava still ahead: its ticks, the walls it leaves open, and which of them is gold. */
function nextRow(s: CaveState): { a: number; b: number; open: number[]; gold: number } | null {
  for (const g of s.cave.gates.slice(s.cursor + (s.cave.lost ? 1 : 0), s.cursor + 3)) {
    if (g.gold && !g.haz.some((h) => h.w === g.gold!.w && h.a > g.gold!.a)) {
      // (A turned gate: its rows first, the last one's way through is the gold.)
    } else if (g.gold && g.until > s.tick + 4) {
      const safe = [0, 1, 2, 3].filter((w) => !g.haz.some((h) => h.w === w));
      return { a: g.at, b: g.until, open: [...safe, g.gold.w], gold: g.gold.w };
    }
    const rows = new Map<number, number>();
    for (const h of g.haz) rows.set(h.a, Math.max(rows.get(h.a) ?? 0, h.b));
    for (const [a, b] of [...rows].sort((p, q) => p[0] - q[0])) {
      if (b <= s.tick + 4) continue;
      const open = [0, 1, 2, 3].filter((w) => !g.haz.some((h) => h.w === w && h.a < b && h.b > a));
      // A bed shuts all four: the rough rock before it is where to leave from.
      if (!open.length) return { a, b, open: s.cave.patches.filter((p) => p.k === CAVE_ROUGH && p.b === g.at).map((p) => p.w), gold: -1 };
      return { a, b, open, gold: g.gold && g.gold.a >= a && g.gold.a < b ? g.gold.w : -1 };
    }
  }
  return null;
}
/** The way through the next row, lit from him to its far side; and, when his own wall is shut, that wall in red up to the spikes. */
function paintLanes(v: CaveEye, s: CaveState): void {
  const row = nextRow(s);
  if (!row || s.cave.rec > 8) return;
  const { ctx } = v;
  const on = s.flipT ? s.cave.target : s.side;
  const { a, b } = reach(v, row);
  const from = v.back - 0.6;
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  const lane = (w: number, rgb: string, k: number, to: number) => {
    const f = faceOf(v, w);
    onFace(v, f, () => {
      const x = HALF - 0.5;
      ctx.fillStyle = `rgba(${rgb},${0.2 * k})`;
      ctx.beginPath();
      plate(v, f, -x, x, from, to, 0.06);
      ctx.fill();
      ctx.fillStyle = `rgba(${rgb},${0.95 * k})`;
      ctx.beginPath();
      plate(v, f, -x - 0.07, -x + 0.07, from, to, 0.06);
      plate(v, f, x - 0.07, x + 0.07, from, to, 0.06);
      // Chevrons running on along it.
      const slip = reducedMotion() ? 0 : (v.now * UNIT * 1.6) % 2.4;
      for (let d = from + slip; d < to - 0.6; d += 2.4) {
        for (const side of [-1, 1]) {
          const [n, m] = [v.f / d, v.f / Math.min(v.far, d + 0.75)];
          const [n2, m2] = [v.f / (d + 0.34), v.f / Math.min(v.far, d + 1.09)];
          const y = f.down - 0.06;
          ctx.moveTo((f.mid + side * 1.0) * n, y * n);
          ctx.lineTo(f.mid * m, y * m);
          ctx.lineTo(f.mid * m2, y * m2);
          ctx.lineTo((f.mid + side * 1.0) * n2, y * n2);
          ctx.closePath();
        }
      }
      ctx.fill();
    });
  };
  for (const w of row.open) lane(w, w === row.gold ? "255,196,60" : "96,232,255", on === w ? 0.55 : 1, b);
  if (!row.open.includes(on) && a > from) lane(on, "255,60,40", clamp(1.25 - (row.a - s.tick) / 70, 0.25, 1), a);
  ctx.restore();
}
/** For the first gates, and after a crash until one is cleared: the move itself, a fingertip tapping or sliding and an arrow at the wall it goes to (no words on this screen). */
function paintSay(v: CaveEye, s: CaveState): void {
  const c = s.cave;
  if (s.flipT > 0 || !(s.cursor < 4 || (s.streak ?? 0) === 0)) return;
  const row = nextRow(s);
  if (!row || row.open.includes(s.side) || row.a - s.tick > 110) return;
  const to = row.open.find((w) => w !== row.gold) ?? row.open[0];
  if (to === undefined) return;
  const { ctx, W, H } = v;
  const over = turnTo(s.side, to) === 2;
  const [dx, dy] = [[0, 1], [1, 0], [0, -1], [-1, 0]][to]!;
  const beat = reducedMotion() ? 0.5 : (s.tick % 36) / 36;
  const [x, y] = [W / 2 + dx! * W * 0.16, H * 0.41 + dy! * W * 0.16];
  const size = Math.max(16, W * 0.058);
  ctx.save();
  ctx.translate(x + dx! * 10 * beat, y + dy! * 10 * beat);
  ctx.save();
  ctx.rotate(Math.atan2(dy!, dx!));
  const k = size * 1.5;
  ctx.beginPath();
  ctx.moveTo(k * 1.1, 0);
  ctx.lineTo(k * 0.1, -k * 0.85);
  ctx.lineTo(k * 0.1, -k * 0.34);
  ctx.lineTo(-k * 0.8, -k * 0.34);
  ctx.lineTo(-k * 0.8, k * 0.34);
  ctx.lineTo(k * 0.1, k * 0.34);
  ctx.lineTo(k * 0.1, k * 0.85);
  ctx.closePath();
  ctx.lineJoin = "round";
  ctx.lineWidth = 7;
  ctx.strokeStyle = "rgba(6,10,18,0.9)";
  ctx.stroke();
  ctx.fillStyle = "#60E8FF";
  ctx.fill();
  ctx.restore();
  ctx.restore();
  // The thumb's own move: a fingertip that taps on the spot to go straight across, or slides the way to go.
  const [px, py] = [W / 2 - dx! * W * 0.02, H * 0.41 - dy! * W * 0.02];
  const go = over ? 0 : clamp((beat - 0.25) / 0.5) * W * 0.09;
  const press = over ? (beat < 0.5 ? beat * 2 : 1) : 1;
  ctx.save();
  ctx.globalAlpha = over ? 1 - press * 0.8 : 1;
  ctx.lineWidth = 3;
  ctx.strokeStyle = "#FFFFFF";
  ctx.beginPath();
  ctx.arc(px + dx! * go, py + dy! * go, size * (over ? 0.55 + press * 0.75 : 0.85), 0, TAU);
  ctx.stroke();
  ctx.globalAlpha = 1;
  ctx.beginPath();
  ctx.arc(px + dx! * go, py + dy! * go, size * 0.5, 0, TAU);
  ctx.lineWidth = 5;
  ctx.strokeStyle = "rgba(6,10,18,0.9)";
  ctx.stroke();
  ctx.fillStyle = "#FFFFFF";
  ctx.fill();
  ctx.restore();
}

/** When the run ended, for a stage that has no finish of its own to time. */
const ends = new WeakMap<Ctx, { state: object; start: number }>();

export function drawCave(ctx: Ctx, s: CaveState, { width: W, height: H }: { width: number; height: number }): void {
  const reduced = reducedMotion();
  if (s.ended) {
    const end = roundEndNow("flip");
    const now = performance.now();
    if (end) return drawFlipFinish(ctx, s, W, H, end.outcome, end.still || end.phase !== "finish" ? 1 : roundEndProgress(end, now));
    let had = ends.get(ctx);
    if (had?.state !== s) ends.set(ctx, (had = { state: s, start: now }));
    return drawFlipFinish(ctx, s, W, H, flipOutcome(s), reduced ? 1 : clamp((now - had.start) / (ACTION_HOLD * 0.9)));
  }
  const c = s.cave;
  const { me, roll, pose, spin } = caveMoment(s);
  const v = caveEye(ctx, W, H, s.tick, roll);
  if (c.steady) steadyEye(v, me);
  v.light = framesBehind(ctx) || framesLate(ctx);
  const course = caveCourseShown(s);
  const seen = pastOf(ctx, s.tick, me);
  const lit = c.rec ? 0 : clamp(((s.streak ?? 0) + (s.cursor ? 0.4 : 0)) / 2.4) * (s.streak ? 1 : 0);
  ctx.save();
  turned(v, (o) => paintCave(o, course));
  if (c.steady) paintLanes(v, s);
  embers(v, me, reduced);
  const p = see(v, me.x, me.y, v.back);
  const one = v.f / v.back;
  const own = ((roll - me.q) * Math.PI) / 2;
  const up: readonly [number, number] = [Math.sin(own), -Math.cos(own)];
  const landing = () => {
    // A gold landing: its light goes up round him.
    const gold = c.goldAt && c.goldAt > c.crashAt ? (s.tick - c.goldAt) / 26 : 1;
    if (gold < 1 && !reduced) {
      // Light splays across the face he landed on, even halfway through a roll.
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(own);
      ctx.globalCompositeOperation = "lighter";
      ctx.strokeStyle = `rgba(255,225,128,${(1 - gold) ** 2})`;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(0, 0, one * (0.3 + 2 * gold), one * (0.06 + 0.28 * gold), 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      ctx.globalCompositeOperation = "lighter";
      cvGlow(ctx, "255,196,60", p.x, p.y, (1.2 + 1.6 * gold) * one, 0.7 * (1 - gold), (0.4 + 0.6 * gold) * one);
      ctx.globalCompositeOperation = "source-over";
    }
  };
  // (flipRev 18: behind him, so the light never washes out who he is.)
  if (c.steady) landing();
  paintHim(v, me, pose, spin);
  // (flipRev 18: a crossing always leaves its light, so the way he went is seen.)
  paintTrail(v, seen, c.steady && !c.rec && (s.flipT > 0 || (c.landAt > 0 && s.tick - c.landAt < 16)) ? Math.max(0.55, lit) : lit);
  if (c.steady) paintSay(v, s);
  if (c.crashAt && !reduced) sparks(v, p.x + up[0] * one * 0.5, p.y + up[1] * one * 0.5, (s.tick - c.crashAt) / 20, one, up);
  if (!c.steady) landing();
  ctx.restore();
  paintFoot(v, (low) => {
    turned(low, (o) => paintCave(o, reduced ? BARE : course, 0));
    if (!reduced) paintTrail(low, seen, lit);
  });
}
