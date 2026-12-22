/**
 * Circuit Duel's art (circuitRev 1; docs/arcade-standard/circuit.md "Look"), built to Joe's signed gallery
 * (docs/mockups/joulz-games-gallery/circuit/, rounds 2 and 3, signed off 14 Dec 2026; the calm win). Display only: drawn
 * from the state, the canvas size and the presentation clock (finishPlaqueAge, the finishes only); flicker, arcs and
 * embers come from a hash of the tick or an index, never Math.random, so a still is the same every time. Never imported
 * by the sim or the server replay.
 *
 * The look: raised dark panels in a recessed tray, each with a copper wire set into a groove (dim until the pulse has run
 * through it; then glowing gold, cooling to amber as its fuse runs down; a white flash as a new tile is laid), copper
 * terminals flush on the middle of each edge a wire meets, a small spark where two live tiles join, gold corner brackets
 * on the tile ahead, a dashed light over the two after it and a red ring where the route would burn out, the waiting
 * source as a gold socket with its countdown ring, the pulse a white-hot spark with live arcs. A slim HUD with one big
 * figure (fresh tiles), the sparks as three bolts and the streak small; the slim OVERDRIVE strip under the board.
 *
 * The board fills the canvas (the stage draws at the canvas's own size): full width, from just under the HUD to just
 * over the strip, so a tile is taller than wide on a tall phone (`ctLayout`). Every wire is drawn on one geometry
 * (`wireLines`): each end exactly on the middle of a tile edge, a corner a quarter ellipse round the tile corner its two
 * ends share, butt ends, so nothing is drawn past its tile (the bounds rule: what is drawn is the tile that is turned and
 * run through). The stage maps a tap to a tile through the same layout (`ctCellAt`).
 *
 * The finishes play in the world on the presentation clock while the stage holds the submit (`circuitEndHoldMs`): the
 * WIN (still live at the buzzer, the calm version): the pulse held white-hot, light running back along the live wire, the
 * tray's frame lit, STILL LIVE on a dark pill; then the board turns gold from the pulse outwards with sparks at every
 * join and the strip reads CIRCUIT HELD; then RUN BANKED. The LOSS (the last spark burnt out): the tile blows, LAST
 * SPARK, a red edge; then the power dies across the board from it, CIRCUIT DEAD, the strip NO POWER; then RUN BANKED in
 * a red frame.
 */
import { withArcadeFx, type ArcadeFxSpec } from "./arcadeFx.renderer";
import type { Level } from "@/lib/levels/levels";
import type { ArcadeGame, ArcadeInputEvent, CanvasSize } from "./engine";
import {
  CIRCUIT_REV, CT_COLS, CT_CROSS, CT_DX, CT_DY, CT_E, CT_N, CT_OD_DEN, CT_OD_NUM, CT_OPP, CT_P_ONE, CT_ROWS, CT_S, CT_W, circuitGameFor, circuitScore, ctAccepts, ctAhead,
  ctExitFor, ctIndex, ctOnBoard, ctSpeedMilli, type CtState,
} from "./circuit";
import { reducedMotion } from "./art.renderer";
import { deviceLayer } from "./cache.renderer";
import { finishPlaqueAge } from "./finishPlaque.renderer";
import { worldContinuedScene } from "./worldContinued.renderer";
import { arcadeReducedEffects } from "@/lib/fx/lowEnd";

/** The stage's nominal world (its aspect on a fitted arena, the intro still's size, the pointer's units). */
export const CT_WORLD_W = 384;
export const CT_WORLD_H = 640;

export const CT_BG = "#07070A";
const GOLD = "#F2C75C";
const GOLD_HI = "#FFE9A8";
const GOLD_DEEP = "#C99A2E";
const CYAN = "#4FE3FF";
const RED = "#FF3B5C";
/** The loss's edge and RUN BANKED frame (the gallery's red). */
const LOSS_RED = "#FF5A6E";
const INK = "#06070B";
const TEXT = "#EEF2FF";
const TEXT_2 = "#B5C6DD";
const TEXT_3 = "#9AA3C2";
const LINE = "#223058";
const FONT = "Archivo, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";
const TAU = Math.PI * 2;

type Ctx = CanvasRenderingContext2D;

const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
const clamp01 = (v: number) => clamp(v, 0, 1);
const seg = (t: number, a: number, b: number) => clamp01((t - a) / (b - a));
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const easeOut = (k: number) => 1 - (1 - clamp01(k)) ** 3;

/** A stable 0…1 hash of an integer (the gallery's, so flicker and scenery are laid out as signed). */
function hash(n: number): number {
  let x = Math.imul(n | 0, 374761393) + 668265263;
  x = Math.imul(x ^ (x >>> 13), 1274126177);
  x ^= x >>> 16;
  return ((x >>> 0) % 100000) / 100000;
}

function rrect(c: Ctx, x: number, y: number, w: number, h: number, r: number): void {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}

/** #RRGGBB mixed towards another (k 0…1). */
function mix(a: string, b: string, k: number): string {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return `rgb(${pa.map((v, i) => Math.round(lerp(v, pb[i]!, clamp01(k)))).join(",")})`;
}

type Stops = readonly (readonly [number, string])[];
/** Gradients, or the first stop's colour where a context has none (Node checks' stand-ins). */
function linear(c: Ctx, x0: number, y0: number, x1: number, y1: number, stops: Stops): string | CanvasGradient {
  if (typeof c.createLinearGradient !== "function") return stops[0]![1];
  const g = c.createLinearGradient(x0, y0, x1, y1);
  for (const [at, col] of stops) g.addColorStop(at, col);
  return g;
}
function radial(c: Ctx, x: number, y: number, r0: number, r1: number, stops: Stops): string | CanvasGradient {
  if (typeof c.createRadialGradient !== "function") return stops[0]![1];
  const g = c.createRadialGradient(x, y, r0, x, y, r1);
  for (const [at, col] of stops) g.addColorStop(at, col);
  return g;
}
/** A glow (canvas blur), left off under reduced effects. */
let lowFx = false;
function glow(c: Ctx, colour: string, blur: number): void {
  if (lowFx || blur <= 0) return;
  c.shadowColor = colour;
  c.shadowBlur = blur;
}
function dash(c: Ctx, d: number[]): void {
  if (typeof c.setLineDash === "function") c.setLineDash(d);
}
function spacing(c: Ctx, px: number): void {
  if ("letterSpacing" in c) (c as Ctx & { letterSpacing: string }).letterSpacing = `${px}px`;
}

interface TextOpts {
  weight?: number;
  align?: CanvasTextAlign;
  colour?: string;
  track?: number;
  stroke?: string;
  strokeW?: number;
  shadow?: string;
  blur?: number;
}
/** One piece of canvas text (Archivo; never below 10 px). */
function text(c: Ctx, s: string, x: number, y: number, size: number, o: TextOpts = {}): void {
  c.save();
  c.font = `${o.weight ?? 800} ${Math.max(10, size)}px ${FONT}`;
  if (o.track) spacing(c, o.track);
  c.textAlign = o.align ?? "center";
  c.textBaseline = "middle";
  if (o.shadow) glow(c, o.shadow, o.blur ?? 12);
  if (o.stroke) {
    c.lineWidth = o.strokeW ?? 4;
    c.strokeStyle = o.stroke;
    c.lineJoin = "round";
    c.strokeText(s, x, y);
  }
  c.fillStyle = o.colour ?? TEXT;
  c.fillText(s, x, y);
  c.restore();
}
function textWidth(c: Ctx, s: string, size: number, weight: number, track = 0): number {
  c.save();
  c.font = `${weight} ${size}px ${FONT}`;
  if (track) spacing(c, track);
  const w = typeof c.measureText === "function" ? c.measureText(s).width : s.length * size * 0.6;
  c.restore();
  return w;
}

/* ============================== The layout ============================== */

/**
 * Where everything sits in a canvas W × A (CSS px, or world units for the intro still), the gallery's layout (round 2):
 * the slim HUD on top, the 6 × 8 board full width (8 px margins) from 4 px under the HUD to 14 px over the OVERDRIVE
 * strip (room for a source socket on its bottom edge), the strip at the foot. The width sets a tile's width; the extra
 * height goes into taller tiles (`ch` ≥ `cw`), at most 1.4 times as tall as wide (a desktop's tall slot centres the
 * board in the spare height). Should a canvas give less height than width, the tiles stay square and the board centres.
 */
export interface CtLayout {
  W: number;
  A: number;
  tall: boolean;
  hudH: number;
  /** A tile's width and height, and the narrower of the two. */
  cw: number;
  ch: number;
  c: number;
  bx: number;
  by: number;
  bw: number;
  bh: number;
  od: { x: number; y: number; w: number; h: number };
}

const layouts = new Map<string, CtLayout>();
export function ctLayout(W: number, A: number): CtLayout {
  const key = `${W}x${A}`;
  const hit = layouts.get(key);
  if (hit) return hit;
  const tall = A >= 700;
  const hudH = tall ? 58 : 48;
  const odH = tall ? 52 : 44;
  const foot = tall ? 8 : 12;
  const m = 8;
  const odY = A - foot - odH;
  const top = hudH + 4;
  const room = odY - 14 - top;
  let cw = (W - 2 * m) / CT_COLS;
  let ch = room / CT_ROWS;
  if (ch < cw) cw = ch;
  let by = top;
  if (ch > cw * 1.4) {
    by = top + (room - CT_ROWS * cw * 1.4) / 2;
    ch = cw * 1.4;
  }
  const bw = CT_COLS * cw;
  const bh = CT_ROWS * ch;
  const bx = (W - bw) / 2;
  const L: CtLayout = { W, A, tall, hudH, cw, ch, c: Math.min(cw, ch), bx, by, bw, bh, od: { x: bx, y: odY, w: bw, h: odH } };
  if (layouts.size > 32) layouts.clear();
  layouts.set(key, L);
  return L;
}

/** The stage's display-only extras: the desktop key cursor and the canvas size last drawn (for the tap mapping). */
export interface CtView {
  cursor: { x: number; y: number } | null;
  size: CanvasSize | null;
}

export function ctNewView(): CtView {
  return { cursor: null, size: null };
}

