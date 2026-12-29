/**
 * Night Shift's art (shiftRev 1, Dec 2026; docs/arcade-standard/nightshift.md), built to Joe's signed gallery round 2
 * (docs/mockups/nightshift-gallery/ on #723): the camera zoomed to six tiles across and following the thief, a slim HUD on
 * the roof edge, a slab floor with cast shadows, walls with lit tops, crates with lit lids, moonlight through the windows,
 * a darkness layer with light holes, a vignette, amber torch beams drawn on exactly the sim's lit tiles (`nsLitTiles`,
 * with a hatch and an edge line), edge chevrons to anything out of view, being spotted shown in the world, and the win
 * and loss finishes in the world before the RUN BANKED card with the grader's own parts.
 *
 * Display only: everything is drawn from the sim's state (and, for the finishes, the time since the run ended, from the
 * stage's presentation clock), never Math.random; the floor's scuffs come from a display-only seeded stream. Never
 * imported by the sim or the server replay.
 *
 * The bounds rule: every wall, crate, light and piece sits on its tile, so what looks lit is what is seen. The thief and
 * the guards slide between tiles over the first ticks of a beat (display only: the sim's tile changes on the beat).
 *
 * The view is the canvas's own shape (the play screen's slot; elsewhere the 390 × 720 world): tiles are W ÷ 6 square,
 * the floor sits between a 40 px HUD and a 14 px foot, and the camera is a pure function of the state and the size, so a
 * tap lands on the tile drawn under it (`nsTileAtView`).
 */
import type { ArcadeGame, ArcadeInputEvent, CanvasSize } from "./engine";
import type { Level } from "@/lib/levels/levels";
import type { ArcadeFxSpec } from "./arcadeFx.renderer";
import {
  NS_BEAT, NS_COLS, NS_DIRS, NS_FLOORS, NS_LIVE, NS_QUIET, NS_ROWS, NS_TILES, SHIFT_REV_HEIST, T_CRATE, T_FLOOR, T_WALL, nightshiftGameFor,
  nightshiftScore, nightshiftStdParts, nsBeat, nsCol, nsCycleBeats, nsDoorOpen, nsGuardAt, nsLitBy, nsLitTiles, nsMode, nsRow, nsShutterOpen, nsWalkPath,
  type NsFloor, type NsLevel, type NsState,
} from "./nightshift";
import { drawNightshift2, nightshiftFinishMs } from "./nightshift2End.renderer";
import { ns2TileAt, ns2TileRect } from "./nightshift2Look.renderer";
import { finishPlaqueAge } from "./finishPlaque.renderer";
import { reducedMotion } from "./art.renderer";

/** The world the reveals, the intro still, replays and the checks draw at (the play screen draws at its slot's shape). */
export const NS_WORLD_W = 390;
export const NS_WORLD_H = 720;
export const NS_BG = "#04060C";
/** Tiles across the screen (the gallery's round 2). */
export const NS_ACROSS = 6;
export const NS_HUD_H = 40;
export const NS_FOOT_H = 14;

/** The finish's timing, seconds after the run ended. The buzzer's runs on LOSS_PACE of the win's, to fit the 3 s the
 *  round's clock runs on after the buzzer, and its RUN BANKED card comes up sooner (LOSS_BANK_AT_S, over the dawn and
 *  the pan) so it can be read for 1.5 s before the reveal. */
export const NS_BANK_AT_S = 3.6;
export const NS_LOSS_PACE = 0.55;
export const NS_LOSS_BANK_AT_S = 1.2;
export const NS_WIN_READ_S = 1.6;
export const NS_LOSS_READ_S = 1.5;

/** The finish's length on the live stage, ms (the stage holds its submit this long). */
export function nightshiftEndHoldMs(s: NsState): number {
  if (!s.ended) return 0;
  if (s.rev >= SHIFT_REV_HEIST) return nightshiftFinishMs(s);
  return s.fi >= NS_FLOORS ? Math.round((NS_BANK_AT_S + NS_WIN_READ_S) * 1000) : Math.round((NS_LOSS_BANK_AT_S + NS_LOSS_READ_S) * 1000);
}

/* ---------------------------------------------------------------- Palettes (game art, exempt from tokens) */

type RGB = readonly [number, number, number];
interface FloorPalette {
  floor: RGB;
  seam: RGB;
  wallTop: RGB;
  wallFace: RGB;
  trim: RGB;
}
/** Per floor: cool slate, then green-grey, then plum. */
const FLOORS: readonly FloorPalette[] = [
  { floor: [30, 39, 57], seam: [17, 22, 34], wallTop: [66, 77, 102], wallFace: [33, 39, 56], trim: [96, 108, 140] },
  { floor: [28, 43, 46], seam: [15, 25, 27], wallTop: [60, 83, 85], wallFace: [29, 43, 45], trim: [90, 120, 122] },
  { floor: [39, 33, 54], seam: [22, 18, 32], wallTop: [80, 68, 105], wallFace: [40, 33, 56], trim: [116, 100, 146] },
];
const rgb = (c: RGB, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
const shade = (c: RGB, k: number): RGB => [0, 1, 2].map((i) => Math.max(0, Math.min(255, Math.round(c[i]! * k)))) as unknown as RGB;
const TORCH: RGB = [255, 206, 118];
const MOON: RGB = [150, 182, 255];
const DAWN: RGB = [255, 168, 120];
const GOLD = "#F2C75C";
const CYAN = "#3BD9F0";
const RED = "#E5484D";
const GREEN = "#3DD68C";
const AMBER = "#FFCE76";
const FONT = "Archivo, system-ui, sans-serif";
/* The HUD and the RUN BANKED card take the app's tokens' values (DESIGN.md): drawn on the canvas, so written out. */
const T_BG = "#04060C";
const T_RAISED = "#090D1A";
const T_LINE = "#223058";
const T_TEXT = "#EEF2FF";
const T_TEXT2 = "#B5C6DD";
const T_TEXT3 = "#8F9BBF";
const T_GOLD = "#E2C07A";
const T_WIN = "#16C35B";
const T_LOSS = "#FF5A6E";

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const seg = (t: number, a: number, b: number) => clamp((t - a) / (b - a), 0, 1);
const ease = (k0: number) => {
  const k = clamp(k0, 0, 1);
  return k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2;
};
const easeOut = (k: number) => 1 - (1 - clamp(k, 0, 1)) ** 3;
function hexA(hex: string, a: number): string {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}
/** The display-only stream for the floor's scuffs (xorshift, seeded per floor), never the sim's. */
function displayRng(seed: number): () => number {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return ((s >>> 0) % 100000) / 100000;
  };
}
function rrect(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  const q = Math.min(r, w / 2, h / 2);
  c.beginPath();
  c.moveTo(x + q, y);
  c.lineTo(x + w - q, y);
  c.quadraticCurveTo(x + w, y, x + w, y + q);
  c.lineTo(x + w, y + h - q);
  c.quadraticCurveTo(x + w, y + h, x + w - q, y + h);
  c.lineTo(x + q, y + h);
  c.quadraticCurveTo(x, y + h, x, y + h - q);
  c.lineTo(x, y + q);
  c.quadraticCurveTo(x, y, x + q, y);
  c.closePath();
}
function text(c: CanvasRenderingContext2D, s: string, x: number, y: number, size: number, o: { color?: string; weight?: number; align?: CanvasTextAlign; shadow?: string; blur?: number; stroke?: string; strokeW?: number } = {}): void {
  c.save();
  c.font = `${o.weight ?? 800} ${Math.max(10, size)}px ${FONT}`;
  c.textAlign = o.align ?? "center";
  c.textBaseline = "middle";
  if (o.shadow) {
    c.shadowColor = o.shadow;
    c.shadowBlur = o.blur ?? 12;
  }
  if (o.stroke) {
    c.lineWidth = o.strokeW ?? 4;
    c.strokeStyle = o.stroke;
    c.lineJoin = "round";
    c.strokeText(s, x, y);
  }
  c.fillStyle = o.color ?? T_TEXT;
  c.fillText(s, x, y);
  c.restore();
}
/** Text that fits `maxW`: shrinks (never under 10 px), never cut. */
function fitText(c: CanvasRenderingContext2D, s: string, x: number, y: number, maxW: number, size: number, weight: number, align: CanvasTextAlign, color: string): void {
  let px = size;
  c.font = `${weight} ${px}px ${FONT}`;
  while (px > 10 && c.measureText(s).width > maxW) {
    px -= 1;
    c.font = `${weight} ${px}px ${FONT}`;
  }
  text(c, s, x, y, px, { weight, align, color });
}
/** A gold or white pop that rises and fades (k: 0…1 of its life). */
function pop(c: CanvasRenderingContext2D, s: string, x: number, y: number, k: number, o: { size?: number; color?: string; glow?: string; rise?: number } = {}): void {
  if (k <= 0 || k >= 1) return;
  const a = k < 0.15 ? k / 0.15 : k > 0.7 ? (1 - k) / 0.3 : 1;
  const sc = k < 0.15 ? 0.7 + 0.3 * (k / 0.15) + 0.12 * Math.sin((k / 0.15) * Math.PI) : 1;
  c.save();
  c.globalAlpha = a;
  c.translate(x, y - (o.rise ?? 18) * k);
  c.scale(sc, sc);
  text(c, s, 0, 0, o.size ?? 20, { color: o.color ?? "#F6D77E", stroke: "rgba(6,8,15,.85)", strokeW: 5, weight: 900, shadow: o.glow ?? "rgba(246,215,126,.55)", blur: 14 });
  c.restore();
}

/* ---------------------------------------------------------------- Geometry and the camera */

