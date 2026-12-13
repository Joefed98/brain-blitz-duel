/**
 * Charge & Bank's art (bankRev 1, Dec 2026; docs/arcade-standard/chargebank.md). Display only: everything is drawn from
 * the sim's state (the tick drives every pulse, flash and pop; cosmetic jitter is a hash of the tick, never
 * Math.random), so a still of a state is always the same picture. Never imported by the sim or the server replay.
 *
 * The world is CB_WORLD_W × CB_WORLD_H: the banked total along the top, the surge strip (three warning lights), two
 * big meters (CHARGE, unbanked, and BANK, safe) and, at the bottom, the CHARGE pad and the BANK button, whose drawn
 * rectangles are exactly the stage's hit rectangles (cbPadAt).
 */
import type { ArcadeGame, ArcadeInputEvent, CanvasSize } from "./engine";
import type { Level } from "@/lib/levels/levels";
import {
  CB_CMAX, CB_LIGHTS, CB_MULT_MAX, CB_MULT_MIN, CB_RUN_TICKS, CB_SEAL_TICKS, CB_SURGE_TICKS, CB_TAP_GAP, cbMult, cbNum, cbPhase, cbValue,
  chargebankGameFor, type CbState,
} from "./chargebank";
import { reducedMotion } from "./art.renderer";

export const CB_WORLD_W = 390;
export const CB_WORLD_H = 720;
export const CB_BG = "#07070A";

const GOLD = "#F2C75C";
const GOLD_HI = "#FFE29A";
const RED = "#FF4D5E";
const CYAN = "#4FE3FF";
const TXT = "#F5F5F7";
const DIM = "#9A9AAB";
const PANEL = "#101017";
const EDGE = "#26262F";
const FONT = "'Archivo', system-ui, sans-serif";

/** A rectangle in world pixels. */
export interface CbRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

const PAD = 16;
const STRIP_Y = 96;
const METER_Y = 136;
const BTN_Y = 548;
const BTN_H = 156;
const INNER_W = CB_WORLD_W - PAD * 3;
/** Where the big wipe / lost / dodged messages sit: across the meters' lower half, clear of their numbers. */
const MESSAGE_Y = 430;

/** The CHARGE pad and the BANK button: drawn exactly here, hit-tested exactly here. */
export const CB_PAD_RECT: CbRect = { x: PAD, y: BTN_Y, w: Math.round(INNER_W * 0.6), h: BTN_H };
export const CB_BANK_RECT: CbRect = { x: PAD * 2 + Math.round(INNER_W * 0.6), y: BTN_Y, w: INNER_W - Math.round(INNER_W * 0.6), h: BTN_H };
const METER_W = Math.round((CB_WORLD_W - PAD * 3) / 2);
export const CB_CHARGE_METER: CbRect = { x: PAD, y: METER_Y, w: METER_W, h: BTN_Y - METER_Y - 24 };
export const CB_BANK_METER: CbRect = { x: PAD * 2 + METER_W, y: METER_Y, w: METER_W, h: BTN_Y - METER_Y - 24 };

/**
 * The touch zones the stage lays over the world as real buttons (two thumbs: each its own element and its own
 * pointerdown, so CHARGE and BANK both work while the other is held): the CHARGE pad, the meters above it (a second,
 * bigger CHARGE zone for hammering) and the BANK button.
 */
export const CB_METER_ZONE: CbRect = { x: 0, y: STRIP_Y + 24, w: CB_WORLD_W, h: BTN_Y - (STRIP_Y + 24) };
export const CB_TOUCH_ZONES: readonly { key: "charge" | "bank"; rect: CbRect; label: string | null }[] = [
  { key: "charge", rect: CB_METER_ZONE, label: null },
  { key: "charge", rect: CB_PAD_RECT, label: "Charge" },
  { key: "bank", rect: CB_BANK_RECT, label: "Bank" },
];

const inRect = (r: CbRect, x: number, y: number) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;

