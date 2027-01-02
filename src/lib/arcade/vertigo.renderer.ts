/**
 * Vertigo's drawing (display only; never writes the sim). The signed round-3 look (#752): the course hung above the
 * clouds at dusk, seen from the chase camera behind the Dart, drawn through the one camera (vertigoView.ts) the 3D view
 * uses, so the 2D renderer (the fallback: reduced motion, Battery saver, no WebGL) and the 3D view show the same course
 * in the same place.
 *
 * Two layers: the world (the sky and clouds, the course's pieces, the gems, the Dart and its trail; drawn here in 2D, or
 * by the 3D view over the same sky) and the overlay (the red mark where it went over, the pills, the juice words, the
 * start's ghost thumb and the finish), drawn over either.
 */
import type { ArcadeGame, ArcadeInputEvent, CanvasSize } from "./engine";
import { arcadeFx, type ArcadeFxSpec } from "./arcadeFx.renderer";
import { drawFinishPlaque, finishPlaqueAge, finishPlaqueLive } from "./finishPlaque.renderer";
import { reducedMotion } from "./art.renderer";
import {
  VG_BOOST_TICKS, VG_CELL_TICKS, VG_GEM_R, VG_FALL, VG_FINISH, VG_GAP, VG_GLASS, VG_LAUNCH, VG_LAUNCH_TICKS, VG_MOVER,
  VG_MOVER_LEAD, VG_MOVER_PW, VG_START, VG_TILES, VG_TILE_COLS, VG_U, vertigoGameFor, vertigoScore, VERTIGO_REV_RACE, VERTIGO_REV_ROLL, VG_BACK, vgAfterGap, vgDealOf, vgGot,
  vgLevelAt, vgLevelOf, vgMoverX, vgNext, vgReached, vgStep, type VgCourse, type VgPiece, type VgState,
} from "./vertigo";
import { roundEndNow, roundEndProgress } from "@/lib/roundEnd/moment";
import { drawVertigoFinish } from "./vertigoFinish.renderer";
import { drawVertigoStone } from "./vertigoStone.renderer";
import { VG_HOVER, vgCamera, vgDartAt, vgLayout, vgPieceLayout, vgPt, vgStateLayout, type VgLayout } from "./vertigoView";
import { VG_BALL, vgBallMemory, vgBallPanel, vgBallPose, vgNoteBall, type VgBallMemory } from "./vertigoBall";
import { vgRaceRun } from "./vertigoRaceLine";
import { VR_STILL } from "./vertigoRollStill.data";
import { VR_INPUT, vertigoRollGameFor, type VrState } from "./vertigoRoll";
import { drawVertigoRoll } from "./vertigoRoll.renderer";
import { vrNewView, type VrView } from "./vertigoRollView";
import type { CameraMatrices } from "@/lib/three/projection";

/* ================================ Look ================================ */

export const VG_BG = "#0E0A30";
/** The sky's top and the cloud sea's foot: the play screen's scene meets the world in these. */
export const VG_SKY_TOP = "#121226";
export const VG_FLOOR = "#1C1238";
const FONT = "'Archivo', system-ui, sans-serif";
const GOLD = "#FFD98A";
const GOLD_HOT = "#FFE9B8";
const CYAN = "#3FD8FF";
const AMBER = "#FFB547";
const RED = "#FF5A6E";
const INK = "#F3F1EC";
/** The ball: steel, its panels light and dark so its roll shows, and the hubs' rings. */
export const BALL_LIGHT = "#DDE5F6";
export const BALL_DARK = "#2F62A8";
export const BALL_RING = "#10182E";
const LEVEL_LABEL = ["Easy", "Normal", "Hard", "Expert"] as const;

/** The sky's gradient (the mockup's ramp in display colours): top of the sky down through the horizon's band. */
const SKY = [
  [0, "#121226"],
  [0.35, "#261C41"],
  [0.62, "#55265D"],
  [0.8, "#A43B6E"],
  [0.9, "#ED6B5A"],
  [0.94, "#FFA050"],
  [1, "#9E517B"],
] as const;
/** The warm haze everything fades into with distance (aerial perspective). */
const HAZE = [243, 148, 122] as const;

/** The deck's size (course units): its slab's depth, the edge strip's width. */
const DECK_TH = 0.3;

export interface VgView {
  /** The canvas size last drawn (CSS px). */
  size: CanvasSize;
  /** Display memory: the Dart's recent places (trail), keyed by tick. */
  trail: { t: number; s: number; u: number; lift: number; boost: boolean; route?: number }[];
  /** Display memory: the ball's way of travel and its last landing (vertigoBall.ts). */
  ball: VgBallMemory;
  /** The rolling race's camera, ball and line (vertigoRev 4). */
  roll: VrView;
}

/** The ball's memory for a picture drawn with no view (a reveal, a replay): one a canvas. */
const balls = new WeakMap<CanvasRenderingContext2D, VgBallMemory>();
function ballOn(ctx: CanvasRenderingContext2D): VgBallMemory {
  let m = balls.get(ctx);
  if (!m) balls.set(ctx, (m = vgBallMemory()));
  return m;
}

export function vgNewView(): VgView {
  return { size: { width: 390, height: 730 }, trail: [], ball: vgBallMemory(), roll: vrNewView() };
}

/** The live stage's view (display only), so the 3D view's overlay shows the same trail as the 2D renderer. */
let liveView: VgView | null = null;
export function vgSetLiveView(view: VgView | null): void {
  liveView = view;
}
export function vgLiveView(): VgView | null {
  return liveView;
}

/* ================================ Projection ================================ */

interface Pt {
  x: number;
  y: number;
  /** Distance from the camera (course units). */
  d: number;
}

/** A course point → screen px, or null behind the camera. */
function P(cam: CameraMatrices, L: VgLayout, s: number, u: number, lift = 0): Pt | null {
  return screenOf(cam, vgPt(L, s, u, lift));
}
/** A world point (vgPt's frame) → screen px, or null behind the camera. */
function screenOf(cam: CameraMatrices, w: readonly [number, number, number]): Pt | null {
  const sx = w[0];
  const sy = w[2];
  const sz = -w[1];
  const v = cam.view;
  const zc = v[2]! * sx + v[6]! * sy + v[10]! * sz + v[14]!;
  if (zc > -0.06) return null;
  const m = cam.viewProj;
  const x = m[0]! * sx + m[4]! * sy + m[8]! * sz + m[12]!;
  const y = m[1]! * sx + m[5]! * sy + m[9]! * sz + m[13]!;
  const ww = m[3]! * sx + m[7]! * sy + m[11]! * sz + m[15]!;
  return { x: ((x / ww + 1) / 2) * cam.width, y: ((1 - y / ww) / 2) * cam.height, d: -zc };
}

function poly(ctx: CanvasRenderingContext2D, pts: readonly (Pt | null)[]): boolean {
  if (pts.some((p) => !p)) return false;
  ctx.beginPath();
  ctx.moveTo(pts[0]!.x, pts[0]!.y);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i]!.x, pts[i]!.y);
  ctx.closePath();
  return true;
}

function seg(ctx: CanvasRenderingContext2D, a: Pt | null, b: Pt | null): void {
  if (!a || !b) return;
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
  ctx.stroke();
}

