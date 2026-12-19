/**
 * Outpost's drawing (display only; never writes the sim). Joe's signed round-4 look (#752): open violet rock running past
 * every edge of the field, a glowing road, crystal towers on gold-trimmed hex plinths, glass orbs and the core crystal,
 * seen from the high three-quarter camera (58° down, a 45 mm lens, 6.6 m across). Everything goes through the one camera
 * in outpostScene.ts (`opFieldCamera`), which the 3D view uses too, so the rings, bars and tap circles sit on whichever
 * renderer draws the world.
 *
 * Three layers: the ground (the rock, its veins, the roads and the socket plates: painted once per size, level and
 * ending, and the 3D view's backdrop), the world (towers, core, portals, orbs, shots: here in 2D, or the 3D view), and
 * the overlay (cooldown rings, health bars, hearts, the pills, the wave strip, call-outs, words, tap circles, the finish).
 */
import type { ArcadeGame, ArcadeInputEvent, CanvasSize } from "./engine";
import { arcadeFx, type ArcadeFxSpec } from "./arcadeFx.renderer";
import { drawFinishPlaque, finishPlaqueAge, finishPlaqueLive } from "./finishPlaque.renderer";
import { reducedMotion } from "./art.renderer";
import {
  OP_ARMOURED, OP_BARRAGE_R, OP_CHAIN_HITS, OP_CHAIN_REACH, OP_COOLDOWN, OP_FLYER, OP_FREEZE_REACH, OP_HEARTS, OP_LEVELS, OP_MORTAR_FLIGHT, OP_ORB_KEYS,
  OP_PATH_NAMES, OP_RANGE, OP_SHIELDED, OP_TOWER_NAMES, OP_U, OP_UPGRADE_WAVE, opCanSend, opDealOf, opFrozen, opHeld, opLevelAt, opMap,
  opOrbXY, opStep, outpostGameFor, type OpDeal, type OpLevel, type OpState,
} from "./outpost";
import {
  OP_FLY_Z, OP_INSET, OP_ORB_LIFT, OP_ORB_R, OP_PADR, OP_RING, OP_ROADW, OP_TAP_PAD_Z, OP_TAP_PX, OP_TAP_TOWER_Z, opBasis, opCamera, opProject,
  opRand, type OpCam, type OpKind, type Vec3,
} from "./outpostScene";
import { coreModel, coreTip, newModel, OP_TOWER_COL, portalModel, towerModel, towerTip, type OpModel } from "./outpostModel";
import { opSpecialWords, opTopSpecials, type OpSummary } from "./outpostSummary";

/* ================================ Look ================================ */

export const OP_BG = "#0A0820";
const FONT = "'Archivo', system-ui, sans-serif";
const INK = "#F3F1EC";
const MUTED = "#B9B3DA";
const GOLD = "#FFD27A";
const CYAN = "#5EE6FF";
const RED = "#FF5A6E";
const GREEN = "#3EE27A";
const VEIN = ["#6A3CFF", "#FFB02A", "#FF3B5C"] as const;
const ROAD = "#151235";
const ROAD_EDGE = "#8A70FF";
const PAD = "#1A1642";
const PAD_RIM = "#8E80FF";
/** The orbs' colours (the mockup's OCOL): grunt, runner, armoured, flyer, shielded. */
export const OP_ORB_COL = ["#3EE27A", "#FFB43A", "#8FA6DC", "#B07BFF", "#4FE0B8"] as const;
const LEVEL_LABEL = ["Easy", "Normal", "Hard", "Expert"] as const;
const m = (u: number) => u / OP_U;

/* ================================ The view (display memory) ================================ */

export interface OpView {
  /** The canvas size last drawn (CSS px): the stage maps taps through it. */
  size: CanvasSize;
  /** The socket the tray is open for (−1 none), and whether it shows the tower's two paths. */
  sel: number;
  paths: boolean;
  /** A tower being held (the hold ring): its socket and when the press began (ms). */
  hold: { pad: number; at: number } | null;
  /** Mortar shells seen in flight last frame and the bursts they left (display memory). */
  shells: number[];
  bursts: { x: number; y: number; r: number; t: number; sky: boolean }[];
  tick: number;
}

export function opNewView(): OpView {
  return { size: { width: 359, height: 471 }, sel: -1, paths: false, hold: null, shells: [], bursts: [], tick: -1 };
}

let liveView: OpView | null = null;
export function opSetLiveView(view: OpView | null): void {
  liveView = view;
}
export function opLiveView(): OpView | null {
  return liveView;
}

/* ================================ The camera for a field ================================ */

/** Which field a state is drawn in: the play field, or the finish's taller one (the band gives way to the plaque). */
export function opKindOf(s: Pick<OpState, "ended">): OpKind {
  return s.ended ? "fin" : "play";
}

const boundsCache = new Map<OpLevel, [number, number, number, number]>();
/** The ground extents of everything a player sees and touches (the roads, sockets, gates and the core's dais). */
export function opBounds(level: OpLevel): [number, number, number, number] {
  let b = boundsCache.get(level);
  if (b) return b;
  const mp = opMap(level);
  const xs: number[] = [];
  const ys: number[] = [];
  const at = (x: number, y: number, r: number) => {
    xs.push(x - r, x + r);
    ys.push(y - r, y + r);
  };
  for (const p of mp.paths) if (!p.flown) for (const q of p.pts) at(m(q[0]), m(q[1]), OP_ROADW / 2);
  for (const q of mp.pads) at(m(q[0]), m(q[1]), OP_PADR);
  for (const q of mp.gates) at(m(q[0]), m(q[1]), 0.6);
  at(m(mp.core[0]), m(mp.core[1]), 1.06);
  b = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  boundsCache.set(level, b);
  return b;
}

const camCache = new Map<string, OpCam>();
/** The camera for a field of this size (exactly the mockup's at 375 × 667's play field). */
export function opFieldCamera(level: OpLevel, w: number, h: number, kind: OpKind): OpCam {
  const key = `${level}|${Math.round(w)}|${Math.round(h)}|${kind}`;
  let cam = camCache.get(key);
  if (!cam) {
    cam = opCamera(w, h, kind, opBounds(level));
    if (camCache.size > 32) camCache.clear();
    camCache.set(key, cam);
  }
  return cam;
}

interface Proj {
  cam: OpCam;
  W: number;
  H: number;
  /** Ground metres (z up) → px and depth. */
  p: (v: Vec3) => [number, number, number];
  /** px per metre at a depth. */
  k: (depth: number) => number;
}
function projFor(level: OpLevel, W: number, H: number, kind: OpKind): Proj {
  const cam = opFieldCamera(level, W, H, kind);
  const f = H / 2 / (cam.sensor / 2 / cam.lens);
  return { cam, W, H, p: (v) => opProject(cam, W, H, v), k: (d) => f / d };
}

/** Each socket's tap circle centre (px): on its plate when empty, on its crystal (1.35 m up) once built. */
export function opTapCentres(s: Pick<OpState, "seed" | "lv" | "tw" | "ended">, size: CanvasSize): [number, number][] {
  const level = opLevelAt(s);
  const P = projFor(level, size.width, size.height, opKindOf(s));
  return opMap(level).pads.map((q, i) => {
    const z = (s.tw[i] ?? -1) >= 0 ? OP_TAP_TOWER_Z : OP_TAP_PAD_Z;
    const r = P.p([m(q[0]), m(q[1]), z]);
    return [r[0], r[1]];
  });
}

