import { slowPaint } from "./slowFrames";
/**
 * The Storm's look since stormRev 2's rounds were redrawn (the December 2026 looks build): Joe's signed pictures,
 * docs/design/signed-dec-2026/storm/ (never committed), built in code. Display only: drawn from the state alone (flicker,
 * rain and crackle from a hash of the tick, never Math.random), so a still or a replay draws the same frame. Rounds dealt
 * on stormRev 1 keep the first look (storm.renderer.ts), which hands stormRev 2's states here.
 *
 * The bounds rule: every threat is drawn on exactly the shape it collides with (stormClear): a live lane or column fills
 * its band edge to edge, a projectile is its radius, a ring's band is its radius and thickness, a wall's bars are its bars;
 * glows are light outside them. The spark's gold ring ends at its 9 px.
 *
 * The look: a dark teal field in slanting rain, no ground and no clouds. Red is what kills, cyan is the way through and the
 * other players, gold and white are yours. The HUD is the lives, as gold bolts at the top left, and the players still in at
 * the top right; no words, labels or +points. stormRev 3 adds its three storms between them (a short bar each, filling as the
 * storm runs, named for the first moments of each) and the shared return: the bars, the lives and one gold ring from the start
 * place, all on the tick everyone out comes back. The finishes run on the round end's own moment (src/lib/roundEnd) and, where
 * none is running, on the same length of the presentation clock.
 */
import { arcadeReducedEffects } from "@/lib/fx/lowEnd";
import { livesOnCanvas, livesSlot } from "@/lib/gameFrame/placement";
import { roundEndNow, roundEndProgress } from "@/lib/roundEnd/moment";

import { reducedMotion } from "./art.renderer";
import type { ArenaSceneView } from "./arenaScene.renderer";
import { deviceLayer } from "./cache.renderer";
import { courseGhostsNow } from "./courseGhosts.renderer";
import type { CanvasSize } from "./engine";
import { finishPlaqueAge } from "./finishPlaque.renderer";
import {
  additive, boltMark, boltPath, clamp, clamp01, dash, drawSprite, easeIn, easeInOut, easeOut, flare, glow, hash, JZ_FONT, lerp, linear, polygon, pulse, radial, rgba, ringPath, screenScale, screenScaleY, shards, softLight, span, strokeLight, TAU, trace,
  type Ctx, type Rgb, type Stops,
  discharge,
} from "./joulzArt.renderer";
import {
  stormClear, stormHitsLeft, stormIsOut, stormLaneBand, stormLive, stormThreatAt, stormThreeOf, stormWindowFrom, STORM_BOLT, STORM_CELL_R, STORM_CLOSE, STORM_DODGE_TICKS, STORM_F_SPENT, STORM_GHOST_OUT, STORM_H, STORM_LANES, STORM_LANE_COUNT, STORM_ORB, STORM_ORB_R,
  STORM_RING, STORM_RING_TH, STORM_SPARK_R, STORM_START_X, STORM_START_Y, STORM_SWEEP, STORM_THREE_STORMS, STORM_THREE_TICKS, STORM_TOP, STORM_W, STORM_WALL, STORM_WALL_TH, type StormState, type StormThreat,
} from "./storm";

const W = STORM_W;
const H = STORM_H;
const TOP = STORM_TOP;

const FIELD = "#060B11";
const CYAN: Rgb = [38, 222, 250];
const RED: Rgb = [255, 26, 62];
const PINK: Rgb = [255, 70, 120];
const GOLD: Rgb = [255, 206, 112];
const CREAM: Rgb = [255, 238, 176];
const CYAN_HEX = "#26DEFA";
const GOLD_HEX = "#FFD98A";
const LINE_RED = "#FF8E96";
const EDGE_RED = "#F2546C";

/** The finishes' lengths, ms: the signed clips' own, whose beats the finishes below keep. */
export const STORM_FINISH_WIN_MS = 3600;
export const STORM_FINISH_LOSS_MS = 3200;

/** What struck the player down, by the names of the signed finishes. */
export type StormCause = "column" | "row" | "lightning" | "projectile" | "ring" | "shockwave" | "wall";
export function stormThreatCause(th: Pick<StormThreat, "k" | "x">): StormCause {
  if (th.k === STORM_LANES) return th.x === 1 ? "row" : "column";
  if (th.k === STORM_BOLT) return "lightning";
  if (th.k === STORM_ORB) return "projectile";
  if (th.k === STORM_CLOSE) return "ring";
  if (th.k === STORM_RING) return "shockwave";
  return "wall";
}
/** The threat that struck the last hit (the one touching the spark on the last tick), or null while the run is on or won. */
export function stormKiller(s: StormState): { th: StormThreat; i: number } | null {
  return s.ended === 2 ? struckBy(s, s.endTick) : null;
}
/** The threat on the spark on a tick that struck it out. */
function struckBy(s: StormState, at: number): { th: StormThreat; i: number } | null {
  for (let i = stormWindowFrom(s.plan, at); i < s.plan.threats.length; i++) {
    const th = s.plan.threats[i]!;
    if (th.t0 > at) break;
    if (stormLive(th, at) && stormClear(th, at, s.px, s.py) <= 0) return { th, i };
  }
  return null;
}

/* ============================== The field ============================== */

/** The field from `x0` to `x1`, down to `y1`: one picture whether the world or the scene round it draws it. */
function paintField(c: Ctx, x0: number, x1: number, y0: number, y1: number): void {
  c.fillStyle = FIELD;
  c.fillRect(x0, y0, x1 - x0, y1 - y0);
  c.fillStyle = radial(c, 112, 268, 0, 330, [[0, "rgba(10,46,55,0.92)"], [0.3, "rgba(10,40,48,0.74)"], [0.65, "rgba(8,26,33,0.4)"], [1, "rgba(6,11,17,0)"]]);
  c.fillRect(x0, y0, x1 - x0, y1 - y0);
  c.fillStyle = radial(c, 330, 624, 0, 300, [[0, "rgba(11,36,53,0.95)"], [0.4, "rgba(10,31,46,0.74)"], [0.72, "rgba(8,21,31,0.44)"], [1, "rgba(6,11,17,0)"]]);
  c.fillRect(x0, y0, x1 - x0, y1 - y0);
  c.fillStyle = linear(c, 0, 0, 0, 74, [[0, "rgba(2,6,11,0.4)"], [1, "rgba(2,6,11,0)"]]);
  c.fillRect(x0, y0, x1 - x0, 74 - y0);
}

/** The shade the HUD stands on: whatever runs up behind the lives and the count greys away under it. */
const SHADE = 76;
function paintHudShade(c: Ctx, x0: number, x1: number): void {
  c.fillStyle = linear(c, 0, 0, 0, SHADE, [[0, "rgba(4,9,16,0.78)"], [0.42, "rgba(4,9,16,0.62)"], [0.6, "rgba(4,9,16,0.5)"], [0.76, "rgba(4,9,16,0.34)"], [0.9, "rgba(4,9,16,0.1)"], [1, "rgba(4,9,16,0)"]]);
  c.fillRect(x0, 0, x1 - x0, SHADE);
}

/** The rain's three depths: far drops are short and dim, near ones long and bright. One stroke a depth, however many fall. */
const RAIN = [
  { share: 0.5, ink: "rgba(58,124,142,0.34)", wide: 0.8, len: 4, fall: 130 },
  { share: 0.32, ink: "rgba(70,148,168,0.42)", wide: 0.95, len: 7, fall: 210 },
  { share: 0.18, ink: "rgba(110,196,212,0.6)", wide: 1.15, len: 9.5, fall: 300 },
] as const;
/** Slanting rain, each streak on its own fall (`t` in seconds). */
function paintRain(c: Ctx, x0: number, x1: number, y1: number, t: number, share: number): void {
  const wide = x1 - x0 + 40;
  const tall = y1 + 60;
  const n = ((x1 - x0) * y1 * share) / 1450;
  const col0 = Math.floor(x0 / 60);
  c.lineCap = "butt";
  RAIN.forEach((layer, d) => {
    c.strokeStyle = layer.ink;
    c.lineWidth = layer.wide;
    c.beginPath();
    for (let i = 0; i < n * layer.share; i++) {
      const fall = t * layer.fall * (0.85 + 0.3 * hash(i, 13 + d));
      const len = layer.len * (0.35 + 0.95 * hash(i, 17 + d));
      const y = ((hash(i, 19 + d) * tall + fall) % tall) - 30;
      const x = x0 + ((((hash(i, 11 + col0 + d * 5) * wide - fall * 0.2) % wide) + wide) % wide) - 20;
      c.moveTo(x, y);
      c.lineTo(x - len * 0.25, y + len);
    }
    c.stroke();
  });
}

/** The scene beside and below the world: the same field and rain, so the arena reads as one picture to the screen's edges. */
export function storm2Scene(ctx: CanvasRenderingContext2D, view: ArenaSceneView): void {
  const c = ctx;
  c.save();
  // A phone's slot fits the world to its own height and ends 16 px above the screen: the sky below takes the same fit.
  const foot = view.bottom - 16 / (view.scale || 1);
  const fit = view.right - view.left <= view.worldW * 1.02 && foot > H * 0.6 ? foot / H : 1;
  c.scale(1, fit);
  const y0 = Math.min(0, view.boxTop ?? view.top) / fit;
  const y1 = Math.max(H, view.bottom / fit);
  paintField(c, view.left, view.right, y0, y1);
  paintRain(c, view.left, view.right, y1, 0.4, 0.8);
  paintHudShade(c, view.left, view.right);
  c.restore();
}

/* ============================== Bands: lanes and columns ============================== */

/** How far a column's band runs on below the world (drawn there by the foot strip, paintFoot). */
const FOOT = 64;
/** A band's length and width in its own frame: along x, `w` tall, centred on y = 0. Rows lie as drawn; columns are turned. */
interface Band {
  rows: boolean;
  /** Where the band's centre line runs (x of a column, y of a row) and how far. */
  at: number;
  from: number;
  len: number;
  w: number;
}
function laneOf(rows: boolean, i: number): Band {
  const [a0, b0] = stormLaneBand(rows, i);
  const a = Math.max(a0 / 256, rows ? TOP : 0);
  const b = Math.min(b0 / 256, rows ? H : W);
  return { rows, at: (a + b) / 2, from: 0, len: rows ? W : H + FOOT, w: b - a };
}
function columnOf(th: StormThreat): Band {
  return { rows: false, at: th.x / 256, from: 0, len: H + FOOT, w: th.w };
}
function inBand(c: Ctx, b: Band, paint: () => void): void {
  c.save();
  if (b.rows) c.translate(b.from, b.at);
  else {
    c.translate(b.at, b.from);
    c.rotate(Math.PI / 2);
  }
  paint();
  c.restore();
}

const BAND_PAD = 30;
/** The live band, painted once per width and variant: red light, pale edges on the collision lines, a white bolt down it. */
function paintLiveBand(c: Ctx, len: number, w: number, seed: number, spill: number): void {
  const half = w / 2;
  c.save();
  c.translate(0, BAND_PAD + half);
  for (const dir of [-1, 1] as const) {
    c.fillStyle = linear(c, 0, dir * half, 0, dir * (half + spill), [[0, rgba(RED, 0.5)], [0.35, rgba(RED, 0.2)], [1, rgba(RED, 0)]]);
    c.fillRect(0, dir < 0 ? -half - spill : half, len, spill);
  }
  c.beginPath();
  c.rect(0, -half, len, w);
  c.save();
  c.clip();
  c.fillStyle = "#FF2049";
  c.fillRect(0, -half, len, w);
  // Darker, cooler patches along its edges: the heat gathers round the bolt.
  for (let i = 0; i < len / 30; i++) {
    const x = (i + hash(seed, i)) * 30;
    const dir = hash(seed + 1, i) < 0.5 ? -1 : 1;
    const r = Math.min(half * 1.15, 17 + 16 * hash(seed + 3, i));
    c.fillStyle = radial(c, x, dir * half * 1.06, 0, r, [[0, "rgba(116,8,40,0.62)"], [0.55, "rgba(140,10,44,0.3)"], [1, "rgba(150,10,46,0)"]]);
    c.fillRect(x - r, -half, r * 2, w);
  }
  // The bolt: long crooked runs with a hard tremble on them.
  const sway = Math.min(half - 6, 17);
  const main: [number, number][] = [[-4, 0]];
  for (let x = 0, i = 0; x < len; i++) {
    const x1 = Math.min(len + 4, x + 17 + 30 * hash(seed + 8, i));
    const y1 = (i % 2 ? 1 : -1) * (0.25 + 0.75 * hash(seed + 9, i)) * sway;
    const last = main[main.length - 1]!;
    for (const q of boltPath(last[0], last[1], x1, y1, 6, seed * 7 + i, 4).slice(1)) {
      const k = main.length;
      main.push([q[0], clamp(q[1] + (hash(seed + 10, k) - 0.5) * 2.6, -half + 5, half - 5)]);
    }
    x = x1;
  }
  // Its branches: hair-thin forks that leave it, reach an edge and run on along it.
  for (let i = 0; i < len / 74; i++) {
    const from = main[Math.floor(hash(seed + 4, i) * (main.length - 1))]!;
    const up = i % 2 ? -1 : 1;
    const out = 9 + 16 * hash(seed + 5, i);
    const run = 18 + 46 * hash(seed + 6, i);
    const rim = up * (half - 3 - 3 * hash(seed + 7, i));
    const pts = [...boltPath(from[0], from[1], from[0] + out, rim, 6, seed * 31 + i, 4), ...boltPath(from[0] + out, rim, from[0] + out + run, up * (half - 2 - 7 * hash(seed + 12, i)), 5, seed * 37 + i, 4).slice(1)];
    trace(c, pts);
    c.strokeStyle = "rgba(255,96,190,0.3)";
    c.lineWidth = 2.8;
    c.stroke();
    c.strokeStyle = i % 3 ? "rgba(255,150,232,0.9)" : "rgba(255,190,240,0.95)";
    c.lineWidth = 0.9;
    c.stroke();
  }
  trace(c, main);
  softLight(c, [255, 104, 196], "#FFFFFF", 2.7, 7, 1.5, 5);
  c.restore();
  // Pale edges just inside the band, and the brackets that ride along them, each on its own ember.
  c.fillStyle = "rgba(255,134,148,0.98)";
  c.fillRect(0, -half, len, 1.5);
  c.fillRect(0, half - 1.5, len, 1.5);
  c.strokeStyle = "rgba(255,120,128,0.85)";
  c.lineWidth = 1.4;
  c.lineCap = "butt";
  for (let x = 62; x < len; x += 61) {
    for (const dir of [-1, 1] as const) {
      // One edge wears its bracket outside, the other inside, as signed.
      const out = dir * half + 3.6;
      glow(c, x + 1, dir * half, 11, RED, 0.62);
      c.beginPath();
      c.moveTo(x - 3, dir * half);
      c.lineTo(x + 1, out);
      c.lineTo(x + 13, out);
      c.stroke();
    }
  }
  c.restore();
}

