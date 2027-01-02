/**
 * Flightpath bullRev 10 (the comeback, 18 Dec 2026; docs/arcade-standard/bullseye.md "bullRev 10"): archery on a
 * golden-hour meadow range, Joe's signed gallery (draft PR 754, `docs/mockups/retired-return-dec-2026/bullseye/`).
 *
 * Twelve arrows in four ends of three, 60 s, at a straw boss with a World Archery face 18 m away (Expert's end 4 from
 * 22 m). One finger: pull down to draw (the draw only grows during a pull), move to aim, hold still at full draw to
 * steady your breath, lift to shoot. The phone sends what the finger holds (k1: draw, aim across, aim up) on the tick
 * it changes and the release (k2) on the tick the finger lifts; the sim reads everything else from the seed.
 *
 *  - The sight is the aim plus a seeded sway (a loop read by the round tick) that grows with the draw. Held still at full
 *    draw (FP_STILL ticks without a move) the breath runs: the sway shrinks to a third until the level's breath is used
 *    up, then comes back half as large again. A move stops the breath; it does not refill on that arrow.
 *  - The sight is set for a full draw: a shorter draw flies slower and lands low (up to FP_DROP at no draw), and a
 *    slower arrow spends longer in the wind.
 *  - Wind pushes the arrow sideways every tick of its flight (a seeded wind per end on Normal, per arrow on Hard and
 *    Expert; none on Easy). Expert adds gusts: seeded windows of extra push read by the round tick.
 *  - The boss slides (and on Expert bobs) on seeded paths on later ends; an arrow scores where it meets the face at the
 *    tick it arrives.
 *  - Hoops: on hoop arrows a gold hoop stands at 12 m, on the path of a full-draw arrow to the centre of the boss at rest
 *    in that arrow's wind, so a shot through it can still be an X.
 *  - Rings 10 to 1 every FP_RING from the centre, the X inside FP_X_R (an X is a 10 too); outside the face, 0.
 *
 * bullRev 11 (22 Dec 2026, docs/gameplay/games/bullseye.md): every arrow adds its rings × 1.5 (180 over twelve) and each X
 * 2 more, up to 20. No hoops, no calm-end award, no heartbeat. Held past its breath at full draw the sway keeps growing.
 * Normal brings in wind, gusts and the sliding boss a set at a time; Hard and Expert combine them, further back on the last
 * sets (FP11_LEVELS). An arrow already loosed when the clock runs out is flown out and counts.
 *
 * bullRev 12 (30 Dec 2026, "Sports feel"; docs/arcade-standard/bullseye.md "bullRev 12"): the sight is the truth. Its dot is
 * the very point of the face the arrow will strike if the finger lifts now: the wind and the gusts lean on the sight while
 * it is aimed and leave the arrow alone once it is loosed, and a sliding boss's lead is already in it (`fpReticle`). A press
 * draws the bow by itself (FP12_DRAW_TICKS) and the drag only aims. The sight's ring holds the whole wobble: it closes on
 * the dot as the hand steadies, stays closed while the breath lasts, then opens again. Slow moves keep the hand steady.
 * Every arrow starts with the sight off the gold (`start`). The scoring is bullRev 11's.
 *
 * bullRev 13 (2 Jan 2027, the difficulty pass): bullRev 12's sight and controls. Every level starts calm and brings in the
 * wind, the gusts, the sliding boss and the far range a set at a time (FP13_LEVELS), and arrows pay by how near the gold they are.
 *
 * Integer only (CLAUDE.md rule 1): positions in 1/256 cm, angles in 65536ths (trig.ts), the seed carried in state.
 */
import { clampInt, inputRange, TICKS_PER_SECOND, type ArcadeGame, type ArcadeInputEvent, type InputRange } from "./engine";
import { stdEach, stdLine, stdPart, stdScore, stdSum, type StdPart, type StdSpec } from "./arcadeStandard";
import { bandCurve, type BandParts } from "./scoreBands";
import { hashInts } from "./cards/cards";
import { isin } from "./trig";

/** The comeback's stamp (bullRev 9 is the darts stall on the arcade standard). */
export const BULLSEYE_REV_COMEBACK = 10;
/** The agreed gameplay's stamp. */
export const BULLSEYE_REV_SETS = 11;
/** "Sports feel": the sight's dot is where the arrow strikes. */
export const BULLSEYE_REV_TRUE = 12;
/** The difficulty pass (2 Jan 2027): its own levels, a range that builds, and arrows that pay by how near the gold they are. */
export const BULLSEYE_REV_BUILD = 13;
/** Marks a bullRev 10 or later state (`fp`). */
export const FP_MARK = 10;

export type FpLevel = "easy" | "normal" | "hard" | "expert";
export const FP_LEVEL_NAMES: readonly FpLevel[] = ["easy", "normal", "hard", "expert"];
export const FP_LEVEL_INDEX: Readonly<Record<FpLevel, number>> = { easy: 0, normal: 1, hard: 2, expert: 3 };

export interface FpLevelSettings {
  /** Breath at full draw (ticks). */
  breath: number;
  /** The sway's size at full draw (cm). */
  sway: number;
  /** Wind: 0 none, 1 one wind an end, 2 a wind an arrow; its largest step (the push is FP_WIND_ACC a step). */
  wind: 0 | 1 | 2;
  windMax: number;
  /** Gusts in flight (Expert). */
  gusts: boolean;
  /** The ends (1-based) on which the boss slides, and whether it bobs too. */
  slideEnds: readonly number[];
  bob: boolean;
  /** Arrows (0-based) that may carry a hoop, and how many do. */
  hoopFrom: number;
  hoops: number;
  /** End 4 from further back (Expert). */
  farEnd: boolean;
  /** A heartbeat in the sway (Expert). */
  heartbeat: boolean;
}

export const FP_LEVELS: Readonly<Record<FpLevel, FpLevelSettings>> = {
  easy: { breath: 150, sway: 6, wind: 0, windMax: 0, gusts: false, slideEnds: [], bob: false, hoopFrom: 7, hoops: 5, farEnd: false, heartbeat: false },
  normal: { breath: 120, sway: 8, wind: 1, windMax: 4, gusts: false, slideEnds: [4], bob: false, hoopFrom: 6, hoops: 6, farEnd: false, heartbeat: false },
  hard: { breath: 90, sway: 9, wind: 2, windMax: 5, gusts: false, slideEnds: [3, 4], bob: false, hoopFrom: 3, hoops: 6, farEnd: false, heartbeat: false },
  expert: { breath: 60, sway: 10, wind: 2, windMax: 6, gusts: true, slideEnds: [2, 3, 4], bob: true, hoopFrom: 3, hoops: 7, farEnd: true, heartbeat: true },
};