export interface NsGeo {
  W: number;
  H: number;
  tw: number;
  worldW: number;
  worldH: number;
  viewY: number;
  viewH: number;
}
export function nsGeo(size: CanvasSize): NsGeo {
  const W = size.width;
  const H = size.height;
  const tw = W / NS_ACROSS;
  return { W, H, tw, worldW: NS_COLS * tw, worldH: NS_ROWS * tw, viewY: NS_HUD_H, viewH: Math.max(tw, H - NS_HUD_H - NS_FOOT_H) };
}
const gx = (g: NsGeo, t: number) => nsCol(t) * g.tw;
const gy = (g: NsGeo, t: number) => nsRow(t) * g.tw;
const gcx = (g: NsGeo, t: number) => (nsCol(t) + 0.5) * g.tw;
const gcy = (g: NsGeo, t: number) => (nsRow(t) + 0.5) * g.tw;

/** How far into the current beat the slide is (0 at the beat, 1 two ticks before the next). */
const slideK = (s: NsState) => Math.min(1, (s.fTick % NS_BEAT) / (NS_BEAT - 2));

/** The thief's drawn centre, world px. */
function thiefAt(g: NsGeo, s: NsState): [number, number] {
  const k = slideK(s);
  // shiftRev 2: onto the conveyor, then along it, in the same beat.
  if (s.via !== undefined && s.via >= 0) {
    const [a, b, kk] = k < 0.5 ? [s.from, s.via, k * 2] : [s.via, s.pos, k * 2 - 1];
    return [lerp(gcx(g, a), gcx(g, b), kk), lerp(gcy(g, a), gcy(g, b), kk)];
  }
  return [lerp(gcx(g, s.from), gcx(g, s.pos), k), lerp(gcy(g, s.from), gcy(g, s.pos), k)];
}

/** shiftRev 2's floors. */
export const NS_FLOOR_NAMES = ["Bank lobby", "Security level", "Treasury"] as const;

/** Ticks the camera holds on the spot where the thief was seen, and the pan back. */
const SPOT_TICKS = 48;
const SPOT_HOLD = 12;

/** The finish's clock, seconds (live stage), or null while the run is on. Reveals and stills draw a settled finish. */
interface Finish {
  win: number | null;
  loss: number | null;
}

/**
 * The camera's top-left, world px: centred on the thief, clamped to the floor's edges. Being spotted, it holds on the
 * spot, then pans back; on a win it stays on the exit; on a loss it pans to the battery and the shut exit.
 */
function cameraFor(g: NsGeo, s: NsState, fx: Finish): { x: number; y: number } {
  const floor = s.floors[Math.min(s.fi, NS_FLOORS - 1)]!;
  let [tx, ty] = thiefAt(g, s);
  const since = s.tick - s.lastSeenTick;
  if (!s.ended && s.lastSeenTile >= 0 && since >= 0 && since < SPOT_TICKS) {
    const k = ease(seg(since, SPOT_HOLD, SPOT_TICKS));
    tx = lerp(gcx(g, s.lastSeenTile), tx, k);
    ty = lerp(gcy(g, s.lastSeenTile), ty, k);
  }
  if (fx.win !== null) {
    tx = gcx(g, floor.exit);
    ty = gcy(g, floor.exit);
  }
  if (fx.loss !== null) {
    const k = ease(seg(fx.loss, 0.5, 2.2));
    tx = lerp(tx, (gcx(g, floor.battery) + gcx(g, floor.exit)) / 2, k);
    ty = lerp(ty, (gcy(g, floor.battery) + gcy(g, floor.exit)) / 2, k);
  }
  return { x: clamp(tx - g.W / 2, 0, Math.max(0, g.worldW - g.W)), y: clamp(ty - g.viewH / 2, 0, Math.max(0, g.worldH - g.viewH)) };
}

/** The live stage's view: the last frame's size and finish, so a tap maps through the camera drawn. */
export interface NsView {
  size: CanvasSize | null;
  fx: Finish;
  dir: [number, number];
  /** The tick the battery was seen taken on this floor (-1: not carried), for the door and the pop. */
  batTick: number;
}
export function nsNewView(): NsView {
  return { size: null, fx: { win: null, loss: null }, dir: [0, -1], batTick: -1 };
}

/**
 * The tile under a point of the view (`x`, `y` in the canvas's own px), or null off the floor, on the HUD or the foot.
 * The camera is a pure function of the state and the size, so this is the tile drawn under the point.
 */
export function nsTileAtView(s: NsState, size: CanvasSize, x: number, y: number, fx: Finish = { win: null, loss: null }): { col: number; row: number } | null {
  if (s.rev >= SHIFT_REV_HEIST) return ns2TileAt(s, size, x, y);
  const g = nsGeo(size);
  if (y < g.viewY || y > g.viewY + g.viewH) return null;
  const cam = cameraFor(g, s, fx);
  const col = Math.floor((x + cam.x) / g.tw);
  const row = Math.floor((y - g.viewY + cam.y) / g.tw);
  if (col < 0 || row < 0 || col >= NS_COLS || row >= NS_ROWS) return null;
  return { col, row };
}

/** A tile's rectangle on the view (canvas px) for a state at a size: checks sample the drawn light through it. */
export function nsTileRectOnView(s: NsState, size: CanvasSize, tile: number): { x: number; y: number; w: number; h: number; inView: boolean } {
  if (s.rev >= SHIFT_REV_HEIST) return ns2TileRect(s, size, tile);
  const g = nsGeo(size);
  const cam = cameraFor(g, s, { win: null, loss: null });
  const x = gx(g, tile) - cam.x;
  const y = gy(g, tile) - cam.y + g.viewY;
  return { x, y, w: g.tw, h: g.tw, inView: x >= 0 && x + g.tw <= g.W && y >= g.viewY && y + g.tw <= g.viewY + g.viewH };
}

/* ---------------------------------------------------------------- Lit tiles (cached per floor and beat) */

const litCache = new WeakMap<NsFloor, Map<number, number[]>>();
function litAt(floor: NsFloor, lv: NsLevel, beat: number, mode = NS_QUIET): number[] {
  let m = litCache.get(floor);
  if (!m) {
    m = new Map();
    litCache.set(floor, m);
  }
  const key = (beat % nsCycleBeats(lv)) * 3 + mode;
  let lit = m.get(key);
  if (!lit) {
    lit = [...nsLitTiles(floor, lv, beat, mode)];
    m.set(key, lit);
  }
  return lit;
}

/* ---------------------------------------------------------------- The floor's static art */

interface FloorArt {
  canvas: HTMLCanvasElement | null;
  windows: { x: number; y: number; w: number }[];
}
const artCache = new WeakMap<NsFloor, Map<string, FloorArt>>();

function windowsOf(g: NsGeo): { x: number; y: number; w: number }[] {
  const out: { x: number; y: number; w: number }[] = [];
  for (let col = 2; col < NS_COLS - 1; col += 3) {
    const x = gx(g, col) + g.tw * 0.14;
    const y = gy(g, col) + g.tw * 0.16;
    out.push({ x: x + (g.tw * 0.72) / 2, y: y + g.tw * 0.46, w: g.tw * 0.72 });
  }
  return out;
}

