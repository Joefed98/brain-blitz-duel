import { slowPaint } from "./slowFrames";
/**
 * Vertigo's signed look (the December 2026 looks build; docs/design/signed-dec-2026/vertigo): a stone road through floating
 * islands, a valley far below, and a polished steel ball that rolls. Every race (vertigoRev 2 on) is drawn here; the first
 * revision keeps its dusk course (vertigo.renderer.ts).
 *
 * Display only: it reads the state and the same laid-out course (vertigoView.ts) the older look and the 3D view read, so a
 * deck, a tile, a platform and the ball stand exactly where the sim judges them. The ground is laid in thin strips, each
 * strip one stretched piece of the picture (vertigoArt.renderer.ts); plain colours stand in until the pictures arrive.
 */
import { actionFoot } from "./action.renderer";
import { arcadeReducedEffects } from "@/lib/fx/lowEnd";
import { framesBehind, framesHeavy, framesLate } from "./slowFrames";
import { reducedMotion } from "./art.renderer";
import type { ArenaSceneView } from "./arenaScene.renderer";
import type { CanvasSize } from "./engine";
import type { CameraMatrices, Vec3 } from "@/lib/three/projection";
import { cameraMatrices } from "@/lib/three/projection";
import {
  VG_BACK, VG_CELL_TICKS, VG_FALL, VG_FINISH, VG_GAP, VG_GEM_R, VG_GLASS, VG_MOVER, VG_MOVER_LEAD, VG_MOVER_PW, VG_RUN, VG_START, VG_STRIP_IN,
  VG_STRIP_OUT, VG_TILES, VG_TILE_COLS, VG_U, VG2, vgAfterGap, vgDealOf, vgMoverX, vgNext, type VgPiece, type VgState,
} from "./vertigo";
import { isleCell, KIT, vgGlow, vgGround, vgImage, type VgPicture, type VgGround, type VgKitPiece } from "./vertigoArt.renderer";
import { VG_BALL, vgBallFace, vgBallMemory, vgBallPose, vgNoteBall, type VgBallMemory, type VgBallPose } from "./vertigoBall";
import { VG_HOVER, vgCamSpec, vgDartAt, vgHeading, vgLaid, vgPieceLayout, vgPt, vgStateLayout, type VgCamSpec, type VgLaidState, type VgLayout } from "./vertigoView";

type Ctx = CanvasRenderingContext2D;
type V3 = readonly [number, number, number];
export interface Pt {
  x: number;
  y: number;
  /** Distance ahead of the eye (course units). */
  d: number;
}

/** The flat steel the ball is filled with before its mirror is laid on (the check reads the ball's outline from it). */
export const VG_STEEL = "#DDE5F6";
const PAVE = "#A8916C";
/** The paving picture's own average. */
const FAR_PAVE = "#B9AC71";
const LAWN = "#4C8A2A";
const KERB = ["#CDBB9A", "#C2AE8B", "#D6C6A6", "#BBA682"] as const;
const BRONZE = "#8A5A2C";
const HAZE = "209,214,217";
const NEAR = 0.16;
const KERB_W = 0.13;
const KERB_H = 0.065;
const TAU = Math.PI * 2;
const sim = (n: number) => n / VG_U;
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
function stream(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ================================ The eye ================================ */

export interface Scene {
  ctx: Ctx;
  L: VgLayout;
  s: VgState;
  W: number;
  H: number;
  /** The lowest line drawn: H, or lower in the strip under the stage (paintFoot). */
  low: number;
  cam: CameraMatrices;
  /** Screen px a course unit is at one unit away. */
  f: number;
  /** Device px a CSS px. */
  dpr: number;
  eye: V3;
  right: V3;
  up: V3;
  fwd: V3;
  /** The distance along the course the drawing looks from (the ball's). */
  at: number;
  still: boolean;
  /** A slow phone: the same scene with less laid in it. */
  lite: boolean;
  /** The rolling race on a phone that still cannot keep up: a softer sky, fewer far islands. */
  lean?: boolean;
  /** The finish: tiles before this place have already dropped. */
  gone?: number;
  /** Fixed fall camera. The road and land stay still beneath the falling ball. */
  dropView?: boolean;
  /** The drop has settled and the reflected scenery no longer moves. */
  holdFoot?: boolean;
  /** 0 to 1: how bright the gate's lamps burn; 1.6 and up on the win. */
  lamps: number;
  /** The fall finish: the island it falls to. */
  land?: Isle;
  /** From this place along the road a raised kerb stands on its edge, so the low stones beside it are left out (vertigoRev 4). */
  raised?: number;
  /** 0 to 1: how far the road at the foot streaks past (the 3D view's picture only). */
  rush?: number;
}

export function sceneOf(ctx: Ctx, s: VgState, size: CanvasSize, spec?: VgCamSpec): Scene {
  const W = size.width;
  const H = size.height;
  const L = vgLaid(s);
  const c = spec ?? vgCamSpec(L, s, W / Math.max(1, H));
  const lean = (s as VgLaidState).laid !== undefined && (slowPaint(ctx) || framesHeavy(ctx));
  const cam = cameraMatrices({ eye: c.eye, target: c.target, up: c.up, fovY: c.fovY, near: 0.05, far: 400 }, W, H);
  const v = cam.view;
  // The scene's frame is (x, up, −ahead); the course's (x, ahead, up).
  const axis = (r: number, k = 1): V3 => [v[r]! * k, -v[8 + r]! * k, v[4 + r]! * k];
  const m = typeof ctx.getTransform === "function" ? ctx.getTransform() : null;
  return {
    ctx, L, s, W, H, low: H, cam, f: (H / 2) * cam.proj[5]!, dpr: m ? Math.max(1, Math.hypot(m.a, m.b)) : 1,
    eye: [c.eye[0], -c.eye[2], c.eye[1]], right: axis(0), up: axis(1), fwd: axis(2, -1),
    at: vgDartAt(s).s, still: reducedMotion(), lite: arcadeReducedEffects() || framesBehind(ctx) || framesLate(ctx) || lean, lean, lamps: 0.55,
  };
}

/** A world point (vgPt's frame) on screen, or null too near or behind. */
export function see(v: Scene, w: V3): Pt | null {
  const x = w[0] - v.eye[0];
  const y = w[1] - v.eye[1];
  const z = w[2] - v.eye[2];
  const d = x * v.fwd[0] + y * v.fwd[1] + z * v.fwd[2];
  if (d < NEAR) return null;
  const k = v.f / d;
  return { x: v.W / 2 + (x * v.right[0] + y * v.right[1] + z * v.right[2]) * k, y: v.H / 2 - (x * v.up[0] + y * v.up[1] + z * v.up[2]) * k, d };
}
export const on = (v: Scene, L: VgLayout, s: number, u: number, lift = 0) => see(v, vgPt(L, s, u, lift));

export function shape(ctx: Ctx, pts: readonly (Pt | null)[]): boolean {
  if (pts.length < 3) return false;
  ctx.beginPath();
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    if (!p) return false;
    if (i) ctx.lineTo(p.x, p.y);
    else ctx.moveTo(p.x, p.y);
  }
  ctx.closePath();
  return true;
}
/** World points cut at the near plane, on screen. */
function clipped(v: Scene, pts: readonly V3[]): Pt[] {
  const depth = (w: V3) => (w[0] - v.eye[0]) * v.fwd[0] + (w[1] - v.eye[1]) * v.fwd[1] + (w[2] - v.eye[2]) * v.fwd[2] - NEAR * 1.01;
  const out: Pt[] = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i]!;
    const b = pts[(i + 1) % pts.length]!;
    const da = depth(a);
    const db = depth(b);
    if (da >= 0) out.push(see(v, a)!);
    if (da * db < 0) {
      const t = da / (da - db);
      const q = see(v, [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]);
      if (q) out.push(q);
    }
  }
  return out;
}
/** How much haze lies over something this far off. */
const hazeAt = (d: number) => 1 - Math.exp(-((d * 0.0068) ** 2)) + clamp((d - 14) / 260) * 0.3;
export function fogged(hex: string, d: number): string {
  const n = parseInt(hex.slice(1), 16);
  const k = clamp(hazeAt(d));
  return `rgb(${Math.round(lerp((n >> 16) & 255, 200, k))},${Math.round(lerp((n >> 8) & 255, 209, k))},${Math.round(lerp(n & 255, 214, k))})`;
}

/* ================================ Laying a picture ================================ */

/** The four corners of a strip of ground: near left and right, far left and right. */
export type Quad = readonly [Pt, Pt, Pt, Pt];
/** Sets the pen so (0..1 across, 0 near to 1 far) is the strip; a sliver over at its far side, so no seam shows. */
function lay(ctx: Ctx, [a, b, c, d]: Quad, run: () => void): void {
  const ux = (b.x - a.x + d.x - c.x) / 2;
  const uy = (b.y - a.y + d.y - c.y) / 2;
  const vx = (c.x + d.x - a.x - b.x) / 2;
  const vy = (c.y + d.y - a.y - b.y) / 2;
  if (Math.abs(ux * vy - uy * vx) < 0.05) return;
  ctx.save();
  ctx.transform(ux, uy, vx, vy, (a.x + b.x + c.x + d.x) / 4 - ux / 2 - vx / 2, (a.y + b.y + c.y + d.y) / 4 - uy / 2 - vy / 2);
  run();
  ctx.restore();
}
/** Nothing of these four corners can show. */
const offView = (v: Scene, [a, b, c, d]: Quad) =>
  Math.min(a.y, b.y, c.y, d.y) > v.low || Math.max(a.y, b.y, c.y, d.y) < 0 || Math.min(a.x, b.x, c.x, d.x) > v.W || Math.max(a.x, b.x, c.x, d.x) < 0;
/**
 * A strip of ground from a repeating picture: `x` and `y` its near-left place on the ground (units), `w` and `h` what it
 * covers. Its own four corners are filled, so its edges are true however the picture leans, and it runs a hair on under the
 * strip beyond it.
 */