/** bullRev 11's settings: the level's, plus the sets (1-based) with gusts and those shot from further back. */
export interface Fp11LevelSettings extends FpLevelSettings {
  gustSets: readonly number[];
  farSets: readonly number[];
  /** The first set (1-based) with wind. */
  windFrom: number;
}

const FP11_NONE = { hoopFrom: 12, hoops: 0, farEnd: false, heartbeat: false } as const;
/** Trial values (Joe tunes these): the steady windows are 2.5 / 2 / 1.5 / 1 s (`breath`, ticks). */
export const FP11_LEVELS: Readonly<Record<FpLevel, Fp11LevelSettings>> = {
  easy: { breath: 150, sway: 6, wind: 0, windMax: 0, gusts: false, slideEnds: [], bob: false, ...FP11_NONE, gustSets: [], farSets: [], windFrom: 1 },
  normal: { breath: 120, sway: 8, wind: 1, windMax: 4, gusts: true, slideEnds: [4], bob: false, ...FP11_NONE, gustSets: [3], farSets: [], windFrom: 2 },
  hard: { breath: 90, sway: 9, wind: 2, windMax: 5, gusts: true, slideEnds: [2, 4], bob: false, ...FP11_NONE, gustSets: [3, 4], farSets: [4], windFrom: 1 },
  expert: { breath: 60, sway: 10, wind: 2, windMax: 6, gusts: true, slideEnds: [2, 3, 4], bob: true, ...FP11_NONE, gustSets: [1, 2, 3, 4], farSets: [3, 4], windFrom: 1 },
};
/** Trial: held past the breath, the sway goes from half again its size to three times it over this many ticks. */
export const FP11_OVERHOLD_TICKS = 120;

/** bullRev 12's settings: bullRev 11's, plus the wobble left once steady (tenths of a cm), the ticks it takes to steady, how far off the gold an arrow starts (cm) and the boss's slide (cm). */
export interface Fp12LevelSettings extends Fp11LevelSettings {
  hold: number;
  steady: number;
  off: number;
  slideBy: number;
}
/** Trial values (Joe tunes these): the closed sight lasts 3 / 2.5 / 1.8 / 1.3 s (`breath`, ticks). */
export const FP12_LEVELS: Readonly<Record<FpLevel, Fp12LevelSettings>> = {
  easy: { ...FP11_LEVELS.easy, breath: 180, sway: 8, hold: 14, steady: 26, off: 16, slideBy: 0 },
  normal: { ...FP11_LEVELS.normal, breath: 150, sway: 10, hold: 30, steady: 32, off: 20, slideBy: 26 },
  hard: { ...FP11_LEVELS.hard, breath: 108, sway: 12, hold: 40, steady: 36, off: 24, slideBy: 32 },
  expert: { ...FP11_LEVELS.expert, breath: 78, sway: 14, hold: 48, steady: 40, off: 28, slideBy: 38 },
};

/** bullRev 13's settings: bullRev 12's, plus how hard the wind and the gusts lean (per cent of bullRev 12's) and the boss's slide there and back (ticks: the least, and how many more a deal may take). */
export interface Fp13LevelSettings extends Fp12LevelSettings {
  leanPct: number;
  gustPct: number;
  slideTicks: readonly [number, number];
}
/** The difficulty pass (2 Jan 2027): calm first sets, the wind, the gusts, the slide and the far range coming in a set at a time. */
export const FP13_LEVELS: Readonly<Record<FpLevel, Fp13LevelSettings>> = {
  easy: { ...FP12_LEVELS.easy, wind: 1, windMax: 2, windFrom: 3, slideEnds: [4], slideBy: 8, leanPct: 50, gustPct: 50, slideTicks: [400, 81] },
  normal: { ...FP12_LEVELS.normal, hold: 12, gustSets: [3, 4], farSets: [4], slideBy: 14, leanPct: 50, gustPct: 50, slideTicks: [320, 61] },
  hard: { ...FP12_LEVELS.hard, hold: 14, gustSets: [2, 3, 4], slideEnds: [3, 4], farSets: [3, 4], slideBy: 16, leanPct: 50, gustPct: 50, slideTicks: [320, 61] },
  expert: { ...FP12_LEVELS.expert, hold: 14, gustSets: [2, 3, 4], slideEnds: [3, 4], farSets: [2, 3, 4], slideBy: 16, leanPct: 50, gustPct: 50, slideTicks: [320, 61] },
};
/** The bow draws itself in this many ticks from the press. */
export const FP12_DRAW_TICKS = 22;
/** bullRev 13: a lift this far into the draw (15 of its 22 ticks) looses at once, where the dot is: the last tenth of a second counts as drawn. */
export const FP13_LOOSE = 15 * 47;
/** The arrow's flight (ticks): the near range and the far one. */
export const FP12_FLIGHT = [20, 24] as const;
/** The most the aim may move in a tick (quarter cm, across and up together) with the hand still steadying; a faster move opens the sight by FP12_UNSTEADY a tick. */
export const FP12_SLOW = 5;
export const FP12_UNSTEADY = 3;
/** Held past the breath the sight opens to half again its first size over this many ticks. */
export const FP12_OVERHOLD_TICKS = 90;
/** A wind step leans the sight this far (1/256 cm), and it wanders by half as much on a slow swing (ticks a turn). */
export const FP12_LEAN = 280;
export const FP12_WANDER_TICKS = 190;
/** A gust: the flags snap up this long before it, then it leans the sight in and out over its length by 2 cm a step. */
export const FP12_GUST_WARN = 26;
export const FP12_GUST_LEN = 46;

/** A level's settings on a stamp. */
export function fpLevelSettings(level: FpLevel, rev: number = BULLSEYE_REV_COMEBACK): FpLevelSettings & Partial<Fp13LevelSettings> {
  if (rev >= BULLSEYE_REV_BUILD) return FP13_LEVELS[level];
  if (rev >= BULLSEYE_REV_TRUE) return FP12_LEVELS[level];
  return rev >= BULLSEYE_REV_SETS ? FP11_LEVELS[level] : FP_LEVELS[level];
}

/* ================================ World ================================= */

