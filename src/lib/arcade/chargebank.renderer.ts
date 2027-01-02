/**
 * Charge & Bank's art (bankRev 1; docs/arcade-standard/chargebank.md), built to Joe's signed gallery round
 * (docs/mockups/joulz-games-gallery/chargebank/, signed 14 Dec 2026; built 18 Dec 2026). Display only: every frame is
 * drawn from the sim's state (pulses, arcs, motes and sparks from the tick or a hash of an index, never Math.random),
 * and the finishes from the time since the run ended on the presentation clock (finishPlaqueAge), while the stage holds
 * the submit (chargebankEndHoldMs). Never imported by the sim or the server replay. The one memory it keeps is per
 * canvas and presentation only: the charge and hold time on the last live frame, so the loss can drain what the buzzer
 * caught (the sim empties the meter on the buzzer's tick); a canvas that never saw the run draws a stand-in level.
 *
 * The world is CB_WORLD_W × CB_WORLD_H, a circuit board: a slim HUD (BANKED, the one big figure, and one CLUTCHED chip),
 * the surge rail (three big lamps on a live cable), the CHARGE tube (a glass cell of gold energy, the value held and the
 * multiplier on it, a ×1 to ×6 ladder up its edge) beside the BANK vault (stacked cyan cells filling towards the next
 * milestone), and the two thumb pads at the foot, whose drawn rectangles are exactly the stage's touch zones
 * (CB_TOUCH_ZONES, ChargebankPads). The scene (chargebankScene) carries the board and its floor on past the world.
 *
 * Juice words are small and sit inside one meter (CLUTCH +n and +n in the vault, WIPED −n in the tube); the finishes
 * play in the world: the win (nothing unbanked at the buzzer) turns the lamps gold, rings the vault with gold lightning,
 * slides three gold bolts shut across it and turns its cells gold (VAULT SEALED); the loss (charge caught unbanked)
 * overloads the tube, cracks the glass and drains the gold out red (LOST n); then the RUN BANKED card, red-framed on a
 * loss.
 *
 * bankRev 2's rounds are drawn by chargebankLook2.renderer.ts (the December 2026 look); `drawChargebankWorld`, the scene and
 * the hold time hand them over; bankRev 4's by chargebankLook4.renderer.ts, on the same console. Everything a bankRev 1 round draws is unchanged. The reveal's picture of a run serves both.
 */
import { chargebank2HoldMs, chargebank2Scene, drawChargebank2 } from "./chargebankLook2.renderer";
import { drawChargebank4 } from "./chargebankLook4.renderer";
import { withArcadeFx, type ArcadeFxSpec } from "./arcadeFx.renderer";
import type { ArcadeGame, ArcadeInputEvent, CanvasSize } from "./engine";
import type { Level } from "@/lib/levels/levels";
import {
  BANK_REV, CB_CLUTCH_DEN, CB_CLUTCH_NUM, CB_CMAX, CB_LIGHTS, CB_SURGE_TICKS, cbMult, cbNum, cbPhase, cbValue, type CbState,
} from "./chargebank";
import { CB2_PRESS_NEAR, CB2_PRESS_ON, chargebankGameOf, isCb2, type Cb2State } from "./chargebank2";
import { isCb4 } from "./chargebank4";
import { reducedMotion } from "./art.renderer";
import { deviceLayer } from "./cache.renderer";
import { finishPlaqueAge } from "./finishPlaque.renderer";
import type { ArenaSceneView } from "./arenaScene.renderer";
import { arcadeCanvasRatio, arcadeReducedEffects } from "@/lib/fx/lowEnd";

export const CB_WORLD_W = 390;
export const CB_WORLD_H = 720;
export const CB_BG = "#07070A";

const W = CB_WORLD_W;
const H = CB_WORLD_H;
const GOLD = "#F2C75C";
const GOLD_HI = "#FFE29A";
const GOLD_DK = "#9C7426";
const RED = "#FF4D5E";
const RED_HI = "#FF9AA4";
/** The loss card's frame (the gallery's red). */
const LOSS_RED = "#FF5A6E";
const CYAN = "#4FE3FF";
const TXT = "#F5F5F7";
const DIM = "#9A9AAB";
const INK = "#EEF2FF";
const INK_2 = "#B5C6DD";
const LINE = "#1E2640";
const FONT = "Archivo, system-ui, sans-serif";
const TAU = Math.PI * 2;

/** A rectangle in world pixels. */
export interface CbRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/* ================================ Layout (the gallery's layout(390, …), in world px) ================================ */

const SIDE = 14;
const GAP = 12;
/** The lamps' centre line. */
const RAIL_Y = 88;
const METER_Y = RAIL_Y + 34;
const PAD_H = 140;
const PAD_BOT = H - 8;
const PAD_Y = PAD_BOT - PAD_H;
const METER_BOT = PAD_Y - 14;
const METER_W = Math.floor((W - SIDE * 2 - GAP) / 2);
const CHARGE_PAD_W = Math.round((W - SIDE * 2 - GAP) * 0.58);
const LAMP_X = [W / 2 - 60, W / 2, W / 2 + 60] as const;

/** The CHARGE pad and the BANK button: drawn exactly here, hit-tested exactly here. */
export const CB_PAD_RECT: CbRect = { x: SIDE, y: PAD_Y, w: CHARGE_PAD_W, h: PAD_H };
export const CB_BANK_RECT: CbRect = { x: SIDE + CHARGE_PAD_W + GAP, y: PAD_Y, w: W - SIDE * 2 - GAP - CHARGE_PAD_W, h: PAD_H };
export const CB_CHARGE_METER: CbRect = { x: SIDE, y: METER_Y, w: METER_W, h: METER_BOT - METER_Y };
export const CB_BANK_METER: CbRect = { x: SIDE + METER_W + GAP, y: METER_Y, w: W - SIDE * 2 - GAP - METER_W, h: METER_BOT - METER_Y };

/**
 * The touch zones the stage lays over the world as real buttons (two thumbs: each its own element and its own
 * pointerdown, so CHARGE and BANK both work while the other is held): the CHARGE pad, the meters above it (a second,
 * bigger CHARGE zone for hammering) and the BANK button.
 */
const ZONE_TOP = RAIL_Y + 24;
export const CB_METER_ZONE: CbRect = { x: 0, y: ZONE_TOP, w: W, h: PAD_Y - ZONE_TOP };
export const CB_TOUCH_ZONES: readonly { key: "charge" | "bank"; rect: CbRect; label: string | null }[] = [
  { key: "charge", rect: CB_METER_ZONE, label: null },
  { key: "charge", rect: CB_PAD_RECT, label: "Charge" },
  { key: "bank", rect: CB_BANK_RECT, label: "Bank" },
];

const inRect = (r: CbRect, x: number, y: number) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;

/**
 * What a touch at world (x, y) presses: the BANK button, else CHARGE anywhere from under the surge rail down (the pad
 * and the meters: a big target for hammering), else nothing.
 */
export function cbPadAt(x: number, y: number): "bank" | "charge" | null {
  if (inRect(CB_BANK_RECT, x, y)) return "bank";
  if (y >= ZONE_TOP) return "charge";
  return null;
}

/* ================================ The finishes' timing ================================ */

/**
 * The finish's moment and payoff run until the card (ms after the run ended), and the card's numbers have counted up by
 * 2 s, when the stage's loop parks to a frame a second (battery.ts PARK_AFTER_MS); the stage holds the submit to the end.
 */
export const CB_CARD_MS = 1300;
export const CB_HOLD_MS = 3000;
/** The win: nothing unbanked at the buzzer. The loss: charge caught unbanked (`lostEnd`). */
export function chargebankWon(s: Pick<CbState, "ended" | "lostEnd">): boolean {
  return s.ended !== 0 && s.lostEnd === 0;
}
/** How long the stage holds an ended run's submit while its finish plays (display only). */
export function chargebankEndHoldMs(s: CbState): number {
  if (isCb2(s) || isCb4(s)) return chargebank2HoldMs(s);
  return s.ended ? CB_HOLD_MS : 0;
}
/** The scene's key: the run, then the finish (the floor warms gold on a win, red on a loss). */
export function chargebankSceneKey(s: CbState): number {
  // The December look: only its foot goes dark with the console.
  if (isCb2(s) || isCb4(s)) return s.ended ? 1 : 0;
  return s.ended ? (chargebankWon(s) ? 1 : 2) : 0;
}

/* ================================ Helpers ================================ */

type Ctx = CanvasRenderingContext2D;
const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const seg = (t: number, a: number, b: number) => clamp((t - a) / (b - a), 0, 1);
const easeOut = (k: number) => 1 - (1 - clamp(k, 0, 1)) ** 3;

/** A stable 0…1 hash of integers (cosmetic jitter only; the gallery's, so the scenery is laid out as signed). */
function hash(a: number, b: number, c = 0): number {
  let h = Math.imul((a | 0) ^ 0x9e3779b1, 0x85ebca6b) ^ Math.imul((b | 0) + 0x632be5ab, 0xc2b2ae35) ^ Math.imul((c | 0) + 17, 0x27d4eb2f);
  h ^= h >>> 15;
  h = Math.imul(h, 0x2c1b3c6d);
  h ^= h >>> 12;
  return (h >>> 0) / 4294967296;
}

function lerpCol(a: string, b: string, k: number): string {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const c = (s: number) => Math.round(lerp((pa >> s) & 255, (pb >> s) & 255, clamp(k, 0, 1)));
  return `rgb(${c(16)},${c(8)},${c(0)})`;
}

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

function rr(c: Ctx, x: number, y: number, w: number, h: number, r: number): void {
  const k = Math.min(r, w / 2, h / 2);
  c.beginPath();
  c.moveTo(x + k, y);
  c.arcTo(x + w, y, x + w, y + h, k);
  c.arcTo(x + w, y + h, x, y + h, k);
  c.arcTo(x, y + h, x, y, k);
  c.arcTo(x, y, x + w, y, k);
  c.closePath();
}

/** Whether this draw skips canvas blur (reduced effects). */
let lite = false;

function glow(c: Ctx, colour: string, blur: number): void {
  if (lite) return;
  c.shadowColor = colour;
  c.shadowBlur = blur;
}