export function ground(v: Scene, q: Quad, g: VgGround | null, plain: string, x: number, y: number, w: number, h: number): void {
  const { ctx } = v;
  if (offView(v, q)) return;
  const [a, b, c, d] = q;
  const over = 0.8 / Math.max(0.5, Math.hypot(c.x - a.x, c.y - a.y));
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
  ctx.lineTo(d.x + (d.x - b.x) * over, d.y + (d.y - b.y) * over);
  ctx.lineTo(c.x + (c.x - a.x) * over, c.y + (c.y - a.y) * over);
  if (!g) {
    ctx.fillStyle = plain;
    ctx.fill();
    return;
  }
  const wide = Math.hypot(b.x - a.x, b.y - a.y);
  lay(ctx, q, () => {
    const px = (g.w / g.unitsW) * w;
    const py = (g.h / g.unitsH) * h;
    const level = clamp(Math.floor(Math.log2(Math.max(1, px / Math.max(1, wide * v.dpr)) * 1.35)), 0, g.levels.length - 1);
    const k = 2 ** level;
    // The picture's own px: its up is the way ahead.
    ctx.scale(k / px, -k / py);
    ctx.translate((-x * g.w) / g.unitsW / k, (y * g.h) / g.unitsH / k);
    ctx.fillStyle = g.levels[level]!;
    ctx.fill();
  });
}
/** A whole picture on a panel: `at(across, up)`, both 0 to 1, in `n` rows. */
function panel(v: Scene, img: CanvasImageSource, [sx, sy, sw, sh]: readonly [number, number, number, number], at: (x: number, y: number) => Pt | null, n: number): void {
  const { ctx } = v;
  const edge = Array.from({ length: n + 1 }, (_, k) => k / n);
  if (!shape(ctx, [...edge.map((y) => at(0, y)), ...edge.reverse().map((y) => at(1, y))])) return;
  ctx.save();
  ctx.clip();
  for (let k = n - 1; k >= 0; k--) {
    const y0 = k / n;
    const y1 = (k + 1) / n;
    const a = at(0, y0);
    const b = at(1, y0);
    const c = at(0, y1);
    const d = at(1, y1);
    if (!a || !b || !c || !d) continue;
    const over = k === n - 1 ? 0 : 0.5 / Math.max(0.5, Math.hypot(c.x - a.x, c.y - a.y));
    lay(ctx, [a, b, c, d], () => {
      ctx.transform(1, 0, 0, -1, 0, 1);
      // Its edge texels run on past the outline: a leaning strip leaves no gap inside it.
      ctx.drawImage(img, sx, sy + sh * (1 - y1), sw, sh / n, -0.012, -over, 1.024, 1 + over);
    });
  }
  ctx.restore();
}
/** A piece of the kit standing up at a place, `w` units wide, `foot` the share of its height below that place. */
function stand(v: Scene, piece: VgKitPiece, w: V3, wide: number, foot = 0, flip = false): void {
  const kit = vgImage("kit");
  const p = see(v, w);
  if (!kit || !p) return;
  const [sx, sy, sw, sh] = KIT[piece];
  const k = (wide * v.f) / p.d;
  if (k < 1.5 || p.x + k < 0 || p.x - k > v.W) return;
  const h = (k * sh) / sw;
  if (flip) {
    v.ctx.save();
    v.ctx.translate(p.x, 0);
    v.ctx.scale(-1, 1);
    v.ctx.drawImage(kit, sx, sy, sw, sh, -k / 2, p.y - h * (1 - foot), k, h);
    v.ctx.restore();
  } else v.ctx.drawImage(kit, sx, sy, sw, sh, p.x - k / 2, p.y - h * (1 - foot), k, h);
}

/* ================================ Sky and valley ================================ */

const RANGE = { span: TAU / 5, low: -0.14, high: 0.31 } as const;
const SKY_HIGH = 1.35;
const VALLEY = -58;

/**
 * The sky, the mountains and the valley, painted small and laid down in one go: all of it is far off and soft, and scaling
 * its pictures at the screen's full size is the dearest thing in the frame.
 */
const backs = new WeakMap<object, Ctx>();
export function paintBack(v: Scene): void {
  const node = v.ctx.canvas as HTMLCanvasElement | undefined;
  let g = node ? backs.get(node) : undefined;
  if (!g && node?.ownerDocument) {
    const made = node.ownerDocument.createElement("canvas").getContext("2d", { alpha: false });
    if (made) backs.set(node, (g = made));
  }
  if (!g) return paintSky(v);
  const k = Math.min(1, (v.lean ? 120 : v.lite ? 165 : v.dpr > 1.4 ? 300 : 235) / v.W);
  const w = Math.ceil(v.W * k);
  const h = Math.ceil(v.H * k);
  if (g.canvas.width !== w || g.canvas.height !== h) [g.canvas.width, g.canvas.height] = [w, h];
  g.setTransform(k, 0, 0, k, 0, 0);
  const far = { ...v, ctx: g, dpr: k };
  paintSky(far);
  // Where a screen px is a whole px, the corners' shade over the sky is laid here, small, not over the whole picture.
  if (v.dpr <= 1.4) vignette(far);
  v.ctx.drawImage(g.canvas, 0, 0, w / k, h / k);
}
function paintSky(v: Scene): void {
  const { ctx, W, H } = v;
  // A way of looking (azimuth, the tangent of the height) on screen.
  const dir = (a: number, t: number): Pt | null => see(v, [v.eye[0] + Math.sin(a) * 1000, v.eye[1] + Math.cos(a) * 1000, v.eye[2] + t * 1000]);
  const az = Math.atan2(v.fwd[0], v.fwd[1]);
  const pitch = Math.atan2(v.fwd[2], Math.hypot(v.fwd[0], v.fwd[1]));
  const half = Math.atan(H / 2 / v.f);
  const top = Math.tan(Math.min(1.25, pitch + half + 0.12));
  ctx.fillStyle = `rgb(${HAZE})`;
  ctx.fillRect(0, 0, W, H);
  const strip = (img: VgPicture | null, t0: number, t1: number, low: number, high: number, span: number) => {
    const a = dir(az, t0);
    const b = dir(az, t1);
    const c = dir(az + 0.2, t0);
    const e = dir(az - 0.2, t0);
    if (!img || !a || !b || !c || !e || top < t0) return;
    ctx.save();
    ctx.transform((c.x - e.x) / 0.4, (c.y - e.y) / 0.4, (b.x - a.x) / (t1 - t0), (b.y - a.y) / (t1 - t0), a.x, a.y);
    const first = Math.floor((az - 0.9) / span + 0.5);
    for (let k = first; (k - 0.5) * span - az < 0.95; k++) {
      ctx.save();
      ctx.translate(k * span - az, 0);
      ctx.scale(span / img.width, (high - low) / img.height);
      ctx.transform(1, 0, 0, -1, 0, 0);
      ctx.drawImage(img, -img.width / 2 - 0.5, (-(high - t0) * img.height) / (high - low), img.width + 1, img.height);
      ctx.restore();
    }
    ctx.restore();
  };
  if (top > 0) {
    strip(vgImage("sky"), 0, clamp(top, 0.2, SKY_HIGH), 0, SKY_HIGH, TAU);
  }
  // The land below the horizon, in bands that deepen toward the eye; then the mountains stand on its far edge.
  const o = dir(az, 0);
  const o2 = dir(az + 0.1, 0);
  if (!o || !o2) {
    paintValley(v, { x: W / 2, y: -H * 3 }, 0);
    return;
  }
  const roll = Math.atan2(o2.y - o.y, o2.x - o.x);
  paintValley(v, o, roll);
  strip(vgImage("range"), RANGE.low, clamp(top, 0.05, RANGE.high), RANGE.low, RANGE.high, RANGE.span);
}

function paintValley(v: Scene, o: { x: number; y: number }, roll: number): void {
  const { ctx } = v;
  const drop = v.eye[2] - VALLEY;
  const cos = Math.cos(roll);
  const sin = Math.sin(roll);
  const R = Math.hypot(v.W, v.H) * 0.62;
  const mid = (v.W / 2 - o.x) * cos + (v.H / 2 - o.y) * sin;
  const deep = Math.abs(v.W / 2 - 0) * Math.abs(sin) + (v.H - o.y) * cos + Math.abs(sin) * v.W;
  const g = vgGround("valley");
  // Where a screen point's ray meets the valley's floor.
  const hit = (x: number, y: number): [number, number, number] | null => {
    const a = (x - v.W / 2) / v.f;
    const b = (v.H / 2 - y) / v.f;
    const w = [0, 1, 2].map((i) => v.fwd[i]! + v.right[i]! * a + v.up[i]! * b);
    if (w[2]! > -1e-4) return null;
    const t = -drop / w[2]!;
    return [v.eye[0] + w[0]! * t, v.eye[1] + w[1]! * t, t];
  };
  ctx.save();
  ctx.translate(o.x + mid * cos, o.y + mid * sin);
  ctx.rotate(roll);
  const at = (x: number, y: number) => hit(o.x + (mid + x) * cos - y * sin, o.y + (mid + x) * sin + y * cos);
  const first = Math.max(5, (-Math.abs(sin) * v.W - o.y) * cos);
  if (deep > first) {
    ctx.fillStyle = "#7E9A6A";
    ctx.fillRect(-R, 0, R * 2, deep + 40);
    if (g)
      for (let y = first; y < deep; ) {
        const step = Math.max(6, y * (v.lite ? 0.26 : 0.17));
        const c = at(0, y + step / 2);
        const e = at(60, y + step / 2);
        const n = at(0, y + step);
        const f = at(0, y);
        if (c && e && n && f) {
          const kx = g.w / g.unitsW;
          const perX = Math.hypot(e[0] - c[0], e[1] - c[1]) / 60;
          const level = clamp(Math.floor(Math.log2(Math.max(1, (perX * kx) / v.dpr) * 1.2)), 0, g.levels.length - 1);
          const k = kx / 2 ** level;
          // Screen px → the picture's px, straightened over this band; the pen takes its inverse.
          const a = ((e[0] - c[0]) / 60) * k;
          const b = (-(e[1] - c[1]) / 60) * k;
          const cc = ((n[0] - f[0]) / step) * k;
          const d = (-(n[1] - f[1]) / step) * k;
          const det = a * d - b * cc;
          if (Math.abs(det) > 1e-9) {
            const size = g.w / 2 ** level;
            const ox = (((c[0] * k) % size) + size) % size;
            const oy = (((-c[1] * k) % size) + size) % size;
            ctx.save();
            ctx.beginPath();
            ctx.rect(-R, y, R * 2, step + 0.8);
            ctx.clip();
            ctx.translate(0, y + step / 2);
            ctx.transform(d / det, -b / det, -cc / det, a / det, 0, 0);
            ctx.translate(-ox, -oy);
            ctx.fillStyle = g.levels[level]!;
            const far = (R + step) * (Math.abs(a) + Math.abs(b) + Math.abs(cc) + Math.abs(d));
            ctx.fillRect(ox - far, oy - far, far * 2, far * 2);
            ctx.restore();
          }
        }
        y += step;
      }
    // Deep down, in the islands' shade.
    ctx.fillStyle = "rgba(8,26,20,0.3)";
    ctx.fillRect(-R, 0, R * 2, deep + 40);
    // The air between.
    const air = ctx.createLinearGradient(0, 0, 0, Math.max(60, deep));
    const span = Math.max(60, deep);
    for (const t of [0, 0.03, 0.08, 0.16, 0.3, 0.5, 0.75, 1]) {
      const w = at(0, Math.max(2, t * span));
      const far = w ? w[2] : 2000;
      air.addColorStop(t, `rgba(${t < 0.12 ? HAZE : "112,150,164"},${clamp(1 - Math.exp(-((far * 0.0066) ** 2)) * 0.86, 0.14, 1).toFixed(3)})`);
    }
    ctx.fillStyle = air;
    ctx.fillRect(-R, -1, R * 2, deep + 42);
  }
  ctx.restore();
  // Cloud lying in the valley.
  const r = stream(15);
  const base = Math.floor(v.at / 40) * 40;
  for (let i = 0; i < (v.lite ? 0 : 18); i++) {
    const s = base + r() * 120 - 10;
    const side = (r() - 0.5) * 90;
    const y = -15 - r() * 22;
    const big = 9 + r() * 16;
    const p = on(v, v.L, s, side, y);
    if (p && p.d > 14) vgGlow(ctx, "236,243,247", p.x, p.y, (big * v.f) / p.d, 0.3, (big * 0.5 * v.f) / p.d);
  }
}