function drawLiveBand(c: Ctx, b: Band, seed: number, tick: number, fade: number, spill = 26): void {
  const variant = (seed + Math.floor(tick / 3)) % 4;
  const w = Math.round(b.w * 2) / 2;
  const was = c.globalAlpha;
  c.globalAlpha = was * fade;
  inBand(c, b, () => {
    const h = w + BAND_PAD * 2;
    drawSprite(c, `storm-live3:${Math.round(b.len)}:${w}:${variant}:${spill}`, 0, -h / 2, b.len, h, (g) => paintLiveBand(g, b.len, w, 101 + variant * 17, spill));
  });
  c.globalAlpha = was;
}

/** The band before it strikes: hatched dark red between dashed edges, lighting as the strike nears. */
function drawWarnBand(c: Ctx, b: Band, k: number, tick: number, still: boolean): void {
  const half = b.w / 2;
  const near = span(k, 0.72, 1);
  const beat = still ? 0.5 : 0.5 + 0.5 * Math.sin(tick * (0.16 + 0.5 * near));
  const on = 0.75 + 0.25 * easeOut(k * 4) + near * 0.35 * beat;
  const was = c.globalAlpha;
  c.globalAlpha = was * clamp01(0.35 + k * 5);
  inBand(c, b, () => {
    const w = Math.round(b.w * 2) / 2;
    c.fillStyle = `rgba(130,16,40,${(0.27 * on + near * 0.2 * beat).toFixed(3)})`;
    c.fillRect(0, -half, b.len, b.w);
    drawSprite(c, `storm-hatch2:${Math.round(b.len)}:${w}:${b.rows ? 1 : 0}`, 0, -half, b.len, b.w, (g) => {
      g.beginPath();
      g.rect(0, 0, b.len, b.w);
      g.clip();
      for (let x = 30; x < b.len; x += 150) {
        g.fillStyle = radial(g, x, b.w / 2, 0, 58, [[0, "rgba(190,24,52,0.3)"], [1, "rgba(190,24,52,0)"]]);
        g.fillRect(x - 58, 0, 116, b.w);
      }
      g.strokeStyle = "rgba(214,60,86,0.58)";
      g.lineWidth = 4.4;
      const slant = b.w * 0.6;
      for (let x = -48; x < b.len + 40; x += 24.4) {
        g.beginPath();
        g.moveTo(x, -2);
        g.lineTo(x + slant, b.w + 2);
        g.stroke();
      }
    });
    c.strokeStyle = EDGE_RED;
    c.lineWidth = 2.3;
    dash(c, [10.6, 6.2]);
    for (const y of [-half + 1, half - 1]) {
      c.beginPath();
      c.moveTo(0, y);
      c.lineTo(b.len, y);
      c.stroke();
    }
    dash(c, []);
  });
  // The sign at the band's head.
  const sx = b.rows ? 26 : b.at;
  const sy = b.rows ? b.at : TOP + 6;
  if (b.w > 24) paintSign(c, sx, sy, 0.75 + 0.25 * beat);
  c.globalAlpha = was;
}
function paintSign(c: Ctx, x: number, y: number, a: number): void {
  const was = c.globalAlpha;
  c.globalAlpha = was * a;
  polygon(c, [[x, y - 12], [x + 13.5, y + 11], [x - 13.5, y + 11]]);
  c.fillStyle = "rgba(60,8,22,0.7)";
  c.fill();
  c.strokeStyle = "#FF6478";
  c.lineWidth = 1.8;
  c.lineJoin = "round";
  c.stroke();
  c.fillStyle = "#FFB9BE";
  polygon(c, [[x - 1.9, y - 4.5], [x + 1.9, y - 4.5], [x + 1, y + 4], [x - 1, y + 4]]);
  c.fill();
  c.fillRect(x - 1.2, y + 5.6, 2.4, 2.4);
  c.globalAlpha = was;
}

/** The way through: cyan corners round it. */
function paintWay(c: Ctx, x0: number, y0: number, x1: number, y1: number, a: number): void {
  const k = Math.min(10, (x1 - x0) / 3, (y1 - y0) / 3);
  c.strokeStyle = rgba(CYAN, 0.95 * a);
  c.lineWidth = 2.1;
  c.lineCap = "butt";
  c.lineJoin = "miter";
  for (const [x, y, dx, dy] of [[x0, y0, 1, 1], [x1, y0, -1, 1], [x1, y1, -1, -1], [x0, y1, 1, -1]] as const) {
    c.beginPath();
    c.moveTo(x + dx * k, y);
    c.lineTo(x, y);
    c.lineTo(x, y + dy * k);
    c.stroke();
  }
}

/** The lanes of a pattern left open: cyan corners at each end of the run of open lanes. */
function drawOpenLanes(c: Ctx, th: StormThreat, a: number): void {
  const rows = th.x === 1;
  for (let i = 0; i < STORM_LANE_COUNT; i++) {
    if (th.w & (1 << i)) continue;
    const b = laneOf(rows, i);
    const x0 = rows ? 6 : b.at - b.w / 2 + 7;
    const x1 = rows ? W - 6 : b.at + b.w / 2 - 7;
    const y0 = rows ? b.at - b.w / 2 + 8 : TOP + 8;
    const y1 = rows ? b.at + b.w / 2 - 8 : H - 10;
    paintWay(c, x0, y0, x1, y1, a);
  }
}

function drawLanes(c: Ctx, th: StormThreat, tick: number, i: number, still: boolean, live: boolean): void {
  const rows = th.x === 1;
  const k = clamp01((tick - th.t0) / Math.max(1, th.go - th.t0));
  for (let n = 0; n < STORM_LANE_COUNT; n++) {
    if (!(th.w & (1 << n))) continue;
    const b = laneOf(rows, n);
    if (live) drawLiveBand(c, b, i + n * 3, still ? 0 : tick, strikeFade(th, tick), 12);
    else drawWarnBand(c, b, k, tick, still);
  }
  drawOpenLanes(c, th, live ? strikeFade(th, tick) : easeOut(k * 3));
}
const strikeFade = (th: StormThreat, tick: number) => clamp01((th.end - tick + 4) / 6);

/* ============================== Walls ============================== */

/** One bar in the wall's own frame: along x from `a` to `b`, its middle on y = 0, travelling down. `cap`: the end at the gap. */
function paintBar(c: Ctx, a: number, b: number, cap: "a" | "b", seed: number, a0: number): void {
  if (b - a < 1) return;
  const half = STORM_WALL_TH / 2;
  for (const dir of [-1, 1] as const) {
    const stops: Stops = [[0, rgba(RED, 0.62 * a0)], [0.45, rgba(RED, 0.22 * a0)], [1, rgba(RED, 0)]];
    const top = dir < 0 ? -half - 20 : half;
    const turn = cap === "a" ? a + 8 : b - 8;
    c.fillStyle = linear(c, 0, dir * half, 0, dir * (half + 20), stops);
    c.fillRect(cap === "a" ? turn : a, top, b - a - 8, 20);
    // It turns the corner at the gap, so the light has no cut edge.
    c.fillStyle = radial(c, turn, dir * half, 0, 20, stops);
    c.fillRect(cap === "a" ? turn - 20 : turn, top, 20, 20);
  }
  c.fillStyle = linear(c, 0, -half, 0, half, [[0, "#FF2A50"], [0.5, "#E31240"], [1, "#FF2A50"]]);
  c.fillRect(a, -half, b - a, half * 2);
  c.save();
  c.beginPath();
  c.rect(a, -half, b - a, half * 2);
  c.clip();
  for (let j = 0; j < 2; j++) {
    const pts = boltPath(a - 2, j ? 1.2 : -0.6, b + 2, j ? -0.8 : 0.8, 3.4, seed + j * 7, 9);
    trace(c, pts);
    c.strokeStyle = j ? "rgba(255,120,235,0.95)" : "rgba(255,150,235,0.6)";
    c.lineWidth = j ? 1.2 : 4;
    c.stroke();
    if (!j) {
      c.strokeStyle = "#FFF4FA";
      c.lineWidth = 1.9;
      c.stroke();
    }
  }
  c.restore();
  c.strokeStyle = LINE_RED;
  c.lineWidth = 1.3;
  c.strokeRect(a, -half + 0.65, b - a, half * 2 - 1.3);
  // Its end at the gap: a white cap in its own red light.
  const end = cap === "b" ? b : a;
  glow(c, cap === "b" ? end - 9 : end + 9, 0, 28, RED, 0.66 * a0);
  glow(c, end, 0, 16, RED, 0.6 * a0);
  c.fillStyle = "#FFF1F1";
  c.fillRect(cap === "b" ? b - 3 : a, -half, 3, half * 2);
  c.strokeStyle = "rgba(255,70,104,0.9)";
  c.lineWidth = 1.2;
  c.strokeRect(cap === "b" ? b - 3 : a, -half + 0.6, 3, half * 2 - 1.2);
}
function paintWallChevrons(c: Ctx, a: number, b: number, tick: number, still: boolean, a0: number): void {
  const beat = still ? 0 : (tick % 30) / 30;
  c.lineWidth = 2;
  c.lineCap = "butt";
  c.lineJoin = "miter";
  for (let x = Math.ceil((a + 14) / 36) * 36 - 14; x < b - 8; x += 36) {
    if (x < a + 8) continue;
    for (let j = 0; j < 2; j++) {
      const y = 11 + j * 5.5 + beat * 2;
      c.strokeStyle = j ? `rgba(190,34,60,${(0.8 * a0).toFixed(3)})` : `rgba(255,112,128,${(0.92 * a0).toFixed(3)})`;
      c.beginPath();
      c.moveTo(x - 6, y);
      c.lineTo(x, y + 4.5);
      c.lineTo(x + 6, y);
      c.stroke();
    }
  }
}

/** A wall across, or a sweep from the side: two bars with the gap marked in cyan. */
function drawWall(c: Ctx, th: StormThreat, tick: number, still: boolean): void {
  const at = stormThreatAt(th, tick);
  const sweep = th.k === STORM_SWEEP;
  const live = tick >= th.go;
  const dir = sweep && th.vx < 0 ? -1 : 1;
  const mid = (sweep ? th.y : th.x) / 256;
  const g0 = mid - th.w / 2;
  const g1 = mid + th.w / 2;
  const end = sweep ? H : W;
  const k = clamp01((tick - th.t0) / Math.max(1, th.go - th.t0));
  const beat = still ? 0.7 : 0.6 + 0.4 * Math.sin(tick * 0.35);
  c.save();
  if (sweep) c.transform(0, 1, dir, 0, live ? at.x / 256 : dir > 0 ? 6 : W - 6, 0);
  else c.translate(0, live ? at.y / 256 : TOP + 10);
  if (live) {
    const seed = 41 + (still ? 0 : Math.floor(tick / 4) % 5) * 13;
    // Each bar is a kept picture hung from its end at the gap; what is left of it runs off the arena.
    const long = end + 8;
    const room = STORM_WALL_TH / 2 + 24;
    drawSprite(c, `storm-bar:b:${long}:${seed}`, g0 - long, -room, long + 20, room * 2, (g) => {
      g.translate(0, room);
      paintBar(g, 0, long, "b", seed, 1);
    });
    drawSprite(c, `storm-bar:a:${long}:${seed}`, g1 - 20, -room, long + 20, room * 2, (g) => {
      g.translate(20, room);
      paintBar(g, 0, long, "a", seed + 5, 1);
    });
    paintWallChevrons(c, 0, g0 - 2, tick, still, 1);
    paintWallChevrons(c, g1 + 2, end, tick, still, 1);
  } else {
    // Its warning: the bars dashed along the edge it comes from, chevrons the way it will run.
    c.strokeStyle = rgba([242, 84, 108], (0.35 + 0.65 * k) * beat);
    c.lineWidth = 3;
    dash(c, [13, 8]);
    for (const [a, b] of [[0, g0], [g1, end]] as const) {
      c.beginPath();
      c.moveTo(a, 0);
      c.lineTo(b, 0);
      c.stroke();
    }
    dash(c, []);
    paintWallChevrons(c, 0, g0 - 2, tick, still, easeOut(k * 2));
    paintWallChevrons(c, g1 + 2, end, tick, still, easeOut(k * 2));
  }
  const a0 = live ? 1 : easeOut(k * 3);
  glow(c, g0 + 12, 0, 24, [40, 150, 190], 0.5 * a0);
  glow(c, g1 - 12, 0, 24, [40, 150, 190], 0.5 * a0);
  paintWay(c, g0 + 5, live ? -20 : -8, g1 - 5, live ? 20 : 22, a0);
  c.restore();
}

