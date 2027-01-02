/**
 * Charge & Bank's picture for bankRev 4's rounds (1 Jan 2027; docs/arcade-standard/chargebank.md "Look"): the signed December
 * 2026 console exactly as chargebankLook2.renderer.ts paints it, its win and loss finishes too, with the three things the
 * beat and the catch need on it (the prototype Joe played, docs/prototypes/chargebank-dec31/):
 *
 * - the pulse, a ring of light that runs out through the dial and meets its ring of lightning on the beat, with a gold band
 *   where it has to be when you tap; the same pulse closes the ring on the Charge control;
 * - the bolts, which come down off the lamps after a real third light and run round the dial's rim to meet at its foot;
 * - the gate they meet in, as wide as the catch is long.
 *
 * Every place comes from the sim's own times (units of 1/16 tick), read through `cb4Seen`: a live run is drawn as it is this
 * instant, with a tap already answered; a replay, a still or the TV exactly on its ticks. Display only.
 */
import { arcadeCanvasRatio, arcadeReducedEffects } from "@/lib/fx/lowEnd";
import { roundEndNow } from "@/lib/roundEnd/moment";

import { reducedMotion } from "./art.renderer";
import { CB_LIGHTS, cbNum, type CbCycle } from "./chargebank";
import {
  CB4_BANKED, CB4_CAUGHT, CB4_EARLY, CB4_GONE, CB4_GOOD, CB4_LATE, CB4_PERFECT, CB4_UNIT, CB4_WIPE_EARLY, CB4_WIPE_LATE, CB4_WIPE_NONE, cb4CatchU, cb4Dial, cb4LiveFrom, cb4Ms, cb4MultOf, cb4Running, cb4U, cb4Window,
  type Cb4State,
} from "./chargebank4";
import { cb4Seen } from "./chargebank4Hand";
import {
  CB_FINISH_LOSS_MS, CB_FINISH_WIN_MS, cbLook2Layout, chargebankOutcome, CYAN, dim, finishProgress, frontParts, GOLD, GOLD_CORE, lights, lit, litKept, lossFinish, PALE, paintBank, paintBar, paintBraid, paintCells,
  paintCharge, paintChevrons, paintConsole, paintDeadLamp, paintFault, paintFront, paintLamps, paintRing, poly, rays, RED, ringLight, runs, sheet, strike, winFinish, words, WORLD_H, type CbLook2,
} from "./chargebankLook2.renderer";
import {
  additive, boltPath, clamp01, easeOut, flare, glow, lerp, linear, rgba, ringPath, rrect, screenScale, screenScaleY, shards, span, strokeLight, TAU, trace, type Ctx, type Rgb,
} from "./joulzArt.renderer";
import { newBolts, stamp } from "./joulzKept.renderer";

const HOT: Rgb = [255, 60, 110];
const BAND: Rgb = [255, 214, 110];

/** Where the pulse starts and meets the ring of lightning, as shares of the dial. */
const PULSE_FROM = 0.3;
const PULSE_TO = 0.77;
/** The first share of the bolts' run comes down off the lamps; the rest goes round the rim at one steady speed. */
const DROP = 0.14;
/** The control's own ring: where it starts to close, and its mark. */
const PAD_FROM = 0.9;
const PAD_MARK = 0.49;

/** 1 as something happens, falling to 0 over `len` ms (0 before it). */
const after = (u: number, at: number, len: number): number => (u < at ? 0 : clamp01(1 - cb4Ms(u - at) / len));
/** All there for `hold` ms, then away over `len`. */
const holds = (u: number, at: number, hold: number, len: number): number => (u < at ? 0 : cb4Ms(u - at) < hold ? 1 : after(u, at + cb4U(hold), len));

interface Warn {
  c: CbCycle;
  lit: number;
  /** The third light, and the meeting (a false alarm has none: it dies away over the time a real one's bolts would take). */
  launch: number;
  meet: number;
}