/** The canvas point (CSS px) of a world point (the stage's pointer units), for the canvas last drawn. */
function canvasPoint(view: CtView | null | undefined, x: number, y: number): { L: CtLayout; px: number; py: number } {
  const size = view?.size ?? { width: CT_WORLD_W, height: CT_WORLD_H };
  return { L: ctLayout(size.width, size.height), px: (x * size.width) / CT_WORLD_W, py: (y * size.height) / CT_WORLD_H };
}

/** The tile under a world point (the stage's pointer units), as drawn, or null (taps outside the board). */
export function ctCellAt(x: number, y: number, view?: CtView | null): { x: number; y: number } | null {
  const { L, px, py } = canvasPoint(view, x, y);
  const cx = Math.floor((px - L.bx) / L.cw);
  const cy = Math.floor((py - L.by) / L.ch);
  return ctOnBoard(cx, cy) ? { x: cx, y: cy } : null;
}

/** Whether a world point is on the OVERDRIVE strip, as drawn. */
export function ctOnOverdrive(x: number, y: number, view?: CtView | null): boolean {
  const { L, px, py } = canvasPoint(view, x, y);
  const b = L.od;
  return px >= b.x && px <= b.x + b.w && py >= b.y && py <= b.y + b.h;
}

/* ============================== Wires ============================== */

/**
 * A wire as point lists in its tile's own frame (origin at the centre, cw × ch): each end exactly on the middle of a tile
 * edge; a straight the line between two; a corner a quarter ellipse round the tile corner its two ends share (radii
 * cw/2 and ch/2), its first and last steps running straight out of the edge so a butt end lies flat on it; a cross two
 * straights. Every stroke on it is butt-ended, so nothing runs past the tile's edge; the widest (the groove, 0.32 of the
 * narrow side) stays inside every bend (the gallery's containment test, scripts/joulz-gallery/circuit-wires.ts).
 */
const CORNER_STEPS = 32;
const wireCache = new Map<string, readonly (readonly [number, number])[][]>();
function wireLines(m: number, cw: number, ch: number): readonly (readonly [number, number])[][] {
  const key = `${m}|${cw.toFixed(2)}|${ch.toFixed(2)}`;
  const hit = wireCache.get(key);
  if (hit) return hit;
  const hx = cw / 2;
  const hy = ch / 2;
  const end = (sd: number): [number, number] => [CT_DX[sd]! * hx, CT_DY[sd]! * hy];
  let out: [number, number][][] = [];
  if (m === CT_CROSS) out = [[end(CT_N), end(CT_S)], [end(CT_W), end(CT_E)]];
  else {
    const sides = [CT_N, CT_E, CT_S, CT_W].filter((sd) => (m & sd) !== 0);
    if (sides.length === 2) {
      const [a, b] = sides as [number, number];
      const pa = end(a);
      const pb = end(b);
      if (CT_OPP[a] === b) out = [[pa, pb]];
      else {
        const kx = pa[0] + pb[0];
        const ky = pa[1] + pb[1];
        const ta = Math.atan2((pa[1] - ky) / hy, (pa[0] - kx) / hx);
        const tb = Math.atan2((pb[1] - ky) / hy, (pb[0] - kx) / hx);
        let dt = tb - ta;
        while (dt > Math.PI) dt -= TAU;
        while (dt < -Math.PI) dt += TAU;
        const arc: [number, number][] = [];
        for (let i = 0; i <= CORNER_STEPS; i++) {
          const t = ta + (dt * i) / CORNER_STEPS;
          arc.push([kx + Math.cos(t) * hx, ky + Math.sin(t) * hy]);
        }
        const stub = (p: [number, number], q: [number, number], sd: number): [number, number] => {
          const d = Math.hypot(q[0] - p[0], q[1] - p[1]);
          return [p[0] - CT_DX[sd]! * d, p[1] - CT_DY[sd]! * d];
        };
        out = [[pa, stub(pa, arc[1]!, a), ...arc.slice(2, -2), stub(pb, arc[CORNER_STEPS - 1]!, b), pb]];
      }
    }
  }
  if (wireCache.size > 400) wireCache.clear();
  wireCache.set(key, out);
  return out;
}

/** The wire as a path; `rot` (a turn in progress) turns it in the tile's unit square (the caller clips to the tile). */
function wirePath(c: Ctx, m: number, cw: number, ch: number, rot = 0): void {
  const cs = Math.cos(rot);
  const sn = Math.sin(rot);
  c.beginPath();
  for (const pts of wireLines(m, cw, ch)) {
    pts.forEach(([x, y], i) => {
      let px = x;
      let py = y;
      if (rot) {
        const ux = x / cw;
        const uy = y / ch;
        px = (ux * cs - uy * sn) * cw;
        py = (ux * sn + uy * cs) * ch;
      }
      if (i) c.lineTo(px, py);
      else c.moveTo(px, py);
    });
  }
}

/** How a wire looks: its dark edge, body, the light along its top, the glow, the terminal plates and the panel's warmth. */
interface WireLook {
  edge: string;
  body: string;
  hi: string;
  glow?: string | null;
  blur?: number;
  pad: string;
  warm: number;
  w?: number;
  hiW?: number;
}
const COPPER: WireLook = { edge: "#1C0D05", body: "#5A3520", hi: "rgba(196,132,90,0.38)", pad: "#4A2A16", warm: 0 };
const WIRE_W = 0.32;

/** A wire set into its panel: the groove, the wire's dark edge, its body (glowing when powered), the light on top. */
function cable(c: Ctx, m: number, cw: number, ch: number, look: WireLook, rot = 0): void {
  const s = Math.min(cw, ch);
  const parts = m === CT_CROSS ? [CT_N | CT_S, CT_E | CT_W] : [m];
  const w = look.w ?? 0.17;
  c.save();
  c.lineCap = "butt";
  c.lineJoin = "round";
  parts.forEach((pm, i) => {
    if (i === 1) {
      // The bridge: the first wire's groove cut where the second jumps it.
      c.save();
      c.strokeStyle = "#020203";
      c.lineWidth = s * 0.34;
      c.beginPath();
      c.moveTo(-cw * 0.2, 0);
      c.lineTo(cw * 0.2, 0);
      c.stroke();
      c.restore();
    }
    c.strokeStyle = "rgba(255,255,255,0.05)";
    c.lineWidth = s * WIRE_W;
    wirePath(c, pm, cw, ch, rot);
    c.stroke();
    c.strokeStyle = "#020203";
    c.lineWidth = s * 0.3;
    c.stroke();
    c.strokeStyle = look.edge;
    c.lineWidth = s * w;
    c.stroke();
    c.save();
    if (look.glow) glow(c, look.glow, look.blur ?? 14);
    c.strokeStyle = look.body;
    c.lineWidth = s * (w - 0.04);
    c.stroke();
    c.restore();
    c.strokeStyle = look.hi;
    c.lineWidth = s * (look.hiW ?? 0.04);
    c.stroke();
  });
  c.restore();
}

/** The copper terminals: a plate flush on the middle of each edge the wire meets, the groove's width across. */
function pads(c: Ctx, m: number, cw: number, ch: number, colour: string): void {
  const s = Math.min(cw, ch);
  c.fillStyle = colour;
  for (const sd of [CT_N, CT_E, CT_S, CT_W]) {
    if (!(m & sd)) continue;
    const d = 3;
    const w = CT_DX[sd] ? d : s * WIRE_W;
    const h = CT_DX[sd] ? s * WIRE_W : d;
    const x = CT_DX[sd] ? CT_DX[sd]! * (cw / 2 - d / 2) : 0;
    const y = CT_DY[sd] ? CT_DY[sd]! * (ch / 2 - d / 2) : 0;
    c.fillRect(x - w / 2, y - h / 2, w, h);
  }
}

/** One tile's wire (origin at its centre): the cable, then its terminals; a wire caught turning is clipped to its tile. */
function tileWire(c: Ctx, m: number, cw: number, ch: number, look: WireLook, rot: number): void {
  c.save();
  if (rot) {
    c.beginPath();
    c.rect(-cw / 2, -ch / 2, cw, ch);
    c.clip();
  }
  cable(c, m, cw, ch, look, rot);
  if (!rot) pads(c, m, cw, ch, look.pad);
  c.restore();
}

/** The route preview's dashed light along a tile's wire (butt-ended dashes). */
function routeWire(c: Ctx, m: number, cw: number, ch: number): void {
  c.save();
  dash(c, [5, 6]);
  c.lineCap = "butt";
  c.lineJoin = "round";
  c.strokeStyle = GOLD_HI;
  c.lineWidth = 2.4;
  wirePath(c, m, cw, ch);
  c.stroke();
  c.restore();
}

/** The win's surge: a white-gold light along a tile's wire, `a` its strength. */
function surgeWire(c: Ctx, m: number, cw: number, ch: number, a: number): void {
  c.save();
  c.lineCap = "butt";
  c.lineJoin = "round";
  glow(c, "#FFFFFF", 22 * a);
  c.globalAlpha = a;
  c.strokeStyle = "#FFF8E0";
  c.lineWidth = Math.min(cw, ch) * 0.16;
  wirePath(c, m, cw, ch);
  c.stroke();
  c.restore();
}

/** Where the pulse is (canvas px): along its wire's own curve, scaled like the wire, so it rides it exactly. */
export function ctPulsePoint(L: Pick<CtLayout, "bx" | "by" | "cw" | "ch">, m: number, x: number, y: number, from: number, to: number, p: number): [number, number] {
  const hx = L.cw / 2;
  const hy = L.ch / 2;
  const cx = L.bx + (x + 0.5) * L.cw;
  const cy = L.by + (y + 0.5) * L.ch;
  const f = clamp01(p / CT_P_ONE);
  const a = [CT_DX[from]! * hx, CT_DY[from]! * hy];
  const b = [CT_DX[to]! * hx, CT_DY[to]! * hy];
  if (m === CT_CROSS || CT_OPP[from] === to) return [cx + a[0]! + (b[0]! - a[0]!) * f, cy + a[1]! + (b[1]! - a[1]!) * f];
  const kx = a[0]! + b[0]!;
  const ky = a[1]! + b[1]!;
  const ta = Math.atan2((a[1]! - ky) / hy, (a[0]! - kx) / hx);
  const tb = Math.atan2((b[1]! - ky) / hy, (b[0]! - kx) / hx);
  let dt = tb - ta;
  while (dt > Math.PI) dt -= TAU;
  while (dt < -Math.PI) dt += TAU;
  const t = ta + dt * f;
  return [cx + kx + Math.cos(t) * hx, cy + ky + Math.sin(t) * hy];
}