/** The socket under a tap (CSS px in the field), or −1: the nearest centre within the 48 px circle. */
export function opPadAt(s: Pick<OpState, "seed" | "lv" | "tw" | "ended">, size: CanvasSize, x: number, y: number): number {
  let best = -1;
  let bd = (OP_TAP_PX / 2) ** 2;
  opTapCentres(s, size).forEach(([cx, cy], i) => {
    const d = (cx - x) ** 2 + (cy - y) ** 2;
    if (d <= bd) {
      bd = d;
      best = i;
    }
  });
  return best;
}

/* ================================ Colour helpers ================================ */

function rgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function shade(hex: string, k: number, alpha = 1, lift = 0): string {
  const [r, g, b] = rgb(hex);
  const f = (c: number) => Math.max(0, Math.min(255, Math.round(c * k + lift * 255)));
  return `rgba(${f(r)},${f(g)},${f(b)},${alpha})`;
}

/* ================================ The ground (cached) ================================ */

const groundCache = new Map<string, HTMLCanvasElement | OffscreenCanvas>();

function makeCanvas(w: number, h: number): HTMLCanvasElement | OffscreenCanvas | null {
  if (typeof OffscreenCanvas !== "undefined") return new OffscreenCanvas(w, h);
  if (typeof document !== "undefined") {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    return c;
  }
  return null;
}

/** The road's left and right edges (px) at a half width (metres) along a ground polyline. */
function roadOutline(P: Proj, pts: readonly (readonly [number, number])[], half: number): [number, number][] {
  const left: [number, number][] = [];
  const right: [number, number][] = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[Math.max(0, i - 1)]!;
    const b = pts[Math.min(pts.length - 1, i + 1)]!;
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const l = Math.hypot(dx, dy) || 1;
    const nx = -dy / l;
    const ny = dx / l;
    const q = pts[i]!;
    const L = P.p([q[0] + nx * half, q[1] + ny * half, 0.01]);
    const R = P.p([q[0] - nx * half, q[1] - ny * half, 0.01]);
    left.push([L[0], L[1]]);
    right.push([R[0], R[1]]);
  }
  return [...left, ...right.reverse()];
}

function fillPath(ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D, pts: readonly (readonly [number, number])[]): void {
  ctx.beginPath();
  ctx.moveTo(pts[0]![0], pts[0]![1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i]![0], pts[i]![1]);
  ctx.closePath();
  ctx.fill();
}

/** The road pieces of a level (metres): the map's own drawn roads. */
function roadsOf(level: OpLevel): [number, number][][] {
  const mp = opMap(level);
  // The ground paths are what is drawn (a Hard / Expert path walks two road pieces: drawing both shows each once more,
  // which only overlaps the same road).
  return mp.paths.filter((p) => !p.flown).map((p) => p.pts.map((q) => [m(q[0]), m(q[1])] as [number, number]));
}

/**
 * Paints the ground: the rock's ramp and texture, its veins (violet; gold once held, red once fallen), the roads and the
 * empty socket plates. `fin` 0 playing, 1 held, 2 fallen.
 */