interface TextOpts {
  align?: CanvasTextAlign;
  weight?: number;
  color?: string;
  /** Letter spacing in px. */
  ls?: number;
  /** Archivo's expanded width (the gallery's big figures). */
  wide?: boolean;
  /** Shrink to fit this width (never below 10 px; never cut). */
  max?: number | undefined;
  glow?: string | null;
  blur?: number;
  stroke?: string;
  strokeW?: number;
  base?: CanvasTextBaseline;
}

function setFont(c: Ctx, size: number, o: TextOpts): void {
  c.font = `${o.weight ?? 800} ${size}px ${FONT}`;
  const x = c as unknown as { letterSpacing?: string; fontStretch?: string };
  if ("letterSpacing" in c) x.letterSpacing = `${o.ls ?? 0}px`;
  if ("fontStretch" in c) x.fontStretch = o.wide ? "expanded" : "normal";
}

/** Canvas text (shrunk to fit `max`, never below 10 px, never cut). */
function text(c: Ctx, s: string, x: number, y: number, size: number, o: TextOpts = {}): void {
  c.save();
  setFont(c, size, o);
  if (o.max) {
    let px = size;
    while (px > 10 && c.measureText(s).width > o.max) {
      px -= 1;
      setFont(c, px, o);
    }
  }
  c.textAlign = o.align ?? "center";
  c.textBaseline = o.base ?? "middle";
  if (o.glow) glow(c, o.glow, o.blur ?? 14);
  if (o.stroke) {
    c.lineWidth = o.strokeW ?? 5;
    c.strokeStyle = o.stroke;
    c.lineJoin = "round";
    c.strokeText(s, x, y);
  }
  c.fillStyle = o.color ?? TXT;
  c.fillText(s, x, y);
  c.restore();
}

function measure(c: Ctx, s: string, size: number, o: TextOpts = {}): number {
  c.save();
  setFont(c, size, o);
  const w = c.measureText(s).width;
  c.restore();
  return w;
}

/** A jagged bolt from A to B (n segments, amplitude amp), the same for the same seed. Returns its points. */
function bolt(c: Ctx, ax: number, ay: number, bx: number, by: number, n: number, amp: number, seed: number, width: number, col: string, halo?: string): [number, number][] {
  const pts: [number, number][] = [[ax, ay]];
  const dx = bx - ax;
  const dy = by - ay;
  const L = Math.hypot(dx, dy) || 1;
  const nx = -dy / L;
  const ny = dx / L;
  for (let i = 1; i < n; i++) {
    const k = i / n;
    const o = (hash(seed, i, 7) - 0.5) * 2 * amp * Math.sin(Math.PI * k);
    pts.push([ax + dx * k + nx * o, ay + dy * k + ny * o]);
  }
  pts.push([bx, by]);
  c.save();
  c.lineJoin = "round";
  c.lineCap = "round";
  glow(c, halo ?? col, width * 5);
  c.strokeStyle = col;
  c.lineWidth = width;
  c.beginPath();
  pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.stroke();
  c.shadowBlur = 0;
  c.strokeStyle = "rgba(255,255,255,.9)";
  c.lineWidth = Math.max(1, width * 0.4);
  c.stroke();
  c.restore();
  return pts;
}

/** A small juice word: pops in, holds, fades (k 0…1 over its life; `hold` keeps it up at the end). */
function pop(c: Ctx, s: string, x: number, y: number, k: number, o: { size?: number; color?: string; glow?: string; max?: number; rise?: number; hold?: boolean } = {}): void {
  if (k <= 0 || (k >= 1 && !o.hold)) return;
  const a = k < 0.12 ? k / 0.12 : k > 0.75 && !o.hold ? (1 - k) / 0.25 : 1;
  const sc = k < 0.12 ? 0.7 + 0.3 * (k / 0.12) + 0.1 * Math.sin((k / 0.12) * Math.PI) : 1;
  c.save();
  c.globalAlpha *= a;
  c.translate(x, y - (o.rise ?? 14) * Math.min(1, k));
  c.scale(sc, sc);
  text(c, s, 0, 0, o.size ?? 20, { max: o.max, color: o.color ?? GOLD_HI, stroke: "rgba(6,6,10,.9)", strokeW: 5, weight: 900, glow: o.glow ?? "rgba(242,199,92,.6)", blur: 14, wide: true });
  c.restore();
}

function diamond(c: Ctx, x: number, y: number, r: number, col: string): void {
  c.fillStyle = col;
  c.beginPath();
  c.moveTo(x, y - r);
  c.lineTo(x + r, y);
  c.lineTo(x, y + r);
  c.lineTo(x - r, y);
  c.closePath();
  c.fill();
}

function boltIcon(c: Ctx, x: number, y: number, s: number, col: string): void {
  c.save();
  c.translate(x, y);
  c.fillStyle = col;
  glow(c, col, 10);
  c.beginPath();
  c.moveTo(s * 0.15, -s);
  c.lineTo(-s * 0.6, s * 0.12);
  c.lineTo(-s * 0.05, s * 0.12);
  c.lineTo(-s * 0.2, s);
  c.lineTo(s * 0.6, -s * 0.15);
  c.lineTo(s * 0.05, -s * 0.15);
  c.closePath();
  c.fill();
  c.restore();
}

function sparks(c: Ctx, x: number, y: number, k: number, n: number, spread: number, col: string, seed: number, fall: number): void {
  if (k <= 0 || k >= 1) return;
  c.save();
  c.fillStyle = col;
  c.globalAlpha *= 1 - k;
  for (let i = 0; i < (lite ? Math.ceil(n / 2) : n); i++) {
    const a = hash(seed, i, 1) * TAU;
    const sp = spread * (0.4 + hash(seed, i, 2) * 0.6);
    c.fillRect(x + Math.cos(a) * sp * k, y + Math.sin(a) * sp * k + fall * k * k, 2.5, 2.5);
  }
  c.restore();
}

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
const bankFracOf = (banked: number) => {
  const m = milestone(banked);
  return (banked - m.lo) / (m.hi - m.lo);
};
const multText = (m: number) => `×${Math.floor(m / 100)}.${Math.floor((m % 100) / 10)}`;

/* ================================ What one frame shows ================================ */

type ChargePad = "live" | "tap" | "dead";
type BankPad = "calm" | "warn" | "now" | "press" | "dead" | "empty" | "sealed";

/** One frame's look, worked out from the state (and the finish's age): the gallery's scene state. */
interface Look {
  banked: number;
  clutches: number;
  /** The tube's fill, 0…1. */
  charge: number;
  /** The multiplier (hundredths) held. */
  mult: number;
  held: number;
  heldText: string;
  heldCol: string | null;
  multText: string;
  lit: number;
  lampCol: (string | null)[] | null;
  status: string;
  statusCol: string;
  redEdge: number;
  goldEdge: number;
  target: string;
  bankFrac: number;
  cellFlash: { n: number; k: number } | null;
  bankFlash: number;
  sealed: number;
  overload: number;
  wiped: number;
  cracks: number;
  shake: number;
  chargePad: ChargePad;
  deadWord: string;
  deadCol: string;
  bankPad: BankPad;
  bankSub: string;
  /** bankRev 2 only: the chevrons (in or out) while a warning is lit, its words on Easy, the window left (1 → 0), the ring. */
  cue: { inward: boolean; words: string | null; window: number | null } | null;
  beat: Beat | null;
  fx: ((c: Ctx, t: number) => void)[];
}

/** The CHARGE pad's beat (bankRev 2): how far the next ring has closed, whether a press now is on the mark, and the last press. */
interface Beat {
  /** 0 as the ring starts to close, 1 on the mark. */
  close: number;
  /** The ring just past the mark, 0…1 of the time a late press still counts (null: none). */
  past: number | null;
  on: boolean;
  /** This pulse has already had its press. */
  spent: boolean;
  word: string | null;
  wordCol: string;
  wordAge: number;
  /** The half-second lock after a deposit: how much of it is left, 1 → 0. */
  lock: number;
}
function beatOf(s: Cb2State): Beat {
  const t = s.tick;
  const near = s.lv2.nearTicks;
  let i = s.pi;
  while (i < s.pulses.length && s.pulses[i]!.hit < t) i++;
  const next = s.pulses[i];
  const last = i > 0 ? s.pulses[i - 1] : undefined;
  const at = s.pulses[s.pi];
  const age = t - s.lastPressTick;
  const on = s.lastPress === CB2_PRESS_ON;
  return {
    close: next && t >= next.from ? clamp((t - next.from) / Math.max(1, next.hit - next.from), 0, 1) : 0,
    past: last && t - last.hit <= near ? (t - last.hit) / near : null,
    on: Boolean(at) && s.pi !== s.spent && Math.abs(t - at!.hit) <= s.lv2.onTicks,
    spent: s.pi === s.spent,
    word: age >= 0 && age < 30 ? (s.lastPress === CB2_PRESS_ON || s.lastPress === CB2_PRESS_NEAR ? `+${cbNum(s.lastGain)}` : "MISS") : null,
    wordCol: on ? GOLD_HI : s.lastPress === CB2_PRESS_NEAR ? "#FFFFFF" : RED_HI,
    wordAge: age / 30,
    lock: t < s.sealUntil ? (s.sealUntil - t) / 30 : 0,
  };
}

/** Per canvas, presentation only: the meter on the last live frame (the loss drains what the buzzer caught). */
const lastLive = new WeakMap<object, { tick: number; charge: number; held: number }>();