/** The warning showing now: the one under way, or the one a catch, a bank or the sim's own slack has just closed. */
function warningAt(s: Cb4State, u: number): Warn | null {
  for (const i of [s.ci, s.ci - 1]) {
    const c = s.cycles[i];
    if (!c || u < c.lights[0]! * CB4_UNIT) continue;
    const launch = c.lights[CB_LIGHTS - 1]! * CB4_UNIT;
    const meet = c.surge ? c.end * CB4_UNIT : launch + cb4U(900);
    if (i < s.ci && (c.surge || u >= meet)) return null;
    return { c, lit: c.lights.filter((t) => u >= t * CB4_UNIT).length, launch, meet };
  }
  return null;
}

/* ============================== The bolts ============================== */

function boltAt(L: CbLook2, k: number, side: number): [number, number] {
  const { x, y, r } = L.dial;
  if (k < DROP) {
    const d = k / DROP;
    return [lerp(side < 0 ? L.lampX[0] : L.lampX[2], x + side * 4, d), lerp(L.lampY, y - r, d)];
  }
  const a = -Math.PI / 2 + side * Math.PI * ((k - DROP) / (1 - DROP));
  return [x + Math.cos(a) * r, y + Math.sin(a) * r];
}

function paintBolts(c: Ctx, L: CbLook2, w: Warn, u: number, seed: number, low: boolean, still: boolean): void {
  const { x, y, r } = L.dial;
  const k = clamp01((u - w.launch) / (w.meet - w.launch));
  const f = still ? 0 : Math.floor(cb4Ms(u) / 70);
  for (const side of [-1, 1]) {
    const [hx, hy] = boltAt(L, k, side);
    if (k > DROP) {
      const now = -Math.PI / 2 + side * Math.PI * ((k - DROP) / (1 - DROP));
      const tail = Math.min(Math.abs(now + Math.PI / 2), 1.05);
      const a0 = side > 0 ? now - tail : now;
      const a1 = side > 0 ? now : now + tail;
      trace(c, ringPath(x, y, r, 4.2, seed + f + side, a0, a1, 6));
      strokeLight(c, HOT, "#FFF1F5", 3.4, 0.95, 9);
      if (!low) {
        trace(c, ringPath(x, y, r * 1.02, 8, seed + f * 3 + side * 5, a0, a1, 9));
        strokeLight(c, HOT, "#FFB3C6", 1.2, 0.7, 4);
      }
    }
    if (k < DROP * 2.2) {
      const [ex, ey] = boltAt(L, Math.min(k, DROP), side);
      trace(c, boltPath(side < 0 ? L.lampX[0] : L.lampX[2], L.lampY, ex, ey, 14, seed + f + side * 9, 5));
      strokeLight(c, HOT, "#FFF1F5", 2.8, 1 - span(k, DROP * 1.2, DROP * 2.2), 7);
    }
    glow(c, hx, hy, 40, HOT, 0.85);
    glow(c, hx, hy, 17, [255, 244, 248], 1);
    flare(c, hx, hy, 26, 5, 5, "#FFFFFF", 0.95);
    flare(c, hx, hy, 5, 26, 5, "#FFFFFF", 0.95);
  }
}

/** The gate at the dial's foot: as wide each way as a catch may be early or late. */
function paintGate(c: Ctx, L: CbLook2, s: Cb4State, w: Warn, live: boolean): void {
  const { x, y, r } = L.dial;
  const half = Math.max(0.045, (cb4CatchU(s) * (Math.PI / (1 - DROP))) / (w.meet - w.launch));
  const mid = Math.PI / 2;
  const a = live ? 1 : 0.62;
  c.lineCap = "butt";
  for (const [wide, k] of [[22, 0.16], [15, 0.3], [9, 0.75]] as const) {
    c.strokeStyle = rgba(BAND, k * a);
    c.lineWidth = wide;
    c.beginPath();
    c.arc(x, y, r, mid - half, mid + half);
    c.stroke();
  }
  c.strokeStyle = rgba([255, 250, 226], a);
  c.lineWidth = 2.6;
  c.beginPath();
  for (const side of [-1, 1]) {
    const b = mid + side * half;
    c.moveTo(x + Math.cos(b) * (r - 13), y + Math.sin(b) * (r - 13));
    c.lineTo(x + Math.cos(b) * (r + 13), y + Math.sin(b) * (r + 13));
  }
  c.stroke();
  if (live) glow(c, x, y + r, 46, BAND, 0.55);
}

