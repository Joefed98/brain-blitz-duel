/**
 * Puck Rush live on the room's TV, as Rally's is (docs/design/mockups-dec-2026/live-match, 9A): the phones' table on its side, the
 * first seat on the left, each end and stick in its player's own room colour, the goals large on the glass. Every piece is the
 * size the sim collides it at. Display only.
 */
import { inkAt } from "@/lib/arcade/pixelStage.renderer";
import { PR3_TRIAL, PR_HL, PR_HW, PR_PR, PR_U } from "@/lib/arcade/puckrush";
import type { Watched } from "../../field/watch";
import { PUCK_RUSH_LIVE_GOAL, PUCK_RUSH_LIVE_PLAY, PUCK_RUSH_LIVE_SERVE, puckRushLiveMouth, type PuckRushLiveState } from "./game";
import { PUCK_RUSH_LIVE_TUNING as T } from "./tuning";

type Ctx = CanvasRenderingContext2D;
export type TvTrail = { x: number; y: number; at: number }[];
export interface PuckRushTvTable {
  seen: Watched<PuckRushLiveState>;
  /** The players' colours, left then right. */
  inks: readonly [string, string];
  points: readonly [number, number];
  /** The seat whose goal just went in, and how much of its light is left. */
  won: 0 | 1 | null;
  glow: number;
  /** Where the puck has lately been, oldest first, in the sim's units; kept by the caller. */
  trail: TvTrail;
  now: number;
  size: { width: number; height: number };
}

const GONE = "#66708C";
const HW = PR_HW / PR_U;
const HL = PR_HL / PR_U;
const RAIL = 0.1;
const STICK = PR3_TRIAL.stickR / PR_U;
const PUCK = PR_PR / PR_U;
const MOUTH = puckRushLiveMouth(T) / PR_U;
const TRAIL_MS = 220;

/** The table changes only with a goal or a player going: painted once each time. */
let floor: { key: string; canvas: HTMLCanvasElement } | null = null;

function paint(c: Ctx, w: number, h: number, k: number, { inks, points, seen }: PuckRushTvTable): void {
  const [cx, cy] = [w / 2, h / 2];
  const ink = (seat: 0 | 1) => (seen.quiet[seat] != null ? GONE : inks[seat]);
  c.fillStyle = "#05060F";
  c.fillRect(0, 0, w, h);
  const [l, t, lw, lh] = [cx - HL * k, cy - HW * k, 2 * HL * k, 2 * HW * k];
  // The rails: dark lacquer with a line of light along each, each end in its player's colour.
  c.fillStyle = "#141A3A";
  c.beginPath();
  c.roundRect(l - RAIL * k, t - RAIL * k, lw + 2 * RAIL * k, lh + 2 * RAIL * k, 0.09 * k);
  c.fill();
  const glass = c.createRadialGradient(cx, cy, 0, cx, cy, lw * 0.6);
  glass.addColorStop(0, "#2F63F0");
  glass.addColorStop(1, "#0A2CB8");
  c.fillStyle = glass;
  c.fillRect(l, t, lw, lh);
  c.fillStyle = "rgba(3,10,60,0.55)";
  const gap = 0.125 * k;
  for (let x = l + gap / 2; x < l + lw; x += gap)
    for (let y = t + gap / 2; y < t + lh; y += gap) {
      c.beginPath();
      c.arc(x, y, Math.max(0.8, 0.008 * k), 0, 7);
      c.fill();
    }
  for (const seat of [0, 1] as const) {
    const g = c.createLinearGradient(seat ? l + lw : l, 0, seat ? l + lw * 0.72 : l + lw * 0.28, 0);
    g.addColorStop(0, inkAt(ink(seat), 0.5));
    g.addColorStop(1, inkAt(ink(seat), 0));
    c.fillStyle = g;
    c.fillRect(l, t, lw, lh);
  }
  c.font = `900 ${0.95 * k}px Archivo, sans-serif`;
  if ("fontStretch" in c) (c as { fontStretch: string }).fontStretch = "expanded";
  c.textAlign = "center";
  c.textBaseline = "middle";
  for (const seat of [0, 1] as const) {
    c.fillStyle = inkAt(ink(seat), 0.5);
    c.fillText(String(points[seat]), cx + (seat ? 1 : -1) * 0.85 * k, cy + 0.03 * k);
  }
  c.strokeStyle = "rgba(200,232,255,0.85)";
  c.lineWidth = 0.016 * k;
  c.beginPath();
  c.moveTo(cx, t);
  c.lineTo(cx, t + lh);
  c.moveTo(cx + 0.34 * k, cy);
  c.arc(cx, cy, 0.34 * k, 0, Math.PI * 2);
  for (const side of [-1, 1]) {
    c.moveTo(cx + side * HL * k, cy - 0.52 * k);
    c.arc(cx + side * HL * k, cy, 0.52 * k, -Math.PI / 2, Math.PI / 2, side > 0);
  }
  c.stroke();
  c.lineCap = "round";
  c.save();
  c.shadowBlur = 0.1 * k;
  const line = (x1: number, y1: number, x2: number, y2: number, colour: string, wide: number) => {
    c.strokeStyle = c.shadowColor = colour;
    c.lineWidth = wide * k;
    c.beginPath();
    c.moveTo(x1, y1);
    c.lineTo(x2, y2);
    c.stroke();
  };
  for (const y of [t, t + lh]) line(l, y, l + lw, y, "#5EF0C0", 0.018);
  for (const seat of [0, 1] as const) {
    const x = seat ? l + lw : l;
    for (const side of [-1, 1]) line(x, cy + side * MOUTH * k, x, cy + side * HW * k, "#5EF0C0", 0.018);
    // The goal: the gap the sim leaves, dark through the rail, its posts in the player's colour.
    c.shadowBlur = 0;
    c.fillStyle = "#03040B";
    c.fillRect(seat ? x : x - RAIL * k, cy - MOUTH * k, RAIL * k, 2 * MOUTH * k);
    c.shadowBlur = 0.14 * k;
    line(seat ? x + RAIL * k : x - RAIL * k, cy - MOUTH * k, seat ? x + RAIL * k : x - RAIL * k, cy + MOUTH * k, ink(seat), 0.035);
  }
  c.restore();
}