/**
 * The route the pulse would take as the board is now: the tile it heads into, then up to `more` tiles after it, and
 * where it would end (`end`: "edge" off the board, "dead" into a tile it can't enter) if that comes first.
 */
export function ctRoute(s: CtState, more: number): { cells: { x: number; y: number; from: number; to: number }[]; end: null | { x: number; y: number; kind: "edge" | "dead" } } {
  const cells: { x: number; y: number; from: number; to: number }[] = [];
  const ahead = ctAhead(s);
  if (!ahead) return { cells, end: s.pulse ? { x: s.pulse.x, y: s.pulse.y, kind: "edge" } : null };
  let x = ahead.x;
  let y = ahead.y;
  let from = s.pulse ? CT_OPP[s.pulse.to]! : s.src.side;
  for (let i = 0; i <= more; i++) {
    const m = s.grid[ctIndex(x, y)]!;
    if (!ctAccepts(m, from)) return { cells, end: { x, y, kind: "dead" } };
    const to = ctExitFor(m, from);
    cells.push({ x, y, from, to });
    const nx = x + CT_DX[to]!;
    const ny = y + CT_DY[to]!;
    if (!ctOnBoard(nx, ny)) return { cells, end: i < more ? { x, y, kind: "edge" } : null };
    x = nx;
    y = ny;
    from = CT_OPP[to]!;
  }
  return { cells, end: null };
}

/**
 * The live wire behind the pulse at the buzzer (the win's surge runs back along it): from the pulse's own tile back
 * through each tile it came from, while that tile is still live (used, not yet replaced) and still holds the wire, at
 * most `most` tiles. Read from the state alone.
 */
function livePath(s: CtState, most: number): { x: number; y: number; m: number }[] {
  const out: { x: number; y: number; m: number }[] = [];
  if (!s.pulse) return out;
  out.push({ x: s.pulse.x, y: s.pulse.y, m: s.pulse.from | s.pulse.to });
  let x = s.pulse.x;
  let y = s.pulse.y;
  let into = s.pulse.from;
  const seen = new Set<number>([ctIndex(x, y)]);
  while (out.length < most) {
    const nx = x + CT_DX[into]!;
    const ny = y + CT_DY[into]!;
    if (!ctOnBoard(nx, ny)) break;
    const i = ctIndex(nx, ny);
    const g = s.grid[i]!;
    const exit = CT_OPP[into]!;
    if (s.spent[i]! < 0 || !(g & exit) || seen.has(i)) break;
    const from = g === CT_CROSS ? CT_OPP[exit]! : g & ~exit & 15;
    if (!from || (from & (from - 1)) !== 0) break;
    seen.add(i);
    out.push({ x: nx, y: ny, m: exit | from });
    x = nx;
    y = ny;
    into = from;
  }
  return out;
}

/* ============================== The backdrop: a PCB ============================== */

function paintPcb(g: Ctx, W: number, A: number): void {
  g.fillStyle = linear(g, 0, 0, 0, A, [[0, "#0A0B11"], [0.5, "#07080C"], [1, "#0A0906"]]);
  g.fillRect(0, 0, W, A);
  // Etched traces on a 12 px grid: straight runs with 45° bends and vias, a hash of their index.
  g.lineCap = "round";
  g.lineJoin = "round";
  for (let i = 0; i < 70; i++) {
    let x = Math.round((hash(i * 11 + 1) * W) / 12) * 12;
    let y = Math.round((hash(i * 11 + 2) * A) / 12) * 12;
    const horiz = hash(i * 11 + 3) < 0.5;
    g.strokeStyle = `rgba(226,192,122,${(0.06 + 0.05 * hash(i * 11 + 4)).toFixed(3)})`;
    g.lineWidth = hash(i * 11 + 5) < 0.3 ? 2.5 : 1.5;
    g.beginPath();
    g.moveTo(x, y);
    for (let k = 0; k < 3; k++) {
      const len = 24 + Math.round(hash(i * 11 + 6 + k) * 6) * 12;
      if ((k % 2 === 0) === horiz) x += len * (hash(i * 7 + k) < 0.5 ? -1 : 1);
      else y += len * (hash(i * 5 + k) < 0.5 ? -1 : 1);
      g.lineTo(x, y);
      if (k < 2) {
        const d = 12 * (hash(i * 3 + k) < 0.5 ? -1 : 1);
        x += d;
        y += d;
        g.lineTo(x, y);
      }
    }
    g.stroke();
    g.fillStyle = "rgba(226,192,122,0.16)";
    g.beginPath();
    g.arc(x, y, 2.6, 0, TAU);
    g.fill();
    g.fillStyle = "#07080C";
    g.beginPath();
    g.arc(x, y, 1.1, 0, TAU);
    g.fill();
  }
  g.fillStyle = radial(g, W / 2, A * 0.45, A * 0.2, A * 0.75, [[0, "rgba(0,0,0,0)"], [1, "rgba(0,0,0,0.45)"]]);
  g.fillRect(0, 0, W, A);
}

/** The play screen's scenery round the canvas (the PCB carried on; static). */
export const circuitScene = worldContinuedScene(`circuit-pcb2:${CT_WORLD_W}x${CT_WORLD_H}`, (c) => paintPcb(c, CT_WORLD_W, CT_WORLD_H));

/* ============================== The board ============================== */

/** A raised panel: a drop shadow, a face lit from above, a bevel; `warm` lights it from the wire; `ahead` a gold face. */
function panel(c: Ctx, px: number, py: number, cw: number, ch: number, o: { ahead?: boolean; warm?: number; dead?: boolean }): void {
  // 2 px in from the tile's edge (4 px gaps): the panel is the tile a tap turns, to the bounds rule's 2 px.
  const x = px + 2;
  const y = py + 2;
  const w = cw - 4;
  const h = ch - 4;
  const r = 8;
  c.save();
  rrect(c, x, y + 2, w, h - 2, r);
  c.fillStyle = "rgba(0,0,0,0.65)";
  c.fill();
  rrect(c, x, y, w, h, r);
  c.fillStyle = o.ahead
    ? linear(c, 0, y, 0, y + h, [[0, "#3A3018"], [1, "#1E180B"]])
    : o.dead
      ? linear(c, 0, y, 0, y + h, [[0, "#14141A"], [1, "#0B0B10"]])
      : linear(c, 0, y, 0, y + h, [[0, "#242736"], [0.55, "#191B27"], [1, "#11121A"]]);
  c.fill();
  if ((o.warm ?? 0) > 0) {
    c.fillStyle = radial(c, x + w / 2, y + h / 2, 0, Math.max(w, h) * 0.7, [[0, `rgba(242,199,92,${(0.2 * o.warm!).toFixed(3)})`], [1, "rgba(242,199,92,0)"]]);
    c.fill();
  }
  c.lineWidth = 1.2;
  c.strokeStyle = o.ahead ? "rgba(255,226,150,0.35)" : "rgba(255,255,255,0.13)";
  c.beginPath();
  c.moveTo(x + 1, y + h - r);
  c.lineTo(x + 1, y + r);
  c.arcTo(x + 1, y + 1, x + r, y + 1, r - 1);
  c.lineTo(x + w - r, y + 1);
  c.stroke();
  c.strokeStyle = "rgba(0,0,0,0.55)";
  c.beginPath();
  c.moveTo(x + w - 1, y + r);
  c.lineTo(x + w - 1, y + h - r);
  c.arcTo(x + w - 1, y + h - 1, x + w - r, y + h - 1, r - 1);
  c.lineTo(x + r, y + h - 1);
  c.stroke();
  c.restore();
}

/** A small spark where two live tiles join: a white star in a gold glow, flickering. */
function joinSpark(c: Ctx, x: number, y: number, s: number, seed: number, k = 1): void {
  const fl = 0.6 + 0.4 * hash(seed);
  const r = s * 0.11 * fl * k;
  c.save();
  c.fillStyle = radial(c, x, y, 0, r * 2.6, [[0, "rgba(255,255,255,0.95)"], [0.35, "rgba(255,226,150,0.55)"], [1, "rgba(242,199,92,0)"]]);
  c.beginPath();
  c.arc(x, y, r * 2.6, 0, TAU);
  c.fill();
  c.fillStyle = "#FFFFFF";
  c.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU + hash(seed + 3) * 0.6;
    const rr = i % 2 ? r * 0.35 : r * 1.25;
    if (i) c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    else c.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  c.closePath();
  c.fill();
  c.restore();
}

/** A short jagged arc (the pulse's live arcs, the pressed strip's crackle). */
function bolt(c: Ctx, x1: number, y1: number, x2: number, y2: number, seed: number, o: { n?: number; jag?: number; w?: number; colour?: string; glowColour?: string; blur?: number }): void {
  const n = o.n ?? 7;
  const jag = o.jag ?? 0.22;
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  c.save();
  c.lineCap = "round";
  c.lineJoin = "round";
  glow(c, o.glowColour ?? GOLD, o.blur ?? 10);
  c.strokeStyle = o.colour ?? "rgba(255,240,200,0.9)";
  c.lineWidth = o.w ?? 1.6;
  c.beginPath();
  c.moveTo(x1, y1);
  for (let i = 1; i < n; i++) {
    const k = i / n;
    const off = (hash(seed * 31 + i) - 0.5) * 2 * jag * len * Math.sin(Math.PI * k);
    c.lineTo(x1 + dx * k + nx * off, y1 + dy * k + ny * off);
  }
  c.lineTo(x2, y2);
  c.stroke();
  c.shadowBlur = 0;
  c.strokeStyle = "rgba(255,255,255,0.95)";
  c.lineWidth = (o.w ?? 1.6) * 0.45;
  c.stroke();
  c.restore();
}

/** A finish's tint of one tile: the win's power spreading (gold), the loss's power dying (ash, with embers). */
type Tint = { kind: "power"; k: number } | { kind: "dead"; k: number; ember: number } | null;

