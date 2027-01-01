/**
 * Rally live on the room's TV (signed Dec 2026: docs/design/mockups-dec-2026/live-match, 9A): the phones' court on its side, the
 * first seat on the left, each end and paddle in its player's own room colour, the points large on the floor. Display only.
 */
import { inkAt } from "@/lib/arcade/pixelStage.renderer";
import type { Watched } from "../../field/watch";
import { RALLY_LIVE_BALL_R, RALLY_LIVE_FACES, RALLY_LIVE_H, RALLY_LIVE_W, type RallyLiveState } from "./game";
import { RALLY_LIVE_TUNING } from "./tuning";

type Ctx = CanvasRenderingContext2D;
export interface RallyTvCourt {
  seen: Watched<RallyLiveState>;
  /** Each paddle's centre as drawn. */
  paddle: readonly [number, number];
  /** The players' colours, left then right. */
  inks: readonly [string, string];
  points: readonly [number, number];
  /** The seat whose point was just won: its colour runs over the loser's end, and no ball is drawn. */
  won: 0 | 1 | null;
  size: { width: number; height: number };
  /** Where the ball has lately been, oldest first, in the sim's px; kept by the caller. */
  trail: { x: number; y: number }[];
}

const GONE = "#66708C";
const GONE_PADDLE = "#7C86A4";
const MARGIN = 10;
const LONG = RALLY_LIVE_H + 2 * MARGIN;
const TRAIL = 26;
const THICK = 16;
const HALF = RALLY_LIVE_TUNING.paddleW / 2;

/** The floor and its light change only with a point or a player going: drawn once each time. */
let floor: { key: string; canvas: HTMLCanvasElement } | null = null;

function drawFloor(c: Ctx, w: number, h: number, k: number, { inks, points, won, seen }: RallyTvCourt): void {
  const base = c.createLinearGradient(0, 0, w, 0);
  base.addColorStop(0, "#15164E");
  base.addColorStop(0.5, "#1D1660");
  base.addColorStop(1, "#15164E");
  c.fillStyle = base;
  c.fillRect(0, 0, w, h);
  for (let i = 0; i < 26; i++)
    for (let j = 0; j < 14; j++) {
      const n = (i * 73 + j * 151 + i * j * 31) % 17;
      if (n >= 5) continue;
      c.fillStyle = `rgba(4,4,28,${0.08 + n * 0.035})`;
      c.fillRect((i * w) / 26, (j * h) / 14, w / 26, h / 14);
    }
  c.strokeStyle = "rgba(120,110,240,0.30)";
  c.lineWidth = Math.max(1, k * 1.5);
  c.beginPath();
  for (let i = 1; i < 26; i++) {
    c.moveTo((i * w) / 26, 0);
    c.lineTo((i * w) / 26, h);
  }
  for (let j = 1; j < 14; j++) {
    c.moveTo(0, (j * h) / 14);
    c.lineTo(w, (j * h) / 14);
  }
  c.stroke();
  const ink = (seat: 0 | 1) => (seen.quiet[seat] != null ? GONE : inks[seat]);
  const light = (seat: 0 | 1, colour: string, alpha: number, reach: number) => {
    const g = c.createLinearGradient(seat ? w : 0, 0, seat ? w * (1 - reach) : w * reach, 0);
    g.addColorStop(0, inkAt(colour, alpha));
    g.addColorStop(1, inkAt(colour, 0));
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
  };
  for (const seat of [0, 1] as const) if (won === null || won === seat) light(seat, ink(seat), 0.42, 0.28);
  if (won !== null) light(won ? 0 : 1, inks[won], 0.85, 0.7);
  c.fillStyle = "rgba(255,255,255,0.75)";
  c.fillRect(w / 2 - 1.5 * k, 0, 3 * k, h);
  c.strokeStyle = "rgba(255,255,255,0.5)";
  c.lineWidth = 3 * k;
  c.beginPath();
  c.arc(w / 2, h / 2, 54 * k, 0, 7);
  c.stroke();
  c.font = `900 ${250 * k}px Archivo, sans-serif`;
  if ("fontStretch" in c) (c as { fontStretch: string }).fontStretch = "expanded";
  c.textAlign = "center";
  c.textBaseline = "middle";
  for (const seat of [0, 1] as const) {
    c.fillStyle = inkAt(ink(seat), won === seat ? 1 : 0.42);
    c.fillText(String(points[seat]), w * (seat ? 0.71 : 0.29), h * 0.53);
  }
  c.fillStyle = "#2CFAFF";
  c.fillRect(0, 0, w, 8 * k);
  c.fillStyle = "#FF3CC8";
  c.fillRect(0, h - 8 * k, w, 8 * k);
}