/**
 * What a touch at world (x, y) presses: the BANK button, else CHARGE anywhere from the surge strip down (the pad and the
 * meters: a big target for hammering), else nothing.
 */
export function cbPadAt(x: number, y: number): "bank" | "charge" | null {
  if (inRect(CB_BANK_RECT, x, y)) return "bank";
  if (y >= STRIP_Y + 24) return "charge";
  return null;
}

/** A stable 0…1 hash of integers (cosmetic jitter only). */
function jitter(a: number, b: number, c = 0): number {
  let h = Math.imul(a ^ 0x9e3779b1, 0x85ebca6b) ^ Math.imul(b + 0x632be5ab, 0xc2b2ae35) ^ Math.imul(c + 17, 0x27d4eb2f);
  h ^= h >>> 15;
  h = Math.imul(h, 0x2c1b3c6d);
  h ^= h >>> 12;
  return (h >>> 0) / 4294967296;
}

function rr(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  const k = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + k, y);
  ctx.arcTo(x + w, y, x + w, y + h, k);
  ctx.arcTo(x + w, y + h, x, y + h, k);
  ctx.arcTo(x, y + h, x, y, k);
  ctx.arcTo(x, y, x + w, y, k);
  ctx.closePath();
}

function text(ctx: CanvasRenderingContext2D, s: string, x: number, y: number, size: number, colour: string, align: CanvasTextAlign = "center", weight = 800): void {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.fillStyle = colour;
  ctx.fillText(s, x, y);
}

/** Text shrunk to fit `maxW` (never below 11 px). */
function fitText(ctx: CanvasRenderingContext2D, s: string, x: number, y: number, size: number, maxW: number, colour: string, align: CanvasTextAlign = "center", weight = 900): void {
  let px = size;
  ctx.font = `${weight} ${px}px ${FONT}`;
  while (px > 11 && ctx.measureText(s).width > maxW) {
    px -= 1;
    ctx.font = `${weight} ${px}px ${FONT}`;
  }
  text(ctx, s, x, y, px, colour, align, weight);
}

const multText = (m: number) => `×${Math.floor(m / 100)}.${Math.floor((m % 100) / 10)}`;

/** The safe meter's next milestone (its fill is the way from the last one to the next). */
const MILESTONES = [2_000, 5_000, 10_000, 15_000, 20_000, 25_000, 30_000, 40_000, 60_000];
function milestone(banked: number): { lo: number; hi: number } {
  let lo = 0;
  for (const m of MILESTONES) {
    if (banked < m) return { lo, hi: m };
    lo = m;
  }
  return { lo, hi: lo + 20_000 };
}

function meter(ctx: CanvasRenderingContext2D, r: CbRect, frac: number, colour: string, label: string, big: string, sub: string, danger: number, tick: number, shine: boolean): void {
  rr(ctx, r.x, r.y, r.w, r.h, 14);
  ctx.fillStyle = PANEL;
  ctx.fill();
  ctx.strokeStyle = EDGE;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.save();
  rr(ctx, r.x, r.y, r.w, r.h, 14);
  ctx.clip();
  const fh = r.h * Math.max(0, Math.min(1, frac));
  if (fh > 0) {
    const g = ctx.createLinearGradient(0, r.y + r.h - fh, 0, r.y + r.h);
    g.addColorStop(0, colour);
    g.addColorStop(1, "rgba(0,0,0,0.25)");
    ctx.fillStyle = g;
    ctx.fillRect(r.x, r.y + r.h - fh, r.w, fh);
    ctx.fillStyle = shine ? "rgba(255,255,255,0.75)" : "rgba(255,255,255,0.45)";
    ctx.fillRect(r.x, r.y + r.h - fh, r.w, 2);
  }
  if (danger > 0) {
    const pulse = reducedMotion() ? 0.8 : 0.6 + 0.4 * Math.sin(tick * 0.5);
    ctx.fillStyle = `rgba(255,77,94,${(danger * 0.32 * pulse).toFixed(3)})`;
    ctx.fillRect(r.x, r.y, r.w, r.h);
  }
  ctx.fillStyle = "rgba(255,255,255,0.05)";
  for (let i = 1; i < 10; i++) ctx.fillRect(r.x, r.y + Math.round((r.h * i) / 10), r.w, 1);
  ctx.restore();
  // The label on its own dark tab, readable over any fill.
  ctx.font = `900 11px ${FONT}`;
  const lw = Math.min(r.w - 12, ctx.measureText(label).width + 16);
  rr(ctx, r.x + (r.w - lw) / 2, r.y + 8, lw, 20, 10);
  ctx.fillStyle = "rgba(7,7,10,0.78)";
  ctx.fill();
  text(ctx, label, r.x + r.w / 2, r.y + 18, 11, DIM, "center", 900);
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.7)";
  ctx.shadowBlur = 8;
  fitText(ctx, big, r.x + r.w / 2, r.y + r.h * 0.42, 36, r.w - 16, TXT);
  if (sub) fitText(ctx, sub, r.x + r.w / 2, r.y + r.h * 0.42 + 34, 18, r.w - 16, fh > r.h * 0.5 ? "#FFFFFF" : colour);
  ctx.restore();
}