/* ================================ The islands ================================ */

export interface Isle {
  w: V3;
  /** Which of the four, its size against the model's, and its real radius. */
  i: number;
  k: number;
  R: number;
  flip: boolean;
  /** Where on the course its piers stand, if it is not found from its place. */
  pier?: number | null | undefined;
}
export const ISLE_R = [6, 5, 4, 3] as const;
const isles = new WeakMap<VgLayout, Isle[]>();
/** The fall finish's own land: the same islands, with a broad wooded one under the place the ball goes over (3D view only). */
export function islesWith(L: VgLayout, land: Isle | null | undefined): Isle[] {
  const all = islesOf(L);
  return land ? [...all.filter((q) => Math.hypot(q.w[0] - land.w[0], q.w[1] - land.w[1]) > q.R + land.R), land] : all;
}
/** The islands beside and below the road: the same for everyone (drawing only), clear of every deck and of the view to the gate. */
export function islesOf(L: VgLayout): Isle[] {
  const had = L.isles ?? isles.get(L);
  if (had) return had;
  const c = L.course;
  const road: { x: number; y: number; z: number; hw: number }[] = [];
  c.pieces.forEach((p, i) => {
    const M = vgPieceLayout(L, i);
    for (let s = sim(p.s1); s < sim(p.s2); s += 0.8) {
      const w = vgPt(M, s, 0);
      road.push({ x: w[0], y: w[1], z: w[2], hw: sim(p.hw) });
    }
  });
  const end = sim(c.gate);
  const g = vgPt(L, end, 0);
  const th = vgHeading(L, end);
  const r = stream(23 + (c.pieces.length % 7));
  const out: Isle[] = [];
  const clearOf = (x: number, y: number, R: number) => !road.some((q) => Math.hypot(q.x - x, q.y - y) < R + q.hw + 0.7);
  for (let t = 0; t < 1600 && out.length < Math.round(end * 0.42); t++) {
    const j = road[Math.floor(r() * road.length)]!;
    const a = r() * TAU;
    const d = 4.5 + r() * 15;
    const i = Math.floor(r() * 4);
    const k = (0.5 + r() * 0.7) * (d > 11 ? 1.4 : 1);
    const R = ISLE_R[i]! * k * 1.22;
    const x = j.x + Math.cos(a) * d;
    const y = j.y + Math.sin(a) * d;
    const z = j.z - 0.6 - r() * 6.5 + (d > 11 ? r() * 5.5 : 0);
    const flip = r() < 0.5;
    if (!clearOf(x, y, R) || out.some((o) => Math.hypot(o.w[0] - x, o.w[1] - y) < R + 3.4)) continue;
    const ahead = (x - g[0]) * Math.sin(th) + (y - g[1]) * Math.cos(th);
    const across = Math.abs((x - g[0]) * Math.cos(th) - (y - g[1]) * Math.sin(th));
    if (ahead > -9 && across < R + 5 + Math.max(0, ahead) * 0.14) continue;
    out.push({ w: [x, y, z], i, k, R, flip });
  }
  // Some stand under the road and carry it on piers (their tops are well below it).
  for (let s = 8; s < end - 10; s += 21 + r() * 6) {
    const w = vgPt(L, s, 0);
    const i = Math.floor(r() * 2);
    out.push({ w: [w[0], w[1], w[2] - 8 - r() * 2], i, k: 0.8, R: ISLE_R[i]! * 0.8, flip: r() < 0.5 });
  }
  isles.set(L, out);
  return out;
}
export function paintIsle(v: Scene, q: Isle): void {
  const p = see(v, q.w);
  const away = Math.hypot(q.w[0] - v.eye[0], q.w[1] - v.eye[1], q.w[2] - v.eye[2]);
  if (!p || away < q.R + 1.2 || away > 95) return;
  const size = (ISLE_R[q.i]! * 1.32 * 2 * q.k * v.f) / away;
  if (p.x + size < 0 || p.x - size > v.W || p.y - size * 0.3 > v.low || p.y + size < 0) return;
  const img = vgImage("isles");
  const { ctx } = v;
  const near = smooth(q.R + 1.2, q.R + 3.2, away);
  const high = smooth(0.33, 0.37, Math.asin(clamp((v.eye[2] - q.w[2]) / away, -1, 1)));
  if (!img) {
    ctx.fillStyle = fogged("#7F7066", away);
    if (shape(ctx, [{ x: p.x - size * 0.38, y: p.y, d: 1 }, { x: p.x + size * 0.38, y: p.y, d: 1 }, { x: p.x, y: p.y + size * 0.45, d: 1 }])) ctx.fill();
    ctx.fillStyle = fogged("#5E9A34", away);
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, size * 0.38, size * (0.05 + 0.18 * high), 0, 0, TAU);
    ctx.fill();
    return;
  }
  const tall = (size * 300) / 256;
  const fog = clamp(hazeAt(away));
  const draw = (h: number, a: number) => {
    if (a <= 0.01) return;
    const [sx, sy, sw, sh] = isleCell(q.i, h);
    ctx.globalAlpha = a * near * (1 - fog * 0.75);
    ctx.drawImage(img, sx, sy, sw, sh, -size / 2, -tall * 0.265, size, tall);
  };
  ctx.save();
  ctx.translate(p.x, p.y);
  if (q.flip) ctx.scale(-1, 1);
  // From low to high it turns over a short stretch, the one under the other.
  draw(0, high < 1 ? 1 : 0);
  draw(1, high);
  ctx.restore();
}

/** The broad islands the start and the gate stand on: too near to be pictures, so laid as ground. */
export function paintMound(v: Scene, s: number, u: number, R: number, lift: number, seed: number, trees: boolean): void {
  const { ctx, L } = v;
  const c = vgPt(L, s, u, lift);
  const p0 = see(v, c);
  const away = Math.hypot(c[0] - v.eye[0], c[1] - v.eye[1]);
  if (away > 70 || (!p0 && away > R + 3)) return;
  const r = stream(seed);
  const N = 44;
  const wob = Array.from({ length: 5 }, () => [r() * TAU, r()] as const);
  const rim = Array.from({ length: N }, (_, i): V3 => {
    const a = (i / N) * TAU;
    let k = 1;
    wob.forEach(([o, m], j) => (k += Math.sin(a * (j + 2) + o) * (0.075 / (1 + j * 0.45)) * (0.5 + m)));
    return [c[0] + Math.cos(a) * R * k, c[1] + Math.sin(a) * R * k, c[2]];
  });
  const top = clipped(v, rim);
  if (top.length < 3) return;
  // The rock under it: the rim's outline drawn in and down.
  const rockAt = (k: number, z: number) => clipped(v, rim.map((w, i): V3 => [lerp(c[0], w[0], k), lerp(c[1], w[1], k), c[2] - z * (1 + 0.22 * Math.sin(i * 2.3 + seed))]));
  for (const [k, z, col] of [[0.42, R * 0.95, "#4F453F"], [0.7, R * 0.6, "#65584D"], [0.88, R * 0.33, "#7C6C5C"], [0.97, R * 0.13, "#907D67"], [1, 0.34, "#46702A"]] as const) {
    ctx.fillStyle = fogged(col, away);
    if (shape(ctx, rockAt(k, z))) ctx.fill();
  }
  ctx.save();
  ctx.fillStyle = fogged(LAWN, away);
  if (shape(ctx, top)) ctx.fill();
  ctx.clip();
  const g = vgGround("lawn");
  if (g && away < R + 22) {
    const M = vgHeading(L, s);
    const cx = Math.cos(M);
    const sx = Math.sin(M);
    const far = R * 1.25;
    // Laid in strips ahead of the eye, from the far side in.
    const strips: Quad[] = [];
    const ys: number[] = [];
    for (let y = -far; y < far; ) {
      const w = (q: number, a: number): V3 => [c[0] + q * cx + a * sx, c[1] - q * sx + a * cx, c[2]];
      const m = see(v, w(0, y));
      const step = m ? clamp((m.d * m.d * (v.lite ? 34 : 20)) / (v.f * Math.max(0.4, v.eye[2] - c[2])), 0.12, 2.5) : 0.5;
      const q = [see(v, w(-far, y)), see(v, w(far, y)), see(v, w(-far, y + step)), see(v, w(far, y + step))];
      if (q.every(Boolean)) {
        strips.push(q as unknown as Quad);
        ys.push(y, step);
      }
      y += step;
    }
    ctx.globalAlpha = 0.9 * (1 - clamp(hazeAt(away)));
    for (let i = strips.length - 1; i >= 0; i--) ground(v, strips[i]!, g, LAWN, 0, ys[i * 2]!, far * 2, ys[i * 2 + 1]!);
  }
  ctx.restore();
  if (!trees) return;
  const list: { w: V3; kind: VgKitPiece; k: number; flip: boolean; d: number }[] = [];
  const th = vgHeading(L, s);
  for (let i = 0; i < 40; i++) {
    const a = r() * TAU;
    const q = Math.sqrt(r()) * R * 0.9;
    const x = c[0] + Math.cos(a) * q;
    const y = c[1] + Math.sin(a) * q;
    const across = Math.abs((x - c[0]) * Math.cos(th) - (y - c[1]) * Math.sin(th));
    const t = r();
    const kind: VgKitPiece = t < 0.3 ? (t < 0.15 ? "pine0" : "pine1") : t < 0.62 ? (t < 0.46 ? "oak0" : "oak1") : t < 0.8 ? "bush0" : "bush1";
    const k = kind.startsWith("bush") ? 0.5 + r() * 0.35 : 0.8 + r() * 0.6;
    if (across < 2.9 + k * 0.4) continue;
    list.push({ w: [x, y, c[2] - 0.02], kind, k, flip: r() < 0.5, d: (x - v.eye[0]) * v.fwd[0] + (y - v.eye[1]) * v.fwd[1] });
  }
  list.sort((a, b) => b.d - a.d);
  for (const q of list) if (q.d > 1.1) stand(v, q.kind, q.w, q.k, 0.02, q.flip);
}

/* ================================ The road ================================ */

export const solid = (p: VgPiece) => p.kind !== VG_GAP && p.kind !== VG_MOVER && p.kind !== VG_GLASS && p.kind !== VG_TILES;

/** The cuts along a stretch, each about `px` tall on screen, near to far. */
function cuts(v: Scene, L: VgLayout, a: number, b: number, px: number): number[] {
  const out = [a];
  for (let s = a; s < b - 1e-6 && out.length < 220; ) {
    const w = vgPt(L, s, 0);
    const d = Math.hypot(w[0] - v.eye[0], w[1] - v.eye[1], w[2] - v.eye[2]);
    const up = Math.max(0.35, v.eye[2] - w[2]);
    s = Math.min(b, s + clamp((d * d * px) / (v.f * up), 0.05, d > 26 ? 4.2 : 1.6));
    out.push(s);
  }
  return out;
}

