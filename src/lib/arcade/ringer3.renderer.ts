/**
 * Ringer's comeback art (alleyRollRev 3; display only, the sim is ringer3.ts): the signed gallery's funfair cabinet
 * (docs/mockups/retired-return-dec-2026/alleyroll/ on draft PR 754) drawn through the one camera in ringer3Layout.ts.
 *
 * Two layers, so the 3D view and this 2D fallback draw the same game:
 *  - `drawRinger3World`: the cabinet itself (the night fair, the lane with its speed lanes, the leaning board with the
 *    tower, the pockets, the turning ring of cups and the called cup, the marquee, the ball). The 2D fallback when the
 *    3D view isn't drawing (reduced motion, Battery saver, a low-end phone, no WebGL, the switch off).
 *  - `drawRinger3Overlay`: everything over the world in both modes (the pills, the ring's turn arrow, the ×2 badge,
 *    Boost / Pin / Reverses / Dead panel / Bank tags, Easy's aim guide, the coach, the in-world finishes with the gold
 *    win edge or the red loss edge) and the controls bar under the world (the balls left and a one-line hint).
 *
 * Every target is the sim's collision shape projected through the camera: the tower's terraces at their rims, the
 * pockets at their catch radius, each ring cup's rim at the level's catch radius plus the ball's (a cup takes a ball
 * that comes down inside it whole), the ball at its radius and height (CLAUDE.md rule 3).
 */
import { drawRingerLook, rlSignedLook } from "./ringerLook.renderer";
import type { ArcadeGame, ArcadeInputEvent, CanvasSize } from "./engine";
import {
  AR2_CUPS, AR2_POCKETS, AR2_POCKET_R, AR_BALLS, AR_BALL_R, AR_BOARD_D, AR_BOARD_HALF, AR_FLY, AR_LANE_HALF, AR_RAMP_Y, AR_ROLL, AR_SHOW,
  AR_WAIT, type ArBall, type ArState,
} from "./alleyroll";
import {
  AR3_CALLED_POINTS, AR3_CORE_FULL, AR3_F_BANK, AR3_F_BOOST, AR3_F_CALLED, AR3_F_DEAD, AR3_F_PIN, AR3_LANES, AR3_LANE_Y0, AR3_LANE_Y1, AR3_LEVELS,
  AR3_LEVEL_NAMES, AR3_PANEL_EDGE, AR3_PIN_R, AR3_PIN_Y, AR3_RING_CUPS, AR3_RING_CX, AR3_RING_CY, AR3_RING_H, AR3_STREAK_AT, ar3Cups, ar3LaneLit,
  ALLEYROLL_REV_COMEBACK, ALLEYROLL_REV_SUM, AR4_DIV, AR4_FULL, arBoardPoints, ar3RingDir, ar3Totals, ringer3Game, type Ar3Level, type Ar3State,
} from "./ringer3";
import { R3_LAMPS, r3Board, r3Camera, r3Lane, r3LampOn, r3Screen } from "./ringer3Layout";
import type { CameraMatrices, Vec3 } from "@/lib/three/projection";

const FONT = "'Archivo', system-ui, sans-serif";
export const R3_MAROON = "#4a0a16";
/** The cabinet's lacquer (the marquee box, the board's frame). */
const R3_LACQUER = "#6a1424";
export const R3_CREAM = "#f1e3c4";
export const R3_GOLD = "#F6C445";
const BALL_BLUE = "#2f6bff";
const CYAN = "#3fe8ff";
const LOSS_RED = "#e2364a";

/** The controls bar under the world (the gallery's: 104 px on a tall phone, 92 on a short one). */
export function r3BarHeight(h: number): number {
  return h >= 700 ? 104 : 92;
}

/** The view state the stage shares with the renderer: the waiting ball's release, the live swipe and the size drawn. */
export interface R3View {
  release: number;
  /** The live swipe (world-box px), for Easy's aim guide and the coach's line. */
  swipe: { x: number; y: number }[] | null;
  /** The canvas size last drawn (px): the pointer maps through the same camera. */
  size: { width: number; height: number; foot?: number };
  /** How much of the canvas's foot lies under the phone's home bar (px; SceneFoot). */
  foot?: number;
  /** The level the round was dealt at (display only: the aim guide). */
  level: Ar3Level;
  /** The round's alleyRollRev (3; from 4 the values a fifth of the size). */
  rev: number;
  /** alleyRollRev 5: the up speed of the swipe under the finger, or of the ball just sent (null: none). */
  power?: number | null;
  /** alleyRollRev 5: when Space went down to charge a roll (performance.now(); null: it isn't held). */
  charge?: number | null;
  /** alleyRollRev 5: whether the 3D view drew the picture last (a touch is read through the view that is showing). */
  three?: boolean;
}

export function r3NewView(level: Ar3Level = "normal", rev: number = ALLEYROLL_REV_COMEBACK): R3View {
  return { release: 0, swipe: null, size: { width: 390, height: 792 }, level, rev };
}

/** The world camera for a canvas of `size` (the bar taken off the bottom). */
export function r3WorldCamera(size: { width: number; height: number }): CameraMatrices {
  return r3Camera(size.width, size.height - r3BarHeight(size.height));
}

const pt = (cam: CameraMatrices, p: Vec3) => r3Screen(cam, p);