/* ============================== Rings ============================== */

/** The closing ring's band: three red lines inside its thickness. */
function paintTripleRing(c: Ctx, x: number, y: number, r: number, a: number): void {
  if (r <= 0) return;
  c.strokeStyle = rgba(RED, 0.12 * a);
  c.lineWidth = STORM_RING_TH + 26;
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.stroke();
  c.strokeStyle = rgba(RED, 0.24 * a);
  c.lineWidth = STORM_RING_TH + 11;
  c.stroke();
  c.strokeStyle = rgba([196, 14, 60], 0.92 * a);
  c.lineWidth = STORM_RING_TH;
  c.stroke();
  for (const off of [-3, 0, 3]) {
    if (r + off <= 0.5) continue;
    c.strokeStyle = rgba(off ? [255, 96, 140] : [255, 168, 196], a);
    c.lineWidth = off ? 1.7 : 2.1;
    c.beginPath();
    c.arc(x, y, r + off, 0, TAU);
    c.stroke();
  }
}
/** The shockwave's band: three crackling rings that cross inside its thickness (they wander at most 4.6 px either way: the band is 4). */
function paintShockRing(c: Ctx, x: number, y: number, r: number, tick: number, a: number): void {
  if (r <= 1) return;
  c.strokeStyle = rgba(RED, 0.14 * a);
  c.lineWidth = STORM_RING_TH + 22;
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.stroke();
  c.strokeStyle = rgba(RED, 0.3 * a);
  c.lineWidth = STORM_RING_TH;
  c.stroke();
  for (let j = 0; j < 3; j++) {
    const pts = ringPath(x, y, r, 4.6, 60 + j * 9 + Math.floor(tick / 3) * 5, 0, TAU, Math.max(7, r / 11));
    trace(c, pts);
    c.lineJoin = "round";
    c.strokeStyle = rgba([255, 40, 96], 0.55 * a);
    c.lineWidth = 3.4;
    c.stroke();
    c.strokeStyle = rgba(j === 1 ? [255, 190, 220] : [255, 104, 146], a);
    c.lineWidth = 1.5;
    c.stroke();
  }
}

function drawShock(c: Ctx, th: StormThreat, tick: number, still: boolean): void {
  const x = th.x / 256;
  const y = th.y / 256;
  const reach = th.w / 256;
  const k = clamp01((tick - th.t0) / Math.max(1, th.go - th.t0));
  const live = tick >= th.go;
  const beat = still ? 0.6 : 0.5 + 0.5 * Math.sin(tick * (0.2 + 0.3 * k));
  c.strokeStyle = rgba([242, 84, 108], live ? 0.35 : 0.3 + 0.35 * k);
  c.lineWidth = 1.8;
  dash(c, [10, 8]);
  c.beginPath();
  c.arc(x, y, reach, 0, TAU);
  c.stroke();
  dash(c, []);
  if (!live) {
    glow(c, x, y, 34, RED, 0.35 + 0.4 * k * beat);
    const r = 9 + 13 * k;
    c.strokeStyle = rgba([242, 84, 108], 0.9);
    c.lineWidth = 2;
    c.beginPath();
    c.arc(x, y, r * (1 - 0.25 * beat), 0, TAU);
    c.stroke();
    flare(c, x, y, 16 + 12 * k, 16 + 12 * k, 2.4, "#FFB0C0", 0.9);
    flare(c, x, y, 8, 8, 1.6, "#FFFFFF", 1);
    return;
  }
  paintShockRing(c, x, y, stormThreatAt(th, tick).rad / 256, tick, 1);
  const age = span(tick - th.go, 0, 26);
  flare(c, x, y, 44 * (1 - age * 0.4), 28 * (1 - age * 0.4), 3, "#FF6E96", 0.9 * (1 - age));
  flare(c, x, y, 16, 14, 2.2, "#FFFFFF", 1 - age);
}

function drawClosing(c: Ctx, th: StormThreat, tick: number, still: boolean): void {
  const x = th.x / 256;
  const y = th.y / 256;
  const pocket = th.vx / 256;
  const far = th.w / 256;
  const live = tick >= th.go;
  const k = clamp01((tick - th.t0) / Math.max(1, th.go - th.t0));
  const rad = stormThreatAt(th, tick).rad / 256;
  // The way through: inside the pocket.
  const beat = still ? 0.8 : 0.7 + 0.3 * Math.sin(tick * 0.22);
  const inner = Math.max(8, pocket - 9);
  c.fillStyle = radial(c, x, y, 0, pocket, [[0, "rgba(38,170,200,0.02)"], [0.75, "rgba(38,170,200,0.1)"], [1, "rgba(38,170,200,0)"]]);
  c.fillRect(x - pocket, y - pocket, pocket * 2, pocket * 2);
  c.lineCap = "butt";
  c.strokeStyle = rgba(CYAN, (live ? 0.95 : easeOut(k * 3)) * beat);
  c.lineWidth = 2.6;
  for (let j = 0; j < 4; j++) {
    const m = Math.PI / 4 + (j * Math.PI) / 2;
    c.beginPath();
    c.arc(x, y, inner, m - 0.34, m + 0.34);
    c.stroke();
  }
  if (!live) {
    c.strokeStyle = rgba([242, 84, 108], 0.35 + 0.55 * k);
    c.lineWidth = 3;
    dash(c, [16, 10], still ? 0 : -tick * 0.4);
    c.beginPath();
    c.arc(x, y, far, 0, TAU);
    c.stroke();
    dash(c, []);
    // Chevrons run inwards, the way it will close.
    c.lineWidth = 2;
    for (let j = 0; j < 12; j++) {
      const a = (j / 12) * TAU;
      for (let n = 0; n < 2; n++) {
        const r = far - 20 - n * 7 - (still ? 0 : (tick % 24) / 5);
        c.strokeStyle = n ? "rgba(190,34,60,0.75)" : "rgba(255,112,128,0.9)";
        c.save();
        c.translate(x + Math.cos(a) * r, y + Math.sin(a) * r);
        c.rotate(a + Math.PI / 2);
        c.beginPath();
        c.moveTo(-6, 0);
        c.lineTo(0, 4.5);
        c.lineTo(6, 0);
        c.stroke();
        c.restore();
      }
    }
    return;
  }
  const out = tick > th.end - 8 ? clamp01((th.end - tick + 1) / 8) * 0.6 + 0.4 : 1;
  paintTripleRing(c, x, y, rad, out);
}

/* ============================== Projectiles ============================== */

/** The projectile's arrow, pointing along +x. */
function paintArrow(c: Ctx, r: number): void {
  polygon(c, [[r * 0.84, 0], [-r * 0.74, -r * 0.55], [-r * 0.4, 0], [-r * 0.74, r * 0.55]]);
}
/** A comet's tail, its head at x = `len`: a solid flame with a hot heart, threads fraying off it and embers behind. */
function paintTail(c: Ctx, seed: number, rgb: Rgb, core: string, len: number, half: number): void {
  c.translate(0, half + 4);
  const flame = (from: number, wide: number, fill: string | CanvasGradient) => {
    c.fillStyle = fill;
    c.beginPath();
    c.moveTo(len, -wide);
    c.quadraticCurveTo(lerp(from, len, 0.5), -wide * 0.72, from, 0);
    c.quadraticCurveTo(lerp(from, len, 0.5), wide * 0.72, len, wide);
    c.fill();
  };
  for (const [from, wide, a] of [[0, 1, 0.16], [0.08, 0.8, 0.24], [0.14, 0.62, 0.5], [0.22, 0.46, 0.85]] as const)
    flame(len * from, half * wide, linear(c, len, 0, len * from, 0, [[0, rgba(rgb, a)], [0.5, rgba(rgb, a * 0.72)], [1, rgba(rgb, 0)]]));
  flame(len * 0.42, half * 0.3, linear(c, len, 0, len * 0.42, 0, [[0, core], [0.45, core], [1, rgba(rgb, 0)]]));
  for (let i = 0; i < 6; i++) {
    const y1 = (hash(seed, i) - 0.5) * half * 1.9;
    c.strokeStyle = linear(c, len, 0, len * 0.1, 0, [[0, rgba(rgb, 0.75)], [0.55, rgba(rgb, 0.6)], [1, rgba(rgb, 0)]]);
    c.lineWidth = 0.7;
    trace(c, boltPath(len - 5, y1 * 0.45, len * (0.08 + 0.36 * hash(seed + 1, i)), y1, 3.4, seed + i * 3, 4));
    c.stroke();
  }
  for (let i = 0; i < 30; i++) {
    const k = hash(seed + 2, i);
    c.fillStyle = rgba(rgb, 0.2 + 0.7 * k);
    c.beginPath();
    c.arc(len * k * 0.86, (hash(seed + 4, i) - 0.5) * half * 2.1 * (1 - 0.3 * k), 0.4 + 0.75 * hash(seed + 3, i), 0, TAU);
    c.fill();
  }
}
/** A comet's tail behind a point, the way it came (`angle` is the way it goes). */
function drawTail(c: Ctx, x: number, y: number, angle: number, seed: number, name: string, rgb: Rgb, core: string, len: number, half: number, a = 1): void {
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  c.globalAlpha *= a;
  drawSprite(c, `storm-tail2:${name}:${seed}`, -len, -half - 4, len, half * 2 + 8, (g) => paintTail(g, seed, rgb, core, len, half));
  c.restore();
}

function drawOrb(c: Ctx, th: StormThreat, tick: number, i: number, still: boolean, a = 1): void {
  const at = stormThreatAt(th, tick);
  const x = at.x / 256;
  const y = at.y / 256;
  const angle = Math.atan2(th.vy, th.vx);
  c.save();
  c.globalAlpha *= a;
  glow(c, x, y, 29, RED, 0.85);
  drawTail(c, x, y, angle, 3 + (still ? 0 : (i + Math.floor(tick / 4)) % 4), "red", [255, 36, 82], "rgba(255,84,184,0.95)", 58, 9);
  c.fillStyle = "#A00421";
  c.beginPath();
  c.arc(x, y, STORM_ORB_R, 0, TAU);
  c.fill();
  c.strokeStyle = "#FF6B78";
  c.lineWidth = 1.4;
  c.beginPath();
  c.arc(x, y, STORM_ORB_R - 0.7, 0, TAU);
  c.stroke();
  c.translate(x, y);
  c.rotate(angle);
  paintArrow(c, STORM_ORB_R);
  c.fillStyle = "#FFF6E8";
  c.fill();
  c.restore();
}
function drawOrbWarn(c: Ctx, th: StormThreat, tick: number, still: boolean): void {
  const angle = Math.atan2(th.vy, th.vx);
  const x = clamp(th.x / 256, 15, W - 15);
  const y = clamp(th.y / 256, TOP + 6, H - 15);
  const k = clamp01((tick - th.t0) / Math.max(1, th.go - th.t0));
  const beat = still ? 0.8 : 0.65 + 0.35 * Math.sin(tick * 0.5);
  glow(c, x, y, 26, RED, 0.5 * beat);
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  c.globalAlpha *= easeOut(k * 5);
  c.strokeStyle = "#FF6B78";
  c.lineWidth = 1.6;
  dash(c, [5, 4]);
  c.beginPath();
  c.arc(0, 0, STORM_ORB_R + 1, 0, TAU);
  c.stroke();
  dash(c, []);
  paintArrow(c, STORM_ORB_R);
  c.fillStyle = rgba([255, 178, 184], beat);
  c.fill();
  c.lineWidth = 2;
  for (let j = 0; j < 2; j++) {
    c.strokeStyle = j ? "rgba(190,34,60,0.85)" : "rgba(255,112,128,0.95)";
    const at = 14 + j * 6 + (still ? 0 : (tick % 16) / 5);
    c.beginPath();
    c.moveTo(at, -5.5);
    c.lineTo(at + 4.5, 0);
    c.lineTo(at, 5.5);
    c.stroke();
  }
  c.restore();
}

