/**
 * Apex's HUD over the 3D view (the Sports redesign, Dec 2026; display only). The signed gallery's chips, juice words,
 * RUN BANKED pill and the three steering schemes' marks, drawn on the 3D view's own HUD canvas, which covers the whole
 * play area the 3D world fills (from under the header to the screen's foot), so they stand where the mockup puts them.
 * Everything is in that canvas's CSS px; `world` maps a world point (the sim's arena, RACING_WORLD_W wide) into it.
 * Nothing here reads or writes the sim beyond the state it is handed.
 */
import { ARCADE_FX_DISPLAY_FONT } from "./arcadeFx.renderer";
import { drawCountdown, racingStickOrigin, racingSteerThrow, RACING_STICK_R } from "./racing.renderer";
import { racingGoTick, RACING_STICK_MAX, RACING_WORLD_W, type RacingState } from "./racing";
import { RACING_STEER_HINT, racingSteerLive, TILT_FULL_DEG } from "./racingSteer";

const FONT = ARCADE_FX_DISPLAY_FONT;
const TEXT = "#EEF2FF";
const TEXT_2 = "#B5C6DD";
const GOLD = "#E2C07A";
const GOOD = "#57E08A";
const BAD = "#D8314C";

export interface Racing3dHud {
  lap: string;
  clock: string;
  /** The circuit's name on the grid and for two seconds after lights out. */
  name: string | null;
  /** The sector chip: SECTOR k and the gap (good: faster, bad: slower, plain: no earlier sector to compare). */
  sector: { label: string; value: string; tone: "good" | "bad" | "plain"; alpha: number } | null;
  /** km/h (null: hidden), red on the grass. */
  speed: number | null;
  off: boolean;
  juice: { text: string; x: number; y: number; alpha: number; tone: "win" | "loss" } | null;
  finish: { label: string; value: string; alpha: number } | null;
  banked: { line: string; alpha: number } | null;
  /** Other players' ghost cars' name tags (fill px). */
  tags: { name: string; x: number; y: number; colour: string }[];
  /** The race is on (the controls and the countdown show). */
  racing: boolean;
}

export interface HudBox {
  /** The HUD canvas's CSS size. */
  width: number;
  height: number;
  /** The world box's offset in it and the world's scale (CSS px a world unit). */
  ox: number;
  oy: number;
  k: number;
}

type Ctx = CanvasRenderingContext2D;

function pill(ctx: Ctx, x: number, y: number, w: number, h: number, r: number): void {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

/** A chip (the gallery's .chip): 13 px 800, a small 11 px label before the value. Returns its width. */
function chip(ctx: Ctx, x: number, y: number, align: "left" | "center" | "right", label: string, value: string, tone: "plain" | "good" | "bad" | "gold", alpha = 1): number {
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.font = `700 11px ${FONT}`;
  const lw = label ? ctx.measureText(label).width + 5 : 0;
  ctx.font = `800 13px ${FONT}`;
  const vw = ctx.measureText(value).width;
  const w = Math.ceil(lw + vw + 20);
  const h = 28;
  const left = align === "left" ? x : align === "right" ? x - w : x - w / 2;
  pill(ctx, left, y, w, h, h / 2);
  if (tone === "gold") {
    const g = ctx.createLinearGradient(left, y, left + w * 0.6, y + h);
    g.addColorStop(0, "#FBEDC4");
    g.addColorStop(0.34, "#E6C67E");
    g.addColorStop(0.68, "#D2AC5E");
    g.addColorStop(1, "#EED79C");
    ctx.fillStyle = g;
  } else ctx.fillStyle = tone === "good" ? GOOD : tone === "bad" ? BAD : "rgba(4,6,12,0.72)";
  ctx.fill();
  if (tone === "plain") {
    ctx.strokeStyle = "rgba(255,255,255,0.14)";
    ctx.lineWidth = 1;
    ctx.stroke();
  }
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  const ink = tone === "good" ? "#0B2414" : tone === "gold" ? "#04060C" : tone === "bad" ? "#FFFFFF" : TEXT;
  if (label) {
    ctx.font = `700 11px ${FONT}`;
    ctx.fillStyle = tone === "plain" ? TEXT_2 : tone === "bad" ? "rgba(255,255,255,0.8)" : "rgba(4,6,12,0.72)";
    ctx.fillText(label, left + 10, y + h / 2 + 1);
  }
  ctx.font = `800 13px ${FONT}`;
  ctx.fillStyle = ink;
  ctx.fillText(value, left + 10 + lw, y + h / 2 + 1);
  ctx.restore();
  return w;
}

function speedChip(ctx: Ctx, x: number, bottom: number, kmh: number, off: boolean): void {
  ctx.save();
  ctx.font = `800 26px ${FONT}`;
  const n = String(kmh);
  const nw = ctx.measureText(n).width;
  ctx.font = `700 11px ${FONT}`;
  const uw = ctx.measureText("KM/H").width;
  const w = Math.ceil(nw + uw + 26);
  const h = 44;
  pill(ctx, x, bottom - h, w, h, 12);
  ctx.fillStyle = "rgba(4,6,12,0.72)";
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.14)";
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.textBaseline = "alphabetic";
  ctx.textAlign = "left";
  ctx.font = `800 26px ${FONT}`;
  ctx.fillStyle = off ? "#FF6B5E" : TEXT;
  ctx.fillText(n, x + 12, bottom - 13);
  ctx.font = `700 11px ${FONT}`;
  ctx.fillStyle = off ? "#FF6B5E" : TEXT_2;
  ctx.fillText("KM/H", x + 14 + nw, bottom - 13);
  ctx.restore();
}