/** A board circle (centre, radius, height) as a closed screen path. */
function boardCircle(ctx: CanvasRenderingContext2D, cam: CameraMatrices, cx: number, cy: number, r: number, h: number, steps = 48): void {
  ctx.beginPath();
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    const p = pt(cam, r3Board(cx + r * Math.cos(a), cy + r * Math.sin(a), h));
    if (i === 0) ctx.moveTo(p.x, p.y);
    else ctx.lineTo(p.x, p.y);
  }
  ctx.closePath();
}

function quad(ctx: CanvasRenderingContext2D, pts: { x: number; y: number }[]): void {
  ctx.beginPath();
  pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
  ctx.closePath();
}

/** Where the ball is in the scene (its centre), or null when none is on show. */
export function r3BallPoint(s: ArState, release: number): Vec3 | null {
  const x = s.x / 256;
  const y = s.y / 256;
  if (s.phase === AR_ROLL) return r3Lane(x, y, AR_BALL_R);
  if (s.phase === AR_FLY) return r3Board(x, y, s.z / 256 + AR_BALL_R / 5);
  if (s.phase === AR_SHOW) {
    const last = s.balls.at(-1);
    if (!last || s.tick - s.phaseTick >= 14) return null;
    return r3Board(last.x, last.y, restHeight(last, s.rev) + AR_BALL_R / 5);
  }
  if (s.ended === 0 && s.balls.length < AR_BALLS) return r3Lane(release, 0, AR_BALL_R);
  return null;
}

/** The height a ball comes to rest at for its points (the ring's rim, a terrace, the board). */
export function restHeight(b: ArBall, rev: number = ALLEYROLL_REV_COMEBACK): number {
  const points = b.points * (rev >= ALLEYROLL_REV_SUM ? AR4_DIV : 1);
  if (points >= 60 && points !== 100) return AR3_RING_H;
  return AR2_CUPS.find((c) => c.points === points)?.h ?? 0;
}

/** The ball's drawn radius on screen at a scene point. */
function ballPx(cam: CameraMatrices, p: Vec3): number {
  const a = pt(cam, p);
  const b = pt(cam, [p[0] + AR_BALL_R, p[1], p[2]]);
  return Math.abs(b.x - a.x);
}

/* ================================= The world ================================= */

export function drawNight(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, "#0a0610");
  g.addColorStop(0.6, "#140a14");
  g.addColorStop(1, "#1b1016");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  // The fair behind: soft violet and warm lights, fixed places (no per-frame randomness).
  const lights: [number, number, number, string][] = [
    [0.86, 0.3, 0.16, "rgba(150,90,220,0.35)"], [0.1, 0.42, 0.12, "rgba(255,190,120,0.28)"], [0.95, 0.52, 0.1, "rgba(255,210,150,0.3)"],
    [0.04, 0.58, 0.08, "rgba(255,220,170,0.35)"], [0.78, 0.12, 0.1, "rgba(120,80,200,0.25)"],
  ];
  for (const [fx, fy, fr, col] of lights) {
    const r = fr * w * 1.6;
    const rg = ctx.createRadialGradient(fx * w, fy * h, 0, fx * w, fy * h, r);
    rg.addColorStop(0, col);
    rg.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = rg;
    ctx.fillRect(fx * w - r, fy * h - r, r * 2, r * 2);
  }
}