/** The look of one wire from its state (sp: ticks since the pulse first used it, −1 fresh; ld: ticks since laid). */
function wireLook(s: CtState, sp: number, ld: number, tint: Tint): WireLook {
  if (tint && tint.kind === "dead") {
    return { edge: "#0A0706", body: mix("#5A3520", "#141010", tint.k), hi: tint.ember ? `rgba(255,110,60,${(0.7 * tint.ember).toFixed(3)})` : `rgba(214,150,104,${(0.45 * (1 - tint.k) + 0.04).toFixed(3)})`, pad: "#1A1412", warm: 0 };
  }
  if (tint && tint.kind === "power") {
    return { edge: mix("#2A1408", "#6B4A10", tint.k), body: mix("#5A3520", "#F2C75C", tint.k), hi: mix("#D69668", "#FFF6D8", tint.k), glow: tint.k > 0.3 ? GOLD : null, blur: 14 * tint.k, pad: mix("#4A2A16", "#C99A2E", tint.k), warm: tint.k };
  }
  if (sp >= 0) {
    // Live: glowing gold, cooling to amber as its fuse runs down, flickering before the tile is replaced.
    const a = clamp01(sp / s.lv.fadeTicks);
    const late = a > 0.72 && Math.floor(s.tick / 6) % 2 === 1;
    const body = a < 0.3 ? mix("#FFF0C4", "#F2C75C", a / 0.3) : mix("#F2C75C", "#D69A3A", (a - 0.3) / 0.7);
    return { edge: "#5A3A08", body: late ? "#A8742C" : body, hi: late ? "rgba(255,200,140,0.5)" : "rgba(255,252,236,0.95)", glow: late ? null : GOLD, blur: 20 * (1 - a) + 6, pad: GOLD_DEEP, warm: late ? 0.2 : 1 - 0.6 * a };
  }
  const fresh = ld >= 0 && ld < 24 ? 1 - ld / 24 : 0;
  if (fresh) return { edge: mix("#2A1408", "#8A8070", fresh), body: mix("#5A3520", "#FFFFFF", fresh), hi: "#FFFFFF", glow: "#FFFFFF", blur: 14 * fresh, pad: "#6A4028", warm: 0.4 * fresh };
  return COPPER;
}

interface BoardOpts {
  frameLit?: number;
  frameColour?: string;
  tint?: ((x: number, y: number) => Tint) | null;
  noRoute?: boolean;
  noJuice?: boolean;
  noPulse?: boolean;
  noSource?: boolean;
  joinK?: number;
  ended?: boolean;
}

function board(c: Ctx, L: CtLayout, s: CtState, view: CtView | undefined, o: BoardOpts = {}): void {
  const { cw, ch } = L;
  const sz = L.c;
  const ended = o.ended ?? s.ended !== 0;
  // The tray the panels sit in: dark, recessed, gold-lit while overdrive is held (or by a finish).
  const lit = o.frameLit ?? (s.od ? 1 : 0);
  rrect(c, L.bx - 5, L.by - 5, L.bw + 10, L.bh + 10, 13);
  c.fillStyle = "#050508";
  c.fill();
  c.save();
  if (lit > 0) glow(c, o.frameColour ?? GOLD, 18 * lit);
  c.strokeStyle = o.frameColour && lit > 0 ? o.frameColour : lit > 0 ? `rgba(242,199,92,${(0.35 + 0.5 * lit).toFixed(3)})` : "#262836";
  c.lineWidth = 2;
  c.stroke();
  c.restore();

  const route = ended ? { cells: [], end: null } : ctRoute(s, 2);
  const ahead = route.cells[0] ?? (!s.pulse && !ended ? { x: s.src.x, y: s.src.y } : null);
  const fade = s.lv.fadeTicks;
  const looks: WireLook[] = [];
  for (let y = 0; y < CT_ROWS; y++)
    for (let x = 0; x < CT_COLS; x++) {
      const i = ctIndex(x, y);
      const m = s.grid[i]!;
      const px = L.bx + x * cw;
      const py = L.by + y * ch;
      const isAhead = !!ahead && ahead.x === x && ahead.y === y && !ended;
      const sp = s.spent[i]! >= 0 ? s.tick - s.spent[i]! : -1;
      const ld = s.laid[i]! >= 0 ? s.tick - s.laid[i]! : -1;
      const tn = s.turned[i]! >= 0 ? s.tick - s.turned[i]! : -1;
      const tint = o.tint ? o.tint(x, y) : null;
      const look = wireLook(s, sp, ld, tint);
      looks[i] = look;
      panel(c, px, py, cw, ch, { ahead: isAhead, warm: look.warm, dead: !!tint && tint.kind === "dead" && tint.k > 0.5 });
      c.save();
      c.translate(px + cw / 2, py + ch / 2);
      // A turn eases in over 6 ticks (display only; the sim turned it at once).
      const rot = tn >= 0 && tn < 6 && !ended ? (-Math.PI / 2) * (1 - tn / 6) ** 2 : 0;
      tileWire(c, m, cw, ch, look, rot);
      c.restore();
      // The fuse: a thin ring in the panel's corner, the time left before a used tile is replaced (red in its last 30 %).
      if (sp >= 0 && !tint) {
        const a = clamp01(sp / fade);
        c.save();
        c.strokeStyle = a > 0.72 ? "rgba(255,59,92,0.9)" : "rgba(242,199,92,0.75)";
        c.lineWidth = 2;
        c.lineCap = "round";
        c.beginPath();
        c.arc(px + cw - 12, py + 12, 4.5, -Math.PI / 2, -Math.PI / 2 + TAU * (1 - a));
        c.stroke();
        c.restore();
      }
      if (isAhead) {
        // The panel the pulse heads into: gold corner brackets (turn it now).
        c.save();
        c.strokeStyle = GOLD;
        c.lineWidth = 2.5;
        glow(c, GOLD, 8);
        const q = 5;
        const r = sz * 0.24;
        for (const [sx, sy] of [[0, 0], [1, 0], [0, 1], [1, 1]] as const) {
          const cx = px + q + sx * (cw - 2 * q);
          const cy = py + q + sy * (ch - 2 * q);
          const ux = sx ? -1 : 1;
          const uy = sy ? -1 : 1;
          c.beginPath();
          c.moveTo(cx, cy + uy * r);
          c.lineTo(cx, cy);
          c.lineTo(cx + ux * r, cy);
          c.stroke();
        }
        c.restore();
      }
    }

  // A spark where two live tiles join (both powered, their wires meeting at the shared edge).
  const on = (j: number) => (o.tint ? !!looks[j]!.glow && looks[j]!.warm > 0.5 : s.spent[j]! >= 0 && s.tick - s.spent[j]! < (fade * 230) / 240);
  const flick = Math.floor(s.tick / 3);
  for (let y = 0; y < CT_ROWS; y++)
    for (let x = 0; x < CT_COLS; x++) {
      const i = ctIndex(x, y);
      const m = s.grid[i]!;
      if (!on(i)) continue;
      if (x < CT_COLS - 1 && m & CT_E && s.grid[i + 1]! & CT_W && on(i + 1)) joinSpark(c, L.bx + (x + 1) * cw, L.by + (y + 0.5) * ch, sz, i * 7 + flick, o.joinK);
      if (y < CT_ROWS - 1 && m & CT_S && s.grid[i + CT_COLS]! & CT_N && on(i + CT_COLS)) joinSpark(c, L.bx + (x + 0.5) * cw, L.by + (y + 1) * ch, sz, i * 11 + flick, o.joinK);
    }

  // The route ahead: the next two tiles' wire as a dashed light; a red ring where it would burn out.
  if (!ended && !o.noRoute) {
    for (let k = 1; k < route.cells.length; k++) {
      const r = route.cells[k]!;
      c.save();
      c.translate(L.bx + (r.x + 0.5) * cw, L.by + (r.y + 0.5) * ch);
      c.globalAlpha = k === 1 ? 0.85 : 0.5;
      routeWire(c, r.from | r.to, cw, ch);
      c.restore();
    }
    if (route.end && (s.pulse || s.wait > 0)) {
      const e = route.end;
      const k = 0.5 + 0.5 * Math.sin(s.tick / 5);
      rrect(c, L.bx + e.x * cw + 5, L.by + e.y * ch + 5, cw - 10, ch - 10, 8);
      c.strokeStyle = `rgba(255,59,92,${(0.5 + 0.4 * k).toFixed(3)})`;
      c.lineWidth = 2.2;
      c.stroke();
    }
  }

  // The waiting source: a gold socket on the board's edge, its countdown as a ring and a number.
  if (!s.pulse && !ended && !o.noSource) {
    const cx = L.bx + (s.src.x + 0.5) * cw;
    const cy = L.by + (s.src.y + 0.5) * ch;
    const sx = cx + CT_DX[s.src.side]! * (cw / 2);
    const sy = cy + CT_DY[s.src.side]! * (ch / 2);
    const total = s.src.k === 0 ? s.lv.firstWait : s.lv.relaunchWait;
    const k = 1 - clamp01(s.wait / total);
    const pul = 0.5 + 0.5 * Math.sin(s.tick / 4);
    c.save();
    c.fillStyle = "#0A0B10";
    c.beginPath();
    c.arc(sx, sy, 13, 0, TAU);
    c.fill();
    c.strokeStyle = "rgba(242,199,92,0.25)";
    c.lineWidth = 3;
    c.beginPath();
    c.arc(sx, sy, 11, 0, TAU);
    c.stroke();
    c.strokeStyle = GOLD;
    glow(c, GOLD, 10);
    c.beginPath();
    c.arc(sx, sy, 11, -Math.PI / 2, -Math.PI / 2 + TAU * k);
    c.stroke();
    c.fillStyle = GOLD_HI;
    glow(c, GOLD, 16 + 8 * pul);
    c.beginPath();
    c.arc(sx, sy, 5 + 1.5 * pul, 0, TAU);
    c.fill();
    c.restore();
    const ix = -CT_DX[s.src.side]!;
    const iy = -CT_DY[s.src.side]!;
    text(c, (s.wait / 60).toFixed(1), sx + ix * 30 + (ix ? 0 : 26), sy + iy * 30, 13, { colour: GOLD_HI, stroke: INK, strokeW: 4, weight: 900 });
  }

  // The pulse: a white-hot spark with live arcs; in overdrive bigger, whiter, with more arcs.
  if (s.pulse && !o.noPulse) {
    const m = s.grid[ctIndex(s.pulse.x, s.pulse.y)]!;
    const [qx, qy] = ctPulsePoint(L, m, s.pulse.x, s.pulse.y, s.pulse.from, s.pulse.to, s.pulse.p);
    const od = s.od === 1;
    const R = sz * (od ? 0.5 : 0.4);
    c.fillStyle = radial(c, qx, qy, 0, R, [[0, od ? "rgba(255,255,255,0.95)" : "rgba(255,246,214,0.9)"], [0.25, od ? "rgba(255,236,170,0.6)" : "rgba(242,199,92,0.45)"], [1, "rgba(242,199,92,0)"]]);
    c.beginPath();
    c.arc(qx, qy, R, 0, TAU);
    c.fill();
    const arcs = od ? 5 : 3;
    for (let j = 0; j < arcs; j++) {
      const a = hash(s.tick * 13 + j) * TAU;
      const d = sz * (od ? 0.42 : 0.3) * (0.7 + 0.5 * hash(s.tick * 17 + j));
      bolt(c, qx, qy, qx + Math.cos(a) * d, qy + Math.sin(a) * d, s.tick * 7 + j, { n: 4, jag: 0.35, w: od ? 1.6 : 1.2 });
    }
    c.save();
    glow(c, od ? "#FFFFFF" : GOLD, od ? 26 : 16);
    c.fillStyle = "#FFFFFF";
    c.beginPath();
    c.arc(qx, qy, sz * (od ? 0.14 : 0.115), 0, TAU);
    c.fill();
    c.restore();
    c.fillStyle = od ? "#FFF6D8" : GOLD;
    c.beginPath();
    c.arc(qx, qy, sz * 0.06, 0, TAU);
    c.fill();
    // Juice: +1 on each fresh tile, and every 8 in a row a small streak word, both by the pulse.
    const fAge = s.freshTick >= 0 ? s.tick - s.freshTick : -1;
    if (!o.noJuice && fAge >= 0 && fAge < 26) {
      const k = fAge / 26;
      c.save();
      c.globalAlpha = 1 - k;
      text(c, "+1", qx + sz * 0.42, qy - sz * 0.3 - 14 * k, 14, { colour: GOLD_HI, stroke: INK, strokeW: 4, weight: 900 });
      c.restore();
    }
    if (!o.noJuice && s.streak > 0 && s.streak % 8 === 0 && fAge >= 0 && fAge < 50) {
      c.save();
      c.globalAlpha = 1 - fAge / 50;
      text(c, `STREAK ${s.streak}`, clamp(qx, L.bx + 50, L.bx + L.bw - 50), qy + sz * 0.62 + 8, 14, { colour: CYAN, stroke: INK, strokeW: 4, weight: 900 });
      c.restore();
    }
  }

  // The desktop key cursor.
  if (view?.cursor && !ended) {
    const k = view.cursor;
    c.save();
    dash(c, [4, 4]);
    rrect(c, L.bx + k.x * cw + 1, L.by + k.y * ch + 1, cw - 2, ch - 2, 9);
    c.strokeStyle = CYAN;
    c.lineWidth = 2;
    c.stroke();
    c.restore();
  }
}

