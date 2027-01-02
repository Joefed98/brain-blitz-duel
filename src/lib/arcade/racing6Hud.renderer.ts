/**
 * Apex's signed marks over the world (racingRev 6; looks build, December 2026; display only): the lap in a ring of four
 * sector arcs at the top right, the speed dial at the bottom left, and the steering scheme's own mark while it is used.
 * No words, no chips. The push-to-pass button is the stage's own (src/puzzles/racing.tsx).
 */
import { ARCADE_FX_DISPLAY_FONT } from "./arcadeFx.renderer";
import { RACING_LAPS, RACING_LAP_SEGS, RACING_SEG, RACING_STICK_MAX, RACING_TOTAL, racingDusty, racingExitMark, racingKmh, racingLap, type RacingState } from "./racing";
import { racingStickOrigin, racingSteerThrow, RACING_STICK_R } from "./racing.renderer";
import { racingSteerLive } from "./racingSteer";

const FONT = ARCADE_FX_DISPLAY_FONT;
const INK = "#EEF2FF"; // design-lint-ignore: 3D game art (dials over the world)
const SOFT = "#C3CDE6"; // design-lint-ignore: 3D game art (dials over the world)
const GOLD = "#E2B04A"; // design-lint-ignore: 3D game art (dials over the world)
const DUST = "#FF6B5E"; // design-lint-ignore: 3D game art (dials over the world)
const DISC = "rgba(9,14,32,0.62)"; // design-lint-ignore: 3D game art (dials over the world)
const FAINT = "rgba(238,242,255,0.24)"; // design-lint-ignore: 3D game art (dials over the world)
type Ctx = CanvasRenderingContext2D;

export interface Racing6HudBox {
  /** The canvas's CSS size; the world box's offset in it and its scale (CSS px a world unit). */
  width: number;
  height: number;
  ox: number;
  oy: number;
  k: number;
}
export interface Racing6Hud {
  kmh: number;
  /** Other players' names over their cars. */
  tags: readonly { name: string; x: number; y: number; colour: string }[];
  /** The race is on: the steering marks show. */
  racing: boolean;
  /** The finish's shade over the world, 0…1. */
  shade: number;
}

