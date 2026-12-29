/**
 * The Storm's art (stormRev 1 and 2; docs/arcade-standard/storm.md), built to Joe's signed gallery round
 * (docs/mockups/joulz-games-gallery/storm/, 18 Dec 2026). Display only: drawn from the state alone (scenery, flicker,
 * rain and sparks from a hash of the tick or an index, never Math.random), so a still or a replay draws the same frame.
 * Never imported by the sim or the server replay.
 *
 * The bounds rule: every threat is drawn on exactly the shape it collides with (stormClear): a lane pattern's lit lanes
 * on their bands (stormLaneBand), a bolt on its strip, an orange spark at its radius, a ring's and a closing ring's band
 * at its radius and thickness, a wall's and a sweep's two bars; glows are soft light outside them. The spark is drawn at
 * its collision radius (a gold rim ending at 9 px), a gold cell inside its pickup circle.
 *
 * The look: a storm front over the top band (violet cloud lobes, sheet lightning, a warm rim) that warms to red by
 * STORM 5; a wet slate plain (slabs on the six column lanes, puddles, gold circuit runs on the seams with current,
 * rising motes, rain, the spark's light on the ground). The scenery never takes a threat's look and is drawn under
 * every threat; while a lane pattern or a closing ring is on, a veil dims the plain. A slim HUD on the front: hits left
 * as gold bolts, the seconds survived big, the storm's stage as a chip with five pips. Small juice words only (CLOSE +4,
 * +2 GOLD, SAFE). The finishes (outlasted, struck down) play in the world on the presentation clock while the stage holds
 * the submit (stormEndHoldMs), then the RUN BANKED card.
 */
import { withArcadeFx, type ArcadeFxSpec } from "./arcadeFx.renderer";
import type { ArcadeGame, ArcadeInputEvent, CanvasSize } from "./engine";
import type { Level } from "@/lib/levels/levels";
import { reducedMotion } from "./art.renderer";
import { artCanvas, artContext, type ArtCanvas } from "./cache.renderer";
import { courseGhostsNow, drawGhostTag, RECORDED_GHOST_COLOUR } from "./courseGhosts.renderer";
import { finishPlaqueAge } from "./finishPlaque.renderer";
import type { ArenaSceneView } from "./arenaScene.renderer";
import { arcadeCanvasRatio, arcadeReducedEffects } from "@/lib/fx/lowEnd";
import {
  stormGameFor, stormClear, stormLive, stormScore, stormStage, stormSurvived, stormThreatAt, stormThreeOf, stormWindowFrom, STORM_BOLT, STORM_CELL_R, stormCellsDealt,
  STORM_CLOSE_EACH, STORM_DODGE_TICKS, STORM_GHOST_OUT, STORM_REV, STORM_REV_SURVIVAL, STORM_REV_THREE, STORM_THREE_STORMS, STORM_F_SPENT, STORM_H, STORM_ORB, STORM_ORB_R, STORM_RING, STORM_RING_TH, STORM_RISE_TICKS, STORM_RUN_TICKS,
  STORM_SPARK_R, STORM_TOP, STORM_W, STORM_WALL_TH, STORM_WALL_Y0, STORM_CLOSE, STORM_LANES, STORM_LANE_COUNT, STORM_SWEEP, stormLaneBand, type StormState,
  type StormRev, type StormThreat,
} from "./storm";
import { drawStorm2, paintStormCellMark, paintStormField, storm2Scene, STORM_FINISH_LOSS_MS, STORM_FINISH_WIN_MS } from "./storm2.renderer";

export const STORM_WORLD_W = STORM_W;
export const STORM_WORLD_H = STORM_H;
export const STORM_BG = "#07070A";

const W = STORM_W;
const H = STORM_H;
const TOP = STORM_TOP;
const GOLD = "#F2C75C";
const GOLD_PALE = "#FFF3CF";
const CYAN = "#4FE3FF";
const RED = "#FF4D5E";
/** The loss's edge and frame (the gallery's red). */
const LOSS_RED = "#FF5A6E";
const ORANGE = "#FF7A3C";
const WHITE = "#FFFFFF";
const INK = "#EEF2FF";
const INK_2 = "#B5C6DD";
const LINE = "#223058";
const FONT = "Archivo, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";
const TAU = Math.PI * 2;

/** The win's moment, then its payoff, then RUN BANKED (ms after the run ended); the stage holds the submit to the end. */
export const STORM_WIN_CARD_MS = 1500;
export const STORM_LOSS_CARD_MS = 1200;
const STORM_CARD_READ_MS = 1500;
export const STORM_WIN_HOLD_MS = STORM_WIN_CARD_MS + STORM_CARD_READ_MS;
export const STORM_LOSS_HOLD_MS = STORM_LOSS_CARD_MS + STORM_CARD_READ_MS;
/** How long the stage holds an ended run's submit while its finish plays (display only). */
export function stormEndHoldMs(s: StormState): number {
  if (s.rev >= STORM_REV_SURVIVAL) return s.ended === 1 ? STORM_FINISH_WIN_MS : s.ended === 2 ? STORM_FINISH_LOSS_MS : 0;
  return s.ended === 1 ? STORM_WIN_HOLD_MS : s.ended === 2 ? STORM_LOSS_HOLD_MS : 0;
}

const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
const clamp01 = (v: number) => clamp(v, 0, 1);
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const ease = (v: number) => 1 - (1 - clamp01(v)) ** 3;