/** One crackling arc from (x, y) downwards, its zigzag from the tick (cosmetic). */
function arc(ctx: CanvasRenderingContext2D, x0: number, y0: number, seed: number, tick: number): void {
  let x = x0;
  let y = y0;
  ctx.beginPath();
  ctx.moveTo(x, y);
  for (let k = 0; k < 6; k++) {
    x += (jitter(seed, tick, k) - 0.5) * 40;
    y += 14 + jitter(seed, tick, k + 9) * 14;
    ctx.lineTo(x, y);
  }
  ctx.stroke();
}

/** Draws the world at its own size (the caller scales the context). */
export function drawChargebankWorld(ctx: CanvasRenderingContext2D, s: CbState): void {
  const W = CB_WORLD_W;
  const H = CB_WORLD_H;
  const t = s.tick;
  const still = reducedMotion();
  const phase = cbPhase(s.cycles, s.ci, Math.max(1, t));
  const tell = phase.lit / CB_LIGHTS;
  const surge = phase.surge;
  ctx.fillStyle = CB_BG;
  ctx.fillRect(0, 0, W, H);

  // The edge glow as the warning builds; full red in a surge.
  if (tell > 0 || surge) {
    const a = surge ? 0.75 * Math.max(0.2, 1 - phase.surgeAge / CB_SURGE_TICKS) : tell * 0.5 * (still ? 0.8 : 0.6 + 0.4 * Math.sin(t * (0.17 + phase.lit * 0.13)));
    const g = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.max(W, H) * 0.75);
    g.addColorStop(0, "rgba(255,77,94,0)");
    g.addColorStop(1, `rgba(255,77,94,${a.toFixed(3)})`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  }

  // Shake: a wipe's or a surge's, from the tick (cosmetic).
  const wipeAge = t - s.lastWipeTick;
  const shake = still ? 0 : wipeAge >= 0 && wipeAge < 24 ? (24 - wipeAge) * 0.7 : surge && phase.surgeAge < 16 ? (16 - phase.surgeAge) * 0.4 : phase.lit > 0 ? phase.lit * 0.4 : 0;
  ctx.save();
  if (shake > 0) ctx.translate((jitter(t, 1) - 0.5) * 2 * shake, (jitter(t, 2) - 0.5) * 2 * shake);

  // Arcs crackle behind the meters during a warning and a surge.
  if ((tell > 0 || surge) && !still) {
    ctx.save();
    ctx.strokeStyle = surge ? "#FFFFFF" : "rgba(255,140,150,0.6)";
    ctx.shadowColor = RED;
    ctx.shadowBlur = 12;
    ctx.lineWidth = surge ? 3 : 1.5;
    const n = surge ? 6 : phase.lit;
    for (let i = 0; i < n; i++) arc(ctx, jitter(t >> 1, i, 3) * W, METER_Y + jitter(t >> 1, i, 4) * 160, i, t >> 1);
    ctx.restore();
  }

  // The banked total, and the run's clock as a thin bar.
  ctx.fillStyle = "#1B1B23";
  ctx.fillRect(0, 0, W, 4);
  ctx.fillStyle = GOLD;
  ctx.fillRect(0, 0, Math.round((W * Math.min(t, CB_RUN_TICKS)) / CB_RUN_TICKS), 4);
  text(ctx, "BANKED", PAD, 26, 11, DIM, "left", 800);
  ctx.save();
  ctx.shadowColor = "rgba(242,199,92,0.45)";
  ctx.shadowBlur = 14;
  text(ctx, cbNum(s.banked), PAD, 56, 32, GOLD, "left", 900);
  ctx.restore();
  text(ctx, `${s.deposits} deposit${s.deposits === 1 ? "" : "s"}`, W - PAD, 24, 12, DIM, "right", 800);
  text(ctx, `${s.clutches} clutch${s.clutches === 1 ? "" : "es"}`, W - PAD, 43, 12, s.clutches ? GOLD : DIM, "right", 800);
  text(ctx, `${s.pressured} under pressure`, W - PAD, 62, 12, s.pressured ? GOLD : DIM, "right", 800);

  // The surge strip: three warning lights.
  const fizzling = phase.fizzledAgo !== null;
  const bankNow = phase.clutch;
  text(ctx, "SURGE", PAD, STRIP_Y, 11, bankNow ? RED : DIM, "left", 900);
  for (let i = 0; i < CB_LIGHTS; i++) {
    const x = W / 2 - 52 + i * 52;
    const on = i < phase.lit;
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, STRIP_Y, on ? 12 : 10, 0, Math.PI * 2);
    ctx.fillStyle = on ? RED : "#1D1D25";
    if (on) {
      ctx.shadowColor = RED;
      ctx.shadowBlur = 18;
    }
    ctx.fill();
    ctx.restore();
    if (on) {
      ctx.beginPath();
      ctx.arc(x, STRIP_Y, 4.5, 0, Math.PI * 2);
      ctx.fillStyle = "#FFFFFF";
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.arc(x, STRIP_Y, 10, 0, Math.PI * 2);
      ctx.strokeStyle = "#2C2C36";
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
  }
  const status = surge ? "SURGE!" : bankNow ? "BANK NOW" : phase.lit > 0 ? "WARNING" : fizzling ? "FIZZLED" : "CALM";
  text(ctx, status, W - PAD, STRIP_Y, 11, surge || phase.lit > 0 ? RED : fizzling ? CYAN : DIM, "right", 900);

  // The meters.
  const m = cbMult(s.held, s.lv.multTicks);
  const value = cbValue(s.charge, s.held, s.lv.multTicks);
  meter(ctx, CB_CHARGE_METER, s.charge / CB_CMAX, m >= 400 ? GOLD_HI : GOLD, "CHARGE · UNBANKED", cbNum(value), s.charge > 0 ? multText(m) : "×1.0", tell, t, m >= 400);
  const ms = milestone(s.banked);
  meter(ctx, CB_BANK_METER, (s.banked - ms.lo) / (ms.hi - ms.lo), CYAN, "BANK · SAFE", cbNum(s.banked), `next ${cbNum(ms.hi)}`, 0, t, false);
  // The multiplier's climb, under the charge meter.
  const mr = CB_CHARGE_METER;
  ctx.fillStyle = "#1D1D25";
  rr(ctx, mr.x + 10, mr.y + mr.h - 20, mr.w - 20, 6, 3);
  ctx.fill();
  if (s.charge > 0) {
    ctx.fillStyle = GOLD;
    rr(ctx, mr.x + 10, mr.y + mr.h - 20, Math.max(6, ((mr.w - 20) * (m - CB_MULT_MIN)) / (CB_MULT_MAX - CB_MULT_MIN)), 6, 3);
    ctx.fill();
  }

  // The CHARGE pad.
  const p = CB_PAD_RECT;
  const tapAge = t - s.lastTap;
  const press = tapAge >= 0 && tapAge < CB_TAP_GAP ? 1 - tapAge / CB_TAP_GAP : 0;
  const sealed = t < s.sealUntil;
  const dead = sealed || surge;
  ctx.save();
  ctx.translate(p.x + p.w / 2, p.y + p.h / 2);
  const sc = 1 - press * 0.035;
  ctx.scale(sc, sc);
  rr(ctx, -p.w / 2, -p.h / 2, p.w, p.h, 18);
  ctx.fillStyle = dead ? "#17171E" : "#1A160B";
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = dead ? "#33333D" : GOLD;
  if (!dead) {
    ctx.shadowColor = GOLD;
    ctx.shadowBlur = 10 + press * 26;
  }
  ctx.stroke();
  ctx.shadowBlur = 0;
  if (sealed && !surge) {
    // The seal drains away across the pad.
    const left = (s.sealUntil - t) / CB_SEAL_TICKS;
    ctx.fillStyle = "rgba(79,227,255,0.12)";
    ctx.fillRect(-p.w / 2 + 3, p.h / 2 - 3 - (p.h - 6) * left, p.w - 6, (p.h - 6) * left);
  }
  text(ctx, dead ? (surge ? "SURGE" : "SEALING") : "CHARGE", 0, -10, 26, dead ? DIM : GOLD, "center", 900);
  if (!dead) text(ctx, "TAP FAST", 0, 20, 12, DIM, "center", 800);
  ctx.restore();

  // The BANK button.
  const b = CB_BANK_RECT;
  const holding = s.charge > 0;
  const urgent = holding && phase.lit >= 2;
  ctx.save();
  ctx.translate(b.x + b.w / 2, b.y + b.h / 2);
  rr(ctx, -b.w / 2, -b.h / 2, b.w, b.h, 18);
  if (holding) {
    const g = ctx.createLinearGradient(0, -b.h / 2, 0, b.h / 2);
    g.addColorStop(0, urgent ? "#FFB3BA" : "#BFF3FF");
    g.addColorStop(1, urgent ? RED : "#2BB5D6");
    ctx.fillStyle = g;
  } else ctx.fillStyle = "#14202A";
  ctx.fill();
  if (urgent) {
    ctx.shadowColor = RED;
    ctx.shadowBlur = still ? 20 : 20 + 10 * Math.sin(t * 0.33);
    ctx.strokeStyle = "#FFFFFF";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.shadowBlur = 0;
  }
  text(ctx, "BANK", 0, -8, 26, holding ? "#06121A" : "#3A5566", "center", 900);
  if (holding) fitText(ctx, `+${cbNum(value)}`, 0, 22, 14, b.w - 14, "#06121A", "center", 900);
  ctx.restore();

  // Pops: a deposit (gold, a clutch bigger), a wipe (red), a fizzle (cyan), a dodged surge.
  const bankAge = t - s.lastBankTick;
  if (bankAge >= 0 && bankAge < 60) {
    const k = 1 - bankAge / 60;
    const clutch = s.lastBankClutch === 1;
    ctx.save();
    ctx.globalAlpha = Math.min(1, k * 1.6);
    const y = MESSAGE_Y - (1 - k) * 24;
    ctx.lineWidth = 5;
    ctx.strokeStyle = "rgba(7,7,10,0.85)";
    const label = `${clutch ? "CLUTCH" : "BANKED"} +${cbNum(s.lastBankValue)}`;
    ctx.font = `900 ${clutch ? 28 : 22}px ${FONT}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.strokeText(label, W / 2, y);
    ctx.fillStyle = GOLD;
    ctx.fillText(label, W / 2, y);
    ctx.restore();
    // Gold sparks fly from the charge meter to the bank meter.
    if (!still && bankAge < 34) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      const from = { x: CB_CHARGE_METER.x + CB_CHARGE_METER.w / 2, y: CB_CHARGE_METER.y + CB_CHARGE_METER.h * 0.4 };
      const to = { x: CB_BANK_METER.x + CB_BANK_METER.w / 2, y: CB_BANK_METER.y + CB_BANK_METER.h * 0.4 };
      for (let i = 0; i < (clutch ? 26 : 16); i++) {
        const f = Math.min(1, bankAge / 22 + jitter(s.lastBankTick, i) * 0.3);
        const x = from.x + (to.x - from.x) * f + (jitter(s.lastBankTick, i, 1) - 0.5) * 40;
        const y2 = from.y + (to.y - from.y) * f - Math.sin(f * Math.PI) * (60 + jitter(s.lastBankTick, i, 2) * 50);
        ctx.globalAlpha = 1 - bankAge / 34;
        ctx.fillStyle = GOLD;
        ctx.fillRect(x - 2, y2 - 2, 4, 4);
      }
      ctx.restore();
    }
    if (clutch && bankAge < 18) {
      ctx.fillStyle = `rgba(242,199,92,${((0.3 * (18 - bankAge)) / 18).toFixed(3)})`;
      ctx.fillRect(-20, -20, W + 40, H + 40);
    }
  }
  if (wipeAge >= 0 && wipeAge < 70) {
    const k = 1 - wipeAge / 70;
    ctx.save();
    ctx.globalAlpha = Math.min(1, k * 1.6);
    ctx.font = `900 30px ${FONT}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const label = `WIPED −${cbNum(s.lastWipeValue)}`;
    ctx.lineWidth = 5;
    ctx.strokeStyle = "rgba(7,7,10,0.85)";
    ctx.strokeText(label, W / 2, MESSAGE_Y - (1 - k) * 24);
    ctx.fillStyle = RED;
    ctx.fillText(label, W / 2, MESSAGE_Y - (1 - k) * 24);
    ctx.restore();
    if (wipeAge < 20) {
      ctx.fillStyle = `rgba(255,77,94,${((0.55 * (20 - wipeAge)) / 20).toFixed(3)})`;
      ctx.fillRect(-20, -20, W + 40, H + 40);
    }
  } else if (surge && phase.surgeAge < 40 && s.lastWipeTick !== phase.cycle?.end) {
    ctx.save();
    ctx.globalAlpha = 1 - phase.surgeAge / 40;
    // Under a deposit's pop (a clutch just before the surge) the line sits below it, never across it.
    text(ctx, "SURGE DODGED", W / 2, bankAge >= 0 && bankAge < 60 ? MESSAGE_Y + 44 : MESSAGE_Y, 22, CYAN, "center", 900);
    ctx.restore();
  }
  if (fizzling && phase.fizzledAgo! < 40) {
    ctx.save();
    ctx.globalAlpha = 1 - phase.fizzledAgo! / 40;
    text(ctx, "FIZZLED", W / 2, STRIP_Y + 26, 14, CYAN, "center", 900);
    ctx.restore();
  }
  ctx.restore();

  // The buzzer: what was lost unbanked.
  if (s.ended && s.lostEnd > 0) {
    ctx.save();
    ctx.fillStyle = "rgba(7,7,10,0.55)";
    ctx.fillRect(0, MESSAGE_Y - 26, W, 52);
    text(ctx, `UNBANKED · LOST ${cbNum(s.lostEnd)}`, W / 2, MESSAGE_Y, 20, RED, "center", 900);
    ctx.restore();
  }
}

