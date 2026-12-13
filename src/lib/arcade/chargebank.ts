/**
 * Charge & Bank (Dec 2026, first half; docs/arcade-standard/chargebank.md): a 60-second push-your-luck run on the arcade
 * engine, born on the arcade scoring standard (`bankRev` 1). Not registered yet: nothing in the app imports it.
 *
 * Hammer CHARGE to fill the charge meter (it leaks whenever you stop). Charge you hold earns a multiplier that climbs
 * the longer you keep it (×1 to ×6, faster and faster), so the value of what you hold grows the longer you dare. BANK
 * moves the value into the safe meter and seals the CHARGE pad for half a second. SURGES come in cycles: three red
 * warning lights one at a time, then the surge wipes whatever charge you hold. Some warnings FIZZLE after one or two
 * lights. Banking after the third light, before the surge hits, is a CLUTCH bank (+25 %). Charge left unbanked at the
 * buzzer is lost.
 *
 * Everything that happens to a player comes from the seed: the whole surge schedule (every calm, light interval,
 * fizzle and final-light hold) is dealt at init and never depends on play, so every player in a room meets the same
 * surges at the same ticks.
 *
 * Inputs (one per tick, the phone's log): k1 CHARGE (a tap on the pad), k2 BANK. A tap within CB_TAP_GAP ticks of the
 * last counted tap adds nothing (a 10-taps-a-second ceiling, so a tap is worth what a thumb can do).
 *
 * Integer maths only: charge 0…CB_CMAX, the multiplier in hundredths, values in whole points.
 *
 * Scoring (bankRev 1, the arcade standard; 200 in all): Banked (the core) 130 on a straight line, full at the level's
 * `bankFull`; Clutch banks 40 shared evenly over the run's surges; Biggest deposit 15 on a straight line, full at the level's
 * `depositFull`; Banked under pressure 15 on a straight line of the deposits made while a warning light is lit (any lit
 * light, a true surge's or a fizzle's), full at the level's `pressureFull`. A wipe costs nothing beyond what it takes from
 * the other parts. Any run that played scores at least 1; no input scores 0.
 */
import type { Level } from "@/lib/levels/levels";
import { clampInt, inputRange, rngBelow, type ArcadeGame, type ArcadeInputEvent } from "./engine";
import { stdLine, stdPart, stdScore, stdSum, type StdPart, type StdSpec } from "./arcadeStandard";
import { hashInts } from "./cards/cards";

/** bankRev 1: the first rules. */
export const BANK_REV = 1;
export const CB_RUN_TICKS = 60 * 60;

export const CB_INPUT_CHARGE = 1;
export const CB_INPUT_BANK = 2;

/** A full charge meter. */
export const CB_CMAX = 10_000;
/** A tap's charge at an empty meter and at a full one (a straight line between, so the top takes steady hammering). */
export const CB_TAP_HI = 500;
export const CB_TAP_LO = 100;
/** A tap counts only this many ticks after the last counted tap (at most 10 counted taps a second). */
export const CB_TAP_GAP = 6;
/** BANK seals the CHARGE pad this long. */
export const CB_SEAL_TICKS = 30;
/** A surge lasts this long: the pad is dead and nothing can be banked. */
export const CB_SURGE_TICKS = 33;
export const CB_LIGHTS = 3;
/** The multiplier in hundredths: ×1 to ×6. */
export const CB_MULT_MIN = 100;
export const CB_MULT_MAX = 600;
/** A clutch bank's bonus: value × 5 ÷ 4 (+25 %). */
export const CB_CLUTCH_NUM = 5;
export const CB_CLUTCH_DEN = 4;

/** Whole points with thousands commas ("22,000"), the same on every device (no locale). */
export function cbNum(value: number): string {
  const v = Math.trunc(value);
  const digits = String(Math.abs(v));
  let out = "";
  for (let i = 0; i < digits.length; i++) {
    if (i > 0 && (digits.length - i) % 3 === 0) out += ",";
    out += digits[i];
  }
  return v < 0 ? `-${out}` : out;
}

/* ================================ Levels ================================ */

/** A [low, high] range of ticks, drawn evenly. */
export type CbRange = readonly [number, number];