/** A burn-out, drawn on its own tile: a red flare, scorch cracks, sparks thrown out and smoke rising, and its word. */
function burnFx(c: Ctx, L: CtLayout, bx: number, by: number, age: number, word: string | null, wordFor = 70): void {
  if (age < 0) return;
  const cell = L.c;
  const px = L.bx + bx * L.cw;
  const py = L.by + by * L.ch;
  const cx = px + L.cw / 2;
  const cy = py + L.ch / 2;
  const fl = clamp01(1 - age / 45);
  rrect(c, px + 2, py + 2, L.cw - 4, L.ch - 4, 8);
  c.save();
  if (fl > 0) {
    glow(c, RED, 24 * fl);
    c.fillStyle = `rgba(255,59,92,${(0.62 * fl + 0.12).toFixed(3)})`;
  } else c.fillStyle = "rgba(255,59,92,0.12)";
  c.fill();
  c.restore();
  c.save();
  c.strokeStyle = "rgba(20,8,8,0.75)";
  c.lineWidth = 1.6;
  c.lineCap = "round";
  for (let j = 0; j < 6; j++) {
    const a = (j / 6) * TAU + hash(bx * 9 + by + j) * 0.8;
    const r1 = cell * 0.12;
    const r2 = cell * (0.3 + 0.12 * hash(j + 5));
    c.beginPath();
    c.moveTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
    c.lineTo(cx + (Math.cos(a + 0.2) * (r1 + r2)) / 2, cy + (Math.sin(a + 0.2) * (r1 + r2)) / 2);
    c.lineTo(cx + Math.cos(a) * r2, cy + Math.sin(a) * r2);
    c.stroke();
  }
  c.restore();
  const t = age / 60;
  for (let j = 0; j < (lowFx ? 8 : 16); j++) {
    const a = hash(j * 3 + 1) * TAU;
    const sp = cell * (1.2 + 1.6 * hash(j * 3 + 2));
    const life = 0.5 + 0.6 * hash(j * 3 + 3);
    if (t > life) continue;
    const x = cx + Math.cos(a) * sp * t;
    const y = cy + Math.sin(a) * sp * t + 140 * t * t;
    c.fillStyle = j % 3 ? `rgba(255,200,120,${(1 - t / life).toFixed(3)})` : `rgba(255,90,90,${(1 - t / life).toFixed(3)})`;
    c.fillRect(x - 1.5, y - 1.5, 3, 3);
  }
  for (let j = 0; j < 5; j++) {
    const k = seg(age, 6 + j * 6, 90 + j * 6);
    if (k <= 0 || k >= 1) continue;
    const x = cx + (hash(j + 40) - 0.5) * cell * 0.6 + Math.sin(k * 4 + j) * 6;
    const y = cy - k * cell * 1.1;
    const r = cell * (0.14 + 0.3 * k);
    c.fillStyle = radial(c, x, y, 0, r, [[0, `rgba(70,68,80,${(0.42 * (1 - k)).toFixed(3)})`], [1, "rgba(70,68,80,0)"]]);
    c.beginPath();
    c.arc(x, y, r, 0, TAU);
    c.fill();
  }
  if (word && age < wordFor) {
    const k = age / wordFor;
    c.save();
    c.globalAlpha = k < 0.8 ? 1 : (1 - k) / 0.2;
    const wy = by === 0 ? cy + L.ch * 0.78 : cy - L.ch * 0.72;
    const wx = clamp(cx, L.bx + 60, L.bx + L.bw - 60);
    text(c, word, wx, wy - 6 * k, 15, { colour: "#FF6A7E", stroke: INK, strokeW: 5, weight: 900, shadow: "rgba(255,59,92,0.6)", blur: 10 });
    c.restore();
  }
}

/* ============================== The HUD: one big figure (fresh tiles) ============================== */

function boltShape(c: Ctx, x: number, y: number, h: number): void {
  const w = h * 0.62;
  c.beginPath();
  c.moveTo(x + w * 0.62, y);
  c.lineTo(x + w * 0.08, y + h * 0.56);
  c.lineTo(x + w * 0.46, y + h * 0.56);
  c.lineTo(x + w * 0.3, y + h);
  c.lineTo(x + w * 0.94, y + h * 0.4);
  c.lineTo(x + w * 0.54, y + h * 0.4);
  c.closePath();
}

function hud(c: Ctx, L: CtLayout, s: CtState, o: { lostAge?: number | null; bigScale?: number; bigGlow?: number; bigColour?: string | undefined; sparkGlow?: boolean } = {}): void {
  const H = L.hudH;
  c.fillStyle = linear(c, 0, 0, 0, H + 6, [[0, "rgba(4,5,8,0.92)"], [1, "rgba(4,5,8,0)"]]);
  c.fillRect(0, 0, L.W, H + 6);
  // Sparks: a bolt each, the lost ones dark (a fresh loss cracks red).
  const bh = L.tall ? 24 : 20;
  const total = s.lv.sparks;
  const x0 = Math.max(14, L.bx + 6);
  for (let i = 0; i < total; i++) {
    const x = x0 + i * (bh * 0.62 + 7);
    const y = (H - bh) / 2 - (L.tall ? 3 : 2);
    const alive = i < s.sparks;
    const justLost = !alive && i === s.sparks && o.lostAge != null && o.lostAge < 50;
    boltShape(c, x, y, bh);
    c.save();
    if (alive) {
      c.fillStyle = linear(c, x, y, x, y + bh, [[0, "#FFF0C4"], [0.5, GOLD], [1, GOLD_DEEP]]);
      glow(c, GOLD, o.sparkGlow ? 18 : 8);
      c.fill();
    } else if (justLost) {
      const k = o.lostAge! / 50;
      c.fillStyle = `rgba(255,59,92,${(0.9 * (1 - k) + 0.1).toFixed(3)})`;
      glow(c, RED, 16 * (1 - k));
      c.fill();
      c.shadowBlur = 0;
      c.strokeStyle = INK;
      c.lineWidth = 1.6;
      c.beginPath();
      c.moveTo(x + 2, y + bh * 0.3);
      c.lineTo(x + bh * 0.4, y + bh * 0.55);
      c.lineTo(x + bh * 0.2, y + bh * 0.75);
      c.stroke();
    } else {
      c.strokeStyle = "#3A3E52";
      c.lineWidth = 1.4;
      c.stroke();
      c.fillStyle = "#13141C";
      c.fill();
    }
    c.restore();
  }
  // Fresh tiles: the big figure, centred.
  const big = L.tall ? 38 : 31;
  const cy = L.tall ? 23 : 19;
  const fAge = s.freshTick >= 0 && !s.ended ? s.tick - s.freshTick : -1;
  const pop = fAge >= 0 && fAge < 12 ? 1 + 0.08 * (1 - fAge / 12) : 1;
  const scale = (o.bigScale ?? 1) * pop;
  c.save();
  c.translate(L.W / 2, cy);
  c.scale(scale, scale);
  text(c, String(s.fresh), 0, 1, big, { colour: o.bigColour ?? "#FFE29A", weight: 900, shadow: "rgba(242,199,92,0.55)", blur: o.bigGlow ?? 14 });
  c.restore();
  const xr = Math.min(L.W - 14, L.bx + L.bw - 6);
  text(c, "FRESH TILES", L.W / 2, H - (L.tall ? 9 : 7), L.tall ? 12 : 11, { colour: TEXT_3, weight: 800, track: 1 });
  // Streak: small, right.
  text(c, `×${s.streak}`, xr, L.tall ? 22 : 18, L.tall ? 22 : 19, { colour: s.streak >= 8 ? CYAN : TEXT, weight: 900, align: "right" });
  text(c, "STREAK", xr, H - (L.tall ? 9 : 7), L.tall ? 12 : 11, { colour: TEXT_3, weight: 800, align: "right", track: 1 });
}

