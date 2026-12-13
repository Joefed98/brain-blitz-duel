/**
 * Slipstream's art (slipstreamRev 1; docs/arcade-standard/slipstream.md). Display only: drawn from the state alone, so
 * a still or a replay draws the same frame. Never imported by the sim or the server replay.
 *
 * Two views of one race. The track: a board velodrome seen from above, every rider placed by their distance round the
 * lap and their lane (the outside lane drawn 14 px further out), so you see the whole field and the laps. The gap strip
 * under it: the true geometry the sim races on, close up, both lanes, each rider at their exact gap and each rival's slipstream shaded behind them at its exact reach, so "am I in the slipstream?" reads at a
 * glance. Then your energy, then the space for the two buttons.
 *
 * The bounds rule: the sim is one-dimensional (distance, lane); the strip (2 m behind you to 10 m ahead, about 29 px a
 * metre) draws each rider as a bar exactly the 0.4 m a rider can close up to, ending at their exact distance, so a
 * rider held on a wheel touches it and never overlaps, and each slipstream at its exact reach.
 */
import type { ArcadeGame, ArcadeInputEvent, CanvasSize } from "./engine";
import type { Level } from "@/lib/levels/levels";
import { reducedMotion } from "./art.renderer";
import { worldContinuedScene } from "./worldContinued.renderer";
import {
  rivalAt, slipstreamGameFor, slipstreamPartsSum, slipstreamPlace, slipstreamSeconds, SS_DIST, SS_E_MAX, SS_LAP_M, SS_LAPS, SS_M, SS_RIVALS, SS_RUN_TICKS, SS_WHEEL,
  type SlipstreamState,
} from "./slipstream";

export const SLIPSTREAM_WORLD_W = 390;
export const SLIPSTREAM_WORLD_H = 720;
export const SLIPSTREAM_BG = "#0A0F1C";
/** Where the buttons go (the stage lays them over this band). */
export const SLIPSTREAM_BUTTONS_TOP = 632;

const W = SLIPSTREAM_WORLD_W;
const H = SLIPSTREAM_WORLD_H;
const GOLD = "#F2C75C";
const CYAN = "#3FD7F2";
const RED = "#E8374A";
const GREEN = "#4CC24A";
const TEXT = "#F5F5F7";
const DIM = "#9AA6BA";
const WOOD = "#B9824C";
const WOOD_DARK = "#8F5F34";
const BLUE_BAND = "#2E7BC4";
const FONT = "Archivo, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";
/** The rivals' jerseys, 1 to 5. */
export const SLIPSTREAM_RIVAL_COLOURS = ["#E8374A", "#2F6BFF", "#4CC24A", "#B06CFF", "#F5F5F7"] as const;

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);

function text(ctx: CanvasRenderingContext2D, s: string, x: number, y: number, size: number, colour: string, align: CanvasTextAlign = "center", weight = 800): void {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.fillStyle = colour;
  ctx.fillText(s, x, y);
}