const P = 256;
export const FP_ARROWS = 12;
export const FP_PER_END = 3;
export const FP_RUN_TICKS = 60 * TICKS_PER_SECOND;
/** The range (cm) to the face; Expert's end 4 from further back. */
export const FP_D = 1800;
export const FP_D_FAR = 2200;
/** The bow's height and the face centre's (cm). */
export const FP_EYE = 150;
export const FP_CH = 130;
/** The face: radius, ring width, the X's radius (cm). */
export const FP_FACE_R = 60;
export const FP_RING = 6;
export const FP_X_R = 3;
/** The boss (the straw behind the face): half-width and half-height (cm), for the art. */
export const FP_BOSS_HALF = 70;
/** Draw 0…FP_DRAW_MAX; full from FP_FULL. */
export const FP_DRAW_MAX = 1024;
export const FP_FULL = 960;
/** The arrow's pace (cm a tick) from no draw to full. */
export const FP_V_MIN = 24;
export const FP_V_MAX = 64;
/** The arc's rise at mid-flight and a no-draw arrow's drop at the face (cm). */
export const FP_ARC = 30;
export const FP_DROP = 120;
/** Wind push a step (1/256 cm a tick²); a gust's push. */
export const FP_WIND_ACC = 2;
export const FP_GUST_MIN = 4;
export const FP_GUST_MAX = 7;
/** Gusts: one window in every FP_GUST_EVERY ticks, FP_GUST_LEN long. */
export const FP_GUST_EVERY = 150;
export const FP_GUST_LEN = 30;
/** The sway at no draw (cm); its two loops' paces (65536ths a tick). */
export const FP_SWAY_MIN = 2;
const FP_SWAY_FX = 700;
const FP_SWAY_FY = 1090;
/** Still for this many ticks at full draw and the breath starts. */
export const FP_STILL = 10;
/** The heartbeat (Expert): a lift of this much (cm) for FP_BEAT_LEN ticks every FP_BEAT_EVERY. */
const FP_BEAT = 2;
const FP_BEAT_EVERY = 48;
const FP_BEAT_LEN = 6;
/** The boss's slide and bob (cm). */
export const FP_SLIDE = 40;
export const FP_BOB = 10;
/** The hoop: its distance (cm), its radius (cm). */
export const FP_HOOP_Z = 1200;
export const FP_HOOP_R = 9;
/** Aim: input units are quarter centimetres, up to FP_AIM_MAX either way. */
export const FP_AIM_MAX = 600;
/** Ticks an arrow stays shown in the face before the next is nocked. */
export const FP_SHOW_TICKS = 36;

/** The least draw a let-go shoots with. */
export const FP_MIN_SHOT = 64;
export const FP_INPUT_HOLD = 1;
export const FP_INPUT_RELEASE = 2;
export const FP_INPUT_RANGES: readonly InputRange[] = [
  inputRange(FP_INPUT_HOLD, [0, FP_DRAW_MAX], [-FP_AIM_MAX, FP_AIM_MAX], [-FP_AIM_MAX, FP_AIM_MAX]),
  inputRange(FP_INPUT_RELEASE, [0, FP_DRAW_MAX], [-FP_AIM_MAX, FP_AIM_MAX], [-FP_AIM_MAX, FP_AIM_MAX]),
];

/* ============================= The deal ================================ */

function draw(seed: number, n: number, salt: number, below: number): number {
  return below <= 1 ? 0 : hashInts([seed, n, salt, 0xf1e5]) % below;
}

export interface FpArrowPlan {
  /** Wind step (−6…6), 0 none. */
  wind: number;
  /** The range to the face (cm). */
  d: number;
  /** The boss slides (period ticks, 0 still) and bobs (period, 0 none); phases in 65536ths. */
  slide: number;
  slidePh: number;
  bob: number;
  bobPh: number;
  /** The hoop (centre in 1/256 cm across and up, at FP_HOOP_Z), or null. */
  hoop: { x: number; y: number } | null;
  /** bullRev 12: where the sight stands as the arrow is nocked (quarter cm) and how far the boss slides (cm). */
  start?: { x: number; y: number };
  slideBy?: number;
}

export interface FpSetup {
  arrows: FpArrowPlan[];
  /** The sway's phases (65536ths). */
  swayPh: [number, number];
}

/** The flight time (ticks) of a draw over a range. */
export function fpFlightTicks(drawV: number, d: number): number {
  const v = FP_V_MIN + Math.floor(((FP_V_MAX - FP_V_MIN) * clampInt(drawV, 0, FP_DRAW_MAX)) / FP_DRAW_MAX);
  return Math.floor((d + v - 1) / v);
}

/** A no-gust drift (1/256 cm) after `t` ticks of flight in a wind step. */
function calmDrift(wind: number, t: number): number {
  // Σ_{i=1..t} i·acc = acc·t(t+1)/2.
  return Math.floor((wind * FP_WIND_ACC * t * (t + 1)) / 2);
}

/** The arrow's height above the line at tick t of T (1/256 cm): the arc, less the short draw's drop. */
function fpLift(t: number, T: number, dropErr: number): number {
  return Math.floor((4 * FP_ARC * P * t * (T - t)) / (T * T)) - Math.floor((dropErr * P * t * t) / (T * T));
}

export function fpDropErr(drawV: number): number {
  return Math.floor(((FP_DRAW_MAX - clampInt(drawV, 0, FP_DRAW_MAX)) * FP_DROP) / FP_DRAW_MAX);
}

/** The hoop's tick in a flight of T ticks over d (the first tick the arrow is at or past FP_HOOP_Z). */
export function fpHoopTick(T: number, d: number): number {
  return Math.floor((FP_HOOP_Z * T + d - 1) / d);
}

export function fpSetup(seed: number, level: FpLevel, rev: number = BULLSEYE_REV_COMEBACK): FpSetup {
  const L = fpLevelSettings(level, rev);
  const s = seed >>> 0;
  const hoopSet = new Set<number>();
  const pool = Array.from({ length: FP_ARROWS - L.hoopFrom }, (_, i) => L.hoopFrom + i);
  for (let k = pool.length - 1; k > 0; k--) {
    const j = draw(s, k, 31, k + 1);
    [pool[k], pool[j]] = [pool[j]!, pool[k]!];
  }
  for (const i of pool.slice(0, L.hoops)) hoopSet.add(i);
  const slidePer = (L.slideTicks?.[0] ?? 200) + draw(s, 0, 40, L.slideTicks?.[1] ?? 81);
  const bobPer = 140 + draw(s, 0, 41, 51);
  const arrows: FpArrowPlan[] = [];
  for (let n = 0; n < FP_ARROWS; n++) {
    const end = Math.floor(n / FP_PER_END) + 1;
    let wind = 0;
    if (L.wind > 0 && end >= (L.windFrom ?? 1)) {
      const key = L.wind === 1 ? end : 100 + n;
      const mag = 1 + draw(s, key, 50, L.windMax);
      wind = draw(s, key, 51, 2) ? mag : -mag;
    }
    const d = (L.farSets ? L.farSets.includes(end) : L.farEnd && end === 4) ? FP_D_FAR : FP_D;
    const slides = L.slideEnds.includes(end);
    const plan: FpArrowPlan = {
      wind,
      d,
      slide: slides ? slidePer : 0,
      slidePh: draw(s, end, 42, 65536),
      bob: slides && L.bob ? bobPer : 0,
      bobPh: draw(s, end, 43, 65536),
      hoop: null,
    };
    if (hoopSet.has(n)) {
      // On the path of a full-draw arrow to the centre of the boss at rest, in this arrow's wind (no gust).
      const T = fpFlightTicks(FP_DRAW_MAX, d);
      const th = fpHoopTick(T, d);
      const sx = -calmDrift(wind, T);
      plan.hoop = {
        x: Math.floor((sx * th) / T) + calmDrift(wind, th),
        y: (FP_EYE * P) + Math.floor(((FP_CH - FP_EYE) * P * th) / T) + fpLift(th, T, 0) - FP_CH * P,
      };
    }
    if (rev >= BULLSEYE_REV_TRUE) {
      // Off the gold by three quarters of the level's `off` to all of it, any way round.
      const far = Math.floor(((L.off ?? 0) * 4 * (75 + draw(s, n, 80, 26))) / 100);
      const way = draw(s, n, 81, 65536);
      plan.start = { x: Math.floor((far * isin(way)) / 16384), y: Math.floor((far * isin(way + 16384)) / 16384) };
      plan.slideBy = L.slideBy ?? FP_SLIDE;
    }
    arrows.push(plan);
  }
  return { arrows, swayPh: [draw(s, 0, 60, 65536), draw(s, 0, 61, 65536)] };
}