function drawLaneAndCabinet(ctx: CanvasRenderingContext2D, cam: CameraMatrices, s: Ar3State): void {
  // Far enough behind the release line that the lane runs under the controls bar (the world fills to the controls).
  const near = -400;
  // The cabinet's sides (maroon lacquer), wider than the lane, then the brass rails.
  for (const sx of [-1, 1]) {
    const inner = sx * (AR_LANE_HALF + 4);
    const outer = sx * (AR_LANE_HALF + 44);
    quad(ctx, [pt(cam, r3Lane(inner, near, 26)), pt(cam, r3Lane(inner, AR_RAMP_Y, 26)), pt(cam, r3Lane(outer, AR_RAMP_Y, 26)), pt(cam, r3Lane(outer, near, 26))]);
    const g = ctx.createLinearGradient(0, pt(cam, r3Lane(0, AR_RAMP_Y)).y, 0, ctx.canvas.height);
    g.addColorStop(0, "#d9b57a");
    g.addColorStop(1, "#b4884f");
    ctx.fillStyle = g;
    ctx.fill();
    quad(ctx, [pt(cam, r3Lane(inner, near, 0)), pt(cam, r3Lane(inner, AR_RAMP_Y, 0)), pt(cam, r3Lane(inner, AR_RAMP_Y, 26)), pt(cam, r3Lane(inner, near, 26))]);
    ctx.fillStyle = "#7c5a34";
    ctx.fill();
  }
  // The maple lane.
  const lane = [pt(cam, r3Lane(-AR_LANE_HALF, near)), pt(cam, r3Lane(-AR_LANE_HALF, AR_RAMP_Y)), pt(cam, r3Lane(AR_LANE_HALF, AR_RAMP_Y)), pt(cam, r3Lane(AR_LANE_HALF, near))];
  quad(ctx, lane);
  const lg = ctx.createLinearGradient(0, lane[1]!.y, 0, lane[0]!.y);
  lg.addColorStop(0, "#d7bb8a");
  lg.addColorStop(1, "#f0dcb3");
  ctx.fillStyle = lg;
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.strokeStyle = "rgba(150,110,60,0.18)";
  ctx.lineWidth = 1;
  for (let x = -AR_LANE_HALF + 20; x < AR_LANE_HALF; x += 20) {
    const a = pt(cam, r3Lane(x, near));
    const b = pt(cam, r3Lane(x, AR_RAMP_Y));
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }
  ctx.restore();
  // The speed lanes: chevron strips, cyan when lit.
  AR3_LANES.forEach((l, i) => {
    const lit = ar3LaneLit(s.r3, i, s.tick);
    const strip = [pt(cam, r3Lane(l.x0, AR3_LANE_Y0)), pt(cam, r3Lane(l.x0, AR3_LANE_Y1)), pt(cam, r3Lane(l.x1, AR3_LANE_Y1)), pt(cam, r3Lane(l.x1, AR3_LANE_Y0))];
    quad(ctx, strip);
    ctx.fillStyle = "rgba(11,44,54,0.72)";
    ctx.fill();
    ctx.strokeStyle = lit ? CYAN : "rgba(63,232,255,0.25)";
    ctx.lineWidth = 1.5;
    for (let y = AR3_LANE_Y0 + 12; y < AR3_LANE_Y1 - 6; y += 18) {
      const lft = pt(cam, r3Lane(l.x0 + 5, y));
      const mid = pt(cam, r3Lane((l.x0 + l.x1) / 2, y + 9));
      const rgt = pt(cam, r3Lane(l.x1 - 5, y));
      ctx.beginPath();
      ctx.moveTo(lft.x, lft.y);
      ctx.lineTo(mid.x, mid.y);
      ctx.lineTo(rgt.x, rgt.y);
      ctx.stroke();
    }
  });
  // Expert's brass pin.
  if (s.r3.pinX !== null) {
    const base = pt(cam, r3Lane(s.r3.pinX, AR3_PIN_Y, 0));
    const top = pt(cam, r3Lane(s.r3.pinX, AR3_PIN_Y, 22));
    const r = Math.max(2, ballPx(cam, r3Lane(s.r3.pinX, AR3_PIN_Y, 0)) * (AR3_PIN_R / AR_BALL_R));
    const g = ctx.createLinearGradient(base.x - r, 0, base.x + r, 0);
    g.addColorStop(0, "#8a6418");
    g.addColorStop(0.5, "#ffe08a");
    g.addColorStop(1, "#a87a1c");
    ctx.fillStyle = g;
    ctx.fillRect(base.x - r, top.y, r * 2, base.y - top.y);
  }
  // The hump at the lip.
  const h0 = pt(cam, r3Lane(-AR_LANE_HALF, AR_RAMP_Y, 0));
  const h1 = pt(cam, r3Lane(AR_LANE_HALF, AR_RAMP_Y, 0));
  const ht = pt(cam, r3Lane(0, AR_RAMP_Y, 16));
  ctx.beginPath();
  ctx.ellipse((h0.x + h1.x) / 2, h0.y, (h1.x - h0.x) / 2.6, h0.y - ht.y, 0, Math.PI, 0);
  ctx.fillStyle = R3_MAROON;
  ctx.fill();
}

function drawBoard(ctx: CanvasRenderingContext2D, cam: CameraMatrices, s: Ar3State): void {
  const top = AR_BOARD_D + 6;
  // The frame and the cream face.
  quad(ctx, [pt(cam, r3Board(-AR_BOARD_HALF - 16, -8)), pt(cam, r3Board(-AR_BOARD_HALF - 16, top + 50)), pt(cam, r3Board(AR_BOARD_HALF + 16, top + 50)), pt(cam, r3Board(AR_BOARD_HALF + 16, -8))]);
  ctx.fillStyle = "#6a1424";
  ctx.fill();
  const face = [pt(cam, r3Board(-AR_BOARD_HALF, 0)), pt(cam, r3Board(-AR_BOARD_HALF, AR_BOARD_D)), pt(cam, r3Board(AR_BOARD_HALF, AR_BOARD_D)), pt(cam, r3Board(AR_BOARD_HALF, 0))];
  quad(ctx, face);
  const fg = ctx.createLinearGradient(0, face[1]!.y, 0, face[0]!.y);
  fg.addColorStop(0, "#f6ead0");
  fg.addColorStop(1, "#e8d4ac");
  ctx.fillStyle = fg;
  ctx.fill();
  // The back cushion: three panels, the dead one dark on Expert.
  for (let p = 0; p < 3; p++) {
    const x0 = p === 0 ? -AR_BOARD_HALF : p === 1 ? -AR3_PANEL_EDGE : AR3_PANEL_EDGE;
    const x1 = p === 0 ? -AR3_PANEL_EDGE : p === 1 ? AR3_PANEL_EDGE : AR_BOARD_HALF;
    quad(ctx, [pt(cam, r3Board(x0, AR_BOARD_D, 0)), pt(cam, r3Board(x0, AR_BOARD_D + 4, 4)), pt(cam, r3Board(x1, AR_BOARD_D + 4, 4)), pt(cam, r3Board(x1, AR_BOARD_D, 0))]);
    ctx.fillStyle = s.r3.dead === p ? "#2a1418" : "#f08a92";
    ctx.fill();
  }
  // The 10 ring and the tower's terraces, each at its rim, with a brass lip.
  const ten = AR2_CUPS[AR2_CUPS.length - 1]!;
  for (const r of [ten.r, ten.r - 22, ten.r - 34]) {
    boardCircle(ctx, cam, ten.cx, ten.cy, r, 0, 72);
    ctx.strokeStyle = "#d9a12a";
    ctx.lineWidth = r === ten.r ? 3 : 1.6;
    ctx.stroke();
  }
  const terraces = [...AR2_CUPS].filter((c) => c.h > 0).sort((a, b) => a.h - b.h);
  terraces.forEach((cup, i) => {
    const below = i ? terraces[i - 1]!.h : 0;
    // The terrace's side (a band from the step below up to its rim), then its top.
    boardCircle(ctx, cam, cup.cx, cup.cy, cup.r + 1, below, 56);
    ctx.fillStyle = "#c9b38a";
    ctx.fill();
    boardCircle(ctx, cam, cup.cx, cup.cy, cup.r, cup.h, 56);
    ctx.fillStyle = i === terraces.length - 1 ? "#5a1a24" : "#f7ead0";
    ctx.fill();
    ctx.strokeStyle = "#d9a12a";
    ctx.lineWidth = 2;
    ctx.stroke();
  });
  // Labels, front of each band.
  ctx.fillStyle = "#7a1a2a";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const labels: [number, number, number][] = [[10, ten.cy - ten.r + 11, 0], ...terraces.map((c, i): [number, number, number] => [c.points, c.cy - c.r + (i === terraces.length - 1 ? c.r : 7), c.h])];
  for (const [v, y, h] of labels) {
    const p = pt(cam, r3Board(0, y, h));
    ctx.font = `900 ${v === 50 ? 10 : 11}px ${FONT}`;
    ctx.fillStyle = v === 50 ? R3_CREAM : "#7a1a2a";
    ctx.fillText(String(arBoardPoints(s.rev, v)), p.x, p.y);
  }
  // The pockets.
  for (const pk of AR2_POCKETS) {
    boardCircle(ctx, cam, pk.x, pk.y, AR2_POCKET_R + AR_BALL_R, 0, 32);
    ctx.fillStyle = "#050307";
    ctx.fill();
    ctx.strokeStyle = "#d9a12a";
    ctx.lineWidth = 2.5;
    ctx.stroke();
    const l = pt(cam, r3Board(pk.x, pk.y - 30, 0));
    ctx.font = `900 11px ${FONT}`;
    ctx.fillStyle = "#7a1a2a";
    ctx.fillText(String(arBoardPoints(s.rev, 100)), l.x, l.y);
  }
}