/** A round piece seen from above: its shade, its body and the light on it. */
function piece(c: Ctx, x: number, y: number, r: number, colour: string, lit: boolean): void {
  c.fillStyle = "rgba(0,4,30,0.5)";
  c.beginPath();
  c.arc(x + r * 0.12, y + r * 0.18, r, 0, 7);
  c.fill();
  c.save();
  if (lit) {
    c.shadowColor = colour;
    c.shadowBlur = r * 0.9;
  }
  c.fillStyle = colour;
  c.beginPath();
  c.arc(x, y, r, 0, 7);
  c.fill();
  c.restore();
  const g = c.createRadialGradient(x - r * 0.3, y - r * 0.4, 0, x, y, r);
  g.addColorStop(0, "rgba(255,255,255,0.45)");
  g.addColorStop(0.5, "rgba(255,255,255,0)");
  g.addColorStop(1, "rgba(0,0,20,0.45)");
  c.fillStyle = g;
  c.beginPath();
  c.arc(x, y, r, 0, 7);
  c.fill();
}

/** Draws in the canvas's own pixels. */
export function drawPuckRushTv(c: Ctx, table: PuckRushTvTable): void {
  const { seen, inks, points, won, glow, trail, now, size: { width: w, height: h } } = table;
  const k = Math.min(w / (2 * (HL + RAIL) + 0.08), h / (2 * (HW + RAIL) + 0.08));
  const px = (y: number) => w / 2 + (y / PR_U) * k;
  const py = (x: number) => h / 2 + (x / PR_U) * k;
  const key = [w, h, ...inks, ...points, ...seen.quiet.map((q) => q != null)].join("|");
  if (floor?.key !== key) {
    const canvas = floor?.canvas ?? document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    paint(ctx, w, h, k, table);
    floor = { key, canvas };
  }
  c.drawImage(floor.canvas, 0, 0);
  if (won !== null && glow > 0) {
    // The goal's light spreads from the end it went in.
    const x = w / 2 + (won ? -1 : 1) * HL * k;
    const g = c.createRadialGradient(x, h / 2, 0, x, h / 2, 2.2 * k);
    g.addColorStop(0, inkAt(inks[won], 0.9 * glow));
    g.addColorStop(1, inkAt(inks[won], 0));
    c.fillStyle = g;
    c.fillRect(w / 2 - HL * k, h / 2 - HW * k, 2 * HL * k, 2 * HW * k);
  }

  const mix = (p: number, q: number) => p + (q - p) * seen.share;
  const { a, b } = seen;
  for (const seat of [0, 1] as const) {
    const gone = seen.quiet[seat] != null;
    const way = seat ? -1 : 1;
    const x = px(way * mix(a.sticks[seat].y, b.sticks[seat].y));
    const y = py(way * mix(a.sticks[seat].x, b.sticks[seat].x));
    piece(c, x, y, STICK * k, gone ? "#7C86A4" : inks[seat], !gone);
    piece(c, x, y, STICK * k * 0.42, gone ? "#9AA4C0" : inks[seat], false);
  }

  // A new puck drops onto its spot: it is never drawn as a move there.
  const whole = a.phase === b.phase || b.phase === PUCK_RUSH_LIVE_PLAY ? seen.share : 0;
  const puck = { x: a.x + (b.x - a.x) * whole, y: a.y + (b.y - a.y) * whole };
  if (a.phase !== PUCK_RUSH_LIVE_PLAY) trail.length = 0;
  else trail.push({ ...puck, at: now });
  while (trail.length && now - trail[0]!.at > TRAIL_MS) trail.shift();
  if (seen.over && a.phase !== PUCK_RUSH_LIVE_GOAL) return;
  c.lineCap = "round";
  for (let i = 1; i < trail.length; i++) {
    c.strokeStyle = `rgba(190,232,255,${(i / trail.length) * 0.6})`;
    c.lineWidth = 2 * PUCK * k * (i / trail.length);
    c.beginPath();
    c.moveTo(px(trail[i - 1]!.y), py(trail[i - 1]!.x));
    c.lineTo(px(trail[i]!.y), py(trail[i]!.x));
    c.stroke();
  }
  const drop = a.phase === PUCK_RUSH_LIVE_SERVE ? Math.min(1, Math.max(0, a.until - a.tick) / T.serveTicks) : 0;
  const r = PUCK * k * (1 + 0.5 * drop);
  c.globalAlpha = 1 - 0.6 * drop;
  piece(c, px(puck.y), py(puck.x), r, "#F4264A", false);
  c.strokeStyle = "#FFFFFF";
  c.lineWidth = r * 0.24;
  c.beginPath();
  c.arc(px(puck.y), py(puck.x), r * 0.52, 0, 7);
  c.stroke();
  c.globalAlpha = 1;
}