function lookOf(s: CbState, ageMs: number, still: boolean, memo: { tick: number; charge: number; held: number } | undefined): Look {
  // Effects keep running after the buzzer on the presentation clock (in ticks), so a pop never freezes mid-flight.
  const now = s.ended ? s.tick + ageMs / (1000 / 60) : s.tick;
  const phase = cbPhase(s.cycles, s.ci, Math.max(1, s.tick));
  const two = isCb2(s) ? s : null;
  // bankRev 2's vault fills to the run's target; bankRev 1's to the next milestone.
  const fracOf = (banked: number) => (two ? clamp(banked / two.target, 0, 1) : bankFracOf(banked));
  const cycle = phase.cycle;
  const bankAge = now - s.lastBankTick;
  const wipeAge = now - s.lastWipeTick;
  const tapAge = now - s.lastTap;
  const clutchedHere = s.lastBankClutch === 1 && cycle !== null && cycle.surge && cycle.lights.length >= CB_LIGHTS && s.lastBankTick >= cycle.lights[CB_LIGHTS - 1]!;
  const lit = phase.surge ? CB_LIGHTS : phase.lit;
  const multTicks = s.lv.multTicks;
  const mult = cbMult(s.held, multTicks);
  const value = cbValue(s.charge, s.held, multTicks);
  const fizzled = phase.fizzledAgo !== null && phase.fizzledAgo < 24 && lit === 0 ? s.cycles[s.ci - 1] ?? null : null;
  const ms = milestone(s.banked);
  const fx: Look["fx"] = [];
  const L: Look = {
    banked: s.banked,
    clutches: s.clutches,
    charge: s.charge / CB_CMAX,
    mult,
    held: value,
    heldText: value > 0 ? `+${cbNum(value)}` : "0",
    heldCol: null,
    multText: multText(s.charge > 0 ? mult : 100),
    lit,
    lampCol: clutchedHere ? [GOLD, GOLD, GOLD] : fizzled && !two ? fizzled.lights.map(() => CYAN) : null,
    status: "CALM",
    statusCol: DIM,
    redEdge: lit / CB_LIGHTS,
    goldEdge: 0,
    target: two ? (s.banked >= two.target ? "TARGET MET" : `TARGET ${cbNum(two.target)}`) : `TO ${cbNum(ms.hi)}`,
    bankFrac: fracOf(s.banked),
    cellFlash: null,
    bankFlash: 0,
    sealed: 0,
    overload: 0,
    wiped: 0,
    cracks: 0,
    shake: 0,
    chargePad: tapAge >= 0 && tapAge < 3 ? "tap" : "live",
    deadWord: "SURGE",
    deadCol: "#8A4A52",
    bankPad: "calm",
    bankSub: value > 0 ? `+${cbNum(value)}` : "",
    cue: null,
    beat: two && !s.ended ? beatOf(two) : null,
    fx,
  };
  if (s.charge === 0) L.mult = 100;

  // The surge rail's words and the board's edges.
  if (phase.surge) {
    L.status = clutchedHere ? "SAFE" : "SURGE!";
    L.statusCol = clutchedHere ? GOLD_HI : RED;
    L.redEdge = clutchedHere ? 0.2 : Math.max(0.3, 1 - phase.surgeAge / CB_SURGE_TICKS);
  } else if (two && lit > 0) {
    // The chevrons alone say which it is, the same from the first light to the last; the rest looks alike for both.
    L.status = clutchedHere ? "CLUTCH" : "";
    L.statusCol = GOLD_HI;
    if (!clutchedHere && cycle) {
      const third = cycle.lights[CB_LIGHTS - 1]!;
      L.cue = {
        inward: cycle.surge,
        words: two.lv2.labelled ? (cycle.surge ? "REAL SURGE" : "FALSE ALARM") : null,
        window: lit >= CB_LIGHTS ? clamp((cycle.end - s.tick) / (cycle.end - third), 0, 1) : null,
      };
    }
  } else if (lit >= CB_LIGHTS) {
    L.status = clutchedHere ? "CLUTCH" : "BANK NOW";
    L.statusCol = GOLD_HI;
  } else if (lit > 0) {
    L.status = "WARNING";
    L.statusCol = RED;
  } else if (phase.fizzledAgo !== null) {
    L.status = two ? "FALSE ALARM" : "FIZZLED";
    L.statusCol = CYAN;
  }
  if (clutchedHere) {
    L.redEdge = Math.min(L.redEdge, 0.4 * Math.max(0, 1 - bankAge / 40));
    L.goldEdge = 0.6 * Math.max(0, 1 - bankAge / 45);
  }

  // A deposit: the vault's top cells flash, BANKED flashes, the charge streams across, a small word in the vault.
  if (bankAge >= 0 && bankAge < 90) {
    const clutch = s.lastBankClutch === 1;
    const gained = Math.max(1, Math.round((fracOf(s.banked) - fracOf(Math.max(0, s.banked - s.lastBankValue))) * cellCount()));
    if (bankAge < 54) L.cellFlash = { n: gained, k: 1 - bankAge / 54 };
    if (bankAge < 40) L.bankFlash = 1 - bankAge / 40;
    const b = CB_BANK_METER;
    if (!still) fx.push((c, t) => clutchStream(c, clutch ? bankAge / 33 : bankAge / 20, t, clutch));
    if (two && clutch) {
      // The deposit, then the clutch bonus on top of it.
      const plain = Math.ceil((s.lastBankValue * CB_CLUTCH_DEN) / CB_CLUTCH_NUM);
      const k = still ? 0.5 : bankAge / 90;
      fx.push(() => pop(c0(), `+${cbNum(plain)}`, b.x + b.w / 2, b.y + b.h * 0.24, k, { size: 17, max: b.w - 14 }));
      fx.push(() => pop(c0(), `CLUTCH +${cbNum(s.lastBankValue - plain)}`, b.x + b.w / 2, b.y + b.h * 0.24 + 24, k, { size: 17, max: b.w - 14 }));
    } else fx.push(() =>
      pop(c0(), clutch ? `CLUTCH +${cbNum(s.lastBankValue)}` : `+${cbNum(s.lastBankValue)}`, b.x + b.w / 2, b.y + b.h * 0.24, still ? 0.5 : bankAge / 90, {
        size: clutch ? 17 : 16,
        max: b.w - 14,
      }),
    );
  }

  // A wipe: the bolt from the third lamp, the glass cracks, the charge drains red, sparks fall, a short shake.
  if (wipeAge >= 0 && wipeAge < 80) {
    L.wiped = 1;
    L.charge = 0.85 * (1 - easeOut(wipeAge / 30));
    L.cracks = easeOut(wipeAge / 18) * (wipeAge > 50 ? 1 - (wipeAge - 50) / 30 : 1);
    L.heldText = wipeAge < 5 ? `+${cbNum(s.lastWipeValue)}` : "0";
    L.heldCol = RED_HI;
    L.shake = still ? 0 : wipeAge < 30 ? 4 * (1 - wipeAge / 30) : 0;
    const ch = CB_CHARGE_METER;
    if (!still) fx.push(() => sparks(c0(), ch.x + ch.w / 2, ch.y + ch.h * 0.6, (wipeAge - 3) / 45, 40, 80, RED_HI, s.lastWipeTick, 90));
    fx.push(() => pop(c0(), `WIPED −${cbNum(s.lastWipeValue)}`, ch.x + ch.w / 2, ch.y + ch.h * 0.24, still ? 0.5 : (wipeAge + 4) / 84, { size: 17, color: RED_HI, glow: "rgba(255,77,94,.7)", max: ch.w - 14 }));
  }
  if (phase.surge && !clutchedHere && phase.surgeAge < 27 && !still) {
    const k = phase.surgeAge / 27;
    fx.push((c, t) => surgeStrike(c, k, t));
  }

  // The pads.
  const sealed = s.tick < s.sealUntil;
  if (phase.surge) {
    L.chargePad = "dead";
    L.deadWord = "SURGE";
    L.deadCol = "#8A4A52";
  } else if (sealed) {
    L.chargePad = "dead";
    L.deadWord = "SEALING";
    L.deadCol = "#8E7A4A";
  }
  if (phase.surge) {
    L.bankPad = "dead";
    L.bankSub = "";
  } else if (s.charge > 0) L.bankPad = two ? "calm" : phase.clutch ? "now" : lit > 0 ? "warn" : "calm";
  else if (bankAge >= 0 && bankAge < 10) L.bankPad = "press";
  else if (clutchedHere) L.bankPad = "now";
  else L.bankPad = "empty";

  if (!s.ended) return L;

  /* ----- The finishes (ageMs after the buzzer) ----- */
  const won = chargebankWon(s);
  L.chargePad = "dead";
  L.deadWord = "TIME";
  L.bankSub = "";
  L.shake = 0;
  if (won) {
    // The lamps turn gold one by one, gold lightning rings the vault, three bolts slide shut, the cells turn gold.
    const before = L.lampCol ?? [0, 1, 2].map((i) => (i < lit ? RED : null));
    const goldN = still ? 3 : Math.floor(ageMs / 160) + (ageMs >= 0 ? 1 : 0);
    L.lampCol = before.map((col, i) => (i < goldN ? GOLD : col));
    L.lit = Math.max(lit, Math.min(3, goldN));
    L.status = "TIME";
    L.statusCol = GOLD_HI;
    const sealK = still ? 1 : seg(ageMs, 380, 1150);
    L.sealed = sealK;
    L.target = sealK > 0.05 ? "ALL SAFE" : L.target;
    L.redEdge = L.redEdge * (1 - seg(ageMs, 0, 400));
    L.goldEdge = Math.max(L.goldEdge * (1 - seg(ageMs, 0, 400)), sealK > 0 ? 0.5 * Math.sin(sealK * Math.PI) + 0.3 * sealK : 0);
    L.bankFlash = Math.max(L.bankFlash, still ? 0 : 0.8 * Math.sin(Math.PI * seg(ageMs, 850, 1300)));
    L.deadCol = "#8E7A4A";
    L.bankPad = sealK > 0.3 ? "sealed" : "dead";
    if (sealK > 0) fx.push((c, t) => vaultSeal(c, sealK, t, still));
    const ch = CB_CHARGE_METER;
    fx.push(() => pop(c0(), "VAULT SEALED", ch.x + ch.w / 2, ch.y + ch.h * 0.25, still ? 0.5 : seg(ageMs, 500, 1200) * 0.5, { size: 19, max: ch.w - 14, hold: true }));
    return L;
  }
  // The loss: the buzzer catches charge unbanked; the tube overloads, cracks and drains red.
  const lost = s.lostEnd;
  const from = memo && memo.tick >= s.tick - 3 ? memo : null;
  const frac0 = from ? from.charge / CB_CMAX : 0.9;
  const mult0 = from ? cbMult(from.held, multTicks) : clamp(Math.round((lost * 1000) / (frac0 * CB_CMAX)), 100, 600);
  const hot = still ? 1 : seg(ageMs, 0, 600);
  const drain = still ? 1 : seg(ageMs, 550, 1250);
  L.overload = hot;
  L.cracks = still ? 1 : easeOut(seg(ageMs, 0, 700));
  L.charge = lerp(frac0, 0, easeOut(drain));
  L.mult = mult0;
  L.multText = multText(mult0);
  L.held = Math.round(lerp(lost, 0, drain));
  L.heldText = `+${cbNum(L.held)}`;
  L.heldCol = lerpCol("#FFFFFF", RED_HI, hot);
  L.lampCol = still ? [null, null, null] : [0, 1, 2].map((i) => (Math.floor(ageMs / 111 + i * 2) % 3 === 0 && ageMs < 1150 ? RED : null));
  L.lit = 0;
  L.status = "TIME";
  L.statusCol = RED;
  L.redEdge = 0.9 * hot * (1 - 0.6 * drain);
  L.goldEdge = 0;
  L.shake = still ? 0 : ageMs < 600 ? 2.5 : 0;
  L.bankPad = "dead";
  L.cellFlash = null;
  const ch = CB_CHARGE_METER;
  if (!still && ageMs < 800) {
    fx.push((c, t) => {
      const f = Math.floor(t * 16);
      for (let j = 0; j < 4; j++) {
        bolt(c, ch.x + ch.w * (0.2 + 0.2 * j), ch.y + ch.h * (0.35 + 0.1 * j), ch.x + ch.w * (0.1 + 0.25 * j) + (j % 2 ? 30 : -30), ch.y + ch.h * (0.25 + 0.15 * j), 6, 10, f * 4 + j, 1.6, "rgba(255,110,125,.9)", RED);
      }
    });
  }
  if (!still) for (let k = 0; k < 3; k++) fx.push(() => sparks(c0(), ch.x + ch.w * (0.3 + 0.2 * k), ch.y + ch.h * (0.55 + 0.1 * k), seg(ageMs, 550 + k * 150, 1250 + k * 150), 26, 40, RED_HI, 40 + k, 160));
  fx.push(() => pop(c0(), `LOST ${cbNum(lost)}`, ch.x + ch.w / 2, ch.y + ch.h * 0.2, still ? 0.5 : seg(ageMs, 600, 1300) * 0.5, { size: 18, color: RED_HI, glow: "rgba(255,77,94,.7)", max: ch.w - 14, hold: true }));
  return L;
}