/** The ground under a stretch of road: turf hanging over its edge, and the rock it stands on. */
function paintUnder(v: Scene, L: VgLayout, p: VgPiece, a: number, b: number): void {
  const { ctx } = v;
  const hw = sim(p.hw);
  const c = cuts(v, L, a, b, v.lite || v.dpr <= 1.4 ? 70 : 40);
  const rows = c.map((s) => [-1, 1].map((e) => ({
    top: on(v, L, s, e * hw, -0.02), lip: on(v, L, s, e * (hw + 0.05), -0.2), mid: on(v, L, s, e * hw * 0.93, -0.42), low: on(v, L, s, e * hw * 0.5, -0.58),
  })));
  const haze = v.dpr > 1.4 ? 5 : 9;
  const whole = (k: number) => rows[k]!.every((q) => q.top && q.lip && q.mid && q.low);
  const deep = (k: number) => rows[k]![0]!.top!.d;
  // From the far end in, in runs that share their haze: each run is three shapes a side.
  for (let k = c.length - 1; k > 0; ) {
    if (!whole(k)) {
      k--;
      continue;
    }
    let j = k - 1;
    if (!whole(j)) {
      k = j;
      continue;
    }
    while (j > 0 && whole(j - 1) && Math.floor(deep(j - 1) / haze) === Math.floor(deep(k) / haze)) j--;
    const run = rows.slice(j, k + 1);
    const d = (deep(j) + deep(k)) / 2;
    const face = (e: number, from: "top" | "lip", to: "lip" | "mid" | "low", col: string) => {
      ctx.fillStyle = fogged(col, d);
      if (shape(ctx, [...run.map((q) => q[e]![from]), ...run.map((q) => q[e]![to]).reverse()])) ctx.fill();
    };
    for (const e of [0, 1]) {
      face(e, "lip", "low", "#5E5248");
      // Behind a raised kerb's own outer face.
      if (v.raised !== undefined && c[j]! >= v.raised) continue;
      if (d < (v.dpr > 1.4 ? 30 : 14)) face(e, "lip", "mid", "#8A7762");
      face(e, "top", "lip", "#4A7A28");
    }
    k = j;
  }
}

/** A stone kerb block along the road (`along`) or across an open end. */
export function kerbs(v: Scene, L: VgLayout, a: number, b: number, u: number, side: number): void {
  const { ctx } = v;
  const kit = vgImage("kit");
  const inner = u - side * KERB_W;
  const far = Math.floor(a / 0.5);
  const blocks: number[] = [];
  for (let k = far; k * 0.5 < b; k++) blocks.push(k);
  for (let i = blocks.length - 1; i >= 0; i--) {
    const k = blocks[i]!;
    const s0 = Math.max(a, k * 0.5 + 0.012);
    let s1 = Math.min(b, k * 0.5 + 0.488);
    if (s1 - s0 < 0.04) continue;
    const n = on(v, L, s0, u, 0);
    if (!n) continue;
    const d = n.d;
    // Far off, the blocks run together.
    if (d > (v.lite ? 5 : v.dpr > 1.4 ? 11 : 6.5)) {
      let j = i;
      while (j > 0 && blocks[j]! > k - Math.min(12, Math.floor(d / (v.dpr > 1.4 ? 5 : 3)))) j--;
      const from = Math.max(a, blocks[j]! * 0.5);
      s1 = Math.min(b, (k + 1) * 0.5);
      i = j;
      const q = [on(v, L, from, inner, KERB_H), on(v, L, from, u, KERB_H), on(v, L, s1, u, KERB_H), on(v, L, s1, inner, KERB_H)];
      ctx.fillStyle = fogged("#8E7C60", d);
      if (shape(ctx, [on(v, L, from, inner, 0), on(v, L, s1, inner, 0), q[3]!, q[0]!])) ctx.fill();
      ctx.fillStyle = fogged(KERB[k & 3]!, d);
      if (shape(ctx, q)) ctx.fill();
      continue;
    }
    // The face turned to the eye, then the top.
    const facing = side > 0 ? inner : inner;
    const out = [on(v, L, s0, facing, 0), on(v, L, s1, facing, 0), on(v, L, s1, facing, KERB_H), on(v, L, s0, facing, KERB_H)];
    ctx.fillStyle = side > 0 ? "#AE9A78" : "#77684F";
    if (shape(ctx, out)) ctx.fill();
    const end = [on(v, L, s0, inner, 0), on(v, L, s0, u, 0), on(v, L, s0, u, KERB_H), on(v, L, s0, inner, KERB_H)];
    ctx.fillStyle = "#8C7A5E";
    if (shape(ctx, end)) ctx.fill();
    const lo = Math.min(inner, u);
    if (out[0] && out[1] && out[2] && out[3] && offView(v, out as unknown as Quad)) continue;
    const q = [on(v, L, s0, lo, KERB_H), on(v, L, s0, lo + KERB_W, KERB_H), on(v, L, s1, lo, KERB_H), on(v, L, s1, lo + KERB_W, KERB_H)];
    if (q.some((z) => !z)) continue;
    if (!kit) {
      ctx.fillStyle = KERB[k & 3]!;
      if (shape(ctx, [q[0]!, q[1]!, q[3]!, q[2]!])) ctx.fill();
      continue;
    }
    const [sx, sy, sw, sh] = KIT.kerb;
    const part = sw / 4;
    // The kit's kerb lies on its side: along the road is across the picture.
    lay(ctx, q as unknown as Quad, () => {
      ctx.transform(0, 1, 1, 0, 0, 0);
      ctx.drawImage(kit, sx + part * (((k % 4) + 4) % 4) + 1.5, sy + 1.5, part - 3, sh - 3, 0, 0, 1, 1);
    });
  }
}
/** The kerb and the broken ground at an open end of the road: `near` the end that faces the eye. */
/** The road's cut end, stone and roots, facing the eye. */
function paintFront(v: Scene, L: VgLayout, s: number, hw: number): void {
  const { ctx } = v;
  const kit = vgImage("kit");
  const m = on(v, L, s, 0);
  if (!m) return;
  if (kit && m.d < 45) {
    panel(v, kit, KIT.front, (x, y) => on(v, L, s, (x * 2 - 1) * hw * 1.02, -0.62 * (1 - y)), 2);
    return;
  }
  ctx.fillStyle = fogged("#6C5D4F", m.d);
  if (shape(ctx, [on(v, L, s, -hw, 0), on(v, L, s, hw, 0), on(v, L, s, hw * 0.8, -0.4), on(v, L, s, 0, -0.58), on(v, L, s, -hw * 0.8, -0.4)])) ctx.fill();
}
function openEnd(v: Scene, L: VgLayout, end: number, hw: number, near: boolean): void {
  const { ctx } = v;
  // A hair past the end itself: at a high bridge the floor steps up there.
  const s = near ? end + 0.012 : end;
  const kit = vgImage("kit");
  const m = on(v, L, s, 0);
  if (!m) return;
  const n = Math.max(1, Math.round(hw * 2));
  const w = (2 * hw) / n;
  if (near) paintFront(v, L, s, hw);
  const s0 = near ? s : s - KERB_W;
  const s1 = near ? s + KERB_W : s;
  for (let i = 0; i < n; i++) {
    const a = -hw + i * w + 0.012;
    const b = a + w - 0.024;
    const q = [on(v, L, s0, a, KERB_H), on(v, L, s0, b, KERB_H), on(v, L, s1, b, KERB_H), on(v, L, s1, a, KERB_H)];
    ctx.fillStyle = fogged("#8C7A5E", m.d);
    if (shape(ctx, [on(v, L, s0, a, -0.06), on(v, L, s0, b, -0.06), q[1]!, q[0]!])) ctx.fill();
    if (kit && m.d < 13 && q.every(Boolean)) {
      const [sx, sy, sw, sh] = KIT.kerb;
      lay(ctx, [q[0]!, q[1]!, q[3]!, q[2]!], () => ctx.drawImage(kit, sx + (sw / 4) * (i & 3) + 1.5, sy + 1.5, sw / 4 - 3, sh - 3, 0, 0, 1, 1));
      continue;
    }
    ctx.fillStyle = fogged(KERB[(i + 1) & 3]!, m.d);
    if (shape(ctx, q)) ctx.fill();
  }
}

/** Grass standing along both edges, thick near the eye and thinning away. */
function tufts(v: Scene, L: VgLayout, p: VgPiece, a: number, b: number): void {
  const hw = sim(p.hw);
  const step = 0.26;
  for (let k = Math.ceil(b / step) - 1; k * step >= a; k--) {
    const h = Math.imul(k + 7, 2654435761) >>> 0;
    const s = (k + ((h >>> 8) & 255) / 255) * step;
    if (s < a + 0.12 || s > b - 0.12) continue;
    const w = vgPt(L, s, 0);
    const d = (w[0] - v.eye[0]) * v.fwd[0] + (w[1] - v.eye[1]) * v.fwd[1] + (w[2] - v.eye[2]) * v.fwd[2];
    if (d < 0.9 || d > (v.lite ? 9 : v.dpr > 1.4 ? 22 : 15) || ((d > (v.dpr > 1.4 ? 9 : 6) || v.lite) && k & 1) || (d > 15 && k & 2)) continue;
    const big = (d > 9 ? 1.5 : 1) * (0.15 + ((h >>> 16) & 255) / 1700);
    for (const e of [-1, 1]) {
      const off = ((h >>> (e > 0 ? 20 : 12)) & 15) / 15;
      if (p.strip !== e && (h >>> (e > 0 ? 3 : 5)) & 3) stand(v, "tuft", vgPt(L, s, e * (hw - 0.2 - off * 0.05), 0), big * 0.8, 0.06, !!(h & 1));
      stand(v, "tuft", vgPt(L, s + 0.1, e * (hw + 0.03 + off * 0.04), -0.2), big * 1.05, 0.06, !(h & 1));
    }
  }
}

/** The amber boost strip: exactly the band the sim fills a cell on. */
function paintStrip(v: Scene, L: VgLayout, p: VgPiece, c: readonly number[]): void {
  const { ctx } = v;
  const hw = sim(p.hw);
  const S = p.strip;
  const e0 = (hw * VG_STRIP_IN) / 100;
  const e1 = (hw * VG_STRIP_OUT) / 100;
  for (let k = c.length - 2; k >= 0; k--) {
    const q = [on(v, L, c[k]!, S * e0, 0.006), on(v, L, c[k]!, S * e1, 0.006), on(v, L, c[k + 1]!, S * e1, 0.006), on(v, L, c[k + 1]!, S * e0, 0.006)];
    if (!q[0]) continue;
    ctx.fillStyle = k & 1 ? "#FFA714" : "#FFAC1C";
    if (shape(ctx, q)) ctx.fill();
  }
  ctx.fillStyle = "#FFF1BE";
  const mid = (e0 + e1) / 2;
  const w = (e1 - e0) * 0.36;
  for (let x = Math.ceil(sim(p.s1) / 0.4) * 0.4; x < sim(p.s2) - 0.25; x += 0.4) {
    if (x < c[0]! || x > c[c.length - 1]!) continue;
    const m = on(v, L, x, S * mid);
    if (!m || m.d > 26) continue;
    const q = [[-w, 0], [0, 0.2], [w, 0], [w, 0.12], [0, 0.32], [-w, 0.12]].map(([u, s]) => on(v, L, x + s!, S * mid + u!, 0.01));
    if (shape(ctx, q)) ctx.fill();
  }
  for (const e of [e0, e1]) {
    for (let k = c.length - 2; k >= 0; k--) {
      const q = [on(v, L, c[k]!, S * e - 0.018, 0.02), on(v, L, c[k]!, S * e + 0.018, 0.02), on(v, L, c[k + 1]!, S * e + 0.018, 0.02), on(v, L, c[k + 1]!, S * e - 0.018, 0.02)];
      if (!q[0]) continue;
      ctx.fillStyle = fogged(BRONZE, q[0].d);
      if (shape(ctx, q)) ctx.fill();
    }
  }
}