function juice(ctx: Ctx, j: NonNullable<Racing3dHud["juice"]>): void {
  if (j.alpha <= 0.01) return;
  ctx.save();
  ctx.globalAlpha = j.alpha;
  ctx.font = `italic 900 20px ${FONT}`;
  ctx.letterSpacing = "0.8px";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "rgba(0,0,0,0.45)";
  ctx.fillText(j.text, j.x, j.y + 2);
  ctx.shadowColor = j.tone === "loss" ? "rgba(255,59,92,0.7)" : "rgba(255,200,90,0.55)";
  ctx.shadowBlur = 14;
  ctx.fillStyle = j.tone === "loss" ? "#FFD0D6" : "#FFFFFF";
  ctx.fillText(j.text, j.x, j.y);
  ctx.restore();
}

function banked(ctx: Ctx, W: number, H: number, b: NonNullable<Racing3dHud["banked"]>): void {
  if (b.alpha <= 0.01) return;
  ctx.save();
  ctx.globalAlpha = b.alpha;
  ctx.font = `800 12px ${FONT}`;
  ctx.letterSpacing = "1.4px";
  const kw = ctx.measureText("RUN BANKED").width;
  ctx.letterSpacing = "0px";
  ctx.font = `700 12px ${FONT}`;
  const lw = b.line ? ctx.measureText(b.line).width : 0;
  const w = Math.ceil(kw + (b.line ? lw + 10 : 0) + 32);
  const h = 34;
  const x = W / 2 - w / 2;
  const y = H - 22 - h;
  pill(ctx, x, y, w, h, h / 2);
  ctx.fillStyle = "rgba(9,13,26,0.86)";
  ctx.fill();
  ctx.strokeStyle = "rgba(226,192,122,0.55)";
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  ctx.font = `800 12px ${FONT}`;
  ctx.letterSpacing = "1.4px";
  ctx.fillStyle = GOLD;
  ctx.fillText("RUN BANKED", x + 16, y + h / 2 + 1);
  ctx.letterSpacing = "0px";
  if (b.line) {
    ctx.font = `700 12px ${FONT}`;
    ctx.fillStyle = TEXT_2;
    ctx.fillText(b.line, x + 16 + kw + 10, y + h / 2 + 1);
  }
  ctx.restore();
}

/** The resting place of the stick's ring (fill px): the gallery's, low and centred, kept below the car. */
export function stickRest(box: HudBox): { x: number; y: number } {
  return { x: box.width / 2, y: box.height - 26 - 60 };
}