/** Draws in the canvas's own pixels. */
export function drawRallyTvCourt(c: Ctx, court: RallyTvCourt): void {
  const { seen, paddle, inks, points, won, trail, size: { width: w, height: h } } = court;
  const k = w / LONG;
  const px = (y: number) => (LONG - MARGIN - y) * k;
  const py = (x: number) => (x / RALLY_LIVE_W) * h;
  const key = [w, h, ...inks, ...points, won, ...seen.quiet.map((q) => q != null)].join("|");
  if (floor?.key !== key) {
    const canvas = floor?.canvas ?? document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    drawFloor(ctx, w, h, k, court);
    floor = { key, canvas };
  }
  c.drawImage(floor.canvas, 0, 0);

  const mix = (p: number, q: number) => p + (q - p) * seen.share;
  for (const seat of [0, 1] as const) {
    const x = paddle[seat];
    const ink = seen.quiet[seat] != null ? GONE_PADDLE : inks[seat];
    // The face is where the ball is met: the paddle stands behind it, away from the middle.
    const left = seat ? px(RALLY_LIVE_FACES[1]) : px(RALLY_LIVE_FACES[0]) - THICK * k;
    c.save();
    c.shadowColor = ink;
    c.shadowBlur = 34 * k;
    c.fillStyle = ink;
    c.beginPath();
    c.roundRect(left, py(x - HALF), THICK * k, py(2 * HALF), 8 * k);
    c.fill();
    c.restore();
    c.fillStyle = "rgba(255,255,255,0.75)";
    c.beginPath();
    c.roundRect(left + 3 * k, py(x - HALF + 4), 5 * k, py(2 * HALF - 8), 3 * k);
    c.fill();
  }

  // A new serve starts from the middle: it is never drawn as a move there.
  const jump = seen.a.serveAt !== seen.b.serveAt && seen.b.serveAt > 0;
  const ball = { x: (jump ? seen.a.x : mix(seen.a.x, seen.b.x)) / 256, y: (jump ? seen.a.y : mix(seen.a.y, seen.b.y)) / 256 };
  if (won !== null || seen.over) return void (trail.length = 0);
  if (seen.a.serveAt > 0) trail.length = 0;
  trail.push(ball);
  if (trail.length > TRAIL) trail.shift();
  const ink = inks[seen.a.vy < 0 ? 0 : 1];
  c.lineCap = "round";
  for (let i = 1; i < trail.length; i++) {
    c.strokeStyle = inkAt(ink, (i / trail.length) * 0.75);
    c.lineWidth = 20 * k * (i / trail.length);
    c.beginPath();
    c.moveTo(px(trail[i - 1]!.y), py(trail[i - 1]!.x));
    c.lineTo(px(trail[i]!.y), py(trail[i]!.x));
    c.stroke();
  }
  c.save();
  c.shadowColor = ink;
  c.shadowBlur = 40 * k;
  c.fillStyle = "#FFFFFF";
  c.beginPath();
  c.arc(px(ball.y), py(ball.x), RALLY_LIVE_BALL_R * k, 0, 7);
  c.fill();
  c.restore();
}