/**
 * A level's rules (plain data). Figures that change over the run go from their `…0` value at the start to their `…1`
 * value at the buzzer on a straight line; a range is drawn evenly from the seed.
 */
export interface CbLevel {
  /** Charge leaked a tick while you hold any. */
  leak0: number;
  leak1: number;
  /** Ticks between warning lights (each cycle's interval is this ×0.9 … ×1.1, fixed for that cycle). */
  pip0: number;
  pip1: number;
  /** Ticks from the third light to the surge: the clutch window. */
  hold0: number;
  hold1: number;
  /** Warnings may fizzle from this tick; the chance (per cent) a warning fizzles, start → buzzer. */
  feintFrom: number;
  feintPct0: number;
  feintPct1: number;
  /** The first calm, and the calm after a surge and after a fizzle (start → buzzer ranges). */
  calmFirst: CbRange;
  calmSurge0: CbRange;
  calmSurge1: CbRange;
  calmFizzle0: CbRange;
  calmFizzle1: CbRange;
  /** Ticks of holding for the multiplier to reach ×6 (it climbs with the square of the time held). */
  multTicks: number;
  /** Banked is full at this total; Biggest deposit at this deposit. */
  bankFull: number;
  depositFull: number;
  /** Banked under pressure is full at this many deposits made under a lit warning light (the near-perfect bot's median). */
  pressureFull: number;
}

/**
 * The four levels. Normal follows the prototype's timings; Easy leaks slower, lights come slower, fewer warnings
 * fizzle and the clutch window is longer; Hard and Expert the other way. Banked and Biggest deposit are full at figures
 * the oracle reaches on every dealt seed (docs/arcade-standard/chargebank.md has the measurements).
 */
export const CB_LEVELS: Readonly<Record<Level, CbLevel>> = {
  easy: {
    leak0: 8, leak1: 11, pip0: 60, pip1: 36, hold0: 26, hold1: 18,
    feintFrom: 24 * 60, feintPct0: 15, feintPct1: 25,
    calmFirst: [210, 270], calmSurge0: [210, 330], calmSurge1: [120, 210], calmFizzle0: [150, 270], calmFizzle1: [90, 180],
    multTicks: 600, bankFull: 28_000, depositFull: 3_700, pressureFull: 9,
  },
  normal: {
    leak0: 12, leak1: 16, pip0: 51, pip1: 27, hold0: 20, hold1: 14,
    feintFrom: 16 * 60, feintPct0: 20, feintPct1: 40,
    calmFirst: [192, 270], calmSurge0: [192, 312], calmSurge1: [90, 168], calmFizzle0: [144, 264], calmFizzle1: [84, 156],
    multTicks: 600, bankFull: 27_000, depositFull: 3_700, pressureFull: 9,
  },
  hard: {
    leak0: 14, leak1: 19, pip0: 44, pip1: 24, hold0: 17, hold1: 12,
    feintFrom: 12 * 60, feintPct0: 30, feintPct1: 45,
    calmFirst: [180, 240], calmSurge0: [168, 276], calmSurge1: [84, 150], calmFizzle0: [126, 228], calmFizzle1: [72, 138],
    multTicks: 600, bankFull: 25_000, depositFull: 3_700, pressureFull: 10,
  },
  expert: {
    leak0: 16, leak1: 22, pip0: 38, pip1: 21, hold0: 14, hold1: 10,
    feintFrom: 8 * 60, feintPct0: 35, feintPct1: 50,
    calmFirst: [168, 222], calmSurge0: [150, 246], calmSurge1: [78, 138], calmFizzle0: [108, 198], calmFizzle1: [66, 126],
    multTicks: 600, bankFull: 24_000, depositFull: 3_700, pressureFull: 10,
  },
};

/* ================================ Scoring spec ================================ */

export const CB_CORE_MAX = 130;
/** Clutch banks: CB_CLUTCH_MAX shared evenly over the run's surges (the dealt warnings whose third light comes by the buzzer). */
export const CB_CLUTCH_MAX = 40;
/** About how many surges a Normal run deals (the help's figure; each run's own count is `chances`). */
export const CB_CLUTCH_TYPICAL = 9;
export const CB_DEPOSIT_MAX = 15;
/** Banked under pressure: a straight line of the deposits made under a lit warning light, full at the level's `pressureFull`. */
export const CB_PRESSURE_MAX = 15;