export function drawOpGround(ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D, level: OpLevel, W: number, H: number, kind: OpKind, fin: number): void {
  const P = projFor(level, W, H, kind);
  // The rock: the mockup's ramp (#0A0820 far to #2E2668 near), lit in the middle, past every edge.
  const g = ctx.createLinearGradient(0, 0, 0, H);
  const lossTint = fin === 2;
  g.addColorStop(0, lossTint ? "#1A0614" : "#0F0C2A");
  g.addColorStop(0.45, lossTint ? "#2A0B1E" : "#231E58");
  g.addColorStop(1, lossTint ? "#220818" : "#2E2668");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  const glow = ctx.createRadialGradient(W * 0.5, H * 0.55, 10, W * 0.5, H * 0.55, Math.max(W, H) * 0.7);
  glow.addColorStop(0, lossTint ? "rgba(120,30,60,0.25)" : "rgba(110,100,220,0.22)");
  glow.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);
  // Rock texture: dark boulders and pale scuffs scattered over the ground well past the field.
  const rnd = opRand(0x0b5 + OP_LEVELS.indexOf(level));
  const [X0, X1, Y0, Y1] = opBounds(level);
  for (let i = 0; i < 70; i++) {
    const x = X0 - 3 + rnd() * (X1 - X0 + 6);
    const y = Y0 - 3 + rnd() * (Y1 - Y0 + 8);
    const r = 0.15 + rnd() * 0.5;
    const c = P.p([x, y, 0]);
    if (c[2] <= 0) continue;
    const pr = r * P.k(c[2]);
    ctx.fillStyle = i % 3 === 0 ? "rgba(150,140,255,0.06)" : "rgba(4,3,16,0.32)";
    ctx.beginPath();
    ctx.ellipse(c[0], c[1], pr, pr * 0.55, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Veins: glowing cracks in the rock.
  const vein = VEIN[fin] ?? VEIN[0];
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  for (let i = 0; i < 16; i++) {
    let x = X0 - 2 + rnd() * (X1 - X0 + 4);
    let y = Y0 - 2 + rnd() * (Y1 - Y0 + 6);
    let a = rnd() * Math.PI * 2;
    const pts: [number, number][] = [];
    const n = 6 + Math.floor(rnd() * 8);
    for (let k = 0; k < n; k++) {
      const c = P.p([x, y, 0.005]);
      if (c[2] > 0) pts.push([c[0], c[1]]);
      a += (rnd() - 0.5) * 1.3;
      const step = 0.25 + rnd() * 0.35;
      x += Math.cos(a) * step;
      y += Math.sin(a) * step;
    }
    if (pts.length < 2) continue;
    for (const [lw, al] of [[5, 0.16], [1.6, fin ? 0.85 : 0.55]] as const) {
      ctx.strokeStyle = shade(vein, 1, al);
      ctx.lineWidth = lw;
      ctx.beginPath();
      ctx.moveTo(pts[0]![0], pts[0]![1]);
      for (const q of pts.slice(1)) ctx.lineTo(q[0], q[1]);
      ctx.stroke();
    }
  }
  ctx.restore();
  // The roads: a dark rim, the lit band, the dark channel, then the light flowing to the core (dashes).
  const roads = roadsOf(level);
  const band = fin === 1 ? "#C8902A" : fin === 2 ? "#5A2A5A" : "#7C6FD6";
  const layers: [number, string][] = [[OP_ROADW / 2 + 0.05, "#0A0820"], [OP_ROADW / 2, band], [OP_ROADW / 2 - 0.1, ROAD]];
  for (const [half, col] of layers) {
    ctx.fillStyle = col;
    for (const r of roads) fillPath(ctx, roadOutline(P, r, half));
  }
  ctx.strokeStyle = shade(fin === 1 ? GOLD : ROAD_EDGE, 1, 0.55);
  ctx.lineWidth = 1;
  for (const r of roads) {
    const o = roadOutline(P, r, OP_ROADW / 2 - 0.1);
    ctx.beginPath();
    ctx.moveTo(o[0]![0], o[0]![1]);
    for (const q of o.slice(1)) ctx.lineTo(q[0], q[1]);
    ctx.closePath();
    ctx.stroke();
  }
  // Dashes down the middle of the channel (every 0.55 m).
  ctx.fillStyle = fin === 2 ? "rgba(220,170,200,0.55)" : "rgba(236,232,255,0.85)";
  for (const r of roads) {
    let carry = 0.3;
    for (let i = 1; i < r.length; i++) {
      const a = r[i - 1]!;
      const b = r[i]!;
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      let t = carry;
      while (t < L) {
        const x = a[0] + ((b[0] - a[0]) * t) / L;
        const y = a[1] + ((b[1] - a[1]) * t) / L;
        const c = P.p([x, y, 0.015]);
        const k = P.k(c[2]);
        ctx.beginPath();
        ctx.ellipse(c[0], c[1], 0.07 * k, 0.035 * k, 0, 0, Math.PI * 2);
        ctx.fill();
        t += 0.55;
      }
      carry = t - L;
    }
  }
  // The socket plates (a hex of OP_PADR on the rock, its rim lit).
  for (const q of opMap(level).pads) {
    const hex = hexPx(P, m(q[0]), m(q[1]), OP_PADR, 0.02);
    ctx.fillStyle = PAD;
    fillPath(ctx, hex);
    ctx.strokeStyle = shade(PAD_RIM, 1, 0.9);
    ctx.lineWidth = 2;
    ctx.beginPath();
    hex.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
    ctx.closePath();
    ctx.stroke();
  }
}

function hexPx(P: Proj, x: number, y: number, r: number, z: number): [number, number][] {
  return [0, 1, 2, 3, 4, 5].map((i) => {
    const a = Math.PI / 6 + (i * Math.PI) / 3;
    const c = P.p([x + r * Math.cos(a), y + r * Math.sin(a), z]);
    return [c[0], c[1]];
  });
}

/** The cached ground for this field (null where no canvas can be made: the ground is then painted straight in). */
export function opGroundLayer(level: OpLevel, W: number, H: number, kind: OpKind, fin: number, ratio = 1): HTMLCanvasElement | OffscreenCanvas | null {
  const key = `${level}|${W}|${H}|${kind}|${fin}|${ratio}`;
  const hit = groundCache.get(key);
  if (hit) return hit;
  const c = makeCanvas(Math.max(1, Math.round(W * ratio)), Math.max(1, Math.round(H * ratio)));
  const cx = c?.getContext("2d") as CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D | null | undefined;
  if (!c || !cx) return null;
  cx.scale(ratio, ratio);
  drawOpGround(cx, level, W, H, kind, fin);
  if (groundCache.size > 12) groundCache.clear();
  groundCache.set(key, c);
  return c;
}

/* ================================ The world in 2D ================================ */

const LIGHT: Vec3 = (() => {
  const v: Vec3 = [-0.45, -0.55, 0.7];
  const l = Math.hypot(...v);
  return [v[0] / l, v[1] / l, v[2] / l];
})();

/** Fills a model's faces and balls through the camera, far faces first, back faces dropped. */
function drawModel(ctx: CanvasRenderingContext2D, P: Proj, M: OpModel, dim = 1): void {
  const eye = P.cam.loc;
  type Item = { d: number; draw: () => void };
  const items: Item[] = [];
  for (const f of M.faces) {
    const [a, b, c] = f.pts;
    const u: Vec3 = [b![0] - a![0], b![1] - a![1], b![2] - a![2]];
    const v: Vec3 = [c![0] - a![0], c![1] - a![1], c![2] - a![2]];
    let n: Vec3 = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const nl = Math.hypot(...n) || 1;
    n = [n[0] / nl, n[1] / nl, n[2] / nl];
    const cx = f.pts.reduce((s, p) => s + p[0], 0) / f.pts.length;
    const cy = f.pts.reduce((s, p) => s + p[1], 0) / f.pts.length;
    const cz = f.pts.reduce((s, p) => s + p[2], 0) / f.pts.length;
    if (n[0] * (eye[0] - cx) + n[1] * (eye[1] - cy) + n[2] * (eye[2] - cz) <= 0) continue;
    const pts = f.pts.map((q) => P.p(q));
    const d = pts.reduce((s, q) => s + q[2], 0) / pts.length;
    const lam = Math.max(0, n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2]);
    items.push({
      d,
      draw: () => {
        let fill: string;
        if (f.mat === "crystal") fill = shade(f.col, (0.55 + 0.55 * lam) * dim, 0.95, (0.12 + 0.25 * lam) * f.glow * dim);
        else if (f.mat === "trim") fill = shade(f.col, (0.6 + 0.5 * lam) * dim);
        else fill = shade(f.col, (0.55 + 0.75 * lam) * dim);
        ctx.fillStyle = fill;
        ctx.beginPath();
        pts.forEach((q, i) => (i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])));
        ctx.closePath();
        ctx.fill();
        if (f.mat === "crystal") {
          ctx.strokeStyle = `rgba(255,255,255,${(0.18 + 0.3 * lam) * dim})`;
          ctx.lineWidth = 0.7;
          ctx.stroke();
        }
      },
    });
  }
  for (const b of M.balls) {
    const c = P.p(b.c);
    const r = b.r * P.k(c[2]);
    items.push({
      d: c[2] + 0.01,
      draw: () => {
        const gr = ctx.createRadialGradient(c[0] - r * 0.35, c[1] - r * 0.45 * b.sz, r * 0.1, c[0], c[1], r);
        if (b.mat === "crystal") {
          gr.addColorStop(0, shade("#FFFFFF", dim));
          gr.addColorStop(0.45, shade(b.col, dim, 1, 0.15 * b.glow));
          gr.addColorStop(1, shade(b.col, 0.6 * dim));
        } else {
          gr.addColorStop(0, shade(b.col, 1.6 * dim));
          gr.addColorStop(1, shade(b.col, 0.5 * dim));
        }
        ctx.fillStyle = gr;
        ctx.beginPath();
        ctx.ellipse(c[0], c[1], r, r * b.sz * 0.92, 0, 0, Math.PI * 2);
        ctx.fill();
      },
    });
  }
  for (const ring of M.rings) {
    const c = P.p(ring.c);
    items.push({
      d: c[2] - 0.02,
      draw: () => {
        const pts: [number, number][] = [];
        for (let i = 0; i <= 40; i++) {
          const a = (i / 40) * Math.PI * 2;
          const q: Vec3 = ring.flat
            ? [ring.c[0] + ring.R * Math.cos(a), ring.c[1] + ring.R * Math.sin(a), ring.c[2]]
            : [ring.c[0] + ring.R * Math.cos(a) * Math.cos(ring.yaw), ring.c[1] + ring.R * Math.cos(a) * Math.sin(ring.yaw), ring.c[2] + ring.R * Math.sin(a)];
          const p = P.p(q);
          pts.push([p[0], p[1]]);
        }
        const w = Math.max(1.2, ring.tube * 2 * P.k(c[2]));
        if (!ring.flat) {
          ctx.fillStyle = shade("#5A1240", dim, 0.92);
          fillPath(ctx, pts);
        }
        ctx.strokeStyle = shade(ring.col, dim, 0.95, 0.1 * ring.glow);
        ctx.lineWidth = w;
        ctx.beginPath();
        pts.forEach((q, i) => (i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])));
        ctx.stroke();
      },
    });
  }
  items.sort((a, b) => b.d - a.d);
  for (const it of items) it.draw();
}

/** The yaw that turns a standing ring square to the camera. */
function facingYaw(P: Proj, x: number, y: number): number {
  return Math.atan2(P.cam.loc[0] - x, -(P.cam.loc[1] - y)) ;
}

