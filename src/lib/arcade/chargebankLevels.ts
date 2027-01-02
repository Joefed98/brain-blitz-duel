/**
 * Charge & Bank's levels as plain data (bankRev 1, Joulz, Dec 2026; docs/arcade-standard/chargebank.md): moved out of the
 * sim (chargebank.ts re-exports them, unchanged) in the second half, 18 Dec 2026, so the levels registry (gameLevels.ts)
 * and the level picture read them without loading the sim. No import of game code.
 */
import type { Level } from "@/lib/levels/levels";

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

/* ================================ bankRev 2 (22 Dec 2026): Joe's tuning table ================================ */

/**
 * Every Trial figure of bankRev 2 lives here (docs/gameplay/games/chargebank.md; docs/arcade-standard/chargebank.md):
 * the figures every level shares in CB2_TUNE, a level's own in CB2_LEVELS. Changing one changes the deal, so it needs a
 * new stamp once rounds have been dealt on it. Ticks are 60 a second; charge runs 0 to 10,000.
 */
export const CB2_TUNE = {
  /** The round's three parts: the opening ends, then the middle ends (the last 15 s run to the buzzer). */
  openEnd: 15 * 60,
  middleEnd: 45 * 60,
  /** Ticks of holding for the multiplier to reach ×6 (×2.25 halfway, with the square of the time held). */
  multTicks: 10 * 60,
  /** A pulse's charge: on the mark, and slightly early or late. */
  gainOn: 600,
  gainNear: 300,
  /** The first pulse comes this long after the start and after each surge's pause (the ring needs time to close). */
  pulseLead: 45,
  /** No two pulses come closer than about this. */
  beatLeast: 20,
  /** Real surges in the opening (the rest of its warnings are false alarms), and at most this many alike in a row. */
  openReal: 1,
  alikeMost: 2,
  /** The run always has a hold at least this long between two real surges (×6 needs 10 s of holding). */
  longHold: 11 * 60,
} as const;

/**
 * bankRev 3 (30 Dec 2026): how forgiving the ring is. A thumb lands late (the eye, the hand and the phone all add to it), so
 * the window is longer after the mark than before it, and a slightly late press earns more than an early one.
 */
export interface Cb3Feel {
  /** On the mark: up to this many ticks before it, and after it. */
  onEarly: number;
  onLate: number;
  /** Near it: the same, further out. */
  nearEarly: number;
  nearLate: number;
  gainOn: number;
  gainEarly: number;
  gainLate: number;
}

/** A bankRev 2 level (Trial figures; the …0 value at the start runs to the …1 value at the buzzer on a straight line). */
export interface Cb2Level {
  /** Ticks between CHARGE pulses, and how far a stretch's own pace may differ from it (per cent either way). */
  pulse0: number;
  pulse1: number;
  pulseVary: number;
  /** A press this many ticks from the mark is on it; this many, near it. */
  onTicks: number;
  nearTicks: number;
  /** bankRev 3's timing (a press's window either side of the mark, and what each earns); absent on bankRev 2. */
  feel?: Cb3Feel;
  /** Charge leaked a tick while any is held. */
  leak: number;
  /** Ticks between warning lights, varied by this much either way (per cent). */
  pip0: number;
  pip1: number;
  pipVary: number;
  /** Ticks after the third light in which a bank before a real surge is a clutch bank (false alarms show the same). */
  window0: number;
  window1: number;
  /** Warnings in the opening, the middle and the last 15 seconds; real ones in the middle, and in the last stretch besides the buzzer's. */
  openWarnings: number;
  middleWarnings: number;
  lastWarnings: number;
  middleReal: CbRange;
  lastReal: CbRange;
  /** The shortest calm before a warning, in the opening and middle, and in the last stretch. */
  calmLeast: number;
  calmLeastLast: number;
  /** Warnings linked to the one before (only `calmLeastLast` between them), per cent. */
  linkPct: number;
  /** A pulse lands this many ticks after the third light, close to the banking decision (null: wherever the beat falls). */
  temptAt: number | null;
  /** The warning lights say which way they point in words. */
  labelled: boolean;
  /** The target (200 points): this share, per cent, of what the reference run banks on the deal. */
  targetPct: number;
}