function popText(ctx: CanvasRenderingContext2D, s: string, x: number, y: number, size: number, colour: string): void {
  ctx.font = `900 ${size}px ${FONT}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineWidth = 5;
  ctx.strokeStyle = "rgba(10,15,28,0.9)";
  ctx.strokeText(s, x, y);
  ctx.fillStyle = colour;
  ctx.fillText(s, x, y);
}

/* ================================ The track ================================ */

const CX = 195;
const CY = 292;
/** The inside lane's bend radius and the straights' length (px). */
const R = 112;
const LS = 188;
const LANE_PX = 15;
const PERIM = 2 * LS + 2 * Math.PI * R;

/** A point on the track: `m` metres round the lap from the start line (bottom of the home straight, on the right), `lane` 0 … 1 across. */
export function trackPoint(m: number, lane: number): { x: number; y: number; a: number } {
  const off = lane * LANE_PX;
  let s = (((m % SS_LAP_M) + SS_LAP_M) % SS_LAP_M) / SS_LAP_M * PERIM;
  // Up the home straight (right side), round the top bend, down the back straight, round the bottom bend.
  if (s < LS) return { x: CX + R + off, y: CY + LS / 2 - s, a: -Math.PI / 2 };
  s -= LS;
  const arc = Math.PI * R;
  if (s < arc) {
    const t = s / R;
    return { x: CX + (R + off) * Math.cos(t), y: CY - LS / 2 - (R + off) * Math.sin(t), a: -Math.PI / 2 - t };
  }
  s -= arc;
  if (s < LS) return { x: CX - R - off, y: CY - LS / 2 + s, a: Math.PI / 2 };
  s -= LS;
  const t = s / R;
  return { x: CX - (R + off) * Math.cos(t), y: CY + LS / 2 + (R + off) * Math.sin(t), a: Math.PI / 2 - t };
}

function ovalPath(ctx: CanvasRenderingContext2D, rr: number): void {
  ctx.beginPath();
  ctx.moveTo(CX + rr, CY + LS / 2);
  ctx.lineTo(CX + rr, CY - LS / 2);
  ctx.arc(CX, CY - LS / 2, rr, 0, Math.PI, true);
  ctx.lineTo(CX - rr, CY + LS / 2);
  ctx.arc(CX, CY + LS / 2, rr, Math.PI, 0, true);
  ctx.closePath();
}

/** The static arena: the dark hall, the boards, the blue band, the lane line and the start line. */
function paintArena(ctx: CanvasRenderingContext2D): void {
  ctx.fillStyle = SLIPSTREAM_BG;
  ctx.fillRect(0, 0, W, H);
  // Floodlight pool over the track.
  const g = ctx.createRadialGradient(CX, CY, 40, CX, CY, 300);
  g.addColorStop(0, "rgba(242,199,92,0.10)");
  g.addColorStop(1, "rgba(242,199,92,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 60, W, 520);
  // Boards: from the blue band to beyond the outside lane.
  ctx.fillStyle = WOOD;
  ovalPath(ctx, R + LANE_PX + 12);
  ctx.fill();
  ctx.fillStyle = SLIPSTREAM_BG;
  ovalPath(ctx, R - 13);
  ctx.fill();
  // Board seams.
  ctx.strokeStyle = WOOD_DARK;
  ctx.lineWidth = 1;
  for (let k = -9; k <= 24; k += 6) {
    ctx.globalAlpha = 0.35;
    ovalPath(ctx, R + k);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  // The blue band inside, the lane line between the lanes.
  ctx.strokeStyle = BLUE_BAND;
  ctx.lineWidth = 5;
  ovalPath(ctx, R - 10);
  ctx.stroke();
  ctx.strokeStyle = "rgba(245,245,247,0.55)";
  ctx.lineWidth = 1.2;
  ctx.setLineDash([6, 5]);
  ovalPath(ctx, R + LANE_PX / 2);
  ctx.stroke();
  ctx.setLineDash([]);
  // The start/finish line across the home straight.
  ctx.fillStyle = TEXT;
  ctx.fillRect(CX + R - 12, CY + LS / 2 - 1.5, LANE_PX + 24, 3);
  // The infield.
  ctx.fillStyle = "#101A2E";
  ovalPath(ctx, R - 22);
  ctx.fill();
}

export const slipstreamScene = worldContinuedScene(`slipstream-arena:${W}x${H}`, (c) => {
  c.fillStyle = SLIPSTREAM_BG;
  c.fillRect(0, 0, W, H);
});

/** A rival's number in a colour that reads on their jersey. */
function numberInk(colour: string): string {
  return colour === "#4CC24A" || colour === "#F5F5F7" ? SLIPSTREAM_BG : TEXT;
}

function rider(ctx: CanvasRenderingContext2D, x: number, y: number, a: number, colour: string, me: boolean, label: string): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(a);
  // The bike along the heading.
  ctx.strokeStyle = "rgba(10,15,28,0.85)";
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(-8, 0);
  ctx.lineTo(8, 0);
  ctx.stroke();
  ctx.restore();
  // The rider's back, their number on it.
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.arc(x, y, me ? 6.5 : 6, 0, Math.PI * 2);
  ctx.fill();
  if (me) {
    ctx.strokeStyle = TEXT;
    ctx.lineWidth = 1.6;
    ctx.stroke();
    text(ctx, "YOU", x, y - 14, 9, GOLD, "center", 900);
  } else text(ctx, label, x, y + 0.5, 8, numberInk(colour), "center", 900);
}

/* ================================ The gap strip ================================ */

const STRIP_X0 = 16;
const STRIP_X1 = W - 16;
const STRIP_BACK_M = 2;
const STRIP_AHEAD_M = 10;
const STRIP_Y = 528;
const ROW_H = 22;

function stripX(gap: number): number {
  return STRIP_X0 + ((gap / SS_M + STRIP_BACK_M) / (STRIP_BACK_M + STRIP_AHEAD_M)) * (STRIP_X1 - STRIP_X0);
}

/** Row centre: the outside lane on top, the inside lane under it. */
function rowY(outside: boolean): number {
  return STRIP_Y + (outside ? 0 : ROW_H + 4) + ROW_H / 2;
}

function drawStrip(ctx: CanvasRenderingContext2D, s: SlipstreamState): void {
  ctx.fillStyle = "rgba(255,255,255,0.05)";
  ctx.fillRect(STRIP_X0, STRIP_Y, STRIP_X1 - STRIP_X0, ROW_H);
  ctx.fillRect(STRIP_X0, STRIP_Y + ROW_H + 4, STRIP_X1 - STRIP_X0, ROW_H);
  text(ctx, "OUT", STRIP_X0 + 4, rowY(true), 8, DIM, "left");
  text(ctx, "IN", STRIP_X0 + 4, rowY(false), 8, DIM, "left");
  // Every 2 m.
  ctx.fillStyle = "rgba(255,255,255,0.12)";
  for (let m = -STRIP_BACK_M; m <= STRIP_AHEAD_M; m += 2) ctx.fillRect(stripX(m * SS_M), STRIP_Y, 1, 2 * ROW_H + 4);
  ctx.save();
  ctx.beginPath();
  ctx.rect(STRIP_X0, STRIP_Y, STRIP_X1 - STRIP_X0, 2 * ROW_H + 4);
  ctx.clip();
  // The slipstreams: behind each rival, its exact reach, in its lane.
  for (let i = 0; i < SS_RIVALS; i++) {
    const o = rivalAt(s.rivals, i, s.tick);
    if (o.pos >= SS_DIST) continue;
    const gap = o.pos - s.pos;
    if (gap < -STRIP_BACK_M * SS_M - s.lv.draftGap || gap > STRIP_AHEAD_M * SS_M) continue;
    const out = o.lat >= 128;
    const x0 = stripX(gap - s.lv.draftGap);
    const x1 = stripX(gap);
    const on = s.draft === i;
    const grad = ctx.createLinearGradient(x0, 0, x1, 0);
    grad.addColorStop(0, "rgba(63,215,242,0)");
    grad.addColorStop(1, on ? "rgba(63,215,242,0.55)" : "rgba(63,215,242,0.22)");
    ctx.fillStyle = grad;
    ctx.fillRect(x0, rowY(out) - ROW_H / 2 + 2, x1 - x0, ROW_H - 4);
  }
  // Riders: each a bar exactly a wheel long ending at their exact place, their number on it.
  const bike = stripX(SS_WHEEL) - stripX(0);
  for (let i = 0; i < SS_RIVALS; i++) {
    const o = rivalAt(s.rivals, i, s.tick);
    const gap = o.pos - s.pos;
    if (o.pos >= SS_DIST || gap < -STRIP_BACK_M * SS_M - SS_M || gap > STRIP_AHEAD_M * SS_M + SS_M) continue;
    const x = stripX(gap);
    const y = rowY(false) + (rowY(true) - rowY(false)) * (o.lat / 256);
    const colour = SLIPSTREAM_RIVAL_COLOURS[i]!;
    ctx.fillStyle = colour;
    ctx.fillRect(x - bike, y - 7, bike, 14);
    text(ctx, `${i + 1}`, x - bike / 2, y + 0.5, 9, numberInk(colour), "center", 900);
  }
  // You (moving between the rows while you change lane).
  const yMe = rowY(false) + (rowY(true) - rowY(false)) * (s.lat / 256);
  ctx.fillStyle = GOLD;
  ctx.fillRect(stripX(0) - bike, yMe - 8, bike, 16);
  ctx.strokeStyle = TEXT;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(stripX(0) - bike, yMe - 8, bike, 16);
  ctx.restore();
  text(ctx, s.draft >= 0 ? `IN #${s.draft + 1}'S SLIPSTREAM` : "", W / 2, STRIP_Y + 2 * ROW_H + 16, 11, CYAN, "center", 900);
}