/* ============================== The spark, the gold, the others ============================== */

function paintHex(c: Ctx, r: number): void {
  c.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = -Math.PI / 2 + (i / 6) * TAU;
    if (i) c.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    else c.moveTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  c.closePath();
}
function drawCell(c: Ctx, x: number, y: number, life: number, a: number): void {
  c.save();
  c.globalAlpha *= a;
  glow(c, x, y, 35, [104, 202, 212], 0.72);
  c.translate(x, y);
  drawSprite(c, "storm-cell2", -14, -14, 28, 28, (g) => {
    g.translate(14, 14);
    paintHex(g, STORM_CELL_R + 0.6);
    g.fillStyle = "#FFF0BF";
    g.fill();
    paintHex(g, STORM_CELL_R - 0.6);
    g.fillStyle = linear(g, -8, -9, 8, 10, [[0, "#F6DC97"], [0.5, "#D9B163"], [1, "#B08838"]]);
    g.fill();
    boltMark(g, 0, 0, 13.5);
    g.fillStyle = "#1B160C";
    g.fill();
    // A glint where the light catches its shoulder.
    glow(g, 5.4, -5.8, 6, [255, 250, 226], 0.75);
    flare(g, 5.4, -5.8, 7, 2.6, 1, "#FFFFFF", 0.9);
  });
  c.lineCap = "round";
  c.lineWidth = 2;
  c.strokeStyle = "#F3E2A8";
  c.beginPath();
  c.arc(0, 0, 15.6, -Math.PI / 2, -Math.PI / 2 + TAU * clamp01(life));
  c.stroke();
  c.restore();
}

/** Where the spark was over the last quarter second (the sim's own look-back slots), oldest first. */
function trailOf(s: StormState): [number, number][] {
  const out: [number, number][] = [];
  for (let back = STORM_DODGE_TICKS - 1; back >= 1; back--) {
    const k = s.tick - back;
    if (k < 1) continue;
    const slot = (k % STORM_DODGE_TICKS) * 2;
    out.push([s.trail[slot]! / 256, s.trail[slot + 1]! / 256]);
  }
  return out;
}

/** The flowing tail: a solid comet of ivory light that narrows to gold threads and grains, along where the spark has been. */
function drawFlow(c: Ctx, x: number, y: number, trail: readonly (readonly [number, number])[], tick: number): void {
  const pts: (readonly [number, number])[] = [...trail, [x, y]];
  let run = 0;
  for (let i = 1; i < pts.length; i++) run += Math.hypot(pts[i]![0] - pts[i - 1]![0], pts[i]![1] - pts[i - 1]![1]);
  if (run < 6) return;
  const a = clamp01(run / 40);
  const n = pts.length - 1;
  // Each point's way across the ribbon, so every layer is one smooth shape and never a row of overlapping dabs.
  const across = pts.map((_, i) => {
    const q = pts[Math.min(n, i + 1)]!;
    const o = pts[Math.max(0, i - 1)]!;
    const l = Math.hypot(q[0] - o[0], q[1] - o[1]);
    return l > 0.01 ? ([-(q[1] - o[1]) / l, (q[0] - o[0]) / l] as const) : null;
  });
  let was: readonly [number, number] = across.find((v) => v) ?? [1, 0];
  const side = across.map((v) => (was = v ?? was));
  const [tx, ty] = pts[0]!;
  // A trail that doubles back on itself has no length to shade along: it keeps the middle of its light.
  const straight = Math.hypot(x - tx, y - ty) > run * 0.35;
  const along = (stops: Stops): string | CanvasGradient => (straight ? linear(c, x, y, tx, ty, stops) : stops[1]![1]);
  /** One layer, from `from` (0 the tail's end, 1 the spark) to the spark, `wide` across at the spark. */
  const ribbon = (from: number, wide: number, bow: number, fill: string | CanvasGradient) => {
    const first = Math.min(n - 1, Math.floor(from * n));
    const out: [number, number][] = [];
    const back: [number, number][] = [];
    for (let i = first; i <= n; i++) {
      const k = (i - first) / (n - first);
      const w = (wide / 2) * k ** bow;
      const p = pts[i]!;
      const s = side[i]!;
      out.push([p[0] + s[0] * w, p[1] + s[1] * w]);
      back.push([p[0] - s[0] * w, p[1] - s[1] * w]);
    }
    const ring = [...out, ...back.reverse()];
    c.beginPath();
    ring.forEach((p, i) => {
      const q = ring[Math.min(ring.length - 1, i + 1)]!;
      if (i) c.quadraticCurveTo(p[0], p[1], (p[0] + q[0]) / 2, (p[1] + q[1]) / 2);
      else c.moveTo(p[0], p[1]);
    });
    c.closePath();
    c.fillStyle = fill;
    c.fill();
  };
  c.save();
  c.lineCap = "round";
  c.lineJoin = "round";
  // The gold haze it flies in: soft rounds laid along it, never an edge.
  for (let i = 1; i <= 4; i++) {
    const k = i / 4;
    const p = pts[Math.round(n * k)]!;
    glow(c, p[0], p[1], 12 + 15 * k, [214, 176, 80], (0.11 + 0.2 * k * k) * a);
  }
  ribbon(0.08, 19, 0.85, along([[0, rgba([214, 226, 188], 0.34 * a)], [0.45, rgba([226, 206, 128], 0.24 * a)], [1, rgba([226, 190, 110], 0)]]));
  ribbon(0.2, 13.5, 0.9, along([[0, rgba([222, 238, 232], a)], [0.3, rgba([246, 240, 206], 0.96 * a)], [0.52, rgba([255, 230, 136], 0.8 * a)], [0.8, rgba([255, 206, 92], 0)]]));
  ribbon(0.36, 7.4, 0.7, along([[0, rgba([255, 255, 250], a)], [0.36, rgba([255, 246, 206], 0.95 * a)], [0.6, rgba([255, 226, 142], 0)]]));
  // The threads it frays into, each from its own length back, and the grains shed along it.
  for (let j = 0; j < 6; j++) {
    const first = Math.floor(n * 0.3 * hash(j, 61));
    const spread = (j - 2.5) * 2.1;
    c.strokeStyle = along([[0, rgba([255, 240, 190], 0.15 * a)], [0.35, rgba([255, 228, 130], 0.9 * a)], [0.75, rgba([240, 200, 96], 0.5 * a)], [1, rgba([226, 184, 96], 0)]]);
    c.lineWidth = 0.75;
    c.beginPath();
    for (let i = first; i <= n; i++) {
      const k = i / n;
      const p = pts[i]!;
      const s = side[i]!;
      const off = spread * (1.5 - 0.9 * k) + Math.sin(i * 0.8 + j * 1.7 + tick * 0.18) * 1.1;
      if (i > first) c.lineTo(p[0] + s[0] * off, p[1] + s[1] * off);
      else c.moveTo(p[0] + s[0] * off, p[1] + s[1] * off);
    }
    c.stroke();
  }
  // Grains, in three strengths so each strength is one fill.
  for (let g = 0; g < 3; g++) {
    c.fillStyle = rgba([255, 230, 156], (0.75 - g * 0.22) * a);
    c.beginPath();
    for (let i = g; i < 20; i += 3) {
      const at = (1 - hash(i, 71) * (0.4 + 0.26 * g)) * n * 0.92;
      const p = pts[Math.floor(at)]!;
      const s = side[Math.floor(at)]!;
      const off = (hash(i, 79 + (tick >> 2)) - 0.5) * 19;
      const r = 0.5 + 0.7 * hash(i, 89);
      c.rect(p[0] + s[0] * off - r, p[1] + s[1] * off - r, r * 2, r * 2);
    }
    c.fill();
  }
  c.restore();
}

/** The player's spark: a white heart in its gold ring (its 9 px), crackling light and four gold pointers round it. */
function drawSpark(c: Ctx, x: number, y: number, tick: number, still: boolean, a = 1): void {
  c.save();
  c.globalAlpha *= a;
  drawSprite(c, "storm-halo2", x - 47, y - 47, 94, 94, (g) => {
    g.fillStyle = radial(g, 47, 47, 0, 47, [[0, "rgba(255,240,190,0.95)"], [0.2, "rgba(240,238,200,0.84)"], [0.3, "rgba(196,214,184,0.68)"], [0.42, "rgba(172,204,188,0.5)"], [0.54, "rgba(150,192,184,0.36)"], [0.68, "rgba(120,166,160,0.16)"], [0.84, "rgba(100,140,140,0.05)"], [1, "rgba(80,140,150,0)"]]);
    g.fillRect(0, 0, 94, 94);
  }, 1);
  const f = still ? 0 : Math.floor(tick / 3);
  const turn = still ? 0 : tick * (TAU / 120);
  c.lineCap = "round";
  c.lineJoin = "round";
  for (let j = 0; j < 3; j++) {
    const from = turn + j * (TAU / 3) + hash(f, j) * 0.5;
    const pts = ringPath(x, y, 16.8, 1.9, f * 3 + j, from, from + 1.1 + 0.4 * hash(f, j + 9), 2.8);
    trace(c, pts);
    c.strokeStyle = "rgba(255,240,186,0.34)";
    c.lineWidth = 4.6;
    c.stroke();
    c.strokeStyle = "#FFFDF0";
    c.lineWidth = 1.9;
    c.stroke();
    // Between them, a blue spur: one hard bend of light.
    const b = from + 1.72;
    c.beginPath();
    c.moveTo(x + Math.cos(b - 0.2) * 11.5, y + Math.sin(b - 0.2) * 11.5);
    const spur = 16 + hash(f, j + 20);
    c.lineTo(x + Math.cos(b + 0.1) * spur, y + Math.sin(b + 0.1) * spur);
    c.lineTo(x + Math.cos(b + 0.42) * 12.8, y + Math.sin(b + 0.42) * 12.8);
    c.strokeStyle = "rgba(118,206,242,0.98)";
    c.lineWidth = 1.8;
    c.stroke();
  }
  c.fillStyle = linear(c, x - 26, y, x + 26, y, [[0, "rgba(255,214,130,0)"], [0.5, "rgba(255,226,160,0.8)"], [1, "rgba(255,214,130,0)"]]);
  c.fillRect(x - 26, y - 0.6, 52, 1.2);
  // A dark keyline separates the vulnerable core from the much wider corona.
  c.fillStyle = "#281B35";
  c.beginPath();
  c.arc(x, y, STORM_SPARK_R + 1, 0, TAU);
  c.fill();
  c.fillStyle = "#FFC24C";
  c.beginPath();
  c.arc(x, y, STORM_SPARK_R - 1, 0, TAU);
  c.fill();
  c.fillStyle = "#FFE3A0";
  c.beginPath();
  c.arc(x - 0.3, y - 0.4, STORM_SPARK_R - 2.6, 0, TAU);
  c.fill();
  c.fillStyle = "#FFFFFF";
  c.beginPath();
  c.arc(x - 0.7, y - 0.9, STORM_SPARK_R - 3.4, 0, TAU);
  c.fill();
  paintPointers(c, x, y, 25);
  c.restore();
}
function paintPointers(c: Ctx, x: number, y: number, r: number): void {
  c.fillStyle = "#FFD988";
  for (let j = 0; j < 4; j++) {
    const a = (j * Math.PI) / 2;
    const ux = Math.cos(a);
    const uy = Math.sin(a);
    polygon(c, [[x + ux * r, y + uy * r], [x + ux * (r + 6.5) - uy * 5, y + uy * (r + 6.5) + ux * 5], [x + ux * (r + 6.5) + uy * 5, y + uy * (r + 6.5) - ux * 5]]);
    c.fill();
  }
}