/* ============================== The OVERDRIVE strip ============================== */

/** The slim strip: a bolt and the action on the left, the speed on the right, a segmented speed meter along its foot. */
function odStrip(c: Ctx, L: CtLayout, s: CtState, o: { off?: boolean; power?: boolean; dead?: boolean; label?: string | undefined; sub?: string | undefined; still?: boolean } = {}): void {
  const b = L.od;
  const on = s.od === 1 && !o.off;
  const speed = (ctSpeedMilli(s.lv, s.tick) * (on ? CT_OD_NUM / CT_OD_DEN : 1)) / 1000;
  const maxSpeed = (s.lv.speedEnd * CT_OD_NUM) / CT_OD_DEN / 1000;
  const gold = on || !!o.power;
  c.save();
  rrect(c, b.x, b.y, b.w, b.h, 12);
  if (o.dead) {
    c.fillStyle = "#0C0B0A";
    c.fill();
    c.strokeStyle = "#2A2420";
    c.lineWidth = 2;
    c.stroke();
  } else if (gold) {
    c.fillStyle = linear(c, 0, b.y, 0, b.y + b.h, [[0, "#FBEDC4"], [0.5, "#E6C67E"], [1, "#C29A4C"]]);
    glow(c, GOLD, 22);
    c.fill();
    c.shadowBlur = 0;
    c.strokeStyle = "#FFF4D0";
    c.lineWidth = 2;
    c.stroke();
  } else {
    c.fillStyle = linear(c, 0, b.y, 0, b.y + b.h, [[0, "#1D180C"], [1, "#0F0C06"]]);
    c.fill();
    c.strokeStyle = "rgba(242,199,92,0.85)";
    c.lineWidth = 2;
    c.stroke();
  }
  c.restore();
  // Crackle across the pressed strip, behind its words.
  if (on && !o.still && !lowFx) {
    c.save();
    rrect(c, b.x, b.y, b.w, b.h, 12);
    c.clip();
    for (let j = 0; j < 2; j++) {
      const y1 = b.y + b.h * (0.2 + 0.6 * hash(s.tick * 5 + j));
      const y2 = b.y + b.h * (0.2 + 0.6 * hash(s.tick * 5 + j + 9));
      bolt(c, b.x + 6, y1, b.x + b.w - 6, y2, s.tick * 3 + j, { n: 12, jag: 0.04, w: 1.1, glowColour: "#FFFFFF", colour: "rgba(255,255,255,0.45)", blur: 6 });
    }
    c.restore();
  }
  // The speed meter.
  const segs = 30;
  const mx = b.x + 14;
  const mw = b.w - 28;
  const my = b.y + b.h - 8;
  const lit = o.dead ? 0 : o.power ? segs : Math.round(segs * clamp01(speed / maxSpeed));
  for (let i = 0; i < segs; i++) {
    const x = mx + (i * mw) / segs;
    c.fillStyle = o.power ? "#FFFFFF" : i < lit ? (on ? (i > segs * 0.6 ? "#FFFFFF" : "#3A2C08") : GOLD) : gold ? "rgba(58,44,8,0.25)" : o.dead ? "#1A1714" : "#2E2918";
    rrect(c, x, my, mw / segs - 2, 3, 1.5);
    c.fill();
  }
  // The words (shrunk to fit, never cut).
  const ink = gold ? "#1A1405" : o.dead ? "#4A4440" : GOLD;
  const sub = gold ? "#3A2C08" : o.dead ? "#5A5450" : "#A9A9B8";
  const label = o.label ?? (on ? "OVERDRIVE 1.9×" : "HOLD FOR OVERDRIVE");
  const line2 = o.sub ?? `${speed.toFixed(1)} tiles/s`;
  const ty = b.y + (b.h - 6) / 2;
  const bh = L.tall ? 20 : 17;
  boltShape(c, b.x + 14, ty - bh / 2, bh);
  c.save();
  c.fillStyle = ink;
  if (!gold && !o.dead) glow(c, GOLD, 8);
  c.fill();
  c.restore();
  const lx = b.x + 14 + bh * 0.62 + 8;
  const right = b.x + b.w - 14;
  let big = L.tall ? 17 : 16;
  let ss = L.tall ? 14 : 13;
  let lw = textWidth(c, label, big, 900, 1);
  for (; ss > 11; ss--) if (lx + lw + 14 + textWidth(c, line2, ss, 800) <= right) break;
  for (; big > 12 && lx + lw + 14 + textWidth(c, line2, ss, 800) > right; big--) lw = textWidth(c, label, big - 1, 900, 1);
  text(c, label, lx, ty, big, { colour: ink, weight: 900, track: 1, align: "left" });
  text(c, line2, right, ty, ss, { colour: sub, weight: 800, align: "right" });
}

/* ============================== The finishes ============================== */

/**
 * The finish's beats on the presentation clock (ms after the run ended): the moment, the payoff, then RUN BANKED. All
 * of it lands within the arena's PARK_AFTER_MS (lib/battery.ts: an ended arena then draws once a second), so RUN
 * BANKED is in place (CT_FINISH_CARD_MS + CARD_FADE_MS) before the loop parks; the hold leaves it up to be read.
 */
export const CT_FINISH_MOMENT_MS = 700;
export const CT_FINISH_CARD_MS = 1500;
const CARD_FADE_MS = 220;
const CARD_READ_MS = 1500;
/** How long the stage holds an ended run's submit while its finish plays (display only). */
export function circuitEndHoldMs(s: CtState): number {
  return s.ended ? CT_FINISH_CARD_MS + CARD_READ_MS : 0;
}
/** The scene's key (the scenery is static: one painting for every frame). */
export function circuitSceneKey(): number {
  return 2;
}

/** The RUN BANKED card (#712's shared finish card, as The Storm draws it), centred on `mid` (y) in W. */
function paintBanked(c: Ctx, W: number, mid: number, s: CtState, alpha: number): void {
  const win = s.ended === 1;
  const cw = Math.min(324, W - 48);
  const x = (W - cw) / 2;
  const rows: [string, string][] = [
    ["Fresh tiles", String(s.fresh)],
    ["Best streak", String(s.best)],
    // circuitRev 2 scores three things, so the card names three: Overdrive has no points of its own.
    ...(s.rev >= 2 ? [] : [["Overdrive tiles", String(s.odFresh)] as [string, string]]),
    [s.rev >= 2 ? "Sparks retained" : "Sparks kept", `${s.sparks} / ${s.lv.sparks}`],
  ];
  const rowH = 27;
  const ch = 18 + 20 + 36 + 8 + rows.length * rowH + 8 + 8 + 50 + 12;
  const top = Math.round(mid - ch / 2);
  const cut = 16;
  c.save();
  c.globalAlpha = alpha;
  c.beginPath();
  c.moveTo(x + cut, top);
  c.lineTo(x + cw, top);
  c.lineTo(x + cw, top + ch - cut);
  c.lineTo(x + cw - cut, top + ch);
  c.lineTo(x, top + ch);
  c.lineTo(x, top + cut);
  c.closePath();
  c.fillStyle = "rgba(6,9,20,0.94)";
  c.fill();
  c.strokeStyle = win ? LINE : LOSS_RED;
  c.lineWidth = win ? 1 : 1.5;
  c.stroke();
  const px = x + 20;
  const pr = x + cw - 20;
  let y = top + 18;
  c.textBaseline = "top";
  c.textAlign = "left";
  c.font = `700 13px ${FONT}`;
  c.fillStyle = TEXT_2;
  const kicker = win ? "CIRCUIT DUEL · STILL LIVE" : "CIRCUIT DUEL · CIRCUIT DEAD";
  let lx = px;
  for (const ch2 of kicker) {
    c.fillText(ch2, lx, y + 1);
    lx += (typeof c.measureText === "function" ? c.measureText(ch2).width : 8) + 1.4;
  }
  y += 20;
  c.font = `900 28px ${FONT}`;
  c.fillStyle = TEXT;
  c.fillText("RUN BANKED", px, y);
  y += 36 + 8;
  for (const [k, v] of rows) {
    c.fillStyle = LINE;
    c.fillRect(px, y, pr - px, 1);
    c.font = `600 15px ${FONT}`;
    c.fillStyle = TEXT_2;
    c.textAlign = "left";
    c.fillText(k, px, y + 6);
    c.font = `800 15px ${FONT}`;
    c.fillStyle = TEXT;
    c.textAlign = "right";
    c.fillText(v, pr, y + 6);
    y += rowH;
  }
  y += 8;
  c.fillStyle = LINE;
  c.fillRect(px, y, pr - px, 1);
  y += 8;
  c.textBaseline = "alphabetic";
  c.textAlign = "left";
  c.font = `600 15px ${FONT}`;
  c.fillStyle = TEXT_2;
  c.fillText("Score", px, y + 40);
  c.textAlign = "right";
  c.font = `900 44px ${FONT}`;
  c.fillStyle = GOLD;
  c.fillText(String(circuitScore(s)), pr, y + 42);
  c.restore();
}

/** The win's focus: the pulse where it held (or the waiting socket, if the buzzer caught it between sources). */
function winFocus(L: CtLayout, s: CtState): [number, number] {
  if (s.pulse) {
    const m = s.grid[ctIndex(s.pulse.x, s.pulse.y)]!;
    return ctPulsePoint(L, m, s.pulse.x, s.pulse.y, s.pulse.from, s.pulse.to, s.pulse.p);
  }
  return [L.bx + (s.src.x + 0.5) * L.cw + CT_DX[s.src.side]! * (L.cw / 2), L.by + (s.src.y + 0.5) * L.ch + CT_DY[s.src.side]! * (L.ch / 2)];
}