export const CB2_LEVELS: Readonly<Record<Level, Cb2Level>> = {
  easy: {
    pulse0: 40, pulse1: 33, pulseVary: 0, onTicks: 7, nearTicks: 13, leak: 1,
    pip0: 66, pip1: 54, pipVary: 0, window0: 48, window1: 42,
    openWarnings: 2, middleWarnings: 5, lastWarnings: 3, middleReal: [2, 3], lastReal: [0, 1],
    calmLeast: 110, calmLeastLast: 70, linkPct: 0, temptAt: null, labelled: true, targetPct: 80,
  },
  normal: {
    pulse0: 34, pulse1: 27, pulseVary: 6, onTicks: 5, nearTicks: 10, leak: 2,
    pip0: 54, pip1: 42, pipVary: 5, window0: 36, window1: 30,
    openWarnings: 2, middleWarnings: 6, lastWarnings: 4, middleReal: [2, 4], lastReal: [1, 2],
    calmLeast: 90, calmLeastLast: 50, linkPct: 0, temptAt: null, labelled: false, targetPct: 86,
  },
  hard: {
    pulse0: 31, pulse1: 24, pulseVary: 14, onTicks: 4, nearTicks: 9, leak: 3,
    pip0: 48, pip1: 36, pipVary: 10, window0: 30, window1: 25,
    openWarnings: 2, middleWarnings: 7, lastWarnings: 5, middleReal: [3, 4], lastReal: [1, 3],
    calmLeast: 70, calmLeastLast: 36, linkPct: 15, temptAt: 4, labelled: false, targetPct: 88,
  },
  expert: {
    pulse0: 29, pulse1: 22, pulseVary: 18, onTicks: 4, nearTicks: 8, leak: 3,
    pip0: 44, pip1: 32, pipVary: 16, window0: 26, window1: 21,
    openWarnings: 2, middleWarnings: 8, lastWarnings: 5, middleReal: [3, 5], lastReal: [1, 3],
    calmLeast: 60, calmLeastLast: 30, linkPct: 35, temptAt: 4, labelled: false, targetPct: 90,
  },
};

/* ================================ bankRev 3 (30 Dec 2026): a beat the thumb can keep ================================ */

/**
 * The same warnings, on a slower beat that holds steady from one real surge to the next and only quickens there. Each ring
 * is worth a little more, so a hold fills the meter about as fast as before. Nothing pulls a ring off the beat (no temptAt).
 */
const GAINS3 = { gainOn: 720, gainEarly: 280, gainLate: 440 } as const;
export const CB3_LEVELS: Readonly<Record<Level, Cb2Level>> = {
  easy: { ...CB2_LEVELS.easy, pulse0: 48, pulse1: 40, pulseVary: 0, onTicks: 12, nearTicks: 18, temptAt: null, feel: { onEarly: 8, onLate: 12, nearEarly: 13, nearLate: 18, ...GAINS3 } },
  normal: { ...CB2_LEVELS.normal, pulse0: 42, pulse1: 32, pulseVary: 0, onTicks: 9, nearTicks: 14, temptAt: null, feel: { onEarly: 6, onLate: 9, nearEarly: 10, nearLate: 14, ...GAINS3 } },
  hard: { ...CB2_LEVELS.hard, pulse0: 37, pulse1: 28, pulseVary: 0, onTicks: 7, nearTicks: 12, temptAt: null, feel: { onEarly: 5, onLate: 7, nearEarly: 8, nearLate: 12, ...GAINS3 } },
  expert: { ...CB2_LEVELS.expert, pulse0: 33, pulse1: 24, pulseVary: 0, onTicks: 6, nearTicks: 10, temptAt: null, feel: { onEarly: 4, onLate: 6, nearEarly: 7, nearLate: 10, ...GAINS3 } },
};