export function paintDeck(v: Scene, i: number, a: number, b: number): void {
  const { ctx } = v;
  const deal = v.L.course;
  const p = deal.pieces[i]!;
  const L = vgPieceLayout(v.L, i);
  const hw = sim(p.hw);
  paintUnder(v, L, p, a, b);
  const c = cuts(v, L, a, b, v.lite ? 14 : v.dpr > 1.4 ? 8 : 15);
  const lawn = v.lean ? null : vgGround("lawn");
  const pave = v.lean ? null : vgGround("paving");
  const left = p.strip < 0 ? hw * 0.6 : hw - 0.25;
  const right = p.strip > 0 ? hw * 0.6 : hw - 0.25;
  // The near edge is the next strip's far edge, including where it clips.
  const edge = (s: number) => [on(v, L, s, -hw), on(v, L, s, hw), on(v, L, s, -left), on(v, L, s, right)];
  let row = edge(c[c.length - 1]!);
  for (let k = c.length - 2; k >= 0; k--) {
    const s0 = c[k]!;
    const s1 = c[k + 1]!;
    const far = row;
    row = edge(s0);
    const e = [row[0]!, row[1]!, far[0]!, far[1]!];
    if (e.some((q) => !q)) continue;
    const d = e[0]!.d;
    if (!v.lean && d < (v.dpr > 1.4 ? 16 : 9)) {
      // The turf shows only on the two margins.
      for (const [l, m] of [[-hw, -left + 0.03], [right - 0.03, hw]] as const) {
        const z = [on(v, L, s0, l), on(v, L, s0, m), on(v, L, s1, l), on(v, L, s1, m)];
        if (!z.some((q) => !q)) ground(v, z as unknown as Quad, lawn, LAWN, l + hw, s0, m - l, s1 - s0);
      }
    } else {
      ctx.fillStyle = fogged(LAWN, d);
      if (shape(ctx, [e[0]!, e[1]!, e[3]!, e[2]!])) ctx.fill();
    }
    const q = [row[2]!, row[3]!, far[2]!, far[3]!];
    if (q.some((z) => !z)) continue;
    // Far off, its slabs are under two pixels tall: their own colour, in the haze.
    if (v.lean || d > (v.lite ? 16 : v.dpr > 1.4 ? 34 : 22)) {
      ctx.fillStyle = fogged(FAR_PAVE, d);
      if (shape(ctx, [q[0]!, q[1]!, q[3]!, q[2]!])) ctx.fill();
      continue;
    }
    ground(v, q as unknown as Quad, pave, PAVE, 1 - left, s0, left + right, s1 - s0);
    if (d > 16) {
      ctx.fillStyle = `rgba(${HAZE},${clamp(hazeAt(d)).toFixed(3)})`;
      if (shape(ctx, [q[0]!, q[1]!, q[3]!, q[2]!])) ctx.fill();
    }
  }
  if (p.strip) paintStrip(v, L, p, c);
  const w = on(v, L, b, 0);
  if (w && w.d > 60) return;
  const low = Math.min(b, v.raised ?? b);
  if (low > a) {
    kerbs(v, L, a, low, -hw, -1);
    kerbs(v, L, a, low, hw, 1);
  }
  const next = vgNext(deal, i).map((j) => deal.pieces[j]!);
  if (b >= sim(p.s2) - 1e-6 && next.length === 1 && !solid(next[0]!)) openEnd(v, L, b, hw, false);
  // At a fork, the way onto the high bridge is a brass lip: the only place to leap from.
  for (const j of next.length > 1 && b >= sim(p.s2) - 1e-6 ? vgNext(deal, i) : []) {
    const n = deal.pieces[j]!;
    if (n.kind !== VG_GAP) continue;
    const M = vgPieceLayout(v.L, j);
    const wide = sim(n.hw);
    for (const [x0, x1, col] of [[0.34, 0, "#D79A3A"], [0.24, 0.17, "#8A5A2C"], [0.12, 0.05, "#8A5A2C"]] as const) {
      ctx.fillStyle = col;
      if (shape(ctx, [on(v, M, b - x0, -wide, 0.012), on(v, M, b - x0, wide, 0.012), on(v, M, b - x1, wide, 0.012), on(v, M, b - x1, -wide, 0.012)])) ctx.fill();
    }
  }
  if (!v.lean) tufts(v, L, p, a, b);
  const prev = deal.pieces.find((_, j) => vgNext(deal, j).includes(i));
  // Where the road widens, the wider part's own front shows either side of the narrower.
  if (prev && solid(prev) && hw > sim(prev.hw) + 0.2 && a <= sim(p.s1) + 1e-6) paintFront(v, L, a, hw);
  if (prev && !solid(prev) && a <= sim(p.s1) + 1e-6) {
    if (p.fl) paintWall(v, L, a, hw, sim(p.fl));
    openEnd(v, L, a, hw, true);
  }
}
/** A high bridge's front, down to the road it leaps from: below its top the ball meets stone. */
function paintWall(v: Scene, L: VgLayout, end: number, hw: number, up: number): void {
  const s = end + 0.012;
  const m = on(v, L, s, 0);
  if (!m) return;
  v.ctx.fillStyle = fogged("#A08C6C", m.d);
  if (shape(v.ctx, [on(v, L, s, -hw, 0), on(v, L, s, hw, 0), on(v, L, s, hw, -up), on(v, L, s, -hw, -up)])) v.ctx.fill();
}

function paintGlass(v: Scene, i: number, a: number, b: number): void {
  const { ctx } = v;
  const p = v.L.course.pieces[i]!;
  const L = vgPieceLayout(v.L, i);
  const hw = sim(p.hw);
  const c = cuts(v, L, a, b, 16);
  const len = sim(p.s2 - p.s1);
  const gap = len / Math.round(len / 0.8);
  for (let s = sim(p.s1) + 0.02; s <= sim(p.s2); s += gap) {
    if (s < a || s > b) continue;
    const q = [on(v, L, s - 0.03, -hw, -0.1), on(v, L, s - 0.03, hw, -0.1), on(v, L, s + 0.03, hw, -0.1), on(v, L, s + 0.03, -hw, -0.1)];
    if (!q[0]) continue;
    ctx.fillStyle = fogged("#7A5230", q[0].d);
    if (shape(ctx, q)) ctx.fill();
  }
  for (let k = c.length - 2; k >= 0; k--) {
    const q = [on(v, L, c[k]!, -hw), on(v, L, c[k]!, hw), on(v, L, c[k + 1]!, hw), on(v, L, c[k + 1]!, -hw)];
    if (!q[0]) continue;
    ctx.fillStyle = "rgba(206,240,240,0.3)";
    if (shape(ctx, q)) ctx.fill();
  }
  // Light lying across the panes.
  ctx.fillStyle = "rgba(255,255,255,0.26)";
  for (let s = Math.ceil(a / 1.6) * 1.6; s < b - 0.5; s += 1.6) {
    const q = [on(v, L, s, -hw * 0.9, 0.002), on(v, L, s + 0.5, hw * 0.9, 0.002), on(v, L, s + 0.72, hw * 0.9, 0.002), on(v, L, s + 0.22, -hw * 0.9, 0.002)];
    if (shape(ctx, q)) ctx.fill();
  }
  for (const e of [-1, 1])
    for (let k = c.length - 2; k >= 0; k--) {
      const at = (s: number, u: number, y: number) => on(v, L, s, e * u, y);
      const d = at(c[k]!, hw, 0)?.d;
      if (!d) continue;
      ctx.fillStyle = fogged("#6E4522", d);
      if (shape(ctx, [at(c[k]!, hw, -0.12), at(c[k + 1]!, hw, -0.12), at(c[k + 1]!, hw, 0.03), at(c[k]!, hw, 0.03)])) ctx.fill();
      ctx.fillStyle = fogged("#B87A3E", d);
      if (shape(ctx, [at(c[k]!, hw - 0.065, 0.03), at(c[k]!, hw, 0.03), at(c[k + 1]!, hw, 0.03), at(c[k + 1]!, hw - 0.065, 0.03)])) ctx.fill();
    }
}

function paintTiles(v: Scene, i: number, a: number, b: number): void {
  const { ctx, s: st } = v;
  const p = v.L.course.pieces[i]!;
  const L = vgPieceLayout(v.L, i);
  const hw = sim(p.hw);
  const kit = vgImage("kit");
  const n = p.rows.length;
  const w = (2 * hw) / VG_TILE_COLS;
  for (const u of [-hw * 0.62, hw * 0.62]) {
    const c = cuts(v, L, a, b, 30);
    for (let k = c.length - 2; k >= 0; k--) {
      const q = [on(v, L, c[k]!, u - 0.05, -0.18), on(v, L, c[k]!, u + 0.05, -0.18), on(v, L, c[k + 1]!, u + 0.05, -0.18), on(v, L, c[k + 1]!, u - 0.05, -0.18)];
      if (!q[0]) continue;
      ctx.fillStyle = fogged("#7A4E28", q[0].d);
      if (shape(ctx, q)) ctx.fill();
    }
  }
  for (let r = n - 1; r >= 0; r--) {
    const t1 = sim(p.s1 + r * p.rowLen);
    const t2 = r === n - 1 ? sim(p.s2) : sim(p.s1 + (r + 1) * p.rowLen);
    if (t2 < a || t1 > b || (v.gone !== undefined && t1 < v.gone - 0.01)) continue;
    const ahead = (t1 + t2) / 2 - v.at;
    const here = !st.route ? !p.route : p.route === st.route;
    for (let col = 0; col < VG_TILE_COLS; col++) {
      const bad = ((p.rows[r]! >> col) & 1) === 1;
      const h = Math.imul(r * 31 + col * 7 + i * 13 + 5, 2654435761) >>> 0;
      let drop = 0;
      if (here && bad && ahead < 1.3) drop = (1.3 - ahead) * 1.6;
      if (here && ahead < -1.1) drop = Math.max(drop, (-1.1 - ahead) * 0.9);
      drop = drop * drop * 0.9;
      if (drop > 9) continue;
      const tip = bad ? (((h >>> 8) & 255) / 255 - 0.5) * 0.05 : 0;
      const shake = here && bad && ahead >= 1.3 && ahead < 5.6 && !v.still ? 0.016 * Math.sin(st.tick * 0.57 + r * 1.7 + col * 2.3) : 0;
      const u0 = -hw + w * col + 0.012;
      const u1 = u0 + w - 0.024;
      const y = (x: number) => -drop + (x < 0.5 ? tip + shake : -tip - shake) - (bad ? 0.012 : 0);
      const at = (x: number, z: number) => on(v, L, lerp(t1 + 0.012, t2 - 0.012, z), lerp(u0, u1, x), y(x));
      const q = [at(0, 0), at(1, 0), at(1, 1), at(0, 1)];
      if (q.some((z) => !z)) continue;
      const d = q[0]!.d;
      // Its thickness, toward the eye.
      const foot = (x: number) => on(v, L, t1 + 0.012, lerp(u0, u1, x), y(x) - 0.15);
      ctx.fillStyle = fogged(bad ? "#5C2413" : "#8D8068", d);
      if (shape(ctx, [q[0]!, q[1]!, foot(1), foot(0)])) ctx.fill();
      if (kit && d < 34) {
        const name: VgKitPiece = bad ? (h & 1 ? "weak0" : "weak1") : "slab";
        const flip = !!(h & 2);
        panel(v, kit, KIT[name], (x, z) => at(flip ? 1 - x : x, z), clamp(Math.round(Math.abs(q[0]!.y - q[3]!.y) / (v.dpr > 1.4 ? 9 : 16)), 1, 16));
      } else {
        ctx.fillStyle = fogged(bad ? "#B4532E" : "#D8CDB2", d);
        if (shape(ctx, q)) ctx.fill();
      }
    }
  }
}