/** The spec (Normal's full figures; a level's state carries its own, `bankFullOf` / `depositFullOf`). */
export const CHARGEBANK_STD_SPEC: StdSpec = {
  field: "bankRev",
  rev: BANK_REV,
  parts: [
    { key: "core", label: "Banked", max: CB_CORE_MAX, of: CB_LEVELS.normal.bankFull, item: "point", how: `bank ${cbNum(CB_LEVELS.normal.bankFull)} points for all of it` },
    { key: "clutch", label: "Clutch banks", max: CB_CLUTCH_MAX, of: CB_CLUTCH_TYPICAL, item: "clutch bank", how: "an equal share for each surge you bank after its third light, before it hits" },
    { key: "deposit", label: "Biggest deposit", max: CB_DEPOSIT_MAX, of: CB_LEVELS.normal.depositFull, item: "point", how: `one deposit of ${cbNum(CB_LEVELS.normal.depositFull)} for all of it` },
    { key: "pressure", label: "Banked under pressure", max: CB_PRESSURE_MAX, of: CB_LEVELS.normal.pressureFull, item: "deposit", how: `${CB_LEVELS.normal.pressureFull} deposits while a warning light is lit for all of it` },
  ],
};

/* ================================ The surge schedule ================================ */

/** One warning: its lights' ticks (1–3), the tick it ends (fizzle or surge) and whether it surges. */
export interface CbCycle {
  /** The tick its calm starts. */
  start: number;
  lights: readonly number[];
  /** A fizzle: the tick it fizzles (the next calm starts). A surge: the tick the surge hits. */
  end: number;
  surge: boolean;
}

/** a → b on a straight line over the run, at `tick` (integers). */
export function cbLerp(a: number, b: number, tick: number): number {
  const t = clampInt(tick, 0, CB_RUN_TICKS);
  return a + Math.trunc(((b - a) * t) / CB_RUN_TICKS);
}

function drawRange(rng: number, lo: number, hi: number): { rng: number; value: number } {
  const r = rngBelow(rng, Math.max(1, hi - lo + 1));
  return { rng: r.state, value: lo + r.value };
}

/** The schedule's own stream: a fixed mix of the seed (play never draws from it). */
export function cbScheduleSeed(seed: number): number {
  return hashInts([seed | 0, 0x6c62]) | 0;
}

/**
 * Deals the whole surge schedule from the seed (fixed at init, identical for every player): warnings until the run's
 * end. A warning whose first light would fall after the buzzer is not dealt.
 */
export function cbSchedule(seed: number, lv: CbLevel): readonly CbCycle[] {
  let rng = cbScheduleSeed(seed);
  const out: CbCycle[] = [];
  let t = 0;
  let prev: "start" | "surge" | "fizzle" = "start";
  for (let guard = 0; guard < 200; guard++) {
    const span = prev === "start" ? lv.calmFirst : null;
    let lo: number;
    let hi: number;
    if (span) {
      lo = span[0];
      hi = span[1];
    } else {
      const a = prev === "surge" ? lv.calmSurge0 : lv.calmFizzle0;
      const b = prev === "surge" ? lv.calmSurge1 : lv.calmFizzle1;
      lo = cbLerp(a[0], b[0], t);
      hi = cbLerp(a[1], b[1], t);
    }
    let r = drawRange(rng, lo, hi);
    rng = r.rng;
    const l1 = t + r.value;
    if (l1 >= CB_RUN_TICKS) break;
    r = drawRange(rng, 90, 110);
    rng = r.rng;
    const pip = Math.max(8, Math.trunc((cbLerp(lv.pip0, lv.pip1, l1) * r.value) / 100));
    let feint = false;
    if (l1 >= lv.feintFrom) {
      r = drawRange(rng, 0, 99);
      rng = r.rng;
      feint = r.value < cbLerp(lv.feintPct0, lv.feintPct1, l1);
    }
    let count = CB_LIGHTS;
    if (feint) {
      r = drawRange(rng, 1, 2);
      rng = r.rng;
      count = r.value;
    }
    const lights: number[] = [];
    for (let i = 0; i < count; i++) lights.push(l1 + i * pip);
    const last = lights[lights.length - 1]!;
    if (feint) {
      const end = last + pip;
      out.push({ start: t, lights, end, surge: false });
      t = end;
      prev = "fizzle";
    } else {
      const end = last + cbLerp(lv.hold0, lv.hold1, last);
      out.push({ start: t, lights, end, surge: true });
      t = end + CB_SURGE_TICKS;
      prev = "surge";
    }
  }
  return out;
}