/** A stable 0…1 hash of two integers (the gallery's, so the scenery is laid out as signed). */
function hash(a: number, b: number): number {
  let h = (Math.round(a) * 374761393 + Math.round(b) * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

type Ctx = CanvasRenderingContext2D;
type Stops = readonly (readonly [number, string])[];
/** Gradients, or the first stop's colour where a context has none (Node checks' stand-ins). */
function linear(c: Ctx, x0: number, y0: number, x1: number, y1: number, stops: Stops): string | CanvasGradient {
  if (typeof c.createLinearGradient !== "function") return stops[0]![1];
  const g = c.createLinearGradient(x0, y0, x1, y1);
  for (const [at, col] of stops) g.addColorStop(at, col);
  return g;
}
function radial(c: Ctx, x: number, y: number, r0: number, r1: number, stops: Stops, fx = x, fy = y): string | CanvasGradient {
  if (typeof c.createRadialGradient !== "function") return stops[0]![1];
  const g = c.createRadialGradient(fx, fy, r0, x, y, r1);
  for (const [at, col] of stops) g.addColorStop(at, col);
  return g;
}
function glowOn(c: Ctx, colour: string, blur: number, low: boolean): void {
  if (low) return;
  c.shadowColor = colour;
  c.shadowBlur = blur;
}
function glowOff(c: Ctx): void {
  c.shadowBlur = 0;
}
function dash(c: Ctx, d: number[]): void {
  if (typeof c.setLineDash === "function") c.setLineDash(d);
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

/** How warm the storm is at a tick (0 calm violet … 0.95 red at the end of STORM 5). */
function warmAt(tick: number): number {
  return clamp01(tick / STORM_RUN_TICKS) * 0.95;
}
/** The warmth in eight steps (what the cached layers and the scene are keyed by). */
export function stormWarmStep(tick: number): number {
  return Math.round(warmAt(tick) * 7);
}
/** The scene's key: the warmth step while the storm runs, then the finish (the scene repaints for each). */
export function stormSceneKey(s: StormState): number {
  if (s.rev >= STORM_REV_SURVIVAL) return 0;
  return s.ended ? 100 + s.ended : stormWarmStep(s.tick);
}

/* ============================== The scenery ============================== */

const PUDDLES: readonly (readonly [number, number, number, number, number])[] = [
  [70, 250, 34, 15, 0.3], [300, 470, 46, 18, -0.2], [150, 690, 40, 14, 0.15], [330, 160, 24, 10, 0.4], [40, 560, 22, 9, 0],
];
/** Gold circuit runs along the slab seams (seams every 65 px across, 60 px down): each a list of grid points. */
const TRACES: readonly (readonly (readonly [number, number])[])[] = (() => {
  const runs: [number, number][][] = [];
  for (let r = 0; r < 9; r++) {
    let cx = Math.floor(hash(r, 1) * 7);
    let cy = 2 + Math.floor(hash(r, 2) * 11);
    const pts: [number, number][] = [[cx * 65, cy * 60]];
    for (let k = 0; k < 5; k++) {
      if (hash(r, k + 9) < 0.5) cx = clamp(cx + (hash(r, k + 20) < 0.5 ? -1 : 1), 0, 6);
      else cy = clamp(cy + (hash(r, k + 30) < 0.5 ? -1 : 1), 1, 13);
      pts.push([cx * 65, cy * 60]);
    }
    runs.push(pts);
  }
  return runs;
})();

/** The plain's still parts (world px; x0…x1 may run past the world into the scene round it). */
function paintGroundStill(c: Ctx, x0: number, x1: number, y1: number, warm: number): void {
  c.fillStyle = linear(c, 0, 0, 0, H, [
    [0, `rgb(${Math.round(16 + warm * 22)},${Math.round(16 + warm * 4)},${Math.round(30 - warm * 10)})`],
    [0.5, `rgb(${Math.round(11 + warm * 14)},13,${Math.round(24 - warm * 8)})`],
    [1, `rgb(${Math.round(8 + warm * 8)},10,18)`],
  ]);
  c.fillRect(x0, 0, x1 - x0, y1);
  // Slabs: 65 × 60, on the six column lanes and every half row lane (the lanes read before they light).
  const sx0 = Math.floor(x0 / 65) - 1;
  const sx1 = Math.ceil(x1 / 65) + 1;
  for (let i = sx0; i < sx1; i++) {
    for (let j = 1; j * 60 < y1 + 60; j++) {
      const x = i * 65;
      const y = j * 60;
      const v = hash(i + 40, j);
      c.fillStyle = `rgba(${Math.round(150 + warm * 60)},160,${Math.round(210 - warm * 80)},${(0.018 + v * 0.03).toFixed(3)})`;
      c.fillRect(x + 1.5, y + 1.5, 62, 57);
      c.fillStyle = "rgba(255,255,255,0.025)";
      c.fillRect(x + 1.5, y + 1.5, 62, 1);
      c.fillStyle = "rgba(0,0,0,0.35)";
      c.fillRect(x, y, 65, 1.5);
      c.fillRect(x, y, 1.5, 60);
      if (v > 0.82) {
        c.strokeStyle = "rgba(0,0,0,0.4)";
        c.lineWidth = 1;
        c.beginPath();
        c.moveTo(x + 8 + v * 20, y + 6);
        c.lineTo(x + 20 + v * 14, y + 24);
        c.lineTo(x + 14 + v * 30, y + 40);
        c.stroke();
      }
    }
  }
  // Puddles holding the sky's light.
  for (const [px, py, rx, ry, rot] of PUDDLES) {
    if (px + rx < x0 || px - rx > x1) continue;
    c.save();
    c.translate(px, py);
    c.rotate(rot);
    c.fillStyle = radial(c, 0, 0, 1, rx, [
      [0, `rgba(${Math.round(90 + warm * 80)},${Math.round(110 - warm * 30)},${Math.round(170 - warm * 80)},0.22)`],
      [1, "rgba(20,26,48,0.12)"],
    ], -rx * 0.3, -ry * 0.3);
    c.beginPath();
    c.ellipse(0, 0, rx, ry, 0, 0, TAU);
    c.fill();
    c.strokeStyle = "rgba(160,190,255,0.10)";
    c.lineWidth = 1;
    c.stroke();
    c.restore();
  }
  // Circuit runs: thin gold traces with nodes.
  c.strokeStyle = "rgba(242,199,92,0.2)";
  c.lineWidth = 1.2;
  for (const run of TRACES) {
    c.beginPath();
    run.forEach(([x, y], k) => (k ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.stroke();
  }
  c.fillStyle = "rgba(242,199,92,0.38)";
  for (const run of TRACES) {
    for (const [x, y] of [run[0]!, run[run.length - 1]!]) {
      c.beginPath();
      c.arc(x, y, 2.6, 0, TAU);
      c.fill();
    }
  }
}

/** The plain's moving parts: rain rings on the puddles and the current running along each circuit run. */
function paintGroundLive(c: Ctx, t: number, quiet: number): void {
  c.lineWidth = 1;
  for (const [px, py, rx, ry, rot] of PUDDLES) {
    for (let k = 0; k < 2; k++) {
      const ph = (t * 0.9 + hash(px, k) * 3) % 1;
      c.strokeStyle = `rgba(200,220,255,${(0.16 * (1 - ph)).toFixed(3)})`;
      c.save();
      c.translate(px, py);
      c.rotate(rot);
      c.beginPath();
      c.ellipse((hash(py, k) - 0.5) * rx, (hash(px, k + 3) - 0.5) * ry, 2 + ph * 9, 1 + ph * 4, 0, 0, TAU);
      c.stroke();
      c.restore();
    }
  }
  for (let r = 0; r < TRACES.length; r++) {
    const pts = TRACES[r]!;
    const seg = (((t * 0.55 + hash(r, 99)) % 1) * (pts.length - 1));
    const k = Math.min(pts.length - 2, Math.floor(seg));
    const f = seg - k;
    const x = lerp(pts[k]![0], pts[k + 1]![0], f);
    const y = lerp(pts[k]![1], pts[k + 1]![1], f);
    c.fillStyle = radial(c, x, y, 0, 9, [[0, `rgba(255,230,150,${(0.75 * quiet).toFixed(3)})`], [1, "rgba(255,226,140,0)"]]);
    c.fillRect(x - 9, y - 9, 18, 18);
  }
}

/** The circuit lit gold from the spark outward (the win), out to `reach` world px. */
function paintCircuitLit(c: Ctx, sx: number, sy: number, reach: number, lit: number): void {
  if (reach <= 0) return;
  c.save();
  c.beginPath();
  c.arc(sx, sy, reach, 0, TAU);
  c.clip();
  c.strokeStyle = `rgba(255,214,110,${(0.55 * lit).toFixed(3)})`;
  c.lineWidth = 2;
  for (const run of TRACES) {
    c.beginPath();
    run.forEach(([x, y], k) => (k ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.stroke();
  }
  c.fillStyle = `rgba(255,230,160,${(0.8 * lit).toFixed(3)})`;
  for (const run of TRACES) {
    for (const [x, y] of [run[0]!, run[run.length - 1]!]) {
      c.beginPath();
      c.arc(x, y, 2.6, 0, TAU);
      c.fill();
    }
  }
  // The slab seams light faintly too, as the charge runs through the plain.
  c.strokeStyle = `rgba(255,214,110,${(0.12 * lit).toFixed(3)})`;
  c.lineWidth = 1;
  c.beginPath();
  for (let x = 65; x < W; x += 65) {
    c.moveTo(x, TOP);
    c.lineTo(x, H);
  }
  for (let y = 120; y < H; y += 60) {
    c.moveTo(0, y);
    c.lineTo(W, y);
  }
  c.stroke();
  c.restore();
}

/** Cloud shadows drifting over the ground and charge motes rising (all quiet, all under the threats). */
function paintAir(c: Ctx, x0: number, x1: number, y1: number, t: number, quiet: number, warm: number, low: boolean): void {
  if (!low) {
    for (let k = 0; k < 3; k++) {
      const x = ((hash(k, 5) * 500 + t * 9) % 620) - 115;
      const y = ((hash(k, 6) * 700 + t * 14) % 900) - 60;
      const r = 120 + hash(k, 7) * 70;
      c.fillStyle = radial(c, x, y, 10, r, [[0, `rgba(0,0,6,${(0.26 * quiet).toFixed(3)})`], [1, "rgba(0,0,6,0)"]]);
      c.fillRect(x - r, y - r, r * 2, r * 2);
    }
  }
  const n = low ? 14 : 34;
  const span = y1 - TOP;
  for (let k = 0; k < n; k++) {
    const x = x0 + hash(k, 11) * (x1 - x0) + Math.sin(t * 0.8 + k) * 6;
    const y = TOP + ((((hash(k, 12) * span - t * (8 + hash(k, 13) * 10)) % span) + span) % span);
    const tw = 0.5 + 0.5 * Math.sin(t * 3 + k * 1.7);
    c.fillStyle = k % 3 === 0 ? `rgba(79,227,255,${(0.28 * tw * quiet).toFixed(3)})` : `rgba(255,${Math.round(210 - warm * 60)},120,${(0.3 * tw * quiet).toFixed(3)})`;
    c.beginPath();
    c.arc(x, y, 1 + hash(k, 14) * 0.9, 0, TAU);
    c.fill();
  }
}

function paintRain(c: Ctx, x0: number, x1: number, y1: number, t: number, amount: number): void {
  if (amount <= 0) return;
  c.strokeStyle = `rgba(190,205,255,${Math.min(0.16, 0.09 * amount).toFixed(3)})`;
  c.lineWidth = 1;
  c.beginPath();
  const n = Math.round(70 * amount);
  const span = x1 - x0 + 80;
  for (let k = 0; k < n; k++) {
    const x = x0 + ((hash(k, 21) * span + t * 60) % span) - 40;
    const y = ((hash(k, 22) * (y1 + 40) + t * 520) % (y1 + 40)) - 20;
    c.moveTo(x, y);
    c.lineTo(x - 4, y + 15);
  }
  c.stroke();
}

/** The front's cloud lobes (back to front, drifting with t; `part` 0 closed, 1 parted for the win). */
function paintFrontLobes(c: Ctx, x0: number, x1: number, t: number, warm: number, part: number): void {
  c.fillStyle = linear(c, 0, 0, 0, 92, [
    [0, `rgba(${Math.round(20 + warm * 40)},${Math.round(16 + warm * 6)},${Math.round(40 - warm * 18)},${(0.98 - part * 0.6).toFixed(3)})`],
    [0.62, `rgba(${Math.round(26 + warm * 40)},${Math.round(20 + warm * 6)},${Math.round(48 - warm * 18)},${(0.9 - part * 0.6).toFixed(3)})`],
    [1, "rgba(10,10,20,0)"],
  ]);
  c.fillRect(x0, 0, x1 - x0, 92);
  for (let layer = 0; layer < 4; layer++) {
    const n = 8 + layer;
    const span = (x1 - x0) / n;
    for (let k = -1; k < n + 1; k++) {
      let x = x0 + (k + 0.5) * span + ((t * (3 + layer * 2.5) + hash(k, layer) * 40) % span);
      const dir = x < (x0 + x1) / 2 ? -1 : 1;
      x += dir * part * (160 + layer * 40);
      const y = 6 + layer * 16 + hash(k, layer + 7) * 12;
      const r = 26 + hash(k, layer + 3) * 20 + (3 - layer) * 4;
      const R = 30 + layer * 9 + warm * 46;
      const G = 26 + layer * 6 - warm * 4;
      const B = 58 + layer * 10 - warm * 26;
      const a = 0.95 - part * 0.55;
      c.fillStyle = radial(c, x, y + r * 0.1, 1, r, [
        [0, `rgba(${Math.round(R + 62)},${Math.round(G + 50)},${Math.round(B + 70)},${a.toFixed(3)})`],
        [0.28, `rgba(${Math.round(R + 14)},${Math.round(G + 8)},${Math.round(B + 18)},${a.toFixed(3)})`],
        [0.75, `rgba(${Math.round(R * 0.7)},${Math.round(G * 0.7)},${Math.round(B * 0.75)},${(0.9 - part * 0.55).toFixed(3)})`],
        [1, `rgba(${Math.round(R * 0.3)},${Math.round(G * 0.3)},${Math.round(B * 0.4)},0)`],
      ], x - r * 0.15, y - r * 0.55);
      c.beginPath();
      c.arc(x, y, r, 0, TAU);
      c.fill();
    }
  }
}

/** The front's live light: forks and sheet lightning inside it (never in the arena), and its warm rim. */
function paintFrontLight(c: Ctx, x0: number, x1: number, t: number, warm: number, part: number, flash: number | null, still: boolean): void {
  if (!still) {
    for (let f = 0; f < 2; f++) {
      const cyc = 2.3 + f * 1.4;
      const ph = (t + f * 0.9) % cyc;
      if (ph > 0.12) continue;
      const fx = x0 + hash(Math.floor((t + f * 0.9) / cyc), f + 40) * (x1 - x0);
      c.strokeStyle = `rgba(230,220,255,${(0.9 * (1 - ph / 0.12)).toFixed(3)})`;
      c.lineWidth = 1.4;
      c.beginPath();
      c.moveTo(fx, 4);
      let fy = 4;
      let xx = fx;
      for (let s2 = 0; s2 < 5; s2++) {
        xx += (hash(f, s2 + Math.floor(t)) - 0.5) * 22;
        fy += 9;
        c.lineTo(xx, fy);
      }
      c.stroke();
    }
  }
  const fl = flash != null ? flash : still ? 0 : t % 3.7 < 0.16 ? 1 - (t % 3.7) / 0.16 : 0;
  if (fl > 0) {
    const fx = x0 + hash(Math.floor(t / 3.7), 1) * (x1 - x0);
    c.fillStyle = radial(c, fx, 30, 4, 130, [[0, `rgba(200,190,255,${(0.42 * fl).toFixed(3)})`], [1, "rgba(200,190,255,0)"]]);
    c.fillRect(fx - 130, 0, 260, 90);
  }
  c.fillStyle = `rgba(242,${Math.round(150 + (1 - warm) * 49)},${Math.round(92 - warm * 30)},${Math.max(0, 0.16 - part * 0.1).toFixed(3)})`;
  c.fillRect(x0, 64, x1 - x0, 1.5);
}

/* ---------- Cached layers (painted once per warmth step; never text) ---------- */

const LAYER_RATIO = 2;
const FRONT_PAD = 40;
/** The front's lobes reach about 130 px down (the lowest row's lobes hang over the plain). */
const FRONT_H = 132;
const layers = new Map<string, ArtCanvas | null>();
function layer(key: string, w: number, h: number, paint: (c: Ctx) => void): ArtCanvas | null {
  let l = layers.get(key);
  if (l !== undefined) return l;
  const canvas = artCanvas(Math.ceil(w * LAYER_RATIO), Math.ceil(h * LAYER_RATIO));
  const c = canvas && (artContext(canvas) as Ctx | null);
  if (canvas && c) {
    c.scale(LAYER_RATIO, LAYER_RATIO);
    paint(c);
  }
  l = canvas && c ? canvas : null;
  if (layers.size > 24) layers.clear();
  layers.set(key, l);
  return l;
}

function drawGround(c: Ctx, warmStep: number): void {
  const warm = warmStep / 7;
  const l = layer(`storm-ground:${warmStep}`, W, H, (g) => paintGroundStill(g, 0, W, H, warm));
  if (l && typeof c.drawImage === "function") c.drawImage(l as CanvasImageSource, 0, 0, W, H);
  else paintGroundStill(c, 0, W, H, warm);
}

function drawFrontLobes(c: Ctx, warmStep: number, t: number, still: boolean): void {
  const warm = warmStep / 7;
  const l = layer(`storm-front:${warmStep}`, W + FRONT_PAD * 2, FRONT_H, (g) => {
    g.translate(FRONT_PAD, 0);
    paintFrontLobes(g, -FRONT_PAD, W + FRONT_PAD, 0, warm, 0);
  });
  if (l && typeof c.drawImage === "function") {
    // The cached front drifts a little on the wind.
    const dx = still ? 0 : Math.sin(t * 0.21) * 14 + Math.sin(t * 0.07) * 10;
    c.drawImage(l as CanvasImageSource, -FRONT_PAD + dx, 0, W + FRONT_PAD * 2, FRONT_H);
  } else paintFrontLobes(c, 0, W, t, warm, 0);
}

/* ============================== The scene round the world ============================== */

/**
 * The scene beside and below the world (painted once per size and warmth step, never per frame): the plain, its rain
 * and motes and the storm front carried on, dimmed a touch, the arena's edge marked by a faint cyan storm fence with
 * posts (the spark can't pass it).
 */
export function stormScene(ctx: CanvasRenderingContext2D, view: ArenaSceneView, state?: StormState): void {
  // stormRev 2: the signed look (storm2.renderer.ts). No state is a stage before its first frame: today's rounds.
  if (!state || state.rev >= STORM_REV_SURVIVAL) return storm2Scene(ctx, view);
  const won = state?.ended === 1;
  const lost = state?.ended === 2;
  const step = (state ? stormWarmStep(state.tick) : 0) / 7;
  const warm = won ? 0.3 : lost ? Math.min(1, step + 0.35) : step;
  const x0 = view.left;
  const x1 = view.right;
  const y0 = Math.min(0, view.boxTop ?? view.top);
  const y1 = Math.max(H, view.bottom);
  const c = ctx;
  c.save();
  c.fillStyle = STORM_BG;
  c.fillRect(x0, y0, x1 - x0, y1 - y0);
  paintGroundStill(c, x0, x1, y1, warm);
  paintAir(c, x0, x1, y1, 0, 1, warm, false);
  paintRain(c, x0, x1, y1, 0.4, won ? 0 : lost ? 1.4 : 1 + warm * 0.8);
  c.fillStyle = radial(c, W / 2, 440, 160, 560, [[0, "rgba(0,0,4,0)"], [1, "rgba(0,0,4,0.5)"]]);
  c.fillRect(x0, y0, x1 - x0, y1 - y0);
  // The finishes carry on round the world too: the front parted and the dawn's light (won), the front sunk red (lost).
  paintFrontLobes(c, x0, x1, 0, warm, won ? 1 : 0);
  paintFrontLight(c, x0, x1, 0, warm, won ? 1 : 0, 0, true);
  if (won) {
    c.fillStyle = radial(c, W / 2, -30, 10, 560, [[0, "rgba(255,224,150,0.4)"], [1, "rgba(255,224,150,0)"]]);
    c.fillRect(x0, y0, x1 - x0, y1 - y0);
  }
  if (lost) {
    c.fillStyle = linear(c, 0, 0, 0, 96, [[0, "rgba(120,18,30,0.45)"], [1, "rgba(120,18,30,0)"]]);
    c.fillRect(x0, 0, x1 - x0, 96);
  }
  const sides = view.left < -0.5 || view.right > W + 0.5;
  if (sides) {
    // The strips dimmed a touch so the arena reads, then the fence just outside each edge.
    c.fillStyle = "rgba(2,3,8,0.35)";
    if (view.left < 0) c.fillRect(x0, TOP, -x0, y1 - TOP);
    if (view.right > W) c.fillRect(W, TOP, x1 - W, y1 - TOP);
    for (const [ex, dir] of [[0, -1], [W, 1]] as const) {
      c.fillStyle = linear(c, ex, 0, ex + dir * 10, 0, [[0, "rgba(79,227,255,0.16)"], [1, "rgba(79,227,255,0)"]]);
      c.fillRect(dir < 0 ? ex - 10 : ex, TOP, 10, y1 - TOP);
      c.fillStyle = "rgba(79,227,255,0.35)";
      c.fillRect(dir < 0 ? ex - 1.2 : ex, TOP, 1.2, y1 - TOP);
      c.fillStyle = "rgba(160,190,220,0.35)";
      for (let y = TOP + 40; y < y1; y += 120) c.fillRect(dir < 0 ? ex - 3 : ex, y, 3, 12);
    }
  }
  c.restore();
}

/* ============================== Threats ============================== */

/** A lightning path, `reach` px either side of the line from y0 to y1 (or across, `horiz`). */
function jag(c: Ctx, x: number, y0: number, y1: number, reach: number, seed: number, horiz: boolean): void {
  const n = Math.max(6, Math.floor(Math.abs(y1 - y0) / 26));
  c.beginPath();
  for (let i = 0; i <= n; i++) {
    const off = i === 0 || i === n ? 0 : (hash(seed, i) * 2 - 1) * reach;
    const y = y0 + ((y1 - y0) * i) / n;
    if (horiz) {
      if (i) c.lineTo(y, x + off);
      else c.moveTo(y, x + off);
    } else if (i) c.lineTo(x + off, y);
    else c.moveTo(x + off, y);
  }
  c.stroke();
}

/** A band's rectangle in world px, cut to the arena: [x, y, w, h]. */
type Rect = [number, number, number, number];
function laneRect(rows: boolean, i: number): Rect {
  const [a0, b0] = stormLaneBand(rows, i);
  if (rows) {
    const a = Math.max(a0 / 256, TOP);
    const b = Math.min(b0 / 256, H);
    return [0, a, W, b - a];
  }
  const a = Math.max(a0 / 256, 0);
  const b = Math.min(b0 / 256, W);
  return [a, TOP, b - a, H - TOP];
}
function boltRect(th: StormThreat): Rect {
  const x = th.x / 256;
  return [x - th.w / 2, TOP, th.w, H - TOP];
}

/** A lit band charging before its strike (gold, hatched, dashed edges, the fuse and the gathering charge). */
function drawChargeBand(c: Ctx, r: Rect, rows: boolean, k: number, t: number, low: boolean): void {
  const [x, y, w, h] = r;
  const flick = 0.5 + 0.5 * Math.sin(t * (4 + k * 14) * TAU * 0.5);
  c.fillStyle = `rgba(242,199,92,${(0.1 + 0.14 * k + 0.08 * flick).toFixed(3)})`;
  c.fillRect(x, y, w, h);
  c.save();
  c.beginPath();
  c.rect(x, y, w, h);
  c.clip();
  c.strokeStyle = `rgba(255,220,130,${(0.16 + 0.12 * k).toFixed(3)})`;
  c.lineWidth = 2;
  c.beginPath();
  const off = (t * 40) % 22;
  if (rows) {
    for (let s = -h; s < w + h; s += 22) {
      c.moveTo(x + s + off, y);
      c.lineTo(x + s + off - h, y + h);
    }
  } else {
    for (let s = -w; s < h + w; s += 22) {
      c.moveTo(x, y + s + off);
      c.lineTo(x + w, y + s + off - w);
    }
  }
  c.stroke();
  c.restore();
  dash(c, [7, 5]);
  c.strokeStyle = `rgba(255,214,110,${(0.55 + 0.35 * flick).toFixed(3)})`;
  c.lineWidth = 2;
  c.strokeRect(x + 1, y + 1, w - 2, h - 2);
  dash(c, []);
  // The charge gathering where the strike will come from.
  const nx = rows ? 6 : x + w / 2;
  const ny = rows ? y + h / 2 : TOP - 4;
  const rr = (7 + k * 9 + flick * 2) * 2.2;
  if (!low || k > 0.5) {
    c.fillStyle = radial(c, nx, ny, 0, rr, [[0, "rgba(255,248,220,0.95)"], [0.35, "rgba(242,199,92,0.7)"], [1, "rgba(242,199,92,0)"]]);
    c.beginPath();
    c.arc(nx, ny, rr, 0, TAU);
    c.fill();
  }
  // The fuse: how near the strike is, along the band's leading edge.
  c.fillStyle = "rgba(255,236,180,0.9)";
  if (rows) c.fillRect(x, y, 4, h * k);
  else c.fillRect(x, y, w * k, 4);
}

/** A safe lane: outlined in cyan, chevrons, SAFE. */
function drawSafeBand(c: Ctx, r: Rect, rows: boolean, labelY: number): void {
  const [x, y, w, h] = r;
  c.fillStyle = "rgba(79,227,255,0.05)";
  c.fillRect(x, y, w, h);
  c.strokeStyle = "rgba(79,227,255,0.85)";
  c.lineWidth = 2.5;
  c.strokeRect(x + 3, y + 3, w - 6, h - 6);
  c.fillStyle = CYAN;
  const ch = (cx: number, cy: number, dir: number) => {
    c.beginPath();
    if (rows) {
      c.moveTo(cx, cy - 7 * dir);
      c.lineTo(cx - 7, cy - 13 * dir);
      c.lineTo(cx + 7, cy - 13 * dir);
    } else {
      c.moveTo(cx - 7 * dir, cy);
      c.lineTo(cx - 13 * dir, cy - 7);
      c.lineTo(cx - 13 * dir, cy + 7);
    }
    c.closePath();
    c.fill();
  };
  if (rows) {
    for (const sx of [40, W - 40]) {
      ch(sx, y + 18, -1);
      ch(sx, y + h - 18, 1);
    }
  } else {
    for (const sy of [TOP + 150, H - 150]) {
      ch(x + 12, sy, -1);
      ch(x + w - 12, sy, 1);
    }
  }
  label(c, "SAFE", x + w / 2, rows ? y + h / 2 : labelY, 13, CYAN);
}

/** A strike: the band a near-opaque sheet of lightning, white-hot bolts in its core. */
function drawStrikeBand(c: Ctx, r: Rect, rows: boolean, seed: number, tick: number, fade: number, low: boolean): void {
  const [x, y, w, h] = r;
  c.save();
  c.globalAlpha = fade;
  c.fillStyle = rows
    ? linear(c, 0, y, 0, y + h, [[0, "rgba(40,170,210,0.92)"], [0.5, "rgba(215,248,255,0.96)"], [1, "rgba(40,170,210,0.92)"]])
    : linear(c, x, 0, x + w, 0, [[0, "rgba(40,170,210,0.92)"], [0.5, "rgba(215,248,255,0.96)"], [1, "rgba(40,170,210,0.92)"]]);
  c.fillRect(x, y, w, h);
  c.save();
  c.beginPath();
  c.rect(x, y, w, h);
  c.clip();
  glowOn(c, CYAN, 14, low);
  c.lineJoin = "round";
  for (let b = 0; b < 3; b++) {
    c.strokeStyle = b === 1 ? WHITE : "rgba(255,255,255,0.75)";
    c.lineWidth = b === 1 ? 3.2 : 1.6;
    const s = seed * 13 + b + Math.floor(tick / 2);
    if (rows) jag(c, y + h * (0.25 + b * 0.25), x, x + w, h * 0.16, s, true);
    else jag(c, x + w * (0.25 + b * 0.25), y, y + h, w * 0.16, s, false);
  }
  glowOff(c);
  c.restore();
  c.strokeStyle = WHITE;
  c.lineWidth = 2;
  c.strokeRect(x + 1, y + 1, w - 2, h - 2);
  c.restore();
}

/** The share of a warning gone by (0 at its start, 1 at the strike). */
const warnK = (th: StormThreat, tick: number) => clamp01((tick - th.t0) / Math.max(1, th.go - th.t0));
/** A strike's fade over its last few ticks. */
const strikeFade = (th: StormThreat, tick: number) => clamp01((th.end - tick + 4) / 6);

function drawLanes(c: Ctx, th: StormThreat, tick: number, i: number, t: number, low: boolean, phase: "warn" | "strike"): void {
  const rows = th.x === 1;
  if (phase === "warn") {
    const k = warnK(th, tick);
    for (let l = 0; l < STORM_LANE_COUNT; l++) {
      const r = laneRect(rows, l);
      if (th.w & (1 << l)) drawChargeBand(c, r, rows, k, t, low);
      else drawSafeBand(c, r, rows, H - 52);
    }
    return;
  }
  for (let l = 0; l < STORM_LANE_COUNT; l++) if (th.w & (1 << l)) drawStrikeBand(c, laneRect(rows, l), rows, i * 7 + l, tick, strikeFade(th, tick), low);
}

function drawBolt(c: Ctx, th: StormThreat, tick: number, i: number, t: number, low: boolean, phase: "warn" | "strike"): void {
  if (phase === "warn") drawChargeBand(c, boltRect(th), false, warnK(th, tick), t, low);
  else drawStrikeBand(c, boltRect(th), false, i * 7, tick, strikeFade(th, tick), low);
}

/** A closing ring: the doomed ground washed red, the ring (dashed while it warns, a solid glowing band once it
 * closes, on its collision band), arrows pointing in, the gold SAFE pocket. */
function drawClosing(c: Ctx, th: StormThreat, tick: number, t: number, low: boolean): void {
  const x = th.x / 256;
  const y = th.y / 256;
  const pocket = th.vx / 256;
  const closing = tick >= th.go;
  const rad = closing ? stormThreatAt(th, tick).rad / 256 : th.w / 256;
  const fade = closing && tick > th.end - 10 ? clamp01((th.end - tick) / 10) : 1;
  const inner = Math.max(0, pocket - STORM_RING_TH / 2);
  c.save();
  c.globalAlpha = fade;
  c.beginPath();
  c.arc(x, y, rad, 0, TAU);
  c.arc(x, y, inner, 0, TAU, true);
  c.fillStyle = `rgba(255,77,94,${closing ? 0.16 : 0.1})`;
  c.fill("evenodd");
  if (closing) {
    glowOn(c, RED, 18, low);
    c.strokeStyle = RED;
    c.lineWidth = STORM_RING_TH;
    c.beginPath();
    c.arc(x, y, rad, 0, TAU);
    c.stroke();
    glowOff(c);
    c.strokeStyle = "rgba(255,220,225,0.9)";
    c.lineWidth = 2;
    c.stroke();
  } else {
    dash(c, [12, 8]);
    c.strokeStyle = RED;
    c.lineWidth = 3;
    c.beginPath();
    c.arc(x, y, rad, 0, TAU);
    c.stroke();
    dash(c, []);
  }
  // Arrows pointing in, just inside the ring.
  c.fillStyle = "rgba(255,120,132,0.9)";
  for (let a = 0; a < 8; a++) {
    const ang = (a / 8) * TAU + 0.2;
    const rr = rad - 18 - ((t * 24) % 14);
    if (rr < inner + 12) continue;
    const ax = x + Math.cos(ang) * rr;
    const ay = y + Math.sin(ang) * rr;
    if (ay < TOP + 8 || ay > H - 8 || ax < 8 || ax > W - 8) continue;
    c.save();
    c.translate(ax, ay);
    c.rotate(ang + Math.PI);
    c.beginPath();
    c.moveTo(10, 0);
    c.lineTo(-6, -7);
    c.lineTo(-2, 0);
    c.lineTo(-6, 7);
    c.closePath();
    c.fill();
    c.restore();
  }
  // The pocket (inside the ring's final band).
  c.fillStyle = radial(c, x, y, 0, Math.max(1, inner), [[0, "rgba(242,199,92,0.22)"], [1, "rgba(242,199,92,0.08)"]]);
  c.beginPath();
  c.arc(x, y, inner, 0, TAU);
  c.fill();
  dash(c, [6, 4]);
  c.strokeStyle = GOLD;
  c.lineWidth = 2.5;
  c.stroke();
  dash(c, []);
  label(c, "SAFE", x, y - inner + 16, 13, GOLD);
  c.restore();
}

/** A ring bursting out from a point: its centre and reach warn, then the band runs out on its collision radius. */
function drawRing(c: Ctx, th: StormThreat, tick: number, still: boolean, low: boolean): void {
  const x = th.x / 256;
  const y = th.y / 256;
  if (tick < th.go) {
    const k = warnK(th, tick);
    dash(c, [3, 7]);
    c.strokeStyle = `rgba(255,77,94,${(0.18 + 0.3 * k).toFixed(3)})`;
    c.lineWidth = 1.5;
    c.beginPath();
    c.arc(x, y, th.w / 256 + STORM_RING_TH / 2, 0, TAU);
    c.stroke();
    dash(c, [4, 6]);
    c.strokeStyle = `rgba(255,77,94,${(0.3 + 0.6 * k).toFixed(3)})`;
    c.lineWidth = 2;
    const pulse = still ? 0.5 : (Math.sin(tick * 0.23) + 1) / 2;
    c.beginPath();
    c.arc(x, y, 14 + 18 * pulse * pulse, 0, TAU);
    c.stroke();
    dash(c, []);
    c.fillStyle = radial(c, x, y, 0, 18, [[0, "rgba(255,180,190,0.9)"], [0.4, "rgba(255,77,94,0.6)"], [1, "rgba(255,77,94,0)"]]);
    c.fillRect(x - 18, y - 18, 36, 36);
    c.fillStyle = RED;
    c.beginPath();
    c.arc(x, y, 4 + k * 4, 0, TAU);
    c.fill();
    return;
  }
  const rad = stormThreatAt(th, tick).rad / 256;
  if (rad <= 0) return;
  c.save();
  glowOn(c, RED, 16, low);
  c.strokeStyle = RED;
  c.lineWidth = STORM_RING_TH;
  c.beginPath();
  c.arc(x, y, rad, 0, TAU);
  c.stroke();
  glowOff(c);
  c.strokeStyle = "rgba(255,220,225,0.9)";
  c.lineWidth = 2;
  c.stroke();
  c.restore();
}

/** A wall falling (gap marked in gold) or a sweep crossing; bars exactly on their collision boxes. */
function drawWallOrSweep(c: Ctx, th: StormThreat, tick: number, still: boolean, low: boolean): void {
  const sweep = th.k === STORM_SWEEP;
  const half = STORM_WALL_TH / 2;
  const gw = th.w;
  const blink = still ? 1 : Math.floor(tick / 5) % 2 ? 1 : 0.6;
  if (tick < th.go) {
    const k = warnK(th, tick);
    if (sweep) {
      const gy = th.y / 256;
      const fromLeft = th.vx > 0;
      const ex = fromLeft ? 0 : W - 4;
      c.fillStyle = `rgba(255,77,94,${(0.3 + 0.5 * k * blink).toFixed(3)})`;
      c.fillRect(ex, TOP, 4, gy - gw / 2 - TOP);
      c.fillRect(ex, gy + gw / 2, 4, H - (gy + gw / 2));
      c.fillStyle = GOLD;
      const len = 12 + k * 8;
      const gx = fromLeft ? 0 : W - len;
      c.fillRect(gx, gy - gw / 2 - 2, len, 2);
      c.fillRect(gx, gy + gw / 2, len, 2);
      c.fillStyle = RED;
      const ax = fromLeft ? 14 + k * 10 : W - 14 - k * 10;
      for (let ay = TOP + 40; ay < H - 20; ay += 80) {
        if (Math.abs(ay - gy) < gw / 2 + 12) continue;
        c.beginPath();
        c.moveTo(ax + (fromLeft ? 9 : -9), ay);
        c.lineTo(ax + (fromLeft ? -5 : 5), ay - 7);
        c.lineTo(ax + (fromLeft ? -5 : 5), ay + 7);
        c.closePath();
        c.fill();
      }
    } else {
      const gx = th.x / 256;
      c.fillStyle = `rgba(255,77,94,${(0.3 + 0.5 * k * blink).toFixed(3)})`;
      c.fillRect(0, TOP + 1, gx - gw / 2, 4);
      c.fillRect(gx + gw / 2, TOP + 1, W - (gx + gw / 2), 4);
      c.fillStyle = GOLD;
      c.fillRect(gx - gw / 2 - 2, TOP + 1, 2, 12 + k * 8);
      c.fillRect(gx + gw / 2, TOP + 1, 2, 12 + k * 8);
    }
    return;
  }
  const at = stormThreatAt(th, tick);
  c.save();
  glowOn(c, RED, 14, low);
  c.fillStyle = "rgba(255,77,94,0.94)";
  if (sweep) {
    const x = at.x / 256;
    const gy = th.y / 256;
    if (x < -STORM_WALL_TH || x > W + STORM_WALL_TH) {
      c.restore();
      return;
    }
    c.fillRect(x - half, TOP, STORM_WALL_TH, gy - gw / 2 - TOP);
    c.fillRect(x - half, gy + gw / 2, STORM_WALL_TH, H - (gy + gw / 2));
    glowOff(c);
    c.fillStyle = "rgba(255,255,255,0.85)";
    for (let y = TOP + ((tick * 3) % 22); y < H; y += 22) if (Math.abs(y + 4.5 - gy) > gw / 2 + 5) c.fillRect(x - 1, y, 2, 9);
    c.fillStyle = GOLD;
    c.fillRect(x - half, gy - gw / 2 - 3, STORM_WALL_TH, 3);
    c.fillRect(x - half, gy + gw / 2, STORM_WALL_TH, 3);
  } else {
    const y = at.y / 256;
    const gx = th.x / 256;
    if (y < STORM_WALL_Y0) {
      c.restore();
      return;
    }
    c.fillRect(0, y - half, gx - gw / 2, STORM_WALL_TH);
    c.fillRect(gx + gw / 2, y - half, W - (gx + gw / 2), STORM_WALL_TH);
    glowOff(c);
    c.fillStyle = "rgba(255,255,255,0.85)";
    for (let x = (tick * 3) % 22; x < W; x += 22) if (Math.abs(x + 4.5 - gx) > gw / 2 + 5) c.fillRect(x, y - 1, 9, 2);
    c.fillStyle = GOLD;
    c.fillRect(gx - gw / 2 - 3, y - half, 3, STORM_WALL_TH);
    c.fillRect(gx + gw / 2, y - half, 3, STORM_WALL_TH);
  }
  c.restore();
}

/** An orange spark's warning: an arrow just inside the edge it will come in from. */
function drawOrbWarn(c: Ctx, th: StormThreat, t: number): void {
  const m = Math.hypot(th.vx, th.vy) || 1;
  const ux = th.vx / m;
  const uy = th.vy / m;
  const x = clamp(th.x / 256 + ux * 26, 18, W - 18);
  const y = clamp(th.y / 256 + uy * 26, TOP + 18, H - 18);
  const pulse = 0.6 + 0.4 * Math.sin(t * 14);
  c.save();
  c.translate(x, y);
  c.rotate(Math.atan2(uy, ux));
  c.fillStyle = radial(c, 0, 0, 0, 22, [[0, `rgba(255,122,60,${(0.4 * pulse).toFixed(3)})`], [1, "rgba(255,122,60,0)"]]);
  c.fillRect(-22, -22, 44, 44);
  c.fillStyle = ORANGE;
  c.globalAlpha = 0.6 + 0.4 * pulse;
  c.beginPath();
  c.moveTo(12, 0);
  c.lineTo(-7, -9);
  c.lineTo(-3, 0);
  c.lineTo(-7, 9);
  c.closePath();
  c.fill();
  c.restore();
}

/** An orange spark: a lit orb at its collision radius with its trail. */
function drawOrb(c: Ctx, th: StormThreat, tick: number, t: number, alpha = 1): void {
  const at = stormThreatAt(th, tick);
  const x = at.x / 256;
  const y = at.y / 256;
  if (x < -30 || x > W + 30 || y < TOP - 30 || y > H + 30) return;
  const m = Math.hypot(th.vx, th.vy) || 1;
  const len = 26;
  const tx = x - (th.vx / m) * len;
  const ty = y - (th.vy / m) * len;
  c.save();
  c.globalAlpha = alpha;
  c.strokeStyle = linear(c, tx, ty, x, y, [[0, "rgba(255,122,60,0)"], [1, "rgba(255,122,60,0.75)"]]);
  c.lineWidth = 7;
  c.lineCap = "round";
  c.beginPath();
  c.moveTo(tx, ty);
  c.lineTo(x, y);
  c.stroke();
  c.lineCap = "butt";
  c.fillStyle = radial(c, x, y, 2, 20, [[0, "rgba(255,122,60,0.5)"], [1, "rgba(255,122,60,0)"]]);
  c.fillRect(x - 20, y - 20, 40, 40);
  c.fillStyle = ORANGE;
  c.beginPath();
  c.arc(x, y, STORM_ORB_R, 0, TAU);
  c.fill();
  c.fillStyle = "#FFE2C8";
  c.beginPath();
  c.arc(x - 1.5, y - 1.5, 3.4, 0, TAU);
  c.fill();
  c.strokeStyle = "rgba(255,190,120,0.8)";
  c.lineWidth = 1.2;
  for (let k = 0; k < 3; k++) {
    const a = hash(Math.floor(t * 20), k + th.t0) * TAU;
    c.beginPath();
    c.moveTo(x + Math.cos(a) * 9, y + Math.sin(a) * 9);
    c.lineTo(x + Math.cos(a) * 14, y + Math.sin(a) * 14);
    c.stroke();
  }
  c.restore();
}

/** A gold cell: a lit hexagonal cell with the bolt inside its pickup circle, and a ring of the life it has left. */
function drawCell(c: Ctx, x: number, y: number, life: number, t: number, alpha: number): void {
  c.save();
  c.globalAlpha = alpha;
  c.fillStyle = radial(c, x, y, 2, 26, [[0, `rgba(242,199,92,${(0.45 + 0.15 * Math.sin(t * 4)).toFixed(3)})`], [1, "rgba(242,199,92,0)"]]);
  c.fillRect(x - 26, y - 26, 52, 52);
  c.beginPath();
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * TAU + Math.PI / 6;
    const px = x + Math.cos(a) * STORM_CELL_R;
    const py = y + Math.sin(a) * STORM_CELL_R;
    if (k) c.lineTo(px, py);
    else c.moveTo(px, py);
  }
  c.closePath();
  c.fillStyle = linear(c, x - 8, y - 10, x + 8, y + 10, [[0, "#FFF0B8"], [0.5, GOLD], [1, "#B88A2C"]]);
  c.fill();
  c.strokeStyle = "#FFF6D8";
  c.lineWidth = 1.2;
  c.stroke();
  c.fillStyle = "#3A2A08";
  c.beginPath();
  c.moveTo(x + 1.5, y - 7);
  c.lineTo(x - 4, y + 1);
  c.lineTo(x, y + 1);
  c.lineTo(x - 2, y + 7);
  c.lineTo(x + 4.5, y - 2);
  c.lineTo(x + 0.5, y - 2);
  c.closePath();
  c.fill();
  c.strokeStyle = "rgba(255,236,180,0.85)";
  c.lineWidth = 2;
  c.beginPath();
  c.arc(x, y, 15, -Math.PI / 2, -Math.PI / 2 + TAU * clamp01(life));
  c.stroke();
  c.restore();
}

/** The spark: a white-hot core in a gold rim ending at its collision radius, crackling, with its afterglow trail. */
function drawSpark(c: Ctx, x: number, y: number, trail: readonly (readonly [number, number])[], t: number, big: number, still: boolean): void {
  trail.forEach(([tx, ty], i) => {
    const k = (i + 1) / (trail.length + 1);
    c.fillStyle = `rgba(242,199,92,${(0.22 * k).toFixed(3)})`;
    c.beginPath();
    c.arc(tx, ty, 3 + 5 * k, 0, TAU);
    c.fill();
  });
  const r = 34 * big;
  c.fillStyle = radial(c, x, y, 3, r, [[0, "rgba(255,240,190,0.55)"], [1, "rgba(242,199,92,0)"]]);
  c.fillRect(x - r, y - r, r * 2, r * 2);
  c.strokeStyle = "rgba(160,240,255,0.95)";
  c.lineWidth = 1.4;
  const ft = still ? 3 : Math.floor(t * 18);
  for (let k = 0; k < 4; k++) {
    const a = hash(ft, k) * TAU;
    const r0 = 10;
    const r1 = 15 + hash(ft, k + 5) * 6;
    c.beginPath();
    c.moveTo(x + Math.cos(a) * r0, y + Math.sin(a) * r0);
    c.lineTo(x + (Math.cos(a + 0.25) * (r0 + r1)) / 2, y + (Math.sin(a + 0.25) * (r0 + r1)) / 2);
    c.lineTo(x + Math.cos(a - 0.1) * r1, y + Math.sin(a - 0.1) * r1);
    c.stroke();
  }
  c.fillStyle = WHITE;
  c.beginPath();
  c.arc(x, y, 6.5, 0, TAU);
  c.fill();
  c.strokeStyle = GOLD;
  c.lineWidth = 3;
  c.beginPath();
  c.arc(x, y, STORM_SPARK_R - 1.5, 0, TAU);
  c.stroke();
}

/** Juice words and labels: heavy Archivo with a dark outline. */
function label(c: Ctx, s: string, x: number, y: number, size: number, colour: string): void {
  c.font = `900 ${size}px ${FONT}`;
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.lineJoin = "round";
  c.lineWidth = 4;
  c.strokeStyle = "rgba(4,5,10,0.85)";
  c.strokeText(s, x, y);
  c.fillStyle = colour;
  c.fillText(s, x, y);
}

/* ============================== The HUD (one big figure) ============================== */

function boltShape(c: Ctx, x: number, y: number, s: number, fill: string): void {
  c.fillStyle = fill;
  c.beginPath();
  c.moveTo(x + 2 * s, y - 11 * s);
  c.lineTo(x - 6 * s, y + 2 * s);
  c.lineTo(x, y + 2 * s);
  c.lineTo(x - 3 * s, y + 11 * s);
  c.lineTo(x + 7 * s, y - 3 * s);
  c.lineTo(x + 1 * s, y - 3 * s);
  c.closePath();
  c.fill();
}
const STAGE_COLS = ["#FFE9A8", "#F9D27A", "#F6B25A", "#F98C48", "#FF5F44"] as const;

interface HudView {
  hitsMax: number;
  hitsLeft: number;
  /** The pip just lost (drawn red), or −1. */
  breaking: number;
  secs: string;
  secsColour: string;
  stage: number;
  /** Players still in, this one included (rooms only; null when nobody else has been heard). */
  left: number | null;
}

/** The slim HUD on the storm front, in screen px across `bw`: hits left, the seconds survived (big), the stage chip. */
function paintHud(c: Ctx, bw: number, v: HudView, low: boolean): void {
  c.fillStyle = linear(c, 0, 0, 0, 58, [[0, "rgba(4,5,10,0.55)"], [1, "rgba(4,5,10,0)"]]);
  c.fillRect(0, 0, bw, 58);
  const narrow = bw < 340;
  const pipGap = narrow ? 18 : 21;
  const pipScale = narrow ? 0.85 : 0.95;
  for (let i = 0; i < v.hitsMax; i++) {
    const on = i < v.hitsLeft;
    const x = (narrow ? 16 : 22) + i * pipGap;
    if (on) glowOn(c, GOLD, 8, low);
    boltShape(c, x, 26, pipScale, on ? GOLD : i === v.breaking ? RED : "rgba(150,150,170,0.28)");
    glowOff(c);
  }
  // The storm's stage: a chip with five pips (measured first, so the seconds fit between).
  const chipFont = narrow ? 11 : 12;
  c.font = `800 ${chipFont}px ${FONT}`;
  const lw = c.measureText("STORM").width;
  const pipW = narrow ? 5.6 : 6.4;
  const cw = 10 + lw + 8 + 5 * pipW + 8;
  const ch = narrow ? 24 : 26;
  const cx = bw - (narrow ? 8 : 12) - cw;
  const cy = 13;
  c.fillStyle = "rgba(6,8,16,0.72)";
  rrect(c, cx, cy, cw, ch, ch / 2);
  c.fill();
  c.strokeStyle = "rgba(242,199,92,0.28)";
  c.lineWidth = 1;
  c.stroke();
  c.textAlign = "left";
  c.textBaseline = "middle";
  c.fillStyle = INK;
  c.fillText("STORM", cx + 10, cy + ch / 2 + 0.5);
  for (let i = 0; i < 5; i++) {
    c.fillStyle = i < v.stage ? STAGE_COLS[i]! : "rgba(150,150,170,0.25)";
    rrect(c, cx + 10 + lw + 8 + i * pipW, cy + (ch - 10) / 2, pipW * 0.66, 10, 2);
    c.fill();
  }
  if (v.left !== null) {
    // Players still in, under the chip (stormRev 2, 22 Dec 2026): plain until its look is designed.
    c.font = `800 11px ${FONT}`;
    c.textAlign = "right";
    c.fillStyle = INK;
    c.fillText(`${v.left} left`, bw - (narrow ? 10 : 14), cy + ch + 9);
  }
  // Seconds survived, centred, shrunk only if it would meet the pips or the chip.
  const left = (narrow ? 16 : 22) + (v.hitsMax - 1) * pipGap + 12;
  const room = Math.min(bw / 2 - left, cx - bw / 2) * 2 - 8;
  let size = 40;
  let nw = 0;
  let sw = 0;
  for (; size > 22; size -= 2) {
    c.font = `900 ${size}px ${FONT}`;
    nw = c.measureText(v.secs).width;
    c.font = `800 ${Math.round(size * 0.45)}px ${FONT}`;
    sw = c.measureText("s").width;
    if (nw + 3 + sw <= room) break;
  }
  const x0 = bw / 2 - (nw + 3 + sw) / 2;
  const base = 26 + size * 0.4;
  c.textBaseline = "alphabetic";
  c.textAlign = "left";
  c.font = `900 ${size}px ${FONT}`;
  c.lineJoin = "round";
  c.lineWidth = 5;
  c.strokeStyle = "rgba(4,5,10,0.7)";
  c.strokeText(v.secs, x0, base);
  glowOn(c, "rgba(242,199,92,0.65)", 14, low);
  c.fillStyle = v.secsColour;
  c.fillText(v.secs, x0, base);
  glowOff(c);
  c.font = `800 ${Math.round(size * 0.45)}px ${FONT}`;
  c.fillStyle = "rgba(255,243,207,0.8)";
  c.fillText("s", x0 + nw + 3, base);
}

/* ============================== RUN BANKED ============================== */

/** The RUN BANKED card (the shared finish card, #712's), in screen px, `bw` wide box, top at `top`. */
function paintBanked(c: Ctx, bw: number, top: number, s: StormState, alpha: number): void {
  const win = s.ended === 1;
  const cw = Math.min(320, bw - 24);
  const x = (bw - cw) / 2;
  const rows: [string, string][] = [
    ["Survived", `${(Math.floor(stormSurvived(s) / 6) / 10).toFixed(1)} s`],
    ["Gold cells", `${s.cells} / ${stormCellsDealt(s.rev)}`],
    ...(s.rev >= STORM_REV_SURVIVAL ? [] : ([["Close calls", String(s.closes)]] as [string, string][])),
    ["Hits", win && s.hits === 0 ? "0 · untouched" : String(s.hits)],
  ];
  const ch = 18 + 18 + 2 + 36 + 10 + rows.length * 37 + 6 + 10 + 48 + 16;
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
  c.fillStyle = INK_2;
  const kicker = win ? "THE STORM · OUTLASTED" : "THE STORM · STRUCK DOWN";
  let lx = px;
  for (const ch2 of kicker) {
    c.fillText(ch2, lx, y + 1);
    lx += c.measureText(ch2).width + 1.4;
  }
  y += 20;
  c.font = `900 30px ${FONT}`;
  c.fillStyle = INK;
  c.fillText("RUN BANKED", px, y);
  y += 36 + 10;
  for (const [k, v] of rows) {
    c.fillStyle = LINE;
    c.fillRect(px, y, pr - px, 1);
    c.font = `600 16px ${FONT}`;
    c.fillStyle = INK_2;
    c.textAlign = "left";
    c.fillText(k, px, y + 9);
    c.font = `800 16px ${FONT}`;
    c.fillStyle = INK;
    c.textAlign = "right";
    c.fillText(v, pr, y + 9);
    y += 37;
  }
  y += 6;
  c.fillStyle = LINE;
  c.fillRect(px, y, pr - px, 1);
  y += 10;
  c.textBaseline = "alphabetic";
  c.textAlign = "left";
  c.font = `600 17px ${FONT}`;
  c.fillStyle = INK_2;
  c.fillText("Score", px, y + 40);
  c.textAlign = "right";
  c.font = `900 46px ${FONT}`;
  c.fillStyle = GOLD;
  c.fillText(String(stormScore(s)), pr, y + 42);
  c.restore();
}

/* ============================== One frame ============================== */

/** Screen px per world unit for this draw (the stage scales the world into its box). */
function screenScale(ctx: Ctx): number {
  const m = typeof ctx.getTransform === "function" ? ctx.getTransform() : null;
  const ratio = typeof window === "undefined" ? 1 : arcadeCanvasRatio();
  const s = m ? Math.hypot(m.a, m.b) / ratio : 1;
  return Number.isFinite(s) && s > 0.2 ? s : 1;
}

/** Soft edges round the world (cyan on a close call, red on a hit and the loss, gold on the win). */
function paintEdge(c: Ctx, rgb: string, a: number): void {
  if (a <= 0.01) return;
  const ew = 44;
  const parts: [number, number, number, number, number, number, number, number][] = [
    [0, TOP, ew, H - TOP, 0, 0, ew, 0],
    [W - ew, TOP, ew, H - TOP, W, 0, W - ew, 0],
    [0, H - ew, W, ew, 0, H, 0, H - ew],
  ];
  for (const [x, y, w, h, gx0, gy0, gx1, gy1] of parts) {
    c.fillStyle = linear(c, gx0, gy0, gx1, gy1, [[0, `rgba(${rgb},${a.toFixed(3)})`], [1, `rgba(${rgb},0)`]]);
    c.fillRect(x, y, w, h);
  }
}

/** The spark's trail: where it was over the last few ticks (the sim's own look-back slots). */
function sparkTrail(s: StormState): [number, number][] {
  const out: [number, number][] = [];
  for (let back = 12; back >= 2; back -= 2) {
    const k = s.tick - back;
    if (k < 1) continue;
    const slot = (k % STORM_DODGE_TICKS) * 2;
    out.push([s.trail[slot]! / 256, s.trail[slot + 1]! / 256]);
  }
  return out;
}

/** What struck the spark at the end (the threats touching it on the last tick). */
function strikersAt(s: StormState): StormThreat[] {
  const out: StormThreat[] = [];
  const tick = s.endTick;
  for (let i = stormWindowFrom(s.plan, tick); i < s.plan.threats.length; i++) {
    const th = s.plan.threats[i]!;
    if (th.t0 > tick) break;
    if (stormLive(th, tick) && stormClear(th, tick, s.px, s.py) <= 0) out.push(th);
  }
  return out;
}

/* ============================== The other players (display only) ============================== */

/**
 * The room's other sparks (22 Dec 2026; docs/gameplay/games/storm.md), from the shared ghost layer
 * (courseGhosts.renderer.ts): where each was last heard, and when it was struck down. Nothing here collides or reaches the
 * sim. In a big room positions come seconds apart, so a spark holds its last place until it is heard again, is struck down
 * or has been silent for RIVAL_SILENT_MS.
 */
interface Rival {
  x: number;
  y: number;
  colour: string;
  name: string;
  heardAt: number;
  /** When it was struck down (ms), or 0. */
  outAt: number;
}
const RIVAL_SILENT_MS = 10_000;
const RIVAL_BURST_MS = 500;
/** A rival fades out as it nears the player's spark (world px), so warnings there stay clear. */
const RIVAL_FADE_NEAR = 40;
const RIVAL_FADE_FAR = 130;
const RIVAL_ALPHA = 0.5;
const RIVAL_ALPHA_NEAR = 0.08;
/** Names show once this few rivals are left, so 15 tags never cover the plain. */
const RIVAL_NAMES_UPTO = 2;
let rivals = new Map<string, Rival>();
let rivalsPlan: StormState["plan"] | null = null;

/** This frame's rivals: those still in and those bursting. Empty with no ghost source (practice, reveals, tiles). */
function rivalsNow(s: StormState, now: number): Rival[] {
  if (rivalsPlan !== s.plan) {
    rivalsPlan = s.plan;
    rivals = new Map();
  }
  const ghosts = courseGhostsNow();
  for (const g of ghosts) {
    const was = rivals.get(g.key);
    if (g.gx <= STORM_GHOST_OUT / 2) {
      if (was && !was.outAt) was.outAt = now;
      continue;
    }
    rivals.set(g.key, { x: g.gx / 256, y: g.gy / 256, colour: g.recorded ? RECORDED_GHOST_COLOUR : g.colour, name: g.name, heardAt: now, outAt: 0 });
  }
  return [...rivals.values()].filter((r) => (r.outAt ? now - r.outAt < RIVAL_BURST_MS : now - r.heardAt < RIVAL_SILENT_MS));
}

/** The rivals under the player's own spark: a plain disc in each player's colour, exactly the spark's size. */
function paintRivals(c: Ctx, list: readonly Rival[], x: number, y: number, now: number, sp: number): void {
  const alive = list.filter((r) => !r.outAt);
  for (const r of list) {
    const d = Math.hypot(r.x - x, r.y - y);
    const near = clamp01((d - RIVAL_FADE_NEAR) / (RIVAL_FADE_FAR - RIVAL_FADE_NEAR));
    const alpha = lerp(RIVAL_ALPHA_NEAR, RIVAL_ALPHA, near);
    c.save();
    if (r.outAt) {
      const k = clamp01((now - r.outAt) / RIVAL_BURST_MS);
      c.globalAlpha = alpha * (1 - k);
      c.strokeStyle = r.colour;
      c.lineWidth = 2;
      c.beginPath();
      c.arc(r.x, r.y, STORM_SPARK_R + k * 16, 0, TAU);
      c.stroke();
    } else {
      c.globalAlpha = alpha;
      c.fillStyle = r.colour;
      c.beginPath();
      c.arc(r.x, r.y, STORM_SPARK_R, 0, TAU);
      c.fill();
    }
    c.restore();
    if (!r.outAt && alive.length <= RIVAL_NAMES_UPTO && near === 1) drawGhostTag(c, { key: "", name: r.name, colour: r.colour, gx: 0, gy: 0, recorded: false }, { x: r.x - STORM_SPARK_R, y: r.y - STORM_SPARK_R, w: STORM_SPARK_R * 2, h: STORM_SPARK_R * 2 }, W, sp);
  }
}

/** The frame of a run watched on another phone (Follow): no rival sparks (the feed runs ahead of it), the count kept. */
export function drawStormWatched(ctx: CanvasRenderingContext2D, s: StormState, size: CanvasSize): void {
  drawStorm(ctx, s, size, true);
}

/** The whole frame. `watched`: another player's run being followed (its own spark is one of the rivals heard). */
export function drawStorm(ctx: CanvasRenderingContext2D, s: StormState, size: CanvasSize, watched = false): void {
  // stormRev 2 is drawn in the signed look (storm2.renderer.ts); everything below is stormRev 1's.
  if (s.rev >= STORM_REV_SURVIVAL) return drawStorm2(ctx, s, size, watched);
  const c = ctx;
  const still = reducedMotion();
  const low = arcadeReducedEffects();
  c.save();
  c.scale(size.width / W, size.height / H);
  const sp = screenScale(c);
  const tick = s.tick;
  const ended = s.ended;
  const age = ended ? (still ? 1e6 : finishPlaqueAge(c, s.endTick * 4 + ended)) : 0;
  const t = still ? 1.2 : (tick + age / (1000 / 60)) / 60;
  const warmStep = stormWarmStep(tick);
  let warm = warmAt(tick);
  const sx = s.px / 256;
  const sy = s.py / 256;
  const plan = s.plan;
  const from = stormWindowFrom(plan, tick);

  // The finish's phases.
  const win = ended === 1;
  const loss = ended === 2;
  const winMoment = win ? clamp01(age / 700) : 0;
  const winPay = win ? clamp01((age - 700) / 800) : 0;
  const lossMoment = loss && age < 450;
  const lossPay = loss ? clamp01((age - 450) / 750) : 0;
  const cardIn = win ? clamp01((age - STORM_WIN_CARD_MS) / 220) : loss ? clamp01((age - STORM_LOSS_CARD_MS) / 220) : 0;
  if (loss && !lossMoment) warm = Math.min(1, warm + 0.35 * ease(lossPay));
  if (win) warm = lerp(warm, 0.3, ease(winPay));

  // Which big threats are on (the veil) and whether a strike just started (the front's flash).
  let busy = false;
  let flash: number | null = null;
  const showThreats = !ended || lossMoment || (win && winPay <= 0);
  for (let i = from; i < plan.threats.length; i++) {
    const th = plan.threats[i]!;
    if (th.t0 > tick) break;
    if (tick > th.end) continue;
    if (th.k === STORM_LANES || th.k === STORM_CLOSE) busy = true;
    if ((th.k === STORM_LANES || th.k === STORM_BOLT) && tick >= th.go && tick - th.go < 12) flash = Math.max(flash ?? 0, 0.6 * (1 - (tick - th.go) / 12));
  }
  if (ended) busy = lossMoment;

  // The plain.
  drawGround(c, warmStep);
  if (!still) paintGroundLive(c, t, busy ? 0.45 : 1);
  if (win && winPay > 0) paintCircuitLit(c, sx, sy, ease(winPay) * 620, ease(winPay));
  paintAir(c, 0, W, H, t, busy ? 0.45 : 1, warm, low);
  if (loss && lossPay > 0) paintScorch(c, s, ease(lossPay));
  if (busy) {
    c.fillStyle = "rgba(3,4,9,0.42)";
    c.fillRect(0, TOP, W, H - TOP);
  }
  if (win && winPay > 0) {
    const lit = ease(winPay);
    c.fillStyle = radial(c, sx, sy, 10, 520 * lit, [[0, `rgba(255,214,110,${(0.22 * lit).toFixed(3)})`], [1, "rgba(255,214,110,0)"]]);
    c.fillRect(0, 0, W, H);
  }
  if (!(loss && !lossMoment)) {
    c.fillStyle = radial(c, sx, sy, 4, 120, [[0, "rgba(255,214,120,0.16)"], [1, "rgba(255,214,120,0)"]]);
    c.fillRect(sx - 120, sy - 120, 240, 240);
  }
  const rain = win ? lerp(0.5, 0, winPay) : loss && !lossMoment ? 1.4 : 1 + warm * 0.8;
  paintRain(c, 0, W, H, still ? 0.4 : t, low ? rain * 0.5 : rain);
  c.fillStyle = radial(c, 195, 440, 160, 560, [[0, "rgba(0,0,4,0)"], [1, "rgba(0,0,4,0.5)"]]);
  c.fillRect(0, 0, W, H);

  // The storm front.
  const part = win ? lerp(0.45 * ease(winMoment), 1, ease(winPay)) : 0;
  if (part > 0 || (loss && !lossMoment)) paintFrontLobes(c, 0, W, t, warm, part);
  else drawFrontLobes(c, warmStep, t, still);
  paintFrontLight(c, 0, W, t, warm, part, loss ? (lossMoment ? 0.8 : 0) : flash, still || Boolean(ended));
  if (loss && !lossMoment) {
    // The front sunk red.
    c.fillStyle = linear(c, 0, 0, 0, 96, [[0, `rgba(120,18,30,${(0.45 * ease(lossPay)).toFixed(3)})`], [1, "rgba(120,18,30,0)"]]);
    c.fillRect(0, 0, W, 96);
  }
  if (win) paintDawn(c, ease(winMoment) * 0.6 + ease(winPay) * 0.4);

  // Threats: warnings under everything, live threats, strikes over the spark.
  c.save();
  const strikes: (() => void)[] = [];
  if (showThreats) {
    for (let i = from; i < plan.threats.length; i++) {
      const th = plan.threats[i]!;
      if (th.t0 > tick) break;
      if (tick > th.end) continue;
      const warn = tick < th.go;
      if (win) {
        // The outlasted storm dies: its last warnings drain up into the front; its sparks fizzle.
        if (warn && (th.k === STORM_LANES || th.k === STORM_BOLT)) drawDrain(c, th, t, 1 - winMoment);
        else if (th.k === STORM_ORB && !warn && !((s.tf[i] ?? 0) & STORM_F_SPENT)) {
          drawOrb(c, th, tick, t, 1 - winMoment);
          drawFizz(c, th, tick, winMoment);
        }
        continue;
      }
      if (th.k === STORM_LANES) {
        if (warn) drawLanes(c, th, tick, i, t, low, "warn");
        else strikes.push(() => drawLanes(c, th, tick, i, t, low, "strike"));
      } else if (th.k === STORM_BOLT) {
        if (warn) drawBolt(c, th, tick, i, t, low, "warn");
        else strikes.push(() => drawBolt(c, th, tick, i, t, low, "strike"));
      } else if (th.k === STORM_CLOSE) drawClosing(c, th, tick, t, low);
      else if (th.k === STORM_RING) drawRing(c, th, tick, still, low);
      else if (th.k === STORM_ORB) {
        if (warn) drawOrbWarn(c, th, t);
        else if (!((s.tf[i] ?? 0) & STORM_F_SPENT)) drawOrb(c, th, tick, t);
      } else drawWallOrSweep(c, th, tick, still, low);
    }
  }

  // Gold cells.
  if (!ended) {
    for (let k = 0; k < plan.cells.length; k++) {
      const cell = plan.cells[k]!;
      if (tick < cell.t0 || tick > cell.end || s.got & (1 << k)) continue;
      const left = cell.end - tick;
      const alpha = left < 70 && !still ? (Math.floor(tick / 4) % 2 ? 1 : 0.4) : 1;
      drawCell(c, cell.x / 256, cell.y / 256, left / Math.max(1, cell.end - cell.t0), t, alpha);
    }
  }

  // The other players' sparks, under this one.
  const nowMs = Date.now();
  const others = rivalsNow(s, nowMs);
  const heard = rivals.size > 0;
  const stillIn = others.filter((r) => !r.outAt).length + (watched || loss ? 0 : 1);
  if (!watched && !ended) paintRivals(c, others, sx, sy, nowMs, sp);

  // The spark.
  if (!loss) {
    const blink = s.cover > 0 && !still && Math.floor(s.cover / 4) % 2 === 0;
    const big = win ? 1.4 + ease(winPay) * 0.8 : 1;
    if (!blink) drawSpark(c, sx, sy, ended ? [] : sparkTrail(s), t, big, still);
  } else if (lossMoment) drawSpark(c, sx, sy, [], t, 1, still);
  for (const f of strikes) f();

  // Moments: close calls, gold, hits.
  if (!ended) {
    for (const p of s.pops) {
      const pa = tick - p.t;
      if (pa < 0 || pa > 70) continue;
      const k = pa / 70;
      const rise = still ? 0 : pa * 0.25;
      c.globalAlpha = clamp01((1 - k) * 1.6);
      if (p.k === 2) {
        const ak = pa / 60;
        for (let j = 0; j < 2; j++) {
          const r = 16 + ak * 34 + j * 10;
          c.strokeStyle = `rgba(79,227,255,${clamp01((0.95 - ak * 0.6) * (1 - j * 0.45)).toFixed(3)})`;
          c.lineWidth = 3 - j;
          c.beginPath();
          c.arc(p.x, p.y, r, 0, TAU);
          c.stroke();
        }
        // stormRev 2: a dodge is shown and heard, and earns nothing.
        label(c, s.rev >= STORM_REV_SURVIVAL ? "DODGED" : `CLOSE +${STORM_CLOSE_EACH}`, p.x + (p.x > W - 80 ? -48 : p.x < 80 ? 48 : 0), Math.max(TOP + 20, p.y - 42 - rise), 17, CYAN);
      } else if (p.k === 3) {
        if (pa < 20) {
          c.strokeStyle = `rgba(242,199,92,${(1 - pa / 20).toFixed(3)})`;
          c.lineWidth = 2;
          c.beginPath();
          c.arc(p.x, p.y, STORM_CELL_R + pa * 2, 0, TAU);
          c.stroke();
        }
        label(c, "+2 GOLD", clamp(p.x, 40, W - 40), Math.max(TOP + 20, p.y - 22 - rise), 15, GOLD);
      } else if (p.k === 1) {
        label(c, "HIT", clamp(p.x, 30, W - 30), Math.max(TOP + 20, p.y - 30 - rise), 15, RED);
      }
      c.globalAlpha = 1;
    }
    const into = tick % STORM_RISE_TICKS;
    if (tick >= STORM_RISE_TICKS && into < 90) {
      c.globalAlpha = clamp01((1 - into / 90) * 1.5);
      label(c, `STORM ${stormStage(tick)} RISING`, W / 2, TOP + 26, 14, STAGE_COLS[stormStage(tick) - 1]!);
      c.globalAlpha = 1;
    }
    if (tick < 180 && s.acted === 0) {
      c.globalAlpha = clamp01(1 - tick / 180) + 0.3;
      label(c, "DRAG ANYWHERE TO MOVE", W / 2, H - 70, 16, GOLD);
      c.globalAlpha = 1;
    }
  }

  // The finishes in the world.
  if (win) paintWinPayoff(c, s, sx, sy, t, winPay, cardIn, still);
  if (lossMoment) paintStrike(c, s, sx, sy, t, low);
  if (loss && !lossMoment) paintCrater(c, s, sx, sy, lossPay, cardIn);
  c.restore();

  // Edges.
  const sinceHit = tick - s.hitTick;
  if (!ended && sinceHit >= 0 && sinceHit < 24) paintEdge(c, "255,77,94", 0.45 * (1 - sinceHit / 24));
  const lastClose = [...s.pops].reverse().find((p) => p.k === 2);
  const closeEdge = !ended && lastClose && tick - lastClose.t >= 0 && tick - lastClose.t < 24 ? 0.3 * (1 - (tick - lastClose.t) / 24) : 0;
  // A strike's cyan edge flash (and a close call's).
  const strikeEdge = !ended && flash ? (0.35 * flash) / 0.6 : 0;
  paintEdge(c, "79,227,255", Math.max(closeEdge, strikeEdge));
  if (win && winPay > 0) paintEdge(c, "242,199,92", 0.28 * ease(winPay));
  if (loss) paintEdge(c, "255,90,110", lossMoment ? 0.55 : 0.55 - 0.25 * ease(lossPay));

  // The HUD (screen px) and the RUN BANKED card.
  const lastHitPop = [...s.pops].reverse().find((p) => p.k === 1 || p.k === 4);
  const lost = s.hits;
  const hud: HudView = {
    hitsMax: s.lv.hits,
    hitsLeft: Math.max(0, s.lv.hits - lost),
    breaking: lost > 0 && (loss || (lastHitPop && tick - lastHitPop.t < 90)) ? s.lv.hits - lost : -1,
    secs: (Math.floor(stormSurvived(s) / 6) / 10).toFixed(1),
    secsColour: win ? GOLD : loss && !lossMoment ? "#FFB3BC" : GOLD_PALE,
    stage: stormStage(Math.max(0, stormSurvived(s) - (ended ? 1 : 0))),
    left: heard ? stillIn : null,
  };
  c.save();
  c.scale(1 / sp, 1 / sp);
  const bw = W * sp;
  const bh = H * sp;
  paintHud(c, bw, hud, low);
  if (cardIn > 0) {
    c.fillStyle = `rgba(3,4,9,${(0.5 * cardIn).toFixed(3)})`;
    c.fillRect(0, 0, bw, bh);
    paintBanked(c, bw, Math.round(bh * (bh < 700 ? 0.17 : 0.24)), s, cardIn);
  }
  c.restore();
  c.restore();
}

/* ============================== The finishes ============================== */

/** Gold light through the parted front, in shafts down onto the plain (the win). */
function paintDawn(c: Ctx, k: number): void {
  if (k <= 0) return;
  c.fillStyle = radial(c, 195, -30, 10, 420, [[0, `rgba(255,224,150,${(0.55 * k).toFixed(3)})`], [1, "rgba(255,224,150,0)"]]);
  c.fillRect(0, 0, W, H);
  for (let s = 0; s < 4; s++) {
    const x = 90 + s * 75;
    c.fillStyle = `rgba(255,230,170,${(0.07 * k).toFixed(3)})`;
    c.beginPath();
    c.moveTo(x - 14, 0);
    c.lineTo(x + 14, 0);
    c.lineTo(x + 70 + s * 8, H);
    c.lineTo(x + 10 + s * 8, H);
    c.closePath();
    c.fill();
  }
}

/** A warning that never struck: its bands fade and their charge drains up into the front. */
function drawDrain(c: Ctx, th: StormThreat, t: number, alpha: number): void {
  if (alpha <= 0) return;
  const rects: [Rect, boolean][] = [];
  if (th.k === STORM_BOLT) rects.push([boltRect(th), false]);
  else for (let l = 0; l < STORM_LANE_COUNT; l++) if (th.w & (1 << l)) rects.push([laneRect(th.x === 1, l), th.x === 1]);
  c.save();
  c.globalAlpha = alpha;
  for (const [[x, y, w, h], rows] of rects) {
    c.fillStyle = "rgba(242,199,92,0.07)";
    c.fillRect(x, y, w, h);
    dash(c, [7, 5]);
    c.strokeStyle = "rgba(255,214,110,0.22)";
    c.lineWidth = 1.5;
    c.strokeRect(x + 1, y + 1, w - 2, h - 2);
    dash(c, []);
    c.fillStyle = "rgba(255,226,140,0.55)";
    for (let k = 0; k < 5; k++) {
      if (rows) {
        const xx = W - ((t * 160 + k * 90 + y) % W);
        c.fillRect(xx, y + h / 2 - 1, 14, 2);
      } else {
        const yy = H - ((t * 160 + k * 150 + x) % (H - TOP));
        c.fillRect(x + w / 2 - 1, yy, 2, 14);
      }
    }
  }
  c.restore();
}

/** An orange spark fizzling out (the win). */
function drawFizz(c: Ctx, th: StormThreat, tick: number, k: number): void {
  if (k >= 1) return;
  const at = stormThreatAt(th, tick);
  const x = at.x / 256;
  const y = at.y / 256;
  c.lineWidth = 1.5;
  c.strokeStyle = `rgba(255,200,140,${(0.8 * (1 - k)).toFixed(3)})`;
  for (let j = 0; j < 7; j++) {
    const a = (j / 7) * TAU + x;
    const r = 6 + k * 18;
    c.beginPath();
    c.moveTo(x + Math.cos(a) * r * 0.5, y + Math.sin(a) * r * 0.5);
    c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
    c.stroke();
  }
}

/** The win's payoff: the charge rolling out over the plain, rays off the spark, gold rising, STORM OUTLASTED. */
function paintWinPayoff(c: Ctx, s: StormState, x: number, y: number, t: number, k: number, cardIn: number, still: boolean): void {
  if (k <= 0) return;
  const e = ease(k);
  c.save();
  for (let j = 0; j < 3; j++) {
    const r = 70 + j * 120 + (still ? 40 : (t * 60) % 120);
    c.strokeStyle = `rgba(255,226,140,${((0.5 - j * 0.14) * e).toFixed(3)})`;
    c.lineWidth = 3 - j * 0.6;
    c.beginPath();
    c.arc(x, y, r * (0.4 + 0.6 * e), 0, TAU);
    c.stroke();
  }
  for (let j = 0; j < 12; j++) {
    const a = (j / 12) * TAU + (still ? 0 : t * 0.3);
    const len = 90 * e;
    c.strokeStyle = linear(c, x, y, x + Math.cos(a) * len, y + Math.sin(a) * len, [[0, `rgba(255,240,190,${(0.7 * e).toFixed(3)})`], [1, "rgba(255,240,190,0)"]]);
    c.lineWidth = j % 2 ? 2 : 4;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len);
    c.stroke();
  }
  for (let j = 0; j < 26; j++) {
    const px = hash(j, 70) * W;
    const py = H - 20 - ((hash(j, 71) * 700 + (still ? 0 : t * 70)) % 700);
    c.fillStyle = `rgba(255,214,110,${(0.7 * hash(j, 72) * e).toFixed(3)})`;
    c.beginPath();
    c.arc(px, py, 1.5 + hash(j, 73) * 1.5, 0, TAU);
    c.fill();
  }
  if (cardIn < 1) {
    c.globalAlpha = e * (1 - cardIn);
    const ly = y - 82 < TOP + 30 ? y + 70 : y - 82;
    label(c, "STORM OUTLASTED", clamp(x, 110, W - 110), ly, 22, GOLD);
  }
  void s;
  c.restore();
}

/** The loss's moment: the bolt lands dead on the spark, its lane flares red-white, a white-hot burst and a shock ring. */
function paintStrike(c: Ctx, s: StormState, x: number, y: number, t: number, low: boolean): void {
  for (const th of strikersAt(s)) {
    if (th.k === STORM_LANES) {
      const rows = th.x === 1;
      for (let l = 0; l < STORM_LANE_COUNT; l++) {
        if (!(th.w & (1 << l))) continue;
        const [x0, y0, w, h] = laneRect(rows, l);
        const p = rows ? y : x;
        if (p >= (rows ? y0 : x0) - STORM_SPARK_R && p <= (rows ? y0 + h : x0 + w) + STORM_SPARK_R) {
          c.fillStyle = "rgba(255,77,94,0.35)";
          c.fillRect(x0, y0, w, h);
        }
      }
    } else if (th.k === STORM_BOLT) {
      const [x0, y0, w, h] = boltRect(th);
      c.fillStyle = "rgba(255,77,94,0.35)";
      c.fillRect(x0, y0, w, h);
    }
  }
  c.fillStyle = radial(c, x, y, 4, 110, [[0, "rgba(255,255,255,1)"], [0.22, "rgba(255,225,230,0.95)"], [0.55, "rgba(255,77,94,0.5)"], [1, "rgba(255,77,94,0)"]]);
  c.beginPath();
  c.arc(x, y, 110, 0, TAU);
  c.fill();
  c.strokeStyle = "rgba(255,255,255,0.95)";
  c.lineWidth = 4;
  c.beginPath();
  c.arc(x, y, 54, 0, TAU);
  c.stroke();
  c.strokeStyle = RED;
  c.lineWidth = 3;
  for (let k = 0; k < 12; k++) {
    const a = (k / 12) * TAU + 0.2;
    const r1 = 62 + hash(k, 9) * 26;
    c.beginPath();
    c.moveTo(x + Math.cos(a) * 58, y + Math.sin(a) * 58);
    c.lineTo(x + Math.cos(a) * r1, y + Math.sin(a) * r1);
    c.stroke();
  }
  glowOn(c, WHITE, 16, low);
  c.strokeStyle = WHITE;
  c.lineWidth = 5;
  c.lineJoin = "round";
  jag(c, x, TOP, y, 14, 77 + Math.floor(t * 20), false);
  glowOff(c);
}

/** The struck lanes' burn (the loss's payoff), under the veil-less plain. */
function paintScorch(c: Ctx, s: StormState, k: number): void {
  for (const th of strikersAt(s)) {
    const rects: Rect[] = [];
    if (th.k === STORM_LANES) {
      for (let l = 0; l < STORM_LANE_COUNT; l++) if (th.w & (1 << l)) rects.push(laneRect(th.x === 1, l));
    } else if (th.k === STORM_BOLT) rects.push(boltRect(th));
    for (const [x, y, w, h] of rects) {
      c.fillStyle = `rgba(0,0,0,${(0.42 * k).toFixed(3)})`;
      c.fillRect(x, y, w, h);
      c.strokeStyle = `rgba(255,120,60,${(0.25 * k).toFixed(3)})`;
      c.lineWidth = 1.5;
      if (th.x === 1 && th.k === STORM_LANES) jag(c, y + h / 2, x, x + w, h * 0.2, Math.round(y) * 31 + 4, true);
      else jag(c, x + w / 2, y, y + h, w * 0.2, Math.round(x) * 31 + 4, false);
    }
  }
}

/** The loss's payoff: a scorched crater with a hot rim where the spark stood, its embers scattered, STRUCK DOWN. */
function paintCrater(c: Ctx, s: StormState, x: number, y: number, k: number, cardIn: number): void {
  const e = ease(k);
  c.save();
  c.fillStyle = radial(c, x, y, 4, 46, [[0, `rgba(0,0,0,${(0.85 * e).toFixed(3)})`], [0.6, `rgba(30,10,8,${(0.6 * e).toFixed(3)})`], [1, "rgba(0,0,0,0)"]]);
  c.beginPath();
  c.arc(x, y, 46, 0, TAU);
  c.fill();
  c.strokeStyle = `rgba(255,110,70,${(0.7 * e).toFixed(3)})`;
  c.lineWidth = 2;
  c.beginPath();
  for (let j = 0; j <= 20; j++) {
    const a = (j / 20) * TAU;
    const r = 20 + hash(j % 20, 51) * 7;
    if (j) c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
    else c.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
  }
  c.stroke();
  for (let j = 0; j < 26; j++) {
    const a = hash(j, 80) * TAU;
    const r = (26 + hash(j, 81) * 80) * (0.5 + 0.5 * e);
    const ex = x + Math.cos(a) * r;
    const ey = y + Math.sin(a) * r * 0.75 + hash(j, 82) * 40 * e;
    const lk = hash(j, 83);
    c.fillStyle = radial(c, ex, ey, 0, 5 + lk * 4, [[0, `rgba(255,${Math.round(150 + lk * 90)},${Math.round(80 + lk * 60)},${((0.5 + 0.5 * lk) * e).toFixed(3)})`], [1, "rgba(255,90,60,0)"]]);
    c.fillRect(ex - 9, ey - 9, 18, 18);
  }
  if (cardIn < 1) {
    c.globalAlpha = e * (1 - cardIn);
    const ly = y - 80 < TOP + 30 ? y + 70 : y - 80;
    label(c, `STRUCK DOWN · ${(Math.floor(s.endTick / 6) / 10).toFixed(1)} s`, clamp(x, 130, W - 130), ly, 20, "#FF8A96");
  }
  c.restore();
}


/**
 * The Storm's entry in the shared arcade effects layer (Joulz, 18 Dec 2026; presentation only). The renderer draws all of
 * its own juice and finishes to the signed mockup, so it declares no shared success events; its miss (hits) is wired
 * to the shared miss effect (the faint red edge pulse, no puff), as every active arcade game's is. Read only.
 */
export const STORM_FX: ArcadeFxSpec<StormState> = {
  game: "storm",
  world: "space",
  width: STORM_WORLD_W,
  height: STORM_WORLD_H,
  shake: false,
  edgeGlow: false,
  events: [],
  misses: [{ count: (s) => s.hits }],
};

/** The sim game with this art (what the stage and stills draw), through the shared miss effect. */
export function stormArtGame(level?: Level | null, rev: StormRev = STORM_REV): ArcadeGame<StormState, ArcadeInputEvent | null> {
  return { ...stormGameFor(level, rev), draw: withArcadeFx(STORM_FX, drawStorm) };
}

/* ============================ The reveal's run picture ============================ */

/** The storm's five stages as the path and timeline colour them (pale gold to red). */
export const STORM_STAGE_PATH = ["#FFF3CF", "#FFE08A", "#F9C25E", "#FA9B4E", "#FF6A4A"] as const;

/** stormRev 3's three storms, in the same colours. */
export const STORM_THREE_PATH = [STORM_STAGE_PATH[0], STORM_STAGE_PATH[2], STORM_STAGE_PATH[4]] as const;

/** The run picture's colours (the legend in the reveal reads them from here, so the DOM never names a colour). */
export const STORM_RUN_COLOURS = { path: STORM_STAGE_PATH[2], cell: GOLD, missed: "rgba(242,199,92,0.6)", hit: RED, close: CYAN, spark: GOLD_PALE } as const;

/** What the run picture needs (src/lib/duel/storm.ts `stormRunSummary` gives it). */
export interface StormRunPictureData {
  path: readonly { tick: number; x: number; y: number }[];
  hitMarks: readonly { tick: number; x: number; y: number }[];
  closeMarks: readonly { tick: number; x: number; y: number }[];
  cellMarks: readonly { tick: number; x: number; y: number; taken: boolean }[];
  outlasted: boolean;
  survived: number;
  stage: number;
  /** The replayed state's revision picks the picture's ground: stormRev 2's rounds are drawn on the field they were played on. */
  state?: { rev: number; lived?: readonly number[] };
}

/** The arena the picture shows (the world below the HUD band), world px. */
export const STORM_ARENA_H = STORM_H - STORM_TOP;

/**
 * Where a numbered hit (drawn at `k` times its plain size) goes when others stand on its spot: the nearest free place
 * inside the arena, or its own when none is free. It ends whatever is placed (three hits by the right edge once sent it
 * stepping between two taken spots for ever, and the reveal froze the page).
 */
function clearOfHits(placed: readonly [number, number][], x: number, y: number, k: number): [number, number] {
  let best: [number, number] = [x, y];
  let far = Infinity;
  for (let i = -4; i <= 4; i++) {
    for (let j = -4; j <= 4; j++) {
      const at: [number, number] = [x + i * 40 * k, y + j * 40 * k];
      const d = Math.hypot(i, j);
      if (d >= far || at[0] < 20 * k || at[0] > W - 20 * k || at[1] < TOP + 20 * k || at[1] > H - 20 * k) continue;
      if (placed.some(([px, py]) => Math.abs(px - at[0]) < 36 * k && Math.abs(py - at[1]) < 36 * k)) continue;
      best = at;
      far = d;
    }
  }
  return best;
}

/**
 * The reveal's picture of a run (display only), drawn on the game's own plain: the spark's path coloured by the storm
 * stage it was run in, the start ringed and an outlasted run's end lit, every gold cell that appeared (taken bright,
 * missed as a dashed outline), each close call a cyan ring, each hit a numbered red burst. Drawn into `size` (CSS px)
 * at the arena's own shape, centred.
 */
export function drawStormRunPicture(ctx: CanvasRenderingContext2D, d: StormRunPictureData, size: CanvasSize): void {
  const c = ctx;
  const s = Math.min(size.width / W, size.height / STORM_ARENA_H);
  const ox = (size.width - W * s) / 2;
  const oy = (size.height - STORM_ARENA_H * s) / 2;
  c.save();
  c.clearRect(0, 0, size.width, size.height);
  c.save();
  c.translate(ox, oy);
  c.scale(s, s);
  c.translate(0, -TOP);
  c.beginPath();
  c.rect(0, TOP, W, H - TOP);
  c.clip();
  const signed = (d.state?.rev ?? 1) >= STORM_REV_SURVIVAL;
  const three = (d.state?.rev ?? 1) >= STORM_REV_THREE;
  if (signed) paintStormField(c);
  else {
    paintGroundStill(c, 0, W, H, d.outlasted ? 0.5 : 0.25);
    c.fillStyle = "rgba(3,4,9,0.45)";
    c.fillRect(0, TOP, W, H - TOP);
  }
  c.lineJoin = "round";
  c.lineCap = "round";
  c.globalAlpha = 0.8;
  c.lineWidth = 3.2;
  for (let i = 1; i < d.path.length; i++) {
    const a = d.path[i - 1]!;
    const b = d.path[i]!;
    // stormRev 3: nothing joins where it was struck out of a storm to where it came back.
    if (three && b.tick - a.tick > 60) continue;
    c.strokeStyle = three ? STORM_THREE_PATH[stormThreeOf(b.tick)]! : STORM_STAGE_PATH[stormStage(b.tick) - 1]!;
    c.beginPath();
    c.moveTo(a.x, a.y);
    c.lineTo(b.x, b.y);
    c.stroke();
  }
  c.globalAlpha = 1;
  for (const cell of d.cellMarks) {
    if (signed) {
      paintStormCellMark(c, cell.x, cell.y, cell.taken);
      continue;
    }
    c.save();
    c.translate(cell.x, cell.y);
    c.rotate(Math.PI / 4);
    if (cell.taken) {
      c.shadowColor = GOLD;
      c.shadowBlur = 10;
      c.fillStyle = GOLD;
      c.fillRect(-8, -8, 16, 16);
    } else {
      c.strokeStyle = STORM_RUN_COLOURS.missed;
      dash(c, [4, 3]);
      c.lineWidth = 2;
      c.strokeRect(-8, -8, 16, 16);
      dash(c, []);
    }
    c.restore();
  }
  c.strokeStyle = CYAN;
  c.lineWidth = 3.5;
  for (const cl of d.closeMarks) {
    c.beginPath();
    c.arc(cl.x, cl.y, 13, 0, TAU);
    c.stroke();
  }
  const placed: [number, number][] = [];
  // Larger on a small picture, so the number in it stays 10 px.
  const hitK = Math.max(1, 10 / (17 * s));
  d.hitMarks.forEach((h, k) => {
    const [x, y] = clearOfHits(placed, clamp(h.x, 20 * hitK, W - 20 * hitK), clamp(h.y, TOP + 20 * hitK, H - 20 * hitK), hitK);
    placed.push([x, y]);
    c.fillStyle = RED;
    c.beginPath();
    for (let j = 0; j < 16; j++) {
      const r = (j % 2 ? 9 : 19) * hitK;
      const a = (j / 16) * TAU;
      if (j) c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
      else c.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
    }
    c.closePath();
    c.fill();
    c.font = `900 ${17 * hitK}px ${FONT}`;
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillStyle = WHITE;
    c.fillText(String(k + 1), x, y + 1);
  });
  const start = d.path[0];
  if (start) {
    c.strokeStyle = "rgba(255,255,255,0.8)";
    c.lineWidth = 2.5;
    c.beginPath();
    c.arc(start.x, start.y, 8, 0, TAU);
    c.stroke();
  }
  const end = d.path[d.path.length - 1];
  if (end && d.outlasted) {
    c.fillStyle = radial(c, end.x, end.y, 2, 34, [[0, "rgba(255,240,190,0.9)"], [1, "rgba(242,199,92,0)"]]);
    c.fillRect(end.x - 34, end.y - 34, 68, 68);
    c.fillStyle = WHITE;
    c.beginPath();
    c.arc(end.x, end.y, 8, 0, TAU);
    c.fill();
  }
  c.restore();
  c.strokeStyle = signed ? "rgba(79,227,255,0.35)" : "rgba(242,199,92,0.4)";
  c.lineWidth = 1;
  c.strokeRect(ox + 0.5, oy + 0.5, W * s - 1, STORM_ARENA_H * s - 1);
  c.restore();
}

/** The timeline's height (CSS px). */
export const STORM_TIMELINE_H = 46;

/** The run's timeline: the 90 s in its five storm stages (stormRev 3: its three storms, each filled as far as it was lasted), with every gold cell, close call and hit on it. */
export function drawStormTimeline(ctx: CanvasRenderingContext2D, d: StormRunPictureData, width: number): void {
  const c = ctx;
  const y0 = 20;
  const bh = 12;
  c.save();
  c.clearRect(0, 0, width, STORM_TIMELINE_H);
  const lived = d.state?.lived;
  const stages = lived ? STORM_THREE_STORMS : 5;
  const stageW = width / stages;
  let font = 11;
  c.font = `700 ${font}px ${FONT}`;
  while (font > 10 && c.measureText("STORM 5").width > stageW - 4) c.font = `700 ${--font}px ${FONT}`;
  c.textBaseline = "alphabetic";
  c.textAlign = "center";
  const secs = d.survived / 60;
  for (let i = 0; i < stages; i++) {
    const x = i * stageW;
    const reached = (i * 90) / stages < secs || (lived?.[i] ?? 0) > 0;
    c.fillStyle = lived ? STORM_THREE_PATH[i]! : STORM_STAGE_PATH[i]!;
    c.globalAlpha = reached ? 0.5 : 0.12;
    c.fillRect(x + 1, y0, stageW - 2, bh);
    c.globalAlpha = 1;
    c.fillStyle = reached ? "#D6DEEE" : "#6E7896";
    c.fillText(`STORM ${i + 1}`, x + stageW / 2, 12);
  }
  // The line runs as far as the spark lasted: once, or in each of the three storms.
  const ends = lived ? lived.map((n, i) => (i + n / (STORM_RUN_TICKS / stages)) * stageW) : [(Math.min(STORM_RUN_TICKS, d.survived) / STORM_RUN_TICKS) * width];
  c.fillStyle = "rgba(255,255,255,0.85)";
  ends.forEach((end, i) => c.fillRect(i * stageW, y0 + bh / 2 - 1.5, end - i * stageW, 3));
  const tx = (tick: number) => clamp((tick / STORM_RUN_TICKS) * width, 4, width - 4);
  for (const cell of d.cellMarks) {
    c.save();
    c.translate(tx(cell.tick), y0 + bh / 2);
    c.rotate(Math.PI / 4);
    c.fillStyle = cell.taken ? GOLD : "rgba(242,199,92,0.35)";
    c.strokeStyle = "rgba(4,5,10,0.8)";
    c.lineWidth = 1;
    c.fillRect(-3.5, -3.5, 7, 7);
    c.strokeRect(-3.5, -3.5, 7, 7);
    c.restore();
  }
  c.strokeStyle = CYAN;
  c.lineWidth = 2;
  for (const cl of d.closeMarks) {
    c.beginPath();
    c.arc(tx(cl.tick), y0 + bh + 9, 4, 0, TAU);
    c.stroke();
  }
  c.fillStyle = RED;
  for (const h of d.hitMarks) {
    c.beginPath();
    c.arc(tx(h.tick), y0 + bh + 9, 5, 0, TAU);
    c.fill();
  }
  ends.forEach((end, i) => {
    if (lived && !lived[i]) return;
    c.fillStyle = (lived ? end >= (i + 1) * stageW : d.outlasted) ? GOLD_PALE : RED;
    c.fillRect(clamp(end - 2, 0, width - 4), y0 - 3, 4, bh + 6);
  });
  c.restore();
}