export function drawChargebank(ctx: CanvasRenderingContext2D, state: CbState, size: CanvasSize): void {
  // Screenshot tools only: a page that sets `window.__cbState` gets the state last drawn (display, never read back).
  const probe = typeof window !== "undefined" ? (window as unknown as { __cbState?: unknown }) : null;
  if (probe && "__cbState" in probe) probe.__cbState = state;
  ctx.save();
  ctx.scale(size.width / CB_WORLD_W, size.height / CB_WORLD_H);
  drawChargebankWorld(ctx, state);
  ctx.restore();
}

/** The sim game at a level with its art. */
export function chargebankArtGame(level?: Level | null): ArcadeGame<CbState, ArcadeInputEvent | null> {
  return { ...chargebankGameFor(level), draw: drawChargebank };
}

/* ================================ The reveal's picture of the run ================================ */

/** What the run picture needs (src/lib/duel/chargebankTimeline.ts builds it from the stored run). */
export interface CbRunPictureData {
  runTicks: number;
  endTick: number;
  held: readonly number[];
  sample: number;
  deposits: readonly { tick: number; value: number; clutch: boolean; pressured: boolean; total: number }[];
  wipes: readonly { tick: number; value: number }[];
  warnings: readonly { from: number; to: number; surge: boolean }[];
  banked: number;
  biggest: number;
  bankFull: number;
}