function drawEnergy(ctx: CanvasRenderingContext2D, s: SlipstreamState, tick: number, still: boolean): void {
  const y = 594;
  const x0 = 16;
  const w = W - 32;
  text(ctx, "ENERGY", x0, y - 2, 10, DIM, "left");
  const share = s.energy / SS_E_MAX;
  const low = share < 0.2;
  text(ctx, s.sprint && s.energy > 0 ? "SPRINTING" : s.draft >= 0 && s.energy < SS_E_MAX ? "RECOVERING" : "", W - 16, y - 2, 10, s.sprint ? GOLD : CYAN, "right", 900);
  ctx.fillStyle = "rgba(255,255,255,0.10)";
  ctx.fillRect(x0, y + 8, w, 12);
  const flash = low && !still && Math.floor(tick / 10) % 2 === 0;
  ctx.fillStyle = flash ? RED : low ? "#FF8A5C" : GOLD;
  ctx.fillRect(x0, y + 8, w * share, 12);
}

function drawHud(ctx: CanvasRenderingContext2D, s: SlipstreamState): void {
  ctx.fillStyle = "rgba(10,15,28,0.92)";
  ctx.fillRect(0, 0, W, 60);
  ctx.fillStyle = "rgba(242,199,92,0.35)";
  ctx.fillRect(0, 59, W, 1);
  text(ctx, `${slipstreamPartsSum(s)}`, 14, 25, 22, TEXT, "left", 900);
  text(ctx, "SCORE", 14, 48, 11, DIM, "left");
  const place = slipstreamPlace(s);
  text(ctx, ordinal(place), W / 2 - 60, 25, 22, place === 1 ? GOLD : TEXT, "center", 900);
  text(ctx, `OF ${SS_RIVALS + 1}`, W / 2 - 60, 48, 11, DIM, "center");
  const lap = Math.min(SS_LAPS, Math.floor(s.pos / (SS_LAP_M * SS_M)) + 1);
  text(ctx, `${lap}/${SS_LAPS}`, W / 2 + 30, 25, 18, TEXT, "center", 900);
  text(ctx, "LAP", W / 2 + 30, 48, 11, DIM, "center");
  text(ctx, `${s.slings}`, W - 70, 25, 18, GOLD, "center", 900);
  text(ctx, "SLINGS", W - 70, 48, 11, DIM, "center");
  const kmh = Math.round((s.v * 216) / 256);
  text(ctx, `${kmh}`, W - 14, 25, 18, TEXT, "right", 900);
  text(ctx, "KM/H", W - 14, 48, 11, DIM, "right");
}