/* ============================== The beat ============================== */

/** The beat to come: where it started from, and how far through it is. */
function beatNow(s: Cb4State, u: number): { start: number; len: number; k: number } | null {
  if (s.beatU < 0) return null;
  const start = s.prevU >= 0 ? s.prevU : s.beatU - s.periodU;
  const len = Math.max(cb4U(120), s.beatU - start);
  return { start, len, k: (u - start) / len };
}

/** The pulse in the dial, and the gold band it has to be in when you tap. */
function paintPulse(c: Ctx, L: CbLook2, s: Cb4State, u: number): void {
  const { x, y, r } = L.dial;
  const b = beatNow(s, u);
  if (!b) return;
  const reach = PULSE_TO - PULSE_FROM;
  const inner = PULSE_TO - (reach * cb4Window(s)) / b.len;
  c.strokeStyle = rgba(BAND, 0.26);
  c.lineWidth = r * (PULSE_TO - inner);
  c.beginPath();
  c.arc(x, y, r * ((inner + PULSE_TO) / 2), 0, TAU);
  c.stroke();
  const at = PULSE_FROM + reach * b.k;
  if (at <= PULSE_FROM || at >= PULSE_TO + 0.03) return;
  const near = clamp01(b.k);
  const on = at >= inner;
  ringLight(c, x, y, r * Math.min(PULSE_TO, at), on ? GOLD : CYAN, on ? "#FFFDEB" : "#EFFFFF", lerp(1.6, 4.4, near * near), lerp(6, 14, near), lerp(0.08, 1, near ** 1.4));
}

/** The warning's lamps and chevrons, a false alarm's dying away. */
function paintWarning(c: Ctx, L: CbLook2, w: Warn, u: number, t: number): void {
  c.save();
  rrect(c, L.strip.x + 7, L.strip.y + 5.6, L.strip.w - 14, L.strip.h - 11.6, 6);
  c.fillStyle = linear(c, L.strip.x, 0, L.strip.x + L.strip.w, 0, [[0, "rgba(96,8,26,0.1)"], [0.25, "rgba(110,8,30,0.26)"], [0.5, "rgba(130,10,34,0.42)"], [0.75, "rgba(110,8,30,0.26)"], [1, "rgba(96,8,26,0.1)"]]);
  c.fill();
  c.clip();
  for (let j = 0; j < w.lit; j++) {
    c.save();
    c.translate(L.lampX[j]!, L.lampY);
    c.scale(1.7, 1);
    glow(c, 0, 0, L.lampR * 3, [220, 14, 52], 0.62);
    c.restore();
  }
  c.restore();
  const fade = !w.c.surge && u > w.launch ? 1 - clamp01((u - w.launch) / (w.meet - w.launch)) : 1;
  for (let j = w.lit; j < CB_LIGHTS; j++) paintDeadLamp(c, L, L.lampX[j]!);
  paintLamps(c, L, w.lit, RED, "#FF7F96", fade);
  paintChevrons(c, L, w.c.surge, fade, t);
}

/* ============================== The words ============================== */

const YES: Rgb = [255, 222, 120];
const OK: Rgb = [150, 236, 250];
const NO: Rgb = [255, 110, 132];
const offBy = (u: number): string => `${Math.abs(cb4Ms(u))} ms ${u < 0 ? "early" : "late"}`;

/** How the last press fell, and for how long it is said. */
function lastWord(s: Cb4State): { text: string; rgb: Rgb; ms: number } | null {
  const gain = s.sayGain > 0 ? ` +${cbNum(s.sayGain)}` : "";
  switch (s.say) {
    case CB4_PERFECT:
      return { text: `Perfect${gain}`, rgb: YES, ms: 560 };
    case CB4_GOOD:
      return { text: `On beat${gain}`, rgb: OK, ms: 560 };
    case CB4_EARLY:
      return { text: "Early", rgb: NO, ms: 560 };
    case CB4_LATE:
      return { text: "Late", rgb: NO, ms: 560 };
    case CB4_GONE:
      return { text: "Missed", rgb: NO, ms: 560 };
    case CB4_CAUGHT:
      return { text: Math.abs(cb4Ms(s.sayErr)) < 12 ? "Dead on" : offBy(s.sayErr), rgb: YES, ms: 1000 };
    case CB4_WIPE_EARLY:
    case CB4_WIPE_LATE:
      return { text: `−${cbNum(-s.sayGain)}, ${offBy(s.sayErr)}`, rgb: NO, ms: 1300 };
    case CB4_WIPE_NONE:
      return { text: `−${cbNum(-s.sayGain)}`, rgb: NO, ms: 1300 };
    default:
      return null;
  }
}