function drawRing(ctx: CanvasRenderingContext2D, cam: CameraMatrices, s: Ar3State): void {
  const cups = ar3Cups(s.r3, s.tick);
  const rimR = s.r3.catchR + AR_BALL_R;
  // The dais: a maroon disc under each ring.
  const outer = s.r3.rings[s.r3.rings.length - 1]!.r + rimR + 4;
  boardCircle(ctx, cam, AR3_RING_CX, AR3_RING_CY, outer, AR3_RING_H - 3, 64);
  ctx.fillStyle = "#5a1020";
  ctx.fill();
  boardCircle(ctx, cam, AR3_RING_CX, AR3_RING_CY, 10, AR3_RING_H, 24);
  ctx.fillStyle = "#3a0810";
  ctx.fill();
  // Cups, far ones first.
  const order = cups.map((c, i) => ({ c, i })).sort((a, b) => b.c.y - a.c.y);
  for (const { c, i } of order) {
    const called = i === s.called && s.ended === 0;
    const x = c.x / 256;
    const y = c.y / 256;
    boardCircle(ctx, cam, x, y, rimR, AR3_RING_H - 3, 28);
    ctx.fillStyle = called ? "#b98316" : "#c9b38a";
    ctx.fill();
    boardCircle(ctx, cam, x, y, rimR, AR3_RING_H, 28);
    ctx.fillStyle = called ? "#ffd75a" : "#f1e3c4";
    ctx.fill();
    ctx.strokeStyle = called ? "#fff3c0" : "#d9a12a";
    ctx.lineWidth = called ? 2.5 : 1.6;
    ctx.stroke();
    boardCircle(ctx, cam, x, y, rimR * 0.62, AR3_RING_H, 20);
    ctx.fillStyle = called ? "#7a5208" : "#3a0d14";
    ctx.fill();
    if (called) {
      const p = pt(cam, r3Board(x, y, AR3_RING_H));
      const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, 34);
      g.addColorStop(0, "rgba(255,226,120,0.55)");
      g.addColorStop(1, "rgba(255,210,90,0)");
      ctx.fillStyle = g;
      ctx.fillRect(p.x - 34, p.y - 34, 68, 68);
    }
  }
}