/** An orb (a glass sphere round a glowing core, with eyes), at its place: flyers high, the rest on the road. */
function drawOrb(ctx: CanvasRenderingContext2D, P: Proj, ty: number, x: number, y: number, frozen: boolean, shield: boolean, dim: number, tick: number, i: number): void {
  const key = OP_ORB_KEYS[ty]!;
  const R = OP_ORB_R[key];
  const z = ty === OP_FLYER ? OP_FLY_Z : R + OP_ORB_LIFT;
  const c = P.p([x, y, z]);
  const r = R * P.k(c[2]);
  const col = OP_ORB_COL[ty]!;
  if (ty === OP_FLYER) {
    // its shadow on the rock, and its wings
    const g = P.p([x, y, 0.01]);
    ctx.fillStyle = "rgba(0,0,0,0.3)";
    ctx.beginPath();
    ctx.ellipse(g[0], g[1], r * 0.8, r * 0.4, 0, 0, Math.PI * 2);
    ctx.fill();
    const flap = Math.sin((tick + i * 7) * 0.4) * 0.25;
    ctx.fillStyle = shade(col, dim, 0.55);
    for (const sd of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(c[0] + sd * r * 1.05, c[1] - r * 0.1, r * 0.75, r * 0.32, sd * (0.35 + flap), 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // glass shell
  const gl = ctx.createRadialGradient(c[0] - r * 0.3, c[1] - r * 0.35, r * 0.05, c[0], c[1], r);
  gl.addColorStop(0, `rgba(255,255,255,${0.5 * dim})`);
  gl.addColorStop(0.5, shade(col, 0.5 * dim, 0.35));
  gl.addColorStop(1, shade(col, 0.35 * dim, 0.75));
  ctx.fillStyle = gl;
  ctx.beginPath();
  ctx.arc(c[0], c[1], r, 0, Math.PI * 2);
  ctx.fill();
  // the glowing core
  const core = ctx.createRadialGradient(c[0], c[1], 0, c[0], c[1], r * 0.62);
  core.addColorStop(0, shade(col, dim, 1, 0.35));
  core.addColorStop(1, shade(col, 0.8 * dim, 0.9));
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(c[0], c[1] + r * 0.05, r * 0.58, 0, Math.PI * 2);
  ctx.fill();
  // eyes
  ctx.fillStyle = `rgba(20,16,40,${dim})`;
  for (const sd of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(c[0] + sd * r * 0.22, c[1] + r * 0.02, r * 0.09, r * 0.13, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // rim and highlight
  ctx.strokeStyle = `rgba(255,255,255,${0.45 * dim})`;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(c[0], c[1], r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = `rgba(255,255,255,${0.7 * dim})`;
  ctx.beginPath();
  ctx.ellipse(c[0] - r * 0.4, c[1] - r * 0.45, r * 0.2, r * 0.11, -0.6, 0, Math.PI * 2);
  ctx.fill();
  if (ty === OP_ARMOURED) {
    ctx.strokeStyle = shade("#C9D6F2", dim, 0.95);
    ctx.lineWidth = Math.max(1.5, r * 0.18);
    ctx.beginPath();
    ctx.ellipse(c[0], c[1] + r * 0.1, r * 1.02, r * 0.32, 0, 0, Math.PI);
    ctx.stroke();
  }
  if (shield) {
    ctx.strokeStyle = shade(OP_ORB_COL[OP_SHIELDED], dim, 0.8);
    ctx.fillStyle = shade(OP_ORB_COL[OP_SHIELDED], dim, 0.12);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(c[0], c[1], r * 1.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  if (frozen) {
    ctx.fillStyle = `rgba(190,246,255,${0.4 * dim})`;
    ctx.strokeStyle = `rgba(230,252,255,${0.9 * dim})`;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    for (let k = 0; k < 6; k++) {
      const a = Math.PI / 6 + (k * Math.PI) / 3;
      const px = c[0] + Math.cos(a) * r * 1.45;
      const py = c[1] + Math.sin(a) * r * 1.35;
      if (k) ctx.lineTo(px, py);
      else ctx.moveTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
}

/** Where an orb is drawn (metres) and its screen point and radius (the overlay's health bars sit on these). */
function orbScreen(P: Proj, deal: OpDeal, s: OpState, i: number): { x: number; y: number; r: number; d: number; gx: number; gy: number } {
  const ty = deal.orbs[i]!.ty;
  const [ux, uy] = opOrbXY(deal, s, i);
  const R = OP_ORB_R[OP_ORB_KEYS[ty]!];
  const z = ty === OP_FLYER ? OP_FLY_Z : R + OP_ORB_LIFT;
  const c = P.p([m(ux), m(uy), z]);
  return { x: c[0], y: c[1], r: R * P.k(c[2]), d: c[2], gx: m(ux), gy: m(uy) };
}

/** The finish of a state: 0 playing, 1 held, 2 fallen. */
function finOf(s: OpState): number {
  return s.ended === 1 ? 1 : s.ended ? 2 : 0;
}

/** Keeps the shells' bursts (display memory: a shell that was in flight last frame and has landed). */
function noteBursts(view: OpView, s: OpState): void {
  if (s.tick < view.tick) {
    view.shells = [];
    view.bursts = [];
  }
  if (s.tick === view.tick) return;
  const now = new Set<number>();
  for (let k = 0; k + 5 < s.shells.length; k += 6) now.add(s.shells[k]! * 100000 + s.shells[k + 5]!);
  for (let k = 0; k + 5 < view.shells.length; k += 6) {
    const id = view.shells[k]! * 100000 + view.shells[k + 5]!;
    if (!now.has(id)) view.bursts.push({ x: m(view.shells[k + 1]!), y: m(view.shells[k + 2]!), r: m(view.shells[k + 3]!), t: s.tick, sky: view.shells[k + 4]! > 0 });
  }
  view.bursts = view.bursts.filter((b) => s.tick - b.t < 24);
  view.shells = [...s.shells];
  view.tick = s.tick;
}

/** The world in 2D: the ground, then towers, core, portals and orbs far to near, then shots, shells and bursts. */
export function drawOpWorld(ctx: CanvasRenderingContext2D, s: OpState, size: CanvasSize, view: OpView | null, kind: OpKind = opKindOf(s)): void {
  const level = opLevelAt(s);
  const W = size.width;
  const H = size.height;
  const fin = finOf(s);
  const P = projFor(level, W, H, kind);
  const layer = opGroundLayer(level, W, H, kind, fin, 2);
  if (layer) ctx.drawImage(layer as CanvasImageSource, 0, 0, W, H);
  else drawOpGround(ctx, level, W, H, kind, fin);
  const deal = opDealOf(s);
  const mp = opMap(level);
  const dim = fin === 2 ? 0.7 : 1;
  // Static pieces and towers as one model; the orbs sorted in among them by depth.
  const M = newModel();
  mp.gates.forEach((g) => portalModel(M, m(g[0]), m(g[1]), facingYaw(P, m(g[0]), m(g[1]))));
  coreModel(M, m(mp.core[0]), m(mp.core[1]), fin === 1 ? "win" : fin === 2 ? "loss" : "");
  s.tw.forEach((t, i) => {
    if (t < 0) return;
    const q = mp.pads[i]!;
    towerModel(M, m(q[0]), m(q[1]), t, s.br[i]!, s.cd[i] === 0 && !s.ended);
  });
  drawModel(ctx, P, M, dim);
  // Orbs out on the road, far first.
  const out: number[] = [];
  s.st.forEach((v, i) => {
    if (v === 1) out.push(i);
  });
  const placed = out.map((i) => ({ i, o: orbScreen(P, deal, s, i) })).sort((a, b) => b.o.d - a.o.d);
  for (const { i, o } of placed) {
    drawOrb(ctx, P, deal.orbs[i]!.ty, o.gx, o.gy, opFrozen(s, i), s.sh[i]! > 0, dim, s.tick, i);
  }
}

/** The light over the world (both renderers): shots, shells, bursts, the specials, the held finish's motes. */
export function drawOpFlashes(ctx: CanvasRenderingContext2D, s: OpState, size: CanvasSize, view: OpView | null): void {
  if (view) noteBursts(view, s);
  const level = opLevelAt(s);
  drawOpShots(ctx, s, projFor(level, size.width, size.height, opKindOf(s)), opDealOf(s), view);
  drawWinMotes(ctx, s, size);
}

/** Shots and blasts (both renderers draw these in 2D: they are light, not things). */
function drawOpShots(ctx: CanvasRenderingContext2D, s: OpState, P: Proj, deal: OpDeal, view: OpView | null): void {
  const mp = opMap(deal.level);
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  // Bolt shots: a bright line from the crystal's tip to its target, for 5 ticks.
  s.tw.forEach((t, p) => {
    const age = s.tick - s.shot[p]!;
    const tg = s.tgt[p]!;
    if (t !== 0 || age > 5 || tg < 0 || s.st[tg] === 0) return;
    const q = mp.pads[p]!;
    const a = P.p(towerTip(m(q[0]), m(q[1]), t, s.br[p]!));
    const o = orbScreen(P, deal, s, tg);
    ctx.strokeStyle = `rgba(255,220,120,${1 - age / 6})`;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(a[0], a[1]);
    ctx.lineTo(o.x, o.y);
    ctx.stroke();
  });
  // Frost: a cold pulse on the rock round it as it bites.
  s.tw.forEach((t, p) => {
    const age = s.tick - s.shot[p]!;
    if (t !== 1 || age > 14) return;
    const q = mp.pads[p]!;
    groundRing(ctx, P, m(q[0]), m(q[1]), (m(OP_RANGE[1]) * (0.4 + age / 24)), `rgba(94,230,255,${0.35 * (1 - age / 14)})`, 2);
  });
  // Mortar shells in flight: an ember on its arc.
  for (let k = 0; k + 5 < s.shells.length; k += 6) {
    const land = s.shells[k]!;
    const pad = s.shells[k + 5]!;
    const q = mp.pads[pad];
    if (!q) continue;
    const f = Math.max(0, Math.min(1, 1 - (land - s.tick) / OP_MORTAR_FLIGHT));
    const x0 = m(q[0]);
    const y0 = m(q[1]);
    const x1 = m(s.shells[k + 1]!);
    const y1 = m(s.shells[k + 2]!);
    const z = 0.9 + f * (1 - f) * 4 * 1.6;
    const c = P.p([x0 + (x1 - x0) * f, y0 + (y1 - y0) * f, z]);
    const r = 0.12 * P.k(c[2]);
    const g = ctx.createRadialGradient(c[0], c[1], 0, c[0], c[1], r * 2.2);
    g.addColorStop(0, "rgba(255,220,160,1)");
    g.addColorStop(0.4, "rgba(255,122,61,0.8)");
    g.addColorStop(1, "rgba(255,122,61,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(c[0], c[1], r * 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
  if (view) {
    for (const b of view.bursts) {
      const age = s.tick - b.t;
      groundRing(ctx, P, b.x, b.y, b.r * (0.4 + (0.6 * age) / 24), `rgba(255,150,70,${0.8 * (1 - age / 24)})`, 3);
    }
  }
  // The last special, for half a second.
  const fx = s.fx;
  if (fx.length >= 4 && s.tick - fx[0]! < 36) {
    const age = s.tick - fx[0]!;
    const pad = fx[1]!;
    const kind = fx[2]!;
    const q = mp.pads[pad]!;
    const tx = m(q[0]);
    const ty = m(q[1]);
    const fade = 1 - age / 36;
    if (kind === 0) {
      // Chain: lightning from the tip through each orb hit
      const tip = P.p(towerTip(tx, ty, 0, s.br[pad]!));
      let prev: [number, number] = [tip[0], tip[1]];
      ctx.strokeStyle = `rgba(255,236,150,${fade})`;
      ctx.lineWidth = 2.2;
      const rnd = opRand(fx[0]! * 31 + age);
      for (let h = 0; h < fx[3]!; h++) {
        const hx = m(fx[4 + h * 2]!);
        const hy = m(fx[5 + h * 2]!);
        const c = P.p([hx, hy, 0.4]);
        ctx.beginPath();
        ctx.moveTo(prev[0], prev[1]);
        for (let j = 1; j < 5; j++) {
          const f = j / 5;
          ctx.lineTo(prev[0] + (c[0] - prev[0]) * f + (rnd() - 0.5) * 10, prev[1] + (c[1] - prev[1]) * f + (rnd() - 0.5) * 10);
        }
        ctx.lineTo(c[0], c[1]);
        ctx.stroke();
        prev = [c[0], c[1]];
      }
    } else if (kind === 1) {
      const reach = (m(OP_RANGE[1]) * OP_FREEZE_REACH[s.br[pad] === 0 ? 1 : 0]) / 100;
      groundRing(ctx, P, tx, ty, reach * Math.min(1, 0.3 + age / 10), `rgba(190,246,255,${0.9 * fade})`, 4);
    } else {
      const R = m(OP_BARRAGE_R[s.br[pad] === 0 ? 1 : 0]);
      const bx = m(fx[4] ?? q[0]);
      const by = m(fx[5] ?? q[1]);
      groundRing(ctx, P, bx, by, R * Math.min(1, 0.3 + age / 12), `rgba(255,140,60,${0.95 * fade})`, 5);
    }
  }
  ctx.restore();
}

function groundRing(ctx: CanvasRenderingContext2D, P: Proj, x: number, y: number, r: number, col: string, lw: number, from = 0, to = 1, z = 0.02): void {
  ctx.strokeStyle = col;
  ctx.lineWidth = lw;
  ctx.beginPath();
  const n = 48;
  const a0 = -Math.PI / 2 + from * Math.PI * 2;
  for (let i = 0; i <= n; i++) {
    const a = a0 + ((to - from) * Math.PI * 2 * i) / n;
    const c = P.p([x + r * Math.cos(a), y - r * Math.sin(a), z]);
    if (i) ctx.lineTo(c[0], c[1]);
    else ctx.moveTo(c[0], c[1]);
  }
  ctx.stroke();
}

/* ================================ The overlay ================================ */

function rr(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function pillBox(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number): void {
  rr(ctx, x, y, w, h, h / 2);
  ctx.fillStyle = "rgba(10,8,32,0.82)";
  ctx.fill();
  ctx.strokeStyle = "rgba(142,128,255,0.35)";
  ctx.lineWidth = 1;
  ctx.stroke();
}

function heart(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, fill: string): void {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(x, y + s * 0.35);
  ctx.bezierCurveTo(x - s * 0.7, y - s * 0.1, x - s * 0.35, y - s * 0.6, x, y - s * 0.25);
  ctx.bezierCurveTo(x + s * 0.35, y - s * 0.6, x + s * 0.7, y - s * 0.1, x, y + s * 0.35);
  ctx.fill();
}

/** A tiny orb for the wave strip: its colour, two eyes. */
function orbIcon(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, ty: number): void {
  const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.35, r * 0.1, x, y, r);
  g.addColorStop(0, "#FFFFFF");
  g.addColorStop(0.35, OP_ORB_COL[ty]!);
  g.addColorStop(1, shade(OP_ORB_COL[ty]!, 0.55));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#141028";
  for (const sd of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(x + sd * r * 0.3, y + r * 0.05, r * 0.14, 0, Math.PI * 2);
    ctx.fill();
  }
}

function text(ctx: CanvasRenderingContext2D, t: string, x: number, y: number, size: number, col: string, align: CanvasTextAlign = "left", weight = 800): number {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.fillStyle = col;
  ctx.fillText(t, x, y);
  return ctx.measureText(t).width;
}

/** A word that pops over the world (FREEZE, CHAIN ×6). */
function juice(ctx: CanvasRenderingContext2D, t: string, x: number, y: number, col: string, size: number, alpha: number): void {
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  ctx.font = `900 ${size}px ${FONT}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineWidth = 4;
  ctx.strokeStyle = "rgba(10,8,32,0.9)";
  ctx.strokeText(t, x, y);
  ctx.fillStyle = col;
  ctx.fillText(t, x, y);
  ctx.restore();
}

/** The next wave that holds a type (from the wave strip), 1-based, or 0. */
function nextWith(deal: OpDeal, from: number, ty: number): number {
  for (let w = from; w < deal.strip.length; w++) if (deal.strip[w]!.some(([t]) => t === ty)) return w + 1;
  return 0;
}

/** The call-out's hint for a tower's paths, read from the wave strip (what is coming). */
export function opPathHint(deal: OpDeal, s: OpState, kind: number): string {
  const from = Math.max(0, s.wv);
  if (kind === 0) {
    const a = nextWith(deal, from, OP_ARMOURED);
    return a ? `armour in wave ${a}: Lance pierces it` : "packs ahead: Arc chains 6";
  }
  if (kind === 1) {
    const sh = nextWith(deal, from, OP_SHIELDED);
    return sh ? `shields in wave ${sh}: Shatter doubles the hit` : "big packs ahead: Glacier holds longer";
  }
  const f = nextWith(deal, from, OP_FLYER);
  return f ? `flyers in wave ${f}: Skyburst hits them` : "packs ahead: Cluster splashes wider";
}

/** The overlay: rings, bars, hearts, the pills and the wave strip, words, tap circles and the finish. */
export function drawOpOverlay(ctx: CanvasRenderingContext2D, s: OpState, size: CanvasSize, view: OpView | null): void {
  const level = opLevelAt(s);
  const W = size.width;
  const H = size.height;
  const kind = opKindOf(s);
  const P = projFor(level, W, H, kind);
  const deal = opDealOf(s);
  const mp = opMap(level);
  const N = deal.rules.waves;
  const live = !s.ended;
  // Cooldown rings on the rock round each tower (the special's charge), and the "II" of an upgraded tower; none once the
  // run has ended (the signed finish shows the towers bare).
  s.tw.forEach((t, p) => {
    if (t < 0 || !live) return;
    const q = mp.pads[p]!;
    const x = m(q[0]);
    const y = m(q[1]);
    const f = 1 - s.cd[p]! / OP_COOLDOWN[t]!;
    groundRing(ctx, P, x, y, OP_RING, "rgba(10,8,32,0.75)", 5, 0, 1, 0.13);
    const col = OP_TOWER_COL[t]!;
    if (f >= 1 && live) {
      const pulse = reducedMotion() ? 1 : 0.75 + 0.25 * Math.sin(s.tick * 0.15);
      groundRing(ctx, P, x, y, OP_RING, shade(col, 1, 0.35 * pulse), 9, 0, 1, 0.13);
      groundRing(ctx, P, x, y, OP_RING, shade(col, 1, pulse), 3.5, 0, 1, 0.13);
    } else if (f > 0) groundRing(ctx, P, x, y, OP_RING, shade(col, 1, 0.95), 3.5, 0, f, 0.13);
    if (s.br[p]! >= 0) {
      const c = P.p([x + 0.42, y - 0.42, 0.25]);
      rr(ctx, c[0] - 9, c[1] - 7, 18, 14, 4);
      ctx.fillStyle = "#2A2050";
      ctx.fill();
      ctx.strokeStyle = GOLD;
      ctx.lineWidth = 1;
      ctx.stroke();
      text(ctx, "II", c[0], c[1] + 0.5, 10, GOLD, "center", 900);
    }
  });
  // The selected socket and the held tower.
  if (view && view.sel >= 0 && live) {
    const q = mp.pads[view.sel]!;
    const hex = hexPx(P, m(q[0]), m(q[1]), OP_PADR + 0.06, 0.03);
    ctx.strokeStyle = CYAN;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    hex.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
    ctx.closePath();
    ctx.stroke();
  }
  // Empty sockets' "+".
  s.tw.forEach((t, p) => {
    if (t >= 0) return;
    const q = mp.pads[p]!;
    const c = P.p([m(q[0]), m(q[1]), 0.03]);
    const k = P.k(c[2]) * 0.16;
    ctx.strokeStyle = view && view.sel === p ? CYAN : "rgba(225,220,255,0.92)";
    ctx.lineWidth = Math.max(2.5, k * 0.45);
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(c[0] - k, c[1]);
    ctx.lineTo(c[0] + k, c[1]);
    ctx.moveTo(c[0], c[1] - k * 0.8);
    ctx.lineTo(c[0], c[1] + k * 0.8);
    ctx.stroke();
  });
  // Health bars over the orbs (green, amber under half, red under a quarter; the shield's part in teal).
  s.st.forEach((v, i) => {
    if (v !== 1) return;
    const o = orbScreen(P, deal, s, i);
    const full = deal.orbs[i]!.hp;
    const f = Math.max(0, s.hp[i]! / full);
    if (f >= 1 && s.sh[i]! <= 0) return;
    const bw = Math.max(18, o.r * 1.6);
    const bx = o.x - bw / 2;
    const by = o.y - o.r - 8;
    rr(ctx, bx, by, bw, 4, 2);
    ctx.fillStyle = "rgba(10,8,32,0.85)";
    ctx.fill();
    rr(ctx, bx, by, bw * f, 4, 2);
    ctx.fillStyle = f > 0.5 ? GREEN : f > 0.25 ? "#FFB43A" : RED;
    ctx.fill();
    if (s.sh[i]! > 0) {
      rr(ctx, bx, by - 3, bw * Math.min(1, s.sh[i]! / Math.max(1, deal.orbs[i]!.shield)), 2, 1);
      ctx.fillStyle = OP_ORB_COL[OP_SHIELDED];
      ctx.fill();
    }
  });
  // Hearts over the core.
  const tip = P.p(coreTip(m(mp.core[0]), m(mp.core[1])));
  for (let h = 0; h < OP_HEARTS; h++) heart(ctx, tip[0] - 27 + h * 18, tip[1] - 12, 15, h < s.hearts ? "#FF4D6D" : "rgba(60,50,90,0.9)");
  // Words: the last special's name, the Chain's count.
  const fx = s.fx;
  if (fx.length >= 4 && s.tick - fx[0]! < 60) {
    const age = s.tick - fx[0]!;
    const q = mp.pads[fx[1]!]!;
    const c = P.p([m(q[0]), m(q[1]), 2.6]);
    const word = fx[2] === 0 ? `CHAIN ×${fx[3]}` : fx[2] === 1 ? "FREEZE" : "BARRAGE";
    const col = fx[2] === 0 ? "#FFE07A" : fx[2] === 1 ? "#BFF6FF" : "#FFA060";
    juice(ctx, word, c[0], c[1] - age * 0.3, col, 22, age < 40 ? 1 : 1 - (age - 40) / 20);
  }
  // The call-out over the tower whose paths the tray shows.
  if (view && view.sel >= 0 && view.paths && live && s.tw[view.sel]! >= 0) {
    const t = s.tw[view.sel]!;
    const q = mp.pads[view.sel]!;
    // The held tower's reach on the rock, dashed in its colour (the signed play picture).
    ctx.save();
    ctx.setLineDash([6, 5]);
    groundRing(ctx, P, m(q[0]), m(q[1]), m(OP_RANGE[t]!), shade(OP_TOWER_COL[t]!, 1, 0.85), 2);
    ctx.restore();
    const c = P.p([m(q[0]), m(q[1]), 2.7]);
    const head = `${OP_TOWER_NAMES[t]}: pick a path`;
    const hint = opPathHint(deal, s, t);
    ctx.font = `800 13px ${FONT}`;
    const w1 = ctx.measureText(head).width;
    ctx.font = `600 12px ${FONT}`;
    const w2 = ctx.measureText(hint).width;
    const bw = Math.min(W - 16, Math.max(w1, w2) + 22);
    const bx = Math.max(8, Math.min(W - 8 - bw, c[0] - bw / 2));
    const by = Math.max(OP_INSET.play[0], c[1] - 56);
    rr(ctx, bx, by, bw, 46, 10);
    ctx.fillStyle = "rgba(20,14,40,0.94)";
    ctx.fill();
    ctx.strokeStyle = "#FF9A5A";
    ctx.lineWidth = 1.2;
    ctx.stroke();
    text(ctx, head, bx + 11, by + 15, 13, "#FFB07A", "left", 800);
    text(ctx, hint, bx + 11, by + 32, 12, INK, "left", 600);
  }
  // The hold ring round a tower being held.
  if (view && view.hold && live) {
    const ms = typeof performance !== "undefined" ? performance.now() - view.hold.at : 0;
    const q = mp.pads[view.hold.pad];
    if (q) {
      const c = P.p([m(q[0]), m(q[1]), OP_TAP_TOWER_Z]);
      ctx.strokeStyle = "rgba(255,255,255,0.25)";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(c[0], c[1], 22, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = GOLD;
      ctx.beginPath();
      ctx.arc(c[0], c[1], 22, -Math.PI / 2, -Math.PI / 2 + Math.min(1, ms / 300) * Math.PI * 2);
      ctx.stroke();
    }
  }
  // Before the first tower: the 48 px tap circles, dashed (the signed start picture), and the one line of help.
  const anyBuilt = s.tw.some((t) => t >= 0);
  if (!anyBuilt && live) {
    ctx.save();
    ctx.setLineDash([4, 4]);
    ctx.lineWidth = 1;
    opTapCentres(s, size).forEach(([x, y], i) => {
      ctx.strokeStyle = view && view.sel === i ? CYAN : "rgba(225,220,255,0.45)";
      ctx.beginPath();
      ctx.arc(x, y, OP_TAP_PX / 2, 0, Math.PI * 2);
      ctx.stroke();
    });
    ctx.restore();
    juice(ctx, "Tap a socket, then pick a tower", W / 2, H - 30, INK, 15, 1);
  }
  // The pills: wave, coins, hearts, level.
  const top = 10;
  const ph = 30;
  const gap = 8;
  const inner = W - 20;
  const wv = [0.235, 0.24, 0.24, 0.205].map((f) => f * (inner - 3 * gap));
  let x = 10;
  pillBox(ctx, x, top, wv[0]!, ph);
  ctx.font = `700 13px ${FONT}`;
  const lw = text(ctx, "Wave", x + 12, top + ph / 2 + 0.5, 13, MUTED, "left", 700);
  text(ctx, `${Math.min(s.wv, N)}/${N}`, x + 16 + lw, top + ph / 2 + 0.5, 16, CYAN, "left", 900);
  x += wv[0]! + gap;
  pillBox(ctx, x, top, wv[1]!, ph);
  ctx.fillStyle = GOLD;
  ctx.beginPath();
  ctx.arc(x + 18, top + ph / 2, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#A8761E";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x + 18, top + ph / 2, 4.2, 0, Math.PI * 2);
  ctx.stroke();
  text(ctx, `${s.coins}`, x + 31, top + ph / 2 + 0.5, 16, GOLD, "left", 900);
  x += wv[1]! + gap;
  pillBox(ctx, x, top, wv[2]!, ph);
  for (let h = 0; h < OP_HEARTS; h++) heart(ctx, x + wv[2]! / 2 - 25.5 + h * 17, top + ph / 2 + 1, 15, h < s.hearts ? "#FF4D6D" : "rgba(80,70,110,0.9)");
  x += wv[2]! + gap;
  pillBox(ctx, x, top, wv[3]!, ph);
  text(ctx, LEVEL_LABEL[s.lv] ?? "Normal", x + wv[3]! / 2, top + ph / 2 + 0.5, 14, INK, "center", 800);
  // The wave strip: the next three waves (the one coming next ringed).
  const sy = top + ph + 7;
  const sh = 36;
  const cw = (inner - 2 * gap) / 3;
  for (let k = 0; k < 3; k++) {
    const w = s.wv + k;
    const cx = 10 + k * (cw + gap);
    if (w >= N) {
      if (k === 0) {
        rr(ctx, cx, sy, cw, sh, 10);
        ctx.fillStyle = "rgba(10,8,32,0.82)";
        ctx.fill();
        text(ctx, s.ended === 1 ? "All held" : "Last wave out", cx + cw / 2, sy + sh / 2, 13, MUTED, "center", 700);
      }
      continue;
    }
    rr(ctx, cx, sy, cw, sh, 10);
    ctx.fillStyle = "rgba(10,8,32,0.82)";
    ctx.fill();
    ctx.strokeStyle = k === 0 ? "rgba(176,160,255,0.95)" : "rgba(142,128,255,0.3)";
    ctx.lineWidth = k === 0 ? 1.5 : 1;
    ctx.stroke();
    if (w === N - 1 && k > 0) {
      text(ctx, "Final wave", cx + cw / 2, sy + sh / 2, 13, GOLD, "center", 800);
      continue;
    }
    const lw2 = text(ctx, `W${w + 1}`, cx + 10, sy + sh / 2 + 0.5, 13, MUTED, "left", 800);
    let ix = cx + 10 + lw2 + 13;
    for (const [ty, n] of deal.strip[w]!.slice(0, 2)) {
      orbIcon(ctx, ix, sy + sh / 2, 7.5, ty);
      const tw2 = text(ctx, `${n}`, ix + 10, sy + sh / 2 + 0.5, 15, INK, "left", 800);
      ix += 10 + tw2 + 18;
    }
  }
  // The finish: the plaque at the top (gold held, red fallen).
  if (s.ended && finishPlaqueLive()) {
    const ms = finishPlaqueAge(ctx, s.endTick, "outpost");
    const { held } = opHeld(deal, s);
    const lost = OP_HEARTS - Math.max(0, s.hearts);
    const won = s.ended === 1;
    const heartsLine = lost === 0 ? "no hearts lost" : lost === 1 ? "one heart lost" : `${lost} hearts lost`;
    drawFinishPlaque(
      ctx,
      W,
      H,
      ms,
      won
        ? { headline: "Outpost held", line: `${held} of ${N} waves, ${heartsLine}`, accent: GOLD }
        : { headline: "Outpost fell", line: `wave ${Math.min(N, Math.max(1, s.wv))} of ${N}, ${s.hearts <= 0 ? "all hearts lost" : heartsLine}`, accent: RED },
      { still: reducedMotion(), cy: 62, dim: won ? 0 : 0.35 },
    );
  }
}

/** The held finish's gold motes rising round the core (2D; the 3D view draws its own halos). */
function drawWinMotes(ctx: CanvasRenderingContext2D, s: OpState, size: CanvasSize): void {
  if (s.ended !== 1) return;
  const level = opLevelAt(s);
  const P = projFor(level, size.width, size.height, "fin");
  const mp = opMap(level);
  const x = m(mp.core[0]);
  const y = m(mp.core[1]);
  const age = Math.max(0, s.tick - s.endTick);
  ctx.fillStyle = "rgba(255,236,180,0.95)";
  for (let j = 0; j < 26; j++) {
    const a = j * 2.39996;
    const r = 0.7 + ((j * 0.37) % 1.6);
    const z = 0.6 + (((j * 0.53) % 3.2) + age * 0.01) % 3.2;
    const c = P.p([x + r * Math.cos(a), y + r * Math.sin(a), z]);
    const pr = (0.045 + (j % 3) * 0.02) * P.k(c[2]);
    ctx.beginPath();
    ctx.arc(c[0], c[1], Math.max(1.2, pr), 0, Math.PI * 2);
    ctx.fill();
  }
}

/* ================================ The whole picture ================================ */

export const OUTPOST_FX: ArcadeFxSpec<OpState> = {
  game: "outpost",
  world: "realworld",
  width: 359,
  height: 471,
  fit: "stretch",
  shake: false,
  events: [
    { kind: "pop", count: (s) => opHeld(opDealOf(s), s).held, label: () => null },
    { kind: "streak", count: (s) => s.specials, label: () => null, neon: true },
    { kind: "final", count: (s) => (s.ended === 1 ? 1 : 0), label: () => "HELD!" },
  ],
  // The miss moment: a heart lost, at the core (in the spec's 359 × 471 frame, which the fit stretches to the field).
  misses: [{ count: (s) => OP_HEARTS - s.hearts, at: (s) => opCoreAt(s, 359, 471) }],
};

/** The core's centre (px) in a w × h field. */
function opCoreAt(s: OpState, w: number, h: number): { x: number; y: number } {
  const level = opLevelAt(s);
  const mp = opMap(level);
  const r = projFor(level, w, h, opKindOf(s)).p([m(mp.core[0]), m(mp.core[1]), 0.6]);
  return { x: r[0], y: r[1] };
}

/** The whole picture in 2D (the fallback, the reveal, replays), with the success layer. */
export function drawOutpost(ctx: CanvasRenderingContext2D, s: OpState, size: CanvasSize, view: OpView | null): void {
  if (view) view.size = { width: size.width, height: size.height };
  arcadeFx(ctx, OUTPOST_FX, s, () => {
    drawOpWorld(ctx, s, size, view);
    drawOpFlashes(ctx, s, size, view);
    drawOpOverlay(ctx, s, size, view);
  }, size);
}

/** The reveal's and replays' art game (display only). */
export const outpostRevealArt = { draw: (ctx: CanvasRenderingContext2D, s: OpState, size: CanvasSize) => drawOutpost(ctx, s, size, null) };

/** The stage's game: the sim at the level with this renderer (canvas-size drawing). */
export function outpostArtGame(view: OpView | null, level?: unknown): ArcadeGame<OpState, ArcadeInputEvent | null> {
  const base = outpostGameFor(level);
  return { ...base, draw: (ctx, s, size) => drawOutpost(ctx, s, size, view) };
}

/** A still of a deal: the oracle's run stepped `ticks` ticks (intro, shots). */
export function opStill(seed: number, level: unknown, ticks: number): OpState {
  const g = outpostGameFor(level);
  let s = g.init(seed);
  const proof = opDealOf(s).proof;
  let i = 0;
  for (let k = 0; k < ticks && !g.isOver(s); k++) {
    const t = s.tick + 1;
    const e = proof[i] && proof[i]!.t === t ? proof[i++]! : null;
    s = opStep(s, e);
  }
  return s;
}

/** For the stage's tray: whether the paths of this socket's tower can be bought now, and Send early's state. */
export function opTrayState(s: OpState): { canSend: boolean; nextWave: number; upgradeFrom: number } {
  const deal = opDealOf(s);
  return { canSend: opCanSend(deal, s), nextWave: s.wv + 1, upgradeFrom: OP_UPGRADE_WAVE };
}

export { OP_PATH_NAMES, OP_CHAIN_HITS, opBasis };

/* ============================ The reveal's run summary ============================ */

/** The summary's map height for a width (the mockup's reveal map, 359 × 426). */
export function opSummaryHeight(w: number): number {
  return Math.round((w * 426) / 359);
}

/**
 * The reveal's picture (the signed mockup's option B, #752): the map as the run left it through the reveal camera, gold
 * on a held outpost and red on a fallen one, with the two specials that did the most labelled on their towers (the top
 * one's reach dashed round it) and the hearts kept over the core.
 */
export function drawOutpostSummary(ctx: CanvasRenderingContext2D, w: number, h: number, sum: OpSummary): void {
  const s = sum.state;
  const level = opLevelAt(s);
  const size = { width: w, height: h };
  drawOpWorld(ctx, s, size, null, "reveal");
  const P = projFor(level, w, h, "reveal");
  const mp = opMap(level);
  const top = opTopSpecials(sum);
  // The top special's reach, dashed.
  const lead = top[0];
  if (lead) {
    const q = mp.pads[lead.pad]!;
    const reach =
      lead.tower === 0
        ? (m(OP_RANGE[0]) * OP_CHAIN_REACH) / 100
        : lead.tower === 1
          ? (m(OP_RANGE[1]) * OP_FREEZE_REACH[lead.path === 0 ? 1 : 0]) / 100
          : m(OP_RANGE[2]);
    ctx.save();
    ctx.setLineDash([6, 5]);
    groundRing(ctx, P, m(q[0]), m(q[1]), reach, lead.tower === 1 ? "rgba(94,230,255,0.85)" : "rgba(255,210,122,0.85)", 1.6);
    ctx.restore();
  }
  // Labels: one over each of the two towers, kept inside the picture and off each other.
  const boxes: { x: number; y: number; w: number }[] = [];
  top.forEach((p) => {
    const q = mp.pads[p.pad]!;
    const c = P.p([m(q[0]), m(q[1]), 1.1]);
    const text = opSpecialWords(p);
    ctx.font = `800 12px ${FONT}`;
    const tw = Math.min(w - 16, ctx.measureText(text).width + 22);
    let x = Math.max(8, Math.min(w - 8 - tw, c[0] - tw / 2));
    const y = Math.max(8, Math.min(h - 30, c[1]));
    for (const b of boxes) if (Math.abs(b.y - y) < 24 && x < b.x + b.w && x + tw > b.x) x = b.x + b.w + 6 > w - 8 - tw ? Math.max(8, b.x - tw - 6) : b.x + b.w + 6;
    boxes.push({ x, y, w: tw });
    const col = p.tower === 1 ? "#5EE6FF" : p.tower === 0 ? "#FFC83A" : "#FF7A3D";
    rr(ctx, x, y, tw, 22, 11);
    ctx.fillStyle = "rgba(10,8,32,0.9)";
    ctx.fill();
    ctx.strokeStyle = col;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = col;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, x + tw / 2, y + 11.5, tw - 12);
  });
  // Hearts over the core, and their count.
  const tip = P.p(coreTip(m(mp.core[0]), m(mp.core[1])));
  for (let k = 0; k < OP_HEARTS; k++) heart(ctx, tip[0] - 27 + k * 18, tip[1] - 12, 15, k < s.hearts ? "#FF4D6D" : "rgba(60,50,90,0.9)");
  const base = P.p([m(mp.core[0]), m(mp.core[1]), 0]);
  const words = `${s.hearts} of ${OP_HEARTS} hearts`;
  ctx.font = `800 12px ${FONT}`;
  const hw = ctx.measureText(words).width + 22;
  const hx = Math.max(8, Math.min(w - 8 - hw, base[0] - hw / 2));
  const hy = Math.min(h - 28, base[1] + 6);
  rr(ctx, hx, hy, hw, 22, 11);
  ctx.fillStyle = "rgba(10,8,32,0.9)";
  ctx.fill();
  ctx.strokeStyle = "#FF4D6D";
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = "#FF8FA3";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(words, hx + hw / 2, hy + 11.5);
}