/** The context of the draw in progress (the fx closures draw on it). */
let current: Ctx | null = null;
const c0 = (): Ctx => current!;

/* ================================ The board ================================ */

/** The circuit board under everything: faint gold traces, the same every frame (cached per device size). */
function paintTraces(c: Ctx, x0: number, y0: number, x1: number, y1: number): void {
  c.save();
  c.strokeStyle = "rgba(242,199,92,.06)";
  c.fillStyle = "rgba(242,199,92,.09)";
  c.lineWidth = 1;
  // Laid on a 390 × 720 tile so the world and the scene round it share one board.
  for (let ty = Math.floor(y0 / H) - 1; ty <= Math.ceil(y1 / H); ty++) {
    for (let tx = Math.floor(x0 / W) - 1; tx <= Math.ceil(x1 / W); tx++) {
      for (let i = 0; i < 26; i++) {
        const x = tx * W + Math.round(hash(i, 1, 3) * W);
        const y = ty * H + Math.round(hash(i, 2, 3) * H);
        if (x < x0 - 130 || x > x1 + 20 || y < y0 - 130 || y > y1 + 20) continue;
        const len = 30 + hash(i, 3, 3) * 80;
        const down = hash(i, 4, 3) > 0.5;
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(x + (down ? 0 : len), y + (down ? len : 0));
        c.lineTo(x + (down ? 14 : len + 14), y + (down ? len + 14 : 14));
        c.stroke();
        c.beginPath();
        c.arc(x, y, 2, 0, TAU);
        c.fill();
      }
    }
  }
  c.restore();
}

/** The floor under the pads: a warm shade from just above the pads to the world's foot (the scene carries it on). */
const FLOOR_Y = PAD_Y - 6;
function paintFloor(c: Ctx, x0: number, x1: number, y1: number): void {
  c.fillStyle = linear(c, 0, FLOOR_Y, 0, H, [[0, "rgba(28,24,14,0)"], [0.3, "rgba(28,24,14,.55)"], [1, "rgba(14,12,8,.9)"]]);
  c.fillRect(x0, FLOOR_Y, x1 - x0, H - FLOOR_Y);
  if (y1 > H) {
    c.fillStyle = "rgba(14,12,8,.9)";
    c.fillRect(x0, H, x1 - x0, y1 - H);
    c.strokeStyle = "rgba(242,199,92,.10)";
    c.lineWidth = 1;
    for (let y = H + 6; y < y1; y += 9) {
      c.beginPath();
      c.moveTo(x0, y + 0.5);
      c.lineTo(x1, y + 0.5);
      c.stroke();
    }
  }
}

function background(c: Ctx, L: Look, t: number): void {
  deviceLayer(c, "cb-board", (k) => {
    k.fillStyle = CB_BG;
    k.fillRect(0, 0, W, H);
    paintTraces(k, 0, 0, W, H);
    paintFloor(k, 0, W, H);
  });
  // A warm glow behind the charge, by how much is held.
  const ch = CB_CHARGE_METER;
  if (L.charge > 0) {
    c.fillStyle = radial(c, ch.x + ch.w / 2, ch.y + ch.h * 0.7, 10, ch.h * 0.8, [[0, `rgba(242,199,92,${(0.16 * L.charge).toFixed(3)})`], [1, "rgba(242,199,92,0)"]]);
    c.fillRect(0, 0, W, H);
  }
  // The warning's red: the edges glow as each light comes on, the whole board pulses at the third.
  if (L.redEdge > 0) {
    const pulse = L.lit >= 3 ? 0.75 + 0.25 * Math.sin(t * 18) : 1;
    const k = L.redEdge * pulse;
    for (const [x0, x1] of [[0, 46], [W, W - 46]] as const) {
      c.fillStyle = linear(c, x0, 0, x1, 0, [[0, `rgba(255,77,94,${(0.42 * k).toFixed(3)})`], [1, "rgba(255,77,94,0)"]]);
      c.fillRect(Math.min(x0, x1), 0, 46, H);
    }
    c.fillStyle = linear(c, 0, 0, 0, 90, [[0, `rgba(255,77,94,${(0.3 * k).toFixed(3)})`], [1, "rgba(255,77,94,0)"]]);
    c.fillRect(0, 0, W, 90);
    if (L.lit >= 3) {
      c.fillStyle = `rgba(255,40,60,${(0.07 * pulse).toFixed(3)})`;
      c.fillRect(0, 0, W, H);
    }
  }
  if (L.goldEdge > 0) {
    for (const [x0, x1] of [[0, 46], [W, W - 46]] as const) {
      c.fillStyle = linear(c, x0, 0, x1, 0, [[0, `rgba(242,199,92,${(0.4 * L.goldEdge).toFixed(3)})`], [1, "rgba(242,199,92,0)"]]);
      c.fillRect(Math.min(x0, x1), 0, 46, H);
    }
  }
}

/** The slim HUD: BANKED, the one big figure, and one small chip. */
function hud(c: Ctx, L: Look): void {
  text(c, "BANKED", SIDE, 15, 13, { align: "left", color: DIM, weight: 800, ls: 1.5 });
  const flash = L.bankFlash;
  text(c, cbNum(L.banked), SIDE - 1, 44, 40, {
    align: "left",
    color: flash > 0 ? lerpCol(GOLD, "#FFFFFF", flash * 0.6) : GOLD,
    weight: 900,
    wide: true,
    glow: `rgba(242,199,92,${(0.35 + 0.5 * flash).toFixed(3)})`,
    blur: 12 + 16 * flash,
    max: W - SIDE * 2 - 150,
  });
  // One chip: surges clutched so far.
  const label = "CLUTCHED";
  const val = String(L.clutches);
  const lw = measure(c, label, 13, { ls: 1 });
  const vw = measure(c, val, 17, { weight: 900 });
  const cw = lw + vw + 40;
  const ch = 30;
  const cx = W - SIDE - cw;
  const cy = 18;
  rr(c, cx, cy, cw, ch, 15);
  c.fillStyle = "rgba(20,18,12,.85)";
  c.fill();
  c.strokeStyle = "rgba(242,199,92,.28)";
  c.lineWidth = 1;
  c.stroke();
  diamond(c, cx + 13, cy + ch / 2, 5, GOLD_HI);
  text(c, label, cx + 24, cy + ch / 2 + 1, 13, { align: "left", color: DIM, ls: 1 });
  text(c, val, cx + cw - 12, cy + ch / 2 + 1, 17, { align: "right", color: GOLD_HI, weight: 900 });
}

/** The surge rail: three big lamps on a live cable across the board. */
function rail(c: Ctx, L: Look, t: number): void {
  const y = RAIL_Y;
  const lit = L.lit;
  if (L.cue) chevrons(c, L.cue, t);
  c.fillStyle = linear(c, 0, y - 3, 0, y + 3, [[0, "#5A4720"], [0.5, "#2A2214"], [1, "#15110A"]]);
  if (L.cue) rr(c, LAMP_X[0] - 21, y - 3, LAMP_X[2] - LAMP_X[0] + 42, 6, 3);
  else rr(c, SIDE + 52, y - 3, W - SIDE * 2 - 52 - 82, 6, 3);
  c.fill();
  if (!L.cue) text(c, "SURGE", SIDE, y, 13, { align: "left", color: lit ? RED : DIM, ls: 1.5 });
  const calm = L.status === "CALM";
  if (L.status) text(c, L.status, W - SIDE, y, 13, { align: "right", color: L.statusCol, ls: 1.5, glow: calm ? null : L.statusCol, blur: 8, max: 84 });
  const colOf = (i: number): string | null => (L.lampCol ? (L.lampCol[i] ?? null) : i < lit ? RED : null);
  // Arcs along the cable between lit lamps.
  const f = Math.floor(t * 14);
  for (let i = 1; i < 3; i++) {
    const on = colOf(i);
    if (on && colOf(i - 1)) bolt(c, LAMP_X[i - 1]! + 18, y, LAMP_X[i]! - 18, y, 7, 6, f * 3 + i, 1.6, on === RED ? "rgba(255,120,130,.9)" : on === CYAN ? "rgba(140,240,255,.9)" : "rgba(255,226,154,.95)");
  }
  // And down the screen's edges at two lights and more.
  if (lit >= 2 && !L.lampCol) {
    const g = Math.floor(t * 12);
    const to = CB_CHARGE_METER.y + CB_CHARGE_METER.h * 0.55;
    bolt(c, 4, y + 10, 8, to, 9, 7, g * 5 + 1, 1.4, "rgba(255,90,105,.85)");
    bolt(c, W - 4, y + 10, W - 8, to, 9, 7, g * 5 + 2, 1.4, "rgba(255,90,105,.85)");
  }
  for (let i = 0; i < 3; i++) lamp(c, LAMP_X[i]!, y, colOf(i), t, i, lit >= 3 && !L.lampCol);
}