function paintFloor(c: CanvasRenderingContext2D, g: NsGeo, floor: NsFloor, fi: number): void {
  const P = FLOORS[fi]!;
  const grid = floor.grid;
  const rnd = displayRng(9001 + fi * 77);
  const u = g.tw / 32.5;
  const th = g.tw;
  const wall = (t: number) => t < 0 || t >= NS_TILES || grid[t] === T_WALL;
  let gr: CanvasGradient;
  // Floor: big slabs (two tiles a side), seams, scuffs and grain.
  for (let t = 0; t < NS_TILES; t++) {
    if (wall(t)) continue;
    const x = gx(g, t);
    const y = gy(g, t);
    const col = nsCol(t);
    const row = nsRow(t);
    const slab = ((col >> 1) + (row >> 1)) % 2 ? 1.0 : 0.93;
    c.fillStyle = rgb(shade(P.floor, slab * (0.94 + rnd() * 0.1)));
    c.fillRect(x, y, g.tw + 0.5, th + 0.5);
    c.fillStyle = rgb(P.seam, 0.55);
    if (col % 2 === 0) c.fillRect(x, y, 1.5, th);
    if (row % 2 === 0) c.fillRect(x, y, g.tw, 1.5);
    for (let k = 0; k < 6; k++) {
      c.fillStyle = `rgba(255,255,255,${0.015 + rnd() * 0.03})`;
      c.fillRect(x + rnd() * g.tw, y + rnd() * th, (1 + rnd() * 5) * u, u);
    }
    if (rnd() < 0.16) {
      c.strokeStyle = "rgba(0,0,0,.2)";
      c.lineWidth = 1.2;
      c.beginPath();
      const sx = x + rnd() * g.tw * 0.7;
      const sy = y + rnd() * th * 0.7;
      c.moveTo(sx, sy);
      c.quadraticCurveTo(sx + 6 * u, sy + 4 * u, sx + (10 + rnd() * 6) * u, sy + rnd() * 6 * u);
      c.stroke();
    }
  }
  // Cast shadows: every wall and crate darkens the floor below and to its right.
  for (let t = 0; t < NS_TILES; t++) {
    if (grid[t] === T_FLOOR) continue;
    const x = gx(g, t);
    const y = gy(g, t);
    const sh = grid[t] === T_WALL ? 0.42 : 0.34;
    if (!wall(t + NS_COLS) && grid[t + NS_COLS] !== T_CRATE) {
      gr = c.createLinearGradient(x, y + th, x, y + th * 1.5);
      gr.addColorStop(0, `rgba(0,0,0,${sh})`);
      gr.addColorStop(1, "rgba(0,0,0,0)");
      c.fillStyle = gr;
      c.fillRect(x + g.tw * 0.18, y + th, g.tw, th * 0.5);
    }
    if (nsCol(t) < NS_COLS - 1 && grid[t + 1] === T_FLOOR) {
      gr = c.createLinearGradient(x + g.tw, y, x + g.tw * 1.3, y);
      gr.addColorStop(0, `rgba(0,0,0,${sh * 0.8})`);
      gr.addColorStop(1, "rgba(0,0,0,0)");
      c.fillStyle = gr;
      c.fillRect(x + g.tw, y + th * 0.2, g.tw * 0.3, th);
    }
  }
  // Walls: a lit top face with a trim line, and a darker front face wherever the floor shows below.
  for (let t = 0; t < NS_TILES; t++) {
    if (!wall(t)) continue;
    const x = gx(g, t);
    const y = gy(g, t);
    const open = !wall(t + NS_COLS) && nsRow(t) < NS_ROWS - 1;
    const face = open ? th * 0.34 : 0;
    gr = c.createLinearGradient(x, y, x, y + th - face);
    gr.addColorStop(0, rgb(shade(P.wallTop, 1.12)));
    gr.addColorStop(1, rgb(P.wallTop));
    c.fillStyle = gr;
    c.fillRect(x, y, g.tw + 0.5, th - face + 0.5);
    c.fillStyle = "rgba(0,0,0,.08)";
    for (let k = 1; k < 3; k++) c.fillRect(x, y + ((th - face) * k) / 3, g.tw, 1);
    if (!wall(t - NS_COLS)) {
      c.fillStyle = rgb(P.trim, 0.9);
      c.fillRect(x, y, g.tw + 0.5, 3 * u);
    }
    if (nsCol(t) > 0 && !wall(t - 1)) {
      c.fillStyle = rgb(P.trim, 0.5);
      c.fillRect(x, y, 2 * u, th - face);
    }
    if (face) {
      gr = c.createLinearGradient(x, y + th - face, x, y + th);
      gr.addColorStop(0, rgb(P.wallFace));
      gr.addColorStop(1, rgb(shade(P.wallFace, 0.6)));
      c.fillStyle = gr;
      c.fillRect(x, y + th - face, g.tw + 0.5, face + 0.5);
      c.fillStyle = "rgba(255,255,255,.07)";
      c.fillRect(x, y + th - face, g.tw + 0.5, 1.5);
      for (let k = 1; k < 3; k++) {
        c.fillStyle = "rgba(0,0,0,.16)";
        c.fillRect(x, y + th - face + (face * k) / 3, g.tw, 1.5);
      }
    }
  }
  // Windows in the outer top wall (moonlight comes in through them).
  for (let col = 2; col < NS_COLS - 1; col += 3) {
    const x = gx(g, col) + g.tw * 0.14;
    const y = gy(g, col) + th * 0.16;
    const w = g.tw * 0.72;
    const h = th * 0.46;
    c.fillStyle = "#0b1020";
    c.fillRect(x - 2, y - 2, w + 4, h + 4);
    gr = c.createLinearGradient(x, y, x, y + h);
    gr.addColorStop(0, "#36508a");
    gr.addColorStop(1, "#18264a");
    c.fillStyle = gr;
    c.fillRect(x, y, w, h);
    c.fillStyle = "rgba(0,0,0,.5)";
    c.fillRect(x + w / 2 - 1, y, 2, h);
    c.fillRect(x, y + h / 2 - 1, w, 2);
    c.fillStyle = "rgba(200,220,255,.25)";
    c.fillRect(x + 3, y + 3, w * 0.18, h * 0.3);
  }
  // Crates: a lit lid with planks, banded sides and a front face (on their tile: the bounds rule).
  for (let t = 0; t < NS_TILES; t++) {
    if (grid[t] !== T_CRATE) continue;
    const x = gx(g, t) + 3 * u;
    const y = gy(g, t) + 3 * u;
    const w = g.tw - 6 * u;
    const h = th - 6 * u;
    const face = h * 0.28;
    c.fillStyle = "rgba(0,0,0,.35)";
    c.fillRect(x + 4 * u, y + 5 * u, w - 4 * u, h - 5 * u + 3 * u);
    gr = c.createLinearGradient(x, y, x + w, y + h - face);
    gr.addColorStop(0, "#bf8a4e");
    gr.addColorStop(1, "#8a5f33");
    c.fillStyle = gr;
    c.fillRect(x, y, w, h - face);
    c.fillStyle = "rgba(70,42,18,.45)";
    for (let k = 1; k < 4; k++) c.fillRect(x, y + ((h - face) * k) / 4, w, 1.2);
    c.strokeStyle = "rgba(60,36,16,.8)";
    c.lineWidth = 2 * u;
    c.strokeRect(x + 2 * u, y + 2 * u, w - 4 * u, h - face - 4 * u);
    c.beginPath();
    c.moveTo(x + 3 * u, y + 3 * u);
    c.lineTo(x + w - 3 * u, y + h - face - 3 * u);
    c.stroke();
    c.fillStyle = "rgba(200,200,210,.5)";
    for (const [nx, ny] of [
      [x + 4 * u, y + 4 * u],
      [x + w - 6 * u, y + 4 * u],
      [x + 4 * u, y + h - face - 6 * u],
      [x + w - 6 * u, y + h - face - 6 * u],
    ] as const)
      c.fillRect(nx, ny, 2 * u, 2 * u);
    gr = c.createLinearGradient(x, y + h - face, x, y + h);
    gr.addColorStop(0, "#6a4626");
    gr.addColorStop(1, "#4a2f18");
    c.fillStyle = gr;
    c.fillRect(x, y + h - face, w, face);
    c.fillStyle = "rgba(255,220,160,.3)";
    c.fillRect(x, y, w, 1.5);
  }
  // The hatch at the start: the stairwell you came up by.
  {
    const x = gx(g, floor.start);
    const y = gy(g, floor.start);
    const w = g.tw;
    const h = th;
    const m = 7 * u;
    c.fillStyle = "rgba(4,6,12,.88)";
    c.fillRect(x + m, y + m, w - 2 * m, h - 2 * m);
    c.strokeStyle = "rgba(170,186,220,.5)";
    c.lineWidth = 2 * u;
    c.strokeRect(x + m, y + m, w - 2 * m, h - 2 * m);
    for (let k = 1; k < 5; k++) {
      c.fillStyle = `rgba(170,186,220,${0.06 + k * 0.05})`;
      c.fillRect(x + m + 4 * u, y + m + ((h - 2 * m) * k) / 5, w - 2 * m - 8 * u, 2 * u);
    }
    c.strokeStyle = "rgba(242,199,92,.14)";
    c.setLineDash([6 * u, 6 * u]);
    c.strokeRect(x + 3 * u, y + 3 * u, w - 6 * u, h - 6 * u);
    c.setLineDash([]);
  }
}

/** The floor's art, drawn once per floor and size on its own canvas (where there is a document), else straight on. */
function floorArt(c: CanvasRenderingContext2D, g: NsGeo, floor: NsFloor, fi: number): FloorArt {
  const dpr = typeof c.getTransform === "function" ? Math.max(1, Math.abs(c.getTransform().a)) : 1;
  const key = `${g.tw.toFixed(3)}@${dpr.toFixed(2)}`;
  let m = artCache.get(floor);
  if (!m) {
    m = new Map();
    artCache.set(floor, m);
  }
  let art = m.get(key);
  if (!art) {
    let canvas: HTMLCanvasElement | null = null;
    if (typeof document !== "undefined") {
      canvas = document.createElement("canvas");
      canvas.width = Math.ceil(g.worldW * dpr);
      canvas.height = Math.ceil(g.worldH * dpr);
      const a = canvas.getContext("2d");
      if (a) {
        a.setTransform(dpr, 0, 0, dpr, 0, 0);
        paintFloor(a, g, floor, fi);
      } else canvas = null;
    }
    art = { canvas, windows: windowsOf(g) };
    if (m.size > 6) m.clear();
    m.set(key, art);
  }
  return art;
}

/* ---------------------------------------------------------------- The torch light */

function litPath(c: CanvasRenderingContext2D, g: NsGeo, lit: readonly number[]): void {
  c.beginPath();
  for (const t of lit) c.rect(gx(g, t) - 0.25, gy(g, t) - 0.25, g.tw + 0.5, g.tw + 0.5);
}
interface GuardDraw {
  x: number;
  y: number;
  dx: number;
  dy: number;
  tile: number;
  kind?: "sentry" | "camera" | "light";
  reach?: number;
}
function beamGlow(c: CanvasRenderingContext2D, g: NsGeo, lv: NsLevel, guards: readonly GuardDraw[], lit: readonly number[], a: number): void {
  if (!lit.length || a <= 0) return;
  c.save();
  litPath(c, g, lit);
  c.clip();
  c.globalCompositeOperation = "lighter";
  // Every lit tile keeps a warm wash to the beam's far end (amber means danger, and nothing else).
  c.fillStyle = rgb(TORCH, 0.13 * a);
  c.fillRect(0, 0, g.worldW, g.worldH);
  for (const gd of guards) {
    const r = (gd.reach ?? lv.reach) * g.tw * 1.05;
    const ang = Math.atan2(gd.dy, gd.dx);
    const spread = 0.62;
    const gr = c.createRadialGradient(gd.x, gd.y, 2, gd.x, gd.y, r);
    gr.addColorStop(0, rgb(TORCH, 0.62 * a));
    gr.addColorStop(0.3, rgb(TORCH, 0.36 * a));
    gr.addColorStop(1, rgb(TORCH, 0.05 * a));
    c.fillStyle = gr;
    c.beginPath();
    c.moveTo(gd.x, gd.y);
    c.arc(gd.x, gd.y, r * 1.6, ang - spread * 1.6, ang + spread * 1.6);
    c.closePath();
    c.fill();
    c.fillStyle = rgb(TORCH, 0.035 * a);
    c.fillRect(0, 0, g.worldW, g.worldH);
  }
  c.restore();
}
function beamEdge(c: CanvasRenderingContext2D, g: NsGeo, lit: readonly number[], a: number): void {
  if (!lit.length || a <= 0) return;
  const L = new Set(lit);
  c.save();
  c.strokeStyle = rgb(TORCH, 0.85 * a);
  c.lineWidth = 2;
  c.lineCap = "round";
  c.beginPath();
  for (const t of lit) {
    const x = gx(g, t);
    const y = gy(g, t);
    const col = nsCol(t);
    if (!L.has(t - NS_COLS)) {
      c.moveTo(x, y);
      c.lineTo(x + g.tw, y);
    }
    if (!L.has(t + NS_COLS)) {
      c.moveTo(x, y + g.tw);
      c.lineTo(x + g.tw, y + g.tw);
    }
    if (col === 0 || !L.has(t - 1)) {
      c.moveTo(x, y);
      c.lineTo(x, y + g.tw);
    }
    if (col === NS_COLS - 1 || !L.has(t + 1)) {
      c.moveTo(x + g.tw, y);
      c.lineTo(x + g.tw, y + g.tw);
    }
  }
  c.stroke();
  // A fine warm hatch inside the light, so the danger reads even where the glow is faint.
  litPath(c, g, lit);
  c.clip();
  c.strokeStyle = rgb(TORCH, 0.09 * a);
  c.lineWidth = 1.2;
  c.beginPath();
  for (let d = -g.worldH; d < g.worldW + g.worldH; d += 12) {
    c.moveTo(d, 0);
    c.lineTo(d + g.worldH, g.worldH);
  }
  c.stroke();
  c.restore();
}