/* ================================ bankRev 4 (1 Jan 2027): the beat and the catch ================================ */

/** What every level shares. Times in ms; counts and percentages are whole. */
export interface Cb4Tune {
  /** Good beats to a multiplier step, and the top step. */
  notches: number;
  top: number;
  /** A beat's charge at ×1: perfect, and on the beat. */
  gainPerfect: number;
  gainGood: number;
  /** Tapping fills the dial to here. Only a catch takes it further, and never past `most`. */
  full: number;
  most: number;
  /** A bank while the bolts run in pays this much more, per cent. */
  latePct: number;
  /** The most a beat may shorten, or lengthen, from one to the next. */
  glide: number;
  ease: number;
  /** How far the next beat leans towards the last tap, per cent of how far off it was. */
  followPct: number;
  /** The thumb's own lateness: the last taps it is learned from, the share of the way it moves a tap, and its most. */
  learnTaps: number;
  learnPct: number;
  learnMost: number;
  /** A press earlier than this before its beat teaches nothing. */
  learnFrom: number;
  /** After a real third light: the last beat may fall this soon after it, and the catch is live no sooner than `grace`. */
  lastBeat: number;
  grace: number;
  /** The catch is live for this long before the bolts meet: the first press in it is the one try. */
  reach: number;
  /** Nothing answers for this long after a surge takes the dial. */
  stun: number;
  /** The tick the last surge's bolts meet: late, with time to bank a catch. */
  lastMeet: CbRange;
}

export const CB4_TUNE: Cb4Tune = {
  notches: 2, top: 6, gainPerfect: 50, gainGood: 42, full: 6_000, most: 12_000, latePct: 5,
  glide: 36, ease: 60, followPct: 30, learnTaps: 8, learnPct: 40, learnMost: 70, learnFrom: 200,
  lastBeat: 160, grace: 420, reach: 400, stun: 550, lastMeet: [3420, 3498],
};

/** What each level changes. */
export interface Cb4Level {
  /** The beat at ×1 and at the top multiplier, ms. */
  beat: CbRange;
  /** How far either side of a beat a tap counts, per thousand of the beat, at ×1 and at the top. */
  share: CbRange;
  /** Within this of the beat is perfect, and this close to the meeting is a catch, ms. */
  perfect: number;
  catchMs: number;
  /** Ticks: between lights, the bolts' run, the calm between warnings, the first warning. */
  gap: CbRange;
  run: CbRange;
  calm: CbRange;
  first: CbRange;
  /** How many warnings, and how many of them are real (the last always is). */
  warnings: CbRange;
  real: CbRange;
  /** 200 points at this much of the best line on the deal, per cent. */
  targetPct: number;
}

export const CB4_LEVELS: Readonly<Record<Level, Cb4Level>> = {
  easy: { beat: [860, 520], share: [310, 250], perfect: 42, catchMs: 70, gap: [37, 47], run: [75, 108], calm: [138, 595], first: [390, 570], warnings: [8, 9], real: [4, 5], targetPct: 60 },
  normal: { beat: [800, 460], share: [280, 230], perfect: 38, catchMs: 55, gap: [26, 40], run: [60, 99], calm: [102, 538], first: [360, 540], warnings: [10, 11], real: [5, 6], targetPct: 54 },
  hard: { beat: [740, 415], share: [250, 205], perfect: 34, catchMs: 48, gap: [20, 35], run: [51, 93], calm: [78, 460], first: [330, 480], warnings: [12, 13], real: [6, 7], targetPct: 52 },
  expert: { beat: [690, 375], share: [225, 185], perfect: 32, catchMs: 42, gap: [16, 31], run: [44, 90], calm: [54, 412], first: [300, 450], warnings: [13, 15], real: [7, 8], targetPct: 50 },
};