/**
 * bankRev 2's cue: three chevrons on each side of the lamps from the first light on. Pointing in towards the lamps, a real
 * surge; pointing out, a false alarm. The direction is drawn, so it reads without colour, sound or motion (the light
 * running along them only repeats it). Under the lamps, the window after the third light, the same for both.
 */
const CHEVRON_X = [30, 58, 86] as const;
function chevrons(c: Ctx, cue: NonNullable<Look["cue"]>, t: number): void {
  const y = RAIL_Y + (cue.words ? 6 : 0);
  const run = reducedMotion() ? -1 : Math.floor(t * 6) % 4;
  c.save();
  c.lineCap = "round";
  c.lineJoin = "round";
  c.lineWidth = 5;
  CHEVRON_X.forEach((dx, i) => {
    // The light runs the way they point: towards the lamps (inner last) or away from them (outer last).
    const step = cue.inward ? i : 2 - i;
    c.strokeStyle = run < 0 || run === step ? "#FFFFFF" : "rgba(255,255,255,.72)";
    for (const side of [-1, 1]) {
      const x = side < 0 ? dx : W - dx;
      // The tip's side: towards the middle when it points in.
      const tip = (cue.inward ? -side : side) * 7;
      c.beginPath();
      c.moveTo(x - tip, y - 12);
      c.lineTo(x + tip, y);
      c.lineTo(x - tip, y + 12);
      c.stroke();
    }
  });
  c.restore();
  if (cue.words) for (const x of [58, W - 58]) text(c, cue.words, x, RAIL_Y - 19, 12, { color: "#FFFFFF", weight: 800, max: 92 });
  if (cue.window !== null) {
    const x0 = LAMP_X[0] - 21;
    const w = LAMP_X[2] - LAMP_X[0] + 42;
    c.fillStyle = "rgba(255,255,255,.18)";
    c.fillRect(x0, RAIL_Y + 26, w, 5);
    c.fillStyle = "#FFFFFF";
    c.fillRect(x0 + (w * (1 - cue.window)) / 2, RAIL_Y + 26, w * cue.window, 5);
  }
}

function lamp(c: Ctx, x: number, y: number, col: string | null, t: number, i: number, hot: boolean): void {
  c.save();
  c.fillStyle = linear(c, 0, y - 21, 0, y + 21, [[0, "#4A4A55"], [0.5, "#1C1C24"], [1, "#0C0C12"]]);
  c.beginPath();
  c.arc(x, y, 21, 0, TAU);
  c.fill();
  c.strokeStyle = "rgba(255,255,255,.12)";
  c.lineWidth = 1;
  c.stroke();
  if (col) {
    const pulse = hot ? 0.85 + 0.15 * Math.sin(t * 18 + i) : 1;
    glow(c, col, 30 * pulse);
    c.fillStyle = radial(c, x, y, 1, 16, [[0, "#FFFFFF"], [0.35, col === RED ? RED_HI : col === CYAN ? "#BFF6FF" : GOLD_HI], [1, col]], x - 4, y - 5);
    c.beginPath();
    c.arc(x, y, 16, 0, TAU);
    c.fill();
    c.shadowBlur = 0;
    c.strokeStyle = col === RED ? `rgba(255,77,94,${(0.5 * pulse).toFixed(3)})` : col === CYAN ? "rgba(79,227,255,.5)" : "rgba(255,226,154,.55)";
    c.lineWidth = 2;
    c.beginPath();
    c.arc(x, y, 23 + 2 * pulse, 0, TAU);
    c.stroke();
  } else {
    c.fillStyle = radial(c, x, y, 1, 16, [[0, "#3A3A46"], [1, "#15151C"]], x - 4, y - 5);
    c.beginPath();
    c.arc(x, y, 16, 0, TAU);
    c.fill();
    // The cold filament.
    c.strokeStyle = "rgba(255,120,130,.28)";
    c.lineWidth = 1.5;
    c.beginPath();
    c.moveTo(x - 6, y + 3);
    c.lineTo(x - 3, y - 3);
    c.lineTo(x, y + 3);
    c.lineTo(x + 3, y - 3);
    c.lineTo(x + 6, y + 3);
    c.stroke();
    c.fillStyle = "rgba(255,255,255,.18)";
    c.beginPath();
    c.ellipse(x - 5, y - 6, 4, 2.5, -0.6, 0, TAU);
    c.fill();
  }
  c.restore();
}

function cracks(c: Ctx, x: number, y: number, w: number, h: number, k: number, seed: number): void {
  c.save();
  c.strokeStyle = `rgba(255,235,235,${(0.75 * Math.min(1, k * 1.5)).toFixed(3)})`;
  c.lineWidth = 1.2;
  c.lineJoin = "round";
  const roots: [number, number][] = [[x + w * 0.3, y + h * 0.55], [x + w * 0.72, y + h * 0.35], [x + w * 0.5, y + h * 0.8]];
  roots.forEach(([cx, cy], ri) => {
    for (let b = 0; b < 5; b++) {
      const a = hash(seed, ri, b) * TAU;
      const len = (30 + hash(seed, ri, b + 9) * 60) * k;
      c.beginPath();
      c.moveTo(cx, cy);
      let px = cx;
      let py = cy;
      for (let s = 1; s <= 4; s++) {
        const aa = a + (hash(seed, ri * 10 + b, s) - 0.5) * 0.9;
        px += (Math.cos(aa) * len) / 4;
        py += (Math.sin(aa) * len) / 4;
        c.lineTo(px, py);
      }
      c.stroke();
    }
  });
  c.restore();
}

/** The CHARGE tube: a glass cell of gold energy, the value held and the multiplier on it, the ladder up its edge. */
function chargeTube(c: Ctx, L: Look, t: number, still: boolean): void {
  const { x, y, w, h } = CB_CHARGE_METER;
  c.save();
  rr(c, x, y, w, h, 18);
  c.fillStyle = linear(c, x, 0, x + w, 0, [[0, "#15130C"], [0.5, "#0B0A08"], [1, "#13110B"]]);
  c.fill();
  c.lineWidth = 2;
  c.strokeStyle = L.overload ? lerpCol("#6B5523", RED, L.overload) : "#5E4C22";
  c.stroke();
  // The glass.
  const gx = x + 7;
  const gy = y + 30;
  const gw = w - 14;
  const gh = h - 37;
  c.save();
  rr(c, gx, gy, gw, gh, 12);
  c.clip();
  c.fillStyle = "#08080C";
  c.fillRect(gx, gy, gw, gh);
  for (let i = 1; i < 10; i++) {
    const yy = gy + gh * (1 - i / 10);
    c.fillStyle = i % 5 ? "rgba(242,199,92,.10)" : "rgba(242,199,92,.22)";
    c.fillRect(gx, Math.round(yy), i % 5 ? 10 : gw, 1);
  }
  const k = clamp(L.charge, 0, 1);
  const ft = gy + gh * (1 - k);
  if (k > 0) {
    const hot = L.overload;
    const wipe = L.wiped;
    const top = wipe ? lerpCol(GOLD_HI, RED_HI, wipe) : hot ? lerpCol(GOLD_HI, RED_HI, hot) : GOLD_HI;
    const mid = wipe ? lerpCol(GOLD, RED, wipe) : hot ? lerpCol(GOLD, RED, hot) : GOLD;
    c.fillStyle = linear(c, 0, ft, 0, gy + gh, [[0, top], [0.18, mid], [1, wipe || hot ? "#4A0E16" : "#5A4011"]]);
    c.fillRect(gx, ft, gw, gy + gh - ft);
    // The energy inside: slow rising motes and two arcs under the surface.
    const room = Math.max(1, gy + gh - ft);
    c.fillStyle = "rgba(255,246,214,.45)";
    for (let i = 0; i < (lite ? 9 : 18); i++) {
      const mx = gx + 8 + hash(i, 5, 1) * (gw - 16);
      const sp = 20 + hash(i, 6, 1) * 30;
      const my = gy + gh - ((t * sp + hash(i, 7, 1) * gh) % room);
      c.globalAlpha = 0.55 + 0.75 * hash(i, 8, 1);
      c.fillRect(mx, my, 2, 2);
    }
    c.globalAlpha = 1;
    if (!lite && (!still || k > 0.05)) {
      const f = Math.floor(t * 16);
      for (let j = 0; j < 2; j++) bolt(c, gx + 4, ft + 12 + j * 22, gx + gw - 4, ft + 18 + j * 22, 8, 7, f * 7 + j, 1.3, "rgba(255,248,220,.55)", "rgba(255,226,154,.8)");
    }
    // The bright surface.
    c.save();
    glow(c, top, 16);
    c.fillStyle = "#FFF6D8";
    c.fillRect(gx, ft - 1, gw, 3);
    c.restore();
  }
  if (L.cracks > 0) cracks(c, gx, gy, gw, gh, L.cracks, 11);
  // A glass sheen.
  c.fillStyle = linear(c, gx, 0, gx + gw, 0, [[0, "rgba(255,255,255,.07)"], [0.18, "rgba(255,255,255,0)"], [0.8, "rgba(255,255,255,0)"], [1, "rgba(255,255,255,.05)"]]);
  c.fillRect(gx, gy, gw, gh);
  c.restore();
  // The multiplier ladder up the inner right edge: ×1 to ×6, lit to the multiplier held.
  const lx = gx + gw - 10;
  for (let i = 1; i <= 6; i++) {
    const yy = gy + gh - (gh * (i - 1)) / 5.6 - 8;
    const on = L.mult >= i * 100;
    c.save();
    if (on) glow(c, "#FFFFFF", 8);
    rr(c, lx - 4, yy - 4, 8, 8, 2);
    c.fillStyle = on ? "#FFFFFF" : "rgba(20,14,4,.35)";
    c.fill();
    c.shadowBlur = 0;
    c.lineWidth = 1.5;
    c.strokeStyle = on ? "rgba(90,60,10,.9)" : "rgba(255,255,255,.14)";
    c.stroke();
    c.restore();
  }
  text(c, "CHARGE", x + w / 2, y + 16, 13, { color: GOLD, ls: 2 });
  // The value held and the multiplier: readable on any fill (a dark stroke, a gold chip).
  const vy = y + h * 0.42;
  const big = 32;
  text(c, L.heldText, x + w / 2, vy, big, { color: L.heldCol ?? "#FFFFFF", stroke: "rgba(8,6,2,.85)", strokeW: 6, weight: 900, wide: true, max: w - 30 });
  const mw = measure(c, L.multText, 19, { weight: 900 }) + 22;
  const my = vy + big * 0.5 + 18;
  rr(c, x + w / 2 - mw / 2, my - 14, mw, 28, 14);
  c.fillStyle = L.mult > 100 ? linear(c, 0, my - 14, 0, my + 14, [[0, GOLD_HI], [1, GOLD_DK]]) : "#2A2416";
  c.fill();
  text(c, L.multText, x + w / 2, my + 1, 19, { color: L.mult > 100 ? "#120D02" : DIM, weight: 900 });
  c.restore();
}

