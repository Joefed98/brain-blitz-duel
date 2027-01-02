/**
 * Outpost's signed look (December 2026; docs/build-dec-2026/arcade-finals.md, Outpost): an open green valley, stone-edged
 * dirt roads, a river with timber bridges, red raiders, three kinds of tower on stone sockets, and a camouflaged base that
 * holds the crystal with the four hearts on its front. Render only, for outpostRev 2 (The Crossing); outpostRev 1 keeps
 * outpost.renderer.ts's own painter.
 *
 * The road, the sockets, the gates and the core are the sim's own (outpostCrossing.data.ts): this file only dresses them.
 * The models are numbers (outpostArmy.ts) painted into sprites at the heading they are needed at (outpostSolid.ts), so the
 * look ships no pictures. The sim is read here and never written to.
 */
import { artHash, reducedMotion } from "./art.renderer";
import type { ArenaSceneView } from "./arenaScene.renderer";
import type { CanvasSize } from "./engine";
import { noteHud } from "./hudPlacement";
import {
  OP_FLYER, OP_HEARTS, OP_MORTAR_FLIGHT, OP_RANGE, OP_U, opDealOf, opFrozen, opMap, opMapKeyAt, opOrbXY, opPathAt, type OpDeal, type OpMapKey, type OpState,
} from "./outpost";
import { base, bike, bush, car, carrier, gun, heli, HELI_HUB, HELI_ROTOR, HELI_Z, infantry, mount, socket } from "./outpostArmy";
import { CAR_AERIALS, drawPaint, loadOutpostPaint, mirrored, PIECES, paintLikely, paintOf, paintSpot, RAIDER_PAINT, TOWER_PAINT, type Paint, type PaintName } from "./outpostPaint";
import { OP_X, OP_X_EARLY_MAX, opCrossingCooldown } from "./outpostCrossing";
import { medicVan, newTower } from "./outpostValleysArmy";
import { painting, SEE_Y, SEE_Z, type Painting, type Solid } from "./outpostSolid";
import { seaDeviceScale } from "./seas.renderer";

type Ctx = CanvasRenderingContext2D;
type P2 = [number, number];
const TAU = Math.PI * 2;
const FONT = "'Archivo', system-ui, sans-serif";

/* design-lint-ignore-start: game art */
/** The towers' own colours: Bolt, Frost, Mortar. */
export const VALLEY_TOWER = ["#FFC52E", "#45DDF5", "#FF8420"] as const;
const PALE = ["#FFF3B0", "#E6FCFF", "#FFE79A"] as const;
const GOLD = "#FFC93C";
const TEAL = "#5FEBDD";
const CYAN = "#7FEFFF";
/* design-lint-ignore-end */

/** The finishes' lengths, ms (the signed clips' own). */
export const VALLEY_FINISH_MS = { win: 4000, loss: 4000 } as const;