/* ============================== One frame ============================== */

/** Presentation only: the figures run up to where they belong, and a finish starts from what the dial last held. */
interface Kept {
  run: string;
  u: number;
  dial: number;
  total: number;
  lastDial: number;
  notch: number;
  warn: { lit: number; inward: boolean } | null;
}
const kept = new WeakMap<object, Kept>();

function figures(c: Ctx, s: Cb4State, u: number, still: boolean): Kept {
  const run = `${s.seed}:${s.level}`;
  const was = kept.get(c);
  const dial = cb4Dial(s);
  // A first frame, a jump back or a long gap shows the figures as they are.
  if (!was || was.run !== run || u < was.u || u - was.u > cb4U(400) || still) {
    const k: Kept = { run, u, dial, total: s.banked, lastDial: dial, notch: s.notch, warn: null };
    kept.set(c, k);
    return k;
  }
  const frames = cb4Ms(u - was.u) / (1000 / 60);
  const run1 = (from: number, to: number, rate: number, near: number) => (Math.abs(to - from) < near ? to : from + (to - from) * (1 - (1 - rate) ** frames));
  // A catch takes a little longer about it: the doubling is the moment.
  was.dial = dial === 0 ? 0 : run1(was.dial, dial, u - s.caughtU < cb4U(500) ? 0.16 : 0.45, 3);
  was.total = run1(was.total, s.banked, 0.18, 6);
  was.u = u;
  was.lastDial = dial;
  was.notch = s.notch;
  return was;
}