const CELL_H = 13;
const CELL_GAP = 4;
function cellCount(): number {
  return Math.floor((CB_BANK_METER.h - 58 + CELL_GAP) / (CELL_H + CELL_GAP));
}

/** The BANK vault: a steel column of stacked cells, safe energy in the game's cyan, filling to the next milestone. */
function bankVault(c: Ctx, L: Look): void {
  const { x, y, w, h } = CB_BANK_METER;
  c.save();
  rr(c, x, y, w, h, 18);
  c.fillStyle = linear(c, x, 0, x + w, 0, [[0, "#0E1519"], [0.5, "#080C0F"], [1, "#0D1418"]]);
  c.fill();
  c.lineWidth = 2;
  c.strokeStyle = L.sealed ? lerpCol("#2B4450", GOLD, L.sealed) : "#2B4450";
  c.stroke();
  c.fillStyle = "#3A5562";
  for (const [rx, ry] of [[x + 10, y + 10], [x + w - 10, y + 10], [x + 10, y + h - 10], [x + w - 10, y + h - 10]] as const) {
    c.beginPath();
    c.arc(rx, ry, 2.5, 0, TAU);
    c.fill();
  }
  text(c, "BANK", x + w / 2, y + 16, 13, { color: L.sealed ? GOLD : CYAN, ls: 2 });
  text(c, L.target, x + w / 2, y + 34, 13, { color: L.sealed ? GOLD_HI : "rgba(79,227,255,.75)", weight: 800, max: w - 20 });
  const gx = x + 12;
  const gy = y + 46;
  const gw = w - 24;
  const gh = h - 58;
  const n = cellCount();
  const lit = Math.round(clamp(L.bankFrac, 0, 1) * n);
  for (let i = 0; i < n; i++) {
    const cy = gy + gh - (i + 1) * (CELL_H + CELL_GAP) + CELL_GAP;
    const on = i < lit;
    const flash = L.cellFlash && on && i >= lit - L.cellFlash.n ? L.cellFlash.k : 0;
    const sealK = L.sealed ? clamp(L.sealed * (n + 4) - (n - i), 0, 1) : 0;
    rr(c, gx, cy, gw, CELL_H, 4);
    if (on || sealK > 0) {
      const base = sealK > 0 ? lerpCol(CYAN, GOLD, sealK) : flash ? lerpCol(CYAN, GOLD_HI, flash) : CYAN;
      c.save();
      glow(c, base, i === lit - 1 || flash ? 14 : 5);
      c.fillStyle = linear(c, 0, cy, 0, cy + CELL_H, [[0, "#FFFFFF"], [0.25, base], [1, sealK > 0 ? "#6A4C12" : "#0B5868"]]);
      c.fill();
      c.restore();
    } else {
      c.fillStyle = "rgba(79,227,255,.06)";
      c.fill();
      c.strokeStyle = "rgba(79,227,255,.10)";
      c.lineWidth = 1;
      c.stroke();
    }
  }
  c.restore();
}

/** The ring's start and the mark's radius, inside the CHARGE pad. */
const RING_R = 56;
const MARK_R = 30;
/** bankRev 2's CHARGE pad: a ring closing on the mark (press as they meet), and what the last press earned. */
function beatRing(c: Ctx, p: CbRect, b: Beat): void {
  const x = p.x + p.w / 2;
  const y = p.y + 62;
  const circle = (r: number, width: number, col: string) => {
    c.strokeStyle = col;
    c.lineWidth = width;
    c.beginPath();
    c.arc(x, y, r, 0, TAU);
    c.stroke();
  };
  circle(MARK_R, b.on ? 8 : 5, b.on ? "#FFFFFF" : b.spent ? "rgba(242,199,92,.45)" : GOLD);
  if (b.close > 0) circle(lerp(RING_R, MARK_R, b.close), 4, "#FFFFFF");
  if (b.past !== null && b.past > 0) circle(lerp(MARK_R, MARK_R - 9, b.past), 3, `rgba(255,255,255,${(0.6 * (1 - b.past)).toFixed(3)})`);
  boltIcon(c, x, y, 13, GOLD_HI);
  text(c, "CHARGE", x, p.y + p.h - 14, 16, { color: GOLD, weight: 900, wide: true, max: p.w - 20 });
  if (b.word) {
    c.save();
    c.globalAlpha *= b.wordAge > 0.7 ? (1 - b.wordAge) / 0.3 : 1;
    text(c, b.word, p.x + p.w - 10, p.y + 18, 17, { align: "right", color: b.wordCol, weight: 900 });
    c.restore();
  }
}

/** The two thumb pads, drawn on exactly the touch zones (a press shrinks the face by at most 2 px a side). */
function pads(c: Ctx, L: Look, t: number, still: boolean): void {
  const p = CB_PAD_RECT;
  const b = CB_BANK_RECT;
  c.save();
  const press = L.chargePad === "tap" ? 1 : 0;
  c.translate(p.x + p.w / 2, p.y + p.h / 2);
  c.scale(1 - press * 0.02, 1 - press * 0.02);
  c.translate(-(p.x + p.w / 2), -(p.y + p.h / 2));
  rr(c, p.x, p.y, p.w, p.h, 22);
  if (L.chargePad === "dead") {
    c.fillStyle = "#17161A";
    c.fill();
    c.lineWidth = 2;
    c.strokeStyle = "#2E2C33";
    c.stroke();
    text(c, L.deadWord, p.x + p.w / 2, p.y + p.h / 2, 28, { color: L.deadCol, weight: 900, wide: true, max: p.w - 24 });
    if (L.beat && L.beat.lock > 0) {
      // The lock running out: the bar empties and the pad is live again.
      c.fillStyle = "rgba(242,199,92,.18)";
      c.fillRect(p.x + 32, p.y + p.h / 2 + 26, p.w - 64, 6);
      c.fillStyle = GOLD;
      c.fillRect(p.x + 32, p.y + p.h / 2 + 26, (p.w - 64) * L.beat.lock, 6);
    }
  } else {
    c.fillStyle = linear(c, 0, p.y, 0, p.y + p.h, [[0, press ? "#3A2C0C" : "#221A08"], [1, "#0E0B05"]]);
    c.fill();
    c.save();
    glow(c, GOLD, 18 + press * 14);
    c.lineWidth = 3;
    c.strokeStyle = press ? GOLD_HI : GOLD;
    c.stroke();
    c.restore();
    if (press) {
      c.save();
      rr(c, p.x, p.y, p.w, p.h, 22);
      c.clip();
      c.fillStyle = radial(c, p.x + p.w / 2, p.y + p.h / 2, 4, p.w * 0.6, [[0, "rgba(255,226,154,.35)"], [1, "rgba(255,226,154,0)"]]);
      c.fillRect(p.x, p.y, p.w, p.h);
      c.restore();
    }
    const cy = p.y + p.h / 2;
    if (L.beat) beatRing(c, p, L.beat);
    else {
      boltIcon(c, p.x + p.w / 2, cy - 26, 15, GOLD_HI);
      text(c, "CHARGE", p.x + p.w / 2, cy + 6, 28, { color: GOLD, weight: 900, wide: true, glow: "rgba(242,199,92,.5)", blur: 10, max: p.w - 20 });
      text(c, "TAP FAST", p.x + p.w / 2, cy + 32, 13, { color: DIM, ls: 1.5 });
    }
  }
  c.restore();

  const bs = L.bankPad;
  c.save();
  const bp = bs === "press" ? 1 : 0;
  c.translate(b.x + b.w / 2, b.y + b.h / 2);
  c.scale(1 - bp * 0.025, 1 - bp * 0.025);
  c.translate(-(b.x + b.w / 2), -(b.y + b.h / 2));
  rr(c, b.x, b.y, b.w, b.h, 22);
  let top: string;
  let bot: string;
  let ink = "#06121A";
  if (bs === "dead") {
    top = "#1A1D21";
    bot = "#121418";
    ink = "#55606A";
  } else if (bs === "empty") {
    top = "#14202A";
    bot = "#0E171E";
    ink = "#3A5566";
  } else if (bs === "warn") {
    top = "#FFB0B8";
    bot = "#E8344A";
    ink = "#1A0206";
  } else if (bs === "now" || bs === "press") {
    top = "#FFFFFF";
    bot = bs === "press" ? GOLD : "#FFC24D";
    ink = "#1A1002";
  } else if (bs === "sealed") {
    top = GOLD_HI;
    bot = GOLD_DK;
    ink = "#120D02";
  } else {
    top = "#B8F5FF";
    bot = "#1FB8D8";
  }
  c.save();
  if (bs !== "dead" && bs !== "empty") glow(c, bs === "warn" ? RED : bs === "calm" ? CYAN : GOLD, bs === "now" && !still ? 26 + 10 * Math.sin(t * 16) : 16);
  c.fillStyle = linear(c, 0, b.y, 0, b.y + b.h, [[0, top], [1, bot]]);
  c.fill();
  c.restore();
  if (bs === "now" && !still) {
    // The ring that says "now" (light outside the button; the button itself stays on its touch zone).
    const k = (t * 1.8) % 1;
    c.strokeStyle = `rgba(255,226,154,${(0.9 * (1 - k)).toFixed(3)})`;
    c.lineWidth = 3;
    rr(c, b.x - 4 - 8 * k, b.y - 4 - 8 * k, b.w + 8 + 16 * k, b.h + 8 + 16 * k, 26 + 8 * k);
    c.stroke();
  }
  const by = b.y + b.h / 2;
  text(c, bs === "sealed" ? "SEALED" : "BANK", b.x + b.w / 2, by - (L.bankSub ? 8 : 0), 28, { color: ink, weight: 900, wide: true, max: b.w - 18 });
  if (L.bankSub) text(c, L.bankSub, b.x + b.w / 2, by + 22, 16, { color: ink, weight: 800, max: b.w - 18 });
  c.restore();
}