/** The clutch chances in a schedule: surges whose third light comes at or before the buzzer. */
export function cbClutchChances(cycles: readonly CbCycle[]): number {
  let n = 0;
  for (const c of cycles) if (c.surge && c.lights[CB_LIGHTS - 1]! <= CB_RUN_TICKS) n++;
  return n;
}

/* ================================ State ================================ */

export interface CbState {
  tick: number;
  rev: number;
  seed: number;
  /** The level's rules (Normal's at Normal). */
  lv: CbLevel;
  /** The level's name, for the reveal and checks. */
  level: Level;
  /** The dealt surge schedule (shared, never changed). */
  cycles: readonly CbCycle[];
  /** The warning whose span holds `tick` (its calm, lights, surge), or cycles.length after the last. */
  ci: number;
  charge: number;
  /** Ticks the current charge has been held (0 when empty). */
  held: number;
  /** The last counted tap's tick (−CB_TAP_GAP at the start). */
  lastTap: number;
  /** The pad is sealed until this tick (exclusive). */
  sealUntil: number;
  banked: number;
  deposits: number;
  clutches: number;
  biggest: number;
  wipes: number;
  /** Value lost to surges, and unbanked at the buzzer. */
  lostWiped: number;
  lostEnd: number;
  /** Counted taps, and taps that did nothing (too fast, sealed or in a surge). */
  taps: number;
  deadTaps: number;
  /** True surges that have hit so far (whatever you held). */
  surges: number;
  /** Deposits made while a warning light was lit (a true surge's or a fizzle's; clutch banks among them). */
  pressured: number;
  /** The run's clutch chances: dealt surges whose third light comes by the buzzer (fixed at init). */
  chances: number;
  acted: number;
  ended: number;
  /** Display only (the renderer's pops): the last deposit and wipe. */
  lastBankTick: number;
  lastBankValue: number;
  lastBankClutch: number;
  lastWipeTick: number;
  lastWipeValue: number;
}

export function cbLevelOf(level?: Level | null): Level {
  return level === "easy" || level === "hard" || level === "expert" ? level : "normal";
}

export function cbInit(seed: number, level?: Level | null): CbState {
  const name = cbLevelOf(level);
  const lv = CB_LEVELS[name];
  const cycles = cbSchedule(seed, lv);
  return {
    tick: 0, rev: BANK_REV, seed: seed | 0, lv, level: name, cycles, ci: 0,
    charge: 0, held: 0, lastTap: -CB_TAP_GAP, sealUntil: 0,
    banked: 0, deposits: 0, clutches: 0, pressured: 0, biggest: 0, wipes: 0, lostWiped: 0, lostEnd: 0,
    taps: 0, deadTaps: 0, surges: 0, chances: cbClutchChances(cycles), acted: 0, ended: 0,
    lastBankTick: -1000, lastBankValue: 0, lastBankClutch: 0, lastWipeTick: -1000, lastWipeValue: 0,
  };
}

/** The multiplier (hundredths) after holding `held` ticks: ×1 rising with the square of the time to ×6. */
export function cbMult(held: number, multTicks: number): number {
  const h = clampInt(held, 0, multTicks);
  return CB_MULT_MIN + Math.floor(((CB_MULT_MAX - CB_MULT_MIN) * h * h) / (multTicks * multTicks));
}

/** What a charge held `held` ticks is worth if banked now (before any clutch bonus). */
export function cbValue(charge: number, held: number, multTicks: number): number {
  return Math.floor((charge * cbMult(held, multTicks)) / 1000);
}

/** A counted tap's charge from `charge`: CB_TAP_HI at empty down to CB_TAP_LO at full. */
export function cbTapGain(charge: number): number {
  return CB_TAP_HI - Math.floor(((CB_TAP_HI - CB_TAP_LO) * clampInt(charge, 0, CB_CMAX)) / CB_CMAX);
}