/** WIN, still live at the buzzer (the calm version Joe chose): the moment, the board powering up, then RUN BANKED. */
function paintWin(c: Ctx, L: CtLayout, s: CtState, age: number, view: CtView | undefined): void {
  const k = age / 1000;
  const [qx, qy] = winFocus(L, s);
  const power = age >= CT_FINISH_MOMENT_MS ? easeOut((age - CT_FINISH_MOMENT_MS) / 700) : 0;
  const tint =
    power > 0
      ? (x: number, y: number): Tint => {
          const d = Math.hypot(L.bx + (x + 0.5) * L.cw - qx, L.by + (y + 0.5) * L.ch - qy) / L.c;
          const kk = clamp01(power * 9 - d);
          return kk > 0 ? { kind: "power", k: kk } : null;
        }
      : null;
  board(c, L, { ...s, od: 0 }, view, { noRoute: true, noJuice: true, noPulse: true, frameLit: Math.min(1, k * 1.5), tint, joinK: 0.85, ended: true });
  // The light runs back along the lit wire from the pulse (36 tiles a second), fading as the board powers up.
  const path = livePath(s, 26);
  const front = k * 36;
  if (age < CT_FINISH_MOMENT_MS + 500)
    path.forEach((t, i) => {
      const a = clamp01(1 - Math.abs(i - front) / 5) * (1 - power);
      if (a <= 0) return;
      c.save();
      c.translate(L.bx + (t.x + 0.5) * L.cw, L.by + (t.y + 0.5) * L.ch);
      surgeWire(c, t.m, L.cw, L.ch, a);
      c.restore();
    });
  // Rings out of the pulse, and the pulse held white-hot.
  for (let j = 0; j < 3; j++) {
    const rk = seg(k, j * 0.22, j * 0.22 + 0.8);
    if (rk <= 0 || rk >= 1) continue;
    c.save();
    c.strokeStyle = `rgba(255,236,170,${(0.7 * (1 - rk)).toFixed(3)})`;
    c.lineWidth = 3 * (1 - rk) + 1;
    c.beginPath();
    c.arc(qx, qy, L.c * (0.3 + 3.2 * rk), 0, TAU);
    c.stroke();
    c.restore();
  }
  c.fillStyle = radial(c, qx, qy, 0, L.c * 0.7, [[0, "rgba(255,255,255,1)"], [0.3, "rgba(255,236,170,0.6)"], [1, "rgba(242,199,92,0)"]]);
  c.beginPath();
  c.arc(qx, qy, L.c * 0.7, 0, TAU);
  c.fill();
  c.save();
  glow(c, "#FFFFFF", 22);
  c.fillStyle = "#FFFFFF";
  c.beginPath();
  c.arc(qx, qy, L.c * 0.13, 0, TAU);
  c.fill();
  c.restore();
  // STILL LIVE on a dark pill with a gold edge, above or below the pulse, whichever covers less of the live wire.
  const wa = seg(k, 0.05, 0.3);
  const size = 20;
  const wx = clamp(qx, L.bx + 80, L.bx + L.bw - 80);
  const pts = path.map((t) => [L.bx + (t.x + 0.5) * L.cw, L.by + (t.y + 0.5) * L.ch] as const);
  const cover = (y: number) => pts.filter(([x, py]) => Math.abs(x - wx) < 80 && Math.abs(py - y) < L.ch * 0.6).length;
  const cands = [qy - L.ch * 0.8, qy + L.ch * 0.85].filter((y) => y > L.by + 24 && y < L.by + L.bh - 24);
  const wy = cands.length ? cands.sort((a, b) => cover(a) - cover(b))[0]! : clamp(qy - L.ch * 0.8, L.by + 24, L.by + L.bh - 24);
  if (wa > 0) {
    const tw = textWidth(c, "STILL LIVE", size, 900, 2) + 28;
    c.save();
    c.globalAlpha = wa;
    rrect(c, wx - tw / 2, wy - 18, tw, 36, 18);
    c.fillStyle = "rgba(6,7,11,0.82)";
    c.fill();
    glow(c, GOLD, 14 * (0.6 + 0.4 * power));
    c.strokeStyle = GOLD;
    c.lineWidth = 1.6;
    c.stroke();
    c.restore();
    c.save();
    c.globalAlpha = wa;
    text(c, "STILL LIVE", wx, wy, size, { colour: GOLD_HI, stroke: INK, strokeW: 5, weight: 900, shadow: "rgba(242,199,92,0.8)", blur: 14, track: 2 });
    c.restore();
  }
  hud(c, L, s, { bigScale: 1 + 0.12 * power, bigGlow: 14 + 20 * power, sparkGlow: power > 0 });
  const held = power > 0.5;
  const noBurns = s.burns === 0 ? "no burn-outs" : `${s.burns} burn-out${s.burns === 1 ? "" : "s"}`;
  odStrip(c, L, s, { off: true, power: held, label: held ? "CIRCUIT HELD" : "BUZZER", sub: held ? `75 s live · ${noBurns}` : "the pulse made it to the end", still: true });
}

/** LOSS, the last spark burnt out: the tile blows (LAST SPARK), then the power dies across the board (CIRCUIT DEAD). */
function paintLoss(c: Ctx, L: CtLayout, s: CtState, age: number, view: CtView | undefined): void {
  const k = age / 1000;
  const cut = age >= CT_FINISH_MOMENT_MS ? easeOut((age - CT_FINISH_MOMENT_MS) / 750) : 0;
  const bxp = L.bx + (s.burnX + 0.5) * L.cw;
  const byp = L.by + (s.burnY + 0.5) * L.ch;
  const ember = Math.floor(age / 166);
  const tint =
    cut > 0
      ? (x: number, y: number): Tint => {
          const d = Math.hypot(L.bx + (x + 0.5) * L.cw - bxp, L.by + (y + 0.5) * L.ch - byp) / L.c;
          const kk = clamp01(cut * 10 - d);
          if (kk <= 0) return null;
          return { kind: "dead", k: kk, ember: kk < 1 ? 1 : hash(x * 7 + y * 13 + ember) < 0.12 ? 0.6 : 0 };
        }
      : null;
  if (cut > 0) {
    c.fillStyle = `rgba(0,0,0,${(0.35 * cut).toFixed(3)})`;
    c.fillRect(0, 0, L.W, L.A);
  }
  board(c, L, s, view, { noRoute: true, noJuice: true, noSource: true, tint, frameLit: 1 - cut, frameColour: "rgba(255,90,110,0.8)", ended: true });
  // The blown tile: the burn-out at its full age (the moment), its word LAST SPARK, then CIRCUIT DEAD.
  const burnAge = s.tick - s.burnTick + (age * 60) / 1000;
  burnFx(c, L, s.burnX, s.burnY, burnAge, cut > 0.15 ? "CIRCUIT DEAD" : "LAST SPARK", 1e9);
  const bk0 = seg(k, 0, 0.45);
  if (bk0 > 0 && bk0 < 1) {
    const r = L.c * (0.6 + 1.6 * bk0);
    c.fillStyle = radial(c, bxp, byp, 0, r, [[0, `rgba(255,220,200,${(0.9 * (1 - bk0)).toFixed(3)})`], [0.4, `rgba(255,59,92,${(0.6 * (1 - bk0)).toFixed(3)})`], [1, "rgba(255,59,92,0)"]]);
    c.beginPath();
    c.arc(bxp, byp, r, 0, TAU);
    c.fill();
  }
  hud(c, L, s, { lostAge: Math.min(burnAge, 49), bigColour: cut > 0.5 ? "#C9B07A" : undefined });
  const dead = cut > 0.4;
  odStrip(c, L, s, { off: true, dead, label: dead ? "NO POWER" : undefined, sub: dead ? "the last spark burnt out" : undefined, still: true });
  // The red edge (the gallery's loss red).
  c.save();
  c.strokeStyle = `rgba(255,90,110,${(0.6 * (1 - seg(k, 0.15, 1.0)) + 0.15 * (1 - cut) + 0.2).toFixed(3)})`;
  c.lineWidth = 4;
  c.strokeRect(2, 2, L.W - 4, L.A - 4);
  c.restore();
}

/* ============================== One frame ============================== */

/** Draws the whole frame at the canvas's own size (the stage draws at the canvas size; the intro still at the world's). */
export function drawCircuit(ctx: CanvasRenderingContext2D, s: CtState, size: CanvasSize, view?: CtView): void {
  const c = ctx;
  lowFx = arcadeReducedEffects();
  if (view) view.size = { width: size.width, height: size.height };
  const L = ctLayout(size.width, size.height);
  c.save();
  deviceLayer(c, `circuit-pcb:${L.W}x${L.A}`, (g) => paintPcb(g, L.W, L.A));
  if (s.ended) {
    const age = reducedMotion() ? 1e6 : finishPlaqueAge(c, s.endTick * 4 + s.ended);
    if (s.ended === 1) paintWin(c, L, s, age, view);
    else paintLoss(c, L, s, age, view);
    const cardIn = clamp01((age - CT_FINISH_CARD_MS) / CARD_FADE_MS);
    if (cardIn > 0) {
      c.fillStyle = `rgba(4,5,8,${(0.62 * cardIn).toFixed(3)})`;
      c.fillRect(0, 0, L.W, L.A);
      paintBanked(c, L.W, L.by + L.bh * 0.5, s, cardIn);
    }
    c.restore();
    return;
  }
  board(c, L, s, view);
  const burnAge = s.burnTick >= 0 ? s.tick - s.burnTick : -1;
  if (burnAge >= 0 && burnAge < 120) burnFx(c, L, s.burnX, s.burnY, burnAge, "BURNT OUT");
  hud(c, L, s, { lostAge: burnAge >= 0 ? burnAge : null });
  odStrip(c, L, s);
  // A burn-out's thin red edge (no banner).
  if (burnAge >= 0 && burnAge < 24) {
    c.strokeStyle = `rgba(255,59,92,${(0.55 * (1 - burnAge / 24)).toFixed(3)})`;
    c.lineWidth = 4;
    c.strokeRect(2, 2, L.W - 4, L.A - 4);
  }
  c.restore();
}