/* ================================ Effects ================================ */

/** A deposit: lightning carries the charge from the tube into the vault (gold and three-fold on a clutch). */
function clutchStream(c: Ctx, k: number, t: number, clutch: boolean): void {
  if (k <= 0 || k >= 1) return;
  const ch = CB_CHARGE_METER;
  const b = CB_BANK_METER;
  const ax = ch.x + ch.w * 0.5;
  const ay = ch.y + ch.h * 0.42;
  const bx = b.x + b.w * 0.5;
  const by = b.y + b.h * 0.42;
  c.save();
  c.globalAlpha = k < 0.7 ? 1 : (1 - k) / 0.3;
  const f = Math.floor(t * 18);
  const lines = clutch ? 3 : 1;
  for (let j = 0; j < lines; j++) {
    const o = clutch ? j - 1 : 0;
    bolt(c, ax, ay + o * 14, bx, by + o * 18, 10, clutch ? 18 : 12, f * 3 + j, o === 0 ? (clutch ? 3 : 2) : 1.8, "rgba(255,226,154,.95)", GOLD);
  }
  c.fillStyle = "rgba(255,246,214,.9)";
  for (let i = 0; i < (clutch ? 16 : 8); i++) {
    const q = (k * 1.6 + i / 16) % 1;
    const x = lerp(ax, bx, q);
    const y = lerp(ay, by, q) - Math.sin(q * Math.PI) * 40 + (hash(i, 3, 3) - 0.5) * 20;
    c.fillRect(x - 1.5, y - 1.5, 3, 3);
  }
  c.restore();
}

/** The surge: one branching bolt from the third lamp into the charge tube, and a white flash. */
function surgeStrike(c: Ctx, k: number, t: number): void {
  if (k <= 0 || k >= 1) return;
  const ch = CB_CHARGE_METER;
  const sx = LAMP_X[2];
  const sy = RAIL_Y + 14;
  const tx = ch.x + ch.w * 0.55;
  const ty = ch.y + ch.h * 0.55;
  c.save();
  c.globalAlpha = k < 0.6 ? 1 : (1 - k) / 0.4;
  const f = Math.floor(t * 20);
  const pts = bolt(c, sx, sy, tx, ty, 12, 34, f, 4.5, "rgba(255,120,135,.95)", RED);
  [3, 6, 9].forEach((i, n) => {
    const [px, py] = pts[i]!;
    bolt(c, px, py, px - 40 - n * 12, py + 50 + n * 10, 6, 12, f * 5 + n, 1.6, "rgba(255,140,150,.85)", RED);
  });
  c.restore();
  if (k < 0.18) {
    c.fillStyle = `rgba(255,235,238,${(0.32 * (1 - k / 0.18)).toFixed(3)})`;
    c.fillRect(0, 0, W, H);
  }
}

/** The win: a ring of gold lightning round the vault, then three bolts sliding shut across it. */
function vaultSeal(c: Ctx, k: number, t: number, still: boolean): void {
  const b = CB_BANK_METER;
  const f = still ? 3 : Math.floor(t * 14);
  c.save();
  c.globalAlpha = Math.min(1, k * 2);
  const L = b.x - 3;
  const R = b.x + b.w + 3;
  const T = b.y - 3;
  const B = b.y + b.h + 3;
  ([[L, T, R, T], [R, T, R, B], [R, B, L, B], [L, B, L, T]] as const).forEach(([x1, y1, x2, y2], i) => bolt(c, x1, y1, x2, y2, 10, 5, f * 4 + i, 1.8, "rgba(255,226,154,.95)", GOLD));
  c.restore();
  for (let i = 0; i < 3; i++) {
    const kk = easeOut(seg(k, 0.2 + i * 0.12, 0.45 + i * 0.12));
    if (kk <= 0) continue;
    const y = b.y + b.h * (0.3 + i * 0.22);
    const w = (b.w + 16) * kk;
    c.save();
    c.fillStyle = linear(c, 0, y - 7, 0, y + 7, [[0, GOLD_HI], [0.5, GOLD], [1, GOLD_DK]]);
    glow(c, GOLD, 12);
    rr(c, b.x + b.w + 8 - w, y - 7, w, 14, 7);
    c.fill();
    c.restore();
  }
  if (!still) sparks(c, b.x + b.w / 2, b.y + b.h * 0.5, seg(k, 0.5, 1), 40, 90, GOLD_HI, 77, 40);
}

/* ================================ RUN BANKED ================================ */

/** Screen px per world unit for this draw (the stage scales the world into its box). */
function screenScale(c: Ctx): number {
  const m = typeof c.getTransform === "function" ? c.getTransform() : null;
  const ratio = typeof window === "undefined" ? 1 : arcadeCanvasRatio();
  const s = m ? Math.hypot(m.a, m.b) / ratio : 1;
  return Number.isFinite(s) && s > 0.2 ? s : 1;
}

/** The RUN BANKED card (the shared finish card, #712's), in screen px: `bw` × `bh` box, its numbers counting up. */
function paintBanked(c: Ctx, bw: number, bh: number, s: CbState, ageMs: number, still: boolean): void {
  const won = chargebankWon(s);
  const into = still ? 1e6 : ageMs - CB_CARD_MS;
  const alpha = easeOut(into / 260);
  if (alpha <= 0) return;
  const rows: [string, number, string, boolean][] = [
    ["Banked", s.banked, isCb2(s) ? ` / ${cbNum(s.target)}` : "", false],
    ["Surges clutched", s.clutches, ` / ${s.chances}`, false],
    ["Biggest deposit", s.biggest, "", false],
    won ? (isCb2(s) ? ["Lost to surges", s.lostWiped, "", false] : ["Under pressure", s.pressured, "", false]) : ["Lost at the buzzer", s.lostEnd, "", true],
  ];
  const score = chargebankGameOf(s.level, s.rev).score(s);
  const cw = Math.min(322, bw - 24);
  const rowH = Math.max(30, Math.min(37, Math.round(bh * 0.044)));
  const ch = 20 + 16 + 6 + 34 + 12 + rows.length * rowH + 14 + 48 + 14;
  const x = (bw - cw) / 2;
  const top = Math.round(clamp(bh * 0.5 - ch / 2 + 40, 16, bh - ch - 16)) + (1 - alpha) * 18;
  c.save();
  c.globalAlpha = alpha;
  rr(c, x, top, cw, ch, 22);
  c.fillStyle = "rgba(6,9,20,0.94)";
  c.fill();
  c.strokeStyle = won ? "rgba(242,199,92,.55)" : LOSS_RED;
  c.lineWidth = won ? 1.2 : 1.5;
  c.stroke();
  const px = x + 20;
  const pr = x + cw - 20;
  let y = top + 20;
  text(c, won ? "CHARGE & BANK · VAULT SEALED" : "CHARGE & BANK · CAUGHT HOLDING", px, y + 8, 13, { align: "left", color: INK_2, weight: 700, ls: 1.4, max: pr - px });
  y += 22;
  text(c, "RUN BANKED", px, y + 18, 30, { align: "left", color: INK, weight: 900, wide: true, max: pr - px });
  y += 34 + 12;
  rows.forEach(([label, value, suffix, red], i) => {
    const k = still ? 1 : easeOut(seg(into, 100 + i * 90, 280 + i * 90));
    c.fillStyle = LINE;
    c.fillRect(px, y, pr - px, 1);
    text(c, label, px, y + rowH / 2, 16, { align: "left", color: INK_2, weight: 600 });
    text(c, `${cbNum(Math.round(value * k))}${suffix}`, pr, y + rowH / 2, 16, { align: "right", color: red ? RED : INK, weight: 800 });
    y += rowH;
  });
  y += 4;
  c.fillStyle = LINE;
  c.fillRect(px, y, pr - px, 1);
  y += 10;
  const sk = still ? 1 : easeOut(seg(into, 200, 640));
  text(c, "Score", px, y + 30, 17, { align: "left", color: INK_2, weight: 600 });
  text(c, String(Math.round(score * sk)), pr, y + 26, 46, { align: "right", color: GOLD, weight: 900, wide: true });
  c.restore();
}

/* ================================ One frame ================================ */