export function cbLeak(lv: CbLevel, tick: number): number {
  return cbLerp(lv.leak0, lv.leak1, tick);
}

/** The cycle index whose span holds tick `t`, searching on from `ci`. */
export function cbCycleAt(cycles: readonly CbCycle[], ci: number, t: number): number {
  let i = clampInt(ci, 0, cycles.length);
  while (i < cycles.length) {
    const c = cycles[i]!;
    const next = c.surge ? c.end + CB_SURGE_TICKS : c.end;
    if (t < next) break;
    i++;
  }
  return i;
}

export interface CbPhase {
  /** Lights lit now (0 in a calm or a surge). */
  lit: number;
  /** A surge is hitting now. */
  surge: boolean;
  /** A bank now is a clutch bank (a true warning's third light is lit and the surge has not hit). */
  clutch: boolean;
  /** Ticks since the current warning fizzled (null when none is fizzling right now). */
  fizzledAgo: number | null;
  /** The surge's age in ticks when one is hitting. */
  surgeAge: number;
  cycle: CbCycle | null;
}

/** What the surge strip shows at tick `t` (cycle `ci` holds it). */
export function cbPhase(cycles: readonly CbCycle[], ci: number, t: number): CbPhase {
  const c = cycles[ci] ?? null;
  let fizzledAgo: number | null = null;
  const prev = ci > 0 ? cycles[ci - 1] : undefined;
  if (prev && !prev.surge && t - prev.end < 45) fizzledAgo = t - prev.end;
  if (!c) return { lit: 0, surge: false, clutch: false, fizzledAgo, surgeAge: 0, cycle: null };
  if (c.surge && t >= c.end) return { lit: 0, surge: true, clutch: false, fizzledAgo: null, surgeAge: t - c.end, cycle: c };
  let lit = 0;
  for (const l of c.lights) if (l <= t) lit++;
  return { lit, surge: false, clutch: c.surge && lit >= CB_LIGHTS, fizzledAgo, surgeAge: 0, cycle: c };
}

/* ================================ Step ================================ */

function step(s0: CbState, ev: ArcadeInputEvent | null): CbState {
  if (s0.ended) return s0;
  const t = s0.tick + 1;
  const s: CbState = { ...s0, tick: t, ci: cbCycleAt(s0.cycles, s0.ci, t) };
  const phase = cbPhase(s.cycles, s.ci, t);
  if (ev && (ev.k === CB_INPUT_CHARGE || ev.k === CB_INPUT_BANK)) {
    s.acted = 1;
    if (ev.k === CB_INPUT_CHARGE) {
      if (phase.surge || t < s.sealUntil || t - s.lastTap < CB_TAP_GAP) s.deadTaps += 1;
      else {
        if (s.charge === 0) s.held = 0;
        s.charge = Math.min(CB_CMAX, s.charge + cbTapGain(s.charge));
        s.lastTap = t;
        s.taps += 1;
      }
    } else if (s.charge > 0 && !phase.surge) {
      let value = cbValue(s.charge, s.held, s.lv.multTicks);
      const clutch = phase.clutch;
      if (clutch) {
        value = Math.floor((value * CB_CLUTCH_NUM) / CB_CLUTCH_DEN);
        s.clutches += 1;
      }
      s.banked += value;
      s.deposits += 1;
      if (phase.lit > 0) s.pressured += 1;
      if (value > s.biggest) s.biggest = value;
      s.lastBankTick = t;
      s.lastBankValue = value;
      s.lastBankClutch = clutch ? 1 : 0;
      s.charge = 0;
      s.held = 0;
      s.sealUntil = t + CB_SEAL_TICKS;
    }
  }
  // The leak, and the hold timer while anything is held.
  if (s.charge > 0) {
    s.charge = Math.max(0, s.charge - cbLeak(s.lv, t));
    s.held = s.charge > 0 ? s.held + 1 : 0;
  }
  // A surge hits: whatever is held is wiped.
  const c = s.cycles[s.ci];
  if (c && c.surge && t === c.end) {
    s.surges += 1;
    if (s.charge > 0) {
      const value = cbValue(s.charge, s.held, s.lv.multTicks);
      s.wipes += 1;
      s.lostWiped += value;
      s.lastWipeTick = t;
      s.lastWipeValue = value;
      s.charge = 0;
      s.held = 0;
    }
  }
  if (t >= CB_RUN_TICKS) {
    if (s.charge > 0) {
      s.lostEnd = cbValue(s.charge, s.held, s.lv.multTicks);
      s.charge = 0;
      s.held = 0;
    }
    s.ended = 1;
  }
  return s;
}