function paintMover(v: Scene, i: number, a: number, b: number): void {
  const { ctx, s: st } = v;
  const deal = v.L.course;
  const p = deal.pieces[i]!;
  const L = vgPieceLayout(v.L, i);
  const m = sim(vgMoverX(p, st.tick));
  const pw = sim(Math.floor((deal.rules.hw * VG_MOVER_PW) / 100));
  const s0 = sim(p.s1 + VG_MOVER_LEAD);
  const s1 = sim(p.s2 - VG_MOVER_LEAD);
  if (s1 < a || s0 > b) return;
  const R = sim(p.swing) + pw + 0.25;
  for (const s of [s1 - 0.3, s0 + 0.3]) {
    const l = on(v, L, s, -R, -0.42);
    const r = on(v, L, s, R, -0.42);
    if (!l || !r) continue;
    const t = Math.max(1, (0.07 * v.f) / l.d);
    for (const [col, k, dy] of [["#5A3416", 1, 0], ["#C98A4C", 0.35, -0.25]] as const) {
      ctx.strokeStyle = fogged(col, l.d);
      ctx.lineWidth = t * k;
      ctx.beginPath();
      ctx.moveTo(l.x, l.y + dy * t);
      ctx.lineTo(r.x, r.y + dy * t);
      ctx.stroke();
    }
    for (const e of [l, r]) {
      ctx.fillStyle = fogged("#8A5028", e.d);
      ctx.beginPath();
      ctx.arc(e.x, e.y, (0.085 * v.f) / e.d, 0, TAU);
      ctx.fill();
      ctx.fillStyle = "rgba(255,222,180,0.7)";
      ctx.beginPath();
      ctx.arc(e.x - (0.025 * v.f) / e.d, e.y - (0.03 * v.f) / e.d, (0.022 * v.f) / e.d, 0, TAU);
      ctx.fill();
    }
  }
  const at = (x: number, z: number, y = -0.04) => on(v, L, lerp(s0, s1, z), m + (x * 2 - 1) * pw, y);
  const q = [at(0, 0), at(1, 0), at(1, 1), at(0, 1)];
  if (q.some((z) => !z)) return;
  const d = q[0]!.d;
  ctx.fillStyle = fogged("#0E3A42", d);
  if (shape(ctx, [q[0]!, q[1]!, at(1, 0, -0.22), at(0, 0, -0.22)])) ctx.fill();
  const kit = vgImage("kit");
  if (kit) panel(v, kit, KIT.plat, at, clamp(Math.round(Math.abs(q[0]!.y - q[3]!.y) / (v.dpr > 1.4 ? 9 : 16)), 2, 12));
  else {
    ctx.fillStyle = fogged("#0F6F78", d);
    if (shape(ctx, q)) ctx.fill();
  }
  // Its two bars of light.
  for (const x of [0.1, 0.9]) {
    const b0 = at(x, 0.1);
    const b1 = at(x, 0.9);
    if (!b0 || !b1 || b0.d < 0.7) continue;
    ctx.lineCap = "round";
    for (const [k, col] of [[0.16, "rgba(79,226,255,0.35)"], [0.045, "#D9FBFF"]] as const) {
      ctx.strokeStyle = col;
      ctx.lineWidth = Math.min(48, Math.max(1, (k * v.f) / b0.d));
      ctx.beginPath();
      ctx.moveTo(b0.x, b0.y);
      ctx.lineTo(b1.x, b1.y);
      ctx.stroke();
    }
    ctx.lineCap = "butt";
  }
}

/** Where on the road an island that carries it has its piers, or null. */
export function pierAt(L: VgLayout, q: Isle): number | null {
  let best = -1;
  for (let s = 6; s < sim(L.course.gate); s += 0.5) {
    const w = vgPt(L, s, 0);
    if (Math.hypot(w[0] - q.w[0], w[1] - q.w[1]) < 0.4) best = s;
  }
  const p = best < 0 ? null : L.course.pieces.find((z) => !z.route && sim(z.s1) <= best && sim(z.s2) > best);
  return p && solid(p) ? best : null;
}
/** Piers under the road, down to the island that carries it. */
export function paintPiers(v: Scene, q: Isle): void {
  const { ctx, L } = v;
  // The rolling race's islands say where (vertigoRoll.renderer.ts).
  const best = L.isles && q.pier !== undefined ? q.pier : pierAt(L, q);
  if (best === null) return;
  for (const u of [-0.5, 0.5]) {
    const top = vgPt(L, best, u, -0.4);
    const a = see(v, top);
    const b = see(v, [top[0], top[1], q.w[2] + 0.2]);
    if (!a || !b || a.d > 70) continue;
    const w0 = (0.2 * v.f) / a.d;
    const w1 = (0.28 * v.f) / b.d;
    ctx.fillStyle = fogged("#8F8069", a.d);
    if (shape(ctx, [{ ...a, x: a.x - w0 }, { ...a, x: a.x + w0 }, { ...b, x: b.x + w1 }, { ...b, x: b.x - w1 }])) ctx.fill();
    ctx.fillStyle = fogged("#C4B492", a.d);
    if (shape(ctx, [{ ...a, x: a.x - w0 * 0.75 }, { ...a, x: a.x - w0 * 0.1 }, { ...b, x: b.x - w1 * 0.1 }, { ...b, x: b.x - w1 * 0.75 }])) ctx.fill();
  }
}

/* ================================ The gate ================================ */

/** The gate's picture covers this much of its own plane (course units: left, right, foot, top); the portcullis's likewise. */
const GATE = [-3.35, 3.35, -0.15, 4.75] as const;
const GRILLE = [-2.2, 2.2, -0.1, 3.5] as const;
export const LAMPS = Array.from({ length: 13 }, (_, i) => i + 1).filter((i) => i !== 7).map((i) => ({ u: 2.18 * Math.cos((Math.PI * i) / 14), y: 1.45 + 2.18 * Math.sin((Math.PI * i) / 14) }));

export interface GateAt {
  L: VgLayout;
  s: number;
  /** How far the gate itself hangs above its place, and the portcullis above its sill (null: not there). */
  lift: number;
  grille: number | null;
}
export function paintGate(v: Scene, g: GateAt): void {
  const { ctx } = v;
  const m = on(v, g.L, g.s, 0, 1.5);
  if (!m || m.d > 90) return;
  const at = (x: number, y: number) => on(v, g.L, g.s, x, y + g.lift);
  const face = (box: readonly [number, number, number, number], up: number) => (x: number, y: number) => at(lerp(box[0], box[1], x), lerp(box[2], box[3], y) + up);
  const rows = clamp(Math.round((v.f * 5) / m.d / 26), 2, 26);
  ctx.save();
  const iron = g.grille === null ? null : vgImage("grille");
  if (iron) panel(v, iron, [0, 0, iron.width, iron.height], face(GRILLE, g.grille!), rows);
  const stone = vgImage("gate");
  if (stone) panel(v, stone, [0, 0, stone.width, stone.height], face(GATE, 0), rows);
  else {
    ctx.strokeStyle = fogged("#B7A88F", m.d);
    ctx.lineWidth = Math.max(2, (0.62 * v.f) / m.d);
    ctx.beginPath();
    for (let k = 0; k <= 24; k++) {
      const a = (Math.PI * k) / 24;
      const q = at(-2.38 * Math.cos(a), 1.45 + 2.38 * Math.sin(a));
      if (q) ctx.lineTo(q.x, q.y);
    }
    ctx.stroke();
  }
  ctx.restore();
  lampLight(v, g);
}
/**
 * How much more of a light to lay when the 3D picture is under it. The layer is clear there, so light only covers what is
 * beneath by its own strength, where on the painted picture it adds to it.
 */
/** The solid things of this picture are the 3D scene's, and only the marks are drawn here. */
export const solidElsewhere = (): boolean => cast !== null;
export const overClear = (): number => (cast ? 2.2 : 1);
/** Its lamps are let into its near face; the painted gate is one flat picture. */
export const lampFace = (): number => (cast ? 0.5 : 0);
/** The light its lamps throw. */
function lampLight(v: Scene, g: GateAt): void {
  const { ctx } = v;
  const at = (x: number, y: number) => on(v, g.L, g.s - lampFace(), x, y + g.lift);
  const k = v.lamps;
  if (k <= 0.05) return;
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  for (const l of LAMPS) {
    const q = at(l.u, l.y);
    if (!q) continue;
    const r = (0.36 * v.f) / q.d;
    vgGlow(ctx, "255,214,130", q.x, q.y, r * (0.7 + k * 0.5), 0.5 * k);
    // Close to, each is a white light in its stone.
    if (cast && r > 7 && k > 0.4) {
      vgGlow(ctx, "255,226,150", q.x, q.y, r * 1.25, 0.8);
      for (const w of [1, 0.8]) vgGlow(ctx, "255,250,232", q.x, q.y, r * 0.6 * w, k > 1 ? 0.5 : 1);
    }
    if (k > 1) {
      vgGlow(ctx, cast ? "255,190,50" : "255,150,40", q.x, q.y, r * 1.5 * k, 0.75 * (k - 1));
      vgGlow(ctx, "255,244,214", q.x, q.y, r * 0.75, k - 1);
      // The whole stone it is let into burns, yellow to its edges.
      if (cast) {
        vgGlow(ctx, "255,214,82", q.x, q.y, r * 1.9 * k, 0.95 * (k - 1));
        vgGlow(ctx, "255,238,152", q.x, q.y, r * 1.2 * k, 0.9 * (k - 1));
      }
    }
  }
  ctx.restore();
}