/** The boss's centre offset (1/256 cm across, up) for an arrow at a round tick. */
export function fpBossAt(plan: FpArrowPlan, tick: number): { x: number; y: number } {
  const x = plan.slide ? Math.floor(((plan.slideBy ?? FP_SLIDE) * P * isin(Math.floor((tick * 65536) / plan.slide) + plan.slidePh)) / 16384) : 0;
  const y = plan.bob ? Math.floor((FP_BOB * P * isin(Math.floor((tick * 65536) / plan.bob) + plan.bobPh)) / 16384) : 0;
  return { x, y };
}

/** The gust push at a round tick (1/256 cm a tick², signed; 0 outside a gust window). bullRev 11: only in the level's gust sets. */
export function fpGustAt(seed: number, level: FpLevel, tick: number, rev: number = BULLSEYE_REV_COMEBACK, arrow = 0): number {
  const L = fpLevelSettings(level, rev);
  if (!L.gusts || (L.gustSets && !L.gustSets.includes(Math.floor(arrow / FP_PER_END) + 1))) return 0;
  const g = Math.floor(tick / FP_GUST_EVERY);
  const start = g * FP_GUST_EVERY + 20 + draw(seed >>> 0, g, 70, FP_GUST_EVERY - FP_GUST_LEN - 20);
  if (tick < start || tick >= start + FP_GUST_LEN) return 0;
  const mag = FP_GUST_MIN + draw(seed >>> 0, g, 71, FP_GUST_MAX - FP_GUST_MIN + 1);
  return draw(seed >>> 0, g, 72, 2) ? mag : -mag;
}

/** bullRev 12's gust at a round tick: its lean on the sight now (1/256 cm, signed) and what the flags show (steps, signed: from its warning to its end). */
export function fpGust12(seed: number, level: FpLevel, tick: number, arrow: number, rev: number = BULLSEYE_REV_TRUE): { lean: number; flag: number } {
  const L = fpLevelSettings(level, rev);
  if (!L.gusts || !L.gustSets!.includes(Math.floor(arrow / FP_PER_END) + 1)) return { lean: 0, flag: 0 };
  const g = Math.floor(tick / FP_GUST_EVERY);
  const from = g * FP_GUST_EVERY + FP12_GUST_WARN + draw(seed >>> 0, g, 70, FP_GUST_EVERY - FP12_GUST_LEN - FP12_GUST_WARN);
  const t = tick - from;
  if (t < -FP12_GUST_WARN || t >= FP12_GUST_LEN) return { lean: 0, flag: 0 };
  const mag = (FP_GUST_MIN + draw(seed >>> 0, g, 71, FP_GUST_MAX - FP_GUST_MIN + 1)) * (draw(seed >>> 0, g, 72, 2) ? 1 : -1);
  return { lean: t <= 0 ? 0 : Math.floor((mag * 2 * P * isin(Math.floor((t * 32768) / FP12_GUST_LEN)) * (L.gustPct ?? 100)) / 1638400), flag: mag };
}

/* =============================== State ================================== */

export interface FpArrow {
  /** Ring 0…10; 1 an X. */
  ring: number;
  x10: number;
  /** A hoop stood on this arrow; the arrow went through it (and landed on the face). */
  hoopOn: number;
  hoop: number;
  /** Where it met the face (1/256 cm from the centre, across and up), and the draw it flew on. */
  lx: number;
  ly: number;
  drawV: number;
  /** 1 if a gust pushed it in flight. */
  gust: number;
}

export interface FpFlight {
  /** The release tick, the flight's length, the range. */
  t0: number;
  T: number;
  d: number;
  /** The sight at release (1/256 cm across and up, from the face centre at rest) and the draw's drop. */
  sx: number;
  sy: number;
  dropErr: number;
  drawV: number;
  /** The wind's drift so far and its pace (1/256 cm). */
  dx: number;
  vx: number;
  /** Through the hoop (−1 not yet decided). */
  hoop: number;
  gust: number;
}

export const FP_READY = 0;
export const FP_DRAW = 1;
export const FP_FLY = 2;
export const FP_SHOW = 3;
export const FP_DONE = 4;

export interface FpState {
  tick: number;
  rng: number;
  fp: number;
  rev: number;
  level: number;
  acted: number;
  setup: FpSetup;
  arrowIndex: number;
  phase: number;
  phaseTick: number;
  /** What the finger holds: the draw and the aim (quarter cm), the tick it last moved. */
  drawV: number;
  aimX: number;
  aimY: number;
  stillSince: number;
  /** Breath ticks used on this arrow; 1 while the breath runs. */
  breathUsed: number;
  breath: number;
  /** bullRev 11: ticks held at full draw since the breath ran out. */
  over?: number;
  /** bullRev 12: how steady the hand is (0 to the level's `steady`), and a press made before the next arrow is nocked, with its aim. */
  steady?: number;
  held?: number;
  nextX?: number;
  nextY?: number;
  flight: FpFlight | null;
  arrows: FpArrow[];
  total: number;
  /** 1 the twelve are shot, 2 time ran out. */
  ended: number;
  endedTick: number;
}

export function fpLevelOf(level: string | null | undefined): FpLevel {
  return level === "easy" || level === "hard" || level === "expert" ? level : "normal";
}