/** Draws the world at its own size (the caller scales the context). */
export function drawChargebankWorld(ctx: CanvasRenderingContext2D, s: CbState): void {
  if (isCb4(s)) {
    drawChargebank4(ctx, s);
    return;
  }
  // bankRev 2's rounds have the December 2026 look (chargebankLook2.renderer.ts); everything below is bankRev 1's.
  if (isCb2(s)) {
    drawChargebank2(ctx, s);
    return;
  }
  const c = ctx;
  const still = reducedMotion();
  lite = arcadeReducedEffects();
  current = c;
  const ageMs = s.ended ? (still ? 1e6 : finishPlaqueAge(c, ((s.seed ^ s.banked) >>> 0) * 4 + (chargebankWon(s) ? 1 : 2))) : 0;
  const memo = lastLive.get(c);
  if (!s.ended) lastLive.set(c, { tick: s.tick, charge: s.charge, held: s.held });
  const L = lookOf(s, ageMs, still, memo);
  // Screenshot tools only (as `__cbState`): the finish's age on the last frame drawn.
  const probe = typeof window !== "undefined" ? (window as unknown as { __cbAge?: number }) : null;
  if (probe && "__cbAge" in probe) probe.__cbAge = ageMs;
  const t = still ? 1.2 : (s.tick + ageMs / (1000 / 60)) / 60;
  c.save();
  if (L.shake > 0) c.translate(Math.sin(t * 91) * L.shake, Math.cos(t * 77) * L.shake * 0.7);
  background(c, L, t);
  hud(c, L);
  rail(c, L, t);
  chargeTube(c, L, t, still);
  bankVault(c, L);
  pads(c, L, t, still);
  for (const f of L.fx) f(c, t);
  c.restore();
  // The card: the world dims, then RUN BANKED (screen px, so it reads the same at any world scale).
  if (s.ended) {
    const dim = still ? 0.66 : seg(ageMs, CB_CARD_MS - 100, CB_CARD_MS + 300) * 0.66;
    if (dim > 0) {
      c.fillStyle = `rgba(7,7,10,${dim.toFixed(3)})`;
      c.fillRect(-2, -2, W + 4, H + 4);
      const sp = screenScale(c);
      c.save();
      c.scale(1 / sp, 1 / sp);
      paintBanked(c, W * sp, H * sp, s, ageMs, still);
      c.restore();
    }
  }
  current = null;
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

/**
 * The scene round the world on the play screen (painted once per size and per sceneKey, never per frame): the circuit
 * board carried on beside the world, and the floor under the pads on down to the screen's foot (warmed gold after a
 * win, red after a loss).
 */
export function chargebankScene(ctx: CanvasRenderingContext2D, view: ArenaSceneView, state?: CbState): void {
  const c = ctx;
  const x0 = view.left;
  const x1 = view.right;
  const y0 = Math.min(0, view.boxTop ?? view.top);
  const y1 = Math.max(H, view.bottom);
  if (!state || isCb2(state) || isCb4(state)) {
    chargebank2Scene(c, x0, y0, x1, y1, H, Boolean(state?.ended));
    return;
  }
  c.save();
  c.fillStyle = CB_BG;
  c.fillRect(x0, y0, x1 - x0, y1 - y0);
  paintTraces(c, x0, y0, x1, y1);
  paintFloor(c, x0, x1, y1);
  const key = state ? chargebankSceneKey(state) : 0;
  if (key && y1 > H) {
    c.fillStyle = linear(c, 0, H, 0, y1, key === 1 ? [[0, "rgba(242,199,92,.10)"], [1, "rgba(242,199,92,0)"]] : [[0, "rgba(255,77,94,.10)"], [1, "rgba(255,77,94,0)"]]);
    c.fillRect(x0, H, x1 - x0, y1 - H);
  }
  c.restore();
}

/** The sim game at a level with its art. */

/**
 * Charge & Bank's entry in the shared arcade effects layer (Joulz, 18 Dec 2026; presentation only). The renderer draws all of
 * its own juice and finishes to the signed mockup, so it declares no shared success events; its miss (wipes) is wired
 * to the shared miss effect (the faint red edge pulse, no puff), as every active arcade game's is. Read only.
 */
export const CHARGEBANK_FX: ArcadeFxSpec<CbState> = {
  game: "chargebank",
  world: "space",
  width: CB_WORLD_W,
  height: CB_WORLD_H,
  shake: false,
  edgeGlow: false,
  events: [],
  misses: [{ count: (s) => s.wipes }],
};

export function chargebankArtGame(level?: Level | null, rev: number = BANK_REV): ArcadeGame<CbState, ArcadeInputEvent | null> {
  return { ...chargebankGameOf(level, rev), draw: withArcadeFx(CHARGEBANK_FX, drawChargebank) };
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
  /** bankRev 4: each surge caught, and what it added to the dial. */
  catches?: readonly { tick: number; value: number }[];
  /** The round's stamp (bankRev 1's picture when absent). */
  rev?: number;
}

/** The run picture's smallest height (CSS px): below this it would stop reading, so the reveal scrolls instead. */
export const CB_RUN_MIN_H = 170;

/** The picture's colours, for the key under it. */
export const CB_RUN_COLOURS = { clutch: "#F6D77E", light: GOLD, calm: "#8A8A99", surge: "#5A1C26", fizzle: "#12424C", wipe: RED } as const;

/**
 * The run as one picture (the reveal's RunPicture), drawn in CSS px at `w` × `h` on its own dark panel: the minute
 * left to right; every dealt warning a band with a small lamp on top (red a true surge, cyan a fizzle); the level's
 * full Banked figure dashed; the value held as a gold glow along the floor; the banked total as a glowing gold line
 * stepping up at each deposit (clutch banks gold diamonds, deposits under a light gold dots, calm ones grey); each wipe a
 * red bolt with what it took; the biggest deposit and the final figure labelled; the clock under it.
 */
export function paintChargebankRun(ctx: CanvasRenderingContext2D, d: CbRunPictureData, w: number, h: number): void {
  const c = ctx;
  lite = false;
  rr(c, 0.5, 0.5, w - 1, h - 1, 16);
  c.fillStyle = "#0B0B12";
  c.fill();
  c.strokeStyle = "#24242E";
  c.lineWidth = 1;
  c.stroke();
  const Lx = 14;
  const Rx = w - 14;
  const T = 30;
  const B = h - 26;
  const total = d.runTicks;
  const topV = Math.max(d.bankFull * 1.06, d.banked * 1.12, 1);
  const X = (tick: number) => Lx + ((Rx - Lx) * clamp(tick, 0, total)) / total;
  const Y = (v: number) => B - ((B - T) * Math.max(0, v)) / topV;
  c.strokeStyle = "rgba(255,255,255,.05)";
  for (let i = 1; i < 4; i++) {
    const y = Math.round(lerp(B, T, i / 4)) + 0.5;
    c.beginPath();
    c.moveTo(Lx, y);
    c.lineTo(Rx, y);
    c.stroke();
  }
  for (const wn of d.warnings) {
    const x1 = X(wn.from);
    const x2 = Math.max(x1 + 3, X(wn.to));
    c.fillStyle = linear(c, 0, T, 0, B, wn.surge ? [[0, "rgba(255,77,94,.20)"], [1, "rgba(255,77,94,.05)"]] : [[0, "rgba(79,227,255,.13)"], [1, "rgba(79,227,255,.03)"]]);
    c.fillRect(x1, T - 18, x2 - x1, B - T + 18);
    c.save();
    c.fillStyle = wn.surge ? RED : CYAN;
    glow(c, wn.surge ? RED : CYAN, 6);
    c.beginPath();
    c.arc((x1 + x2) / 2, T - 12, 3.2, 0, TAU);
    c.fill();
    c.restore();
  }
  c.save();
  if (typeof c.setLineDash === "function") c.setLineDash([5, 5]);
  c.strokeStyle = "rgba(242,199,92,.45)";
  c.lineWidth = 1.2;
  c.beginPath();
  c.moveTo(Lx, Math.round(Y(d.bankFull)) + 0.5);
  c.lineTo(Rx, Math.round(Y(d.bankFull)) + 0.5);
  c.stroke();
  c.restore();
  text(c, `${(d.rev ?? 1) >= 2 ? "TARGET" : "FULL"} ${cbNum(d.bankFull)}`, Lx + 2, Y(d.bankFull) - 9, 12, { align: "left", color: "rgba(242,199,92,.75)", weight: 800 });
  // The value held: a gold glow along the floor.
  if (d.held.length > 1) {
    c.beginPath();
    c.moveTo(Lx, B);
    d.held.forEach((v, i) => c.lineTo(X(i * d.sample), Y(v)));
    c.lineTo(X((d.held.length - 1) * d.sample), B);
    c.closePath();
    c.fillStyle = linear(c, 0, T, 0, B, [[0, "rgba(242,199,92,.55)"], [1, "rgba(242,199,92,.08)"]]);
    c.fill();
  }
  // The banked line, stepping up at each deposit.
  c.save();
  c.lineJoin = "round";
  c.strokeStyle = GOLD;
  c.lineWidth = 3.5;
  glow(c, GOLD, 12);
  c.beginPath();
  let v = 0;
  c.moveTo(Lx, Y(0));
  for (const dep of d.deposits) {
    c.lineTo(X(dep.tick), Y(v));
    c.lineTo(X(dep.tick), Y(dep.total));
    v = dep.total;
  }
  c.lineTo(X(d.endTick), Y(v));
  c.stroke();
  c.restore();
  // The wipes: a red bolt down into the floor at its tick, and what it took.
  d.wipes.forEach((wp, i) => {
    const x = X(wp.tick);
    bolt(c, x + 6, T - 4, x, B - 4, 7, 6, 90 + i, 2, "rgba(255,110,125,.95)", RED);
    const right = x > (Lx + Rx) / 2;
    text(c, `−${cbNum(wp.value)}`, x + (right ? -8 : 8), T + 18 + (i % 2) * 18, 13, { align: right ? "right" : "left", color: RED_HI, weight: 900, stroke: "rgba(11,11,18,.9)", strokeW: 4 });
  });
  // bankRev 4's catches: a gold diamond on the dial's own line, as high as the catch took it.
  for (const k of d.catches ?? []) {
    const x = X(k.tick);
    const y = Math.max(T + 6, Y(k.value * 2));
    c.strokeStyle = "rgba(255,226,154,.55)";
    c.lineWidth = 1.5;
    c.beginPath();
    c.moveTo(x, B);
    c.lineTo(x, y);
    c.stroke();
    c.save();
    glow(c, GOLD_HI, 8);
    diamond(c, x, y, 7, CB_RUN_COLOURS.clutch);
    c.restore();
    diamond(c, x, y, 3, "#2A1E05");
  }
  // The deposits.
  let biggest: (typeof d.deposits)[number] | null = null;
  for (const dep of d.deposits) {
    if (!biggest || dep.value > biggest.value) biggest = dep;
    const x = X(dep.tick);
    const y = Y(dep.total);
    if (dep.clutch && (d.rev ?? 1) < 4) {
      c.save();
      glow(c, GOLD_HI, 8);
      diamond(c, x, y, 7, CB_RUN_COLOURS.clutch);
      c.restore();
      diamond(c, x, y, 3, "#2A1E05");
    } else {
      c.fillStyle = dep.pressured || (d.rev ?? 1) >= 2 ? GOLD : CB_RUN_COLOURS.calm;
      c.beginPath();
      c.arc(x, y, 4.5, 0, TAU);
      c.fill();
    }
  }
  if (biggest && d.biggest > 0) {
    const bx = X(biggest.tick);
    const right = bx > Lx + 70;
    text(c, `+${cbNum(d.biggest)}`, right ? bx - 8 : bx + 8, Y(biggest.total) - 16, 14, { align: right ? "right" : "left", color: GOLD_HI, weight: 900, stroke: "rgba(11,11,18,.9)", strokeW: 4 });
  }
  text(c, cbNum(d.banked), Math.min(X(d.endTick), Rx) - 2, Math.max(T + 4, Y(d.banked) - 18), 16, { align: "right", color: GOLD_HI, weight: 900, stroke: "rgba(11,11,18,.9)", strokeW: 4 });
  text(c, "0 s", Lx, B + 14, 12, { align: "left", color: DIM, weight: 700 });
  text(c, "30 s", (Lx + Rx) / 2, B + 14, 12, { color: DIM, weight: 700 });
  text(c, "60 s", Rx, B + 14, 12, { align: "right", color: DIM, weight: 700 });
}