/** The game at a level with its art (the stage, stills and the reveal's picture draw through it). */

/**
 * Circuit Duel's entry in the shared arcade effects layer (Joulz, 18 Dec 2026; presentation only). The renderer draws all of
 * its own juice and finishes to the signed mockup, so it declares no shared success events; its miss (burns) is wired
 * to the shared miss effect (the faint red edge pulse, no puff), as every active arcade game's is. Read only.
 */
export const CIRCUIT_FX: ArcadeFxSpec<CtState> = {
  game: "circuit",
  world: "space",
  width: CT_WORLD_W,
  height: CT_WORLD_H,
  shake: false,
  edgeGlow: false,
  // The board is laid out to the canvas size (renderAtCanvasSize), so the edge pulse spans the whole canvas.
  fit: "stretch",
  events: [],
  misses: [{ count: (s) => s.burns }],
};

export function circuitArtGame(view?: CtView, level?: Level | null, rev: number = CIRCUIT_REV): ArcadeGame<CtState, ArcadeInputEvent | null> {
  return { ...circuitGameFor(level, rev), draw: withArcadeFx(CIRCUIT_FX, (ctx, state, size) => drawCircuit(ctx, state, size, view)) };
}

/* ============================== The reveal's run picture ============================== */

/** The run picture's units: square 60-unit tiles and a 14-unit margin (the numbered sockets on the edge are never cut). */
export const CT_RUN_CELL = 60;
export const CT_RUN_PAD = 14;
export const CT_RUN_W = CT_COLS * CT_RUN_CELL + CT_RUN_PAD * 2;
export const CT_RUN_H = CT_ROWS * CT_RUN_CELL + CT_RUN_PAD * 2;

/** What the run picture draws (circuitTrace.ts builds it from the stored run). */
export interface CtRunPicture {
  /** The final board. */
  state: CtState;
  steps: readonly { x: number; y: number; from: number; to: number; fresh: boolean; od: boolean }[];
  burns: readonly { x: number; y: number; cause: number; side?: number }[];
  sources: readonly { x: number; y: number; side: number }[];
}

/** The reveal's run, one tile of it: fresh gold, overdrive white-hot, loops cyan, with a light along its top. */
function runWire(c: Ctx, m: number, cell: number, st: { fresh: boolean; od: boolean }): void {
  c.save();
  c.lineCap = "butt";
  c.lineJoin = "round";
  glow(c, !st.fresh ? CYAN : st.od ? "#FFFFFF" : GOLD, st.od ? 14 : 9);
  c.strokeStyle = !st.fresh ? CYAN : st.od ? "#FFF6D8" : GOLD;
  c.lineWidth = cell * (st.od ? 0.15 : 0.13);
  wirePath(c, m, cell, cell);
  c.stroke();
  c.shadowBlur = 0;
  c.strokeStyle = st.od ? "#FFFFFF" : "rgba(255,250,230,0.7)";
  c.lineWidth = cell * 0.04;
  c.stroke();
  c.restore();
}

/**
 * The reveal's picture of a run (the gallery's, rounds 2 and 3): the final board in the same raised panels and copper
 * (the copper dimmed), every tile the pulse ran lit along the wire it took in order (fresh gold, overdrive white-hot,
 * loops cyan), a small chevron showing the way it ran in tiles it crossed once, each burn-out a red tile with a cross,
 * each source numbered in order on the edge, sparks at the joins of the wire still live at the end and, if the run was
 * still live at the buzzer, the pulse where it ended. Drawn in run-picture units (CT_RUN_W × CT_RUN_H); the caller scales.
 */
export function paintCircuitRun(ctx: CanvasRenderingContext2D, run: CtRunPicture): void {
  const c = ctx;
  lowFx = arcadeReducedEffects();
  const cell = CT_RUN_CELL;
  const ox = CT_RUN_PAD;
  const oy = CT_RUN_PAD;
  const F = run.state;
  const bw = CT_COLS * cell;
  const bh = CT_ROWS * cell;
  c.save();
  rrect(c, ox - 6, oy - 6, bw + 12, bh + 12, 12);
  c.fillStyle = "#050508";
  c.fill();
  c.strokeStyle = "rgba(242,199,92,0.45)";
  c.lineWidth = 1.5;
  c.stroke();
  for (let y = 0; y < CT_ROWS; y++)
    for (let x = 0; x < CT_COLS; x++) {
      const px = ox + x * cell;
      const py = oy + y * cell;
      panel(c, px, py, cell, cell, {});
      c.save();
      c.translate(px + cell / 2, py + cell / 2);
      cable(c, F.grid[ctIndex(x, y)]!, cell, cell, { edge: "#1E0F06", body: "#5A3420", hi: "rgba(214,150,104,0.3)", hiW: 0.03, w: 0.15, pad: "#4A2A16", warm: 0 });
      c.restore();
    }
  // The run, tile by tile in order.
  for (const st of run.steps) {
    c.save();
    c.translate(ox + (st.x + 0.5) * cell, oy + (st.y + 0.5) * cell);
    runWire(c, st.from | st.to, cell, st);
    c.restore();
  }
  // Which way it ran: a small chevron in every third tile it crossed once, pointing on along the wire.
  const visits = new Map<number, number>();
  for (const st of run.steps) visits.set(ctIndex(st.x, st.y), (visits.get(ctIndex(st.x, st.y)) ?? 0) + 1);
  run.steps.forEach((st, i) => {
    if (i % 3 !== 1 || (visits.get(ctIndex(st.x, st.y)) ?? 0) > 1) return;
    const cx = ox + (st.x + 0.5) * cell;
    const cy = oy + (st.y + 0.5) * cell;
    let mx = cx;
    let my = cy;
    if (CT_OPP[st.from] !== st.to) {
      const kx = cx + ((CT_DX[st.from]! + CT_DX[st.to]!) * cell) / 2;
      const ky = cy + ((CT_DY[st.from]! + CT_DY[st.to]!) * cell) / 2;
      const ang = Math.atan2(cy - ky, cx - kx);
      mx = kx + (Math.cos(ang) * cell) / 2;
      my = ky + (Math.sin(ang) * cell) / 2;
    }
    const a = Math.atan2(CT_DY[st.to]! - CT_DY[st.from]!, CT_DX[st.to]! - CT_DX[st.from]!);
    c.save();
    c.translate(mx, my);
    c.rotate(a);
    c.strokeStyle = "#1A1405";
    c.lineWidth = 2.2;
    c.lineJoin = "round";
    c.beginPath();
    c.moveTo(-3, -4);
    c.lineTo(2, 0);
    c.lineTo(-3, 4);
    c.stroke();
    c.restore();
  });
  // Each burn-out: its tile red with a cross.
  for (const b of run.burns) {
    const px = ox + b.x * cell;
    const py = oy + b.y * cell;
    rrect(c, px + 3, py + 3, cell - 6, cell - 6, 8);
    c.save();
    glow(c, RED, 12);
    c.strokeStyle = RED;
    c.lineWidth = 2.5;
    c.stroke();
    c.restore();
    c.fillStyle = "rgba(255,59,92,0.18)";
    c.fill();
    const cx = px + cell / 2;
    const cy = py + cell / 2;
    const r = cell * 0.16;
    c.fillStyle = RED;
    c.beginPath();
    c.arc(cx, cy, r + 4, 0, TAU);
    c.fill();
    c.save();
    c.strokeStyle = "#FFFFFF";
    c.lineWidth = 2.4;
    c.lineCap = "round";
    c.beginPath();
    c.moveTo(cx - r * 0.6, cy - r * 0.6);
    c.lineTo(cx + r * 0.6, cy + r * 0.6);
    c.moveTo(cx + r * 0.6, cy - r * 0.6);
    c.lineTo(cx - r * 0.6, cy + r * 0.6);
    c.stroke();
    c.restore();
  }
  // Each source, numbered in order, on the board's edge.
  run.sources.forEach((src, i) => {
    const sx = ox + (src.x + 0.5) * cell + (CT_DX[src.side]! * cell) / 2;
    const sy = oy + (src.y + 0.5) * cell + (CT_DY[src.side]! * cell) / 2;
    c.save();
    c.fillStyle = "#0A0B10";
    c.beginPath();
    c.arc(sx, sy, 11, 0, TAU);
    c.fill();
    glow(c, GOLD, 12);
    c.fillStyle = GOLD;
    c.beginPath();
    c.arc(sx, sy, 8.5, 0, TAU);
    c.fill();
    c.restore();
    text(c, String(i + 1), sx, sy + 0.5, 12, { colour: "#1A1405", weight: 900 });
  });
  // The wire still live at the end sparks where its tiles join, as in play.
  const end = F.tick;
  const on = (j: number) => F.spent[j]! >= 0 && end - F.spent[j]! < (F.lv.fadeTicks * 230) / 240;
  for (let y = 0; y < CT_ROWS; y++)
    for (let x = 0; x < CT_COLS; x++) {
      const i = ctIndex(x, y);
      const m = F.grid[i]!;
      if (!on(i)) continue;
      if (x < CT_COLS - 1 && m & CT_E && F.grid[i + 1]! & CT_W && on(i + 1)) joinSpark(c, ox + (x + 1) * cell, oy + (y + 0.5) * cell, cell, i * 7, 0.8);
      if (y < CT_ROWS - 1 && m & CT_S && F.grid[i + CT_COLS]! & CT_N && on(i + CT_COLS)) joinSpark(c, ox + (x + 0.5) * cell, oy + (y + 1) * cell, cell, i * 11, 0.8);
    }
  // Still live at the buzzer: the pulse where the run ended.
  if (F.ended === 1 && F.pulse) {
    const m = F.grid[ctIndex(F.pulse.x, F.pulse.y)]!;
    const [qx, qy] = ctPulsePoint({ bx: ox, by: oy, cw: cell, ch: cell }, m, F.pulse.x, F.pulse.y, F.pulse.from, F.pulse.to, F.pulse.p);
    c.fillStyle = radial(c, qx, qy, 0, cell * 0.45, [[0, "rgba(255,255,255,1)"], [0.35, "rgba(255,236,170,0.55)"], [1, "rgba(242,199,92,0)"]]);
    c.beginPath();
    c.arc(qx, qy, cell * 0.45, 0, TAU);
    c.fill();
  }
  c.restore();
}