/** The step, exported for checks and the oracle (pure: returns a new state, never changes its input). */
export const cbStep = step;

/* ================================ Scoring ================================ */

export function cbBankFullOf(state: Pick<CbState, "lv">): number {
  return state.lv.bankFull;
}

export function cbDepositFullOf(state: Pick<CbState, "lv">): number {
  return state.lv.depositFull;
}

export function cbPressureFullOf(state: Pick<CbState, "lv">): number {
  return state.lv.pressureFull;
}

export function chargebankStdParts(state: CbState): StdPart[] {
  const bankFull = cbBankFullOf(state);
  const depositFull = cbDepositFullOf(state);
  const n = cbNum;
  return [
    stdPart(CHARGEBANK_STD_SPEC, "core", stdLine(CB_CORE_MAX, state.banked, bankFull), `${n(state.banked)} banked`),
    stdPart(CHARGEBANK_STD_SPEC, "clutch", stdLine(CB_CLUTCH_MAX, state.clutches, state.chances), `${state.clutches} of ${state.chances} surges clutched`),
    stdPart(CHARGEBANK_STD_SPEC, "deposit", stdLine(CB_DEPOSIT_MAX, state.biggest, depositFull), `biggest ${n(state.biggest)}`),
    stdPart(CHARGEBANK_STD_SPEC, "pressure", stdLine(CB_PRESSURE_MAX, state.pressured, cbPressureFullOf(state)), `${state.pressured} deposit${state.pressured === 1 ? "" : "s"} under a lit light`),
  ];
}

export function chargebankScore(state: CbState): number {
  return stdScore(chargebankStdParts(state), Boolean(state.acted));
}

/** The parts' sum before the at-least-1 rule (for bands and checks). */
export function chargebankPartsSum(state: CbState): number {
  return stdSum(chargebankStdParts(state));
}

/* ================================ Checkpoints and the game ================================ */

export const CB_CHECKPOINT_INTERVAL = 300;
export const CB_CHECKPOINT_KEYS = ["tick", "banked", "checksum"] as const;
export interface CbCheckpoint {
  tick: number;
  banked: number;
  checksum: number;
}

export function cbCheckpoint(state: CbState): CbCheckpoint {
  const flat = [
    state.tick, state.seed, state.ci, state.charge, state.held, state.lastTap, state.sealUntil, state.banked, state.deposits,
    state.clutches, state.pressured, state.biggest, state.wipes, state.lostWiped, state.lostEnd, state.taps, state.deadTaps, state.surges,
    state.chances, state.acted, state.ended, state.lv.leak0, state.lv.pip0, state.lv.bankFull, state.lv.pressureFull,
  ];
  return { tick: state.tick, banked: state.banked, checksum: hashInts(flat) };
}

export const CB_INPUT_RANGES = [inputRange(CB_INPUT_CHARGE), inputRange(CB_INPUT_BANK)] as const;

const games = new Map<Level, ArcadeGame<CbState, ArcadeInputEvent | null>>();

/** The game at a level (Normal when none): init deals that level's schedule from the seed. */
export function chargebankGameFor(level?: Level | null): ArcadeGame<CbState, ArcadeInputEvent | null> {
  const name = cbLevelOf(level);
  let g = games.get(name);
  if (!g) {
    g = {
      key: "chargebank",
      runTicks: CB_RUN_TICKS,
      init: (seed) => cbInit(seed, name),
      step,
      isOver: (state) => state.ended !== 0,
      score: chargebankScore,
      draw: () => {},
      inputRanges: CB_INPUT_RANGES,
    };
    games.set(name, g);
  }
  return g;
}

export const chargebankGame = chargebankGameFor("normal");