/* ================================ The ball ================================ */

export function paintShadow(v: Scene, L: VgLayout, pose: VgBallPose, s: number, u: number, hw: number, cx: number): void {
  if (pose.shadow === null || (cast && castShade)) return;
  const { ctx } = v;
  const r = VG_BALL.r * (pose.size ?? 1);
  const k = clamp(pose.height / 0.8);
  // Where it touches, and the long shadow the low sun throws to its right and behind; both keep to the deck.
  const hold = (x: number) => clamp(x, cx - hw, cx + hw);
  const lift = pose.shadow + 0.006;
  const ring = (ds: number, du: number, a: number, b: number) => Array.from({ length: 24 }, (_, i) => on(v, L, s + ds + a * Math.sin((i / 24) * TAU), hold(u + du + b * Math.cos((i / 24) * TAU)), lift));
  const th = vgHeading(L, s);
  const reach = (pose.height + r) * 1.05;
  const du = reach * (1.03 * Math.cos(th) + 0.6 * Math.sin(th));
  const ds = -reach * (0.6 * Math.cos(th) - 1.03 * Math.sin(th));
  ctx.save();
  if (shape(ctx, ring(ds, du, r * 1.35, r * 1.75))) {
    ctx.clip();
    const a = r * 1.35;
    const b = r * 1.75;
    const q = [on(v, L, s + ds - a, u + du - b, lift), on(v, L, s + ds - a, u + du + b, lift), on(v, L, s + ds + a, u + du - b, lift), on(v, L, s + ds + a, u + du + b, lift)];
    if (q.every(Boolean)) lay(ctx, q as unknown as Quad, () => vgGlow(ctx, "24,20,24", 0.5, 0.5, 0.62, 0.86 * (1 - 0.45 * k)));
  }
  ctx.restore();
  ctx.fillStyle = `rgba(20,18,20,${(0.55 * (1 - 0.75 * k)).toFixed(3)})`;
  if (shape(ctx, ring(0, 0.02, r * (0.62 - 0.2 * k), r * (0.68 - 0.2 * k)))) ctx.fill();
}

/** The steel ball: its mirror, and the grooves, studs and caps that turn with it. `lit`: 0 to 1 of gold light on it. */
export function paintBall(v: Scene, pose: VgBallPose, lit: number, dark = 0): void {
  const { ctx } = v;
  const face = vgBallFace(v.cam.view, pose);
  const rim = face.rim.map((w) => see(v, w));
  if (!shape(ctx, rim)) return;
  const xs = rim.map((q) => q!.x);
  const ys = rim.map((q) => q!.y);
  const x0 = Math.min(...xs);
  const y0 = Math.min(...ys);
  const w = Math.max(...xs) - x0;
  const h = Math.max(...ys) - y0;
  const px = w / 2;
  if (cast) {
    cast.ball = { pose, alpha: ctx.globalAlpha };
    ctx.save();
    ctx.globalCompositeOperation = "destination-out";
    ctx.fillStyle = VG_STEEL;
    ctx.fill();
    ctx.clip();
    ctx.globalCompositeOperation = "lighter";
    if (lit > 0) vgGlow(ctx, "255,196,70", x0 + w / 2, y0 + h * 1.05, w * 0.75, Math.min(1, lit * 1.8));
    ctx.restore();
    return;
  }
  ctx.save();
  ctx.fillStyle = VG_STEEL;
  ctx.fill();
  ctx.clip();
  const kit = vgImage("kit");
  if (kit) {
    const [sx, sy, sw, sh] = KIT.ball;
    // It leans with the ball, so a bend shows in the mirror too.
    ctx.save();
    ctx.translate(x0 + w / 2, y0 + h / 2);
    ctx.rotate(pose.lean * 0.6);
    ctx.drawImage(kit, sx, sy, sw, sh, -w * 0.52, -h * 0.52, w * 1.04, h * 1.04);
    ctx.restore();
  } else {
    const g = ctx.createLinearGradient(0, y0, 0, y0 + h);
    for (const [t, c] of [[0, "#4F93D2"], [0.45, "#DCE8F2"], [0.56, "#7C8B72"], [1, "#6FA83E"]] as const) g.addColorStop(t, c);
    ctx.fillStyle = g;
    ctx.fillRect(x0, y0, w, h);
  }
  const line = (runs: readonly (readonly (readonly [number, number, number])[])[], width: number, col: string) => {
    ctx.strokeStyle = col;
    ctx.lineWidth = Math.max(0.6, width * px);
    ctx.beginPath();
    for (const pts of runs) {
      let pen = false;
      for (const q of pts) {
        const p = face.seen(...q) ? see(v, face.at(...q)) : null;
        if (p && pen) ctx.lineTo(p.x, p.y);
        else if (p) ctx.moveTo(p.x, p.y);
        pen = !!p;
      }
    }
    ctx.stroke();
  };
  const hoop = (lat: number) => Array.from({ length: 49 }, (_, k) => [Math.sin(lat), Math.cos(lat) * Math.cos((k / 48) * TAU), Math.cos(lat) * Math.sin((k / 48) * TAU)] as const);
  ctx.lineCap = "butt";
  // Its panels' joints run from the middle band out to the caps: they are what shows it turning.
  const joints = Array.from({ length: 12 }, (_, k) => {
    const t = (((k >> 1) + 0.5) / 6) * TAU;
    return Array.from({ length: 7 }, (_, j) => {
      const lat = (k & 1 ? 1 : -1) * lerp(0.1, 0.69, j / 6);
      return [Math.sin(lat), Math.cos(lat) * Math.cos(t), Math.cos(lat) * Math.sin(t)] as const;
    });
  });
  line(joints, 0.03, "rgba(22,26,34,0.62)");
  const bands = [hoop(-0.715), hoop(0.715)];
  line(bands, 0.075, "#1B1E26");
  line(bands, 0.036, lit > 0.1 ? "#FFE08A" : "#F2A32A");
  line([hoop(-0.078), hoop(0.078)], 0.052, "#14171E");
  for (let k = 0; k < 6; k++) {
    const t = (k / 6) * TAU;
    if (!face.seen(0, Math.cos(t), Math.sin(t))) continue;
    const dot = Array.from({ length: 10 }, (_, j) => {
      const a = (j / 10) * TAU;
      return see(v, face.at(0.055 * Math.cos(a), Math.cos(t + 0.062 * Math.sin(a)), Math.sin(t + 0.062 * Math.sin(a))));
    });
    ctx.fillStyle = "#E0A33A";
    if (shape(ctx, dot)) ctx.fill();
  }
  const shade = ctx.createRadialGradient(x0 + w * 0.42, y0 + h * 0.36, px * 0.2, x0 + w / 2, y0 + h / 2, px * 1.04);
  shade.addColorStop(0, "rgba(255,255,255,0.10)");
  shade.addColorStop(0.62, "rgba(10,14,22,0)");
  shade.addColorStop(1, "rgba(10,14,22,0.5)");
  ctx.fillStyle = shade;
  ctx.fillRect(x0, y0, w, h);
  if (dark > 0) {
    ctx.fillStyle = `rgba(6,9,16,${dark})`;
    ctx.fillRect(x0, y0, w, h);
  }
  if (lit > 0) {
    ctx.globalCompositeOperation = "lighter";
    vgGlow(ctx, "255,176,60", x0 + w / 2, y0 + h * 0.95, w * 0.8, lit * 0.8);
  }
  ctx.restore();
}