/** Another player's spark, as last heard (the shared ghost layer; nothing here collides). */
interface Rival {
  x: number;
  y: number;
  /** The way it was last going. */
  angle: number;
  heardAt: number;
  /** When it was struck down (ms), or 0. */
  outAt: number;
}
const RIVAL_SILENT_MS = 10_000;
const RIVAL_BURST_MS = 500;
/** A rival fades as it nears the player's spark (world px), so warnings there stay clear. */
const RIVAL_FADE_NEAR = 24;
const RIVAL_FADE_FAR = 70;
let rivals = new Map<string, Rival>();
let rivalsPlan: StormState["plan"] | null = null;
function rivalsNow(s: StormState, now: number): Rival[] {
  if (rivalsPlan !== s.plan) {
    rivalsPlan = s.plan;
    rivals = new Map();
  }
  for (const g of courseGhostsNow()) {
    const was = rivals.get(g.key);
    if (g.gx <= STORM_GHOST_OUT / 2) {
      if (was && !was.outAt) was.outAt = now;
      continue;
    }
    const x = g.gx / 256;
    const y = g.gy / 256;
    const moved = was ? Math.hypot(x - was.x, y - was.y) : 0;
    const angle = was ? (moved > 0.6 ? Math.atan2(y - was.y, x - was.x) : was.angle) : hash(rivals.size, 5) * TAU;
    rivals.set(g.key, { x, y, angle, heardAt: now, outAt: 0 });
  }
  return [...rivals.values()].filter((r) => (r.outAt ? now - r.outAt < RIVAL_BURST_MS : now - r.heardAt < RIVAL_SILENT_MS));
}
function drawRivals(c: Ctx, list: readonly Rival[], x: number, y: number, now: number, tick: number, still: boolean): void {
  list.forEach((r, i) => {
    const near = 0.12 + 0.88 * span(Math.hypot(r.x - x, r.y - y), RIVAL_FADE_NEAR, RIVAL_FADE_FAR);
    c.save();
    c.globalAlpha *= near;
    if (r.outAt) {
      const k = clamp01((now - r.outAt) / RIVAL_BURST_MS);
      glow(c, r.x, r.y, 24, CYAN, 0.7 * (1 - k));
      shards(c, r.x, r.y, 12, 34, Math.max(0.01, k), 311 + i, [CYAN_HEX, "#BFF6FF"], 0.6);
    } else {
      glow(c, r.x, r.y, 20, CYAN, 0.42);
      c.fillStyle = "rgba(30,150,178,0.6)";
      c.beginPath();
      c.arc(r.x, r.y, 4.6, 0, TAU);
      c.fill();
      c.strokeStyle = "rgba(70,214,238,0.85)";
      c.lineWidth = 1;
      c.stroke();
      // Its light runs back out of its heart, so it reads as a small comet and not a ring with a tail.
      drawTail(c, r.x + Math.cos(r.angle) * 1.6, r.y + Math.sin(r.angle) * 1.6, r.angle, 1 + (still ? i % 3 : (i + Math.floor(tick / 6)) % 3), "cyan", [36, 214, 242], "rgba(122,244,255,0.98)", 29, 6);
      glow(c, r.x, r.y, 5, [190, 248, 255], 0.85);
    }
    c.restore();
  });
}

/* ============================== The HUD ============================== */

/** What the HUD says of stormRev 3's three storms: the one on, how far it has run, its name's light and the return's. */
interface ThreeHud {
  storm: number;
  run: number;
  named: number;
  back: number;
}
/** A bar's length and the gap between two (screen px). */
const BAR = 24;
const BAR_GAP = 5;
/** The three storms as three short bars: the past ones full, the one on filling, the ones to come dim. */
function paintThree(c: Ctx, cx: number, y: number, three: ThreeHud): void {
  const x0 = cx - (STORM_THREE_STORMS * BAR + (STORM_THREE_STORMS - 1) * BAR_GAP) / 2;
  const bar = (x: number, w: number, fill: string) => {
    if (w <= 0) return;
    c.fillStyle = fill;
    c.beginPath();
    c.roundRect(x, y - 2.5, Math.max(3, w), 5, 2.5);
    c.fill();
  };
  for (let i = 0; i < STORM_THREE_STORMS; i++) {
    const x = x0 + i * (BAR + BAR_GAP);
    if (i === three.storm && three.back > 0) glow(c, x + BAR / 2, y, 22, CREAM, 0.8 * three.back);
    bar(x, BAR, i === three.storm ? "rgba(255,255,255,0.34)" : "rgba(255,255,255,0.2)");
    bar(x, BAR * (i < three.storm ? 1 : i === three.storm ? three.run : 0), i < three.storm ? "rgba(255,255,255,0.62)" : "#FFFFFF");
  }
  if (three.named <= 0) return;
  c.font = `800 12px ${JZ_FONT}`;
  c.textAlign = "center";
  c.textBaseline = "alphabetic";
  c.fillStyle = `rgba(255,255,255,${three.named.toFixed(3)})`;
  c.fillText(`Storm ${three.storm + 1} of ${STORM_THREE_STORMS}`, cx, y + 18);
}
/** How long a storm's name stays under its bar, and the return's light (ticks). */
const NAMED_TICKS = 110;
const BACK_TICKS = 48;
function threeHud(s: StormState, still: boolean): ThreeHud | null {
  if (!s.lived) return null;
  const storm = stormThreeOf(Math.max(1, s.tick));
  // The return's own tick belongs to the storm it ends, and everything it shows to the one it starts.
  const turned = s.tick >= STORM_THREE_TICKS && !s.ended ? s.tick % STORM_THREE_TICKS : -1;
  const now = turned === 0 ? storm + 1 : storm;
  const into = s.tick - now * STORM_THREE_TICKS;
  return {
    storm: now,
    run: clamp01(into / STORM_THREE_TICKS),
    named: s.ended ? 0 : 1 - span(into / NAMED_TICKS, 0.75, 1),
    back: turned >= 0 && !still ? 1 - span(turned / BACK_TICKS, 0.1, 1) : 0,
  };
}

/* ============================== stormRev 3: out of a storm, and the return ============================== */

/** Where the spark waits out a storm: a gold ring at the start place that closes as the next one nears, and the seconds left. */
function paintWait(c: Ctx, s: StormState): void {
  const x = STORM_START_X;
  const y = STORM_START_Y;
  const back = (stormThreeOf(s.tick) + 1) * STORM_THREE_TICKS;
  const left = Math.max(0, back - s.tick);
  const k = clamp01(1 - left / Math.max(1, back - (s.out ?? 0)));
  const a = span(s.tick - (s.out ?? 0), 20, 50);
  if (a <= 0) return;
  c.save();
  c.globalAlpha *= a;
  c.lineCap = "round";
  c.fillStyle = "rgba(6,11,17,0.62)";
  c.beginPath();
  c.arc(x, y, 25, 0, TAU);
  c.fill();
  c.strokeStyle = rgba(GOLD, 0.28);
  c.lineWidth = 3;
  c.beginPath();
  c.arc(x, y, 25, 0, TAU);
  c.stroke();
  c.strokeStyle = GOLD_HEX;
  c.beginPath();
  c.arc(x, y, 25, -Math.PI / 2, -Math.PI / 2 + TAU * k);
  c.stroke();
  c.font = `800 18px ${JZ_FONT}`;
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.fillStyle = "#FFFFFF";
  c.fillText(String(Math.ceil(left / 60)), x, y + 1);
  c.restore();
}
/** The shared return: one gold ring rolls out from the start place in every player's round on the same tick. */
function paintReturn(c: Ctx, s: StormState): void {
  if (!s.lived || s.tick < STORM_THREE_TICKS || s.ended) return;
  const k = (s.tick % STORM_THREE_TICKS) / BACK_TICKS;
  if (k > 1) return;
  const x = STORM_START_X;
  const y = STORM_START_Y;
  glow(c, x, y, 120, GOLD, 0.5 * (1 - k));
  for (const [reach, wide, dim] of [[430, 5, 0.85], [330, 2.4, 0.5]] as const) {
    c.strokeStyle = rgba(CREAM, dim * (1 - k));
    c.lineWidth = wide * (1 - k * 0.6);
    c.beginPath();
    c.arc(x, y, 24 + reach * easeOut(k), 0, TAU);
    c.stroke();
  }
}

/** The lives as bolts at the top left and the players still in at the top right, in screen px. */
function paintHud(c: Ctx, bw: number, lives: number, max: number, fresh: number, alive: number | null, low: boolean, three: ThreeHud | null = null): void {
  const y = 20;
  const shown = livesOnCanvas(lives);
  for (let i = 0; shown && i < max; i++) {
    const { x } = livesSlot(i, { size: 16, gap: 1 });
    const on = i < lives;
    if (on && !low) glow(c, x, y, 15, GOLD, 0.34);
    // The shared return: every life is back at once.
    if (on && three && three.back > 0) glow(c, x, y, 24, CREAM, 0.9 * three.back);
    const lost = i === lives && fresh > 0;
    if (lost) glow(c, x, y, 20, RED, 0.8 * fresh);
    boltMark(c, x, y, 18 + (lost ? 3 * fresh : 0) + (three ? 4 * three.back : 0));
    c.fillStyle = on ? GOLD_HEX : lost ? `rgba(255,${Math.round(70 + 90 * fresh)},${Math.round(80 + 60 * fresh)},${(0.45 + 0.5 * fresh).toFixed(3)})` : "rgba(196,72,84,0.5)";
    c.fill();
  }
  if (three) paintThree(c, bw / 2, y, three);
  if (alive === null) return;
  c.font = `800 13.5px ${JZ_FONT}`;
  c.textAlign = "right";
  c.textBaseline = "alphabetic";
  c.fillStyle = "#FFFFFF";
  const text = `${alive} alive`;
  c.fillText(text, bw - 18, y + 4.8);
  const px = bw - 18 - c.measureText(text).width - 11;
  c.fillStyle = CYAN_HEX;
  c.beginPath();
  c.arc(px, y - 3.4, 4.1, 0, TAU);
  c.fill();
  c.beginPath();
  c.moveTo(px - 6.2, y + 7.5);
  c.lineTo(px - 6.2, y + 6);
  c.quadraticCurveTo(px - 6, y + 1.8, px, y + 1.8);
  c.quadraticCurveTo(px + 6, y + 1.8, px + 6.2, y + 6);
  c.lineTo(px + 6.2, y + 7.5);
  c.closePath();
  c.fill();
}

/* ============================== One frame ============================== */

/** How far the finish has run, 0 to 1: the round end's own moment, else the same length of the presentation clock. */
function finishAt(c: Ctx, s: StormState, still: boolean): number {
  const end = roundEndNow("storm");
  if (end) return end.phase === "finish" ? roundEndProgress(end, performance.now()) : 1;
  if (still) return 1;
  return clamp01(finishPlaqueAge(c, s.endTick * 4 + s.ended) / (s.ended === 1 ? STORM_FINISH_WIN_MS : STORM_FINISH_LOSS_MS));
}

/** The strip between the world and the screen's foot (StormFoot): px of canvas to a CSS px, and what it shows now. */
export interface StormFootStrip {
  canvas: HTMLCanvasElement;
  /** Canvas px to a world unit, across and down (the slot's own fit). */
  sx: number;
  sy: number;
  shown?: boolean;
}
let foot: StormFootStrip | null = null;
/** Set by the stage while its strip is on the screen. */
export function setStormFoot(next: StormFootStrip | null): void {
  foot = next;
}
/** How far the strip reaches below the world, in world units. */
const footTall = () => (foot ? foot.canvas.height / foot.sy : 0);
/** The columns' bands carried on to the screen's foot, in step with the world's own frame. Nothing can stand there: display only. */
function paintFoot(columns: readonly ((c: Ctx) => void)[]): void {
  if (!foot || (!columns.length && !foot.shown)) return;
  const c = foot.canvas.getContext("2d");
  if (!c) return;
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.clearRect(0, 0, foot.canvas.width, foot.canvas.height);
  c.setTransform(foot.sx, 0, 0, foot.sy, 0, -H * foot.sy);
  for (const f of columns) f(c);
  foot.shown = columns.length > 0;
}