/** The whole console for one state. The context is in the world's units (390 × 720), however they are stretched. */
export function drawChargebank4(ctx: CanvasRenderingContext2D, given: Cb4State): void {
  const c = ctx;
  newBolts();
  const still = reducedMotion() || Boolean(roundEndNow("chargebank")?.still);
  const low = arcadeReducedEffects();
  const unit = screenScale(c);
  const sy = screenScaleY(c);
  const foot = (WORLD_H * sy) / unit;
  const L = cbLook2Layout(foot);
  const px = unit * (typeof window === "undefined" ? 1 : arcadeCanvasRatio());
  const { s, u } = given.ended ? { s: given, u: given.tick * CB4_UNIT } : cb4Seen(given);
  const ended = s.ended !== 0;
  const live = !ended;
  const p = ended ? finishProgress(c, s, still) : 0;
  const outcome = ended ? chargebankOutcome(s) : null;
  const win = outcome === "win";
  const secs = (cb4Ms(u) + p * (win ? CB_FINISH_WIN_MS : CB_FINISH_LOSS_MS)) / 1000;
  // Reduced motion: the lightning stands still. What has to be seen to play (the pulse, the bolts' heads) still moves.
  const t = still ? 1.2 : secs;
  const seed = s.seed & 1023;
  const { x, y, r } = L.dial;
  const into = ended ? span(p, 0.015, 0.1) : 0;

  const w = live ? warningAt(s, u) : null;
  const fig = live ? figures(c, s, u, still) : (kept.get(c) ?? { run: "", u, dial: 0, total: s.banked, lastDial: 0, notch: 0, warn: null });
  if (live) fig.warn = w && w.lit > 0 ? { lit: w.lit, inward: w.c.surge } : null;
  const tune = s.tune;
  const full = tune.full;
  const dial = live ? cb4Dial(s) : fig.lastDial;
  const held = live && s.charge > 0;
  const mult = cb4MultOf(s.notch, tune);
  const top = tune.notches * (tune.top - 1);
  const notch = live ? s.notch : fig.notch;
  const heat = notch > 0 ? clamp01((notch / top) * 0.92 + 0.05) : 0;

  const bankU = s.lastBankTick * CB4_UNIT;
  const wipeU = s.lastWipeTick * CB4_UNIT;
  const lateBank = s.lastBankClutch === 1;
  const deposit = live && !held ? Math.min(holds(u, bankU, 420, 380), clamp01(cb4Ms(u - bankU + CB4_UNIT) / 70)) : 0;
  const caught = live ? holds(u, s.caughtU, 620, 420) : 0;
  const wipe = live ? holds(u, wipeU, 520, 480) : 0;
  const gold = Math.max(deposit * (lateBank ? 1 : 0.35), caught, win ? into : 0);
  const red = Math.max(wipe, outcome && !win ? into : 0);
  const bolts = live && cb4Running(s, u) ? w : null;
  // The beat itself: the last one that has fallen, tapped or not.
  const beatU = s.beatU >= 0 && u >= s.beatU ? s.beatU : s.prevU;
  const beat = live && beatU >= 0 ? after(u, beatU, 190) : 0;
  const hit = live ? holds(u, s.hitU, 90, 200) : 0;

  c.save();
  // Units 390 across, the same up as across.
  c.scale(1, unit / sy);
  // A catch throws the console a hair towards you; a surge shakes it.
  if (live && !still) {
    const punch = after(u, s.caughtU, 240);
    const shake = after(u, wipeU, 260);
    if (punch > 0) {
      const k = 1 + 0.022 * punch * punch;
      c.translate(x, y);
      c.scale(k, k);
      c.translate(-x, -y);
    }
    if (shake > 0) c.translate(Math.sin(secs * 90) * 6 * shake, Math.cos(secs * 130) * 4 * shake);
  }
  sheet(c, `cb2-console:${foot.toFixed(1)}`, foot, (g) => paintConsole(g, L, foot), px);
  lights(c, L, { cyan: (1 - gold) * (1 - red), gold, red }, t, seed, foot, px);

  const R = runs(L);
  if (hit > 0 && !caught) {
    poly(c, R.toCharge);
    strokeLight(c, CYAN, "#F4FFFF", 5, hit, 10);
  }
  const paid = Math.max(deposit, win ? into : 0);
  if (paid > 0) {
    poly(c, R.toBank);
    strokeLight(c, GOLD, GOLD_CORE, 5, paid, 10);
  }
  if (caught > 0 || win) {
    poly(c, R.toCharge);
    strokeLight(c, GOLD, GOLD_CORE, 5, Math.max(caught, win ? into : 0), 10);
  }
  if (win) dim(c, L, foot, 0.55 * into, "under");
  sheet(c, `cb2-front:${foot.toFixed(1)}`, foot, (g) => paintFront(g, L), px, frontParts(L, foot));

  // The side banks light with what is held and jump on the beat.
  if ((held || win) && red < 0.5) {
    const warm = gold > 0.5;
    for (const my of L.modules) for (const mx of [20.4, 369.6]) {
      glow(c, mx, my + 4.6, 16 + 10 * beat, warm ? GOLD : CYAN, 0.42 + 0.4 * beat);
      c.fillStyle = warm ? "#FFF3A8" : "#22E6FA";
      for (let i = 0; i < 4; i++) {
        rrect(c, mx - 6.2, my - 6.2 + i * 6, 12.4, 3.2, 1.2);
        c.fill();
      }
    }
  }

  // The dial.
  if (red > 0) {
    c.save();
    c.globalAlpha = red * (ended ? lerp(1, 0.4, span(p, 0.5, 0.88)) : 1);
    stamp(c, `cb2-fault:${r.toFixed(1)}`, x - r, y - r, r * 2, r * 2, (g) => {
      g.translate(r - x, r - y);
      paintFault(g, L);
    }, px);
    c.restore();
  }
  const shown = live ? fig.dial : fig.lastDial;
  const share = Math.min(1, shown / full);
  // Past full, on a catch, the dial goes round again in gold.
  const over = clamp01((shown - full) / full);
  if (red < 1) {
    const cells = 1 - red;
    if (gold > 0.5) paintCells(c, L, win ? Math.max(share, into) : deposit > 0 && lateBank ? 1 : share, true, cells, px);
    else {
      paintCells(c, L, share, false, cells, px);
      if (over > 0) paintCells(c, L, over, true, cells, px);
      if (deposit > 0) paintCells(c, L, 1, true, deposit * 0.55, px);
    }
    if (live && red < 0.5) paintPulse(c, L, s, u);
    // The ring of lightning is the multiplier. It kicks on every beat, tapped or not.
    if (beat > 0 && !bolts) {
      const met = Math.abs(s.hitU - beatU) < cb4U(200);
      const col = met && s.hitPerfect ? GOLD : CYAN;
      ringLight(c, x, y, r * lerp(0.8, PULSE_TO, beat), col, "#FFFFFF", 2 + 5 * beat, 10 + 18 * beat, beat * 0.95);
      glow(c, x, y, r * 0.9, col, 0.3 * beat);
    }
    paintRing(c, L, bolts ? heat * 0.35 : heat, t, seed, CYAN, "#D8FDFF", (1 - red) * (1 - gold * (ended ? 1 : 0.9)), low, px);
    if (gold > 0) paintRing(c, L, ended ? 0.72 : 0.6, t, seed + 3, PALE, "#FFFFFF", gold * (1 - red), low, px);
  }

  // The disc's figures.
  if (live) {
    if (deposit > 0) {
      words(c, "Banked", x, y - r * 0.29, 15, "#A9B8C6", 700);
      litKept(c, "banked", `+${cbNum(s.lastBankValue)}`, x, y, r * 0.262, [255, 190, 84], "#EFC87E", 1, r * 1.24, px);
      if (lateBank) lit(c, `+${tune.latePct}%`, x, y + r * 0.3, r * 0.112, GOLD, "#F4CB7C");
    } else if (caught > 0 && held) {
      const pop = still ? 1 : 1 + 0.3 * after(u, s.caughtU, 260);
      c.save();
      c.translate(x, y);
      c.scale(pop, pop);
      lit(c, cbNum(Math.round(fig.dial)), 0, 0, r * 0.31, GOLD, "#FFF6DC", 1, r * 1.22);
      words(c, "Caught", 0, -r * 0.3, 17, "#FFE9BE", 800);
      lit(c, s.caughtWas * 2 > tune.most ? "To the limit" : "Doubled", 0, r * 0.3, r * 0.115, GOLD, "#FFDF9A", 1, r);
      c.restore();
    } else {
      const lost = red > 0.3;
      const col = lost ? RED : CYAN;
      litKept(c, lost ? "value-red" : "value", cbNum(Math.round(fig.dial)), x, y + 1, r * 0.286, col, "#FFFFFF", 1, r * 1.22, px);
      const up = after(u, s.upU, 260);
      const down = after(u, s.downU, 380);
      const label = `×${mult}`;
      if (up > 0 || down > 0) lit(c, label, x, y + r * 0.31, r * (0.135 + (still ? 0 : 0.06 * up)), down > up ? RED : CYAN, down > up ? "#FF6C84" : "#DFFBFF", 1);
      else litKept(c, "mult", label, x, y + r * 0.31, r * 0.135, col, lost ? "#FF4A68" : "#35DDF4", 1, r * 0.5, px);
      // Good beats towards the next step.
      if (mult < tune.top) for (let i = 0; i < tune.notches; i++) {
        c.fillStyle = i < s.notch % tune.notches ? "#35DDF4" : "#223546";
        c.fillRect(x - 14.5 + i * 15.5, y + r * 0.425, 13, 3.2);
      }
      if (dial >= full) lit(c, "Dial full", x, y - r * 0.32, 16, GOLD, "#FFDF9A", 1, r);
      // Easy names what the chevrons mean, where the eyes are.
      else if (s.level === "easy" && w && w.lit > 0) words(c, w.c.surge ? "Real surge" : "False alarm", x, y - r * 0.32, 15, "#FFB9C5", w.c.surge ? 800 : 700, r * 1.05);
    }
    // The vault: the total secured, and its cells to the deal's target.
    const filled = Math.floor(clamp01(s.banked / s.target) * 29);
    c.save();
    rrect(c, L.screen.x, L.screen.y, L.screen.w, L.screen.h, 8);
    c.clip();
    c.translate(195, L.totalY + 6);
    c.scale(1.9, 1);
    glow(c, 0, 0, L.screen.h * 0.86, [206, 134, 36], 0.3 + 0.14 * deposit);
    c.restore();
    litKept(c, "total", cbNum(Math.round(fig.total)), 195, L.totalY, L.totalSize, GOLD, "#FFD98C", 1, L.screen.w - 24, px);
    if (filled > 0) {
      stamp(c, `cb2-bar:${filled}:${L.h.toFixed(1)}`, L.bar.x - 16, L.bar.y - 16, L.bar.w + 32, L.bar.h + 32, (g) => {
        g.translate(16 - L.bar.x, 16 - L.bar.y);
        paintBar(g, L, filled);
      }, px);
    }
  } else {
    c.fillStyle = "#040509";
    rrect(c, L.screen.x, L.screen.y, L.screen.w, L.screen.h, 8);
    c.fill();
    paintBraid(c, L, t, 1, win ? into : 0.45 * into * (1 - 0.4 * span(p, 0.5, 0.85)), px);
  }

  // The strip: gold lamps for a catch, a bank in the bolts' run and a win; else the warning.
  const goldLamps = Math.max(caught, lateBank ? deposit : 0, win ? into : 0);
  if (goldLamps > 0) paintLamps(c, L, CB_LIGHTS, GOLD, "#FFFDF0", goldLamps);
  else if (w && w.lit > 0) paintWarning(c, L, w, u, t);
  else if (ended && fig.warn && into < 1) {
    paintLamps(c, L, fig.warn.lit, RED, "#FF7F96", 1 - into);
    paintChevrons(c, L, fig.warn.inward, 1 - into, t);
  }

  // The controls. Charge's ring closes with the pulse; while bolts run in it closes on their meeting instead.
  const stunned = live && u < s.stunU && wipe > 0;
  const catching = bolts && held ? bolts : null;
  let ring = PAD_FROM;
  let band: { out: number; in: number } | null = null;
  const reach = PAD_FROM - PAD_MARK;
  const next = live ? beatNow(s, u) : null;
  if (catching) {
    const len = catching.meet - catching.launch;
    const half = (reach * cb4CatchU(s)) / len;
    ring = PAD_FROM - reach * clamp01((u - catching.launch) / len);
    band = { out: PAD_MARK + half, in: PAD_MARK - half };
  } else if (next) {
    const half = (reach * cb4Window(s)) / next.len;
    // It goes on in past the mark while a late tap still counts.
    ring = Math.max(PAD_MARK - half, PAD_FROM - reach * Math.max(0, next.k));
    band = { out: PAD_MARK + half, in: PAD_MARK - half };
  } else if (live) ring = PAD_MARK + 0.05 * (still ? 1 : 1 + Math.sin(cb4Ms(u) / 260));
  if (ended) ring = lerp(0.73, 0.81, into);
  const pressU = Math.max(s.hitU, s.missU, s.caughtU);
  paintCharge(c, L, { lit: ended ? 1 - into : stunned || (bolts && !held) ? 0.25 : 1, gold: Math.max(caught, win ? into : 0), press: live && s.say !== CB4_GONE ? after(u, pressU, 130) : 0, out: into }, ring, {
    lit: 1,
    hit: ended ? 0 : Math.max(hit * 0.8, caught * 0.8),
    miss: live && after(u, s.missU, 240) > 0 && s.hitU < s.missU ? 1 : 0,
    band,
    follow: null,
    groove: live ? clamp01((s.streak - 4) / 8) : 0,
  }, px);
  paintBank(c, L, { lit: ended ? 1 - into : held || deposit > 0 ? 1 : 0.35, gold: Math.max(deposit, win ? into : 0), press: live && s.say === CB4_BANKED ? after(u, bankU, 140) : 0, out: into }, px);

  // The bolts and their gate, over everything on the dial. All else falls back as they close.
  const gateAhead = w && w.c.surge && w.lit > 0 && held;
  if (bolts) {
    if (held) {
      const k = clamp01((u - bolts.launch) / (bolts.meet - bolts.launch));
      const dark = 0.42 * k * k;
      // (Clear at the sides, where the world meets the scene round it.)
      const edge = rgba([2, 3, 8], 0);
      const deep = rgba([2, 3, 8], dark);
      c.fillStyle = linear(c, 0, 0, 390, 0, [[0, edge], [0.16, deep], [0.84, deep], [1, edge]]);
      c.beginPath();
      c.rect(0, 0, 390, foot);
      c.arc(x, y, r * 1.13, 0, TAU, true);
      c.arc(L.charge.x, L.charge.y, L.charge.r * 1.02, 0, TAU, true);
      c.fill("evenodd");
      paintGate(c, L, s, bolts, u >= cb4LiveFrom(s, bolts.c));
    }
    paintBolts(c, L, bolts, u, seed, low, still);
  } else if (gateAhead) paintGate(c, L, s, w, false);

  if (caught > 0) {
    const k = clamp01(cb4Ms(u - s.caughtU) / 620);
    const burst = after(u, s.caughtU, 420);
    const wave = after(u, s.caughtU, 340);
    glow(c, x, y + r, 120, PALE, burst);
    flare(c, x, y + r, 190 * (0.5 + 0.5 * easeOut(k)), 8, 8, "#FFFFFF", burst);
    flare(c, x, y + r, 12, 46, 12, "#FFFFFF", burst);
    if (!still) {
      // The doubling goes out from the dial in one ring.
      if (wave > 0) ringLight(c, x, y, r * lerp(1.5, 0.98, wave), GOLD, "#FFFBEA", 2 + 5 * wave, 10 + 14 * wave, wave);
      rays(c, x, y, low ? 14 : 34, r * 0.72, r * lerp(0.9, 1.3, easeOut(k)), seed + 3, PALE, "#FFFBEA", burst);
      shards(c, x, y + r * 0.6, low ? 16 : 44, r * 1.5, k, seed + 5, ["#FFF4C8", "#FFD877", "#FFFFFF"], 1.1);
    }
  }
  if (wipe > 0) strike(c, L, t, wipe, 2.4, low, px);

  // One line under the dial: how the last press fell, or what the console waits for.
  if (live) {
    const gy = Math.min(L.gain.y, L.charge.y - L.charge.r - 13);
    const say = lastWord(s);
    const age = cb4Ms(u - s.sayU);
    if (say && age < say.ms && age >= 0) words(c, say.text, L.gain.x, gy, 17, rgba(say.rgb, 1 - span(age, say.ms - 180, say.ms)), 800, 300);
    else if (s.beatU < 0 && s.prevU < 0 && !bolts && u >= s.stunU) words(c, "Tap Charge to start the beat", L.gain.x, gy, 16, rgba(YES, 0.95), 700, 330);
  }

  if (win) {
    // The controls sink into the dark at the console's foot, as the signed finish has them.
    const head = L.charge.y - L.charge.r;
    c.fillStyle = linear(c, 0, head, 0, foot, [[0, "rgba(3,4,8,0)"], [0.3, `rgba(3,4,8,${(0.3 * into).toFixed(3)})`], [0.75, `rgba(3,4,8,${(0.5 * into).toFixed(3)})`], [1, `rgba(3,4,8,${(0.7 * into).toFixed(3)})`]]);
    c.fillRect(0, head, 390, foot - head);
    winFinish(c, L, p + 0.06 * Math.sin(Math.PI * p), t, low, px);
    const back = 0.3 * span(p, 0.84, 1);
    if (back > 0) {
      c.fillStyle = rgba([2, 3, 7], back);
      c.fillRect(0, 0, 390, foot);
    }
  } else if (outcome) {
    dim(c, L, foot, 0.12 * into + 0.6 * span(p, 0.54, 0.9), "all");
    lossFinish(c, L, outcome, s.banked >= 0.9 * s.target ? p * p : p, t, low, px);
  }
  additive(c, false);
  c.restore();
}