/* ---------------------------------------------------------------- Sprites (S: the figure's width across the shoulders) */

function guardSprite(c: CanvasRenderingContext2D, x: number, y: number, dx: number, dy: number, S: number, torchOff: boolean): void {
  const ang = Math.atan2(dy, dx) + Math.PI / 2;
  c.save();
  c.translate(x, y);
  c.fillStyle = "rgba(0,0,0,.45)";
  c.beginPath();
  c.ellipse(3, S * 0.18, S * 0.52, S * 0.32, 0, 0, Math.PI * 2);
  c.fill();
  c.rotate(ang);
  c.fillStyle = "#34406a";
  c.beginPath();
  c.ellipse(-S * 0.38, -S * 0.04, S * 0.12, S * 0.2, -0.25, 0, Math.PI * 2);
  c.fill();
  rrect(c, S * 0.16, -S * 0.6, S * 0.17, S * 0.52, S * 0.08);
  c.fill();
  c.fillStyle = "#3c4a7a";
  c.beginPath();
  c.ellipse(0, 0, S * 0.5, S * 0.33, 0, 0, Math.PI * 2);
  c.fill();
  c.strokeStyle = "rgba(205,220,255,.75)";
  c.lineWidth = Math.max(1.5, S * 0.04);
  c.stroke();
  c.fillStyle = "rgba(210,255,120,.7)";
  c.fillRect(-S * 0.46, S * 0.04, S * 0.92, S * 0.08);
  c.fillStyle = "#1b2136";
  c.fillRect(S * 0.19, -S * 0.72, S * 0.12, S * 0.2);
  c.fillStyle = torchOff ? "#555" : "#FFE6A8";
  if (!torchOff) {
    c.shadowColor = "#FFD27A";
    c.shadowBlur = 12;
  }
  c.beginPath();
  c.arc(S * 0.25, -S * 0.74, S * 0.08, 0, Math.PI * 2);
  c.fill();
  c.shadowBlur = 0;
  c.fillStyle = "#151b2e";
  c.beginPath();
  c.arc(0, -S * 0.02, S * 0.22, 0, Math.PI * 2);
  c.fill();
  c.strokeStyle = "rgba(205,220,255,.45)";
  c.lineWidth = 1;
  c.stroke();
  c.fillStyle = "#0b0f1a";
  c.beginPath();
  c.ellipse(0, -S * 0.21, S * 0.17, S * 0.09, 0, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = "rgba(242,199,92,.95)";
  c.fillRect(-S * 0.04, -S * 0.09, S * 0.08, S * 0.06);
  c.restore();
}
function playerSprite(c: CanvasRenderingContext2D, x: number, y: number, dir: readonly [number, number], S: number, o: { alpha?: number; scale?: number; bat?: boolean } = {}): void {
  const ang = Math.atan2(dir[1], dir[0]) + Math.PI / 2;
  c.save();
  c.translate(x, y);
  c.globalAlpha = o.alpha ?? 1;
  if (o.scale) c.scale(o.scale, o.scale);
  c.fillStyle = "rgba(0,0,0,.5)";
  c.beginPath();
  c.ellipse(3, S * 0.2, S * 0.54, S * 0.33, 0, 0, Math.PI * 2);
  c.fill();
  const gl = c.createRadialGradient(0, 0, S * 0.2, 0, 0, S * 0.95);
  gl.addColorStop(0, "rgba(59,217,240,0)");
  gl.addColorStop(0.6, "rgba(59,217,240,.2)");
  gl.addColorStop(1, "rgba(59,217,240,0)");
  c.fillStyle = gl;
  c.beginPath();
  c.arc(0, 0, S * 0.95, 0, Math.PI * 2);
  c.fill();
  c.rotate(ang);
  c.fillStyle = "#1a1d2b";
  rrect(c, -S * 0.24, S * 0.12, S * 0.48, S * 0.32, S * 0.08);
  c.fill();
  c.strokeStyle = "rgba(220,235,255,.5)";
  c.lineWidth = 1;
  c.stroke();
  if (o.bat) {
    c.fillStyle = GOLD;
    c.shadowColor = GOLD;
    c.shadowBlur = 12;
    c.fillRect(-S * 0.08, S * 0.17, S * 0.16, S * 0.22);
    c.shadowBlur = 0;
  }
  const rim = Math.max(1.6, S * 0.045);
  c.strokeStyle = "rgba(225,238,255,.85)";
  c.lineWidth = rim;
  c.fillStyle = "#3a4262";
  for (const sx of [-1, 1]) {
    c.beginPath();
    c.ellipse(sx * S * 0.39, -S * 0.08, S * 0.12, S * 0.21, sx * 0.3, 0, Math.PI * 2);
    c.fill();
    c.stroke();
  }
  c.fillStyle = "#454e74";
  rrect(c, -S * 0.42, -S * 0.2, S * 0.84, S * 0.42, S * 0.2);
  c.fill();
  c.stroke();
  c.strokeStyle = GOLD;
  c.lineWidth = Math.max(2, S * 0.06);
  c.beginPath();
  c.moveTo(-S * 0.36, -S * 0.12);
  c.quadraticCurveTo(0, -S * 0.3, S * 0.36, -S * 0.12);
  c.stroke();
  c.fillStyle = GOLD;
  c.beginPath();
  c.moveTo(S * 0.03, 0);
  c.lineTo(-S * 0.07, S * 0.12);
  c.lineTo(0, S * 0.12);
  c.lineTo(-S * 0.03, S * 0.22);
  c.lineTo(S * 0.08, S * 0.09);
  c.lineTo(S * 0.01, S * 0.09);
  c.closePath();
  c.fill();
  c.fillStyle = "#151827";
  c.beginPath();
  c.arc(0, -S * 0.12, S * 0.23, 0, Math.PI * 2);
  c.fill();
  c.strokeStyle = "rgba(242,199,92,.7)";
  c.lineWidth = 1.5;
  c.stroke();
  c.fillStyle = CYAN;
  c.shadowColor = CYAN;
  c.shadowBlur = 10;
  rrect(c, -S * 0.15, -S * 0.32, S * 0.3, S * 0.08, S * 0.04);
  c.fill();
  c.restore();
}
/* shiftRev 2, drawn plainly until its look is built: the gold, the posts, doors, shutters and conveyors. */

function goldSprite(c: CanvasRenderingContext2D, x: number, y: number, S: number): void {
  c.save();
  c.fillStyle = "#26304a";
  c.fillRect(x - S * 0.62, y - S * 0.62, S * 1.24, S * 1.24);
  c.strokeStyle = GOLD;
  c.lineWidth = 2;
  c.strokeRect(x - S * 0.62, y - S * 0.62, S * 1.24, S * 1.24);
  c.fillStyle = GOLD;
  c.beginPath();
  c.moveTo(x - S * 0.28, y - S * 0.2);
  c.lineTo(x + S * 0.28, y - S * 0.2);
  c.lineTo(x + S * 0.44, y + S * 0.22);
  c.lineTo(x - S * 0.44, y + S * 0.22);
  c.closePath();
  c.fill();
  c.restore();
}
/** A camera or a security light on its wall or crate, pointing the way it faces. */
function postSprite(c: CanvasRenderingContext2D, x: number, y: number, dx: number, dy: number, S: number, col: string, on: boolean): void {
  c.save();
  c.fillStyle = "#10162a";
  c.strokeStyle = on ? col : hexA(col, 0.45);
  c.lineWidth = 2;
  c.beginPath();
  c.arc(x, y, S * 0.32, 0, Math.PI * 2);
  c.fill();
  c.stroke();
  c.fillStyle = on ? col : hexA(col, 0.45);
  c.beginPath();
  c.moveTo(x + dx * S * 0.46, y + dy * S * 0.46);
  c.lineTo(x - dy * S * 0.2, y + dx * S * 0.2);
  c.lineTo(x + dy * S * 0.2, y - dx * S * 0.2);
  c.closePath();
  c.fill();
  c.restore();
}
/** A door or shutter across its tile: `shut` fills it, open leaves its posts; `soon` marks a shutter that will move. */
function gateArt(c: CanvasRenderingContext2D, g: NsGeo, tile: number, col: string, shut: number, soon: boolean): void {
  const x = gx(g, tile);
  const y = gy(g, tile);
  const w = g.tw;
  c.save();
  c.fillStyle = "#1b2440";
  const half = (w / 2) * clamp(shut, 0, 1);
  if (half > 0) {
    c.fillRect(x, y + 1, half, w - 2);
    c.fillRect(x + w - half, y + 1, half, w - 2);
    c.fillStyle = hexA(col, 0.35);
    for (let k = 1; k < 5; k++) {
      c.fillRect(x, y + (k * w) / 5 - 1, half, 2);
      c.fillRect(x + w - half, y + (k * w) / 5 - 1, half, 2);
    }
  }
  c.strokeStyle = col;
  c.lineWidth = 2.5;
  if (soon) c.setLineDash([6, 5]);
  c.strokeRect(x + 1.5, y + 1.5, w - 3, w - 3);
  c.restore();
}
function beltArt(c: CanvasRenderingContext2D, g: NsGeo, tile: number, dir: number, move: number): void {
  const [dx, dy] = NS_DIRS[dir]!;
  const x = gx(g, tile);
  const y = gy(g, tile);
  c.save();
  c.beginPath();
  c.rect(x + 1, y + 1, g.tw - 2, g.tw - 2);
  c.clip();
  c.fillStyle = "rgba(20,30,58,.9)";
  c.fillRect(x, y, g.tw, g.tw);
  c.strokeStyle = "rgba(143,155,191,.8)";
  c.lineWidth = 3;
  const cx = x + g.tw / 2;
  const cy = y + g.tw / 2;
  const a = g.tw * 0.2;
  for (const o of [-1, -0.5, 0, 0.5, 1]) {
    const px = cx + dx * g.tw * (o + move / 2);
    const py = cy + dy * g.tw * (o + move / 2);
    c.beginPath();
    c.moveTo(px - dx * a - dy * a, py - dy * a - dx * a);
    c.lineTo(px, py);
    c.lineTo(px - dx * a + dy * a, py - dy * a + dx * a);
    c.stroke();
  }
  c.restore();
}
/** The dashed edge of some tiles: what will be lit next, or once the gold is taken. */
function dashedEdge(c: CanvasRenderingContext2D, g: NsGeo, tiles: readonly number[], a: number): void {
  const L = new Set(tiles);
  c.save();
  c.strokeStyle = rgb(TORCH, a);
  c.lineWidth = 1.5;
  c.setLineDash([5, 5]);
  c.beginPath();
  for (const t of tiles) {
    const x = gx(g, t);
    const y = gy(g, t);
    for (const [n, x0, y0, x1, y1] of [[t - NS_COLS, 0, 0, 1, 0], [t + NS_COLS, 0, 1, 1, 1], [t - 1, 0, 0, 0, 1], [t + 1, 1, 0, 1, 1]] as const)
      if (!L.has(n)) {
        c.moveTo(x + x0 * g.tw, y + y0 * g.tw);
        c.lineTo(x + x1 * g.tw, y + y1 * g.tw);
      }
  }
  c.stroke();
  c.restore();
}
function batterySprite(c: CanvasRenderingContext2D, x: number, y: number, S: number, t: number, dim: boolean): void {
  const pulse = 0.5 + 0.5 * Math.sin(t * 4);
  c.save();
  c.translate(x, y);
  const gr = c.createRadialGradient(0, 0, 2, 0, 0, S * 1.3);
  gr.addColorStop(0, `rgba(242,199,92,${(dim ? 0.25 : 0.45) + 0.2 * pulse})`);
  gr.addColorStop(1, "rgba(242,199,92,0)");
  c.fillStyle = gr;
  c.beginPath();
  c.arc(0, 0, S * 1.3, 0, Math.PI * 2);
  c.fill();
  c.strokeStyle = `rgba(242,199,92,${0.2 + 0.5 * (1 - pulse)})`;
  c.lineWidth = 2;
  c.beginPath();
  c.arc(0, 0, S * (0.6 + 0.35 * pulse), 0, Math.PI * 2);
  c.stroke();
  c.fillStyle = "rgba(0,0,0,.45)";
  c.fillRect(-S * 0.24 + 3, -S * 0.38 + 4, S * 0.48, S * 0.76);
  c.fillStyle = GOLD;
  rrect(c, -S * 0.24, -S * 0.38, S * 0.48, S * 0.76, 4);
  c.fill();
  c.fillRect(-S * 0.1, -S * 0.48, S * 0.2, S * 0.11);
  c.fillStyle = "rgba(255,255,255,.35)";
  c.fillRect(-S * 0.18, -S * 0.32, S * 0.07, S * 0.62);
  c.fillStyle = "#3a2a06";
  c.beginPath();
  c.moveTo(S * 0.05, -S * 0.27);
  c.lineTo(-S * 0.11, S * 0.03);
  c.lineTo(0, S * 0.03);
  c.lineTo(-S * 0.05, S * 0.27);
  c.lineTo(S * 0.11, -S * 0.05);
  c.lineTo(0, -S * 0.05);
  c.closePath();
  c.fill();
  c.restore();
}
function exitArt(c: CanvasRenderingContext2D, g: NsGeo, tile: number, open: boolean, k: number, t: number, word = "EXIT"): void {
  const x = gx(g, tile);
  const y = gy(g, tile);
  const w = g.tw;
  const h = g.tw;
  const m = w * 0.08;
  const col = open ? GREEN : RED;
  const pulse = 0.5 + 0.5 * Math.sin(t * 3);
  c.save();
  const gr = c.createRadialGradient(x + w / 2, y + h / 2, 2, x + w / 2, y + h / 2, w * 1.3);
  gr.addColorStop(0, hexA(col, 0.4 + 0.15 * pulse));
  gr.addColorStop(1, hexA(col, 0));
  c.fillStyle = gr;
  c.fillRect(x - w, y - h, w * 3, h * 3);
  c.fillStyle = "#06080e";
  c.fillRect(x + m, y + m, w - 2 * m, h - 2 * m);
  const inner = w - 4 * m;
  const gap = inner * 0.5 * clamp(k, 0, 1);
  c.fillStyle = open ? "#123a2a" : "#3a1416";
  c.fillRect(x + 2 * m, y + 2 * m, inner / 2 - gap, h - 4 * m);
  c.fillRect(x + w / 2 + gap, y + 2 * m, inner / 2 - gap, h - 4 * m);
  if (gap > 0) {
    c.fillStyle = hexA(GREEN, 0.55);
    c.fillRect(x + w / 2 - gap, y + 2 * m, gap * 2, h - 4 * m);
  }
  c.strokeStyle = col;
  c.lineWidth = 3;
  c.strokeRect(x + m, y + m, w - 2 * m, h - 2 * m);
  text(c, word, x + w / 2, y + h * 0.3, Math.max(12, w * 0.2), { color: col, weight: 900, shadow: col, blur: 8 });
  c.strokeStyle = col;
  c.lineWidth = 2.5;
  c.beginPath();
  if (!open) {
    c.rect(x + w / 2 - w * 0.09, y + h * 0.56, w * 0.18, h * 0.15);
    c.moveTo(x + w / 2 - w * 0.055, y + h * 0.56);
    c.arc(x + w / 2, y + h * 0.56, w * 0.055, Math.PI, 0);
  } else {
    c.moveTo(x + w / 2, y + h * 0.75);
    c.lineTo(x + w / 2, y + h * 0.5);
    c.moveTo(x + w / 2 - w * 0.08, y + h * 0.58);
    c.lineTo(x + w / 2, y + h * 0.5);
    c.lineTo(x + w / 2 + w * 0.08, y + h * 0.58);
  }
  c.stroke();
  c.restore();
}
/** A chevron at the view's edge pointing to something off screen. */
function edgeMark(c: CanvasRenderingContext2D, g: NsGeo, sx: number, sy: number, col: string): void {
  const top = g.viewY;
  const bot = g.viewY + g.viewH;
  const m = 16;
  if (sx >= 0 && sx <= g.W && sy >= top && sy <= bot) return;
  const ex = clamp(sx, m, g.W - m);
  const ey = clamp(sy, top + m, bot - m);
  const ang = Math.atan2(sy - ey, sx - ex);
  c.save();
  c.translate(ex, ey);
  c.fillStyle = "rgba(6,8,15,.75)";
  c.beginPath();
  c.arc(0, 0, 11, 0, Math.PI * 2);
  c.fill();
  c.rotate(ang);
  c.fillStyle = col;
  c.beginPath();
  c.moveTo(7, 0);
  c.lineTo(-4, -6);
  c.lineTo(-1, 0);
  c.lineTo(-4, 6);
  c.closePath();
  c.fill();
  c.restore();
}

/* ---------------------------------------------------------------- The HUD on the roof edge */

function pill(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number): void {
  rrect(c, x, y, w, h, h / 2);
  c.fillStyle = "rgba(4,6,12,0.74)";
  c.fill();
  c.strokeStyle = "rgba(238,242,255,0.12)";
  c.lineWidth = 1;
  c.stroke();
}
function drawHud(c: CanvasRenderingContext2D, g: NsGeo, s: NsState, fx: Finish): void {
  const y = 5;
  const h = 30;
  const cy = y + h / 2;
  c.save();
  c.textBaseline = "middle";
  // FLOOR n/3
  c.font = `700 13px ${FONT}`;
  const lab = "FLOOR";
  const lw = c.measureText(lab).width + 1.6 * lab.length * 0.65;
  c.font = `800 17px ${FONT}`;
  const fl = `${Math.min(s.fi + 1, NS_FLOORS)}/${NS_FLOORS}`;
  const vw = c.measureText(fl).width;
  const w1 = 12 + lw + 6 + vw + 12;
  pill(c, 8, y, w1, h);
  text(c, lab, 20, cy + 0.5, 13, { weight: 700, align: "left", color: T_TEXT3 });
  text(c, fl, 20 + lw + 6, cy + 0.5, 17, { weight: 800, align: "left", color: T_TEXT });
  // The battery cell.
  const bx = 8 + w1 + 6;
  pill(c, bx, y, 48, h);
  const on = s.battery === 1 || fx.win !== null || s.fi >= NS_FLOORS;
  if (s.rev >= SHIFT_REV_HEIST) {
    // shiftRev 2: the gold bar, lit while carried.
    c.save();
    c.fillStyle = on ? T_GOLD : "rgba(238,242,255,0.3)";
    c.beginPath();
    c.moveTo(bx + 16, cy - 5);
    c.lineTo(bx + 32, cy - 5);
    c.lineTo(bx + 37, cy + 6);
    c.lineTo(bx + 11, cy + 6);
    c.closePath();
    c.fill();
    c.restore();
  } else {
  const cx0 = bx + 10;
  const cw = 24;
  const ch = 13;
  c.save();
  if (on) {
    c.shadowColor = hexA(T_GOLD, 0.6);
    c.shadowBlur = 8;
  }
  c.strokeStyle = on ? T_GOLD : "rgba(238,242,255,0.4)";
  c.lineWidth = 2;
  rrect(c, cx0 + 1, cy - ch / 2 + 1, cw - 2, ch - 2, 3);
  c.stroke();
  c.restore();
  c.fillStyle = on ? T_GOLD : "rgba(238,242,255,0.4)";
  c.fillRect(cx0 + cw + 2, cy - 2.5, 3, 5);
  if (on) c.fillRect(cx0 + 4, cy - ch / 2 + 4, cw - 8, ch - 8);
  }
  // UNSEEN ●●● or SEEN ×n, on the right.
  const seen = s.seen > 0;
  const label = seen ? "SEEN" : "UNSEEN";
  c.font = `700 13px ${FONT}`;
  const tw = c.measureText(label).width + label.length * 0.65;
  const lit = fx.win !== null && fx.win > 1.9 ? NS_FLOORS : Math.min(NS_FLOORS, s.unseenFloors);
  c.font = `800 17px ${FONT}`;
  const val = `×${s.seen}`;
  const valW = seen ? c.measureText(val).width : 3 * 9 + 2 * 4;
  const w2 = 12 + tw + 6 + valW + 12;
  const rx = g.W - 8 - w2;
  pill(c, rx, y, w2, h);
  text(c, label, rx + 12, cy + 0.5, 13, { weight: 700, align: "left", color: seen ? T_LOSS : T_WIN });
  if (seen) text(c, val, rx + 12 + tw + 6, cy + 0.5, 17, { weight: 800, align: "left", color: T_LOSS });
  else
    for (let i = 0; i < NS_FLOORS; i++) {
      const px = rx + 12 + tw + 6 + i * 13 + 4.5;
      c.save();
      c.beginPath();
      c.arc(px, cy, 4.5, 0, Math.PI * 2);
      if (i < lit) {
        c.fillStyle = T_GOLD;
        c.shadowColor = T_GOLD;
        c.shadowBlur = 6;
      } else c.fillStyle = "rgba(238,242,255,0.18)";
      c.fill();
      c.restore();
    }
  c.restore();
}

/* ---------------------------------------------------------------- RUN BANKED */

function drawBank(c: CanvasRenderingContext2D, g: NsGeo, s: NsState, win: boolean, ageS: number): void {
  const a = clamp(ageS / 0.35, 0, 1);
  if (a <= 0) return;
  const parts = nightshiftStdParts(s);
  const score = nightshiftScore(s);
  const sum = parts.reduce((t, p) => t + p.points, 0);
  const rows: { label: string; detail: string; value: number }[] = parts.map((p) => ({ label: p.label, detail: p.detail ?? "", value: p.points }));
  if (score > sum) rows.push({ label: "For playing", detail: "the least any played run scores", value: score - sum });
  const w = Math.min(320, g.W * 0.82);
  const rowH = 48;
  const h = 18 + 18 + 4 + 30 + 10 + rows.length * rowH + 8 + 46 + 16;
  const x = (g.W - w) / 2;
  const top = clamp(g.H * 0.46 - h / 2, g.viewY + 6, Math.max(g.viewY + 6, g.H - h - 6));
  c.save();
  c.globalAlpha = a;
  const k = 14;
  c.beginPath();
  c.moveTo(x + k, top);
  c.lineTo(x + w, top);
  c.lineTo(x + w, top + h - k);
  c.lineTo(x + w - k, top + h);
  c.lineTo(x, top + h);
  c.lineTo(x, top + k);
  c.closePath();
  c.fillStyle = T_RAISED;
  c.fill();
  c.strokeStyle = T_LINE;
  c.lineWidth = 1;
  c.stroke();
  const x0 = x + 18;
  const x1 = x + w - 18;
  let y = top + 18 + 9;
  fitText(c, "RUN BANKED", x0, y, x1 - x0, 13, 700, "left", T_TEXT3);
  y += 9 + 4 + 15;
  fitText(c, win ? "CLEAN SWEEP" : "DAWN BREAKS", x0, y, x1 - x0, 24, 800, "left", T_TEXT);
  y += 15 + 10;
  for (const r of rows) {
    c.fillStyle = T_LINE;
    c.fillRect(x0, y, x1 - x0, 1);
    c.font = `800 15px ${FONT}`;
    const vw = c.measureText(String(r.value)).width;
    fitText(c, r.label, x0, y + 16, x1 - x0 - vw - 12, 15, 600, "left", T_TEXT2);
    fitText(c, r.detail, x0, y + 34, x1 - x0 - vw - 12, 13, 600, "left", T_TEXT3);
    text(c, String(r.value), x1, y + rowH / 2, 15, { weight: 800, align: "right", color: T_TEXT });
    y += rowH;
  }
  y += 8;
  c.fillStyle = T_LINE;
  c.fillRect(x0, y, x1 - x0, 1);
  text(c, "Score", x0, y + 26, 15, { weight: 600, align: "left", color: T_TEXT2 });
  text(c, String(score), x1, y + 24, 32, { weight: 800, align: "right", color: T_GOLD });
  c.restore();
}

/* ---------------------------------------------------------------- One frame */

/** The success layer: Night Shift's moments are its own (spotted, the battery, the finishes), drawn in the world. */
export const NIGHTSHIFT_FX: ArcadeFxSpec<NsState> = {
  game: "nightshift",
  world: "realworld",
  width: NS_WORLD_W,
  height: NS_WORLD_H,
  shake: false,
  events: [],
  // Seen by a guard: the shared red edge pulse and a puff on the tile where it happened (the world's own "Spotted" pop and
  // ghost are drawn by the renderer).
  misses: [
    {
      count: (s) => s.seen,
      at: (s) => {
        const r = nsTileRectOnView(s, { width: NS_WORLD_W, height: NS_WORLD_H }, s.lastSeenTile >= 0 ? s.lastSeenTile : s.pos);
        return { x: r.x + r.w / 2, y: r.y + r.h / 2 };
      },
    },
  ],
};

let darkLayer: HTMLCanvasElement | null = null;

/**
 * Draws the state at the canvas's size. `view` (the live stage only): the finishes animate on the presentation clock,
 * RUN BANKED follows them, and the camera's inputs are kept for the stage's taps. Without it (reveals, replays, stills,
 * checks) a finished run shows its finish settled, without the card.
 */
export function drawNightshift(c: CanvasRenderingContext2D, s: NsState, size: CanvasSize, view?: NsView): void {
  if (s.rev >= SHIFT_REV_HEIST) {
    // The bank heist has its signed December 2026 look (nightshift2Look.renderer.ts); this file draws shiftRev 1.
    if (view) view.size = size;
    drawNightshift2(c, s, size, view !== undefined);
    return;
  }
  const g = nsGeo(size);
  const fi = Math.min(s.fi, NS_FLOORS - 1);
  const F = s.floors[fi]!;
  const P = FLOORS[fi]!;
  const won = s.ended !== 0 && s.fi >= NS_FLOORS;
  const lost = s.ended !== 0 && !won;
  // The finish's clock: live, seconds since the run ended (the presentation clock); elsewhere settled.
  let age = 99;
  if (view && s.ended) age = Math.max(0, finishPlaqueAge(c, s.finishTick || s.tick) / 1000);
  if (view && s.ended && reducedMotion()) age = 99;
  const fx: Finish = { win: won ? age : null, loss: lost ? age / NS_LOSS_PACE : null };
  if (view) {
    view.size = size;
    view.fx = fx;
  }
  const clock = s.tick / 60 + (s.ended ? age : 0);
  const beat = nsBeat(s);
  const S = g.W * 0.09;
  const SG = g.W * 0.088;
  const win = fx.win;
  const loss = fx.loss;
  const lightsOn = win !== null ? seg(win, 0.7, 2.4) : 0;
  const dawn = loss !== null ? easeOut(seg(loss, 0.1, 2.6)) : 0;
  const torchA = win !== null ? 1 - seg(win, 1.1, 1.5) : loss !== null ? 1 - seg(loss, 0.9, 1.3) : 1;
  const heist = s.rev >= SHIFT_REV_HEIST;
  const mode = won ? NS_QUIET : nsMode(s);
  const taken = s.battery === 1 || won;
  const lit = litAt(F, s.lv, beat, mode);

  // Guards at this tick: on their tile, sliding in from the last one over the first ticks of the beat they stepped on.
  const k = slideK(s);
  const guards: GuardDraw[] = F.guards.map((g0) => {
    const now = nsGuardAt(g0, beat, s.lv.guardBeats);
    const prev = beat > 0 ? nsGuardAt(g0, beat - 1, s.lv.guardBeats) : now;
    const kk = prev.tile !== now.tile ? k : 1;
    return { x: lerp(gcx(g, prev.tile), gcx(g, now.tile), kk), y: lerp(gcy(g, prev.tile), gcy(g, now.tile), kk), dx: now.dx, dy: now.dy, tile: now.tile, ...(g0.kind ? { kind: g0.kind } : {}), ...(g0.reach ? { reach: g0.reach } : {}) };
  });
  const [px, py] = thiefAt(g, s);
  // The way the thief faces: the step he is taking, else the way he last went.
  let dir: [number, number] = view?.dir ?? [0, -1];
  if (s.from !== s.pos) dir = [Math.sign(nsCol(s.pos) - nsCol(s.from)), Math.sign(nsRow(s.pos) - nsRow(s.from))];
  else if (s.target !== s.pos) dir = [Math.sign(nsCol(s.target) - nsCol(s.pos)), Math.sign(nsRow(s.target) - nsRow(s.pos))];
  if (dir[0] && dir[1]) dir = [dir[0], 0];
  if (view) {
    view.dir = dir;
    if (!s.battery) view.batTick = -1;
    else if (view.batTick < 0 || view.batTick > s.tick) view.batTick = s.tick;
  }
  const batAge = view && s.battery ? s.tick - view.batTick : 999;

  const since = s.tick - s.lastSeenTick;
  const spotted = !s.ended && s.lastSeenTile >= 0 && since >= 0 && since < SPOT_TICKS;
  const cam = cameraFor(g, s, fx);
  const toS = (x: number, y: number): [number, number] => [x - cam.x, y - cam.y + g.viewY];

  c.save();
  // The roof edge behind the HUD and the ledge at the foot (never over the floor).
  let gr = c.createLinearGradient(0, 0, 0, NS_HUD_H);
  gr.addColorStop(0, "#07090f");
  gr.addColorStop(1, rgb(shade(P.wallFace, 0.7)));
  c.fillStyle = gr;
  c.fillRect(0, 0, g.W, NS_HUD_H);
  c.fillStyle = "rgba(255,255,255,.05)";
  for (let x = 8 - (cam.x % 26); x < g.W; x += 26) c.fillRect(x, NS_HUD_H - 7, 14, 3);
  c.fillStyle = rgb(shade(P.wallFace, 0.6));
  c.fillRect(0, g.viewY + g.viewH, g.W, g.H - g.viewY - g.viewH);
  c.fillStyle = "rgba(255,255,255,.06)";
  c.fillRect(0, g.viewY + g.viewH, g.W, 1);

  // ---- The world, clipped to the view under the HUD ----
  c.save();
  c.beginPath();
  c.rect(0, g.viewY, g.W, g.viewH);
  c.clip();
  c.fillStyle = NS_BG;
  c.fillRect(0, g.viewY, g.W, g.viewH);
  c.translate(-cam.x, g.viewY - cam.y);
  const art = floorArt(c, g, F, fi);
  if (art.canvas) c.drawImage(art.canvas, 0, 0, g.worldW, g.worldH);
  else paintFloor(c, g, F, fi);

  // shiftRev 2: the conveyors, the automatic doors and the shutters (dashed: it will move when the gold is taken).
  for (const b of F.belts ?? []) beltArt(c, g, b.tile, b.dir, s.ended ? 0 : (s.fTick % NS_BEAT) / NS_BEAT);
  for (const d of F.doors ?? []) {
    const now = nsDoorOpen(d, beat) ? 0 : 1;
    const was = beat > 0 ? (nsDoorOpen(d, beat - 1) ? 0 : 1) : now;
    gateArt(c, g, d.tile, CYAN, lerp(was, now, k), false);
  }
  for (const x of F.shutters ?? []) {
    const now = nsShutterOpen(x, taken) ? 0 : 1;
    const moved = taken && !won && s.takenBeat === beat ? k : 1;
    gateArt(c, g, x.tile, x.opens ? GREEN : RED, lerp(1 - now, now, moved), !taken);
  }

  // Moonlight (or dawn) through the top windows, as long soft shafts on the floor.
  const shaft = lerp(0.11, 0.3, dawn) * (1 - lightsOn * 0.6);
  for (const w of art.windows) {
    const col: RGB = dawn > 0 ? (MOON.map((v, i) => lerp(v, DAWN[i]!, dawn)) as unknown as RGB) : MOON;
    const len = g.tw * lerp(4, 7, dawn);
    gr = c.createLinearGradient(w.x, w.y, w.x + len * 0.35, w.y + len);
    gr.addColorStop(0, rgb(col, shaft));
    gr.addColorStop(1, rgb(col, 0));
    c.fillStyle = gr;
    c.beginPath();
    c.moveTo(w.x - w.w * 0.4, w.y);
    c.lineTo(w.x + w.w * 0.4, w.y);
    c.lineTo(w.x + w.w * 1.2 + len * 0.35, w.y + len);
    c.lineTo(w.x - w.w * 0.2 + len * 0.35, w.y + len);
    c.closePath();
    c.fill();
  }

  // Darkness with its light holes (one offscreen layer, same camera), then the warm torch light on top.
  const holes: [number, number, number, number][] = [];
  for (const gd of guards) if (gd.kind !== "light" || mode === NS_LIVE) holes.push([gd.x, gd.y, SG * 1.2, 0.6]);
  holes.push([px, py, S * 1.6, 0.75]);
  holes.push([gcx(g, F.exit), gcy(g, F.exit), g.tw * 1.5, 0.8]);
  if (!s.battery && !won) holes.push([gcx(g, F.battery), gcy(g, F.battery), g.tw * 1.3, 0.8]);
  const darkA = lerp(0.44, 0.12, dawn);
  if (typeof document !== "undefined" && typeof c.getTransform === "function") {
    const m = c.getTransform();
    const cw = c.canvas.width;
    const ch = c.canvas.height;
    if (!darkLayer) darkLayer = document.createElement("canvas");
    const L = darkLayer;
    if (L.width !== cw || L.height !== ch) {
      L.width = cw;
      L.height = ch;
    }
    const l = L.getContext("2d");
    if (l) {
      l.setTransform(1, 0, 0, 1, 0, 0);
      l.globalCompositeOperation = "source-over";
      l.clearRect(0, 0, cw, ch);
      l.setTransform(m);
      l.fillStyle = `rgba(3,5,14,${darkA})`;
      l.fillRect(cam.x, cam.y, g.W, g.viewH);
      l.globalCompositeOperation = "destination-out";
      if (torchA > 0) {
        l.save();
        litPath(l, g, lit);
        l.clip();
        l.fillStyle = `rgba(0,0,0,${0.9 * torchA})`;
        l.fillRect(cam.x, cam.y, g.W, g.viewH);
        l.restore();
      }
      for (const [x, y, r, a] of holes) {
        const hg = l.createRadialGradient(x, y, 1, x, y, r);
        hg.addColorStop(0, `rgba(0,0,0,${a})`);
        hg.addColorStop(1, "rgba(0,0,0,0)");
        l.fillStyle = hg;
        l.beginPath();
        l.arc(x, y, r, 0, Math.PI * 2);
        l.fill();
      }
      if (lightsOn > 0 && win !== null) {
        const ex = nsCol(F.exit);
        const ey = nsRow(F.exit);
        for (let t = 0; t < NS_TILES; t++) {
          const d = Math.hypot(nsCol(t) - ex, nsRow(t) - ey);
          const a = seg(win, 0.7 + d * 0.07, 1.0 + d * 0.07);
          if (a > 0) {
            l.fillStyle = `rgba(0,0,0,${a})`;
            l.fillRect(gx(g, t), gy(g, t), g.tw + 0.5, g.tw + 0.5);
          }
        }
      }
      c.save();
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.drawImage(L, 0, 0);
      c.restore();
    }
  } else {
    // No document (a check's canvas): the darkness outside the light, plainly.
    c.save();
    c.beginPath();
    c.rect(cam.x, cam.y, g.W, g.viewH);
    if (torchA > 0) for (const t of lit) c.rect(gx(g, t) + g.tw, gy(g, t), -g.tw, g.tw);
    c.fillStyle = `rgba(3,5,14,${darkA})`;
    c.fill("evenodd");
    c.restore();
  }
  if (lightsOn > 0 && win !== null) {
    const ex = nsCol(F.exit);
    const ey = nsRow(F.exit);
    for (let r = 2; r < NS_ROWS - 1; r += 3)
      for (let col = 2; col < NS_COLS - 1; col += 3) {
        const t = r * NS_COLS + col;
        const d = Math.hypot(col - ex, r - ey);
        const a = seg(win, 0.8 + d * 0.07, 1.1 + d * 0.07);
        if (a <= 0) continue;
        const x = gcx(g, t);
        const y = gcy(g, t);
        gr = c.createRadialGradient(x, y, 2, x, y, g.tw * 1.4);
        gr.addColorStop(0, `rgba(255,236,190,${0.38 * a})`);
        gr.addColorStop(1, "rgba(255,236,190,0)");
        c.fillStyle = gr;
        c.fillRect(x - g.tw * 1.5, y - g.tw * 1.5, g.tw * 3, g.tw * 3);
        c.fillStyle = `rgba(255,244,214,${0.8 * a})`;
        c.beginPath();
        c.arc(x, y, 3, 0, Math.PI * 2);
        c.fill();
      }
  }
  beamGlow(c, g, s.lv, heist ? guards.filter((q) => q.kind !== "light" || mode === NS_LIVE) : guards, lit, torchA);
  beamEdge(c, g, lit, torchA);

  // shiftRev 2: a dashed edge round what a turning light is about to cover (its next step), and round what a security light
  // points at while it is still off.
  if (heist && !s.ended) {
    const nextBeat = (Math.trunc(beat / s.lv.guardBeats) + 1) * s.lv.guardBeats;
    for (const q of F.guards) {
      if (!q.faces) continue;
      const off = q.kind === "light" && mode !== NS_LIVE;
      const a = nsGuardAt(q, beat, s.lv.guardBeats);
      const b = nsGuardAt(q, nextBeat, s.lv.guardBeats);
      if (off) dashedEdge(c, g, nsLitBy(F, s.lv, q, beat, NS_LIVE), mode === NS_QUIET ? 0.4 : beat % 2 ? 0.9 : 0.4);
      else if (a.dx !== b.dx || a.dy !== b.dy) dashedEdge(c, g, nsLitBy(F, s.lv, q, nextBeat, mode), 0.55);
    }
  }

  // The exit and the battery.
  const open = s.battery === 1 || won;
  const openK = won ? 1 : open ? clamp(batAge / 20, 0, 1) : 0;
  exitArt(c, g, F.exit, open, openK, clock, heist && fi === NS_FLOORS - 1 ? "VAN" : "EXIT");
  if (!s.battery && !won) {
    const blink = loss !== null && loss > 1.6 ? (Math.floor(clock * 2.5) % 2 ? 0.35 : 1) : 1;
    c.save();
    c.globalAlpha = blink;
    if (heist) goldSprite(c, gcx(g, F.battery), gcy(g, F.battery), g.tw * 0.62);
    else batterySprite(c, gcx(g, F.battery), gcy(g, F.battery), g.tw * 0.62, clock, loss !== null);
    c.restore();
  }
  // shiftRev 2: the way there, dotted (a shut automatic door on it is waited at).
  if (heist && !s.ended && s.target !== s.pos) {
    const way = nsWalkPath(F, s.battery === 1, s.pos, s.target);
    c.save();
    c.strokeStyle = hexA(CYAN, 0.55);
    c.lineWidth = 3;
    c.lineCap = "round";
    c.setLineDash([0.1, 9]);
    c.beginPath();
    c.moveTo(px, py);
    for (const t of way.slice(1)) c.lineTo(gcx(g, t), gcy(g, t));
    c.stroke();
    c.restore();
  }
  // The tile being walked to.
  if (!s.ended && s.target !== s.pos) {
    c.save();
    c.strokeStyle = hexA(CYAN, 0.7);
    c.lineWidth = 2;
    c.setLineDash([5, 5]);
    c.strokeRect(gx(g, s.target) + 5, gy(g, s.target) + 5, g.tw - 10, g.tw - 10);
    c.restore();
  }

  // Spotted: a red line from the guard to where you were seen, your ghost there, and the way back to the start.
  let spotter: GuardDraw | null = null;
  if (spotted) {
    const kk = since / SPOT_TICKS;
    const sx = gcx(g, s.lastSeenTile);
    const sy = gcy(g, s.lastSeenTile);
    let best = Infinity;
    for (const q of guards) {
      const d = Math.hypot(q.x - sx, q.y - sy);
      if (d < best) {
        best = d;
        spotter = q;
      }
    }
    c.save();
    if (spotter) {
      c.strokeStyle = hexA(RED, 0.9 * (1 - kk * 0.5));
      c.lineWidth = 3.5;
      c.setLineDash([8, 6]);
      c.beginPath();
      c.moveTo(spotter.x, spotter.y);
      c.lineTo(sx, sy);
      c.stroke();
    }
    c.strokeStyle = hexA(RED, 0.5);
    c.lineWidth = 2.5;
    c.setLineDash([4, 7]);
    c.beginPath();
    c.moveTo(sx, sy);
    c.lineTo(gcx(g, F.start), gcy(g, F.start));
    c.stroke();
    c.setLineDash([]);
    c.restore();
    playerSprite(c, sx, sy, dir, S, { alpha: 0.4 * (1 - kk) });
    c.save();
    c.strokeStyle = hexA(RED, 0.85 * (1 - kk));
    c.lineWidth = 3;
    c.beginPath();
    c.arc(sx, sy, S * (0.65 + kk * 0.5), 0, Math.PI * 2);
    c.stroke();
    c.restore();
    // Held for the alarm's beats at the start: a cold ring round the thief.
    c.save();
    c.strokeStyle = "rgba(170,210,255,.75)";
    c.lineWidth = 2.5;
    c.setLineDash([6, 5]);
    c.beginPath();
    c.arc(px, py, S * 0.8, 0, Math.PI * 2);
    c.stroke();
    c.restore();
  }

  // Guards, with a "?" once their torches are off at the end of a win.
  for (const gd of guards) {
    if (gd.kind === "camera" || gd.kind === "light") {
      postSprite(c, gd.x, gd.y, gd.dx, gd.dy, g.tw, gd.kind === "camera" ? "#FF8A8D" : AMBER, torchA >= 0.5 && (gd.kind === "camera" || mode === NS_LIVE));
      continue;
    }
    guardSprite(c, gd.x, gd.y, gd.dx, gd.dy, SG, torchA < 0.5);
    if (win !== null && win > 1.5) {
      const a = seg(win, 1.5, 1.9);
      c.save();
      c.globalAlpha = a;
      c.fillStyle = "rgba(10,12,20,.85)";
      c.beginPath();
      c.arc(gd.x, gd.y - SG * 0.95, 12, 0, Math.PI * 2);
      c.fill();
      c.restore();
      text(c, "?", gd.x, gd.y - SG * 0.95 + 0.5, 16, { color: `rgba(238,242,255,${a})`, weight: 900 });
    }
  }
  if (spotter) {
    const by = spotter.y - SG * 0.95 - 5 * Math.sin(Math.min(1, since / 10) * Math.PI);
    c.fillStyle = RED;
    c.beginPath();
    c.arc(spotter.x, by, 13, 0, Math.PI * 2);
    c.fill();
    text(c, "!", spotter.x, by + 0.5, 18, { color: "#fff", weight: 900 });
  }

  // The thief: on a win he slips out through the door.
  if (win !== null) {
    const kk = ease(seg(win, 0.15, 0.95));
    const ex = gcx(g, F.exit);
    const ey = gcy(g, F.exit);
    if (kk < 1) playerSprite(c, ex, ey - g.tw * 0.3 * kk, [0, -1], S, { alpha: 1 - kk, scale: 1 - 0.4 * kk, bat: true });
    if (win > 0.6 && win < 1.6) {
      const a = 1 - seg(win, 0.6, 1.6);
      c.save();
      c.globalCompositeOperation = "lighter";
      gr = c.createLinearGradient(ex, ey + g.tw, ex, ey - g.tw * 1.5);
      gr.addColorStop(0, "rgba(242,199,92,0)");
      gr.addColorStop(1, `rgba(242,199,92,${0.6 * a})`);
      c.fillStyle = gr;
      c.fillRect(ex - 6, ey - g.tw * 1.5, 12, g.tw * 2.5);
      c.restore();
    }
  } else {
    playerSprite(c, px, py, dir, S, { bat: s.battery === 1 });
  }
  c.restore();
  // ---- Back to screen space ----

  // A new floor fades in from the dark.
  if (!s.ended && s.fTick < 24 && s.fi > 0) {
    c.fillStyle = `rgba(3,5,12,${0.5 * (1 - s.fTick / 24)})`;
    c.fillRect(0, g.viewY, g.W, g.viewH);
  }
  // Vignette over the view.
  gr = c.createRadialGradient(g.W / 2, g.viewY + g.viewH / 2, Math.min(g.W, g.viewH) * 0.35, g.W / 2, g.viewY + g.viewH / 2, Math.max(g.W, g.viewH) * 0.72);
  gr.addColorStop(0, "rgba(0,0,0,0)");
  gr.addColorStop(1, "rgba(0,0,0,.4)");
  c.fillStyle = gr;
  c.fillRect(0, g.viewY, g.W, g.viewH);
  // Off-screen markers at the view's edge: the thief cyan, guards amber, the battery gold, the exit its door's colour.
  if (win === null) edgeMark(c, g, ...toS(px, py), CYAN);
  if (win === null && loss === null) {
    for (const gd of guards) if (!gd.kind) edgeMark(c, g, ...toS(gd.x, gd.y), AMBER);
    // Carrying the gold: the shortcut it opened.
    if (heist && s.battery) for (const x of F.shutters ?? []) if (x.opens) edgeMark(c, g, ...toS(gcx(g, x.tile), gcy(g, x.tile)), CYAN);
    if (!s.battery) edgeMark(c, g, ...toS(gcx(g, F.battery), gcy(g, F.battery)), GOLD);
    edgeMark(c, g, ...toS(gcx(g, F.exit), gcy(g, F.exit)), open ? GREEN : RED);
  }
  // Pops in screen space, kept inside the view.
  const popAt = (str: string, wx: number, wy: number, kk: number, o: { size?: number; color?: string; glow?: string; rise?: number }) => {
    const [sx, sy] = toS(wx, wy);
    pop(c, str, clamp(sx, 60, g.W - 60), clamp(sy, g.viewY + 34, g.viewY + g.viewH - 20), kk, o);
  };
  if (spotter) popAt("Spotted", spotter.x, spotter.y - SG * 0.95 - 26, seg(since, 0, SPOT_TICKS), { size: 16, color: "#FF8A8D", glow: "rgba(229,72,77,.6)", rise: 10 });
  // The battery's pop, from the tick the stage saw it taken.
  if (s.battery && !s.ended && batAge < 50) popAt(heist ? "Gold" : "Battery", px, py - S * 1.1, seg(batAge, 0, 50), { size: 16 });
  if (!s.ended && s.fTick < 40 && s.fi > 0) popAt(heist ? NS_FLOOR_NAMES[s.fi]! : `Floor ${s.fi + 1}`, px, py - S * 1.1, seg(s.fTick, 0, 40) * 0.8 + 0.1, { size: 18 });
  if (win !== null) {
    const label = s.unseenFloors >= NS_FLOORS ? (heist ? "Perfect heist" : `Unseen ×${NS_FLOORS}`) : heist ? "Away with it" : "All clear";
    if (view) pop(c, label, g.W / 2, g.viewY + g.viewH * 0.52, seg(win, 1.9, 3.5), { size: 22 });
  }
  // A thin red pulse round the view while held after being seen.
  if (spotted) {
    c.save();
    c.strokeStyle = hexA(RED, 0.65 * (1 - since / SPOT_TICKS));
    c.lineWidth = 5;
    c.strokeRect(2.5, g.viewY + 2.5, g.W - 5, g.viewH - 5);
    c.restore();
  }
  // Dawn wash on a loss.
  if (dawn > 0) {
    gr = c.createLinearGradient(0, g.viewY, 0, g.viewY + g.viewH);
    gr.addColorStop(0, rgb(DAWN, 0.22 * dawn));
    gr.addColorStop(1, rgb(DAWN, 0.04 * dawn));
    c.fillStyle = gr;
    c.fillRect(0, g.viewY, g.W, g.viewH);
  }
  drawHud(c, g, s, fx);
  // RUN BANKED (the live stage only), after the world's finish.
  if (view && s.ended) {
    const at = won ? NS_BANK_AT_S : NS_LOSS_BANK_AT_S;
    if (age >= at) drawBank(c, g, s, won, age === 99 ? 1 : age - at);
  }
  c.restore();
}

/** The game with its art, at a level (Normal when none) on a stamp (none: 1); `view` on the live stage only. */
export function nightshiftArtGame(level?: Level | null, view?: NsView, rev?: number | null): ArcadeGame<NsState, ArcadeInputEvent | null> {
  return { ...nightshiftGameFor(level, rev), draw: (ctx, state, size) => drawNightshift(ctx, state, size, view) };
}