function stick(ctx: Ctx, box: HudBox, state: RacingState): void {
  const o = racingStickOrigin();
  // Held: where the thumb went down (the stage's own mapping, world px); at rest: the gallery's place.
  const at = o ? { x: box.ox + o.x * box.k, y: box.oy + o.y * box.k } : stickRest(box);
  const r = 60;
  const throwX = racingSteerThrow(state.rev) * box.k;
  const throwY = RACING_STICK_R * box.k;
  ctx.save();
  ctx.globalAlpha = o ? 1 : 0.9;
  const g = ctx.createRadialGradient(at.x, at.y, 0, at.x, at.y, r);
  g.addColorStop(0, "rgba(4,6,12,0.18)");
  g.addColorStop(1, "rgba(4,6,12,0.32)");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(at.x, at.y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.28)";
  ctx.lineWidth = 2;
  ctx.stroke();
  const kx = at.x + (state.steer / RACING_STICK_MAX) * throwX;
  const ky = at.y - (state.pedal / RACING_STICK_MAX) * throwY;
  ctx.shadowColor = "rgba(0,0,0,0.5)";
  ctx.shadowBlur = 6;
  ctx.shadowOffsetY = 2;
  const kg = ctx.createRadialGradient(kx - 3, ky - 4, 1, kx, ky, 15);
  kg.addColorStop(0, "#FBEDC4");
  kg.addColorStop(1, "#D2AC5E");
  ctx.fillStyle = kg;
  ctx.beginPath();
  ctx.arc(kx, ky, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function tilt(ctx: Ctx, box: HudBox): void {
  const live = racingSteerLive();
  const W = box.width;
  const H = box.height;
  // The gallery's slim arc: radius 100 round a centre 158 px under the arc's top, its ends 58 px down.
  const cx = W / 2;
  const top = H - 34 - 64 + 8;
  const cy = top + 100;
  ctx.save();
  ctx.lineCap = "round";
  ctx.strokeStyle = "rgba(255,255,255,0.28)";
  ctx.lineWidth = 4;
  const half = Math.asin(96 / 100);
  ctx.beginPath();
  ctx.arc(cx, cy, 100, -Math.PI / 2 - half, -Math.PI / 2 + half);
  ctx.stroke();
  // The lean: 14° draws 35° round the arc (2.5 × the lean), as the mockup's TILT 14° RIGHT.
  const lean = Math.max(-half, Math.min(half, ((live.tiltDeg * 2.5) / 180) * Math.PI));
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 5;
  ctx.beginPath();
  if (lean >= 0) ctx.arc(cx, cy, 100, -Math.PI / 2, -Math.PI / 2 + lean);
  else ctx.arc(cx, cy, 100, -Math.PI / 2 + lean, -Math.PI / 2);
  ctx.stroke();
  ctx.fillStyle = GOLD;
  ctx.beginPath();
  ctx.arc(cx + Math.sin(lean) * 100, cy - Math.cos(lean) * 100, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  const deg = Math.round(Math.min(TILT_FULL_DEG, Math.abs(live.tiltDeg)));
  const word = deg === 0 ? "TILT LEVEL" : `TILT ${deg}° ${live.tiltDeg > 0 ? "RIGHT" : "LEFT"}`;
  smallChip(ctx, W / 2, H - 8, word, "center");
  smallChip(ctx, W - 12, H - 72, live.braking ? "BRAKING" : "HOLD TO BRAKE", "right", 12, live.braking);
}

function smallChip(ctx: Ctx, x: number, bottom: number, text: string, align: "center" | "right", size = 11, lit = false): void {
  ctx.save();
  ctx.font = `800 ${size}px ${FONT}`;
  const w = Math.ceil(ctx.measureText(text).width + (size === 11 ? 18 : 20));
  const h = size === 11 ? 22 : 28;
  const left = align === "center" ? x - w / 2 : x - w;
  pill(ctx, left, bottom - h, w, h, h / 2);
  ctx.fillStyle = lit ? "rgba(226,192,122,0.9)" : "rgba(4,6,12,0.72)";
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.14)";
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = lit ? "#04060C" : TEXT;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, left + w / 2, bottom - h / 2 + 1);
  ctx.restore();
}

function thumbs(ctx: Ctx, box: HudBox): void {
  const live = racingSteerLive();
  const W = box.width;
  const H = box.height;
  const zoneH = 150;
  ctx.save();
  for (const side of [0, 1] as const) {
    const held = side === 0 ? live.left : live.right;
    const x = side === 0 ? 0 : W / 2;
    const g = ctx.createLinearGradient(0, H, 0, H - zoneH);
    g.addColorStop(0, held ? "rgba(226,192,122,0.42)" : "rgba(255,255,255,0.10)");
    g.addColorStop(1, held ? "rgba(226,192,122,0)" : "rgba(255,255,255,0)");
    ctx.fillStyle = g;
    ctx.fillRect(x, H - zoneH, W / 2, zoneH);
    ctx.fillStyle = held ? "rgba(226,192,122,0.8)" : "rgba(255,255,255,0.16)";
    ctx.fillRect(x, H - zoneH - (held ? 1 : 0.5), W / 2, held ? 2 : 1);
    // The arrow: ◀ on the left, ▶ on the right.
    const ax = side === 0 ? W * 0.25 : W * 0.75;
    const ay = H - 42 - 15;
    ctx.fillStyle = held ? "#FBEDC4" : "rgba(255,255,255,0.55)";
    ctx.beginPath();
    if (side === 0) {
      ctx.moveTo(ax - 12, ay);
      ctx.lineTo(ax + 12, ay - 13);
      ctx.lineTo(ax + 12, ay + 13);
    } else {
      ctx.moveTo(ax + 12, ay);
      ctx.lineTo(ax - 12, ay - 13);
      ctx.lineTo(ax - 12, ay + 13);
    }
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  smallChip(ctx, W / 2, H - 110 + 22, live.braking ? "BRAKING" : "BOTH = BRAKE", "center", 11, live.braking);
}

function hint(ctx: Ctx, W: number, y: number, text: string): void {
  ctx.save();
  const maxW = W - 100;
  ctx.font = `700 12px ${FONT}`;
  const kw = ctx.measureText("FIRST RACE").width;
  ctx.font = `700 13px ${FONT}`;
  // One line if it fits beside the label, else two lines under it (never cut).
  const words = text.split(" ");
  const lines: string[] = [];
  let cur = "";
  const room = (first: boolean) => maxW - 28 - (first ? kw + 8 : 0);
  for (const w of words) {
    const next = cur ? `${cur} ${w}` : w;
    if (ctx.measureText(next).width > room(lines.length === 0) && cur) {
      lines.push(cur);
      cur = w;
    } else cur = next;
  }
  if (cur) lines.push(cur);
  const h = 16 + lines.length * 18;
  const w = maxW + 0;
  const x = W / 2 - w / 2;
  pill(ctx, x, y, w, h, 20);
  ctx.fillStyle = "rgba(9,13,26,0.86)";
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.14)";
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.textBaseline = "middle";
  ctx.textAlign = "center";
  lines.forEach((ln, i) => {
    const ly = y + 8 + 9 + i * 18;
    if (i === 0) {
      ctx.font = `700 13px ${FONT}`;
      const lw = ctx.measureText(ln).width;
      const total = kw + 8 + lw;
      ctx.textAlign = "left";
      ctx.font = `700 12px ${FONT}`;
      ctx.fillStyle = TEXT_2;
      ctx.fillText("FIRST RACE", W / 2 - total / 2, ly);
      ctx.font = `700 13px ${FONT}`;
      ctx.fillStyle = TEXT;
      ctx.fillText(ln, W / 2 - total / 2 + kw + 8, ly);
      ctx.textAlign = "center";
    } else {
      ctx.font = `700 13px ${FONT}`;
      ctx.fillStyle = TEXT;
      ctx.fillText(ln, W / 2, ly);
    }
  });
  ctx.restore();
}

/** The whole HUD on the 3D view's HUD canvas (cleared first by the caller). */
/** The hint's time after the lights (ticks). */
const HINT_TICKS = 390;

export function drawRacing3dHud(ctx: Ctx, box: HudBox, state: RacingState, hud: Racing3dHud): void {
  const W = box.width;
  const H = box.height;
  // Ghost cars' name tags under the chips.
  for (const t of hud.tags) {
    ctx.save();
    ctx.font = `700 11px ${FONT}`;
    const w = ctx.measureText(t.name).width + 12;
    pill(ctx, t.x - w / 2, t.y - 18, w, 16, 8);
    ctx.fillStyle = "rgba(4,6,12,0.6)";
    ctx.fill();
    ctx.fillStyle = t.colour;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(t.name, t.x, t.y - 9);
    ctx.restore();
  }
  chip(ctx, 12, 12, "left", "", hud.lap, "plain");
  chip(ctx, W - 12, 12, "right", "", hud.clock, "plain");
  if (hud.sector && hud.sector.alpha > 0.01) chip(ctx, W / 2, 12, "center", hud.sector.label, hud.sector.value, hud.sector.tone, hud.sector.alpha);
  if (hud.finish && hud.finish.alpha > 0.01) chip(ctx, W / 2, 56, "center", hud.finish.label, hud.finish.value, "gold", hud.finish.alpha);
  if (hud.name) chip(ctx, W / 2, 56, "center", "", hud.name, "plain");
  if (hud.juice) juice(ctx, hud.juice);
  // The start's countdown (the 2D renderer's own 5-4-3-2-1 and GO), in the world's frame.
  if (hud.racing) {
    ctx.save();
    ctx.translate(box.ox, box.oy);
    ctx.scale(box.k, box.k);
    drawCountdown(ctx, state);
    ctx.restore();
    const live = racingSteerLive();
    if (live.scheme === "tilt") tilt(ctx, box);
    else if (live.scheme === "thumbs") thumbs(ctx, box);
    else stick(ctx, box, state);
    // The first race's hint: through the lights and the race's first 6.5 s (by the sim's own tick).
    if (live.hint && live.scheme !== "stick" && state.tick < racingGoTick(state.rev) + HINT_TICKS) hint(ctx, W, live.scheme === "thumbs" ? H - 230 : H - 200, RACING_STEER_HINT[live.scheme]);
  }
  if (hud.speed !== null) speedChip(ctx, 12, H - 22, hud.speed, hud.off);
  if (hud.banked) banked(ctx, W, H, hud.banked);
}

export { RACING_WORLD_W };