/** A colour faded into the haze by distance (course units). */
function hz(hex: string, d: number, alpha = 1): string {
  const n = parseInt(hex.slice(1), 16);
  const f = Math.min(0.8, Math.max(0, (d - 8) / 70));
  const r = Math.round(((n >> 16) & 255) * (1 - f) + HAZE[0] * f);
  const g = Math.round(((n >> 8) & 255) * (1 - f) + HAZE[1] * f);
  const b = Math.round((n & 255) * (1 - f) + HAZE[2] * f);
  return `rgba(${r},${g},${b},${alpha})`;
}

/* ================================ The sky ================================ */

function scatter(n: number, seed: number): { a: number; b: number; c: number }[] {
  let x = seed >>> 0;
  const r = () => ((x = (Math.imul(x ^ (x >>> 15), 2246822519) + 0x6d2b79f5) >>> 0) / 4294967296);
  return Array.from({ length: n }, () => ({ a: r(), b: r(), c: r() }));
}
const STARS = scatter(70, 0x5354);
const CLOUDS = scatter(60, 0x434c);

/** The dusk sky, the sun's glow, the stars and the sea of clouds below (the backdrop the 3D view uses too). */
export function drawVertigoSky(ctx: CanvasRenderingContext2D, cam: CameraMatrices, L: VgLayout, s: VgState, W: number, H: number): void {
  // The horizon: two far points ahead, either side, at the camera's own height.
  const d = vgDartAt(s);
  const ahead = d.s + 400;
  const e = vgPt(L, d.s, 0, 0)[2];
  const a = P(cam, L, ahead, -200, e + 0.9 - 9) ?? { x: 0, y: H * 0.3, d: 1 };
  const b = P(cam, L, ahead, 200, e + 0.9 - 9) ?? { x: W, y: H * 0.3, d: 1 };
  const ang = Math.atan2(b.y - a.y, b.x - a.x);
  const hy = a.y + ((W / 2 - a.x) * (b.y - a.y)) / Math.max(1, b.x - a.x);
  ctx.save();
  ctx.translate(W / 2, hy);
  ctx.rotate(ang);
  const R = Math.hypot(W, H) * 1.2;
  const sky = ctx.createLinearGradient(0, -H * 1.1, 0, 0);
  for (const [o, c] of SKY) sky.addColorStop(o, c);
  ctx.fillStyle = sky;
  ctx.fillRect(-R, -R * 2, 2 * R, R * 2);
  // The sea of cloud below the horizon: a warm band fading into deep violet.
  const sea = ctx.createLinearGradient(0, 0, 0, H * 0.9);
  sea.addColorStop(0, "#C9707F");
  sea.addColorStop(0.18, "#7A3A6E");
  sea.addColorStop(0.55, "#3A1F55");
  sea.addColorStop(1, "#1C1238");
  ctx.fillStyle = sea;
  // Deep enough for any pitch: looking down past the edge (the drop camera), the horizon sits far above the screen.
  ctx.fillRect(-R, 0, 2 * R, R * 6);
  // The low sun's glow and disc, a little right of ahead.
  const sx = W * 0.18;
  const glow = ctx.createRadialGradient(sx, -H * 0.02, 0, sx, -H * 0.02, W * 0.7);
  glow.addColorStop(0, "rgba(255,200,140,0.75)");
  glow.addColorStop(0.18, "rgba(255,140,70,0.35)");
  glow.addColorStop(1, "rgba(255,120,60,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(-R, -R, 2 * R, 2 * R);
  ctx.fillStyle = "#FFF0D0";
  ctx.beginPath();
  ctx.arc(sx, -H * 0.02, Math.max(6, W * 0.025), 0, Math.PI * 2);
  ctx.fill();
  // Stars high up.
  ctx.fillStyle = "rgba(240,235,255,0.8)";
  for (const st of STARS) {
    const x = (st.a - 0.5) * W * 1.6;
    const y = -H * (0.45 + st.b * 0.7);
    ctx.fillRect(x, y, st.c < 0.2 ? 2 : 1.2, st.c < 0.2 ? 2 : 1.2);
  }
  ctx.restore();
  // Cloud islands below the course (world-placed, seeded; display only).
  ctx.save();
  for (let i = 0; i < CLOUDS.length; i++) {
    const c = CLOUDS[i]!;
    const cs = Math.floor(d.s / 6) * 6 + (i % 20) * 3 - 6 + c.a * 3;
    const cu = (c.b - 0.5) * 40;
    const p = P(cam, L, cs, cu, -6 - c.c * 4);
    if (!p || p.d > 80) continue;
    const r = (3 + c.c * 5) * (H / 1.4 / p.d);
    const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
    const f = Math.min(1, p.d / 60);
    g.addColorStop(0, `rgba(${Math.round(240 - 60 * f)},${Math.round(160 - 30 * f)},${Math.round(150 + 10 * f)},0.55)`);
    g.addColorStop(1, "rgba(200,120,150,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, r, r * 0.42, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/* ================================ The course ================================ */

const sim = (n: number) => n / VG_U;

/** Masts with red beacons beside the course, every 13 units. */
function drawMast(ctx: CanvasRenderingContext2D, cam: CameraMatrices, L: VgLayout, sp: number): void {
  const side = Math.round(sp / 13) % 2 ? 1 : -1;
  if (L.course.routes?.some((r) => sp * VG_U > r.s1 - 6 * VG_U && sp * VG_U < r.s2 + 6 * VG_U)) return;
  const p = pieceAt(L.course, sp * VG_U);
  const u = side * (Math.max(sim(p.hw), 0.8) + 2.2);
  const a = P(cam, L, sp, u, -9);
  const b = P(cam, L, sp, u, 3.6);
  if (!a || !b) return;
  ctx.strokeStyle = hz("#1A1830", b.d);
  ctx.lineWidth = Math.max(1, 40 / b.d);
  seg(ctx, a, b);
  ctx.strokeStyle = hz("#7A74A0", b.d, 0.5);
  ctx.lineWidth = Math.max(0.5, 3 / b.d);
  for (const ds of [-2.2, 2.2]) seg(ctx, b, P(cam, L, sp + ds, (side * p.hw) / VG_U, 0));
  ctx.fillStyle = "#FF2A44";
  ctx.beginPath();
  ctx.arc(b.x, b.y - 30 / b.d, Math.max(1.5, 22 / b.d), 0, Math.PI * 2);
  ctx.fill();
}

function pieceAt(c: VgCourse, s: number): VgPiece {
  for (let i = 0; i < c.pieces.length; i++) if (c.pieces[i]!.s2 > s && !c.pieces[i]!.route) return c.pieces[i]!;
  return c.pieces[c.pieces.length - 1]!;
}

/** One slice of a deck-like piece between two distances: its side band, top and lit edges. */
function slab(ctx: CanvasRenderingContext2D, cam: CameraMatrices, L: VgLayout, a: number, b: number, hw: number, top: string, edge: string, th: number, glass: boolean): void {
  const tl0 = P(cam, L, a, -hw);
  const tr0 = P(cam, L, a, hw);
  const tl1 = P(cam, L, b, -hw);
  const tr1 = P(cam, L, b, hw);
  if (!tl0 || !tr0 || !tl1 || !tr1) return;
  const d = (tl0.d + tr1.d) / 2;
  if (!glass) {
    // The sides (dark brushed metal), then the violet under-glow.
    ctx.fillStyle = hz("#0B0E24", d);
    for (const sd of [-1, 1]) {
      if (poly(ctx, [P(cam, L, a, sd * hw), P(cam, L, b, sd * hw), P(cam, L, b, sd * hw * 0.94, -th * 0.45), P(cam, L, a, sd * hw * 0.94, -th * 0.45)])) ctx.fill();
    }
    ctx.strokeStyle = hz("#8A4DFF", d, 0.7);
    ctx.lineWidth = Math.max(1, 12 / d);
    for (const sd of [-1, 1]) seg(ctx, P(cam, L, a, sd * hw * 0.55, -th), P(cam, L, b, sd * hw * 0.55, -th));
  }
  ctx.fillStyle = glass ? hz("#7FE3FF", d, 0.22) : hz(top, d);
  if (poly(ctx, [tl0, tr0, tr1, tl1])) ctx.fill();
  if (!glass) {
    // A faint panel seam across.
    ctx.strokeStyle = hz("#3A56C8", d, 0.35);
    ctx.lineWidth = Math.max(0.5, 3 / d);
    seg(ctx, tl0, tr0);
  }
  ctx.strokeStyle = hz(edge, d);
  ctx.lineWidth = Math.max(1, (glass ? 9 : 14) / d);
  seg(ctx, tl0, tl1);
  seg(ctx, tr0, tr1);
}

/** The deck's lit panel seams: brick rows every half unit, staggered (the mockup's deck panels). */
function bricks(ctx: CanvasRenderingContext2D, cam: CameraMatrices, L: VgLayout, a: number, b: number, hw: number, dartS: number, gold: boolean): void {
  const step = 0.5;
  for (let r = Math.ceil(a / step); r * step < b; r++) {
    const x0 = r * step;
    const x1 = Math.min(b, x0 + step);
    const d0 = P(cam, L, x0, 0);
    if (!d0 || x0 - dartS > 30) continue;
    const col = gold ? "rgba(255,217,138," : "rgba(170,225,255,";
    const alpha = Math.max(0.12, 0.7 - d0.d * 0.02);
    ctx.strokeStyle = `${col}${alpha.toFixed(2)})`;
    ctx.lineWidth = Math.max(0.6, 5 / d0.d);
    seg(ctx, P(cam, L, x0, -hw), P(cam, L, x0, hw));
    const n = Math.max(2, Math.round(hw / 0.45) * 2);
    for (let k = 1; k < n; k++) {
      if ((k + r) % 2) continue;
      const uu = -hw + (2 * hw * k) / n;
      seg(ctx, P(cam, L, x0, uu), P(cam, L, x1, uu));
    }
  }
}

function drawPiece(ctx: CanvasRenderingContext2D, cam: CameraMatrices, main: VgLayout, st: VgState, i: number, from: number, to: number): void {
  const c = main.course;
  const L = vgPieceLayout(main, i);
  const p = c.pieces[i]!;
  const a0 = Math.max(sim(p.s1), from);
  const b0 = Math.min(sim(p.s2), to);
  if (b0 <= a0) return;
  const hw = sim(p.hw);
  const won = st.ended === 1;
  const dartS = vgDartAt(st).s;
  // Far slices first (painter's order), slices longer with distance.
  const cuts: number[] = [];
  for (let x = a0; x < b0; ) {
    cuts.push(x);
    x += Math.min(2, 0.25 + Math.max(0, x - dartS) * 0.04);
  }
  cuts.push(b0);
  if (p.kind === VG_GAP) return;
  if (p.kind === VG_MOVER) {
    const m = sim(vgMoverX(p, st.tick));
    const pw = sim(Math.floor((c.rules.hw * VG_MOVER_PW) / 100));
    const pa = Math.max(sim(p.s1 + VG_MOVER_LEAD), from);
    const pb = Math.min(sim(p.s2 - VG_MOVER_LEAD), to);
    // The slide rails at each end, then the teal platform where it is now.
    ctx.strokeStyle = AMBER;
    for (const sv of [sim(p.s1) + 0.05, sim(p.s2) - 0.05]) {
      const q0 = P(cam, L, sv, -sim(c.rules.hw) * 1.25, -0.28);
      const q1 = P(cam, L, sv, sim(c.rules.hw) * 1.25, -0.28);
      if (q0 && q1) {
        ctx.lineWidth = Math.max(1, 10 / q0.d);
        seg(ctx, q0, q1);
      }
    }
    if (pb > pa) {
      for (let k = cuts.length - 2; k >= 0; k--) {
        const x0 = Math.max(cuts[k]!, pa);
        const x1 = Math.min(cuts[k + 1]!, pb);
        if (x1 <= x0) continue;
        const q = [P(cam, L, x0, m - pw, -0.04), P(cam, L, x0, m + pw, -0.04), P(cam, L, x1, m + pw, -0.04), P(cam, L, x1, m - pw, -0.04)];
        if (!q[0]) continue;
        ctx.fillStyle = hz("#2E8FA0", q[0].d);
        if (poly(ctx, q)) ctx.fill();
        ctx.strokeStyle = hz("#5BFFD0", q[0].d);
        ctx.lineWidth = Math.max(1, 12 / q[0].d);
        seg(ctx, q[0], q[3]!);
        seg(ctx, q[1]!, q[2]!);
      }
    }
    return;
  }
  if (p.kind === VG_TILES) {
    const n = p.rows.length;
    for (let r = n - 1; r >= 0; r--) {
      const t1 = sim(p.s1 + r * p.rowLen);
      const t2 = r === n - 1 ? sim(p.s2) : sim(p.s1 + (r + 1) * p.rowLen);
      if (t2 < from || t1 > to) continue;
      const mid = (t1 + t2) / 2;
      const ahead = mid - dartS;
      for (let col = 0; col < VG_TILE_COLS; col++) {
        const weak = ((p.rows[r]! >> col) & 1) === 1;
        let drop = 0;
        if (weak && ahead < 1.3) drop = (1.3 - ahead) * 1.6;
        if (ahead < -1.1) drop = Math.max(drop, (-1.1 - ahead) * 0.9);
        drop = drop * drop * 0.9;
        if (drop > 9) continue;
        const wob = weak && ahead >= 1.3 && ahead < 5.6 && !reducedMotion() ? 0.02 * Math.sin(st.tick * 0.57 + r * 1.7 + col * 2.3) : 0;
        const u0 = -hw + (2 * hw * col) / VG_TILE_COLS + 0.035;
        const u1 = -hw + (2 * hw * (col + 1)) / VG_TILE_COLS - 0.035;
        const q = [P(cam, L, t1 + 0.035, u0, wob - drop), P(cam, L, t1 + 0.035, u1, -wob - drop), P(cam, L, t2 - 0.035, u1, -wob - drop), P(cam, L, t2 - 0.035, u0, wob - drop)];
        if (!q[0]) continue;
        const lit = weak && (ahead < 5.6 || drop > 0);
        ctx.fillStyle = hz(lit ? "#5A1A2A" : "#3A4AA0", q[0].d);
        if (!poly(ctx, q)) continue;
        ctx.fill();
        ctx.strokeStyle = hz(lit ? AMBER : "#2A3A8A", q[0].d);
        ctx.lineWidth = Math.max(0.8, (lit ? 8 : 4) / q[0].d);
        ctx.stroke();
      }
    }
    // The slim rail each side so the tiles read as one course.
    ctx.strokeStyle = CYAN;
    for (const sd of [-1, 1]) {
      const q0 = P(cam, L, a0, sd * hw, 0.02);
      const q1 = P(cam, L, b0, sd * hw, 0.02);
      if (q0 && q1) {
        ctx.lineWidth = Math.max(1, 8 / q0.d);
        seg(ctx, q0, q1);
      }
    }
    return;
  }
  const glass = p.kind === VG_GLASS;
  const top = p.kind === VG_START ? "#2A2A4E" : p.kind === VG_FINISH ? (won ? "#8A5A1A" : "#4E3A20") : "#211F33";
  const edge = p.kind === VG_FINISH ? GOLD : glass ? "#BFF6FF" : st.ended === 2 && i === st.pi ? CYAN : CYAN;
  const th = p.kind === VG_START || p.kind === VG_FINISH ? 0.42 : DECK_TH;
  for (let k = cuts.length - 2; k >= 0; k--) slab(ctx, cam, L, cuts[k]!, cuts[k + 1]!, hw, top, edge, th, glass);
  if (!glass) bricks(ctx, cam, L, a0, b0, hw, dartS, p.kind === VG_FINISH && won);
  // The edge boost strip: an amber band with chevrons, ridden to fill a cell.
  if (p.strip) {
    const sd = p.strip;
    for (let k = cuts.length - 2; k >= 0; k--) {
      const q = [P(cam, L, cuts[k]!, sd * hw * 0.66, 0.004), P(cam, L, cuts[k]!, sd * hw * 0.9, 0.004), P(cam, L, cuts[k + 1]!, sd * hw * 0.9, 0.004), P(cam, L, cuts[k + 1]!, sd * hw * 0.66, 0.004)];
      if (!q[0]) continue;
      ctx.fillStyle = hz("#C25A10", q[0].d, 0.9);
      if (poly(ctx, q)) ctx.fill();
    }
    ctx.strokeStyle = "#FFC060";
    for (let x = sim(p.s1) + 0.2; x < sim(p.s2) - 0.25; x += 0.5) {
      if (x < from || x > to) continue;
      const q0 = P(cam, L, x, sd * hw * 0.68, 0.012);
      const q1 = P(cam, L, x + 0.2, sd * hw * 0.78, 0.012);
      const q2 = P(cam, L, x, sd * hw * 0.88, 0.012);
      if (!q0 || !q1 || !q2) continue;
      ctx.lineWidth = Math.max(1, 9 / q1.d);
      ctx.beginPath();
      ctx.moveTo(q0.x, q0.y);
      ctx.lineTo(q1.x, q1.y);
      ctx.lineTo(q2.x, q2.y);
      ctx.stroke();
    }
  }
  // A hazard edge before a gap or a platform; a white lip after one.
  for (const j of vgNext(c, i)) {
    const nx = c.pieces[j]!;
    if (!((nx.kind === VG_GAP || nx.kind === VG_MOVER) && sim(p.s2) <= to)) continue;
    // At a split only the high bridge's side of the edge is a take-off.
    const at = nx.route ? vgPieceLayout(main, j) : L;
    const w = nx.route ? sim(nx.hw) : hw;
    for (let k = 0; k < 10; k += 2) {
      const u0 = -w + (2 * w * k) / 10;
      const u1 = -w + (2 * w * (k + 1)) / 10;
      const q = [P(cam, at, sim(p.s2) - 0.32, u0, 0.006), P(cam, at, sim(p.s2) - 0.32, u1, 0.006), P(cam, at, sim(p.s2), u1, 0.006), P(cam, at, sim(p.s2), u0, 0.006)];
      ctx.fillStyle = AMBER;
      if (poly(ctx, q)) ctx.fill();
    }
  }
  // A split: the line between its two routes (the sim's own divide, straight ahead of the shared course's middle).
  if (vgNext(c, i).length > 1) {
    ctx.strokeStyle = "#FFF6E8";
    for (let x = Math.max(a0, b0 - 3); x < b0 - 0.05; x += 0.6) {
      const q0 = P(cam, main, x, 0, 0.01);
      const q1 = P(cam, main, Math.min(b0, x + 0.38), 0, 0.01);
      if (q0) ctx.lineWidth = Math.max(1, 12 / q0.d);
      seg(ctx, q0, q1);
    }
  }
  // A high bridge's front: a wall down to the take-off's height (below its top the Dart flies into it).
  if (p.fl && sim(p.s1) >= from) {
    const up = sim(p.fl);
    const x = sim(p.s1) + 0.001;
    const q = [P(cam, L, x, -hw, 0), P(cam, L, x, hw, 0), P(cam, L, x, hw, -up), P(cam, L, x, -hw, -up)];
    if (q[0]) {
      ctx.fillStyle = hz("#5A1A2A", q[0].d);
      ctx.strokeStyle = hz(AMBER, q[0].d);
      ctx.lineWidth = Math.max(1, 8 / q[0].d);
      if (poly(ctx, q)) {
        ctx.fill();
        ctx.stroke();
      }
    }
  }
  if (vgAfterGap(c, i) && sim(p.s1) >= from) {
    ctx.strokeStyle = "#FFF6E8";
    const q0 = P(cam, L, sim(p.s1) + 0.03, -hw, 0.008);
    const q1 = P(cam, L, sim(p.s1) + 0.03, hw, 0.008);
    if (q0 && q1) {
      ctx.lineWidth = Math.max(1, 10 / q0.d);
      seg(ctx, q0, q1);
    }
  }
  if (p.kind === VG_START) {
    // The launch pad: two lit rings and the start line.
    for (const [rr, col] of [[0.62, CYAN], [0.86, GOLD]] as const) {
      const pts: (Pt | null)[] = [];
      for (let k = 0; k <= 32; k++) {
        const ang = (k / 32) * Math.PI * 2;
        pts.push(P(cam, L, sim(c.s0) + rr * Math.sin(ang), rr * Math.cos(ang), 0.01));
      }
      if (pts.every(Boolean)) {
        ctx.strokeStyle = col;
        ctx.lineWidth = Math.max(1, 10 / pts[0]!.d);
        ctx.beginPath();
        pts.forEach((q, j) => (j ? ctx.lineTo(q!.x, q!.y) : ctx.moveTo(q!.x, q!.y)));
        ctx.stroke();
      }
    }
  }
  if (p.kind === VG_FINISH) drawGate(ctx, cam, L, st, p);
}

function drawGate(ctx: CanvasRenderingContext2D, cam: CameraMatrices, L: VgLayout, st: VgState, p: VgPiece): void {
  const da = sim(L.course.gate);
  const hwA = sim(p.hw) + 0.15;
  const won = st.ended === 1;
  // The checker line.
  for (let k = 0; k < 16; k += 2) {
    const u0 = -sim(p.hw) + (2 * sim(p.hw) * k) / 16;
    const u1 = -sim(p.hw) + (2 * sim(p.hw) * (k + 1)) / 16;
    ctx.fillStyle = "#FFF6E8";
    if (poly(ctx, [P(cam, L, da - 0.14, u0, 0.006), P(cam, L, da - 0.14, u1, 0.006), P(cam, L, da + 0.14, u1, 0.006), P(cam, L, da + 0.14, u0, 0.006)])) ctx.fill();
  }
  // Landing lights along the finish deck.
  for (let x = sim(p.s1) - 3; x < sim(p.s2) - 0.4; x += 0.55) {
    const q = pieceAt(L.course, x * VG_U);
    if (q.kind === VG_GAP || q.kind === VG_MOVER) continue;
    for (const sd of [-1, 1]) {
      const b = P(cam, L, x, sd * (sim(q.hw) - 0.14), 0.04);
      if (!b) continue;
      ctx.fillStyle = won ? GOLD_HOT : "#FFF6E8";
      ctx.beginPath();
      ctx.arc(b.x, b.y, Math.max(1, (won ? 0.05 : 0.035) * (cam.height / 1.4) / b.d), 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // The posts and the arch of lit gold.
  const arch: (Pt | null)[] = [];
  for (let k = 0; k <= 24; k++) {
    const ang = (Math.PI * k) / 24;
    arch.push(P(cam, L, da, -hwA * Math.cos(ang), 2 + 0.9 * Math.sin(ang)));
  }
  const l0 = P(cam, L, da, -hwA, -0.4);
  const r0 = P(cam, L, da, hwA, -0.4);
  if (!l0 || !r0 || arch.some((q) => !q)) return;
  ctx.save();
  if (won) {
    ctx.shadowColor = "rgba(255,190,90,0.9)";
    ctx.shadowBlur = 18;
  }
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = Math.max(2, 26 / l0.d);
  ctx.lineCap = "round";
  seg(ctx, l0, arch[24]!);
  seg(ctx, r0, arch[0]!);
  ctx.beginPath();
  arch.forEach((q, j) => (j ? ctx.lineTo(q!.x, q!.y) : ctx.moveTo(q!.x, q!.y)));
  ctx.stroke();
  ctx.restore();
}

function drawGems(ctx: CanvasRenderingContext2D, cam: CameraMatrices, L: VgLayout, st: VgState, from: number, to: number): void {
  const c = L.course;
  for (let i = c.gems.length - 1; i >= 0; i--) {
    const g = c.gems[i]!;
    const gs = sim(g.s);
    if (gs < from || gs > to) continue;
    // Passed gems are gone (taken ones burst in the overlay; missed ones were flown by).
    if (i < st.gi) continue;
    // At the sim's own place (no bob: what is drawn is what is taken).
    const q = P(cam, vgStateLayout(L, g), gs, sim(g.u), VG_HOVER + sim(g.h));
    if (!q) continue;
    // Its half width is the sim's pickup radius (VG_GEM_R): what is drawn is what is taken.
    const r = Math.max(2, (sim(VG_GEM_R) * cam.height) / 1.4 / q.d);
    ctx.fillStyle = hz("#5FE4FF", q.d);
    ctx.strokeStyle = "#E6FCFF";
    ctx.lineWidth = Math.max(0.8, r * 0.18);
    ctx.beginPath();
    ctx.moveTo(q.x, q.y - r * 1.25);
    ctx.lineTo(q.x + r, q.y);
    ctx.lineTo(q.x, q.y + r * 1.25);
    ctx.lineTo(q.x - r, q.y);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
}

/** The ball's trail, its shadow on the deck, and the ball as it has rolled (vertigoBall.ts). */
function drawBall(ctx: CanvasRenderingContext2D, cam: CameraMatrices, main: VgLayout, st: VgState, view: VgView | null): void {
  const L = vgStateLayout(main, st);
  const d = vgDartAt(st);
  const boost = st.boost > 0;
  // The trail: the view's memory of recent places, or a straight run behind when there is none.
  const pts: { s: number; u: number; lift: number; route?: number | undefined }[] = [];
  const mem = view?.trail ?? [];
  if (mem.length > 1) for (const m of mem) pts.push(m);
  else for (let k = 12; k >= 0; k--) pts.push({ s: d.s - (k / 12) * (boost ? 4.6 : 2.8), u: d.u, lift: d.lift, route: st.route });
  if (st.phase !== VG_LAUNCH && st.phase !== VG_BACK && pts.length > 1) {
    const scr = pts.map((m) => P(cam, vgStateLayout(main, m), m.s, m.u, m.lift + 0.02));
    ctx.save();
    ctx.lineCap = "round";
    for (const [w, col] of [[0.2, boost ? "rgba(255,140,40,0.45)" : "rgba(20,160,255,0.42)"], [0.05, boost ? "#FFD08A" : "#CFF6FF"]] as const) {
      for (let k = 1; k < scr.length; k++) {
        const a = scr[k - 1];
        const b = scr[k];
        if (!a || !b) continue;
        ctx.strokeStyle = col;
        ctx.globalAlpha = k / scr.length;
        ctx.lineWidth = Math.max(1, (w * cam.height) / 1.4 / b.d) * (0.3 + (0.7 * k) / scr.length);
        seg(ctx, a, b);
      }
    }
    ctx.restore();
  }
  const mem2 = view?.ball ?? ballOn(ctx);
  vgNoteBall(mem2, main, st);
  const pose = vgBallPose(main, st, mem2, reducedMotion());
  const r = VG_BALL.r;
  // The shadow stays on the deck, smaller and fainter the higher the ball is.
  if (pose.shadow !== null) {
    const k = Math.min(1, pose.height / 0.8);
    const w = r * (0.96 - 0.3 * k);
    const ring = Array.from({ length: 24 }, (_, i) => P(cam, L, d.s + w * Math.sin((i / 24) * Math.PI * 2), d.u + w * Math.cos((i / 24) * Math.PI * 2), pose.shadow! + 0.006));
    ctx.fillStyle = `rgba(4,3,16,${(0.62 - 0.27 * k).toFixed(3)})`;
    if (poly(ctx, ring)) ctx.fill();
  }
  // A point of the ball: out from its centre along its own axes, squashed along the world's up.
  const at = (x: number, y: number, z: number): [number, number, number] => {
    const { axle: a, ahead: f, up: u, centre: c, squash } = pose;
    return [c[0] + r * (a[0] * x + f[0] * y + u[0] * z), c[1] + r * (a[1] * x + f[1] * y + u[1] * z), c[2] + r * squash * (a[2] * x + f[2] * y + u[2] * z)];
  };
  const c0 = screenOf(cam, pose.centre);
  if (!c0) return;
  // Its outline: the circle square to the line of sight (cos: how far round the near side the eye sees).
  const v = cam.view;
  const from = [0, 1, 2].map((k) => -(v[4 * k]! * v[12]! + v[4 * k + 1]! * v[13]! + v[4 * k + 2]! * v[14]!));
  const eye = [from[0]! - pose.centre[0], -from[2]! - pose.centre[1], (from[1]! - pose.centre[2]) / pose.squash];
  const far = Math.hypot(eye[0]!, eye[1]!, eye[2]!);
  const e = eye.map((v) => v / far);
  const rim = r / far;
  const flat = Math.hypot(e[0]!, e[1]!) || 1;
  const side = [e[1]! / flat, -e[0]! / flat, 0];
  const over = [side[1]! * e[2]!, -side[0]! * e[2]!, side[0]! * e[1]! - side[1]! * e[0]!];
  const wide = Math.sqrt(1 - rim * rim);
  const outline: (Pt | null)[] = [];
  for (let k = 0; k < 40; k++) {
    const t = (k / 40) * Math.PI * 2;
    const q = [0, 1, 2].map((i) => e[i]! * rim + wide * (side[i]! * Math.cos(t) + over[i]! * Math.sin(t)));
    outline.push(screenOf(cam, [pose.centre[0] + r * q[0]!, pose.centre[1] + r * q[1]!, pose.centre[2] + r * pose.squash * q[2]!]));
  }
  if (!poly(ctx, outline)) return;
  const px = Math.max(...outline.map((q) => q!.x)) - c0.x;
  ctx.save();
  ctx.fillStyle = BALL_LIGHT;
  ctx.fill();
  ctx.clip();
  // Its panels, pole to pole about the axle, and the hubs' rings: the small faces the eye can see.
  const seen = (x: number, y: number, z: number) =>
    (pose.axle[0] * x + pose.ahead[0] * y + pose.up[0] * z) * e[0]! + (pose.axle[1] * x + pose.ahead[1] * y + pose.up[1] * z) * e[1]! + (pose.axle[2] * x + pose.ahead[2] * y + pose.up[2] * z) * e[2]!;
  const T = 24;
  const A = 12;
  const pt = (i: number, j: number): [number, number, number] => {
    const along = Math.cos((i / A) * Math.PI);
    const w = Math.sin((i / A) * Math.PI);
    const turn = (j / T) * Math.PI * 2;
    return [along, w * Math.cos(turn), w * Math.sin(turn)];
  };
  for (let i = 0; i < A; i++) {
    for (let j = 0; j < T; j++) {
      const hub = i === 1 || i === A - 2;
      if (!hub && vgBallPanel(0, ((j + 0.5) / T) * Math.PI * 2) === 0) continue;
      const q = [pt(i, j), pt(i + 1, j), pt(i + 1, j + 1), pt(i, j + 1)];
      if (Math.max(...q.map((v) => seen(...v))) < rim) continue;
      ctx.fillStyle = ctx.strokeStyle = hub ? BALL_RING : BALL_DARK;
      ctx.lineWidth = 0.8;
      if (poly(ctx, q.map((v) => screenOf(cam, at(...v))))) {
        ctx.fill();
        ctx.stroke();
      }
    }
  }
  // Round: lit from up and to the right, dark at its foot; an amber rim while a boost burns.
  const g = ctx.createRadialGradient(c0.x + px * 0.32, c0.y - px * 0.42 * pose.squash, px * 0.05, c0.x, c0.y, px * 1.08);
  g.addColorStop(0, "rgba(255,255,255,0.75)");
  g.addColorStop(0.28, "rgba(255,255,255,0.12)");
  g.addColorStop(0.7, "rgba(6,8,30,0.12)");
  g.addColorStop(1, "rgba(6,8,30,0.62)");
  ctx.fillStyle = g;
  ctx.fillRect(c0.x - px * 1.5, c0.y - px * 1.5, px * 3, px * 3);
  if (boost && poly(ctx, outline)) {
    ctx.strokeStyle = AMBER;
    ctx.lineWidth = Math.max(3, px * 0.14);
    ctx.stroke();
  }
  ctx.restore();
}

/** The fireworks over the gate on the win (display only; from the end tick; the 3D view draws them in its overlay). */
export function drawFireworks(ctx: CanvasRenderingContext2D, cam: CameraMatrices, L: VgLayout, st: VgState): void {
  if (st.ended !== 1) return;
  const da = sim(L.course.gate);
  const age = Math.max(0, st.tick - st.endTick);
  const bursts = [[-1.6, 4.2, 1.5, GOLD, 1.3], [1.8, 5.2, 4.0, CYAN, 1.5], [0.2, 6.4, 7.5, "#FF7AC0", 1.8], [-2.6, 3.0, 6.0, GOLD, 1.1]] as const;
  const rays = scatter(26, 0x4657);
  for (const [u, lift, ds, col, rad] of bursts) {
    const c = P(cam, L, da + ds, u, lift);
    if (!c) continue;
    const k = (rad * cam.height) / 1.4 / c.d;
    ctx.strokeStyle = col;
    ctx.fillStyle = col;
    ctx.lineWidth = Math.max(1, k * 0.03);
    for (const r of rays) {
      const a = r.a * Math.PI * 2;
      const z = r.b * 2 - 1;
      const dx = Math.sqrt(1 - z * z) * Math.cos(a);
      const dy = z;
      ctx.beginPath();
      ctx.moveTo(c.x + dx * k * 0.55, c.y - dy * k * 0.55);
      ctx.lineTo(c.x + dx * k, c.y - dy * k + k * 0.1);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(c.x + dx * k, c.y - dy * k + k * 0.1, Math.max(1, k * 0.05), 0, Math.PI * 2);
      ctx.fill();
    }
  }
  void age;
}

/** The world in 2D: the sky, the course from the far end in, the gems, the Dart. */
export function drawVertigoWorld(ctx: CanvasRenderingContext2D, s: VgState, size: CanvasSize, view: VgView | null): void {
  const W = size.width;
  const H = size.height;
  const deal = vgDealOf(s);
  const L = vgLayout(deal);
  const cam = vgCamera(L, s, W, H);
  drawVertigoSky(ctx, cam, L, s, W, H);
  drawVertigoCourse(ctx, cam, L, s, view);
}

/** The course, gems and Dart (no sky): the 2D world's body. */
export function drawVertigoCourse(ctx: CanvasRenderingContext2D, cam: CameraMatrices, L: VgLayout, s: VgState, view: VgView | null): void {
  const d = vgDartAt(s);
  const from = d.s - (s.phase === VG_FALL ? 3 : 2.2);
  const to = d.s + 48;
  for (let sp = Math.ceil(to / 13) * 13; sp >= 6; sp -= 13) if (sp > from && sp < to) drawMast(ctx, cam, L, sp);
  const c = L.course;
  for (let i = c.pieces.length - 1; i >= 0; i--) {
    const p = c.pieces[i]!;
    if (sim(p.s1) > to || sim(p.s2) < from) continue;
    drawPiece(ctx, cam, L, s, i, from, to);
  }
  drawGems(ctx, cam, L, s, d.s - 0.2, to);
  drawBall(ctx, cam, L, s, view);
  drawFireworks(ctx, cam, L, s);
}

/* ================================ The overlay ================================ */

function pill(ctx: CanvasRenderingContext2D, x: number, y: number, label: string, value: string, colour: string, alignRight = false): number {
  ctx.save();
  ctx.font = `800 13px ${FONT}`;
  const lw = label ? ctx.measureText(label).width + 6 : 0;
  ctx.font = `800 15px ${FONT}`;
  const vw = ctx.measureText(value).width;
  const w = lw + vw + 22;
  const left = alignRight ? x - w : x;
  ctx.fillStyle = "rgba(11,14,42,0.62)";
  ctx.strokeStyle = "rgba(127,233,255,0.28)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(left, y, w, 28, 14);
  ctx.fill();
  ctx.stroke();
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  if (label) {
    ctx.font = `800 13px ${FONT}`;
    ctx.fillStyle = "rgba(231,227,255,0.75)";
    ctx.fillText(label, left + 11, y + 14.5);
  }
  ctx.font = `800 15px ${FONT}`;
  ctx.fillStyle = colour;
  ctx.fillText(value, left + 11 + lw, y + 14.5);
  ctx.restore();
  return w;
}

/** The Boost pill: three cells (full, filling, empty). */
function cellsPill(ctx: CanvasRenderingContext2D, x: number, y: number, s: VgState): void {
  ctx.save();
  ctx.font = `800 13px ${FONT}`;
  const lw = ctx.measureText("Boost").width;
  const w = lw + 22 + 3 * 12;
  const left = x - w;
  ctx.fillStyle = "rgba(11,14,42,0.62)";
  ctx.strokeStyle = "rgba(255,181,71,0.4)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(left, y, w, 28, 14);
  ctx.fill();
  ctx.stroke();
  ctx.textBaseline = "middle";
  ctx.fillStyle = "rgba(231,227,255,0.75)";
  ctx.fillText("Boost", left + 11, y + 14.5);
  const fill = s.sp >= 0 && s.prog > 0 && s.prog < VG_CELL_TICKS ? s.prog / VG_CELL_TICKS : 0;
  for (let k = 0; k < 3; k++) {
    const cx = left + 11 + lw + 5 + k * 12;
    const on = k < s.cells;
    const part = k === s.cells ? fill : 0;
    ctx.fillStyle = "rgba(255,255,255,0.14)";
    ctx.beginPath();
    ctx.roundRect(cx, y + 6, 9, 16, 3);
    ctx.fill();
    if (on || part > 0) {
      ctx.fillStyle = AMBER;
      const hgt = on ? 16 : 16 * part;
      ctx.beginPath();
      ctx.roundRect(cx, y + 22 - hgt, 9, hgt, 3);
      ctx.fill();
    }
    ctx.strokeStyle = on ? "#FFE0A8" : "rgba(255,181,71,0.5)";
    ctx.beginPath();
    ctx.roundRect(cx, y + 6, 9, 16, 3);
    ctx.stroke();
  }
  ctx.restore();
}

function juice(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, colour: string, size = 18, alpha = 1): void {
  if (alpha <= 0) return;
  ctx.save();
  ctx.globalAlpha = Math.min(1, alpha);
  ctx.font = `900 ${size}px ${FONT}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineWidth = 4;
  ctx.strokeStyle = "rgba(10,6,30,0.75)";
  ctx.strokeText(text, x, y);
  ctx.fillStyle = colour;
  ctx.fillText(text, x, y);
  ctx.restore();
}

export function drawVertigoOverlay(ctx: CanvasRenderingContext2D, s: VgState, size: CanvasSize, view: VgView | null): void {
  const W = size.width;
  const H = size.height;
  const deal = vgDealOf(s);
  const L = vgLayout(deal);
  const cam = vgCamera(L, s, W, H);
  // The vignette.
  const vg = ctx.createRadialGradient(W / 2, H * 0.6, Math.min(W, H) * 0.45, W / 2, H * 0.6, Math.max(W, H) * 0.75);
  vg.addColorStop(0, "rgba(10,4,30,0)");
  vg.addColorStop(1, "rgba(10,4,30,0.45)");
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, W, H);
  // The loss in-world: the rail lit red where it went over.
  const race = s.rev >= VERTIGO_REV_RACE;
  if (s.phase === VG_FALL || s.ended === 2) {
    const es = sim(s.fs);
    const p = deal.pieces[s.pi]!;
    const LS = vgStateLayout(L, s);
    const cx = p.cx ?? 0;
    const side = s.fallSide;
    ctx.save();
    ctx.shadowColor = "rgba(255,30,50,0.9)";
    ctx.shadowBlur = 14;
    ctx.strokeStyle = RED;
    ctx.lineCap = "round";
    const sides = side ? [side] : [-1, 1];
    for (const sd of sides) {
      const a = P(cam, LS, es - 0.45, (cx + sd * p.hw) / VG_U, 0.03);
      const b = P(cam, LS, es + 0.45, (cx + sd * p.hw) / VG_U, 0.03);
      if (a && b) {
        ctx.lineWidth = Math.max(3, 30 / a.d);
        seg(ctx, a, b);
      }
    }
    ctx.restore();
  }
  // Juice above the ball: a gem, a cell, a boost, a hop, the launch.
  const dp = vgDartAt(s);
  const dart = P(cam, vgStateLayout(L, s), dp.s, dp.u, dp.lift);
  const jx = dart ? Math.max(110, Math.min(W - 110, dart.x)) : W / 2;
  const jy = dart ? dart.y - 96 : H * 0.5;
  if (!s.ended && s.phase !== VG_FALL) {
    const ga = s.tick - s.gemTick;
    if (ga < 36) juice(ctx, "+1 gem", jx - 40, jy - ga * 0.5, "#7FE9FF", 17, 1 - ga / 36);
    const ca = s.tick - s.cellTick;
    if (ca < 40) juice(ctx, "+1 boost", jx + 46, jy + 14 - ca * 0.5, AMBER, 19, 1 - ca / 40);
    if (s.boost > 0) juice(ctx, "Boost ×1.5", W / 2, H * 0.2, AMBER, 20, Math.min(1, s.boost / 18));
    if (s.air > 0 && s.air < 22) juice(ctx, "Hop", jx + 50, jy + 30, "#FFF0C4", 16, 1 - s.air / 22);
    if (s.phase === VG_LAUNCH) juice(ctx, s.tick < VG_LAUNCH_TICKS - 12 ? "Ready" : "Go", W / 2, H * 0.3, "#FFF0C4", 30);
    else if (s.tick < VG_LAUNCH_TICKS + 30) juice(ctx, "Go", W / 2, H * 0.3, "#FFF0C4", 30, 1 - (s.tick - VG_LAUNCH_TICKS) / 30);
  }
  if (race && !s.ended) {
    if (s.phase === VG_BACK) juice(ctx, "Back to the checkpoint", W / 2, H * 0.3, "#FFF0C4", 20);
    const nx = vgNext(deal, s.pi);
    // On a split's apron: which side the high bridge is on, and what it takes.
    const high = nx.length > 1 ? nx.findIndex((j) => deal.routes![deal.pieces[j]!.route! - 1]!.kind === "high") : -1;
    if (high >= 0 && s.phase !== VG_FALL) juice(ctx, `High bridge ${high ? "right" : "left"}: boost, then hop`, W / 2, H * 0.25, INK, 16);
  }
  if (s.phase === VG_LAUNCH && view) juice(ctx, "It rolls itself: you steer, hop, boost", W / 2, H * 0.2, INK, 15);
  // The pills at the top of the field: the level and gems; the boost cells.
  const gemsColour = s.ended === 1 ? "#5BE37D" : s.ended === 2 ? RED : INK;
  const lw = pill(ctx, 12, 12, "", LEVEL_LABEL[s.lv] ?? "Normal", INK);
  const coursePct = Math.floor((vgReached(s, deal) * 100) / (deal.gate - deal.s0));
  if (race) pill(ctx, 12 + lw + 8, 12, "Course", `${coursePct}%`, s.ended === 1 ? "#5BE37D" : s.ended ? RED : INK);
  else pill(ctx, 12 + lw + 8, 12, "Gems", `${s.gems}/${deal.gems.length}`, gemsColour);
  if (race) cellsPill(ctx, W - 12, 12, s);
  else if (s.ended === 2 || s.phase === VG_FALL) {
    const pct = Math.floor((vgReached(s, deal) * 100) / (deal.gate - deal.s0));
    pill(ctx, W - 12, 12, "Course", `${pct}%`, RED, true);
  } else cellsPill(ctx, W - 12, 12, s);
  // The finish: the plaque (gold win, red loss) once the run is over.
  if (s.ended && finishPlaqueLive()) {
    const ms = finishPlaqueAge(ctx, s.endTick, "vertigo");
    const won = s.ended === 1;
    const pct = Math.floor((vgReached(s, deal) * 100) / (deal.gate - deal.s0));
    drawFinishPlaque(
      ctx,
      W,
      H,
      ms,
      race
        ? won
          ? { headline: "Through the gate", line: `${(Math.floor((s.endTick * 100) / 60) / 100).toFixed(2)} s, ${s.falls ? `${s.falls} fall${s.falls === 1 ? "" : "s"}` : "no falls"}`, accent: GOLD }
          : { headline: "Out of time", line: `${pct}% of the course`, accent: RED }
        : won
        ? { headline: "Through the gate", line: `${s.gems} of ${deal.gems.length} gems, ${s.boosts} boost${s.boosts === 1 ? "" : "s"}`, accent: GOLD }
        : { headline: "Over the edge", line: `${pct}% of the course, ${s.gems} gems`, accent: RED },
      { still: reducedMotion(), cy: H * 0.62, dim: 0 },
    );
  }
}

/** On the rolling race the moments are its own: a spin landed, a kerb shot. */
const landedSpins = (s: VgState) => { const q = s as unknown as VrState; return q.bites + q.hooks + q.runs; };

export const VERTIGO_FX: ArcadeFxSpec<VgState> = {
  game: "vertigo",
  world: "realworld",
  width: 390,
  height: 730,
  fit: "stretch",
  shake: false,
  events: [
    // The burst only: the "+1 gem" word is the overlay's own (the mockup's one word, not two).
    { kind: "pop", count: (s) => (s.rev >= VERTIGO_REV_ROLL ? landedSpins(s) : s.gems), label: () => null },
    // The burst only: the overlay already says "Boost ×1.5" while it burns.
    { kind: "streak", count: (s) => (s.rev >= VERTIGO_REV_ROLL ? (s as unknown as VrState).shots : s.boosts), label: () => null, neon: true },
    { kind: "final", count: (s) => (s.ended === 1 ? 1 : 0), label: () => "THROUGH!" },
  ],
  // Going over the edge is the miss: the shared miss puff where the Dart went over (the spec's 390 × 730 camera).
  misses: [{ count: (s) => (s.rev >= VERTIGO_REV_RACE ? s.falls! : s.phase === VG_FALL || s.ended === 2 ? 1 : 0), at: (s) => fallPoint(s) }],
};

/** The race: the same moments with no words over the course (the finish is its own scene, drawn outside this layer). */
const VERTIGO_RACE_FX: ArcadeFxSpec<VgState> = { ...VERTIGO_FX, events: VERTIGO_FX.events.map((e) => ({ ...e, label: () => null })) };

function fallPoint(s: VgState): { x: number; y: number } {
  const deal = vgDealOf(s);
  const L = vgLayout(deal);
  const cam = vgCamera(L, s, 390, 730);
  const p = P(cam, vgStateLayout(L, s), sim(s.fs || s.s), sim(s.u), VG_HOVER);
  return p ? { x: p.x, y: p.y } : { x: 195, y: 500 };
}

/** Keep the view's trail (display memory) in step with the state. */
export function vgNoteTrail(view: VgView, s: VgState): void {
  const last = view.trail[view.trail.length - 1];
  if (last && last.t > s.tick) view.trail.length = 0;
  if (last && last.t === s.tick) return;
  if (s.phase === VG_LAUNCH || s.phase === VG_BACK) {
    view.trail.length = 0;
    return;
  }
  const d = vgDartAt(s);
  view.trail.push({ t: s.tick, s: d.s, u: d.u, lift: d.lift, boost: s.boost > 0, ...(s.route ? { route: s.route } : {}) });
  const keep = s.boost > 0 ? VG_BOOST_TICKS / 2 : 34;
  while (view.trail.length > keep) view.trail.shift();
}

/** The whole picture in 2D (the fallback), with the success layer. */
export function drawVertigo(ctx: CanvasRenderingContext2D, s: VgState, size: CanvasSize, view: VgView | null): void {
  // The rolling race (vertigoRev 4) has its own course, ball and camera.
  if (s.rev >= VERTIGO_REV_ROLL) {
    if (view) view.size = { width: size.width, height: size.height };
    drawVertigoRoll(ctx, s as unknown as VrState, size, view?.roll ?? null);
    return;
  }
  if (view) {
    view.size = { width: size.width, height: size.height };
    vgNoteTrail(view, s);
  }
  // The race wears the signed look (24 Dec 2026); the first revision keeps the dusk course below.
  if (s.rev >= VERTIGO_REV_RACE) {
    const end = roundEndNow("vertigo");
    if (end && s.ended) {
      const ms = roundEndProgress(end, performance.now());
      drawVertigoFinish(ctx, s, size, end.outcome, end.still || end.phase !== "finish" ? 1 : ms);
    } else arcadeFx(ctx, VERTIGO_RACE_FX, s, () => drawVertigoStone(ctx, s, size, view?.ball ?? null), size);
    return;
  }
  arcadeFx(ctx, VERTIGO_FX, s, () => {
    drawVertigoWorld(ctx, s, size, view);
    drawVertigoOverlay(ctx, s, size, view);
  }, size);
}

/** The reveal's and replays' art game (display only). */
export const vertigoRevealArt = { draw: (ctx: CanvasRenderingContext2D, s: VgState, size: CanvasSize) => drawVertigo(ctx, s, size, null) };

/** The stage's game: the sim at the level with this renderer (canvas-size drawing). */
export function vertigoArtGame(view: VgView | null, level?: unknown, rev?: number | null): ArcadeGame<VgState, ArcadeInputEvent | null> {
  // On vertigoRev 4 the state is the rolling race's own; everything here only draws it, by its rev.
  const base = (rev ?? 1) >= VERTIGO_REV_ROLL ? (vertigoRollGameFor(vgLevelOf(level), rev) as unknown as ArcadeGame<VgState, ArcadeInputEvent | null>) : vertigoGameFor(level, rev);
  return { ...base, draw: (ctx, s, size) => drawVertigo(ctx, s, size, view) };
}

/** The rolling race's still (vertigoRev 4), for the intro and the tile: a proved run stopped over a gap, a sharp corner ahead. */
export function vgRollStill(until: number = VR_STILL.tick): VgState {
  const g = vertigoRollGameFor("normal"), by = new Map(VR_STILL.events.map(([t, a, b, c]) => [t, { t, k: VR_INPUT, a, b, c, d: 0 }]));
  let s = g.init(VR_STILL.seed);
  while (s.tick < Math.min(until, VR_STILL.tick)) s = g.step(s, by.get(s.tick + 1) ?? null);
  return s as unknown as VgState;
}

/** A still of a deal: the reference run stepped `ticks` ticks (intro, shots). */
export function vgStill(seed: number, level: unknown, ticks: number, rev: number = VERTIGO_REV_RACE): VgState {
  if (rev >= VERTIGO_REV_RACE) return vgRaceRun(seed, vgLevelOf(level), { until: ticks }).state;
  const g = vertigoGameFor(level);
  let s = g.init(seed);
  const proof = vgDealOf(s).proof;
  let i = 0;
  for (let k = 0; k < ticks && !g.isOver(s); k++) {
    const t = s.tick + 1;
    const e = proof[i] && proof[i]!.t === t ? proof[i++]! : null;
    s = vgStep(s, e);
  }
  return s;
}

export { vertigoScore, vgLevelAt };