export function fpInit(seed: number, level: FpLevel = "normal", rev: number = BULLSEYE_REV_COMEBACK): FpState {
  const setup = fpSetup(seed, level, rev);
  const start = setup.arrows[0]!.start;
  return {
    tick: 0,
    rng: seed >>> 0,
    fp: FP_MARK,
    rev,
    level: FP_LEVEL_INDEX[level],
    acted: 0,
    setup,
    arrowIndex: 0,
    phase: FP_READY,
    phaseTick: 0,
    drawV: 0,
    aimX: start?.x ?? 0,
    aimY: start?.y ?? 0,
    stillSince: 0,
    breathUsed: 0,
    breath: 0,
    ...(rev >= BULLSEYE_REV_SETS ? { over: 0 } : {}),
    ...(rev >= BULLSEYE_REV_TRUE ? { steady: 0, held: 0, nextX: 0, nextY: 0 } : {}),
    flight: null,
    arrows: [],
    total: 0,
    ended: 0,
    endedTick: 0,
  };
}

export const fpLevelName = (s: Pick<FpState, "level">): FpLevel => FP_LEVEL_NAMES[s.level] ?? "normal";

/** A state's level settings on its own stamp. */
export const fpSettings = (s: Pick<FpState, "level" | "rev">) => fpLevelSettings(fpLevelName(s), s.rev);

type SwayState = Pick<FpState, "drawV" | "breath" | "breathUsed" | "level" | "rev" | "over" | "steady">;

/** The sway's size now (1/256 cm): with the draw, a third while the breath runs, half again once it is spent. */
export function fpSwayAmp(s: SwayState): number {
  const L = fpSettings(s);
  if (s.rev >= BULLSEYE_REV_TRUE) {
    const open = L.sway * P;
    const shut = Math.floor((L.hold! * P) / 10);
    if (s.breathUsed >= L.breath) return shut + Math.floor(((Math.floor((open * 3) / 2) - shut) * Math.min(s.over ?? 0, FP12_OVERHOLD_TICKS)) / FP12_OVERHOLD_TICKS);
    return open - Math.floor(((open - shut) * (s.steady ?? 0)) / L.steady!);
  }
  let a = FP_SWAY_MIN * P + Math.floor(((L.sway - FP_SWAY_MIN) * P * clampInt(s.drawV, 0, FP_DRAW_MAX)) / FP_DRAW_MAX);
  if (s.breath === 1) a = Math.floor(a / 3);
  else if (s.breathUsed >= L.breath) a = Math.floor((a * 3 * (FP11_OVERHOLD_TICKS + Math.min(s.over ?? 0, FP11_OVERHOLD_TICKS))) / (2 * FP11_OVERHOLD_TICKS));
  return a;
}

/** The sway's offset now (1/256 cm across, up). */
export function fpSway(s: SwayState & Pick<FpState, "setup" | "tick">): { x: number; y: number } {
  const a = fpSwayAmp(s);
  const x = Math.floor((a * isin(s.tick * FP_SWAY_FX + s.setup.swayPh[0])) / 16384);
  let y = Math.floor((a * isin(s.tick * FP_SWAY_FY + s.setup.swayPh[1])) / 16384);
  if (fpSettings(s).heartbeat && s.tick % FP_BEAT_EVERY < FP_BEAT_LEN) y += FP_BEAT * P;
  return { x, y };
}

/** bullRev 12: how far the wind leans the sight now (1/256 cm): the arrow's own wind, wandering slowly, and a gust. */
export function fpLean(s: Pick<FpState, "setup" | "arrowIndex" | "tick" | "rng" | "level" | "rev">): number {
  const step = Math.floor((FP12_LEAN * (fpSettings(s).leanPct ?? 100)) / 100);
  const wind = s.setup.arrows[Math.min(s.arrowIndex, FP_ARROWS - 1)]!.wind;
  const swing = isin(Math.floor((s.tick * 65536) / FP12_WANDER_TICKS) + s.setup.swayPh[1]);
  return wind * step + Math.floor((wind * step * swing) / 32768) + fpGust12(s.rng, fpLevelName(s), s.tick, s.arrowIndex, s.rev).lean;
}

/** bullRev 12's flight (ticks) over a range. */
export const fpFlight12 = (d: number): number => (d > FP_D ? FP12_FLIGHT[1] : FP12_FLIGHT[0]);

/**
 * bullRev 12: the sight as it is drawn (display only; 1/256 cm across and up from the face centre at rest). The dot (x, y)
 * lies on the boss as it stands now at the very point the arrow would strike it if loosed now: the boss's own travel during
 * the flight is taken off, so what is under the dot is what is hit. The ring (cx, cy, r) holds all of the wobble.
 */
export function fpReticle(s: FpState): { x: number; y: number; cx: number; cy: number; r: number; steady: boolean; spent: boolean } {
  const plan = s.setup.arrows[Math.min(s.arrowIndex, FP_ARROWS - 1)]!;
  const at = fpSight(s);
  const w = fpSway(s);
  const now = fpBossAt(plan, s.tick);
  const then = fpBossAt(plan, s.tick + fpFlight12(plan.d));
  const x = at.x - (then.x - now.x);
  const y = at.y - (then.y - now.y);
  const L = fpSettings(s);
  const spent = s.breathUsed >= L.breath;
  return { x, y, cx: x - w.x, cy: y - w.y, r: Math.floor((fpSwayAmp(s) * 181) / 128), steady: !spent && (s.steady ?? 0) >= L.steady!, spent };
}

/** The sight now (1/256 cm across and up from the face centre at rest): the aim plus the sway (and, on bullRev 12, the wind's lean). */
export function fpSight(s: FpState): { x: number; y: number } {
  const w = fpSway(s);
  if (s.rev >= BULLSEYE_REV_TRUE) return { x: s.aimX * 64 + w.x + fpLean(s), y: s.aimY * 64 + w.y };
  return { x: s.aimX * 64 + w.x, y: s.aimY * 64 + w.y };
}

/** The arrow's point at tick t of a flight (1/256 cm: across, height above the ground, along the range). */
export function fpFlightPoint(f: Pick<FpFlight, "T" | "d" | "sx" | "sy" | "dropErr">, t: number, dx: number): { x: number; y: number; z: number } {
  const T = f.T;
  return {
    x: Math.floor((f.sx * t) / T) + dx,
    y: FP_EYE * P + Math.floor(((FP_CH * P + f.sy - FP_EYE * P) * t) / T) + fpLift(t, T, f.dropErr),
    z: Math.floor((f.d * P * t) / T),
  };
}

/** The ring a point on the face scores (1/256 cm from the centre) and whether it is an X. */
export function fpRingAt(x: number, y: number): { ring: number; x10: number } {
  const d2 = x * x + y * y;
  for (let k = 1; k <= 10; k++) {
    const r = k * FP_RING * P;
    if (d2 <= r * r) return { ring: 11 - k, x10: d2 <= FP_X_R * P * (FP_X_R * P) ? 1 : 0 };
  }
  return { ring: 0, x10: 0 };
}