export function ordinal(n: number): string {
  return n === 1 ? "1st" : n === 2 ? "2nd" : n === 3 ? "3rd" : `${n}th`;
}

/** The whole frame. */
export function drawSlipstream(ctx: CanvasRenderingContext2D, s: SlipstreamState, size: CanvasSize): void {
  const still = reducedMotion();
  const tick = s.tick;
  ctx.save();
  ctx.scale(size.width / W, size.height / H);
  paintArena(ctx);

  // Infield: distance to go and the clock.
  const togo = Math.max(0, Math.ceil((SS_DIST - s.pos) / SS_M));
  text(ctx, s.ended ? "" : `${togo} m`, CX, CY - 14, 28, TEXT, "center", 900);
  text(ctx, s.ended ? "" : "TO GO", CX, CY + 12, 11, DIM, "center");
  if (!s.ended) text(ctx, slipstreamSeconds(tick), CX, CY + 40, 13, DIM, "center", 700);

  // Rivals' slipstream on the track: a faint wake behind the one you're in.
  if (s.draft >= 0) {
    const o = rivalAt(s.rivals, s.draft, tick);
    const a = trackPoint(o.pos / SS_M, o.lat / 256);
    const b = trackPoint(s.pos / SS_M, s.lat / 256);
    ctx.strokeStyle = "rgba(63,215,242,0.6)";
    ctx.lineWidth = 6;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
    ctx.lineCap = "butt";
  }
  for (let i = SS_RIVALS - 1; i >= 0; i--) {
    const o = rivalAt(s.rivals, i, tick);
    if (o.pos >= SS_DIST + 30 * SS_M) continue;
    const p = trackPoint(o.pos / SS_M, o.lat / 256);
    rider(ctx, p.x, p.y, p.a, SLIPSTREAM_RIVAL_COLOURS[i]!, false, `${i + 1}`);
  }
  const me = trackPoint(s.pos / SS_M, s.lat / 256);
  rider(ctx, me.x, me.y, me.a, GOLD, true, "YOU");

  drawStrip(ctx, s);
  drawEnergy(ctx, s, tick, still);

  // Pops: pass, slingshot, into a slipstream, passed, finish, out of energy.
  for (const p of s.pops) {
    const age = tick - p.t;
    if (age < 0 || age > 60) continue;
    ctx.globalAlpha = clamp01(1 - age / 60);
    const rise = still ? 0 : age * 0.4;
    const y = 470 - rise;
    if (p.k === 2) popText(ctx, `SLINGSHOT! PAST #${p.r + 1}`, W / 2, y - 18, 20, GOLD);
    else if (p.k === 1) popText(ctx, `PAST #${p.r + 1}`, W / 2, y, 15, GREEN);
    else if (p.k === 4) popText(ctx, `#${p.r + 1} GOES PAST`, W / 2, y, 14, "#FF8A5C");
    else if (p.k === 6) popText(ctx, "OUT OF ENERGY", W / 2, y, 16, RED);
    ctx.globalAlpha = 1;
  }

  if (s.ended === 1) {
    const place = slipstreamPlace(s);
    popText(ctx, `FINISHED ${ordinal(place).toUpperCase()}`, CX, CY - 14, 26, place === 1 ? GOLD : TEXT);
    popText(ctx, `${slipstreamSeconds(s.endTick)} · fastest rival ${slipstreamSeconds(s.rivals.par)}`, CX, CY + 16, 12, TEXT);
  } else if (s.ended === 2) {
    popText(ctx, "TIME", CX, CY - 14, 30, RED);
    popText(ctx, `${SS_RUN_TICKS / 60} s on the clock`, CX, CY + 16, 13, TEXT);
  } else if (tick < 240 && s.acted === 0) {
    ctx.globalAlpha = clamp01(1 - tick / 240) + 0.3;
    popText(ctx, "HOLD SPRINT · SWING OUT TO PASS", W / 2, 470, 15, GOLD);
    ctx.globalAlpha = 1;
  }
  drawHud(ctx, s);
  ctx.restore();
}

/** The sim game with this art (what the stage and stills draw). */
export function slipstreamArtGame(level?: Level | null): ArcadeGame<SlipstreamState, ArcadeInputEvent | null> {
  return { ...slipstreamGameFor(level), draw: drawSlipstream };
}