/** The whole frame. `watched`: another player's run being followed (its own spark is one of the rivals heard). */
export function drawStorm2(ctx: CanvasRenderingContext2D, s: StormState, size: CanvasSize, watched = false): void {
  const c = ctx;
  const still = reducedMotion() || Boolean(roundEndNow("storm")?.still);
  const low = arcadeReducedEffects() || slowPaint(c);
  c.save();
  c.scale(size.width / W, size.height / H);
  const sp = screenScale(c);
  const { tick, ended, plan } = s;
  const p = ended ? finishAt(c, s, still) : 0;
  const ms = ended === 1 ? STORM_FINISH_WIN_MS : STORM_FINISH_LOSS_MS;
  const t = still ? 0.4 : (tick + (p * ms) / (1000 / 60)) / 60;
  const beat = Math.floor(t * 60);
  const sx = s.px / 256;
  const sy = s.py / 256;
  const from = stormWindowFrom(plan, tick);
  // stormRev 3: struck out of this storm, back with everyone at the next.
  const out = stormIsOut(s);

  deviceLayer(c, "storm2-field", (g) => paintField(g, 0, W, 0, H));
  // Let the rain thin as the arena settles, keeping the bright core clear.
  const rain = ended ? (low ? 0.5 : 1) * (1 - span(p, 0, 0.55) * 0.75) : low ? 0.5 : 1;
  paintRain(c, 0, W, H, t, rain);

  const nowMs = Date.now();
  const others = watched ? [] : rivalsNow(s, nowMs);
  const alive = rivals.size > 0 || watched ? others.filter((r) => !r.outAt).length + (watched || ended === 2 || out ? 0 : 1) : null;

  // The threats still about as the run ends fade with its first moments.
  const about = ended ? 1 - span(p, 0.02, ended === 1 ? 0.12 : 0.1) : 1;
  const killer = stormKiller(s);
  const live: (() => void)[] = [];
  const columns: ((g: Ctx) => void)[] = [];
  if (about > 0) {
    c.save();
    c.globalAlpha = about;
    for (let i = from; i < plan.threats.length; i++) {
      const th = plan.threats[i]!;
      if (th.t0 > tick) break;
      if (tick > th.end || killer?.i === i) continue;
      const on = tick >= th.go;
      if (foot && ((th.k === STORM_LANES && th.x !== 1) || th.k === STORM_BOLT))
        columns.push((g) => {
          g.globalAlpha = about;
          if (th.k === STORM_LANES) drawLanes(g, th, tick, i, still, on);
          else if (on) drawLiveBand(g, columnOf(th), i, still ? 0 : tick, strikeFade(th, tick));
          else drawWarnBand(g, columnOf(th), clamp01((tick - th.t0) / Math.max(1, th.go - th.t0)), tick, still);
        });
      if (th.k === STORM_LANES) {
        if (on) live.push(() => drawLanes(c, th, tick, i, still, true));
        else drawLanes(c, th, tick, i, still, false);
      } else if (th.k === STORM_BOLT) {
        if (on) live.push(() => drawLiveBand(c, columnOf(th), i, still ? 0 : tick, strikeFade(th, tick)));
        else drawWarnBand(c, columnOf(th), clamp01((tick - th.t0) / Math.max(1, th.go - th.t0)), tick, still);
      } else if (th.k === STORM_RING) drawShock(c, th, tick, still);
      else if (th.k === STORM_CLOSE) drawClosing(c, th, tick, still);
      else if (th.k === STORM_ORB) {
        if (!on) drawOrbWarn(c, th, tick, still);
        else if (!((s.tf[i] ?? 0) & STORM_F_SPENT)) live.push(() => drawOrb(c, th, tick, i, still));
      } else live.push(() => drawWall(c, th, tick, still));
    }
    c.restore();
  }
  if (!ended) {
    plan.cells.forEach((cell, k) => {
      if (tick < cell.t0 || tick > cell.end || s.got & (1 << k)) return;
      const left = cell.end - tick;
      drawCell(c, cell.x / 256, cell.y / 256, left / Math.max(1, cell.end - cell.t0), left < 70 && !still && Math.floor(tick / 4) % 2 === 0 ? 0.45 : easeOut((tick - cell.t0 + 1) / 10));
    });
  }
  const hurt = tick - s.hitTick;
  const red = !ended && hurt >= 0 && hurt < 24 ? 0.42 * (1 - hurt / 24) : 0;
  if (red > 0 && foot) columns.push((g) => paintEdges(g, RED, red, H + footTall()));
  // A lost run's own band goes on striking through the finish.
  if (foot && ended === 2 && killer && ((killer.th.k === STORM_LANES && killer.th.x !== 1) || killer.th.k === STORM_BOLT)) columns.push((g) => paintKiller(g, killer, s, sx, sy, p, beat, still));
  if (!watched) paintFoot(columns);
  // Live bands go under the sparks, so a strike never hides you; projectiles and walls come last of the threats.
  c.save();
  c.globalAlpha = about;
  for (const f of live) f();
  c.restore();
  paintReturn(c, s);
  if (ended !== 1) drawRivals(c, others, out ? -1000 : sx, sy, nowMs, beat, still);

  if (ended === 1) paintWin(c, sx, sy, p, beat, still);
  else if (ended === 2) paintLoss(c, s, killer, sx, sy, p, beat, still);
  else if (out) {
    const gone = still ? 1 : ((tick - s.out!) * 1000) / 60 / STORM_FINISH_LOSS_MS;
    if (gone < 1) paintOut(c, s, sx, sy, gone, beat);
    paintWait(c, s);
    paintMoments(c, s, still);
  } else {
    const covered = s.cover > 0 && !still && Math.floor(s.cover / 4) % 2 === 0;
    if (!covered) drawFlow(c, sx, sy, trailOf(s), beat);
    if (!still && !low) discharge(c, sx, sy, 27, hurt, RED);
    drawSpark(c, sx, sy, beat, still, covered ? 0.3 : 1);
    paintMoments(c, s, still);
  }

  paintHudShade(c, 0, W);
  const since = tick - s.hitTick;
  const fresh = still ? 0 : ended === 2 ? 1 - span(p, 0, 0.1) : since >= 0 && since < 36 ? 1 - since / 36 : 0;
  if (red > 0) paintEdges(c, RED, red, foot && !watched ? H + footTall() : H);
  c.save();
  // In screen px whichever way the world is fitted (a short phone draws it wider than tall: fillSlot).
  c.scale(1 / sp, 1 / screenScaleY(c));
  // The last life goes as the blow lands.
  const early = ended === 2 && p < 0.02 ? 1 : 0;
  paintHud(c, W * sp, stormHitsLeft(s) + early, s.lv.hits, early ? 0 : fresh, alive === null ? null : alive + early, low, threeHud(s, still));
  c.restore();
  c.restore();
}

/** The red at the screen's edges. `down`: where its foot is (the screen's own, with the strip below the world). */
function paintEdges(c: Ctx, rgb: Rgb, a: number, down: number): void {
  const e = 46;
  for (const [x, y, w, h, x0, y0, x1, y1] of [[0, 0, e, down, 0, 0, e, 0], [W - e, 0, e, down, W, 0, W - e, 0], [0, down - e, W, e, 0, down, 0, down - e]] as const) {
    c.fillStyle = linear(c, x0, y0, x1, y1, [[0, rgba(rgb, a)], [1, rgba(rgb, 0)]]);
    c.fillRect(x, y, w, h);
  }
}

/** A hit, a last-moment dodge and a gold cell taken, each shown by light alone. */
function paintMoments(c: Ctx, s: StormState, still: boolean): void {
  if (still) return;
  s.pops.forEach((q) => {
    const age = s.tick - q.t;
    if (age < 0) return;
    if (q.k === 1 && age < 34) {
      const k = age / 34;
      flare(c, q.x, q.y, 70 * (1 - k * 0.5), 56 * (1 - k * 0.5), 5, "#FF3E62", 0.9 * (1 - k));
      flare(c, q.x, q.y, 26, 26, 4, "#FFFFFF", 1 - k * 1.6);
      shards(c, q.x, q.y, 22, 80, Math.max(0.01, k), q.t, ["#FF4A6A", "#FFD27A", "#FFFFFF"]);
    } else if (q.k === 3 && age < 30) {
      const k = age / 30;
      glow(c, q.x, q.y, 40 + 20 * k, GOLD, 0.7 * (1 - k));
      c.strokeStyle = rgba(GOLD, 1 - k);
      c.lineWidth = 2.4 * (1 - k) + 0.6;
      c.beginPath();
      c.arc(q.x, q.y, 12 + 30 * easeOut(k), 0, TAU);
      c.stroke();
      shards(c, q.x, q.y, 14, 46, Math.max(0.01, k), q.t, ["#FFE6A6", "#FFC95E", "#FFFFFF"], 0.8);
    } else if (q.k === 2 && age < 26) {
      const k = age / 26;
      c.strokeStyle = rgba(CYAN, 0.85 * (1 - k));
      c.lineWidth = 2 - k;
      c.beginPath();
      c.arc(q.x, q.y, 20 + 26 * easeOut(k), 0, TAU);
      c.stroke();
    }
  });
}

/* ============================== The finishes ============================== */

/** Round things stay round about a point, however the slot stretches the world (a short phone squashes it: fillSlot). */
function roundAbout(c: Ctx, x: number, y: number, draw: () => void): void {
  c.save();
  c.translate(x, y);
  c.scale(1, screenScale(c) / screenScaleY(c));
  c.translate(-x, -y);
  draw();
  c.restore();
}

/** The settled halo: a wide thin gold circle round the spark. */
function paintHalo(c: Ctx, x: number, y: number, r: number, a: number): void {
  c.strokeStyle = rgba([214, 186, 118], 0.3 * a);
  c.lineWidth = 2.6;
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.stroke();
}

/** The finish's star: two thin blades of light crossed, four fine rays between, a white heart. `across` 0 leaves only the tall blade. */
function drawStar(c: Ctx, x: number, y: number, a: number, across: number): void {
  if (a <= 0.01) return;
  const was = c.globalAlpha;
  glow(c, x, y, across > 0 ? 78 : 46, [255, 200, 90], 0.6 * a);
  c.fillStyle = linear(c, x - 128, 0, x + 128, 0, [[0, "rgba(255,244,226,0)"], [0.5, rgba([255, 246, 228], 0.55 * a * across)], [1, "rgba(255,244,226,0)"]]);
  c.fillRect(x - 128, y - 3, 256, 6);
  c.globalAlpha = was * a;
  for (const [w, h, col] of [[11, 46, "rgba(255,218,128,0.55)"], [7.4, 43, "#FFFBE6"]] as const) {
    c.fillStyle = col;
    polygon(c, [[x, y - h], [x + w, y], [x, y + h], [x - w, y]]);
    c.fill();
  }
  if (across > 0)
    for (const [w, h, col] of [[70 * across, 8, "rgba(255,218,128,0.5)"], [66 * across, 5, "#FFFFFF"]] as const) {
      c.fillStyle = col;
      polygon(c, [[x - w, y], [x, y - h], [x + w, y], [x, y + h]]);
      c.fill();
    }
  c.strokeStyle = "rgba(255,240,200,0.8)";
  c.lineWidth = 1;
  c.beginPath();
  for (const [dx, dy] of [[1, 1], [1, -1], [-1, 1], [-1, -1]] as const) {
    c.moveTo(x, y);
    c.lineTo(x + dx * 18, y + dy * 18);
  }
  c.stroke();
  c.globalAlpha = was;
  if (across <= 0) {
    glow(c, x, y, 24, [255, 252, 224], a);
    glow(c, x, y, 13, [255, 255, 255], a);
    return;
  }
  glow(c, x, y, 46, [255, 226, 130], a);
  glow(c, x, y + 4, 31, [255, 250, 214], a);
  glow(c, x, y, 24, [255, 255, 255], a);
  glow(c, x, y + 15, 18, [255, 255, 248], a);
}

/** A blade of light lying across a point: full at its middle, thinning to nothing at both ends (a kept picture, stretched). */
function drawBlade(c: Ctx, x: number, y: number, reach: number, thick: number, rgb: Rgb, a: number): void {
  if (a <= 0.004) return;
  const was = c.globalAlpha;
  c.globalAlpha = was * clamp01(a);
  drawSprite(c, `storm-blade:${rgb.join(",")}`, x - reach, y - thick / 2, reach * 2, thick, (g) => {
    g.save();
    g.scale(reach / 60, thick / 24);
    for (let i = 0; i < 60; i++) {
      const k = 1 - i / 60;
      const half = 0.6 + 11 * k ** 2.4;
      const col = linear(g, 0, 12 - half, 0, 12 + half, [[0, rgba(rgb, 0)], [0.5, rgba(rgb, Math.min(1, 1.5 * k))], [1, rgba(rgb, 0)]]);
      g.fillStyle = col;
      g.fillRect(60 + i, 12 - half, 1.05, half * 2);
      g.fillRect(59 - i, 12 - half, 1.05, half * 2);
    }
    g.restore();
  });
  c.globalAlpha = was;
}