const SIZE = 58;
function disc(ctx: Ctx, cx: number, cy: number): void {
  ctx.fillStyle = DISC;
  ctx.beginPath();
  ctx.arc(cx, cy, 28, 0, Math.PI * 2);
  ctx.fill();
}
/** The lap, and how many sectors of it are done: white done, gold the one being driven. */
export function drawLapDial(ctx: Ctx, width: number, state: Readonly<RacingState>): void {
  const cx = width - 9 - SIZE / 2, cy = 10 + SIZE / 2, lap = racingLap(state as RacingState);
  const at = state.s >= RACING_TOTAL ? 4 : ((state.s - (lap - 1) * RACING_LAP_SEGS * RACING_SEG) / (RACING_LAP_SEGS * RACING_SEG)) * 4;
  ctx.save();
  disc(ctx, cx, cy);
  ctx.lineWidth = 4.5;
  const r = 24, gap = 6.5 / r;
  for (let i = 0; i < 4; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 2 + gap / 2, L = Math.PI / 2 - gap, k = Math.max(0, Math.min(1, at - i));
    const arc = (t: number, c: string) => {
      ctx.strokeStyle = c;
      ctx.beginPath();
      ctx.arc(cx, cy, r, a, a + L * t);
      ctx.stroke();
    };
    arc(1, FAINT);
    if (k > 0) arc(k, k < 1 ? GOLD : "#FFFFFF"); // design-lint-ignore: 3D game art (dials over the world)
  }
  const of = `/${RACING_LAPS}`;
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.font = `800 20px ${FONT}`;
  const w1 = ctx.measureText(String(lap)).width;
  ctx.font = `800 13px ${FONT}`;
  const w2 = ctx.measureText(of).width, x = cx - (w1 + w2) / 2;
  ctx.fillStyle = SOFT;
  ctx.fillText(of, x + w1, cy + 7);
  ctx.font = `800 20px ${FONT}`;
  ctx.fillStyle = INK;
  ctx.fillText(String(lap), x, cy + 7);
  ctx.restore();
}
/** The speed, in a three-quarter dial. */
export function drawSpeedDial(ctx: Ctx, height: number, kmh: number, mark: number | null = null, surge = false, dusty = false): void {
  const cx = 12 + SIZE / 2, cy = height - 14 - SIZE / 2;
  ctx.save();
  disc(ctx, cx, cy);
  ctx.lineWidth = 4;
  ctx.lineCap = "round";
  const from = Math.PI * 0.75, arc = (k: number, c: string) => {
    ctx.strokeStyle = c;
    ctx.beginPath();
    ctx.arc(cx, cy, 25, from, from + Math.PI * 1.5 * k);
    ctx.stroke();
  };
  arc(1, FAINT);
  if (kmh > 0) arc(Math.min(1, kmh / 330), surge ? GOLD : dusty ? DUST : "#FFFFFF"); // design-lint-ignore: 3D game art (dials over the world)
  // racingRev 7: the gold mark is the speed to keep through the next sharp corner; a surge out of one turns the dial gold, and dusty tyres red.
  if (mark !== null) {
    const a = from + Math.PI * 1.5 * Math.min(1, mark / 330);
    ctx.strokeStyle = GOLD;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 18, cy + Math.sin(a) * 18);
    ctx.lineTo(cx + Math.cos(a) * 30, cy + Math.sin(a) * 30);
    ctx.stroke();
  }
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.font = `800 19px ${FONT}`;
  ctx.fillStyle = INK;
  ctx.fillText(String(kmh), cx, cy + 2);
  ctx.font = `700 10px ${FONT}`;
  ctx.fillText("km/h", cx, cy + 16);
  ctx.restore();
}
/** The stick, faint and only under the thumb that holds it. */
function stick(ctx: Ctx, box: Racing6HudBox, state: Readonly<RacingState>): void {
  const o = racingStickOrigin();
  if (!o) return;
  const x = box.ox + o.x * box.k, y = box.oy + o.y * box.k;
  ctx.save();
  ctx.strokeStyle = FAINT;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x, y, 60, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = "rgba(238,242,255,0.5)"; // design-lint-ignore: 3D game art (dials over the world)
  ctx.beginPath();
  ctx.arc(x + (state.steer / RACING_STICK_MAX) * racingSteerThrow(state.rev) * box.k, y - (state.pedal / RACING_STICK_MAX) * RACING_STICK_R * box.k, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
/** The tilt scheme's level: a slim arc and where the phone leans on it. */
function tilt(ctx: Ctx, box: Racing6HudBox): void {
  const cx = box.width / 2, cy = box.height + 10, half = Math.asin(0.96), lean = Math.max(-half, Math.min(half, (racingSteerLive().tiltDeg * 2.5 * Math.PI) / 180));
  ctx.save();
  ctx.lineCap = "round";
  ctx.strokeStyle = FAINT;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx, cy, 100, -Math.PI / 2 - half * 0.7, -Math.PI / 2 + half * 0.7);
  ctx.stroke();
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(cx + Math.sin(lean * 0.7) * 100, cy - Math.cos(lean * 0.7) * 100, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
/** The two-thumb scheme: each half of the foot glows while its thumb is down. */
function thumbs(ctx: Ctx, box: Racing6HudBox): void {
  const live = racingSteerLive(), W = box.width, H = box.height;
  ctx.save();
  for (const [held, x] of [[live.left, 0], [live.right, W / 2]] as const) {
    if (!held) continue;
    const g = ctx.createLinearGradient(0, H, 0, H - 150);
    g.addColorStop(0, "rgba(238,242,255,0.22)"); // design-lint-ignore: 3D game art (dials over the world)
    g.addColorStop(1, "rgba(238,242,255,0)"); // design-lint-ignore: 3D game art (dials over the world)
    ctx.fillStyle = g;
    ctx.fillRect(x, H - 150, W / 2, 150);
  }
  ctx.restore();
}

export function drawRacing6Hud(ctx: Ctx, box: Racing6HudBox, state: Readonly<RacingState>, hud: Racing6Hud): void {
  if (hud.shade > 0.002) {
    ctx.fillStyle = `rgba(4,6,14,${hud.shade.toFixed(3)})`; // design-lint-ignore: 3D game art (the loss's shade)
    ctx.fillRect(0, 0, box.width, box.height);
  }
  for (const t of hud.tags) {
    ctx.save();
    ctx.font = `700 12px ${FONT}`;
    const w = ctx.measureText(t.name).width + 12;
    ctx.fillStyle = DISC;
    ctx.beginPath();
    ctx.roundRect(t.x - w / 2, t.y - 19, w, 18, 9);
    ctx.fill();
    ctx.fillStyle = t.colour;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(t.name, t.x, t.y - 9);
    ctx.restore();
  }
  if (hud.racing) {
    const scheme = racingSteerLive().scheme;
    if (scheme === "tilt") tilt(ctx, box);
    else if (scheme === "thumbs") thumbs(ctx, box);
    else stick(ctx, box, state);
  }
  drawLapDial(ctx, box.width, state);
  const mark = racingExitMark(state as RacingState);
  drawSpeedDial(ctx, box.height, hud.kmh, mark === null ? null : racingKmh(mark), (state.surge ?? 0) > 0, racingDusty(state as RacingState));
}