/** The amber wake of a boost on the road it has just crossed, and the sparks off its foot. */
function paintBoost(v: Scene, L: VgLayout, s: number, u: number, k: number): void {
  const { ctx } = v;
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  for (const e of [-1, 1])
    for (const [w, a] of [[0.14, 0.07], [0.11, 0.09], [0.08, 0.12], [0.055, 0.3], [0.03, 0.55]] as const) {
      const n = 12;
      for (let i = 0; i < n; i++) {
        const t0 = i / n;
        const t1 = (i + 1) / n;
        const at = (t: number, side: number) => on(v, L, s - 0.05 - t * 1.5, u + e * 0.195 + side * w * (1 - t * 0.75), 0.02);
        ctx.fillStyle = `rgba(255,${Math.round(150 + 40 * (1 - t0))},40,${(a * k * (1 - t0) ** 1.4 * Math.min(1, 0.08 + i * 0.24)).toFixed(3)})`;
        if (shape(ctx, [at(t0, -1), at(t0, 1), at(t1, 1), at(t1, -1)])) ctx.fill();
      }
    }
  const foot = on(v, L, s - 0.22, u, 0.05);
  if (foot) {
    vgGlow(ctx, "255,170,50", foot.x, foot.y, (1.05 * v.f) / foot.d, 0.85 * k, (0.72 * v.f) / foot.d);
    vgGlow(ctx, "255,222,130", foot.x, foot.y, (0.62 * v.f) / foot.d, 0.85 * k);
    vgGlow(ctx, "255,250,226", foot.x, foot.y, (0.34 * v.f) / foot.d, k);
    vgGlow(ctx, "255,255,246", foot.x, foot.y, (0.16 * v.f) / foot.d, k);
  }
  if (!v.still)
    for (let i = 0; i < 40; i++) {
      // Each spark lives 14 ticks and is thrown again from a new place.
      const born = Math.floor((v.s.tick + i * 3.7) / 14);
      const h = Math.imul(born * 97 + i * 131 + 17, 2654435761) >>> 0;
      const t = ((v.s.tick + i * 3.7) % 14) / 14;
      const side = ((h & 255) / 255 - 0.5) * 2;
      const rise = ((h >>> 8) & 255) / 255;
      const back = 0.1 + t * (0.5 + ((h >>> 16) & 255) / 300);
      const y = 0.04 + rise * 0.55 * Math.sin(t * 2.6);
      const a = on(v, L, s - back, u + side * (0.12 + t * 0.62), y);
      const b = on(v, L, s - back - 0.1, u + side * (0.12 + t * 0.7), y - 0.02);
      if (!a || !b) continue;
      ctx.strokeStyle = `rgba(255,${Math.round(238 - 70 * t)},150,${((1 - t) * k).toFixed(2)})`;
      ctx.lineWidth = Math.max(1, (0.017 * v.f) / a.d);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
  ctx.restore();
}

/** The cut stones that mark the fast line, at the sim's own size and place. */
function paintGuides(v: Scene, from: number, to: number): void {
  const { ctx, s: st } = v;
  if (cast) {
    cast.guides = st.gi;
    return;
  }
  const c = v.L.course;
  const r = sim(VG_GEM_R);
  for (let i = c.gems.length - 1; i >= st.gi; i--) {
    const g = c.gems[i]!;
    const s = sim(g.s);
    if (s < from || s > to) continue;
    const w = vgPt(vgStateLayout(v.L, g), s, sim(g.u), VG_HOVER + sim(g.h));
    const q = see(v, w);
    if (!q || q.d < 0.8) continue;
    const k = Math.max(1.4, (r * v.f) / q.d);
    const faces = [["#7FEBFF", -1, 0.1], ["#19B9DC", 0.1, 1]] as const;
    for (const [col, x0, x1] of faces) {
      ctx.fillStyle = fogged(col, q.d * 0.6);
      ctx.beginPath();
      ctx.moveTo(q.x, q.y - k * 1.5);
      ctx.lineTo(q.x + k * x1 * (x1 > 0.5 ? 1 : 0.9), q.y);
      ctx.lineTo(q.x, q.y + k * 1.5);
      ctx.lineTo(q.x + k * x0, q.y);
      ctx.closePath();
      ctx.fill();
    }
  }
}

/* ================================ The picture ================================ */

/**
 * One frame as the 3D view needs it (three/games/vertigoStone3d.ts): this painter draws only its light, its marks and its
 * figures, and says where the solid things stand and from where they are seen. The 3D canvas under it shows them.
 */
export interface StoneCast {
  scene: Scene | null;
  gate: GateAt | null;
  /** The stretch of course drawn, and which of its pieces. */
  from: number;
  to: number;
  shown: ((p: VgPiece) => boolean) | null;
  ball: { pose: VgBallPose; alpha: number } | null;
  /** The cut stones still ahead are drawn from this one on; null draws none. */
  guides: number | null;
}
let cast: StoneCast | null = null;
/** Whether its real shadow lies under the ball (a phone with a GPU). */
let castShade = false;
export function castStone(draw: () => void, shades: boolean): StoneCast {
  const list: StoneCast = (cast = { scene: null, gate: null, from: 0, to: 0, shown: null, ball: null, guides: null });
  castShade = shades;
  try {
    draw();
  } finally {
    cast = null;
  }
  return list;
}

/** The gate where the course has it. */
export const gateOf = (v: Scene): GateAt => ({ L: v.L, s: sim(v.L.course.gate), lift: 0, grille: null });

/** The world from the far end in: islands, decks, tiles, platforms and the gate, each behind what is nearer. */
export function paintWorld(v: Scene, gate: GateAt = gateOf(v), from = v.at - 5, to = v.at + 62, shown?: (p: VgPiece) => boolean): void {
  if (cast && v.low === v.H) {
    const list = cast;
    Object.assign(list, { scene: v, gate, from, to, shown: shown ?? null });
    lampLight(v, gate);
    // The strip under the stage is a canvas of its own: painted here as ever.
    cast = null;
    paintFoot(v, gate, shown);
    cast = list;
    return;
  }
  // The rolling race (vertigoRev 4) lays its own world: its roads at three heights, its slabs and their undersides.
  const own = (v.s as VgLaidState).world;
  if (own) {
    own(v as never, gate as never, from, to, shown);
    if (v.low === v.H) paintFoot(v, gate, shown);
    return;
  }
  if (v.low === v.H) paintBack(v);
  const c = v.L.course;
  const ahead = (w: V3) => (w[0] - v.eye[0]) * v.fwd[0] + (w[1] - v.eye[1]) * v.fwd[1];
  const items: { d: number; draw: () => void }[] = [];
  const reach = Math.max(from, v.L.s0);
  c.pieces.forEach((p, i) => {
    if (p.kind === VG_GAP || (shown && !shown(p)) || sim(p.s1) > to || sim(p.s2) < reach) return;
    const L = vgPieceLayout(v.L, i);
    const a = Math.max(sim(p.s1), reach);
    const b = Math.min(sim(p.s2), to);
    const w = vgPt(L, (a + b) / 2, 0);
    const draw = p.kind === VG_GLASS ? paintGlass : p.kind === VG_TILES ? paintTiles : p.kind === VG_MOVER ? paintMover : paintDeck;
    items.push({ d: ahead(w), draw: () => draw(v, i, a, b) });
  });
  for (const q of islesOf(v.L)) {
    const d = ahead(q.w);
    if (d < -q.R || d > 95) continue;
    const under = q.w[2] < v.eye[2] - 6;
    // One well below the road lies under everything near it.
    items.push({ d: d + (under ? 14 : 0), draw: () => {
      paintIsle(v, q);
      if (q.k === 0.8 && under) paintPiers(v, q);
    } });
  }
  const last = sim(c.pieces[c.pieces.length - 1]!.s1);
  for (const [s, R, lift, seed] of [[1.2, 3.9, -0.42, 3], [last + 6.5, 7, -0.62, 9]] as const) {
    if (s - R > to || s + R < reach - 4) continue;
    items.push({ d: ahead(vgPt(v.L, s, 0)) + R + 2, draw: () => paintMound(v, s, 0, R, lift, seed, true) });
  }
  items.push({ d: ahead(vgPt(gate.L, gate.s, 0)) - 0.4, draw: () => paintGate(v, gate) });
  items.sort((a, b) => b.d - a.d);
  for (const it of items) it.draw();
  if (v.low === v.H) paintFoot(v, gate, shown);
}
/** The strip under the stage on a phone with a home bar: the road and the valley run on through it. */
function paintFoot(v: Scene, gate: GateAt, shown?: (p: VgPiece) => boolean): void {
  // Under the 3D picture the strip is cut from that picture (three/games/actionFoot3d.ts).
  if (!v.ctx.canvas || cast) return;
  actionFoot(v.ctx, v.W, v.H, (ctx, low) => {
    ctx.fillStyle = "#5C7A62";
    ctx.fillRect(0, v.H, v.W, low - v.H);
    paintWorld({ ...v, ctx, low }, gate, v.at - 5, v.at + 3, shown);
    if (v.dpr > 1.4) vignette({ ...v, ctx, low });
  });
}

/** The boost cells: three small lights at the top right; the one being earned fills. */
export function paintCells(v: Scene, a = 1): void {
  const { ctx, W, s } = v;
  const fill = s.sp >= 0 && s.prog > 0 && s.prog < VG_CELL_TICKS ? s.prog / VG_CELL_TICKS : 0;
  ctx.save();
  ctx.globalAlpha = a;
  for (let i = 0; i < 3; i++) {
    const x = W - 74 + i * 20;
    const y = 18;
    const k = i < s.cells ? 1 : i === s.cells ? fill : 0;
    const path = () => {
      ctx.beginPath();
      ctx.moveTo(x + 4, y);
      ctx.lineTo(x + 16, y);
      ctx.lineTo(x + 12, y + 9);
      ctx.lineTo(x, y + 9);
      ctx.closePath();
    };
    path();
    ctx.fillStyle = "rgba(18,30,48,0.62)";
    ctx.fill();
    if (k > 0) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(x, y - 1, 16 * k, 12);
      ctx.clip();
      path();
      ctx.fillStyle = "#FFB020";
      ctx.fill();
      ctx.restore();
      const fresh = i === s.cells - 1 ? clamp(1 - (s.tick - s.cellTick) / 40) : 0;
      if (k === 1) vgGlow(ctx, "255,176,32", x + 8, y + 4.5, 13 + fresh * 14, 0.5 + fresh * 0.5);
    }
    path();
    ctx.strokeStyle = "rgba(255,255,255,0.55)";
    ctx.lineWidth = 0.9;
    ctx.stroke();
  }
  ctx.restore();
}

/** The ball's memory for a picture drawn with no view of its own (a reveal, a replay): one a canvas. */
const balls = new WeakMap<Ctx, VgBallMemory>();

/** The ball where the run has it: its shadow, its boost, itself, and the light it waits in after a fall. */
export function paintRun(v: Scene, memory: VgBallMemory | null): void {
  const { ctx, s, L } = v;
  let m = memory ?? balls.get(ctx) ?? null;
  if (!m) balls.set(ctx, (m = vgBallMemory()));
  vgNoteBall(m, L, s);
  const pose = vgBallPose(L, s, m, v.still);
  const M = vgStateLayout(L, s);
  const d = vgDartAt(s);
  const p = L.course.pieces[s.pi]!;
  const mover = p.kind === VG_MOVER;
  paintShadow(v, M, pose, d.s, d.u, mover ? sim(Math.floor((L.course.rules.hw * VG_MOVER_PW) / 100)) : sim(p.hw), mover ? sim(vgMoverX(p, s.tick)) : sim(p.cx ?? 0));
  if (s.phase === VG_BACK) {
    // Held on the checkpoint: a ring of light round it runs down until it rolls again.
    const left = clamp((s.fallTick + VG2.recover - s.tick) / (VG2.recover - 50));
    ctx.save();
    ctx.lineCap = "round";
    for (const [w, col] of [[0.09, "rgba(255,190,70,0.4)"], [0.035, "#FFE7A6"]] as const) {
      ctx.strokeStyle = col;
      const c = on(v, M, d.s, d.u);
      ctx.lineWidth = Math.max(1, (w * v.f) / (c?.d ?? 3));
      ctx.beginPath();
      for (let k = 0; k <= 40 * left; k++) {
        const a = (k / 40) * TAU;
        const q = on(v, M, d.s + 0.46 * Math.cos(a), d.u + 0.46 * Math.sin(a), 0.012);
        if (q) ctx.lineTo(q.x, q.y);
      }
      ctx.stroke();
    }
    ctx.restore();
  }
  const burn = s.phase === VG_RUN && s.boost > 0 ? Math.min(1, s.boost / 14) : 0;
  if (burn && !v.still) v.rush = 0.45 * burn;
  if (burn && pose.height < 0.02) paintBoost(v, M, d.s, d.u, burn);
  paintBall(v, pose, burn);
  if (burn && pose.height >= 0.02) {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const q = see(v, pose.centre);
    if (q) vgGlow(ctx, "255,170,50", q.x, q.y + (0.2 * v.f) / q.d, (0.55 * v.f) / q.d, 0.45 * burn);
    ctx.restore();
  }
}

/** A light fall-off to the corners, as the signed picture has. */
export function vignette(v: Scene, a = 0.24): void {
  const { ctx, W, H } = v;
  const g = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.5, W / 2, H / 2, Math.hypot(W, H) * 0.56);
  g.addColorStop(0, "rgba(8,14,20,0)");
  g.addColorStop(1, `rgba(8,14,20,${a})`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, v.low);
}

export function drawVertigoStone(ctx: Ctx, s: VgState, size: CanvasSize, memory: VgBallMemory | null): void {
  const v = sceneOf(ctx, s, size);
  paintWorld(v);
  paintGuides(v, v.at - 0.2, v.at + 46);
  paintRun(v, memory);
  if (v.dpr > 1.4 || cast) vignette(v);
  paintCells(v);
}

/** The play screen past the world: the sky above it and the valley below, in the picture's own colours. */
export function vgStoneScene(ctx: Ctx, view: ArenaSceneView): void {
  const g = ctx.createLinearGradient(0, view.top, 0, view.bottom);
  for (const [t, c] of [[0, "#3E86C6"], [0.42, "#B8CED8"], [0.5, "#9DB9A6"], [1, "#5E8246"]] as const) g.addColorStop(t, c);
  ctx.fillStyle = g;
  ctx.fillRect(view.left, view.top, view.right - view.left, view.bottom - view.top);
}