/** Outlasted: the storm opens on a gold star, its light comes down on the spark, the spark takes it and blazes. */
function paintWin(c: Ctx, x: number, y: number, p: number, beat: number, still: boolean): void {
  const star = 73;
  const open = span(p, 0.02, 0.12);
  const hit = span(p, 0.27, 0.33);
  const wave = span(p, 0.42, 0.79);
  const settle = easeInOut(span(p, 0.6, 0.84));
  paintHalo(c, x, y, 166, span(p, 0, 0.06) * (1 - 0.35 * pulse(p, 0.42, 0.5, 0.66, 0.8)) * lerp(1, 0.75, settle));

  c.save();
  additive(c, true);
  // The searching beams: they close on the spark as the star falls; the outer two come again with the wave.
  const search = lerp(0.5, 1, span(p, 0.1, 0.2)) * open * (1 - span(p, 0.22, 0.31));
  const edge = Math.max(search, pulse(p, 0.45, 0.5, 0.6, 0.73));
  if (edge > 0) {
    const close = easeInOut(span(p, 0.1, 0.31));
    for (let k = 0; k < 7; k++) {
      const off = (k - 3) / 3;
      const outer = Math.abs(off) === 1;
      const a = outer ? edge : search;
      if (a <= 0.01) continue;
      const foot = (p > 0.4 ? 132 : lerp(132, 74, close)) * off;
      const half = outer ? 10.5 : 5.5 + 3 * hash(k, 47);
      c.fillStyle = linear(c, 0, star, 0, y + 136, [[0, rgba([255, 206, 130], 0.32 * a)], [0.6, rgba([226, 172, 100], 0.34 * a)], [1, rgba([226, 172, 100], 0.32 * a)]]);
      polygon(c, [[x + off * 9 - 1.2, star], [x + off * 9 + 1.2, star], [x + foot + half, y + 136], [x + foot - half, y + 136]]);
      c.fill();
    }
  }
  // The column of light down on the spark: paired leaves round a fine dark seam, paler ones outside them.
  const col = Math.max(easeOut(hit), lerp(0.24, 0.52, span(p, 0.1, 0.2)) * open) * (0.95 + (still ? 0 : 0.05 * Math.sin(beat * 0.5)));
  if (col > 0) {
    const foot = y + 36;
    const lit = lerp(1.35, 1, settle);
    for (const [top, base, a] of [[36, 100, 0.07], [23, 70, 0.13], [14.5, 47, 0.2]] as const) {
      c.fillStyle = linear(c, 0, star, 0, foot, [[0, rgba([255, 200, 116], a * 1.7 * lit * col)], [0.3, rgba([255, 190, 104], a * 1.2 * lit * col)], [0.72, rgba([255, 188, 104], a * 1.05 * lit * col)], [0.9, rgba([255, 200, 104], a * 1.2 * lit * col)], [1, rgba([255, 200, 104], 0)]]);
      polygon(c, [[x - top, star], [x + top, star], [x + base, foot], [x - base, foot]]);
      c.fill();
    }
    for (const dir of [-1, 1]) {
      c.fillStyle = linear(c, 0, star, 0, foot, [[0, rgba([255, 226, 156], 0.44 * lit * col)], [0.3, rgba([255, 204, 118], 0.25 * lit * col)], [0.72, rgba([255, 200, 112], 0.18 * lit * col)], [1, rgba([255, 206, 112], 0.26 * lit * col)]]);
      polygon(c, [[x + dir * 0.7, star], [x + dir * 7, star], [x + dir * 21, foot], [x + dir * 0.7, foot]]);
      c.fill();
    }
    // The glints it passes, one of them under the spark.
    for (let j = 0; j < 8; j++) {
      const yy = star + 49 + j * 61.3;
      if (yy > y + 100) break;
      if (Math.abs(yy - y) < 40) continue;
      if (hit <= 0) continue;
      glow(c, x, yy, 13, [255, 214, 120], 0.34 * col);
      c.fillStyle = linear(c, x - 38, 0, x + 38, 0, [[0, rgba(CREAM, 0)], [0.3, rgba([255, 214, 130], 0.24 * col)], [0.5, rgba([255, 236, 176], 0.6 * col)], [0.7, rgba([255, 214, 130], 0.24 * col)], [1, rgba(CREAM, 0)]]);
      c.fillRect(x - 38, yy - 1.1, 76, 2.2);
    }
  }
  // Rungs of light running out below it: at their brightest as the wave goes over, faint when it has settled.
  const rungs = Math.max(open * 0.22, col * lerp(0.42, 0.34, settle)) + 0.62 * pulse(p, 0.42, 0.52, 0.66, 0.84);
  if (rungs > 0) {
    for (let j = 0; j < 40; j++) {
      const yy = y + 46 + j * 14.7;
      if (yy > H) break;
      const half = 8 + j * 3.4 + Math.min(34, 10 + j * 5) * hash(j, 41);
      const a = clamp01((0.62 + 0.38 * hash(j, 43)) * rungs * Math.max(0.55, 1 - j * 0.02));
      c.fillStyle = linear(c, x - half, 0, x + half, 0, [[0, rgba([214, 172, 96], 0.15 * a)], [0.12, rgba([226, 190, 118], a)], [0.88, rgba([226, 190, 118], a)], [1, rgba([214, 172, 96], 0.15 * a)]]);
      c.fillRect(x - half, yy - 0.8, half * 2, 1.6);
    }
  }
  c.restore();

  // The star over it, and the one that falls.
  const shine = easeOut(open);
  if (shine > 0) {
    drawStar(c, x, star, shine, shine);
    const down = pulse(p, 0.07, 0.11, 0.28, 0.32);
    if (down > 0) {
      const fy = lerp(star + 24, y - 14, span(p, 0.08, 0.3) ** 1.35);
      c.fillStyle = linear(c, x - 66, 0, x + 66, 0, [[0, rgba(CREAM, 0)], [0.3, rgba(CREAM, 0.7 * down)], [0.7, rgba(CREAM, 0.7 * down)], [1, rgba(CREAM, 0)]]);
      c.fillRect(x - 66, fy - 1.2, 132, 2.4);
      drawStar(c, x, fy, down, 0);
    }
  }

  // The spark: takes the light and blazes, then stands full of it, pale and crackling.
  const blaze = easeOut(hit);
  if (blaze < 1) drawSpark(c, x, y, beat, still, 1);
  if (blaze > 0) {
    const flash = 1 - span(p, 0.44, 0.72);
    additive(c, true);
    glow(c, x, y, 140, [160, 134, 78], (0.62 + 0.3 * flash) * blaze);
    glow(c, x, y, 92, [255, 186, 70], lerp(0.5, 0.8, flash) * blaze);
    glow(c, x, y, 60, [255, 214, 100], lerp(0.7, 0.95, flash) * blaze);
    additive(c, false);
    glow(c, x, y, 52, [255, 250, 206], blaze);
    // The long blade across it, soft-edged, and the short bright arms that taper off the bloom.
    for (const [r, h, rgb, a] of [[160, 13, [255, 232, 190], 0.3], [150, 5, [255, 246, 224], 0.75], [88, 24, [255, 226, 130], 0.9], [74, 12, [255, 255, 240], 1]] as const) drawBlade(c, x, y, r, h, rgb, a * blaze);
    c.save();
    c.translate(x, y);
    c.rotate(-Math.PI / 2);
    for (const [r, h, rgb, a] of [[104, 10, [255, 236, 180], 0.55], [76, 18, [255, 232, 140], 0.95]] as const) drawBlade(c, 0, 0, r, h, rgb, a * blaze);
    c.restore();
    drawBloom(c, x, y, lerp(33, 38, flash), beat, still, blaze);
    if (flash > 0) {
      additive(c, true);
      glow(c, x, y, 104, [255, 190, 84], 0.8 * flash * blaze);
      // The blow itself: a ragged white-gold burst, its points longest while it lands.
      const land = pulse(p, 0.28, 0.35, 0.4, 0.56);
      if (land > 0) {
        for (let j = 0; j < 40; j++) {
          const ang = (j + hash(j, 401)) * (TAU / 40);
          const far = lerp(34, 48 + 58 * hash(j, 403) ** 1.6, land);
          const wide = 0.05 + 0.05 * hash(j, 405);
          c.fillStyle = rgba(j % 3 ? [255, 226, 130] : [255, 250, 206], 0.75 * land);
          polygon(c, [[x + Math.cos(ang - wide) * 26, y + Math.sin(ang - wide) * 26], [x + Math.cos(ang) * far, y + Math.sin(ang) * far], [x + Math.cos(ang + wide) * 26, y + Math.sin(ang + wide) * 26]]);
          c.fill();
        }
      }
      glow(c, x, y, 66, [255, 240, 190], flash * blaze);
      glow(c, x, y, 46, [255, 255, 255], flash * blaze);
      additive(c, false);
    }
    c.globalAlpha = Math.max(settle, 1 - flash) * blaze;
    paintPointers(c, x, y, 26);
    c.globalAlpha = Math.max(settle, 1 - flash) * blaze;
    glow(c, x, y, 13, [255, 255, 255], 1);
    c.strokeStyle = "#FFB93C";
    c.lineWidth = 3;
    c.beginPath();
    c.arc(x, y, STORM_SPARK_R - 1.5, 0, TAU);
    c.stroke();
    c.globalAlpha = 1;
  }
  // The burst, then the charge running out over the arena.
  roundAbout(c, x, y, () => paintWinWave(c, x, y, p, wave, beat));
}
function paintWinWave(c: Ctx, x: number, y: number, p: number, wave: number, beat: number): void {
  // Splinters of light off the blow: long and straight, each its own way and length, running out and gone.
  const burst = span(p, 0.3, 0.6);
  if (burst > 0 && burst < 1) {
    c.save();
    c.lineCap = "butt";
    for (let j = 0; j < 62; j++) {
      // They fly in loose sheaves, thickest along the blade across it.
      const ang = (Math.floor(hash(j, 60) * 17) + 0.5 * hash(j, 61)) * (TAU / 17);
      const speed = 0.35 + 0.65 * hash(j, 63);
      const head = 26 + 214 * speed * easeOut(burst * 1.15);
      const len = Math.min(head - 18, (12 + 62 * hash(j, 65)) * (1 - burst * 0.45));
      c.globalAlpha = clamp01((1 - burst) * 2.6) * (0.5 + 0.5 * hash(j, 67));
      c.strokeStyle = j % 4 ? "#FFE9A8" : "#FFFDEA";
      c.lineWidth = 0.8 + 1.1 * hash(j, 69);
      c.beginPath();
      c.moveTo(x + Math.cos(ang) * (head - len), y + Math.sin(ang) * (head - len));
      c.lineTo(x + Math.cos(ang) * head, y + Math.sin(ang) * head);
      c.stroke();
    }
    c.restore();
  }
  shards(c, x, y, 26, 280, span(p, 0.4, 0.86), 517, ["#FFD98A", "#E8B65A"], 0.8, 60);
  if (wave > 0 && wave < 1) {
    const a = pulse(wave, 0, 0.06, 0.7, 1);
    for (let j = 0; j < 2; j++) {
      const r = j ? 46 + 236 * wave : 26 + 250 * Math.max(0, wave - 0.1);
      const seen = j ? a * span(wave, 0.03, 0.1) : a * span(wave, 0.16, 0.24);
      if (seen <= 0) continue;
      // Lying down: wide, and half as deep, rising as it runs out.
      const deep = lerp(0.45, 0.62, wave);
      trace(c, ringPath(x, y, r, 5.5, 90 + j * 7 + Math.floor(beat / 4) * 3, 0, TAU, 9).map(([px, py]) => [px, y + (py - y) * deep] as [number, number]));
      strokeLight(c, GOLD, "#FFFBEA", j ? 2.2 : 1.9, seen, 6);
    }
    for (let j = 0; j < 4; j++) {
      const side = j % 2 ? 1 : -1;
      const up = j < 2;
      const k = easeOut(span(wave, 0.14, 0.5));
      trace(c, boltPath(x + side * 96 * k, y + (up ? -62 : 80) * k, x + side * 178 * k, y + (up ? -144 : 118) * k, 18, 130 + j + Math.floor(beat / 5)));
      strokeLight(c, GOLD, "#FFFBEA", 1.9, a * span(wave, 0.14, 0.24), 5);
    }
  }
}
/** The spark full of light: a jagged pale disc, its rim burning yellow, its own arcs still running in it. */
function drawBloom(c: Ctx, x: number, y: number, r: number, beat: number, still: boolean, a: number): void {
  c.save();
  c.globalAlpha *= a;
  const f = still ? 0 : Math.floor(beat / 5) % 4;
  drawSprite(c, `storm-bloom4:${f}`, x - r - 9, y - r - 9, r * 2 + 18, r * 2 + 18, (g) => {
    g.translate(r + 9, r + 9);
    const n = 92;
    const rim: [number, number][] = [];
    for (let j = 0; j < n; j++) {
      const at = r * (0.84 + 0.24 * hash(Math.floor(j / 5), 303 + f) + (j % 2 ? -0.09 : 0.1) * hash(j, 305 + f));
      const ang = (j / n) * TAU;
      rim.push([Math.cos(ang) * at, Math.sin(ang) * at]);
    }
    trace(g, rim);
    g.closePath();
    g.lineJoin = "round";
    for (const [w, col] of [[8, "rgba(255,232,140,0.45)"], [3.6, "rgba(255,253,214,1)"]] as const) {
      g.strokeStyle = col;
      g.lineWidth = w;
      g.stroke();
    }
    g.fillStyle = "#E4F1F3";
    g.fill();
    g.save();
    g.clip();
    for (let j = 0; j < 16; j++) {
      const ang = hash(j, 311 + f) * TAU;
      const at = r * (0.35 + 0.6 * hash(j, 313 + f));
      glow(g, Math.cos(ang) * at, Math.sin(ang) * at, r * 0.36, j % 3 ? [226, 240, 170] : [206, 232, 250], 0.8);
    }
    g.lineCap = "round";
    for (let j = 0; j < 4; j++) {
      const ang = (j / 4) * TAU + 0.5 + f * 0.6;
      trace(g, ringPath(0, 0, r * 0.62, 2.2, 230 + j + f * 9, ang, ang + 0.95, 5));
      g.strokeStyle = "#FFFFFF";
      g.lineWidth = 2.8;
      g.stroke();
      trace(g, ringPath(0, 0, r * 0.46, 2.4, 260 + j + f * 9, ang + 1.05, ang + 1.4, 6));
      g.strokeStyle = "#6FE0F0";
      g.lineWidth = 1.7;
      g.stroke();
    }
    g.restore();
  });
  c.restore();
}