function release(s: FpState, drawV: number, aimX: number, aimY: number): FpState {
  const plan = s.setup.arrows[s.arrowIndex]!;
  const sight = fpSight({ ...s, drawV, aimX, aimY });
  const straight = s.rev >= BULLSEYE_REV_TRUE;
  const T = straight ? fpFlight12(plan.d) : fpFlightTicks(drawV, plan.d);
  const flight: FpFlight = { t0: s.tick, T, d: plan.d, sx: sight.x, sy: sight.y, dropErr: straight ? 0 : fpDropErr(drawV), drawV, dx: 0, vx: 0, hoop: -1, gust: 0 };
  return { ...s, phase: FP_FLY, phaseTick: s.tick, flight, drawV, aimX, aimY, breath: 0 };
}

function flyTick(s: FpState): FpState {
  const f = { ...s.flight! };
  const plan = s.setup.arrows[s.arrowIndex]!;
  const t = s.tick - f.t0;
  // The release tick itself: the arrow leaves the bow; it flies from the next.
  if (t <= 0) return s;
  if (s.rev < BULLSEYE_REV_TRUE) {
    const gust = fpGustAt(s.rng, fpLevelName(s), s.tick, s.rev, s.arrowIndex);
    f.vx += plan.wind * FP_WIND_ACC + gust;
    f.dx += f.vx;
    if (gust) f.gust = 1;
  }
  if (plan.hoop && f.hoop < 0 && t >= fpHoopTick(f.T, f.d)) {
    const p = fpFlightPoint(f, t, f.dx);
    const ex = p.x - plan.hoop.x;
    const ey = p.y - FP_CH * P - plan.hoop.y;
    f.hoop = ex * ex + ey * ey <= FP_HOOP_R * P * (FP_HOOP_R * P) ? 1 : 0;
  }
  if (t < f.T) return { ...s, flight: f };
  // At the face: where it meets the boss as it stands now.
  const p = fpFlightPoint(f, f.T, f.dx);
  const boss = fpBossAt(plan, s.tick);
  const lx = p.x - boss.x;
  const ly = p.y - FP_CH * P - boss.y;
  const r = fpRingAt(lx, ly);
  const arrow: FpArrow = { ring: r.ring, x10: r.x10, hoopOn: plan.hoop ? 1 : 0, hoop: plan.hoop && f.hoop === 1 && r.ring > 0 ? 1 : 0, lx, ly, drawV: f.drawV, gust: f.gust };
  return { ...s, flight: f, phase: FP_SHOW, phaseTick: s.tick, arrows: [...s.arrows, arrow], total: s.total + r.ring };
}

/** bullRev 12's finger: a press draws and its drag aims; a lift at full draw (bullRev 13: in the last moments before it too) looses, a lift before it lowers the bow. A press during a flight waits for the next arrow. */
function finger12(s: FpState, input: ArcadeInputEvent | null): FpState {
  const L = fpSettings(s);
  let moved = 0;
  if (input && (input.k === FP_INPUT_HOLD || input.k === FP_INPUT_RELEASE)) {
    const up = input.k === FP_INPUT_RELEASE;
    const aimX = clampInt(input.b, -FP_AIM_MAX, FP_AIM_MAX);
    const aimY = clampInt(input.c, -FP_AIM_MAX, FP_AIM_MAX);
    s = { ...s, acted: 1 };
    if (s.phase === FP_FLY || s.phase === FP_SHOW) return { ...s, held: up ? 0 : 1, nextX: aimX, nextY: aimY };
    if (s.phase === FP_READY && up) return s;
    if (s.phase === FP_READY) s = { ...s, phase: FP_DRAW, phaseTick: s.tick, drawV: 0, breathUsed: 0, breath: 0, steady: 0, over: 0 };
    else if (up && s.drawV < (s.rev >= BULLSEYE_REV_BUILD ? FP13_LOOSE : FP_FULL)) return { ...s, phase: FP_READY, phaseTick: s.tick, drawV: 0, breath: 0, breathUsed: 0, steady: 0, over: 0 };
    else if (up) return release(s, s.drawV, aimX, aimY);
    moved = Math.abs(aimX - s.aimX) + Math.abs(aimY - s.aimY);
    s = { ...s, aimX, aimY, ...(moved ? { stillSince: s.tick } : {}) };
  }
  if (s.phase !== FP_DRAW) return s;
  if (s.drawV < FP_DRAW_MAX) return { ...s, drawV: Math.min(FP_DRAW_MAX, s.drawV + Math.ceil(FP_DRAW_MAX / FP12_DRAW_TICKS)), breath: 0 };
  if (s.breathUsed >= L.breath) return { ...s, breath: 0, over: (s.over ?? 0) + 1 };
  const steady = s.steady ?? 0;
  if (moved > FP12_SLOW) return { ...s, breath: 0, steady: Math.max(0, steady - FP12_UNSTEADY) };
  return steady < L.steady! ? { ...s, breath: 0, steady: steady + 1 } : { ...s, breath: 1, breathUsed: s.breathUsed + 1 };
}

export function fpStep(state: FpState, input: ArcadeInputEvent | null): FpState {
  if (state.ended) return state;
  let s: FpState = { ...state, tick: state.tick + 1 };
  const true12 = s.rev >= BULLSEYE_REV_TRUE;
  if (true12) s = finger12(s, input);
  else if (input && (input.k === FP_INPUT_HOLD || input.k === FP_INPUT_RELEASE)) {
    s.acted = 1;
    const drawV = clampInt(input.a, 0, FP_DRAW_MAX);
    const aimX = clampInt(input.b, -FP_AIM_MAX, FP_AIM_MAX);
    const aimY = clampInt(input.c, -FP_AIM_MAX, FP_AIM_MAX);
    if (s.phase === FP_READY || s.phase === FP_DRAW) {
      if (s.phase === FP_READY) s = { ...s, phase: FP_DRAW, phaseTick: s.tick, breathUsed: 0, breath: 0 };
      // The draw only grows during a pull.
      const grown = Math.max(s.drawV, drawV);
      // A let-go with almost no draw shoots nothing: the arrow stays on the string (the stage sends none under this).
      if (input.k === FP_INPUT_RELEASE && grown < FP_MIN_SHOT) s = { ...s, phase: FP_READY, phaseTick: s.tick, drawV: 0, breath: 0, breathUsed: 0 };
      else if (input.k === FP_INPUT_RELEASE) s = release(s, grown, aimX, aimY);
      else s = { ...s, drawV: grown, aimX, aimY, stillSince: s.tick, breath: 0 };
    }
  }
  if (s.phase === FP_DRAW) {
    if (true12) return clockOut(s);
    const L = fpSettings(s);
    const steady = s.drawV >= FP_FULL && s.tick - s.stillSince >= FP_STILL && s.breathUsed < L.breath;
    s = steady ? { ...s, breath: 1, breathUsed: s.breathUsed + 1 } : { ...s, breath: 0 };
    if (s.rev >= BULLSEYE_REV_SETS) s.over = s.drawV >= FP_FULL && s.breath === 0 && s.breathUsed >= L.breath ? (s.over ?? 0) + 1 : 0;
  } else if (s.phase === FP_FLY && s.flight) {
    s = flyTick(s);
  } else if (s.phase === FP_SHOW && s.tick - s.phaseTick >= FP_SHOW_TICKS) {
    if (s.arrowIndex + 1 >= FP_ARROWS) return { ...s, arrowIndex: FP_ARROWS, phase: FP_DONE, ended: 1, endedTick: s.tick };
    s = { ...s, arrowIndex: s.arrowIndex + 1, phase: FP_READY, phaseTick: s.tick, drawV: 0, aimX: 0, aimY: 0, breath: 0, breathUsed: 0, flight: null };
    if (true12) {
      const start = s.setup.arrows[s.arrowIndex]!.start!;
      s = { ...s, steady: 0, over: 0, held: 0, aimX: s.held ? s.nextX! : start.x, aimY: s.held ? s.nextY! : start.y, ...(s.held ? { phase: FP_DRAW } : {}) };
    }
  }
  return clockOut(s);
}