const clamp = (v: number, lo = 0, hi = 1): number => Math.max(lo, Math.min(hi, v));
const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
const smooth = (a: number, b: number, v: number): number => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const rgba = (hex: string, a: number): string => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`;
};
/** A fixed "random" 0 to 1 for a pair of whole numbers: the same grass and stones on every phone. */
const rand = (a: number, b: number): number => artHash(a, b) / 4294967296;
const m = (u: number): number => u / OP_U;

/* ================================ Layout ================================ */

export interface ValleyView {
  W: number;
  H: number;
  /** Px to a metre across, and down the screen (the valley is drawn a little longer on a tall phone). */
  kx: number;
  ky: number;
  /** The screen point of the map's middle line and of y = 0. */
  x0: number;
  y0: number;
  /** A model unit in px. */
  s: number;
  /** The wave pills' row (its top), and the tray's middle line. */
  hud: number;
  tray: number;
  /** How far the ground runs on past the field's sides (px): a computer's wide stage. */
  side: number;
}
/** The map's ground: 6.9 m across, from the top roads (y 1.96) to the core (y −4.5). */
const ACROSS = 6.95, TOP_Y = 1.96, DEEP = 6.46;
/** `play`: the live field, with the pills at its head and the tray at its foot; otherwise the picture fills the box. */
export function valleyView(W: number, H: number, play = true): ValleyView {
  const small = Math.min(1, W / 340);
  const top = play ? Math.min(78, H * 0.13) : Math.max(14, 26 * small);
  const foot = play ? Math.min(132, H * 0.22) : 58 * Math.min(1.1, W / 360);
  let kx = W / ACROSS;
  const room = Math.max(60, H - top - foot);
  let ky = room / DEEP;
  if (ky < kx * 0.92) kx = ky / 0.92;
  ky = Math.min(ky, kx * 1.46);
  const slack = room - ky * DEEP;
  return { W, H, kx, ky, x0: W / 2, y0: top + slack * 0.4 + ky * TOP_Y, s: kx / 56, hud: 11, tray: H - 37, side: 0 };
}
const at = (v: ValleyView, x: number, y: number, z = 0): P2 => [v.x0 + x * v.kx, v.y0 - y * v.ky - z * SEE_Z * v.s];
const ofUnits = (v: ValleyView, q: readonly [number, number]): P2 => at(v, m(q[0]), m(q[1]));

/** Each socket's tap circle centre (px). */
export function valleyTapCentres(s: Pick<OpState, "seed" | "lv" | "rev" | "tw">, size: CanvasSize): P2[] {
  const v = valleyView(size.width, size.height);
  return opMap(opMapKeyAt(s)).pads.map((q, i) => {
    const p = ofUnits(v, q);
    return [p[0], p[1] - (s.tw[i]! >= 0 ? 5 * v.s : 0)];
  });
}
export const valleyCore = (s: Pick<OpState, "seed" | "lv" | "rev">, size: CanvasSize): P2 => ofUnits(valleyView(size.width, size.height), opMap(opMapKeyAt(s)).core);

/** The ground roads in px, run on past their gates and off the picture; Expert's branch last. */
const roadCache = new Map<string, P2[][]>();
function roadsPx(v: ValleyView, key: OpMapKey): P2[][] {
  const id = `${key}|${v.W}|${v.H}|${v.y0}|${v.side}`;
  let out = roadCache.get(id);
  if (!out) {
    out = opMap(key).paths.filter((p) => !p.flown).map((p) => {
      const pts = p.pts.map((q) => ofUnits(v, q));
      const [a, b] = [pts[0]!, pts[2]!];
      const l = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1;
      const far = v.W + v.side;
      return [[a[0] + ((a[0] - b[0]) / l) * far, a[1] + ((a[1] - b[1]) / l) * far] as P2, ...pts];
    });
    if (roadCache.size > 8) roadCache.clear();
    roadCache.set(id, out);
  }
  return out;
}

/* ================================ Sprites ================================ */

interface Sprite {
  img: CanvasImageSource;
  w: number;
  h: number;
  ox: number;
  oy: number;
}
export type Model = "inf0" | "inf1" | "inf2" | "bike" | "car" | "heli" | "car0" | "car1" | "bare0" | "bare1" | "mount" | "base" | "socket" | "bush" | `gun${number}${number}` | "medic" | `new${number}${number}`;
const STEPS = 24;
const BOX: Partial<Record<string, readonly [number, number, number, number]>> = {
  inf: [30, 40, 34, 26], bike: [36, 46, 40, 32], car: [42, 48, 44, 38], heli: [44, 66, 66, 48], carr: [26, 38, 42, 24], mount: [22, 32, 20, 22], gun: [40, 60, 48, 40],
  base: [64, 88, 56, 66], socket: [32, 34, 26, 28], bush: [18, 24, 18, 16],
  // outpostRev 3's own (outpostValleysArmy.ts).
  medic: [42, 48, 44, 38], new: [44, 60, 62, 42],
};
const boxOf = (k: Model) => BOX[k.startsWith("car0") || k.startsWith("car1") || k.startsWith("bare") ? "carr" : k.replace(/\d+$/, "")]!;
const solids = new Map<Model, Solid>();
function solidOf(k: Model): Solid {
  let s = solids.get(k);
  if (!s) {
    const g = /^gun(\d)(\d)$/.exec(k), fresh = /^new(\d)(\d)$/.exec(k);
    s = fresh ? newTower(Number(fresh[1]), Number(fresh[2]) - 1) : k === "medic" ? medicVan() : g ? gun(Number(g[1]), Number(g[2]) - 1)
      : k.startsWith("inf") ? grown(infantry([0.9, 0, -0.9][Number(k[3])]!), 1.14)
      : k === "bike" ? bike() : k === "car" ? car() : k === "heli" ? heli() : k === "mount" ? mount() : k === "base" ? base() : k === "socket" ? socket() : k === "bush" ? bush()
      : grown(carrier(k.endsWith("0") ? 0.9 : -0.9, k.startsWith("car")), 1.04);
    solids.set(k, s);
  }
  return s;
}
const grown = (s: Solid, k: number): Solid => s.map((f) => ({ ...f, p: [f.p[0].map((c) => c * k), f.p[1].map((c) => c * k), f.p[2].map((c) => c * k)] as unknown as (typeof f)["p"] }));

interface Want {
  k: Model;
  step: number;
  scale: number;
  off: boolean;
}
const sprites = new Map<string, Sprite>();
const KEPT = 420;
/** Whether pictures are painted between frames (live play) or at once (a still). */
let steady = false;
/** What is still to be painted: what the last frame missed first, then what the round will need, and the one under way. */
let missed: Want[] = [];
let ahead: Want[] = [];
let under: { id: string; job: Painting; scale: number } | null = null;

function toCanvas(rgba8: Uint8ClampedArray, w: number, h: number): CanvasImageSource | null {
  const k = layer(w, h);
  if (!k) return null;
  const d = k.ctx.createImageData(w, h);
  d.data.set(rgba8);
  k.ctx.putImageData(d, 0, 0);
  return k.img;
}
const idOf = (q: Want) => `${q.k}|${q.step}|${q.scale}|${q.off ? 1 : 0}`;
const begin = (q: Want): Painting => painting(solidOf(q.k), { scale: q.scale, yaw: (q.step / STEPS) * TAU, box: boxOf(q.k), shadow: q.k === "mount" ? 0.32 : 0.42, ...(q.off ? { dull: 0.9 } : {}) });
function keep(id: string, job: Painting, scale: number): Sprite | null {
  const shot = job.shot();
  const img = toCanvas(shot.rgba, shot.w, shot.h);
  if (!img) return null;
  if (sprites.size >= KEPT) for (const old of [...sprites.keys()].slice(0, 100)) sprites.delete(old);
  const s: Sprite = { img, w: shot.w / scale, h: shot.h / scale, ox: shot.ox / scale, oy: shot.oy / scale };
  sprites.set(id, s);
  return s;
}
/** Paints on for about `ms`: called once a live frame. */
function paintOn(ms: number): void {
  const until = performance.now() + ms;
  while (performance.now() < until) {
    if (!under) {
      const q = missed.shift() ?? ahead.shift();
      if (!q) return;
      const id = idOf(q);
      if (sprites.has(id)) continue;
      under = { id, job: begin(q), scale: q.scale };
      // Setting up is a step of its own: the paint waits for the time that is left.
      continue;
    }
    if (!under.job.work(Math.max(0.5, until - performance.now()))) return;
    keep(under.id, under.job, under.scale);
    under = null;
  }
}
const COUSINS: Partial<Record<Model, readonly Model[]>> = { inf0: ["inf1", "inf2"], inf1: ["inf0", "inf2"], inf2: ["inf0", "inf1"], car0: ["car1"], car1: ["car0"], bare0: ["bare1"], bare1: ["bare0"] };
/** The picture of a model at a heading: its own, or in live play the nearest one at hand while its own is painted. */
function sprite(k: Model, step: number, scale: number, off = false): Sprite | null {
  const q: Want = { k, step: ((Math.round(step) % STEPS) + STEPS) % STEPS, scale, off };
  const hit = sprites.get(idOf(q));
  if (hit) return hit;
  if (steady) {
    let near: Sprite | undefined;
    for (const m2 of [k, ...(COUSINS[k] ?? [])]) for (let d = 0; d <= STEPS / 2 && !near; d++) near = sprites.get(idOf({ ...q, k: m2, step: (q.step + d) % STEPS })) ?? sprites.get(idOf({ ...q, k: m2, step: (q.step - d + STEPS) % STEPS }));
    if (near) {
      if (missed.length < 12) missed.push(q);
      return near;
    }
  }
  const job = begin(q);
  job.work(Infinity);
  return keep(idOf(q), job, scale);
}
function stamp(c: Ctx, sp: Sprite | null, x: number, y: number, s: number, spin = 0): void {
  if (!sp) return;
  if (!spin) return void c.drawImage(sp.img, x - sp.ox * s, y - sp.oy * s, sp.w * s, sp.h * s);
  c.save();
  c.translate(x, y);
  c.rotate(spin);
  c.drawImage(sp.img, -sp.ox * s, -sp.oy * s, sp.w * s, sp.h * s);
  c.restore();
}
/** What is left of a heading after its picture's own, as a turn of the picture, so a vehicle or a gun swings smoothly. */
const rest = (step: number): number => -((step - Math.round(step)) / STEPS) * TAU * 0.9;
/** Device px to a model unit, in quarters (a sprite is kept per size). */
const sizeOf = (c: Ctx, s: number): number => clamp(Math.round(seaDeviceScale(c) * s * 4) / 4, 0.5, 3);
/** A screen direction as a heading step on the ground. */
const stepOf = (dx: number, dy: number): number => (Math.atan2(-dy / SEE_Y, dx) / TAU) * STEPS;

/* ================================ The ground ================================ */

function trace(c: Ctx, p: readonly P2[]): void {
  c.beginPath();
  p.forEach((q, i) => (i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])));
}
/** Points every `gap` px along a line, with the way it runs there. */
function walk(p: readonly P2[], gap: (i: number) => number, f: (x: number, y: number, dx: number, dy: number, i: number, run: number) => void): void {
  let next = 0, run = 0, i = 0;
  for (let k = 1; k < p.length; k++) {
    const [a, b] = [p[k - 1]!, p[k]!];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (l < 1e-6) continue;
    while (next <= run + l) {
      const t = (next - run) / l;
      f(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, (b[0] - a[0]) / l, (b[1] - a[1]) / l, i, next);
      next += gap(i);
      i += 1;
    }
    run += l;
  }
}
/** A smoother line for the road's stones (the sim's points are about 5 px apart and turn in small jumps). */
function eased(p: readonly P2[]): P2[] {
  let q = [...p];
  for (let n = 0; n < 3; n++) q = q.map((v, i) => (i === 0 || i === q.length - 1 ? v : [(q[i - 1]![0] + 2 * v[0] + q[i + 1]![0]) / 4, (q[i - 1]![1] + 2 * v[1] + q[i + 1]![1]) / 4]));
  return q;
}

/** The river's middle line and half depth (px): in from the left bank, between the sockets, under both roads and out. */
const RIVER: readonly P2[] = [[-4.4, 0.02], [-3.3, 0.02], [-2.6, 0.05], [-1.9, 0.16], [-1.1, 0.2], [-0.5, 0.12], [0, 0.18], [0.6, 0.1], [1.1, 0.2], [1.9, 0.14], [2.6, 0.05], [3.4, 0], [4.4, 0.04]];
function riverPx(v: ValleyView): { x: number; y: number; h: number }[] {
  const out: { x: number; y: number; h: number }[] = [];
  const edge = (v.W / 2 + v.side) / v.kx + 0.3;
  for (let x = -edge; x <= edge; x += 0.07) {
    const q = clamp(x, -4.39, 4.39);
    const i = RIVER.findIndex((p) => p[0] > q);
    const [a, b] = [RIVER[Math.max(0, i - 1)]!, RIVER[Math.max(1, i)]!];
    const y = lerp(a[1], b[1], smooth(0, 1, (q - a[0]) / (b[0] - a[0])));
    const side = smooth(1.5, 2.5, Math.abs(x));
    out.push({ x: v.x0 + x * v.kx, y: v.y0 - y * v.ky, h: lerp(0.43, 0.27, side) * v.kx });
  }
  return out;
}

const WOODS = ["#9A5A30", "#A8683A", "#8C4E29", "#B27343"] as const; // design-lint-ignore: game art
function drawBridge(c: Ctx, v: ValleyView, road: readonly P2[], y: number, half: number): void {
  // Where the road crosses this height, and the way it runs there.
  const k = road.findIndex((p, i) => i > 0 && road[i - 1]![1] < y && p[1] >= y);
  if (k < 1) return;
  const [a, b] = [road[Math.max(0, k - 5)]!, road[Math.min(road.length - 1, k + 5)]!];
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const s = v.s, w = 27 * s, len = half + 9 * s;
  c.save();
  c.translate(road[k]![0], y);
  c.rotate(Math.atan2(b[1] - a[1], b[0] - a[0]) - Math.PI / 2);
  c.fillStyle = "rgba(10,24,28,0.45)";
  c.fillRect(-w + 6 * s, -len + 4 * s, w * 2 + 5 * s, len * 2);
  c.fillStyle = "#3A2418"; // design-lint-ignore: game art
  c.fillRect(-w, -len, w * 2, len * 2);
  const n = Math.max(4, Math.round((len * 2) / (8.4 * s)));
  for (let i = 0; i < n; i++) {
    const t = -len + (i / n) * len * 2, h = (len * 2) / n;
    c.fillStyle = WOODS[Math.floor(rand(i, 7) * 4)]!;
    c.fillRect(-w + 1, t + 0.6 * s, w * 2 - 2, h - 1.2 * s);
    c.fillStyle = "rgba(255,214,160,0.22)";
    c.fillRect(-w + 1, t + 0.6 * s, w * 2 - 2, 1.2 * s);
    c.fillStyle = "rgba(48,22,8,0.3)";
    for (let j = 0; j < 4; j++) c.fillRect(-w + rand(i, j) * w * 1.7, t + (0.3 + 0.5 * rand(j, i)) * h, (6 + 12 * rand(i, j + 9)) * s, 0.8 * s);
  }
  for (const e of [-1, 1]) {
    c.fillStyle = "#5A3520"; // design-lint-ignore: game art
    c.fillRect(e * w - 2.6 * s, -len - 1 * s, 5.2 * s, len * 2 + 2 * s);
    c.fillStyle = "rgba(255,206,150,0.3)";
    c.fillRect(e * w - 2.6 * s, -len - 1 * s, 1.4 * s, len * 2 + 2 * s);
    for (let i = 0; i < 4; i++) {
      const t = -len + (i / 3) * (len * 2);
      c.fillStyle = "#2C1A10"; // design-lint-ignore: game art
      c.fillRect(e * w - 4.6 * s, t - 4 * s, 9.2 * s, 9 * s);
      c.fillStyle = "#B4743E"; // design-lint-ignore: game art
      c.fillRect(e * w - 3.6 * s, t - 4 * s, 7.2 * s, 5.4 * s);
    }
  }
  c.restore();
}

function drawRiver(c: Ctx, v: Pick<ValleyView, "s">, mid: readonly { x: number; y: number; h: number }[]): void {
  const s = v.s;
  const wave = (i: number, k: number) => (Math.sin(i * 0.52 + k * 2.1) * 1.5 + Math.sin(i * 0.23 + k * 5) * 2.2) * s;
  const line = (f: number): P2[] => mid.map((q, i) => [q.x, q.y + f * q.h + (f < 0 ? wave(i, 1) : f > 0 ? wave(i, 2) : 0) * Math.abs(f)]);
  const band = (a: number, b: number, fill: string) => {
    trace(c, [...line(a), ...line(b).reverse()]);
    c.closePath();
    c.fillStyle = fill;
    c.fill();
  };
  c.save();
  c.lineJoin = c.lineCap = "round";
  trace(c, [...line(-1), ...line(1).reverse()]);
  c.closePath();
  c.strokeStyle = "rgba(28,58,20,0.45)";
  c.lineWidth = 13 * s;
  c.stroke();
  c.strokeStyle = "#8C8450"; // design-lint-ignore: game art
  c.lineWidth = 9 * s;
  c.stroke();
  // Dark under the far bank, bright turquoise near the near one.
  const ink = [[20, 78, 104], [28, 118, 138], [35, 153, 166], [56, 188, 184], [88, 226, 203], [90, 230, 204], [62, 196, 180]];
  const N = 20;
  for (let i = 0; i < N; i++) {
    const t = (i / (N - 1)) * (ink.length - 1), j = Math.min(ink.length - 2, Math.floor(t)), f = t - j;
    const [r, g, b] = [0, 1, 2].map((q) => Math.round(lerp(ink[j]![q]!, ink[j + 1]![q]!, f)));
    band(-1 + (i / N) * 2, Math.min(1, -1 + ((i + 1) / N) * 2 + 0.06), `rgb(${r},${g},${b})`);
  }
  for (let i = 0; i < mid.length * 0.95; i++) {
    const q = mid[Math.floor(rand(i, 31) * mid.length)]!, f = -0.86 + 1.7 * rand(i, 32), l = (4 + 9 * rand(i, 33)) * s;
    c.strokeStyle = f < -0.3 ? `rgba(150,220,236,${0.25 + 0.4 * rand(i, 34)})` : `rgba(226,255,248,${0.25 + 0.5 * rand(i, 34)})`;
    c.lineWidth = (0.7 + 0.8 * rand(i, 35)) * s;
    const y = q.y + f * q.h;
    c.beginPath();
    c.moveTo(q.x - l / 2, y);
    c.lineTo(q.x + l / 2, y + (rand(i, 36) - 0.5) * 1.2 * s);
    c.stroke();
  }
  // Foam where the water laps each bank.
  for (const f of [-0.97, 0.97]) {
    trace(c, line(f));
    c.strokeStyle = f < 0 ? "rgba(206,240,240,0.55)" : "rgba(232,255,246,0.72)";
    c.lineWidth = 1.3 * s;
    c.setLineDash([3.2 * s, 1.5 * s, 5.4 * s, 2.2 * s]);
    c.stroke();
  }
  c.setLineDash([]);
  c.restore();
}

const STONES = ["#F0CE84", "#B4935A", "#E6BC74", "#A98A54", "#EBC67A"] as const; // design-lint-ignore: game art
function drawRoads(c: Ctx, v: Pick<ValleyView, "s">, roads: readonly P2[][]): void {
  const s = v.s, half = 23 * s;
  c.save();
  c.lineJoin = c.lineCap = "round";
  for (const [w, col] of [[half * 2 + 18 * s, "rgba(34,78,20,0.2)"], [half * 2 + 10 * s, "rgba(34,70,20,0.34)"], [half * 2 + 3.4 * s, "#85703F"]] as const)
    for (const r of roads) {
      trace(c, r);
      c.strokeStyle = col;
      c.lineWidth = w;
      c.stroke();
    }
  // The kerb: single stones, each its own tan.
  roads.forEach((r, n) => {
    for (const e of [-1, 1])
      walk(r, (i) => (8 + 7 * rand(i, n * 7 + e + 3)) * s, (x, y, dx, dy, i) => {
        const L = (7 + 7 * rand(i, n * 7 + e + 3)) * s;
        c.save();
        c.translate(x - dy * e * (half - 1.2 * s), y + dx * e * (half - 1.2 * s));
        c.rotate(Math.atan2(dy, dx));
        c.fillStyle = STONES[Math.floor(rand(i, n + e * 3 + 20) * 5)]!;
        c.fillRect(0, -3.4 * s, L - 1.2 * s, 6.8 * s);
        c.fillStyle = "rgba(255,240,200,0.35)";
        c.fillRect(0, -3.4 * s, L - 1.2 * s, 1.4 * s);
        c.fillStyle = "rgba(255,246,220,0.4)";
        c.fillRect(0, -2.6 * s, 0.9 * s, 5.2 * s);
        c.restore();
      });
  });
  for (const r of roads) {
    trace(c, r);
    c.strokeStyle = "#C08F4E"; // design-lint-ignore: game art
    c.lineWidth = half * 2 - 7.8 * s;
    c.stroke();
  }
  for (const r of roads) {
    trace(c, r);
    c.strokeStyle = "#DDA962"; // design-lint-ignore: game art
    c.lineWidth = half * 2 - 9 * s;
    c.stroke();
  }
  // The paving: rows of broad flat slabs, each a touch lighter or darker, laid once where roads run together.
  const inner = half - 4.5 * s;
  roads.forEach((r, n) => {
    const laid = roads.slice(0, n).flat();
    walk(r, () => 14 * s, (x, y, dx, dy, i) => {
      if (laid.some((p) => Math.abs(p[0] - x) < 15 * s && Math.abs(p[1] - y) < 15 * s)) return;
      const cut = [-1, -0.36 + 0.4 * (rand(i, n + 50) - 0.5), 0.36 + 0.4 * (rand(i, n + 51) - 0.5), 1];
      for (let j = 0; j < 3; j++) {
        const [a, b] = [cut[j]! * inner, cut[j + 1]! * inner], sh = (rand(i * 3 + j, n + 52) - 0.5) * 8 * s;
        const q = (o: number, f: number): P2 => [x - dy * o + dx * (f + sh), y + dx * o + dy * (f + sh)];
        const tone = rand(i * 5 + j, n + 53);
        trace(c, [q(a, 0), q(b, 0), q(b, 14.6 * s), q(a, 14.6 * s)]);
        c.closePath();
        c.fillStyle = tone > 0.5 ? `rgba(255,222,160,${(tone - 0.5) * 0.3})` : `rgba(150,92,34,${(0.5 - tone) * 0.26})`;
        c.fill();
        c.strokeStyle = "rgba(150,98,44,0.08)";
        c.lineWidth = 0.7 * s;
        c.stroke();
      }
      if (i % 2 === 0) {
        c.fillStyle = `rgba(120,76,30,${0.2 + 0.2 * rand(i, 60)})`;
        const o = (rand(i, 61) * 2 - 1) * inner * 0.8;
        c.fillRect(x - dy * o, y + dx * o, 1.4 * s, 1.2 * s);
      }
    });
  });
  c.restore();
}

/** The grass is one seamless square laid from the field's top left corner, so it runs on past the field unbroken. */
const GRASS = 560;
function paintGrass(c: Ctx): void {
  c.fillStyle = "#62A034"; // design-lint-ignore: game art
  c.fillRect(0, 0, GRASS, GRASS);
  // What crosses an edge comes in again at the other side.
  const wrap = (x: number, y: number, r: number, f: (x: number, y: number) => void) => {
    for (const dx of [-GRASS, 0, GRASS]) for (const dy of [-GRASS, 0, GRASS]) if (x + dx + r > 0 && x + dx - r < GRASS && y + dy + r > 0 && y + dy - r < GRASS) f(x + dx, y + dy);
  };
  for (let i = 0; i < 190; i++) {
    const r = 24 + 40 * rand(i, 3);
    const [col, a] = i % 5 === 0 ? ["#B2D238", 0.55] : i % 2 ? ["#1F7A2C", 0.46] : ["#92C236", 0.6]; // design-lint-ignore: game art
    wrap(rand(i, 1) * GRASS, rand(i, 2) * GRASS, r, (x, y) => {
      const g = c.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, rgba(col as string, a as number));
      g.addColorStop(1, rgba(col as string, 0));
      c.fillStyle = g;
      c.fillRect(x - r, y - r, r * 2, r * 2);
    });
  }
  c.lineCap = "round";
  for (let i = 0; i < 1300; i++) {
    const l = 1.4 + 2.2 * rand(i, 13), a = rand(i, 14) * TAU;
    c.strokeStyle = i % 3 === 0 ? "rgba(30,84,24,0.24)" : i % 3 === 1 ? "rgba(226,238,150,0.5)" : "rgba(170,212,84,0.4)";
    c.lineWidth = 0.9;
    wrap(rand(i, 11) * GRASS, rand(i, 12) * GRASS, 4, (x, y) => {
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
      c.stroke();
    });
  }
}
const layer = (w: number, h: number): { img: CanvasImageSource; ctx: Ctx } | null => {
  const k = typeof OffscreenCanvas !== "undefined" ? new OffscreenCanvas(w, h) : typeof document !== "undefined" ? Object.assign(document.createElement("canvas"), { width: w, height: h }) : null;
  const x = k?.getContext("2d") as Ctx | null | undefined;
  return k && x ? { img: k as CanvasImageSource, ctx: x } : null;
};
let grass: { dpr: number; img: CanvasImageSource } | null = null;
/** Lays the grass over a box (px from the field's top left corner). */
function drawGrass(c: Ctx, x0: number, y0: number, x1: number, y1: number, dpr: number): void {
  if (grass?.dpr !== dpr) {
    const k = layer(Math.round(GRASS * dpr), Math.round(GRASS * dpr));
    if (!k) {
      c.fillStyle = "#559430"; // design-lint-ignore: game art
      return c.fillRect(x0, y0, x1 - x0, y1 - y0);
    }
    k.ctx.scale(dpr, dpr);
    paintGrass(k.ctx);
    grass = { dpr, img: k.img };
  }
  c.save();
  c.beginPath();
  c.rect(x0, y0, x1 - x0, y1 - y0);
  c.clip();
  for (let x = Math.floor(x0 / GRASS); x * GRASS < x1; x++) for (let y = Math.floor(y0 / GRASS); y * GRASS < y1; y++) c.drawImage(grass!.img, x * GRASS, y * GRASS, GRASS, GRASS);
  c.restore();
}

const grounds = new Map<string, CanvasImageSource | null>();
function paintGround(c: Ctx, v: ValleyView, key: OpMapKey, scale: number): void {
  if (!v.side) drawGrass(c, 0, 0, v.W, v.H, Math.min(3, seaDeviceScale(c)));
  drawRiver(c, v, riverPx(v));
  const roads = roadsPx(v, key).map(eased);
  // Where the two roads meet, one smooth sweep across, so the join has no notch.
  const sweep = eased(([[-1.5, -2.03], [-1.14, -2.11], [-0.6, -2.14], [0, -2.15], [0.6, -2.14], [1.14, -2.11], [1.5, -2.03]] as const).map((q) => at(v, q[0], q[1])));
  drawRoads(c, v, [sweep, ...roads]);
  const water = riverPx(v);
  for (const r of roads.slice(0, 2)) {
    const x = r.find((p) => p[1] > v.y0 - 0.2 * v.ky && p[1] < v.y0 + 0.2 * v.ky)?.[0] ?? v.x0;
    const w = water.reduce((a, b) => (Math.abs(b.x - x) < Math.abs(a.x - x) ? b : a));
    drawBridge(c, v, r, w.y, w.h);
  }
  // Bushes on the open grass at the sides, clear of everything.
  const clear = (x: number, y: number, r: number) =>
    roads.every((q) => q.every((p) => Math.hypot(p[0] - x, p[1] - y) > r + 27 * v.s)) &&
    opMap(key).pads.every((q) => { const p = ofUnits(v, q); return Math.hypot(p[0] - x, p[1] - y) > r + 32 * v.s; }) &&
    water.every((q) => Math.abs(q.x - x) > r || Math.abs(q.y - y) > r + q.h);
  let set = 0;
  const [cx, cy] = ofUnits(v, opMap(key).core);
  for (let i = 0; i < 160 && set < 7; i++) {
    const x = rand(i, 71) * v.W, y = v.y0 - (2.9 - 8.6 * rand(i, 72)) * v.ky;
    if (y < 60 * v.s || y > v.H - 60 * v.s || Math.abs(x - cx) < 84 * v.s && Math.abs(y - cy) < 90 * v.s || !clear(x, y, 14 * v.s)) continue;
    stamp(c, sprite("bush", i % 7, scale), x, y, v.s * (0.75 + 0.35 * rand(i, 73)));
    set += 1;
  }
  for (const q of opMap(key).pads) {
    const p = ofUnits(v, q);
    stamp(c, sprite("socket", 0, scale), p[0], p[1], v.s);
  }
}
function drawGround(c: Ctx, v: ValleyView, key: OpMapKey): void {
  const dpr = Math.min(3, seaDeviceScale(c));
  const id = `${key}|${v.W}|${v.H}|${v.y0}|${dpr}`;
  let img = grounds.get(id);
  if (img === undefined) {
    const k = layer(Math.max(1, Math.round(v.W * dpr)), Math.max(1, Math.round(v.H * dpr)));
    if (k) {
      k.ctx.scale(dpr, dpr);
      paintGround(k.ctx, v, key, clamp(Math.round(dpr * v.s * 4) / 4, 0.5, 3));
    }
    img = k?.img ?? null;
    if (grounds.size >= 4) grounds.clear();
    grounds.set(id, img);
  }
  if (img) c.drawImage(img, 0, 0, v.W, v.H);
  else paintGround(c, v, key, 1);
}

/* ================================ Light ================================ */

function glow(c: Ctx, x: number, y: number, r: number, hex: string, a: number): void {
  if (a <= 0.004 || r <= 0.4) return;
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, rgba(hex, a));
  g.addColorStop(0.45, rgba(hex, a * 0.45));
  g.addColorStop(1, rgba(hex, 0));
  c.fillStyle = g;
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.fill();
}
function star(c: Ctx, x: number, y: number, r: number, a: number): void {
  if (a <= 0.01) return;
  c.save();
  c.globalAlpha = a;
  c.fillStyle = "#FFFFFF";
  c.beginPath();
  for (let i = 0; i < 8; i++) {
    const t = (i / 8) * TAU, q = i % 2 ? r * 0.2 : r;
    c.lineTo(x + Math.cos(t) * q, y + Math.sin(t) * q);
  }
  c.closePath();
  c.fill();
  c.restore();
}
/** A ring lying on the ground round (x, y), from the top, clockwise, `from` to `to` of the way. */
function hoop(c: Ctx, x: number, y: number, r: number, col: string, w: number, from = 0, to = 1): void {
  if (to <= from) return;
  c.strokeStyle = col;
  c.lineWidth = w;
  c.beginPath();
  c.ellipse(x, y, r, r * SEE_Y, 0, -Math.PI / 2 + from * TAU, -Math.PI / 2 + to * TAU);
  c.stroke();
}
const lineOf = (c: Ctx, p: readonly P2[], w: number, col: string) => {
  trace(c, p);
  c.lineWidth = w;
  c.strokeStyle = col;
  c.stroke();
};

/* ================================ Display memory ================================ */

/** What the drawing remembers between frames of one run: guns' headings, hits, blasts. Never read by the sim. */
export interface ValleyMemory {
  tick: number;
  aim: number[];
  /** Pad occupancy at the last draw and the first tick of a new build. */
  installed: number[];
  builtAt: number[];
  /** Which raiders and towers show their painted picture mirrored. */
  face: boolean[];
  side: boolean[];
  hp: number[];
  hit: number[];
  shells: number[];
  blasts: { x: number; y: number; r: number; t: number; sky: boolean }[];
  warmed: string;
  /** When the run's end was first drawn (ms), so its last blasts burn out. */
  endAt: number;
}
export const newValleyMemory = (): ValleyMemory => ({ tick: -1, aim: [], installed: [], builtAt: [], face: [], side: [], hp: [], hit: [], shells: [], blasts: [], warmed: "", endAt: 0 });
const stray = newValleyMemory();

function remember(mem: ValleyMemory, s: OpState): void {
  if (s.tick < mem.tick || s.hp.length !== mem.hp.length) Object.assign(mem, { ...newValleyMemory(), hp: [...s.hp], warmed: mem.warmed });
  if (s.tick === mem.tick) return;
  s.tw.forEach((kind, i) => {
    if (kind >= 0 && mem.installed[i] === -1) mem.builtAt[i] = s.tick;
    mem.installed[i] = kind;
  });
  s.hp.forEach((h, i) => {
    if (h + s.sh[i]! < mem.hp[i]!) mem.hit[i] = s.tick;
    mem.hp[i] = h + s.sh[i]!;
  });
  const now = new Set<string>();
  for (let k = 0; k + 5 < s.shells.length; k += 6) now.add(`${s.shells[k]}:${s.shells[k + 5]}`);
  for (let k = 0; k + 5 < mem.shells.length; k += 6)
    if (!now.has(`${mem.shells[k]}:${mem.shells[k + 5]}`)) mem.blasts.push({ x: m(mem.shells[k + 1]!), y: m(mem.shells[k + 2]!), r: m(mem.shells[k + 3]!), t: s.tick, sky: mem.shells[k + 4]! > 0 });
  mem.blasts = mem.blasts.filter((b) => s.tick - b.t < 34);
  mem.shells = [...s.shells];
  mem.tick = s.tick;
}

/* ================================ Raiders ================================ */

const KINDS: readonly Model[] = ["inf1", "bike", "car", "heli", "car0"];
/** Where a raider stands (px), the way it faces (a step), and how far it is along its road. */
function placed(v: ValleyView, deal: OpDeal, s: OpState, i: number): { x: number; y: number; step: number } {
  const [ux, uy] = opOrbXY(deal, s, i);
  const p = opMap(opMapKeyAt(s)).paths[deal.orbs[i]!.path]!;
  const d = s.d[i]! >> 4;
  const [a, b] = [ofUnits(v, opPathAt(p, d - 190)), ofUnits(v, opPathAt(p, d + 190))];
  const q = at(v, m(ux), m(uy));
  return { x: q[0], y: q[1], step: stepOf(b[0] - a[0], b[1] - a[1]) };
}
function modelOf(ty: number, dist: number, shield: boolean, held: boolean): Model {
  // The stride goes by the ground covered, so nobody slides: a frozen or halted raider stands still.
  const f = held ? 1 : Math.floor(dist / 150);
  if (ty === 0) return (f & 1 ? "inf1" : f & 2 ? "inf2" : "inf0");
  if (ty === 4) return `${shield ? "car" : "bare"}${(f >> 1) & 1}` as Model;
  return KINDS[ty]!;
}
function rotor(c: Ctx, x: number, y: number, step: number, tick: number, s: number, still: boolean, R = HELI_ROTOR * s): void {
  const yaw = (step / STEPS) * TAU;
  const hx = x + (HELI_HUB[0] * Math.cos(yaw)) * s, hy = y - (HELI_HUB[0] * Math.sin(yaw) * SEE_Y + (HELI_HUB[2] + 3) * SEE_Z) * s;
  c.save();
  c.fillStyle = "rgba(20,24,28,0.14)";
  c.beginPath();
  c.ellipse(hx, hy, R, R * SEE_Y, 0, 0, TAU);
  c.fill();
  const turn = still ? 0.5 : tick * 0.62;
  for (let i = 0; i < 4; i++) {
    const a = turn + (i * TAU) / 4;
    const [ux, uy] = [Math.cos(a), Math.sin(a) * SEE_Y];
    const [nx, ny] = [-Math.sin(a) * 2.1 * s, Math.cos(a) * SEE_Y * 2.1 * s];
    const blade = (r0: number, r1: number, col: string) => {
      trace(c, [[hx + ux * r0 + nx, hy + uy * r0 + ny], [hx + ux * r1 + nx, hy + uy * r1 + ny], [hx + ux * r1 - nx, hy + uy * r1 - ny], [hx + ux * r0 - nx, hy + uy * r0 - ny]]);
      c.closePath();
      c.fillStyle = col;
      c.fill();
    };
    blade(3 * s, R, "#22272B"); // design-lint-ignore: game art
    blade(R * 0.84, R, "#EFDDB2"); // design-lint-ignore: game art
  }
  c.fillStyle = "#E2342A"; // design-lint-ignore: game art
  c.beginPath();
  c.arc(hx, hy, 3.6 * s, 0, TAU);
  c.fill();
  c.restore();
}
/** The block of ice round a frozen raider. */
function iceBlock(c: Ctx, x: number, y: number, r: number, i: number): void {
  const pts: P2[] = [[-0.62, -0.92], [0.34, -0.98], [0.94, -0.3], [0.78, 0.5], [0.1, 0.86], [-0.72, 0.52], [-1, -0.22]].map(([a, b], k) => [x + a! * r * (0.95 + 0.1 * rand(i, k)), y + b! * r]);
  c.save();
  trace(c, pts);
  c.closePath();
  const g = c.createLinearGradient(x - r, y - r, x + r, y + r);
  g.addColorStop(0, "rgba(232,253,255,0.62)");
  g.addColorStop(0.5, "rgba(120,206,226,0.4)");
  g.addColorStop(1, "rgba(70,170,206,0.52)");
  c.fillStyle = g;
  c.fill();
  c.lineJoin = "round";
  c.strokeStyle = "rgba(190,250,255,0.95)";
  c.lineWidth = Math.max(1.2, r * 0.07);
  c.stroke();
  c.strokeStyle = "rgba(240,255,255,0.85)";
  c.lineWidth = Math.max(0.8, r * 0.045);
  trace(c, [pts[1]!, [x + 0.46 * r, y + 0.16 * r], pts[3]!]);
  c.moveTo(x + 0.46 * r, y + 0.16 * r);
  c.lineTo(x - 0.2 * r, y + 0.36 * r);
  c.stroke();
  c.fillStyle = "rgba(255,255,255,0.4)";
  trace(c, [pts[0]!, [x - 0.1 * r, y - 0.9 * r], [x - 0.62 * r, y - 0.1 * r], [x - 0.82 * r, y - 0.3 * r]]);
  c.fill();
  c.restore();
}
function smoke(c: Ctx, x: number, y: number, r: number, t: number, a: number): void {
  for (let i = 0; i < 4; i++) {
    const f = (t + i / 4) % 1;
    glow(c, x + Math.sin(i * 2.4 + f * 3) * r * 0.3 + f * r * 0.5, y - f * r * 1.7, r * (0.4 + 0.6 * f), "#3A3734", a * (1 - f) * 0.5); // design-lint-ignore: game art
  }
}
/** A blast: a hot flash, flame lobes and the smoke they leave. */
function blast(c: Ctx, x: number, y: number, r: number, t: number, seed: number): void {
  if (t < 0 || t >= 1) return;
  const hot = 1 - smooth(0, 0.5, t);
  for (let i = 0; i < 7; i++) {
    const a = rand(i, seed) * TAU, d = r * (0.2 + 0.62 * t) * rand(i, seed + 1), q = r * (0.24 + 0.34 * t) * (0.7 + 0.5 * rand(i, seed + 2));
    glow(c, x + Math.cos(a) * d, y + Math.sin(a) * d * 0.8 - t * r * 0.7, q * 1.5, "#4A4238", 0.4 * smooth(0.12, 0.4, t) * (1 - smooth(0.5, 1, t))); // design-lint-ignore: game art
  }
  for (let i = 0; i < 6; i++) {
    const a = rand(i, seed + 5) * TAU, d = r * 0.5 * smooth(0, 0.4, t);
    glow(c, x + Math.cos(a) * d, y + Math.sin(a) * d * 0.8, r * 0.52, i % 2 ? "#FF7A1E" : "#FFB53A", 0.95 * hot); // design-lint-ignore: game art
  }
  glow(c, x, y, r * 0.7, "#FFF6CE", hot * (1 - smooth(0.1, 0.4, t))); // design-lint-ignore: game art
}

/* ================================ Towers ================================ */

const barrelOf = (kind: number, path: number): { x: number; z: number; ys: readonly number[] } =>
  kind === 0 ? (path === 1 ? { x: 38, z: 30, ys: [0] } : { x: 26, z: 29, ys: [4.4, -4.4] }) : kind === 1 ? { x: 18, z: 25, ys: [0] } : { x: path === 1 ? 20 : 15, z: path === 1 ? 46 : 38, ys: [0] };
interface Gun { p: number; x: number; y: number; step: number; off: number; mir: boolean }
const paintName = (kind: number, path: number): PaintName => TOWER_PAINT[kind]![path + 1]!;
/** The muzzle's screen point for a gun at a heading. */
function muzzle(v: ValleyView, g: Gun, kind: number, path: number, k = 0): P2 {
  const b = barrelOf(kind, path), yaw = (g.step / STEPS) * TAU, oy = b.ys[k % b.ys.length]!, name = paintName(kind, path), art = paintOf(name) ? PIECES[name] : null;
  if (art?.mouth) return [g.x + (g.mir ? -1 : 1) * (art.mouth[0] - art.at[0]) * art.k * v.s, g.y + (art.mouth[1] - art.at[1]) * art.k * v.s];
  const far = !art ? b.x : path === 0 ? 21 : path === 1 ? 35 : b.x;
  const [gx, gy] = [far * Math.cos(yaw) - oy * Math.sin(yaw), far * Math.sin(yaw) + oy * Math.cos(yaw)];
  return [g.x + gx * v.s, g.y - (gy * SEE_Y + b.z * SEE_Z) * v.s];
}
/** The painted helicopter's rotor (units). */
const PAINT_ROTOR = 32;
/** How far over its mount a painted gun turns (units up the screen): the Bolt's barrels stand at 29. */
const GUN_UP = 29 * SEE_Z;
/** A tower's gun: its painted picture, or its solid until that has come. `off` 0 to 1 is the power gone. */
function drawGun(c: Ctx, S: Scene, kind: number, path: number, step: number, mir: boolean, x: number, y: number, s: number, off: number): void {
  const name = paintName(kind, path), art = paintOf(name), alpha = c.globalAlpha;
  if (art) {
    const up = kind === 0 ? GUN_UP * s : 0, deg = (step / STEPS) * 360;
    const at = (img: CanvasImageSource, dx: number, dy: number) => drawPaint(c, name, img, x + dx * s, y - up + dy * s, s, deg, mir, art.w, art.h);
    c.globalAlpha = alpha * 0.3;
    at(art.shade, 7, 6 + (kind === 0 ? GUN_UP * 0.5 : 0));
    c.globalAlpha = alpha;
    if (off < 0.98) at(art.img, 0, 0);
    c.globalAlpha = alpha * off;
    if (off > 0.02) at(art.off, 0, 0);
    c.globalAlpha = alpha;
    return;
  }
  const k = `gun${kind}${path + 1}` as Model;
  if (off < 0.98) stamp(c, sprite(k, step, S.scale), x, y, s, rest(step));
  if (off > 0.02) {
    c.globalAlpha = alpha * off;
    stamp(c, sprite(k, step, S.scale, true), x, y, s, rest(step));
    c.globalAlpha = alpha;
  }
}
/** A raider's painted picture over its ground point: how far up the screen its middle stands (units). */
const RAIDER_UP = [7, 12.3, 7.7, (HELI_Z + 28) * SEE_Z, 7.5] as const;
function drawRaider(c: Ctx, art: Paint, ty: number, x: number, y: number, s: number, step: number, mir: boolean, shade: boolean): void {
  const name = RAIDER_PAINT[ty]!, deg = (step / STEPS) * 360, up = RAIDER_UP[ty]! * s, alpha = c.globalAlpha;
  if (shade) {
    c.globalAlpha = alpha * 0.34;
    const [dx, dy] = ty === OP_FLYER ? [21, 9] : [5.5, -RAIDER_UP[ty]! + 4];
    drawPaint(c, name, art.shade, x + dx * s, y + dy * s, s, deg, mir, art.w, art.h);
    c.globalAlpha = alpha;
  }
  drawPaint(c, name, art.img, x, y - up, s, deg, mir, art.w, art.h);
  if (ty !== 2) return;
  for (const p of CAR_AERIALS) {
    const [ax, ay] = paintSpot(name, p, x, y - up, s, deg, mir);
    lineOf(c, [[ax, ay], [ax, ay - 15 * s]], 1.2 * s, "#26282B"); // design-lint-ignore: game art
  }
}
/** The heading a tower wants: its target, a shell's mark, or the nearest raider in reach. */
function wanted(v: ValleyView, deal: OpDeal, s: OpState, p: number, x: number, y: number): number | null {
  const kind = s.tw[p]!;
  let mark: P2 | null = null;
  const tg = s.tgt[p]!;
  if (kind === 0 && tg >= 0 && s.st[tg] === 1) mark = [placed(v, deal, s, tg).x, placed(v, deal, s, tg).y];
  if (kind === 2) for (let k = 0; k + 5 < s.shells.length; k += 6) if (s.shells[k + 5] === p) mark = ofUnits(v, [s.shells[k + 1]!, s.shells[k + 2]!]);
  if (!mark) {
    let best = (m(OP_RANGE[kind]!) * 1.25) ** 2;
    const q = opMap(opMapKeyAt(s)).pads[p]!;
    s.st.forEach((st, i) => {
      if (st !== 1) return;
      const [ux, uy] = opOrbXY(deal, s, i);
      const d = m(ux - q[0]) ** 2 + m(uy - q[1]) ** 2;
      if (d < best) {
        best = d;
        mark = ofUnits(v, [ux, uy]);
      }
    });
  }
  return mark ? stepOf(mark[0] - x, mark[1] - y) : null;
}
function hammer(c: Ctx, x: number, y: number, s: number): void {
  c.save();
  c.translate(x, y - 1 * s);
  c.rotate(0.62);
  c.shadowColor = "rgba(20,16,6,0.5)";
  c.shadowBlur = 2 * s;
  c.fillStyle = "#F6F0DC"; // design-lint-ignore: game art
  c.beginPath();
  c.roundRect(-8 * s, -8.5 * s, 16 * s, 7 * s, 1.2 * s);
  c.roundRect(-2.2 * s, -3 * s, 4.4 * s, 14 * s, 1 * s);
  c.fill();
  c.restore();
}

/* ================================ The base ================================ */

function heart(c: Ctx, x: number, y: number, r: number, full: boolean, pop: number): void {
  const q = r * (1 + 0.5 * pop);
  c.beginPath();
  c.moveTo(x, y + q * 0.95);
  c.bezierCurveTo(x - q * 1.75, y - q * 0.2, x - q * 0.85, y - q * 1.35, x, y - q * 0.45);
  c.bezierCurveTo(x + q * 0.85, y - q * 1.35, x + q * 1.75, y - q * 0.2, x, y + q * 0.95);
  c.closePath();
  c.lineJoin = "round";
  c.strokeStyle = full ? "#5A2E10" : "#5E6A74"; // design-lint-ignore: game art
  c.lineWidth = r * 0.72;
  c.stroke();
  if (full) {
    const g = c.createLinearGradient(0, y - q, 0, y + q);
    g.addColorStop(0, "#FFE680"); // design-lint-ignore: game art
    g.addColorStop(0.5, "#FFC02E"); // design-lint-ignore: game art
    g.addColorStop(1, "#E08A10"); // design-lint-ignore: game art
    c.fillStyle = g;
  } else c.fillStyle = "#1C242C"; // design-lint-ignore: game art
  c.fill();
  if (full) {
    c.fillStyle = "rgba(255,255,255,0.75)";
    c.beginPath();
    c.ellipse(x - q * 0.5, y - q * 0.46, q * 0.27, q * 0.19, -0.6, 0, TAU);
    c.fill();
  }
}
/** The crystal: `tail` 0 set in its bowl to 1 lifted clear, `dark` 0 whole to 1 out, `crack` light in its crack. */
function crystal(c: Ctx, x: number, y: number, s: number, tail: number, dark: number, crack: number, hot: number): void {
  const q = (a: number, b: number): P2 => [x + a * s, y + b * s];
  const tone = (hex: string, k = 1): string => {
    const n = parseInt(hex.slice(1), 16);
    const mix = (v: number, d: number) => Math.round(lerp(v * k, d, dark));
    return `rgb(${mix(n >> 16, 20)},${mix((n >> 8) & 255, 24)},${mix(n & 255, 38)})`;
  };
  const foot = q(0, lerp(2.6, 12, tail));
  const F: [P2[], string][] = [
    [[q(-12.5, -10.7), q(-9.4, -20.4), q(0, -22.4), q(0, -8)], "#45D2DC"], // design-lint-ignore: game art
    [[q(0, -22.4), q(4.3, -23.5), q(13.7, -15), q(11.3, -10), q(0, -8)], "#2FBFD0"], // design-lint-ignore: game art
    [[q(-11.7, -10.3), q(0, -20.8), q(-4.7, -10.7)], "#C4FCFF"], // design-lint-ignore: game art
    [[q(11.3, -10.7), q(0, -20.8), q(4.7, -10.7)], "#B4F8FF"], // design-lint-ignore: game art
    [[q(-11.7, -10.3), q(-4.7, -10.7), foot], "#4F9CFA"], // design-lint-ignore: game art
    [[q(11.3, -10.7), q(4.7, -10.7), foot], "#3354F0"], // design-lint-ignore: game art
    [[q(0, -20.8), q(-4.7, -10.7), foot], "#FFFFFF"], // design-lint-ignore: game art
    [[q(0, -20.8), q(4.7, -10.7), foot], "#5FF4FF"], // design-lint-ignore: game art
  ];
  c.save();
  c.globalAlpha *= 1 - dark;
  for (const [p, col] of F) {
    trace(c, p);
    c.closePath();
    c.fillStyle = tone(col);
    c.fill();
  }
  c.restore();
  if (dark > 0.1 || crack > 0) {
    const z: P2[] = [q(-4, -19), q(-1.5, -12), q(-3, -6), q(4.5, -1), q(2, 1.5)];
    c.lineJoin = "round";
    if (hot > 0.01) {
      lineOf(c, z, 5 * s, `rgba(255,96,40,${0.4 * hot})`);
      lineOf(c, z, 2 * s, `rgba(255,170,110,${hot})`);
    }
    if (crack > 0.01) {
      glow(c, x, y - 5 * s, 26 * s, "#DDF3FF", 0.26 * crack); // design-lint-ignore: game art
      lineOf(c, z, 6.5 * s, `rgba(214,238,255,${0.5 * crack})`);
      lineOf(c, z, 3.4 * s, `rgba(255,255,255,${crack})`);
    }
  }
}
interface BaseLook {
  /** -1: none (outpostRev 3 draws the base's health itself). */
  hearts: number;
  /** Win: the crystal's lift, 0 to 1. Loss: how far it has gone out; the light in its crack; the red heat in it. */
  lift?: number;
  dark?: number;
  crack?: number;
  hot?: number;
  pop?: number;
}
function drawBase(c: Ctx, v: Pick<ValleyView, "s">, x: number, y: number, look: BaseLook, scale: number, t: number): void {
  const s = v.s, lift = look.lift ?? 0, dark = look.dark ?? 0;
  // Its shade on the grass, broad and soft, down to the right.
  for (let i = 0; i < 12; i++) {
    c.fillStyle = "rgba(10,26,20,0.046)";
    c.beginPath();
    c.roundRect(x + (10 - 70 + i * 1.3) * s, y + (10 - 40 + i * 1.3) * s, 2 * (70 - i * 1.3) * s, 2 * (40 - i * 1.3) * s, (24 - i * 1.3) * s);
    c.fill();
  }
  stamp(c, sprite("base", 0, scale), x, y, s);
  const by = y - 15.5 * SEE_Z * s;
  // The bowl.
  const g = c.createLinearGradient(x + 14 * s, by - 14 * s, x - 6 * s, by + 18 * s);
  g.addColorStop(0, "#1B4E6C"); // design-lint-ignore: game art
  g.addColorStop(0.5, "#1F4254"); // design-lint-ignore: game art
  g.addColorStop(1, "#1C2530"); // design-lint-ignore: game art
  c.fillStyle = g;
  c.beginPath();
  c.ellipse(x, by, 21 * s, 17.4 * s, 0, 0, TAU);
  c.fill();
  c.fillStyle = "rgba(190,226,240,0.34)";
  for (let i = 0; i < 26; i++) {
    const a = rand(i, 201) * TAU, r = Math.sqrt(rand(i, 202)) * 18;
    c.fillRect(x + Math.cos(a) * r * s, by + Math.sin(a) * r * 0.8 * s, 0.7 * s, 0.7 * s);
  }
  // The bowl's two gold fins.
  for (const k of [-1, 1]) {
    trace(c, [[-19.2, -7], [-13.1, -2.6], [-11.3, 0.9], [-14.8, 3.5], [-17.5, 0.9]].map(([a, b]): P2 => [x + k * a! * s, by + b! * s]));
    c.closePath();
    c.fillStyle = "#97793A"; // design-lint-ignore: game art
    c.fill();
    lineOf(c, [[x - k * 18.4 * s, by - 5.6 * s], [x - k * 13.6 * s, by + 2 * s]], 0.5 * s, "rgba(214,190,130,0.6)");
  }
  if (dark > 0.01) {
    // Out: the crystal is a dark dome over a cracked bowl.
    c.save();
    c.globalAlpha *= dark;
    c.fillStyle = "#0E1524"; // design-lint-ignore: game art
    c.beginPath();
    c.ellipse(x, by - 13 * s, 18 * s, 20 * s, 0, 0, TAU);
    c.fill();
    c.fillStyle = "#141828"; // design-lint-ignore: game art
    c.beginPath();
    c.ellipse(x, by, 21 * s, 17.4 * s, 0, 0, TAU);
    c.fill();
    for (const l of [[-20, -4, -9, -9, -1, -7, 8, -11, 19, -5], [-9, -9, -11, 1, -4, 6, -7, 15], [-11, 1, -20, 3], [-1, -7, 3, 0, 12, 2, 20, 0], [3, 0, -4, 6], [12, 2, 9, 10, 13, 14], [3, 0, 4, 9, 9, 10], [4, 9, 1, 17]])
      lineOf(c, Array.from({ length: l.length / 2 }, (_, i): P2 => [x + l[i * 2]! * s, by + l[i * 2 + 1]! * s]), 0.8 * s, "rgba(70,120,180,0.6)");
    c.restore();
  }
  if (lift > 0) {
    c.fillStyle = `rgba(150,214,226,${0.62 * lift})`;
    c.beginPath();
    c.ellipse(x, by, 21 * s, 17.4 * s, 0, 0, TAU);
    c.fill();
    c.beginPath();
    c.ellipse(x, by - 13 * s, 15 * s, 18 * s, 0, 0, TAU);
    c.fillStyle = `rgba(150,214,226,${0.4 * lift})`;
    c.fill();
    glow(c, x, by, 30 * s, CYAN, 0.42 * lift);
  }
  c.save();
  if (dark < 0.9) hoop(c, x, by, 21.4 * s, `rgba(80,232,250,${0.2 * (1 - dark)})`, 6 * s);
  hoop(c, x, by, 21.4 * s, dark > 0.5 ? "#4FA9B8" : "#6CF6FF", lerp(3.4, 1.6, dark) * s); // design-lint-ignore: game art
  c.restore();
  if (dark < 0.9) glow(c, x, by - 16 * s, 34 * s, "#D8F6FF", (0.42 + 0.06 * Math.sin(t * 0.05)) * (1 - dark)); // design-lint-ignore: game art
  if (lift > 0) {
    // Light standing between the bowl and the crystal.
    const top = by - 34 * s * lift;
    const b = c.createLinearGradient(0, top, 0, by + 6 * s);
    b.addColorStop(0, rgba(CYAN, 0));
    b.addColorStop(1, rgba(CYAN, 0.5 * lift));
    c.fillStyle = b;
    trace(c, [[x - 8 * s, top], [x + 8 * s, top], [x + 16 * s, by + 4 * s], [x - 16 * s, by + 4 * s]]);
    c.fill();
    for (let i = -1; i <= 1; i++) lineOf(c, [[x + i * 8.6 * s, top + 2 * s], [x + i * 8.6 * s, by - 1 * s]], 1.2 * s, `rgba(90,226,246,${0.9 * lift})`);
    hoop(c, x, by - 2 * s, 18.6 * s, `rgba(255,255,255,${0.75 * lift})`, 1.1 * s);
  }
  crystal(c, x, by - 2 * s - 40 * s * lift, s * lerp(1.12, 1.06, lift), lift, dark, look.crack ?? 0, look.hot ?? 0);
  if (lift > 0.5) star(c, x + 11 * s, by - 58 * s * lift, 8 * s, (lift - 0.5) * 2 * (0.75 + 0.25 * Math.sin(t * 0.08)));
  if (look.hearts >= 0) for (let i = 0; i < OP_HEARTS; i++) heart(c, x + (i - 1.5) * 15.7 * s, y + 29.4 * s, 6.2 * s, i < look.hearts, i === look.hearts - 1 ? look.pop ?? 0 : 0);
}

/* ================================ The world ================================ */

interface Scene {
  v: ValleyView;
  deal: OpDeal;
  key: OpMapKey;
  scale: number;
  still: boolean;
  mem: ValleyMemory;
  /** The selected socket (−1 none). */
  sel: number;
  /** Ticks since the run ended, so its last blasts burn out in the finish; and how far its raiders have gone (0 to 1). */
  past?: number;
  gone?: number;
  /** Per tower: how dark (0 lit, 1 off) and how strong the relit ring round it is. */
  off?: (p: number) => number;
  look?: BaseLook;
}

function drawTowerPad(c: Ctx, S: Scene, s: OpState, p: number, x: number, y: number, off: number): void {
  const { v } = S, kind = s.tw[p]!, col = VALLEY_TOWER[kind]!;
  const age = s.tick - (S.mem.builtAt[p] ?? -99);
  if (!S.still && !s.ended && age >= 0 && age < 21) {
    const t = age / 21;
    hoop(c, x, y, (20 + 18 * t) * v.s, rgba(col, (1 - t) ** 2), (4 - 3 * t) * v.s);
    glow(c, x, y, 45 * v.s, col, 0.7 * (1 - t));
  }
  stamp(c, sprite("mount", 0, S.scale), x, y, v.s);
  if (off > 0.02) return;
  // The special's charge round the turntable: a full bright ring when it is ready.
  const f = 1 - s.cd[p]! / opCrossingCooldown(kind, s.br[p]!);
  const ry = y - 3 * v.s;
  hoop(c, x, ry, 21.4 * v.s, "rgba(20,24,20,0.62)", 4.6 * v.s);
  if (f >= 1 && !s.ended) {
    const beat = S.still ? 1 : 0.82 + 0.18 * Math.sin(s.tick * 0.13);
    hoop(c, x, ry, 24 * v.s, rgba(col, 0.32 * beat), 9 * v.s);
    hoop(c, x, ry, 21.4 * v.s, col, 4.2 * v.s);
    hoop(c, x, ry, 25.4 * v.s, rgba(PALE[kind]!, 0.95 * beat), 2.6 * v.s);
  } else hoop(c, x, ry, 21.4 * v.s, col, 3.6 * v.s, 0, f);
}

function drawWorld(c: Ctx, S: Scene, s: OpState): void {
  const { v, deal, mem } = S;
  const mp = opMap(S.key);
  drawGround(c, v, S.key);
  if (!S.still && !s.ended) {
    // The river's glints drift with the water.
    const mid = riverPx(v);
    c.fillStyle = "rgba(235,255,252,0.5)";
    for (let i = 0; i < 12; i++) {
      const t = (s.tick * 0.0016 + rand(i, 91)) % 1;
      const q = mid[Math.floor(t * (mid.length - 1))]!, f = -0.6 + 1.3 * rand(i, 92), r = Math.abs(q.x - v.x0) / v.kx;
      if (r > 0.6 && r < 1.7) continue;
      c.globalAlpha = Math.sin(t * Math.PI * 6) ** 2 * 0.7;
      c.fillRect(q.x - 5 * v.s, q.y + f * q.h, 10 * v.s, 1.1 * v.s);
    }
    c.globalAlpha = 1;
  }
  const guns: Gun[] = [];
  mp.pads.forEach((q, p) => {
    const [x, y] = ofUnits(v, q);
    if (S.sel === p) {
      hoop(c, x, y, 30 * v.s, rgba(GOLD, 0.35), 7 * v.s);
      hoop(c, x, y, 30 * v.s, GOLD, 2.6 * v.s);
    }
    if (s.tw[p]! < 0) return hammer(c, x, y, v.s);
    const off = S.off?.(p) ?? 0;
    drawTowerPad(c, S, s, p, x, y, off);
    const to = s.ended ? null : wanted(v, deal, s, p, x, y);
    let a = mem.aim[p];
    if (a === undefined) a = to ?? stepOf(v.x0 - x, v.y0 + 1.4 * v.ky - y);
    else if (to !== null) {
      const d = ((((to - a) % STEPS) + STEPS * 1.5) % STEPS) - STEPS / 2;
      a += S.still ? d : clamp(d, -1.2, 1.2);
    }
    mem.aim[p] = a;
    const mir = mirrored(paintName(s.tw[p]!, s.br[p]!), (a / STEPS) * 360, S.still ? undefined : mem.side[p]);
    mem.side[p] = mir;
    guns.push({ p, x, y, step: a, off, mir });
  });
  // Everything that stands, far to near; flyers over all of it.
  const things: { y: number; draw: () => void }[] = [];
  const now = s.tick + (S.past ?? 0), left = 1 - (S.gone ?? 0);
  for (const g of guns)
    things.push({ y: g.y, draw: () => {
      const kind = s.tw[g.p]!;
      const since = s.tick - s.shot[g.p]!;
      const kick = kind !== 1 && since >= 0 && since < 8 && !S.still ? (1 - since / 8) * (kind === 2 ? 4 : 2.4) * v.s : 0;
      const yaw = (g.step / STEPS) * TAU;
      const rise = s.tick - s.built[g.p]!;
      const pop = !S.still && rise >= 0 && rise < 14 ? 0.7 + 0.3 * smooth(0, 14, rise) + 0.1 * Math.sin((rise / 14) * Math.PI) : 1;
      const [px, py] = [g.x - Math.cos(yaw) * kick, g.y + Math.sin(yaw) * SEE_Y * kick];
      drawGun(c, S, kind, s.br[g.p]!, g.step, g.mir, px, py, v.s * pop, g.off);
    } });
  const [cx, cy] = ofUnits(v, mp.core);
  things.push({ y: cy + 4, draw: () => drawBase(c, v, cx, cy, S.look ?? { hearts: s.hearts }, S.scale, S.still ? 0 : s.tick) });
  s.st.forEach((st, i) => {
    const o = deal.orbs[i]!;
    if (st === 2 && now - s.gone[i]! < 26) {
      const q = placed(v, deal, s, i);
      things.push({ y: q.y + 2, draw: () => blast(c, q.x, q.y - (o.ty === OP_FLYER ? 26 : 6) * v.s, 24 * v.s, (now - s.gone[i]!) / 26, i * 3) });
    }
    if (st !== 1 || left <= 0) return;
    const q = placed(v, deal, s, i);
    const frozen = opFrozen(s, i), fly = o.ty === OP_FLYER;
    const seen = clamp((s.d[i]! >> 4) / 260 + 0.15) * left;
    things.push({ y: q.y + (fly ? 9999 : 0), draw: () => {
      // A carrier whose shield has broken has no painted picture: it goes back to its solid.
      const art = o.ty === 4 && s.sh[i]! <= 0 ? null : paintOf(RAIDER_PAINT[o.ty]!);
      // It keeps the size of the picture it had.
      const big = o.ty === 4 && !art && paintOf("carrier") ? 1.22 : 1;
      const sp = art ? null : sprite(modelOf(o.ty, s.d[i]! >> 4, s.sh[i]! > 0, frozen), q.step, S.scale);
      const spin = o.ty === 0 || o.ty === 4 ? 0 : rest(q.step);
      const mir = mirrored(RAIDER_PAINT[o.ty]!, (q.step / STEPS) * 360, S.still ? undefined : mem.face[i]);
      mem.face[i] = mir;
      // The march goes by the ground covered, so nobody slides on the spot: a frozen or halted raider stands still.
      const bob = (o.ty === 0 || o.ty === 4) && !frozen && !S.still ? Math.abs(Math.sin((s.d[i]! >> 4) / 95)) * 1.3 * v.s : 0;
      const put = (shade: boolean) => (art ? drawRaider(c, art, o.ty, q.x, q.y - bob, v.s, q.step, mir, shade) : stamp(c, sp, q.x, q.y, v.s * big, spin));
      c.globalAlpha = seen;
      put(true);
      const since = s.tick - (mem.hit[i] ?? -99);
      if (since < 7 && !S.still) {
        // A hit: the raider flares white for a blink.
        c.globalCompositeOperation = "lighter";
        c.globalAlpha = seen * 0.55 * (1 - since / 7);
        put(false);
        c.globalCompositeOperation = "source-over";
      }
      c.globalAlpha = 1;
      if (left < 1) return;
      // A shield flashes at its surface, a body hit throws a short fan of
      // sparks. Anchor both to the marching unit rather than the old tile.
      if (!S.still && since >= 0 && since < 10) {
        const t = since / 10, h = q.y - (fly ? 26 : 9) * v.s;
        c.save();
        c.globalAlpha = seen * (1 - t);
        if (s.sh[i]! > 0) hoop(c, q.x, h, (12 + t * 7) * v.s, CYAN, 2 * v.s);
        else {
          c.strokeStyle = frozen ? CYAN : GOLD;
          c.lineWidth = 1.5 * v.s;
          c.beginPath();
          for (let j = -1; j <= 1; j++) {
            const x = q.x + (j * 11 + (i % 3 - 1) * 4) * t * v.s;
            const y = h - (20 - j * j * 6) * (2 * t - t * t) * v.s;
            c.moveTo(x, y);
            c.lineTo(x + j * 3 * v.s, y - 4 * v.s);
          }
          c.stroke();
        }
        c.restore();
      }
      if (fly) rotor(c, q.x, q.y, q.step, frozen ? 0 : s.tick + i * 5, v.s, S.still, art ? PAINT_ROTOR * v.s : undefined);
      if (s.hp[i]! * 100 < o.hp * 45) smoke(c, q.x, q.y - (fly ? 32 : 14) * v.s, 13 * v.s, S.still ? 0.3 : ((s.tick + i * 9) % 60) / 60, 1);
      if (frozen) iceBlock(c, q.x, q.y - (fly ? 26 : 9) * v.s, (o.ty === 0 || o.ty === 4 ? 25 : 31) * v.s, i);
    } });
  });
  things.sort((a, b) => a.y - b.y);
  for (const t of things) t.draw();
  if (!s.ended) drawShots(c, S, s, guns);
}

function zigzag(c: Ctx, a: P2, b: P2, seed: number, w: number, col: string, s: number): void {
  const n = 6, l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  const p: P2[] = Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n, j = i === 0 || i === n ? 0 : (rand(i, seed) - 0.5) * 13 * s;
    return [lerp(a[0], b[0], t) - ((b[1] - a[1]) / l) * j, lerp(a[1], b[1], t) + ((b[0] - a[0]) / l) * j];
  });
  lineOf(c, p, w, col);
}

function drawShots(c: Ctx, S: Scene, s: OpState, guns: readonly Gun[]): void {
  const { v, deal, mem } = S, k = v.s;
  const spot = (i: number): P2 => {
    const q = placed(v, deal, s, i);
    return [q.x, q.y - (deal.orbs[i]!.ty === OP_FLYER ? 26 : 9) * k];
  };
  c.save();
  c.lineCap = c.lineJoin = "round";
  for (const g of guns) {
    const kind = s.tw[g.p]!, path = s.br[g.p]!, age = s.tick - s.shot[g.p]!;
    if (kind === 0 && age >= 0 && age <= 8) {
      const tg = s.tgt[g.p]!;
      const f = 1 - age / 9;
      const tubes = barrelOf(0, path).ys.length;
      for (let i = 0; i < tubes; i++) {
        const q = muzzle(v, g, 0, path, i), n = muzzle(v, g, 0, path, i);
        const yaw = (g.step / STEPS) * TAU, [ux, uy] = [Math.cos(yaw), -Math.sin(yaw) * SEE_Y];
        glow(c, n[0] + ux * 5 * k, n[1] + uy * 5 * k, 17 * k, "#FFB52E", 0.9 * f); // design-lint-ignore: game art
        const L = (23 - age * 1.6) * k;
        trace(c, [[q[0] - uy * 3.8 * k, q[1] + ux * 3.8 * k], [q[0] + ux * L, q[1] + uy * L], [q[0] + uy * 3.8 * k, q[1] - ux * 3.8 * k]]);
        c.closePath();
        c.fillStyle = `rgba(255,150,30,${f})`;
        c.fill();
        trace(c, [[q[0] - uy * 1.6 * k, q[1] + ux * 1.6 * k], [q[0] + ux * L * 0.62, q[1] + uy * L * 0.62], [q[0] + uy * 1.6 * k, q[1] - ux * 1.6 * k]]);
        c.closePath();
        c.fillStyle = `rgba(255,248,210,${f})`;
        c.fill();
      }
      if (tg >= 0 && s.st[tg] !== 0) {
        // The round itself crosses in the first ticks, its trail thinning behind it.
        const a = muzzle(v, g, 0, path), b = spot(tg), t = clamp((age + 1) / 4);
        const h: P2 = [lerp(a[0], b[0], t), lerp(a[1], b[1], t)], r: P2 = [lerp(a[0], b[0], Math.max(0, t - 0.34)), lerp(a[1], b[1], Math.max(0, t - 0.34))];
        lineOf(c, [a, h], 1.3 * k, `rgba(255,240,170,${0.75 * f})`);
        if (t < 1) {
          lineOf(c, [r, h], (path === 1 ? 6 : 4.4) * k, `rgba(255,170,30,${0.8})`);
          lineOf(c, [r, h], 1.8 * k, "rgba(255,250,214,0.95)");
        } else {
          glow(c, b[0], b[1], 11 * k, "#FFD36A", 0.9 * f); // design-lint-ignore: game art
          star(c, b[0], b[1], 7 * k, f);
        }
      }
    }
    if (kind === 1 && age >= 0 && age <= 13) {
      // The Frost bites everything in reach at once: a cold ring runs out, a beam goes to the nearest.
      const f = 1 - age / 14, r = m(OP_RANGE[1]!) * (0.35 + 0.65 * smooth(0, 13, age));
      c.strokeStyle = `rgba(150,240,255,${0.32 * f})`;
      c.lineWidth = 3 * k;
      c.beginPath();
      c.ellipse(g.x, g.y, r * v.kx, r * v.ky, 0, 0, TAU);
      c.stroke();
      let near = -1, best = (m(OP_RANGE[1]!) + 0.05) ** 2;
      const pad = opMap(S.key).pads[g.p]!;
      s.st.forEach((st, i) => {
        if (st !== 1) return;
        const [ux, uy] = opOrbXY(deal, s, i), d = m(ux - pad[0]) ** 2 + m(uy - pad[1]) ** 2;
        if (d < best) { best = d; near = i; }
      });
      if (near >= 0) {
        const a = muzzle(v, g, 1, path), b = spot(near);
        glow(c, a[0], a[1], 13 * k, "#9FF4FF", 0.8 * f); // design-lint-ignore: game art
        lineOf(c, [a, b], 10 * k, `rgba(60,214,246,${0.26 * f})`);
        lineOf(c, [a, b], 5 * k, `rgba(70,220,248,${0.8 * f})`);
        lineOf(c, [a, b], 1.8 * k, `rgba(240,255,255,${f})`);
      }
    }
    if (kind === 2 && age >= 0 && age <= 7) {
      const q = muzzle(v, g, 2, path);
      glow(c, q[0], q[1], 17 * k, "#FFB030", 0.9 * (1 - age / 8)); // design-lint-ignore: game art
      glow(c, q[0], q[1], 8 * k, "#FFF4C8", 1 - age / 8); // design-lint-ignore: game art
    }
  }
  const arcs = s.arcs ?? [];
  for (let j = 0; j < arcs.length; j += 6) {
    const age = s.tick - arcs[j]!;
    if (age < 0 || age > 8) continue;
    const hit = arcs.slice(j + 2, j + 6).filter((i) => i >= 0 && s.st[i] !== 0).map(spot);
    for (let i = 1; i < hit.length; i++) {
      zigzag(c, hit[i - 1]!, hit[i]!, arcs[j]! + i, 4.4 * k, `rgba(255,190,40,${0.45 * (1 - age / 9)})`, k);
      zigzag(c, hit[i - 1]!, hit[i]!, arcs[j]! + i, 1.7 * k, `rgba(255,248,200,${1 - age / 9})`, k);
    }
  }
  const mp = opMap(S.key);
  for (let j = 0; j + 5 < s.shells.length; j += 6) {
    const g = guns.find((q) => q.p === s.shells[j + 5]);
    if (!g) continue;
    const f = clamp(1 - (s.shells[j]! - s.tick) / OP_MORTAR_FLIGHT);
    const a = muzzle(v, g, 2, s.br[g.p]!), b = ofUnits(v, [s.shells[j + 1]!, s.shells[j + 2]!]);
    if (s.shells[j + 4]! > 0) b[1] -= 22 * k;
    const top = 46 * k + 0.18 * Math.hypot(b[0] - a[0], b[1] - a[1]);
    const p = (t: number): P2 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t) - 4 * t * (1 - t) * top];
    const trail = Array.from({ length: 13 }, (_, i) => p((f * i) / 12));
    for (let i = 1; i < trail.length; i++) lineOf(c, [trail[i - 1]!, trail[i]!], 2 * k, `rgba(255,238,150,${0.75 * (i / 12) ** 1.6})`);
    const h = p(f);
    glow(c, h[0], h[1], 12 * k, "#FFC24A", 0.75); // design-lint-ignore: game art
    const q = c.createRadialGradient(h[0] - 1.6 * k, h[1] - 1.8 * k, 0, h[0], h[1], 5 * k);
    q.addColorStop(0, "#FFFBE0"); // design-lint-ignore: game art
    q.addColorStop(1, "#E89A24"); // design-lint-ignore: game art
    c.fillStyle = q;
    c.beginPath();
    c.arc(h[0], h[1], 4.6 * k, 0, TAU);
    c.fill();
  }
  for (const b of mem.blasts) {
    const q = at(v, b.x, b.y);
    blast(c, q[0], q[1] - (b.sky ? 24 : 6) * k, b.r * v.kx * 0.8, (s.tick - b.t) / 34, b.t);
  }
  // A special, for a little over half a second.
  const fx = s.fx, since = fx.length >= 4 ? s.tick - fx[0]! : 99;
  if (since >= 0 && since < 40) {
    const g = guns.find((q) => q.p === fx[1]), f = 1 - since / 40;
    if (g && fx[2] === 0) {
      let a = muzzle(v, g, 0, s.br[g.p]!);
      for (let h = 0; h < fx[3]! && 5 + h * 2 < fx.length; h++) {
        const b = ofUnits(v, [fx[4 + h * 2]!, fx[5 + h * 2]!]);
        b[1] -= 9 * k;
        if (since >= h * 2) {
          const seed = fx[0]! + h * 5 + (S.still ? 0 : since >> 2);
          zigzag(c, a, b, seed, 9 * k, `rgba(255,176,30,${0.3 * f})`, k);
          zigzag(c, a, b, seed, 3.6 * k, `rgba(255,220,90,${0.9 * f})`, k);
          zigzag(c, a, b, seed, 1.5 * k, `rgba(255,255,240,${f})`, k);
          glow(c, b[0], b[1], 22 * k, "#FFD24A", 0.7 * f); // design-lint-ignore: game art
        }
        a = b;
      }
    } else if (g && fx[2] === 1) {
      const reach = (m(OP_RANGE[1]!) * OP_X.freezeReach[s.br[g.p] === 0 ? 1 : 0]) / 100, t = smooth(0, 14, since);
      const [rx, ry] = [reach * v.kx * t, reach * v.ky * t];
      const q = c.createRadialGradient(g.x, g.y, 0, g.x, g.y, Math.max(1, rx));
      q.addColorStop(0, `rgba(150,240,255,${0.12 * f})`);
      q.addColorStop(0.8, `rgba(150,240,255,${0.26 * f})`);
      q.addColorStop(1, "rgba(150,240,255,0)");
      c.save();
      c.translate(0, g.y);
      c.scale(1, ry / Math.max(1, rx));
      c.translate(0, -g.y);
      c.fillStyle = q;
      c.beginPath();
      c.arc(g.x, g.y, rx, 0, TAU);
      c.fill();
      c.restore();
      c.strokeStyle = `rgba(214,252,255,${0.9 * f})`;
      c.lineWidth = 3 * k;
      c.beginPath();
      c.ellipse(g.x, g.y, rx, ry, 0, 0, TAU);
      c.stroke();
    } else if (fx[2] === 2) {
      const at0 = ofUnits(v, [fx[4] ?? mp.pads[fx[1]!]![0], fx[5] ?? mp.pads[fx[1]!]![1]]), R = m(OP_X.barrageR[s.br[fx[1]!] === 0 ? 1 : 0]) * v.kx;
      for (let i = 0; i < 7; i++) {
        const a = i * 2.4, d = i ? R * 0.68 * Math.sqrt(i / 7) : 0;
        blast(c, at0[0] + Math.cos(a) * d, at0[1] + Math.sin(a) * d * (v.ky / v.kx), R * 0.5, (since - i * 2) / 26, fx[0]! + i);
      }
    }
  }
  c.restore();
}

/* ================================ The pills ================================ */

function pill(c: Ctx, x: number, y: number, w: number, h: number): void {
  c.beginPath();
  c.roundRect(x, y, w, h, Math.min(16, h / 2));
  c.fillStyle = "rgba(24,34,26,0.93)";
  c.fill();
  c.strokeStyle = "rgba(150,150,118,0.6)";
  c.lineWidth = 1.2;
  c.stroke();
}
function gem(c: Ctx, x: number, y: number, r: number, lit: number, flare: number): void {
  c.beginPath();
  c.moveTo(x, y - r);
  c.lineTo(x + r, y);
  c.lineTo(x, y + r);
  c.lineTo(x - r, y);
  c.closePath();
  if (lit > 0) {
    if (lit >= 1) glow(c, x, y, r * 2, TEAL, 0.35);
    c.beginPath();
    c.moveTo(x, y - r);
    c.lineTo(x + r, y);
    c.lineTo(x, y + r);
    c.lineTo(x - r, y);
    c.closePath();
    c.fillStyle = lit >= 1 ? TEAL : "#2C7F78"; // design-lint-ignore: game art
    c.fill();
  } else {
    c.strokeStyle = "rgba(110,160,140,0.85)";
    c.lineWidth = 1.2;
    c.stroke();
  }
  if (flare > 0) {
    glow(c, x, y, r * 3, "#D8FFFA", 0.8 * flare); // design-lint-ignore: game art
    star(c, x, y, r * 2, flare);
  }
}
/** The early waves: how many are won for good, and how many are called and still being fought. */
export function valleyEarly(deal: OpDeal, s: OpState): { won: number; open: number } {
  let won = 0, open = 0;
  for (let w = 0; w < deal.rules.waves; w++) {
    if (!((s.over ?? 0) & (1 << w))) continue;
    let whole = true, lost = false;
    deal.orbs.forEach((o, i) => {
      if (o.wave !== w) return;
      if (s.st[i] !== 2) whole = false;
      if (s.st[i] === 3) lost = true;
    });
    if (whole) won += 1;
    else if (!lost) open += 1;
  }
  return { won: Math.min(OP_X_EARLY_MAX, won), open };
}
/** Four pills of what is coming, then the four early-wave gems; the waves themselves once none is to come. */
function drawPills(c: Ctx, S: Scene, s: OpState, gems?: { lit: number; dim: number; flare: number }): void {
  const { v, deal } = S;
  const wide = Math.min(v.W, 430), left = (v.W - wide) / 2, y = v.hud, h = 32, N = deal.rules.waves;
  // For the framed desktop screen's side board.
  noteHud({ label: "Wave", value: `${s.wv} / ${N}`, desk: true });
  noteHud({ label: "Coins", value: String(s.coins), desk: true });
  const gw = 88, gx = left + wide - 10 - gw;
  const early = gems ?? { ...{ lit: valleyEarly(deal, s).won, dim: valleyEarly(deal, s).open, flare: 0 } };
  c.save();
  c.textBaseline = "middle";
  if (s.wv >= N || s.ended) {
    const w = gx - 12 - left - 10;
    pill(c, left + 10, y, w, h);
    const step = (w - 20) / N;
    for (let i = 0; i < N; i++) {
      c.beginPath();
      c.roundRect(left + 20 + i * step + 1.4, y + h / 2 - 3.6, step - 2.8, 7.2, 3.4);
      c.fillStyle = i < s.wv ? "#FFCB3D" : "rgba(120,124,104,0.45)"; // design-lint-ignore: game art
      c.fill();
    }
  } else {
    // Four pills, one raider kind in each: the next wave's first (their rim lit), then the waves after it.
    const room = gx - 8 - left - 10, gap = 5, pw = (room - gap * 3) / 4, k = Math.min(1, pw / 63);
    const next = deal.strip.slice(s.wv).flatMap((w, i) => w.map(([ty, n]) => ({ ty, n, i }))).slice(0, 4);
    next.forEach(({ ty, n, i }, j) => {
      const x = left + 10 + j * (pw + gap);
      pill(c, x, y, pw, h);
      if (i === 0) {
        c.strokeStyle = "rgba(240,214,140,0.9)";
        c.stroke();
      }
      const s2 = [0.62, 0.6, 0.6, 0.5, 0.66][ty]! * k, kind = KINDS[ty]!, st = STEPS * (ty === 0 ? 0.75 : 0.6);
      const [cx, cy] = [x + 17.5 * k, y + h / 2 + (ty === 3 ? 16 : ty === 0 || ty === 4 ? 9 : 5) * k];
      c.save();
      c.beginPath();
      c.roundRect(x, y - 3, pw, h + 3, 14);
      c.clip();
      const art = paintOf(RAIDER_PAINT[ty]!);
      if (art) {
        // As painted: the strip's pictures never turn.
        const f = Math.min((h + 1) / art.h, (34 * k) / art.w);
        c.drawImage(art.whole, x + 18.5 * k - (art.w * f) / 2, y + h / 2 - (art.h * f) / 2, art.w * f, art.h * f);
      } else {
        stamp(c, sprite(kind, st, S.scale), cx, cy, s2);
        if (ty === 3) rotor(c, cx, cy, st, 1, s2, true);
      }
      c.restore();
      c.font = `800 ${Math.max(10, 13 * k)}px ${FONT}`;
      c.fillStyle = "#FFFFFF";
      c.textAlign = "center";
      c.fillText(`×${n}`, x + pw - 17 * k, y + h / 2 + 0.5);
    });
  }
  pill(c, gx, y, gw, h);
  for (let i = 0; i < OP_X_EARLY_MAX; i++) {
    const lit = i < Math.floor(early.lit) ? 1 : i < early.lit + early.dim ? 0.5 : 0;
    gem(c, gx + 14 + i * 20, y + h / 2, 6.4, lit, early.flare > 0 && Math.abs(i - early.flare + 1) < 0.5 ? 1 : 0);
  }
  c.restore();
}

/* ================================ The whole picture ================================ */

export interface ValleyDraw {
  mem: ValleyMemory;
  sel: number;
  hold: { pad: number; at: number } | null;
}
function sceneOf(c: Ctx, s: OpState, size: CanvasSize, live: ValleyDraw | null, play: boolean): Scene {
  const v = valleyView(size.width, size.height, play);
  const mem = live?.mem ?? stray;
  if (!live) Object.assign(stray, newValleyMemory());
  remember(mem, s);
  if (!s.ended) mem.endAt = 0;
  else if (!mem.endAt) mem.endAt = performance.now();
  const done = !s.ended ? {} : { past: live ? Math.floor((performance.now() - mem.endAt) * 0.06) : 99, ...(s.ended === 2 ? { look: { hearts: s.hearts, dark: 1 } } : {}) };
  return { ...done, v, deal: opDealOf(s), key: opMapKeyAt(s), scale: sizeOf(c, v.s), still: !live || reducedMotion(), mem, sel: live?.sel ?? -1 };
}
/** Lists what the round will need, in the order it will need it: the first gun of each kind, then each raider in turn. */
function plan(S: Scene, s: OpState): void {
  const id = `${s.seed}|${S.key}|${S.scale}|${S.v.W}|${S.v.H}`;
  if (S.mem.warmed === id) return;
  S.mem.warmed = id;
  missed = [];
  ahead = [];
  loadOutpostPaint();
  const painted = (k: Model) => (k.startsWith("gun") ? paintLikely(paintName(Number(k[3]), Number(k[4]) - 1)) : /^bare/.test(k) ? false : paintLikely(RAIDER_PAINT[Math.max(0, k.startsWith("car") && k !== "car" ? 4 : k.startsWith("inf") ? 0 : KINDS.indexOf(k))]!));
  const add = (k: Model, step: number) => !painted(k) && ahead.push({ k, step: ((Math.round(step) % STEPS) + STEPS) % STEPS, scale: S.scale, off: false });
  const guns = (by: number) => { for (let i = 0; i < STEPS; i += by) for (const kind of [0, 1, 2]) add(`gun${kind}0` as Model, i); };
  guns(8);
  const seen = new Set<string>();
  S.deal.orbs.forEach((o, i) => {
    const tag = `${o.ty}|${o.path}`;
    if (seen.has(tag)) return;
    seen.add(tag);
    const p = opMap(S.key).paths[o.path]!;
    const steps = new Set<number>();
    for (let d = 0; d < p.len; d += 200) steps.add(Math.round(placed(S.v, S.deal, { ...s, d: s.d.map((q, j) => (j === i ? d << 4 : q)) }, i).step));
    for (const st of steps) for (const k of o.ty === 0 ? (["inf0", "inf1", "inf2"] as const) : o.ty === 4 ? (["car0", "car1", "bare0", "bare1"] as const) : [KINDS[o.ty]!]) add(k, st);
    if (seen.size === 2) guns(4);
  });
  guns(1);
}

/** The live field (`live`), or a still of it (a replay, a reveal, a card: no pills when it is small). */
export function drawValley(c: Ctx, s: OpState, size: CanvasSize, live: ValleyDraw | null): void {
  const tall = size.width >= 330 && size.height >= 520;
  steady = live !== null;
  const S = sceneOf(c, s, size, live, live !== null || tall);
  drawWorld(c, S, s);
  if (live?.hold) {
    const q = opMap(S.key).pads[live.hold.pad];
    if (q) {
      const [x, y] = ofUnits(S.v, q);
      hoop(c, x, y, 30 * S.v.s, "rgba(255,255,255,0.3)", 5 * S.v.s);
      hoop(c, x, y, 30 * S.v.s, GOLD, 5 * S.v.s, 0, clamp((performance.now() - live.hold.at) / 300));
    }
  }
  if (live || tall) drawPills(c, S, s);
  if (live) {
    plan(S, s);
    paintOn(3);
  }
}

/** The run summary's picture: the valley as the run left it, with no pills; returns where things are, for its labels. */
export function drawValleyStill(c: Ctx, s: OpState, size: CanvasSize): { pads: P2[]; core: P2; k: number } {
  steady = false;
  const S = sceneOf(c, s, size, null, false);
  drawWorld(c, S, s);
  const mp = opMap(S.key);
  return { pads: mp.pads.map((q) => ofUnits(S.v, q)), core: ofUnits(S.v, mp.core), k: S.v.s };
}
export function valleyReach(c: Ctx, s: OpState, size: CanvasSize, pad: number, metres: number, col: string): void {
  const v = valleyView(size.width, size.height, false), [x, y] = ofUnits(v, opMap(opMapKeyAt(s)).pads[pad]!);
  // A dark under-stroke keeps the exact range readable over pale paths
  // and the river. Both strokes share the projected boundary.
  c.save();
  c.strokeStyle = col;
  c.lineWidth = 1.6;
  c.beginPath();
  c.ellipse(x, y, metres * v.kx, metres * v.ky, 0, 0, TAU);
  c.save();
  c.lineWidth = 3.6;
  c.strokeStyle = "rgba(8,25,32,0.55)";
  c.stroke();
  c.restore();
  c.stroke();
  c.restore();
}

/** The ground round the field: the stage's scene, behind the canvas. The grass runs on to a phone's foot; on a computer's wide
 *  stage the river and the roads run on to its sides as well. */
export function valleyMeadow(c: Ctx, view: ArenaSceneView, s: Pick<OpState, "seed" | "lv" | "rev">): void {
  const k = 1 / view.scale, side = Math.max(0, -view.left, view.right - view.worldW) / k;
  c.save();
  c.scale(k, k);
  drawGrass(c, view.left / k, 0, view.right / k, view.bottom / k, 1.5);
  if (side > 24) {
    const v = { ...valleyView(view.worldW / k, view.worldH / k), side };
    paintGround(c, v, opMapKeyAt(s), 1);
  }
  c.restore();
}

/* ================================ The finishes ================================ */

/** A line's points from `a` to `b` of its length (0 to 1). */
function part(p: readonly P2[], a: number, b: number): P2[] {
  const cum = [0];
  for (let i = 1; i < p.length; i++) cum.push(cum[i - 1]! + Math.hypot(p[i]![0] - p[i - 1]![0], p[i]![1] - p[i - 1]![1]));
  const L = cum[cum.length - 1]!, out: P2[] = [];
  const pt = (d: number): P2 => {
    const i = Math.max(1, cum.findIndex((q) => q >= d)), t = (d - cum[i - 1]!) / (cum[i]! - cum[i - 1]! || 1);
    return [lerp(p[i - 1]![0], p[i]![0], t), lerp(p[i - 1]![1], p[i]![1], t)];
  };
  const [A, B] = [clamp(a) * L, clamp(b) * L];
  if (B <= A) return [];
  out.push(pt(A));
  p.forEach((q, i) => { if (cum[i]! > A && cum[i]! < B) out.push(q); });
  out.push(pt(B));
  return out;
}

/**
 * The end of the round (`p` 0 to 1). Held: gold runs down every road to the base, the crystal rises over its bowl, and a
 * thread of light carries each early wave to its gem. Fallen: the crystal cracks and goes dark, the heat runs back up the
 * road the last raider took, the towers go out, then come back one by one, and the crack fills with light.
 */
export function drawValleyRoundEnd(c: Ctx, s: OpState, size: CanvasSize, won: boolean, p: number, live: ValleyDraw | null): void {
  steady = live !== null;
  const S = sceneOf(c, s, size, live, true);
  if (live) paintOn(8);
  // `t` is the signed clip's own clock, s.
  const { v, deal } = S, k = v.s, mp = opMap(S.key);
  const delay = !won && s.wv === deal.rules.waves ? 0.32 : 0;
  const t = p * 4.25 - delay * Math.sin(Math.PI * p);
  const [cx, cy] = ofUnits(v, mp.core), by = cy - 15.5 * SEE_Z * k;
  const roads = roadsPx(v, S.key).map((r) => eased(r));
  const early = valleyEarly(deal, s).won;
  const tick = reducedMotion() ? 0 : t * 60;
  if (won) {
    const lift = smooth(1.3, 1.85, t);
    S.look = { hearts: s.hearts, lift };
    S.past = t * 60;
    drawWorld(c, S, s);
    c.save();
    c.lineCap = c.lineJoin = "round";
    const run = clamp((t - 0.25) / 0.98), soft = lerp(1, 0.42, smooth(1.5, 2, t));
    if (run > 0) {
      const front: P2[] = [];
      c.beginPath();
      // Behind the base, so the light ends at its wall.
      c.rect(0, 0, v.W, v.H);
      c.rect(cx - 55 * k, cy - 20 * k, 110 * k, 62 * k);
      c.clip("evenodd");
      for (const r of roads) {
        const q = part(r, 0, run);
        if (q.length < 2) continue;
        lineOf(c, q, 13 * k, rgba(GOLD, 0.2 * soft));
        lineOf(c, q, 6 * k, rgba(GOLD, 0.42 * soft));
        lineOf(c, q, 1.9 * k, `rgba(255,240,176,${lerp(1, 0.8, smooth(1.5, 2, t))})`);
        front.push(q[q.length - 1]!);
      }
      if (run < 1) for (const q of front) { glow(c, q[0], q[1], 16 * k, "#FFF2B8", 0.9); star(c, q[0], q[1], 13 * k, 1); } // design-lint-ignore: game art
    }
    c.restore();
    c.save();
    c.lineCap = "round";
    if (lift > 0) {
      const wide = lerp(70, 44, smooth(2, 2.7, t)) * smooth(1.35, 1.8, t) * k;
      c.beginPath();
      c.ellipse(cx, by + 4 * k, wide, wide * 0.3, 0, -0.32 * Math.PI, 1.32 * Math.PI);
      c.strokeStyle = rgba(GOLD, 0.4 * lift);
      c.lineWidth = 5 * k;
      c.stroke();
      c.strokeStyle = `rgba(255,232,150,${lift})`;
      c.lineWidth = 1.8 * k;
      c.stroke();
    }
    // One white shot from a Frost tower as the crystal comes up, as in the signed clip.
    const cold = s.tw.indexOf(1), shot = smooth(1.9, 1.97, t) * (1 - smooth(2.04, 2.14, t));
    if (cold >= 0 && shot > 0) {
      const [x, y] = ofUnits(v, mp.pads[cold]!);
      const near = roads.flat().reduce((a, b) => (Math.hypot(b[0] - x, b[1] - y) < Math.hypot(a[0] - x, a[1] - y) ? b : a));
      const from: P2 = [x, y - 14 * k];
      lineOf(c, [from, near], 15 * k, rgba(CYAN, 0.3 * shot));
      lineOf(c, [from, near], 7 * k, `rgba(255,255,255,${0.95 * shot})`);
    }
    // Each early wave's thread of light, up to its gem.
    const gems = Math.min(v.W, 430), gx = (v.W + gems) / 2 - 98, gy = v.hud + 16;
    let lit = 0, flare = 0;
    for (let i = 0; i < early; i++) {
      const a = 1.86 + i * 0.4, f = clamp((t - a) / 0.4);
      if (f >= 1) { lit = i + 1; if (t < a + 0.6) flare = i + 1; }
      if (f <= 0 || t > a + 0.7) continue;
      const from: P2 = [cx, by - 56 * k], to: P2 = [gx + 14 + i * 20, gy], bend = (i - 1.5) * 34 - 26;
      const arc = Array.from({ length: 26 }, (_, j): P2 => { const q = j / 25; return [lerp(from[0], to[0], q) + Math.sin(q * Math.PI) * bend, lerp(from[1], to[1], q)]; });
      const e = smooth(0, 1, f), q = part(arc, 0, e), fade = 1 - smooth(a + 0.42, a + 0.7, t);
      if (q.length < 2) continue;
      lineOf(c, q, 6 * k, rgba(CYAN, 0.24 * fade));
      lineOf(c, q, 1.7 * k, `rgba(170,246,255,${0.95 * fade})`);
      if (f < 1) star(c, q[q.length - 1]![0], q[q.length - 1]![1], 9 * k, 1);
    }
    c.restore();
    drawPills(c, S, s, { lit, dim: early - lit, flare });
    return;
  }
  const out = smooth(0.5, 1.35, t), order = s.tw.map((q, i) => (q >= 0 ? i : -1)).filter((i) => i >= 0);
  // They come back from the base outwards.
  const far = (i: number) => { const q = ofUnits(v, mp.pads[i]!); return Math.hypot(q[0] - cx, q[1] - cy); };
  order.sort((a, b) => far(a) - far(b));
  const gap = Math.min(0.24, 1.5 / Math.max(1, order.length));
  const back = (i: number) => smooth(0, 0.42, t - 2 - order.indexOf(i) * gap);
  S.off = (i) => out * (1 - back(i));
  S.past = t * 60;
  S.gone = smooth(0.45, 1.2, t);
  const cracked = smooth(0.12, 0.3, t);
  S.look = { hearts: s.hearts, dark: smooth(0.12, 0.42, t), hot: cracked * (1 - smooth(1, 1.6, t)), crack: smooth(3.85, 4.2, t) };
  drawWorld(c, S, s);
  c.save();
  c.fillStyle = `rgba(26,20,48,${0.42 * smooth(0.45, 1.5, t)})`;
  // The field alone, as signed: the wave pills' row and the tray keep their light.
  c.fillRect(0, v.hud + 36, v.W, v.tray - v.hud - 69);
  c.lineCap = c.lineJoin = "round";
  // The road of the raider that broke through: heat runs back along it and leaves a dark scar.
  let last = -1;
  s.st.forEach((st, i) => { if (st === 3 && (last < 0 || s.gone[i]! >= s.gone[last]!)) last = i; });
  const path = last >= 0 ? deal.orbs[last]!.path : 0;
  const r = eased(roadsPx(v, S.key)[Math.min(path, roadsPx(v, S.key).length - 1)]!);
  const deep = 0.56, run = smooth(0.4, 1.7, t) * deep;
  c.save();
  c.beginPath();
  c.rect(0, 0, v.W, v.H);
  c.rect(cx - 55 * k, cy - 16 * k, 110 * k, 56 * k);
  c.clip("evenodd");
  const scar = part(r, 1 - run, 1);
  if (scar.length > 1) {
    lineOf(c, scar, 6.4 * k, `rgba(74,26,38,${0.8})`);
    const hot = part(r, 1 - run, Math.min(1, 1 - run + 0.16)), f = 1 - smooth(1.45, 1.9, t);
    if (hot.length > 1 && f > 0) {
      lineOf(c, hot, 11 * k, `rgba(255,90,40,${0.4 * f})`);
      lineOf(c, hot, 5 * k, `rgba(255,126,70,${0.9 * f})`);
      lineOf(c, hot, 1.8 * k, `rgba(255,236,210,${f})`);
    }
  }
  c.restore();
  // The shock over the base.
  for (const q of [0, 0.16, 0.32]) {
    const f = clamp((t - 0.14 - q) / 0.95);
    if (f <= 0 || f >= 1) continue;
    c.beginPath();
    c.ellipse(cx, by + 3 * k, (24 + 74 * f) * k, (9 + 32 * f) * k, 0, 0, TAU);
    c.strokeStyle = `rgba(240,176,96,${0.9 * (1 - f)})`;
    c.lineWidth = 1.8 * k;
    c.stroke();
  }
  const blink = clamp((t - 0.1) / 0.32);
  if (blink > 0 && blink < 1) blast(c, cx, by, 40 * k, blink, 5);
  // The towers that come back stand over the dusk.
  for (const i of order) {
    const f = back(i);
    if (f <= 0) continue;
    const [x, y] = ofUnits(v, mp.pads[i]!), kind = s.tw[i]!;
    c.globalAlpha = f;
    glow(c, x, y - 6 * k, 42 * k, "#8FEFFF", 0.4); // design-lint-ignore: game art
    drawGun(c, S, kind, s.br[i]!, S.mem.aim[i] ?? 0, S.mem.side[i] ?? false, x, y, k, 0);
    c.globalAlpha = 1;
    const wide = lerp(38, 29, f) * k;
    hoop(c, x, y, wide, rgba(CYAN, 0.35 * f), 7 * k);
    hoop(c, x, y, wide, `rgba(190,248,255,${f})`, 2.2 * k);
    star(c, x + 15 * k, y - 15 * k, 9 * k, Math.sin(clamp((t - 2 - order.indexOf(i) * gap) / 0.8) * Math.PI) * 0.9 + 0.1 * f);
  }
  if (S.look.crack) {
    // Only the crystal's crack stands over the dusk; the base stays dark under it.
    crystal(c, cx, cy - 15.5 * SEE_Z * k - 2 * k, 1.12 * k, 0, 1, S.look.crack, 0);
  }
  c.restore();
  const beat = t >= 2 && early > 0 ? clamp((t - 2) / 1.3) : -1;
  drawPills(c, S, s, { lit: early, dim: 0, flare: beat >= 0 && beat < 1 ? Math.floor(beat * early) + 1 : 0 });
}

/** A tower's picture for the tray's buttons, painted into a small canvas. */
export function drawValleyTower(c: Ctx, kind: number, w: number, h: number): void {
  steady = false;
  const s = (w / 60) * (kind === 2 ? 0.86 : 1), scale = sizeOf(c, s);
  c.clearRect(0, 0, w, h);
  const art = paintOf(paintName(kind, -1));
  if (art) {
    const f = Math.min(w / art.w, h / art.h);
    c.drawImage(art.whole, (w - art.w * f) / 2, (h - art.h * f) / 2, art.w * f, art.h * f);
    return;
  }
  c.fillStyle = VALLEY_TOWER[kind]!;
  hoop(c, w / 2, h * 0.68, 22 * s, rgba(VALLEY_TOWER[kind]!, 0.9), 3 * s);
  stamp(c, sprite("mount", 0, scale), w / 2, h * 0.68, s);
  hoop(c, w / 2, h * 0.68 - 3 * s, 21 * s, VALLEY_TOWER[kind]!, 3 * s);
  stamp(c, sprite(`gun${kind}0` as Model, [3.5, 1.5, 1][kind]!, scale), w / 2, h * 0.68, s);
}

/* ================================ Shared with outpostRev 3 (outpostValleys.renderer.ts) ================================ */

/** How a caller paints: `live` paints sprites between frames (`paintOn`), otherwise at once. */
export function valleyPaints(live: boolean): void {
  steady = live;
}
/** What a round will need, painted between frames in this order (each model at a heading, at the picture's scale). */
export function valleyAhead(list: readonly { k: Model; step: number }[], scale: number): void {
  missed = [];
  ahead = list.map(({ k, step }) => ({ k, step: ((Math.round(step) % STEPS) + STEPS) % STEPS, scale, off: false }));
}
export {
  blast, clamp, crystal, CYAN, drawBase, drawGrass, drawRiver, drawRoads, drawRaider, eased, FONT, glow, GOLD, hammer, hoop, iceBlock, layer, lerp, lineOf, paintOn, part, rand, rest, rgba, rotor, sizeOf, smoke, smooth, sprite, stamp, star, stepOf, STEPS, trace, walk, zigzag,
};
export type { BaseLook, Ctx, P2 };