/** The threat that ended it, running on through the finish on the sim's own path and ending as its faint trace. */
function paintKiller(c: Ctx, killer: { th: StormThreat; i: number } | null, s: StormState, x: number, y: number, p: number, beat: number, still: boolean): void {
  if (!killer) return;
  const { th, i } = killer;
  const cause = stormThreatCause(th);
  const on = 1 - span(p, 0.42, 0.56);
  const trace_ = 0.34 * span(p, 0.4, 0.55);
  const vt = s.endTick + (p * STORM_FINISH_LOSS_MS) / (1000 / 60);
  if (cause === "column" || cause === "row") {
    for (let n = 0; n < STORM_LANE_COUNT; n++) {
      if (!(th.w & (1 << n))) continue;
      const b = laneOf(cause === "row", n);
      const mine = Math.abs((cause === "row" ? y : x) - b.at) <= b.w / 2 + STORM_SPARK_R;
      const fade = on * (mine ? 1 : 1 - span(p, 0.1, 0.24));
      if (fade > 0) drawLiveBand(c, b, i + n * 3, still ? 0 : beat, fade, 12);
      if (mine && trace_ > 0) {
        inBand(c, b, () => {
          c.fillStyle = rgba([190, 30, 56], trace_ * 0.35);
          c.fillRect(0, -b.w / 2, b.len, b.w);
          c.fillStyle = rgba([226, 52, 80], trace_ * 1.6);
          c.fillRect(0, -b.w / 2, b.len, 1.4);
          c.fillRect(0, b.w / 2 - 1.4, b.len, 1.4);
        });
      }
    }
  } else if (cause === "lightning") {
    if (on > 0) drawLiveBand(c, columnOf(th), i, still ? 0 : beat, on * (1 - 0.45 * span(p, 0.16, 0.3)));
    const a = on > 0 ? pulse(p, 0, 0.03, 0.36, 0.5) : 0;
    for (let j = 0; j < 3; j++) {
      const pts = boltPath(x + (j - 1) * 40, 0, x + (j - 1) * 5, y - 6, 46, 601 + j + Math.floor(beat / 4) * 3);
      if (a > 0) {
        trace(c, pts);
        strokeLight(c, PINK, "#FFFFFF", j === 1 ? 3 : 2, a, 6);
      }
    }
    if (trace_ > 0) {
      trace(c, boltPath(x + 4, 0, x, y - 44, 44, 640));
      const left = trace_ * (1 - 0.6 * span(p, 0.62, 0.95));
      strokeLight(c, RED, rgba([226, 60, 92], 0.95), 2.2, left * 2, 4);
    }
  } else if (cause === "projectile") {
    const angle = Math.atan2(th.vy, th.vx);
    const a = 1 - span(p, 0.12, 0.26);
    if (a > 0) {
      const back = 108 * (1 - span(p, 0, 0.05) * 0.35);
      c.strokeStyle = linear(c, x, y, x - Math.cos(angle) * back, y - Math.sin(angle) * back, [[0, rgba([255, 120, 150], a)], [1, rgba(RED, 0)]]);
      c.lineWidth = 6;
      c.lineCap = "round";
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x - Math.cos(angle) * back, y - Math.sin(angle) * back);
      c.stroke();
    }
  } else if (cause === "ring") {
    // It goes on closing, to its pocket and out.
    const rad = Math.max(16, stormThreatAt(th, vt).rad / 256 - 70 * easeIn(span(p, 0.3, 0.7)));
    paintTripleRing(c, th.x / 256, th.y / 256, rad, lerp(1, 0.45, span(p, 0.5, 0.8)));
  } else if (cause === "shockwave") {
    // It runs on past its reach and off the arena.
    const rad = stormThreatAt(th, s.endTick).rad / 256 + ((p * STORM_FINISH_LOSS_MS) / 1000) * 170;
    const a = 1 - span(p, 0.6, 0.82);
    if (a > 0) paintShockRing(c, th.x / 256, th.y / 256, rad, beat, a);
    // Where it broke from, one last flash.
    const heart = pulse(p, 0, 0.03, 0.12, 0.26);
    flare(c, th.x / 256, th.y / 256, 46, 32, 3, "#FF6E96", 0.9 * heart);
    flare(c, th.x / 256, th.y / 256, 16, 15, 2.6, "#FFFFFF", heart);
  } else if (th.k === STORM_WALL || th.k === STORM_SWEEP) {
    const a = 1 - span(p, 0.62, 0.8);
    if (a > 0) {
      c.save();
      c.globalAlpha *= a;
      drawWall(c, th, Math.max(th.go, vt), still);
      c.restore();
    }
  }
}

/** The crackle each cause throws off as the spark breaks. */
function paintLossArcs(c: Ctx, cause: StormCause | null, x: number, y: number, p: number, beat: number): void {
  const a = pulse(p, 0.12, 0.17, 0.46, 0.62);
  if (a <= 0) return;
  const run = span(p, 0.14, 0.62);
  const seed = 700 + Math.floor(beat / 4) * 3;
  const arc = (x0: number, y0: number, x1: number, y1: number, id: number, width = 2.2) => {
    const l = Math.max(1, Math.hypot(x1 - x0, y1 - y0));
    const n = Math.max(2, Math.round(l / 17));
    const [dx, dy] = [(x1 - x0) / l, (y1 - y0) / l];
    const pts: [number, number][] = [];
    for (let i = 0; i <= n; i++) {
      const off = (hash(seed + id, i) * 2 - 1) * 9 + (hash(seed + id + 40, i >> 1) * 2 - 1) * 7;
      const at = (i / n) * l + (i % n ? (hash(seed + id + 80, i) - 0.5) * 10 : 0);
      pts.push([x0 + dx * at - dy * off, y0 + dy * at + dx * off]);
    }
    trace(c, pts);
    strokeLight(c, PINK, "#FFD9E4", width, a, 5);
    // Hair forks off it, each a hard zigzag.
    c.strokeStyle = rgba([255, 70, 110], 0.75 * a);
    c.lineWidth = 0.9;
    c.beginPath();
    for (let j = 0; j < 3; j++) {
      const from = pts[1 + Math.floor(hash(seed + id, 60 + j) * (n - 1))]!;
      const out = (j % 2 ? 1 : -1) * (12 + 14 * hash(seed + id, 70 + j));
      c.moveTo(from[0], from[1]);
      c.lineTo(from[0] + dx * 12 - dy * out * 0.4, from[1] + dy * 12 + dx * out * 0.4);
      c.lineTo(from[0] + dx * 7 - dy * out * 0.7, from[1] + dy * 7 + dx * out * 0.7);
      c.lineTo(from[0] + dx * 19 - dy * out * 1.3, from[1] + dy * 19 + dx * out * 1.3);
    }
    c.stroke();
  };
  if (cause === "row") {
    for (const d of [-1, 1]) arc(x + d * lerp(14, 230, run), y - 112, x + d * lerp(14, 230, run), y + 112, d + 2);
  } else if (cause === "column") {
    for (const d of [-1, 1]) arc(x - 112, y + d * lerp(14, 400, run), x + 112, y + d * lerp(14, 400, run), d + 2);
  } else if (cause === "projectile") {
    for (const d of [-1, 0, 1]) arc(x + d * 14, y + 26, x + d * 108, y + 60 + 148 * run, d + 5, 2.6);
  } else if (cause === "lightning") {
    for (let j = 0; j < 6; j++) {
      const ang = (j / 6) * TAU + 0.5;
      arc(x + Math.cos(ang) * 30, y + Math.sin(ang) * 30, x + Math.cos(ang) * (60 + 110 * run), y + Math.sin(ang) * (60 + 70 * run), j + 9, 1.4);
    }
  } else if (cause === "ring") arc(x, y - 30, x - 4, y - 100, 3, 1.8);
}

/** Struck down: the blow lands, the gold ring breaks and rolls out, and what is left of it settles where the spark was. */
function paintLoss(c: Ctx, s: StormState, killer: { th: StormThreat; i: number } | null, x: number, y: number, p: number, beat: number, still: boolean): void {
  if (!still && s.tick >= 2.7 * STORM_THREE_TICKS) p -= 0.08 * Math.sin(Math.PI * p);
  const cause = killer ? stormThreatCause(killer.th) : null;
  paintKiller(c, killer, s, x, y, p, beat, still);
  const broken = span(p, 0.05, 0.12);
  if (broken < 1) drawSpark(c, x, y, beat, still, 1 - broken);
  paintLossArcs(c, cause, x, y, p, beat);
  roundAbout(c, x, y, () => paintBreak(c, x, y, p));
}
/** Struck out of a storm that goes on (stormRev 3): the same break, clearing the arena as the storm carries on. */
function paintOut(c: Ctx, s: StormState, x: number, y: number, p: number, beat: number): void {
  c.save();
  c.globalAlpha *= 1 - span(p, 0.5, 0.8);
  const broken = span(p, 0.05, 0.12);
  if (broken < 1) drawSpark(c, x, y, beat, false, 1 - broken);
  const by = struckBy(s, s.out!);
  paintLossArcs(c, by ? stormThreatCause(by.th) : null, x, y, p, beat);
  roundAbout(c, x, y, () => paintBreak(c, x, y, p));
  c.restore();
}
/** The blow and what the ring breaks into. */
function paintBreak(c: Ctx, x: number, y: number, p: number): void {
  const blow = pulse(p, 0, 0.04, 0.12, 0.25);
  if (blow > 0) {
    // White hot as it lands, then violet-pink as it dies, stood on end where the blow came through.
    const cool = span(p, 0.07, 0.14);
    glow(c, x, y, 90, RED, 0.6 * blow);
    additive(c, true);
    c.save();
    c.translate(x, y);
    c.rotate(-Math.PI / 2);
    drawBlade(c, 0, 0, 96, 40, [255, 70, 130], 0.9 * blow);
    drawBlade(c, 0, 0, 66, 34, [255, 150, 226], blow);
    c.restore();
    glow(c, x, y, 44, [255, 232, 214], blow * (1 - cool));
    additive(c, false);
    glow(c, x, y, 30, [255, 255, 255], blow * (1 - 0.8 * cool));
    glow(c, x, y, 13, [255, 236, 255], blow);
    c.fillStyle = linear(c, x - 130, 0, x + 130, 0, [[0, rgba(RED, 0)], [0.5, rgba([255, 90, 120], 0.9 * blow)], [1, rgba(RED, 0)]]);
    c.fillRect(x - 130, y - 1.2, 260, 2.4);
  }
  shards(c, x, y, 66, 210, span(p, 0.03, 0.56), 811, ["#FFF0B4", "#FFDD84", "#F2CC70"], 1.35, 50);
  shards(c, x, y, 44, 130, span(p, 0.03, 0.42), 853, ["#FFF6CE", "#FFE69C"], 1.1, 30);
  shards(c, x, y, 26, 150, span(p, 0.12, 0.6), 823, ["#FF3F68", "#FF7C98"], 1);
  shards(c, x, y, 16, 240, span(p, 0.26, 0.86), 829, ["#C23150", "#8E2440"], 0.8, 120);

  // Two broken rings roll out; a third, small one, stays.
  const roll = span(p, 0.15, 0.78);
  if (roll > 0 && roll < 1) {
    const a = pulse(roll, 0, 0.08, 0.6, 1);
    for (const [r0, r1, from, to, w, dim] of [[60, 140, -2.86, 0.86, 2.4, 1], [90, 176, 2.0, 5.6, 1.6, 0.42], [48, 90, 1.95, 5.35, 2, 0.8 * (1 - span(roll, 0.25, 0.5))]] as const) {
      const r = lerp(r0, r1, easeOut(roll));
      c.strokeStyle = rgba([240, 208, 130], a * dim);
      c.lineWidth = w;
      c.lineCap = "round";
      c.beginPath();
      c.arc(x, y, r, from, to);
      c.stroke();
    }
    // The cracks it leaves.
    const crack = pulse(p, 0.42, 0.52, 0.66, 0.82);
    for (let j = 0; j < 6 && crack > 0; j++) {
      const ang = (j / 6) * TAU;
      trace(c, boltPath(x + Math.cos(ang) * 54, y + Math.sin(ang) * 54, x + Math.cos(ang) * 128, y + Math.sin(ang) * 128, 9, 860 + j, 5));
      strokeLight(c, GOLD, "rgba(255,228,150,0.95)", 1.2, crack * 0.85, 3);
    }
  }
  const left = span(p, 0.2, 0.36);
  if (left > 0) {
    const swell = pulse(p, 0.34, 0.52, 0.68, 0.9);
    const r = lerp(40, 59, easeInOut(swell));
    glow(c, x, y, r + 26, [150, 128, 70], 0.3 * left);
    for (const [a0, a1] of [[-2.92, -0.65], [0.26, 2.4]] as const) {
      c.lineCap = "round";
      c.strokeStyle = rgba(GOLD, 0.22 * left);
      c.lineWidth = 8;
      c.beginPath();
      c.arc(x, y, r, a0, a1);
      c.stroke();
      c.strokeStyle = rgba([255, 241, 184], left);
      c.lineWidth = 3.2;
      c.stroke();
    }
  }
}

/* ============================== The run's picture ============================== */

/** The plain the reveal's picture of a run lies on: the field, still. */
export function paintStormField(c: Ctx): void {
  paintField(c, 0, W, 0, H);
  paintRain(c, 0, W, H, 0.4, 0.6);
}
/** A gold cell on that picture: taken, or missed as its faint outline. */
export function paintStormCellMark(c: Ctx, x: number, y: number, taken: boolean): void {
  if (taken) {
    drawCell(c, x, y, 1, 1);
    return;
  }
  c.save();
  c.translate(x, y);
  paintHex(c, STORM_CELL_R);
  c.strokeStyle = "rgba(242,199,92,0.6)";
  c.lineWidth = 2;
  dash(c, [4, 3]);
  c.stroke();
  dash(c, []);
  c.restore();
}