/** The round's end on the clock. */
function clockOut(state: FpState): FpState {
  let s = state;
  if (!s.ended && s.tick >= FP_RUN_TICKS && s.rev >= BULLSEYE_REV_SETS && s.phase === FP_FLY) {
    // An arrow already loosed is flown out and counts.
    while (s.phase === FP_FLY) s = flyTick({ ...s, tick: s.tick + 1 });
    s = { ...s, tick: FP_RUN_TICKS, phaseTick: FP_RUN_TICKS };
    if (s.arrows.length >= FP_ARROWS) return { ...s, arrowIndex: FP_ARROWS, phase: FP_DONE, ended: 1, endedTick: s.tick };
  }
  if (!s.ended && s.tick >= FP_RUN_TICKS) s = { ...s, phase: FP_DONE, ended: 2, endedTick: s.tick };
  return s;
}

/* =============================== Scoring ================================= */

export const FP_CORE_MAX = 130;
export const FP_CORE_FULL = 108;
export const FP_X_EACH = 3;
export const FP_X_MAX = 30;
export const FP_HOOP_EACH = 5;
export const FP_HOOP_MAX = 25;
export const FP_CALM_EACH = 5;
export const FP_CALM_MAX = 15;
/** A calm end: all three arrows at least this ring (ends 2 to 4). */
export const FP_CALM_RING = 8;

export const FP_STD_SPEC: StdSpec = {
  field: "bullRev",
  rev: BULLSEYE_REV_COMEBACK,
  parts: [
    { key: "core", label: "Arrow total", max: FP_CORE_MAX, of: FP_CORE_FULL, item: "ring point", how: `add up every arrow's rings, all of it at ${FP_CORE_FULL} of the ${FP_ARROWS * 10}` },
    { key: "inner", label: "Inner tens", max: FP_X_MAX, of: FP_X_MAX / FP_X_EACH, item: "X", how: `${FP_X_EACH} for each arrow in the X, the inner ten` },
    { key: "hoops", label: "Hoop shots", max: FP_HOOP_MAX, of: FP_HOOP_MAX / FP_HOOP_EACH, item: "hoop shot", how: `${FP_HOOP_EACH} for each arrow through a gold hoop that lands on the face` },
    { key: "calm", label: "Calm ends", max: FP_CALM_MAX, of: FP_CALM_MAX / FP_CALM_EACH, item: "end", how: `${FP_CALM_EACH} for each of ends 2 to 4 with all three arrows on ${FP_CALM_RING} or better` },
  ],
};

/** bullRev 11: rings × 1.5 (rounded down once, on the arrow total) and 2 an X. */
export const FP11_CORE_MAX = 180;
export const FP11_X_EACH = 2;
export const FP11_X_MAX = 20;
export const FP11_STD_SPEC: StdSpec = {
  field: "bullRev",
  rev: BULLSEYE_REV_SETS,
  parts: [
    { key: "core", label: "Arrow total", max: FP11_CORE_MAX, of: FP_ARROWS * 10, item: "ring point", how: "each arrow scores its ring, 0 to 10; the twelve are added up and count one and a half times" },
    { key: "inner", label: "Inner tens", max: FP11_X_MAX, of: FP11_X_MAX / FP11_X_EACH, item: "X", how: `${FP11_X_EACH} more for each X, the small ring inside the 10` },
  ],
};
/** bullRev 12 scores as bullRev 11. */
export const FP12_STD_SPEC: StdSpec = { ...FP11_STD_SPEC, rev: BULLSEYE_REV_TRUE };
/**
 * bullRev 13: an arrow pays for how near the gold it is. Gold points are its rings above the level's `FP13_FROM` (7 on Easy, 8
 * on Normal and Hard, 9 on Expert), so a 10 pays 3, 2 or 1; the twelve fill 140 on a straight line, and an X adds 5.
 */
export const FP13_CORE_MAX = 140;
export const FP13_X_EACH = 5;
export const FP13_X_MAX = 60;
export const FP13_FROM: Readonly<Record<FpLevel, number>> = { easy: 7, normal: 8, hard: 8, expert: 9 };
/** The gold points of an arrow's ring at a level, and the most twelve arrows can make. */
export const fp13Gold = (level: FpLevel, ring: number): number => Math.max(0, ring - FP13_FROM[level]);
export const fp13Full = (level: FpLevel): number => FP_ARROWS * (10 - FP13_FROM[level]);
export const FP13_STD_SPEC: StdSpec = {
  field: "bullRev",
  rev: BULLSEYE_REV_BUILD,
  parts: [
    { key: "core", label: "Arrow total", max: FP13_CORE_MAX, of: FP_ARROWS * 2, item: "gold point", how: "gold points: a 10 is worth twice a 9 and the outer rings nothing (Easy pays the 8 too, Expert only the 10); every arrow in the 10 for all of it" },
    { key: "inner", label: "Inner tens", max: FP13_X_MAX, of: FP_ARROWS, item: "X", how: `${FP13_X_EACH} more for each X, the small ring inside the 10` },
  ],
};
export const FP13_BAND_CURVE = bandCurve([0, FP_ARROWS * 2], [0, FP13_CORE_MAX]);
export const FP11_BAND_CURVE = bandCurve([0, FP_ARROWS * 10], [0, FP11_CORE_MAX]);