/** The run picture's own size in its units (drawn at any width, this aspect). */
export const CB_RUN_W = 340;
export const CB_RUN_H = 196;

/**
 * The run as one picture (the reveal's RunPicture): the minute left to right; the banked total as a gold line stepping
 * up at each deposit (clutch banks gold diamonds, other deposits under a lit light gold dots, calm ones grey), the
 * value held at each moment as a faint glow under it, every dealt warning a faint band (red for a true surge, cyan for
 * a fizzle) and every wipe a red cross at its tick and height. A dashed line marks the level's full Banked figure.
 */
export function paintChargebankRun(ctx: CanvasRenderingContext2D, d: CbRunPictureData): void {
  const W = CB_RUN_W;
  const H = CB_RUN_H;
  const X0 = 10;
  const X1 = W - 10;
  const TOP = 26;
  const BOT = H - 24;
  const total = d.runTicks;
  const maxHeld = d.held.reduce((a, b) => Math.max(a, b), 0);
  const yMax = Math.max(d.banked, maxHeld, d.bankFull, 1) * 1.1;
  const x = (tick: number) => X0 + ((X1 - X0) * Math.max(0, Math.min(total, tick))) / total;
  const y = (v: number) => BOT - ((BOT - TOP) * Math.max(0, v)) / yMax;

  // The plot's panel.
  rr(ctx, 0, 0, W, H, 14);
  ctx.fillStyle = PANEL;
  ctx.fill();
  ctx.strokeStyle = EDGE;
  ctx.lineWidth = 1;
  ctx.stroke();

  // The warnings: faint bands, a surge's hit a red tick on the top edge.
  for (const w of d.warnings) {
    ctx.fillStyle = w.surge ? "rgba(255,77,94,0.13)" : "rgba(79,227,255,0.08)";
    ctx.fillRect(x(w.from), TOP - 8, Math.max(1.5, x(w.to) - x(w.from)), BOT - TOP + 8);
    if (w.surge && w.to < total) {
      ctx.fillStyle = RED;
      ctx.fillRect(x(w.to) - 1, TOP - 8, 2, 6);
    }
  }

  // The baseline and the level's full Banked figure.
  ctx.fillStyle = "#2A2A34";
  ctx.fillRect(X0, BOT, X1 - X0, 1);
  ctx.save();
  ctx.setLineDash([4, 4]);
  ctx.strokeStyle = "rgba(242,199,92,0.45)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(X0, Math.round(y(d.bankFull)) + 0.5);
  ctx.lineTo(X1, Math.round(y(d.bankFull)) + 0.5);
  ctx.stroke();
  ctx.restore();
  text(ctx, `FULL ${cbNum(d.bankFull)}`, X0 + 2, y(d.bankFull) - 8, 11, "rgba(242,199,92,0.75)", "left", 800);

  // The value held, faintly.
  if (maxHeld > 0) {
    ctx.beginPath();
    ctx.moveTo(x(0), BOT);
    d.held.forEach((v, i) => ctx.lineTo(x(i * d.sample), y(v)));
    ctx.lineTo(x(Math.min(total, (d.held.length - 1) * d.sample)), BOT);
    ctx.closePath();
    ctx.fillStyle = "rgba(255,226,154,0.12)";
    ctx.fill();
    ctx.beginPath();
    d.held.forEach((v, i) => (i === 0 ? ctx.moveTo(x(0), y(v)) : ctx.lineTo(x(i * d.sample), y(v))));
    ctx.strokeStyle = "rgba(255,226,154,0.35)";
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  // The banked total: a gold line stepping up at each deposit.
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x(0), y(0));
  let level = 0;
  for (const dep of d.deposits) {
    ctx.lineTo(x(dep.tick), y(level));
    ctx.lineTo(x(dep.tick), y(dep.total));
    level = dep.total;
  }
  ctx.lineTo(x(d.endTick), y(level));
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 3;
  ctx.lineJoin = "round";
  ctx.shadowColor = "rgba(242,199,92,0.55)";
  ctx.shadowBlur = 8;
  ctx.stroke();
  ctx.restore();

  // The wipes: a red drop from what was held to nothing, and a cross at its tick.
  for (const w of d.wipes) {
    const wx = x(w.tick);
    const wy = y(w.value);
    ctx.save();
    ctx.setLineDash([3, 3]);
    ctx.strokeStyle = "rgba(255,77,94,0.7)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(wx, wy);
    ctx.lineTo(wx, BOT);
    ctx.stroke();
    ctx.restore();
    ctx.beginPath();
    ctx.arc(wx, wy, 7, 0, Math.PI * 2);
    ctx.fillStyle = RED;
    ctx.fill();
    ctx.strokeStyle = "#FFFFFF";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(wx - 3, wy - 3);
    ctx.lineTo(wx + 3, wy + 3);
    ctx.moveTo(wx + 3, wy - 3);
    ctx.lineTo(wx - 3, wy + 3);
    ctx.stroke();
  }

  // The deposits: clutch banks gold diamonds, under-pressure deposits gold dots, calm ones grey dots.
  let biggestAt: { tick: number; total: number } | null = null;
  for (const dep of d.deposits) {
    if (!biggestAt && dep.value === d.biggest) biggestAt = dep;
    const dx = x(dep.tick);
    const dy = y(dep.total);
    if (dep.clutch) {
      ctx.beginPath();
      ctx.moveTo(dx, dy - 7);
      ctx.lineTo(dx + 6, dy);
      ctx.lineTo(dx, dy + 7);
      ctx.lineTo(dx - 6, dy);
      ctx.closePath();
      ctx.fillStyle = GOLD_HI;
      ctx.fill();
      ctx.strokeStyle = CB_BG;
      ctx.lineWidth = 1.5;
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(dx, dy, 3.5, 0, Math.PI * 2);
      ctx.fillStyle = dep.pressured ? GOLD : DIM;
      ctx.fill();
    }
  }
  // The biggest deposit's figure over its marker.
  if (biggestAt && d.biggest > 0) {
    const bx = Math.max(X0 + 26, Math.min(X1 - 26, x(biggestAt.tick)));
    const by = Math.max(TOP - 4, y(biggestAt.total) - 15);
    ctx.save();
    ctx.lineWidth = 4;
    ctx.strokeStyle = PANEL;
    ctx.font = `900 12px ${FONT}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.strokeText(`+${cbNum(d.biggest)}`, bx, by);
    ctx.fillStyle = GOLD_HI;
    ctx.fillText(`+${cbNum(d.biggest)}`, bx, by);
    ctx.restore();
  }
  // The total at the run's end.
  text(ctx, cbNum(d.banked), X1 - 2, Math.max(TOP - 12, y(d.banked) - 12), 14, GOLD, "right", 900);

  // The clock under the minute.
  for (const sec of [0, 30, 60]) text(ctx, `${sec} s`, x(sec * 60), H - 11, 11, DIM, sec === 0 ? "left" : sec === 60 ? "right" : "center", 700);
}