function drawMarquee(ctx: CanvasRenderingContext2D, cam: CameraMatrices): void {
  const a = pt(cam, r3Board(-AR_BOARD_HALF - 16, AR_BOARD_D + 60));
  const b = pt(cam, r3Board(AR_BOARD_HALF + 16, AR_BOARD_D + 150));
  const x0 = Math.min(a.x, b.x);
  const x1 = Math.max(a.x, b.x);
  const y0 = Math.min(a.y, b.y);
  const y1 = Math.max(a.y, b.y);
  // The gallery's sign: a lacquer box, a dark sign inside it with a gold edge, the name in warm gold.
  ctx.fillStyle = R3_LACQUER;
  ctx.beginPath();
  ctx.roundRect(x0, y0, x1 - x0, y1 - y0, 4);
  ctx.fill();
  const pad = (y1 - y0) * 0.16;
  ctx.fillStyle = "#2b0810";
  ctx.beginPath();
  ctx.roundRect(x0 + pad, y0 + pad, x1 - x0 - 2 * pad, y1 - y0 - 2 * pad, 8);
  ctx.fill();
  ctx.strokeStyle = "#e2b765";
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.font = `italic 900 ${Math.max(12, (y1 - y0 - 2 * pad) * 0.7)}px ${FONT}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#ffe3a1";
  ctx.fillText("RINGER", (x0 + x1) / 2, (y0 + y1) / 2 + 1);
}

/** The cabinet's lamps (ringer3Layout's R3_LAMPS): a soft glow and a bright bulb each, chasing on a win, out on a loss. */
function drawLamps(ctx: CanvasRenderingContext2D, cam: CameraMatrices, tick: number, result: number): void {
  for (const lamp of R3_LAMPS) {
    const c = pt(cam, lamp.p);
    const edge = pt(cam, [lamp.p[0] + lamp.r, lamp.p[1], lamp.p[2]]);
    const r = Math.max(1.2, Math.abs(edge.x - c.x));
    const on = r3LampOn(lamp, tick, result);
    const g = ctx.createRadialGradient(c.x, c.y, 0, c.x, c.y, r * 4.5);
    g.addColorStop(0, `rgba(255,222,150,${0.55 * on})`);
    g.addColorStop(1, "rgba(255,210,130,0)");
    ctx.fillStyle = g;
    ctx.fillRect(c.x - r * 4.5, c.y - r * 4.5, r * 9, r * 9);
    ctx.fillStyle = lamp.colour;
    ctx.globalAlpha = 0.25 + 0.75 * on;
    ctx.beginPath();
    ctx.arc(c.x, c.y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
}

function drawBall(ctx: CanvasRenderingContext2D, cam: CameraMatrices, p: Vec3, shadow: Vec3 | null): void {
  const c = pt(cam, p);
  const r = ballPx(cam, p);
  if (shadow) {
    const sp = pt(cam, shadow);
    ctx.fillStyle = "rgba(20,8,10,0.35)";
    ctx.beginPath();
    ctx.ellipse(sp.x, sp.y, r, r * 0.4, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  const g = ctx.createRadialGradient(c.x - r * 0.35, c.y - r * 0.4, r * 0.1, c.x, c.y, r);
  g.addColorStop(0, "#9fc0ff");
  g.addColorStop(0.45, BALL_BLUE);
  g.addColorStop(1, "#163a9c");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(c.x, c.y, r, 0, Math.PI * 2);
  ctx.fill();
}

/** The world on its own (the 2D fallback; the 3D view draws its own and only the overlay over it). */
export function drawRinger3World(ctx: CanvasRenderingContext2D, state: ArState, size: CanvasSize, view: R3View): void {
  const s = state as Ar3State;
  const bar = r3BarHeight(size.height);
  const cam = r3WorldCamera(size);
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, size.width, size.height - bar);
  ctx.clip();
  drawNight(ctx, size.width, size.height - bar);
  const result = s.ended === 1 ? 1 : s.ended === 2 ? -1 : 0;
  drawMarquee(ctx, cam);
  drawBoard(ctx, cam, s);
  drawRing(ctx, cam, s);
  drawLaneAndCabinet(ctx, cam, s);
  drawLamps(ctx, cam, s.tick, result);
  // Balls resting where they landed this ball (a moment), then the live ball.
  const p = r3BallPoint(s, view.release);
  if (p) {
    const shadow: Vec3 | null = s.phase === AR_FLY ? r3Board(s.x / 256, s.y / 256, 0) : s.phase === AR_ROLL || s.phase === AR_WAIT ? r3Lane(s.phase === AR_ROLL ? s.x / 256 : view.release, s.phase === AR_ROLL ? s.y / 256 : 0, 0) : null;
    drawBall(ctx, cam, p, shadow);
  }
  if (result < 0) {
    ctx.fillStyle = "rgba(10,2,6,0.45)";
    ctx.fillRect(0, 0, size.width, size.height - bar);
  }
  ctx.restore();
}

/* ================================= The overlay ================================= */

function pill(ctx: CanvasRenderingContext2D, x: number, y: number, parts: { t: string; c: string; w: number }[], align: "left" | "right"): void {
  ctx.font = `700 12px ${FONT}`;
  const widths = parts.map((p) => {
    ctx.font = `${p.w} ${p.w >= 800 ? 13 : 12}px ${FONT}`;
    return ctx.measureText(p.t).width;
  });
  const w = widths.reduce((a, b) => a + b, 0) + 6 * (parts.length - 1) + 22;
  const left = align === "left" ? x : x - w;
  ctx.fillStyle = "rgba(14,10,16,0.82)";
  ctx.beginPath();
  ctx.roundRect(left, y, w, 26, 13);
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.12)";
  ctx.lineWidth = 1;
  ctx.stroke();
  let cx = left + 11;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  parts.forEach((p, i) => {
    ctx.font = `${p.w} ${p.w >= 800 ? 13 : 12}px ${FONT}`;
    ctx.fillStyle = p.c;
    ctx.fillText(p.t, cx, y + 13.5);
    cx += widths[i]! + 6;
  });
}

function tag(ctx: CanvasRenderingContext2D, x: number, y: number, text: string, kind: "cyan" | "gold" | "orange" | "dark"): void {
  ctx.font = `800 12px ${FONT}`;
  const w = ctx.measureText(text).width + 18;
  ctx.fillStyle = kind === "gold" ? "rgba(246,196,69,0.92)" : "rgba(14,10,16,0.86)";
  ctx.beginPath();
  ctx.roundRect(x - w / 2, y - 11, w, 22, 11);
  ctx.fill();
  ctx.fillStyle = kind === "cyan" ? CYAN : kind === "orange" ? "#ff9a4a" : kind === "gold" ? "#3a2405" : "#f0d6dc";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, x, y + 0.5);
}

function currentStreak(s: ArState): number {
  const done = s.phase === AR_ROLL || s.phase === AR_FLY ? s.balls.slice(0, -1) : s.balls;
  let n = 0;
  for (let i = done.length - 1; i >= 0 && done[i]!.points >= AR3_STREAK_AT; i--) n++;
  return n;
}

/** The ring's turn arrow: an arc above the ring, white, orange while a reversal is due. */
function drawTurnArrow(ctx: CanvasRenderingContext2D, cam: CameraMatrices, s: Ar3State): void {
  const ring = s.r3.rings[0]!;
  const d = ar3RingDir(s.r3, s.tick);
  const sign = Math.sign(ring.w) * d.dir;
  const R = s.r3.rings[s.r3.rings.length - 1]!.r + 34;
  const pts: { x: number; y: number }[] = [];
  for (let i = 0; i <= 24; i++) {
    const a = Math.PI * (0.18 + (0.64 * i) / 24);
    pts.push(pt(cam, r3Board(AR3_RING_CX + R * Math.cos(a), AR3_RING_CY + R * Math.sin(a) * 0.55, AR3_RING_H + 2)));
  }
  // Board angles grow counter-clockwise; screen left is board −x. sign > 0 turns the cups toward +angle.
  const path = sign > 0 ? pts : pts.slice().reverse();
  ctx.strokeStyle = d.warn ? "#ff9a4a" : "rgba(255,255,255,0.92)";
  ctx.lineWidth = 3.5;
  ctx.lineCap = "round";
  ctx.beginPath();
  path.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
  ctx.stroke();
  const e = path[path.length - 1]!;
  const f = path[path.length - 4]!;
  const ang = Math.atan2(e.y - f.y, e.x - f.x);
  ctx.fillStyle = ctx.strokeStyle;
  ctx.beginPath();
  ctx.moveTo(e.x + Math.cos(ang) * 8, e.y + Math.sin(ang) * 8);
  ctx.lineTo(e.x + Math.cos(ang + 2.4) * 9, e.y + Math.sin(ang + 2.4) * 9);
  ctx.lineTo(e.x + Math.cos(ang - 2.4) * 9, e.y + Math.sin(ang - 2.4) * 9);
  ctx.closePath();
  ctx.fill();
  if (d.warn) {
    const at = pt(cam, r3Board(AR3_RING_CX + R * 0.9, AR3_RING_CY - 30, AR3_RING_H));
    tag(ctx, at.x + 10, at.y, "Reverses", "orange");
  }
}

/** Easy's aim guide: the dotted curve the live swipe will give (display only), drawn on the lane. */
function drawAimGuide(ctx: CanvasRenderingContext2D, view: R3View, from: { x: number; y: number }): void {
  const sw = view.swipe;
  if (!sw || sw.length < 2) return;
  ctx.fillStyle = "rgba(255,255,255,0.9)";
  for (let i = 1; i <= 14; i++) {
    const k = sw[Math.min(sw.length - 1, Math.round((i / 14) * (sw.length - 1)))]!;
    const x = from.x + (k.x - sw[0]!.x) * 1.6;
    const y = from.y + (k.y - sw[0]!.y) * 1.6;
    ctx.beginPath();
    ctx.arc(x, y, 2.4, 0, Math.PI * 2);
    ctx.fill();
  }
}

function finishWords(s: Ar3State): { big: string; small: string; win: boolean } | null {
  if (!s.ended) return null;
  const t = ar3Totals(s);
  const last = s.balls.at(-1);
  if (s.ended === 1) {
    const all = t.scoring === AR_BALLS;
    if (s.rev >= ALLEYROLL_REV_SUM) return { big: t.rings >= AR4_FULL ? "Full score!" : all ? "All nine in!" : "Nine rolled", small: `${t.rings} ring points`, win: true };
    const lastCalled = ((last?.f ?? 0) & AR3_F_CALLED) !== 0;
    return {
      big: all ? "All nine in!" : "Nine rolled",
      small: `${lastCalled ? "Called cup to finish: " : ""}${t.called} called, ${t.banks} bank${t.banks === 1 ? "" : "s"}`,
      win: true,
    };
  }
  return { big: last && last.points === 0 ? "Gutter ball" : "All rolled", small: `${t.scoring} of ${AR_BALLS} scored`, win: false };
}

/** Big words with a stroke, sized to fit (never cut). */
function bigWords(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, maxW: number, win: boolean): void {
  let px = 44;
  ctx.font = `italic 900 ${px}px ${FONT}`;
  while (ctx.measureText(text).width > maxW && px > 18) {
    px -= 2;
    ctx.font = `italic 900 ${px}px ${FONT}`;
  }
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineWidth = 5;
  ctx.strokeStyle = win ? "rgba(90,50,0,0.85)" : "rgba(90,0,16,0.85)";
  ctx.strokeText(text, x, y);
  const g = ctx.createLinearGradient(0, y - px / 2, 0, y + px / 2);
  if (win) {
    g.addColorStop(0, "#fff1b8");
    g.addColorStop(1, R3_GOLD);
  } else {
    g.addColorStop(0, "#ffd0d6");
    g.addColorStop(1, "#ff5a6e");
  }
  ctx.fillStyle = g;
  ctx.fillText(text, x, y);
}

/** Everything over the world (both modes) and the controls bar under it. */
export function drawRinger3Overlay(ctx: CanvasRenderingContext2D, state: ArState, size: CanvasSize, view: R3View): void {
  const s = state as Ar3State;
  view.size = { width: size.width, height: size.height };
  const bar = r3BarHeight(size.height);
  const wh = size.height - bar;
  const cam = r3WorldCamera(size);
  const W = size.width;
  const t = ar3Totals(s);
  const live = s.ended === 0;

  // The pills: the ball and the called cup's worth (or the streak once it runs to three).
  const ballNo = Math.min(AR_BALLS, s.phase === AR_WAIT ? s.balls.length + 1 : s.balls.length);
  pill(ctx, 10, 10, [{ t: "Ball", c: "#cfc6d6", w: 700 }, { t: String(ballNo), c: "#ffffff", w: 800 }, { t: `of ${AR_BALLS}`, c: "#cfc6d6", w: 700 }], "left");
  const sum = s.rev >= ALLEYROLL_REV_SUM;
  const streak = sum ? 0 : currentStreak(s);
  if (sum) pill(ctx, W - 10, 10, [{ t: "Gold cup", c: "#cfc6d6", w: 700 }, { t: String(arBoardPoints(s.rev, AR3_CALLED_POINTS)), c: R3_GOLD, w: 800 }], "right");
  else if (streak >= 3) pill(ctx, W - 10, 10, [{ t: "Streak", c: "#cfc6d6", w: 700 }, { t: String(streak), c: CYAN, w: 800 }], "right");
  else pill(ctx, W - 10, 10, [{ t: "Called", c: "#cfc6d6", w: 700 }, { t: `${AR3_CALLED_POINTS / 2} ×2`, c: R3_GOLD, w: 800 }], "right");

  if (live) {
    drawTurnArrow(ctx, cam, s);
    // The ×2 badge beside the called cup.
    const cup = ar3Cups(s.r3, s.tick)[s.called];
    if (cup) {
      const c = pt(cam, r3Board(cup.x / 256, cup.y / 256, AR3_RING_H));
      const side = c.x > W / 2 ? 1 : -1;
      tag(ctx, c.x + side * 30, c.y, sum ? String(arBoardPoints(s.rev, AR3_CALLED_POINTS)) : "×2", "gold");
    }
    if (s.r3.dead >= 0) {
      const x = s.r3.dead === 0 ? -86 : s.r3.dead === 1 ? 0 : 86;
      const p = pt(cam, r3Board(x, AR_BOARD_D + 26));
      tag(ctx, p.x, p.y, "Dead panel", "dark");
    }
    if (s.r3.pinX !== null) {
      const p = pt(cam, r3Lane(s.r3.pinX, AR3_PIN_Y + 30, 30));
      tag(ctx, p.x, p.y, "Pin", "dark");
    }
    // Boost: while the boosted ball is up the lane or in the air.
    if ((s.phase === AR_ROLL || s.phase === AR_FLY) && s.bf & AR3_F_BOOST) {
      const lane = s.x < 0 ? AR3_LANES[0]! : AR3_LANES[1]!;
      const p = pt(cam, r3Lane((lane.x0 + lane.x1) / 2, AR3_LANE_Y1 + 40, 8));
      tag(ctx, p.x, p.y, "Boost", "cyan");
    }
    // A bank as it lands.
    const last = s.balls.at(-1);
    if (s.phase === AR_SHOW && last && last.points > 0 && (last.f ?? 0) & AR3_F_BANK) {
      const p = pt(cam, r3Board(last.x, last.y + 26, 6));
      tag(ctx, p.x, p.y, sum ? `Bank ${last.points}` : "Bank +5", "cyan");
    }
    if (s.phase === AR_SHOW && last && (last.f ?? 0) & AR3_F_DEAD) {
      const p = pt(cam, r3Board(last.x, AR_BOARD_D - 20, 6));
      tag(ctx, p.x, p.y, "Dead panel", "dark");
    }
    if (s.phase === AR_SHOW && last && (last.f ?? 0) & AR3_F_PIN && last.points === 0) {
      const p = pt(cam, r3Lane(s.r3.pinX ?? 0, AR3_PIN_Y, 30));
      tag(ctx, p.x, p.y, "Pin", "dark");
    }
    // The coach on the first ball, and Easy's aim guide while a swipe is drawn.
    const ball = pt(cam, r3Lane(view.release, 0, AR_BALL_R));
    if (s.phase === AR_WAIT && AR3_LEVELS[view.level].guide) drawAimGuide(ctx, view, ball);
    if (s.phase === AR_WAIT && s.balls.length === 0 && !view.swipe) {
      const y = wh * 0.56;
      ctx.fillStyle = "rgba(20,16,24,0.82)";
      ctx.beginPath();
      ctx.roundRect(W * 0.12, y - 32, W * 0.76, 64, 14);
      ctx.fill();
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#ffffff";
      ctx.font = `800 15px ${FONT}`;
      ctx.fillText("Swipe up the lane", W / 2, y - 11);
      ctx.fillStyle = "#cfc6d6";
      ctx.font = `600 12px ${FONT}`;
      ctx.fillText("Curve your swipe to spin the ball.", W / 2, y + 7);
      ctx.fillText("Faster is further.", W / 2, y + 22);
      // The swipe's dotted line from the ball up the lane, bending, and a ring on the ball.
      ctx.fillStyle = "rgba(255,255,255,0.85)";
      for (let i = 1; i <= 12; i++) {
        const k = i / 12;
        const p = pt(cam, r3Lane(view.release - 26 * Math.sin(k * Math.PI * 0.9) * k, 40 + k * 300, 0));
        ctx.beginPath();
        ctx.arc(p.x, p.y, 2.4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = "rgba(255,255,255,0.9)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(ball.x, ball.y - 6, ballPx(cam, r3Lane(view.release, 0, AR_BALL_R)) + 8, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  // The finish in the world: big words and the edge (gold for a win, red for a loss).
  const fin = finishWords(s);
  if (fin) {
    bigWords(ctx, fin.big, W / 2, wh * 0.56, W - 40, fin.win);
    ctx.font = `700 13px ${FONT}`;
    ctx.fillStyle = fin.win ? "#fff3cf" : "#ffe1e5";
    ctx.textAlign = "center";
    ctx.fillText(fin.small, W / 2, wh * 0.56 + 30);
    ctx.strokeStyle = fin.win ? R3_GOLD : LOSS_RED;
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, W - 4, wh - 4);
  }

  // The controls bar: the balls (spent, this one, to come) and a one-line hint.
  ctx.fillStyle = "#0b0a10";
  ctx.fillRect(0, wh, W, bar);
  ctx.fillStyle = "rgba(255,255,255,0.08)";
  ctx.fillRect(0, wh, W, 1);
  const left = AR_BALLS - s.balls.length + (s.phase === AR_ROLL || s.phase === AR_FLY ? 0 : 0);
  const dot = 9;
  const gap = 4;
  ctx.font = `700 13px ${FONT}`;
  const word = left === 1 ? " ball left" : " balls left";
  const label = `${left}${word}`;
  const lw = ctx.measureText(label).width;
  const rowW = AR_BALLS * (dot * 2 + gap) - gap + 10 + lw;
  let x = W / 2 - rowW / 2 + dot;
  const y = wh + bar * 0.36;
  for (let i = 0; i < AR_BALLS; i++) {
    ctx.beginPath();
    ctx.arc(x, y, dot, 0, Math.PI * 2);
    if (i < s.balls.length) {
      ctx.strokeStyle = i === s.balls.length - 1 && live && s.phase !== AR_WAIT ? "rgba(140,140,170,0.7)" : "rgba(226,192,122,0.75)";
      ctx.lineWidth = 1.5;
      ctx.stroke();
    } else {
      const g = ctx.createRadialGradient(x - 3, y - 3, 1, x, y, dot);
      g.addColorStop(0, "#9fc0ff");
      g.addColorStop(1, BALL_BLUE);
      ctx.fillStyle = g;
      ctx.fill();
    }
    x += dot * 2 + gap;
  }
  ctx.fillStyle = "#ffffff";
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.font = `800 13px ${FONT}`;
  ctx.fillText(String(left), x - dot + 6, y);
  const nw = ctx.measureText(String(left)).width;
  ctx.font = `600 13px ${FONT}`;
  ctx.fillStyle = "#cfc6d6";
  ctx.fillText(word, x - dot + 6 + nw, y);
  ctx.textAlign = "center";
  ctx.font = `600 12px ${FONT}`;
  ctx.fillStyle = "#cfc6d6";
  ctx.fillText(r3Hint(s, view), W / 2, wh + bar * 0.7);
}

/** The controls bar's one line. */
export function r3Hint(s: Ar3State, view: R3View): string {
  if (s.ended) return "Round over";
  if (s.balls.length === 0) return "Swipe in the lane: curve for spin, speed for power";
  if (AR3_LEVELS[view.level].guide) return "Aim guide on: the dotted line shows your curve";
  const last = s.balls.at(-1)!;
  if (s.phase !== AR_WAIT && ((last.f ?? 0) & AR3_F_BANK || s.y > (AR_BOARD_D - 20) * 256)) return `Bank off the cushion to reach the ${arBoardPoints(s.rev, 100)}s`;
  if (s.rev >= ALLEYROLL_REV_SUM) return ar3RingDir(s.r3, s.tick).warn ? "The ring is about to turn back" : "Lit speed lanes push the ball further";
  return "Curve left, hits the speed lane, ring turning";
}

/** The whole picture in 2D (the fallback): the world, the success layer and the overlay. */
export function drawRinger3(ctx: CanvasRenderingContext2D, state: ArState, size: CanvasSize, view: R3View): void {
  // Today's stamp wears the signed look (December 2026); alleyRollRev 3 keeps this machine.
  if (rlSignedLook(state)) return drawRingerLook(ctx, state, size, view);
  drawRinger3World(ctx, state, size, view);
  drawRinger3Overlay(ctx, state, size, view);
}

/** The stage's live view (display only): the 3D view reads the waiting ball's release and the level from it. */
export const r3Live: { view: R3View | null } = { view: null };

export function ringer3ArtGame(view: R3View): ArcadeGame<ArState, ArcadeInputEvent | null> {
  r3Live.view = view;
  return { ...ringer3Game(view.level, view.rev), draw: (ctx, state, size) => drawRinger3(ctx, state, size, view) };
}