/** One set of three: its rings out of 30, its X count and its grouping (cm between its two furthest arrows; null until all three are on the face). */
export interface FpSet {
  arrows: FpArrow[];
  rings: number;
  xs: number;
  group: number | null;
}
export function fpSets(s: Pick<FpState, "arrows">): FpSet[] {
  const out: FpSet[] = [];
  for (let i = 0; i < s.arrows.length; i += FP_PER_END) {
    const arrows = s.arrows.slice(i, i + FP_PER_END);
    let far = 0;
    for (const a of arrows) for (const b of arrows) far = Math.max(far, (a.lx - b.lx) ** 2 + (a.ly - b.ly) ** 2);
    out.push({
      arrows,
      rings: arrows.reduce((n, a) => n + a.ring, 0),
      xs: arrows.reduce((n, a) => n + a.x10, 0),
      group: arrows.length === FP_PER_END && arrows.every((a) => a.ring > 0) ? Math.round(Math.sqrt(far) / P) : null,
    });
  }
  return out;
}

export const FP_BAND_CURVE = bandCurve([0, FP_CORE_FULL], [0, FP_CORE_MAX]);

export function fpTotals(s: Pick<FpState, "arrows">): { total: number; xs: number; hoops: number; calm: number; arrows: number } {
  let total = 0;
  let xs = 0;
  let hoops = 0;
  for (const a of s.arrows) {
    total += a.ring;
    xs += a.x10;
    hoops += a.hoop;
  }
  let calm = 0;
  for (let end = 1; end < FP_ARROWS / FP_PER_END; end++) {
    const three = s.arrows.slice(end * FP_PER_END, end * FP_PER_END + FP_PER_END);
    if (three.length === FP_PER_END && three.every((a) => a.ring >= FP_CALM_RING)) calm++;
  }
  return { total, xs, hoops, calm, arrows: s.arrows.length };
}

export function fpStdParts(state: FpState): StdPart[] {
  const t = fpTotals(state);
  if (state.rev >= BULLSEYE_REV_BUILD) {
    const level = fpLevelName(state);
    const got = state.arrows.reduce((n, a) => n + fp13Gold(level, a.ring), 0);
    return [
      stdPart(FP13_STD_SPEC, "core", stdLine(FP13_CORE_MAX, got, fp13Full(level)), `${got} of ${fp13Full(level)} gold points`),
      stdPart(FP13_STD_SPEC, "inner", stdEach(t.xs, FP13_X_EACH, FP13_X_MAX), `${t.xs} X${t.xs === 1 ? "" : "s"}`),
    ];
  }
  if (state.rev >= BULLSEYE_REV_SETS) {
    return [
      stdPart(FP11_STD_SPEC, "core", stdLine(FP11_CORE_MAX, t.total, FP_ARROWS * 10), `${t.total} of ${FP_ARROWS * 10} ring points`),
      stdPart(FP11_STD_SPEC, "inner", stdEach(t.xs, FP11_X_EACH, FP11_X_MAX), `${t.xs} X${t.xs === 1 ? "" : "s"}`),
    ];
  }
  return [
    stdPart(FP_STD_SPEC, "core", stdLine(FP_CORE_MAX, t.total, FP_CORE_FULL), `${t.total} ring points`),
    stdPart(FP_STD_SPEC, "inner", stdEach(t.xs, FP_X_EACH, FP_X_MAX), `${t.xs} X${t.xs === 1 ? "" : "s"}`),
    stdPart(FP_STD_SPEC, "hoops", stdEach(t.hoops, FP_HOOP_EACH, FP_HOOP_MAX), `${t.hoops} hoop shot${t.hoops === 1 ? "" : "s"}`),
    stdPart(FP_STD_SPEC, "calm", stdEach(t.calm, FP_CALM_EACH, FP_CALM_MAX), `${t.calm} calm end${t.calm === 1 ? "" : "s"}`),
  ];
}

export function fpScore(state: FpState): number {
  return stdScore(fpStdParts(state), Boolean(state.acted));
}

export function fpBandParts(state: FpState): BandParts {
  const parts = fpStdParts(state);
  const core = parts[0]!.points;
  const t = fpTotals(state);
  return { units: t.total, points: core, bonus: stdSum(parts) - core, penalty: 0, finished: t.arrows >= FP_ARROWS, text: parts[0]!.detail };
}

export const FP_CHECKPOINT_INTERVAL = 300;

export interface FpCheckpoint {
  tick: number;
  checksum: number;
}

/** The checkpoint's ints for a bullRev 10 state. */
export function fpCheckpointInts(s: FpState): number[] {
  const t = fpTotals(s);
  const ints = [s.tick, s.arrowIndex, s.phase, s.drawV, s.aimX, s.aimY, s.breathUsed, t.total, t.xs, t.hoops, s.flight?.dx ?? 0];
  return s.rev >= BULLSEYE_REV_TRUE ? [...ints, s.steady ?? 0, s.held ?? 0] : ints;
}

export function fpCheckpoint(s: FpState): FpCheckpoint {
  return { tick: s.tick, checksum: hashInts(fpCheckpointInts(s)) };
}

const games = new Map<string, ArcadeGame<FpState, ArcadeInputEvent | null>>();

/** Flightpath bullRev 10's game at a level (the deal's; rounds without one are Normal). */
export function flightGame(level: FpLevel = "normal", rev: number = BULLSEYE_REV_COMEBACK): ArcadeGame<FpState, ArcadeInputEvent | null> {
  const at = rev >= BULLSEYE_REV_BUILD ? BULLSEYE_REV_BUILD : rev >= BULLSEYE_REV_TRUE ? BULLSEYE_REV_TRUE : rev >= BULLSEYE_REV_SETS ? BULLSEYE_REV_SETS : BULLSEYE_REV_COMEBACK;
  const key = `${level}:${at}`;
  let g = games.get(key);
  if (!g) {
    g = {
      key: "bullseye",
      runTicks: FP_RUN_TICKS,
      init: (seed: number) => fpInit(seed, level, at),
      step: (s, input) => fpStep(s, input),
      isOver: (s) => s.ended !== 0,
      score: (s) => fpScore(s),
      draw: () => {},
      inputRanges: FP_INPUT_RANGES,
    };
    games.set(key, g);
  }
  return g;
}

/** The flight a release now would take, with no gust (display only: Easy's guide and the hoop's "on line"). */
export function fpPreview(s: FpState): { x: number; y: number; z: number }[] {
  const plan = s.setup.arrows[Math.min(s.arrowIndex, FP_ARROWS - 1)]!;
  const sight = fpSight(s);
  const T = fpFlightTicks(s.drawV, plan.d);
  const f = { T, d: plan.d, sx: sight.x, sy: sight.y, dropErr: fpDropErr(s.drawV) };
  const out: { x: number; y: number; z: number }[] = [];
  for (let t = 1; t <= T; t++) out.push(fpFlightPoint(f, t, calmDrift(plan.wind, t)));
  return out;
}
