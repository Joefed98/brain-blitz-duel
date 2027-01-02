/**
 * Racing (`racing`, racingRev 1, 30 Oct 2026; docs/arcade-standard/racing.md): a 90-second, two-lap race on a seeded
 * circuit, driven with a one-thumb joystick, seen from a chase camera (racing.renderer.ts draws it pseudo-3D).
 *
 * The sim is deterministic and integer only (rules in src/lib/arcade/AGENTS.md):
 *  - the circuit is built at init from the seed (racingTrack): RACING_LAP_SEGS segments a lap, each with an integer
 *    curvature (positive = a right-hander) and a display-only elevation; straights, sweepers, corners, a chicane and
 *    two hairpins; the lap split into 4 sectors, so the race has 8 sector passes;
 *  - the car has a speed `v` along the track (1/4096 of a segment a tick) and a lateral position `x` (±65536 = the
 *    tarmac's edge, positive = right);
 *  - input is the k = 7 joystick: `a` steer −100…100 (right positive), `b` throttle (+) / brake (−) −100…100, held
 *    until the next event; a release sends (0, 0), which coasts;
 *  - steering moves the car sideways in proportion to speed; a curve pushes it outwards in proportion to speed² ×
 *    curvature, so the tight corners need braking; the kerb is track; past it (the car's outer wheel on the grass or
 *    gravel) the car slows hard; the tyre wall beyond stops it sideways and costs speed. Grass and walls cost time only.
 *
 * Score (the arcade scoring standard, 200): distance 140 on a straight line (full at two complete laps), clean
 * sectors 30 (floor(30 × clean ÷ 8), a sector clean when driven through with no grass or wall contact), finish 10
 * and speed 20 (only on a finish: full at RACING_PAR_TICKS, 0 at the buzzer). No input 0, any played run 1+.
 */
import {
  ARCADE_INPUT_BUTTON,
  ARCADE_INPUT_DRAG,
  clampInt,
  inputRange,
  rngBelow,
  TICKS_PER_SECOND,
  type ArcadeGame,
  type ArcadeInputEvent,
  type CanvasSize,
  type InputRange,
} from "./engine";
import { stdBandParts, stdLine, stdPart, stdScore, stdSpeed, stdSum, type StdPart, type StdSpec } from "./arcadeStandard";
import { bandCurve, type BandParts } from "./scoreBands";

/* ================================ Constants ================================ */

export const RACING_REV_STD = 1;
/** racingRev 2 (31 Oct 2026, Apex): the F1 lights start, the softer joystick (dead zone, expo, smoothing). */
export const RACING_REV_2 = 2;
/**
 * racingRev 3 (3 Nov 2026, Apex's cornering): a softer gravel penalty (the car keeps about two thirds of its speed and
 * recovers it faster once back on the tarmac), advisory corner speed signs (display, from racingCornerAdvice), and the
 * score re-fitted: the core is the race's pace (average speed), clean sectors on top.
 */
export const RACING_REV_3 = 3;
/**
 * racingRev 4 (the Sports overhaul, 15 Nov 2026): racingRev 3's car, gravel and start on three fixed named circuits
 * (racingCircuitOf), the pace part measured against each circuit's own par pace (RACING_V4_PACE).
 */
export const RACING_REV_4 = 4;
/** The revision rooms and practice deal. */
/**
 * racingRev 5 (D6, 23 Nov 2026, Joe's Decision 1 A: a Normal scoring stamp moving only the parts the realistic elite
 * can't fill): racingRev 4's circuits, car and play exactly; the pace part full at RACING_V5_PACE (each circuit's par
 * less what the realistic elite gives away, about 11 km/h: the skill-band elite under HUMAN_LIMITS runs a median 2,114,
 * 2,273 and 1,891 tenths), nothing 69.5 km/h below it as on rev 4; Clean sectors full at RACING_V5_CLEAN_FULL of the 8
 * (the elite keeps a median 4 clean). Measured on 96 room deals: the elite at 200 0 % → 40 %, the average 90 → 130.
 * Level deals on rev 5 carry their own figures in racingLevel (pace, spread, cleanFull).
 */
export const RACING_REV_5 = 5;
/**
 * racingRev 6 (22 Dec 2026, the agreed gameplay decisions; docs/gameplay/games/racing.md): a race against the clock on the
 * same three circuits, scored on progress and the finish time alone, with one push-to-pass a race on the pit straight and
 * an alternative lane on each circuit (RACING_V6_TRIAL). Sector times are feedback only.
 */
export const RACING_REV_6 = 6;
/**
 * racingRev 7 (2 Jan 2027, the race rule: docs/arcade-standard/racing.md "racingRev 7"): racingRev 6's race with clean exits
 * (a corner carried near its sign's speed, wheels on the road, gives a surge out of it), each circuit's road shortened to one
 * length of race, and the finish judged against a proved best run.
 */
export const RACING_REV_7 = 7;
export const RACING_REV_DEALT = RACING_REV_7;
export const RACING_V5_CLEAN_FULL = 4;
/** The race itself: 90 s (on racingRev 2 from lights out). */
export const RACING_RUN_SECONDS = 90;
export const RACING_RUN_TICKS = RACING_RUN_SECONDS * TICKS_PER_SECOND;

/**
 * racingRev 2's start lights: the car waits on its grid spot; light k (1…5) comes on at RACING_V2_LIGHT0 + (k − 1) ×
 * RACING_V2_LIGHT_GAP, all five go out at RACING_V2_GO and the race clock starts. Until then the car cannot move.
 */
export const RACING_V2_LIGHTS = 5;
export const RACING_V2_LIGHT0 = 30;
export const RACING_V2_LIGHT_GAP = TICKS_PER_SECOND;
export const RACING_V2_GO = RACING_V2_LIGHT0 + RACING_V2_LIGHTS * RACING_V2_LIGHT_GAP;
/** racingRev 2's whole run: the lights, then the 90-second race. */
export const RACING_V2_RUN_TICKS = RACING_V2_GO + RACING_RUN_TICKS;

/** The tick the race clock starts on (0 on racingRev 1; lights out on 2). */
export function racingGoTick(rev: number): number {
  return rev >= RACING_REV_2 ? RACING_V2_GO : 0;
}
/** How many start lights are lit at a tick (racingRev 2; 0 before the first and from lights out). */
export function racingLightsOn(rev: number, tick: number): number {
  if (rev < RACING_REV_2 || tick >= RACING_V2_GO || tick < RACING_V2_LIGHT0) return 0;
  return Math.min(RACING_V2_LIGHTS, Math.floor((tick - RACING_V2_LIGHT0) / RACING_V2_LIGHT_GAP) + 1);
}
/** The race clock (ticks since the start; 0 during racingRev 2's lights). */
export function racingRaceTicks(state: Pick<RacingState, "rev" | "tick">): number {
  return Math.max(0, state.tick - racingGoTick(state.rev));
}

export const RACING_WORLD_W = 390;
/** 390 × 727 since 31 Oct 2026 (display only, every revision): the arena box's aspect at 414 × 896, so no strip below. */
export const RACING_WORLD_H = 727;
export const RACING_BG = "#1A1418";

/** The joystick: a = steer, b = throttle (+) / brake (−). */
export const RACING_INPUT_STICK = ARCADE_INPUT_DRAG;
export const RACING_STICK_MAX = 100;
export const RACING_INPUT_RANGES: readonly InputRange[] = [
  inputRange(RACING_INPUT_STICK, [-RACING_STICK_MAX, RACING_STICK_MAX], [-RACING_STICK_MAX, RACING_STICK_MAX]),
];
/** racingRev 6's push-to-pass: a tap of its button (`a` 1), its own event beside the stick's. */
export const RACING_INPUT_PUSH = ARCADE_INPUT_BUTTON;
export const RACING_V6_INPUT_RANGES: readonly InputRange[] = [...RACING_INPUT_RANGES, inputRange(RACING_INPUT_PUSH, [1, 1])];

/** One track segment, in distance units (the ghosts' `s` unit: 4096 a segment). */
export const RACING_SEG = 4096;
/** Segments in a lap (every circuit is exactly this long). */
export const RACING_LAP_SEGS = 1290;
export const RACING_LAP = RACING_LAP_SEGS * RACING_SEG;
export const RACING_LAPS = 2;
export const RACING_TOTAL = RACING_LAP * RACING_LAPS;
export const RACING_SECTORS_PER_LAP = 4;
export const RACING_SECTORS = RACING_SECTORS_PER_LAP * RACING_LAPS;
export const RACING_SECTOR_LEN = RACING_TOTAL / RACING_SECTORS;

/** Lateral units: the tarmac's half width; the kerb runs to RACING_KERB_X; the tyre wall's face is at RACING_WALL_X. */
export const RACING_ROAD_X = 65536;
export const RACING_KERB_X = 73728;
export const RACING_WALL_X = 131072;
/** The car's half width (lateral units): it is off track once its outer wheel passes the kerb. */
export const RACING_CAR_HALF = 16384;
/** The car's centre may be this far out before a wheel is on the grass / the car touches the wall. */
export const RACING_CLEAN_X = RACING_KERB_X - RACING_CAR_HALF;
export const RACING_WALL_LIMIT = RACING_WALL_X - RACING_CAR_HALF;

/** Top speed (distance units a tick: 0.75 of a segment) and how the HUD reads it. */
export const RACING_VMAX = 3072;
export const RACING_KMH_AT_VMAX = 300;
/** Throttle: speed gained per tick at full throttle from rest (falls linearly to 0 at top speed). */
export const RACING_ACCEL = 18;
/** Full brake: speed lost a tick. */
export const RACING_BRAKE = 42;
/** Coasting drag a tick. */
export const RACING_COAST = 5;
/** Off track: speeds above this fall hard (1/RACING_OFF_DIV a tick, at least RACING_OFF_MIN). */
export const RACING_OFF_CAP = 1075;
export const RACING_OFF_DIV = 22;
export const RACING_OFF_MIN = 18;
/** Steering: lateral units a tick at full lock and top speed (proportional to speed). */
export const RACING_STEER_K = 3000;
/** A curve of curvature c balances full lock at speed RACING_C_BAL × VMAX ÷ c. */
export const RACING_C_BAL = 4;
/** Past that speed the tyres let go: the car also slides outwards by RACING_SLIDE_K × the excess a tick. */
export const RACING_SLIDE_K = 6;

/**
 * racingRev 2's steering (the joystick less sensitive): the stick's steer `a` goes through a dead zone of
 * RACING_V2_DEAD, then an expo curve (half the gain at mid-stick, the same full lock), and the front wheels turn
 * towards that at most RACING_V2_WHEEL_RATE a tick (smoothing: centre to full lock in about 0.2 s). Throttle and
 * brake are unchanged.
 */
export const RACING_V2_DEAD = 10;
export const RACING_V2_WHEEL_RATE = 8;

/**
 * racingRev 3's gravel: on leaving the tarmac the car's speed is noted (`offFrom`) and it slows at the same rate as
 * before, but only to RACING_V3_OFF_KEEP % of that speed (never lower than racingRev 1's cap would leave it); back on
 * the tarmac the throttle pulls RACING_V3_RECOVER_MUL times harder until that speed is regained (`rec`).
 */
export const RACING_V3_OFF_KEEP = 65;
export const RACING_V3_RECOVER_MUL = 2;

/**
 * Apex's difficulty levels (racingRev 4, stage 3, 16 Nov 2026; docs/arcade-standard/racing.md "Levels"): a level's play
 * settings, stamped on the dealt puzzle (`racingLevel`) and carried in the sim's state (`lv`), so a replay never reads
 * the level registry. Normal has none: its state and checksum are racingRev 4's exactly.
 *  - keep: the gravel floor's share of the speed the car left the tarmac at (Normal RACING_V3_OFF_KEEP, 65).
 *  - road / kerb / wall: the tarmac's half width, the kerb's edge and the tyre wall's face (lateral units; Normal
 *    RACING_ROAD_X, RACING_KERB_X, RACING_WALL_X). Only the kerb and the wall are play; the road is drawn.
 *  - tight: added to every hairpin's peak curvature (0 keeps the circuit's own corners).
 *  - tightBy: per circuit, in place of `tight` (Joe, 16 Nov 2026: Expert keeps Ridge Loop's own hairpins, so a strong
 *    driver can finish it; absent: `tight` on every circuit).
 *  - aids: display only: 2 corner signs, braking boards and braking points on the road; 1 signs and boards (Normal's);
 *    0 the signs alone, no boards and no racing line or skid marks.
 *  - pace: the full pace per circuit (tenths of a km/h; absent: RACING_V4_PACE's).
 *  - spread: how far below the full pace the pace part reaches nothing (tenths of a km/h; absent: RACING_V4_PACE's
 *    695). A narrower spread makes every km/h short of the par pace cost more (the step up for strong drivers).
 */
export interface RacingLevelSettings {
  keep: number;
  road: number;
  kerb: number;
  wall: number;
  tight: number;
  tightBy?: readonly number[];
  aids: number;
  pace?: readonly number[];
  spread?: number;
  /** D6's levels (racingRev 5): the clean sectors that fill the part (absent: RACING_V5_CLEAN_FULL; rev 4: all 8). */
  cleanFull?: number;
  /** racingRev 6's levels: the race time (tenths of a second) that fills the time part, per circuit, and the lanes' mouth (segments). */
  time?: readonly number[];
  mouth?: number;
  /** racingRev 7's levels: which of RACING_V7_LEVELS the race runs on. */
  name?: "easy" | "hard" | "expert";
}

/** The hairpins' extra peak a level gives a circuit: its `tightBy` entry, else `tight` (0 with no level). */
export function racingTightFor(lv: Pick<RacingLevelSettings, "tight" | "tightBy"> | null | undefined, circuit: number): number {
  return lv ? (lv.tightBy?.[circuit] ?? lv.tight) : 0;
}

/** The car-centre limits of a state: the clean edge (a wheel past the kerb) and the wall stop. */
export function racingCleanX(state: { lv?: RacingLevelSettings }): number {
  return state.lv ? state.lv.kerb - RACING_CAR_HALF : RACING_CLEAN_X;
}
export function racingWallLimit(state: { lv?: RacingLevelSettings }): number {
  return state.lv ? state.lv.wall - RACING_CAR_HALF : RACING_WALL_LIMIT;
}

/** racingRev 2: the steer the wheels head for from a stick value (dead zone, then expo; integer, odd-symmetric). */
export function racingV2SteerTarget(a: number): number {
  const m = Math.abs(a);
  if (m <= RACING_V2_DEAD) return 0;
  const u = Math.trunc(((Math.min(RACING_STICK_MAX, m) - RACING_V2_DEAD) * 100) / (RACING_STICK_MAX - RACING_V2_DEAD));
  const t = Math.trunc((u * u + 100 * u) / 200);
  return a < 0 ? -t : t;
}

/* ================================ The track ================================ */

export const RACING_SEC_STRAIGHT = 0;
export const RACING_SEC_SWEEPER = 1;
export const RACING_SEC_CORNER = 2;
export const RACING_SEC_HAIRPIN = 3;
export const RACING_SEC_CHICANE = 4;

/** One section of the lap, for the renderer's furniture (braking boards, gravel, skid marks) and the bots. */
export interface RacingSection {
  kind: number;
  /** First segment and length in segments. */
  start: number;
  len: number;
  /** +1 a right-hander, −1 a left-hander (the chicane's first turn), 0 a straight. */
  dir: number;
  /** Peak curvature (absolute). */
  peak: number;
}

export interface RacingTrack {
  seed: number;
  /** Curvature per segment (integer, positive = right). */
  curve: Int8Array;
  /** Elevation per segment, display units (renderer only). */
  hill: Int16Array;
  sections: RacingSection[];
  /** The corner sections (corners, hairpins, chicanes) in lap order: braking boards and gravel traps. */
  corners: RacingSection[];
}

const CURVE_EASE = 6;

function makeDraw(seed: number) {
  let rng = (seed ^ 0x5a17_c0de) | 0;
  return (bound: number) => {
    const r = rngBelow(rng, bound);
    rng = r.state;
    return r.value;
  };
}

/** Builds a seed's circuit (pure; cached by racingTrack). */
export function buildRacingTrack(seed: number, tight = 0): RacingTrack {
  const draw = makeDraw(seed);
    // The same set every lap (so every circuit takes about as long): two hairpins, a chicane, three corners, two sweepers.
  const kinds: number[] = [RACING_SEC_HAIRPIN, RACING_SEC_HAIRPIN, RACING_SEC_CHICANE, RACING_SEC_CORNER, RACING_SEC_CORNER, RACING_SEC_CORNER, RACING_SEC_SWEEPER, RACING_SEC_SWEEPER];
  // Shuffle (Fisher–Yates on the seeded stream), keeping two hairpins apart.
  for (let i = kinds.length - 1; i > 0; i--) {
    const j = draw(i + 1);
    const t = kinds[i]!;
    kinds[i] = kinds[j]!;
    kinds[j] = t;
  }
  for (let i = 1; i < kinds.length; i++)
    if (kinds[i] === RACING_SEC_HAIRPIN && kinds[i - 1] === RACING_SEC_HAIRPIN) {
      const k = (i + 2) % kinds.length;
      const t = kinds[i]!;
      kinds[i] = kinds[k]!;
      kinds[k] = t;
    }

  const curved: { kind: number; len: number; dir: number; peak: number }[] = kinds.map((kind) => {
    const dir = draw(2) === 0 ? -1 : 1;
    if (kind === RACING_SEC_SWEEPER) return { kind, len: 60 + draw(50), dir, peak: 1 + draw(2) };
    if (kind === RACING_SEC_CORNER) return { kind, len: 34 + draw(22), dir, peak: 4 + draw(3) };
    if (kind === RACING_SEC_HAIRPIN) return { kind, len: 30 + draw(8), dir, peak: 10 + draw(2) };
    return { kind, len: 34 + draw(8), dir, peak: 7 };
  });
  const curvedLen = curved.reduce((a, c) => a + c.len, 0);
  // Straights: one before each curved section and a closing one, each at least its minimum, the rest shared by weight.
  const nStraights = curved.length + 1;
  const minLen = (i: number) => (i === 0 ? 70 : i === nStraights - 1 ? 60 : 34);
  let spare = RACING_LAP_SEGS - curvedLen;
  for (let i = 0; i < nStraights; i++) spare -= minLen(i);
  const weights: number[] = [];
  for (let i = 0; i < nStraights; i++) weights.push(1 + draw(6));
  const wsum = weights.reduce((a, w) => a + w, 0);
  const straightLen: number[] = [];
  let given = 0;
  for (let i = 0; i < nStraights; i++) {
    const extra = i === nStraights - 1 ? spare - given : Math.floor((spare * weights[i]!) / wsum);
    given += extra;
    straightLen.push(minLen(i) + extra);
  }

  return assembleRacingTrack(seed, curved, straightLen, draw, 1200, tight);
}

/** A circuit from its curved sections and straights (one before each curve and a closing one), hills from `draw`. */
function assembleRacingTrack(seed: number, given: readonly { kind: number; len: number; dir: number; peak: number }[], straightLen: readonly number[], draw: (bound: number) => number, hillAmp = 1200, tight = 0): RacingTrack {
  // A level's tighter hairpins (racingLevel.tight): each hairpin's peak raised; nothing drawn from the stream changes.
  const curved = tight ? given.map((c) => (c.kind === RACING_SEC_HAIRPIN ? { ...c, peak: c.peak + tight } : c)) : given;
  const nStraights = straightLen.length;
  const curve = new Int8Array(RACING_LAP_SEGS);
  const sections: RacingSection[] = [];
  let at = 0;
  const ease = (start: number, len: number, value: number) => {
    for (let k = 0; k < len; k++) {
      const inK = Math.min(k + 1, len - k, CURVE_EASE);
      curve[start + k] = Math.trunc((value * inK) / CURVE_EASE);
    }
  };
  for (let i = 0; i < nStraights; i++) {
    sections.push({ kind: RACING_SEC_STRAIGHT, start: at, len: straightLen[i]!, dir: 0, peak: 0 });
    at += straightLen[i]!;
    const c = curved[i];
    if (!c) break;
    if (c.kind === RACING_SEC_CHICANE) {
      const half = c.len >> 1;
      ease(at, half, c.peak * c.dir);
      ease(at + half, c.len - half, -c.peak * c.dir);
    } else ease(at, c.len, c.peak * c.dir);
    sections.push({ kind: c.kind, start: at, len: c.len, dir: c.dir, peak: c.peak });
    at += c.len;
  }

  // Gentle hills (display only): smoothstep between seeded heights every 90–160 segments, level at the start line.
  const hill = new Int16Array(RACING_LAP_SEGS);
  let h0 = 0;
  let p = 0;
  while (p < RACING_LAP_SEGS) {
    let len = 90 + draw(71);
    if (RACING_LAP_SEGS - (p + len) < 90) len = RACING_LAP_SEGS - p;
    const h1 = p + len >= RACING_LAP_SEGS ? 0 : draw(hillAmp * 2) - hillAmp;
    const L3 = len * len * len;
    for (let k = 0; k < len; k++) hill[p + k] = h0 + Math.trunc(((h1 - h0) * (3 * k * k * len - 2 * k * k * k)) / L3);
    h0 = h1;
    p += len;
  }
  return { seed, curve, hill, sections, corners: sections.filter((s) => s.kind >= RACING_SEC_CORNER) };
}

const trackCache = new Map<number, RacingTrack>();
/** A seed's circuit (cached; the same object for the sim, the renderer and the bots). */
export function racingTrack(seed: number): RacingTrack {
  const key = seed | 0;
  let t = trackCache.get(key);
  if (!t) {
    t = buildRacingTrack(key);
    if (trackCache.size > 24) trackCache.clear();
    trackCache.set(key, t);
  }
  return t;
}

/* ================================ racingRev 4's three circuits ================================ */

/**
 * racingRev 4 (the Sports overhaul, 15 Nov 2026): three fixed, named circuits in place of a fresh layout per seed, so
 * players learn them. The seed picks which (racingCircuitOf); everything else about a circuit is fixed, its hills
 * included. A later level changes settings (gravel, run-off, signs), never which circuit a seed deals.
 *  - Sunset Park: racingRev 3's own layout for its first proved seed (two hairpins, a chicane, three corners, two sweepers).
 *  - Harbour Run: fast and flowing: long straights, three sweepers, one hairpin, a chicane, two corners.
 *  - Ridge Loop: technical and hilly: three hairpins, two chicanes, two corners and a closing sweeper.
 */
export interface RacingCircuit {
  id: "sunset" | "harbour" | "ridge";
  name: string;
}
export const RACING_CIRCUITS: readonly RacingCircuit[] = [
  { id: "sunset", name: "Sunset Park" },
  { id: "harbour", name: "Harbour Run" },
  { id: "ridge", name: "Ridge Loop" },
];
/** Sunset Park is racingRev 3's circuit for this seed (the first of its proved deal). */
export const RACING_SUNSET_SEED = 1655421732;

/** The circuit (0, 1 or 2) a racingRev 4 seed races on. */
export function racingCircuitOf(seed: number): number {
  return ((Math.trunc(seed) % RACING_CIRCUITS.length) + RACING_CIRCUITS.length) % RACING_CIRCUITS.length;
}

type Curved = { kind: number; len: number; dir: number; peak: number };
const H = RACING_SEC_HAIRPIN;
const C = RACING_SEC_CORNER;
const K = RACING_SEC_CHICANE;
const W = RACING_SEC_SWEEPER;
const sec = (kind: number, len: number, dir: number, peak: number): Curved => ({ kind, len, dir, peak });

/** The two new circuits' plans: the curved sections in lap order and the straights (one before each, and a closing one). */
const CIRCUIT_PLANS: readonly { curved: readonly Curved[]; straights: readonly number[]; hillSeed: number; hillAmp: number }[] = [
  {
    curved: [sec(W, 100, 1, 2), sec(C, 50, -1, 5), sec(W, 110, -1, 1), sec(K, 40, 1, 7), sec(W, 90, 1, 2), sec(H, 34, -1, 10), sec(C, 46, 1, 4)],
    straights: [140, 90, 120, 80, 110, 90, 100, 90],
    hillSeed: 0x4a7b_0001,
    hillAmp: 700,
  },
  {
    curved: [sec(H, 36, 1, 11), sec(K, 40, -1, 7), sec(H, 32, -1, 10), sec(C, 40, 1, 6), sec(K, 38, 1, 7), sec(H, 34, 1, 11), sec(C, 50, -1, 5), sec(W, 80, -1, 2)],
    straights: [100, 110, 120, 90, 110, 100, 120, 90, 100],
    hillSeed: 0x4a7b_0002,
    hillAmp: 1900,
  },
];

const circuitCache: RacingTrack[] = [];
const tightCache = new Map<string, RacingTrack>();
/**
 * A racingRev 4 circuit by its index (cached, the same object for the sim, the renderer and the bots); `tight` raises
 * every hairpin's peak (a level's tighter hairpins; 0 is the circuit itself).
 */
export function racingCircuit(index: number, tight = 0): RacingTrack {
  if (tight) {
    const key = `${index}:${tight}`;
    let tt = tightCache.get(key);
    if (!tt) {
      tt = index === 0 ? buildRacingTrack(RACING_SUNSET_SEED, tight) : assembleCircuit(index, tight);
      tightCache.set(key, tt);
    }
    return tt;
  }
  let t = circuitCache[index];
  if (!t) {
    t = index === 0 ? buildRacingTrack(RACING_SUNSET_SEED) : assembleCircuit(index, 0);
    circuitCache[index] = t;
  }
  return t;
}

function assembleCircuit(index: number, tight: number): RacingTrack {
  const plan = CIRCUIT_PLANS[index - 1]!;
  return assembleRacingTrack(RACING_SUNSET_SEED + index, plan.curved, plan.straights, makeDraw(plan.hillSeed), plan.hillAmp, tight);
}

/**
 * The circuit a run races on: racingRev 4's named circuit for its seed (a level's tighter hairpins when its settings
 * say so), else the seed's own layout (racingRev 1–3).
 */
export function racingTrackFor(seed: number, rev: number | null | undefined, lv?: RacingLevelSettings | null): RacingTrack {
  return (rev ?? 1) >= RACING_REV_4 ? racingCircuit(racingCircuitOf(seed), racingTightFor(lv, racingCircuitOf(seed))) : racingTrack(seed);
}

/** The circuit of a state (the sim, renderer, sounds and bots all ask this). */
export function racingTrackOf(state: Pick<RacingState, "seed" | "rev"> & { lv?: RacingLevelSettings }): RacingTrack {
  return racingTrackFor(state.seed, state.rev, state.lv);
}

/** The seeded plan (the brief's `pSeedPlan`): the circuit itself. */
export const racingSeedPlan = racingTrack;

/** The segment (0 … LAP_SEGS − 1) a race distance falls on. */
export function racingSegAt(s: number): number {
  const lapS = ((s % RACING_LAP) + RACING_LAP) % RACING_LAP;
  return Math.floor(lapS / RACING_SEG);
}

/** The highest speed a curvature allows at full lock (the balance point). */
export function racingBalanceSpeed(c: number): number {
  const a = Math.abs(c);
  return a <= 0 ? RACING_VMAX : Math.min(RACING_VMAX, Math.floor((RACING_C_BAL * RACING_VMAX) / a));
}

/* ================================ racingRev 6: the lanes and the push ================================ */

/** One circuit's alternative lane, on the inside of a bend (lap segments; `side` +1 right of the road, −1 left). */
export interface RacingAltPlan {
  name: string;
  side: 1 | -1;
  /** The mouth opens at `from`; the exit has closed by `to`. */
  from: number;
  to: number;
  /** The lane's shorter way: the extra distance covered on it, of 256. */
  gain: number;
}

/**
 * racingRev 6's Trial values (docs/gameplay/games/racing.md), in one place for Joe's tuning.
 *  - pushTicks: push-to-pass lasts two seconds. pushVmax / pushAccel: the car's top speed and pull while it does (300 km/h
 *    is RACING_VMAX, RACING_ACCEL its pull).
 *  - alts: each circuit's lane. It runs between the kerb and the tyre wall on the inside of a bend: open to the road over
 *    its mouth and its exit (`mouth` segments each), behind a barrier between them. It is a shorter way round, and the
 *    price is the entry and the exit: miss the opening and the car meets the barrier's end or the gravel.
 *  - scrape: what brushing the lane's sides costs once in it (1/scrape of the speed; the barrier's end costs a quarter,
 *    as any tyre wall).
 *  - divider: the barrier's thickness (lateral units; the drawn tyre wall's 0.45 m).
 *  - time: the race time that fills the time part, tenths of a second, per circuit (Normal; `levels` has the others').
 *  - levels: what a level changes on racingRev 6 beside its road (gameLevels.ts racing): Hard and Expert's tyre walls stand
 *    a little further out than racingRev 5's, so the lane is wide enough for the car.
 */
export const RACING_V6_TRIAL = {
  pushTicks: 120,
  pushVmax: 3456,
  pushAccel: 36,
  mouth: 36,
  divider: 6094,
  scrape: 16,
  alts: [
    { name: "Park cut", side: -1, from: 736, to: 884, gain: 36 },
    { name: "Dockside lane", side: 1, from: 786, to: 984, gain: 36 },
    { name: "Mountain tunnel", side: 1, from: 474, to: 626, gain: 48 },
  ] as readonly RacingAltPlan[],
  time: [785, 730, 874] as readonly number[],
  levels: {
    easy: { wall: 150733, time: [785, 730, 874] },
    hard: { wall: 115892, time: [785, 730, 874] },
    expert: { wall: 104544, time: [802, 742, 876] },
  } as Readonly<Record<"easy" | "hard" | "expert", { wall: number; time: readonly number[] }>>,
} as const;

/** The settings a racingRev 6 deal stamps at a level: gameLevels.ts's road, gravel and aids with racingRev 6's own walls and times. */
export function racingV6Level(settings: RacingLevelSettings, level: "easy" | "hard" | "expert"): Omit<RacingLevelSettings, "time" | "tightBy" | "pace" | "spread" | "cleanFull" | "mouth"> & { time: number[]; tightBy?: number[] } {
  const own = RACING_V6_TRIAL.levels[level];
  const { keep, road, kerb, tight, tightBy, aids } = settings;
  return { keep, road, kerb, wall: own.wall, tight, ...(tightBy ? { tightBy: [...tightBy] } : {}), aids, time: [...own.time] };
}

/** The settings a racingRev 7 deal stamps at a level: racingRev 6's road, walls and aids, and the level's name (RACING_V7_LEVELS). */
export function racingV7Level(settings: RacingLevelSettings, level: "easy" | "hard" | "expert") {
  return { ...racingV6Level(settings, level), time: [...RACING_V7_LEVELS[level].time], name: level };
}

/** racingRev 6's lane on a state's circuit (null on older revisions). */
export function racingAltOf(state: Pick<RacingState, "seed" | "rev">): RacingAltPlan | null {
  return state.rev >= RACING_REV_6 ? RACING_V6_TRIAL.alts[racingCircuitOf(state.seed)]! : null;
}
export function racingAltMouth(state: { lv?: RacingLevelSettings }): number {
  return state.lv?.mouth ?? RACING_V6_TRIAL.mouth;
}
/** Where a lap segment lies on a lane: 0 off it, 1 open to the road (its mouth or exit), 2 behind the barrier. */
export function racingAltZone(plan: RacingAltPlan, mouth: number, seg: number): 0 | 1 | 2 {
  if (seg < plan.from || seg >= plan.to) return 0;
  return seg >= plan.from + mouth && seg < plan.to - mouth ? 2 : 1;
}
/** The lateral band (unsigned, on the lane's side) between the barrier and the tyre wall, and its middle for a car. */
export function racingAltBand(state: { lv?: RacingLevelSettings }): { inner: number; outer: number; centre: number } {
  const inner = (state.lv ? state.lv.kerb : RACING_KERB_X) + RACING_V6_TRIAL.divider;
  const outer = state.lv ? state.lv.wall : RACING_WALL_X;
  return { inner, outer, centre: (inner + outer) >> 1 };
}
/** Whether a lap segment is on the push-to-pass straight: the pit straight, from the last corner to the first. */
export function racingPushZone(track: RacingTrack, seg: number): boolean {
  const last = track.sections[track.sections.length - 1]!;
  return seg >= last.start || seg < track.sections[0]!.len;
}
/** Whether push-to-pass can be used now: racingRev 6, not used yet, on its straight, past the launch straight of lap 1. */
export function racingPushReady(state: RacingState): boolean {
  return state.rev >= RACING_REV_6 && !state.pushAt && !racingIsOver(state) && state.s >= racingTrackOf(state).sections[0]!.len * RACING_SEG && racingPushZone(racingTrackOf(state), racingSegAt(state.s));
}

/** The next opening ahead, for the plain signpost on the HUD: the lane and how far its mouth is (segments), or null. */
export function racingAltAhead(state: RacingState, within = 70): { plan: RacingAltPlan; segs: number } | null {
  const plan = racingAltOf(state);
  if (!plan || racingIsOver(state)) return null;
  const segs = plan.from - racingSegAt(state.s);
  return segs <= within && segs > -racingAltMouth(state) ? { plan, segs: Math.max(0, segs) } : null;
}
/** The last sector's time in ticks (racingRev 6, feedback only) while it is shown, or null. */
export function racingSplitShown(state: RacingState, forTicks = 120): { sector: number; ticks: number } | null {
  const list = state.splits ?? [];
  const at = list[list.length - 1];
  if (at === undefined || racingRaceTicks(state) - at > forTicks) return null;
  return { sector: list.length, ticks: at - (list[list.length - 2] ?? 0) };
}

/* ================================ Corner speed signs ================================ */

/** racingRev 3's advisory corner speed signs: shown before every corner slower than this (km/h; flat-out bends have none). */
export const RACING_SIGN_BELOW_KMH = 300;
/** The sign stands this many segments before the corner (the 150 / 100 / 50 boards are at 24 / 16 / 8). */
export const RACING_SIGN_SEGS = 34;

/**
 * Whether a car held at speed v from the centre line stays on the track (no wheel past the kerb) through a corner,
 * steering just enough to hold its line, at most full lock (the sim's own push and steering, integer).
 */
function racingCornerHolds(track: RacingTrack, sec: RacingSection, v: number, clean = RACING_CLEAN_X): boolean {
  let s = (sec.start - 2) * RACING_SEG;
  const end = (sec.start + sec.len + 2) * RACING_SEG;
  let x = 0;
  while (s < end) {
    const c = track.curve[racingSegAt(s)]!;
    const push = racingPush(c, v);
    const want = v > 0 ? Math.round((push * RACING_STICK_MAX * RACING_VMAX) / (RACING_STEER_K * v)) : 0;
    x += racingSteerMove(clampInt(want, -RACING_STICK_MAX, RACING_STICK_MAX), v) - push;
    if (Math.abs(x) > clean) return false;
    s += Math.max(1, v);
  }
  return true;
}

/** The fastest speed (sim units) a full-lock line from the centre takes a corner at without leaving the track. */
export function racingCornerLimit(track: RacingTrack, sec: RacingSection, clean = RACING_CLEAN_X): number {
  let lo = 0;
  let hi = RACING_VMAX;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (racingCornerHolds(track, sec, mid, clean)) lo = mid;
    else hi = mid - 1;
  }
  return lo;
}

/** One advisory sign: the corner, its limit and the speed shown (the limit in km/h, rounded down to 10). */
export interface RacingCornerSign {
  corner: RacingSection;
  limit: number;
  kmh: number;
}

/** A limit (sim units) as the sign shows it: its true km/h rounded down to 10 (so the sign's speed is never over it). */
export function racingSignKmh(limit: number): number {
  return Math.floor((limit * RACING_KMH_AT_VMAX) / (RACING_VMAX * 10)) * 10;
}

const adviceCache = new WeakMap<RacingTrack, RacingCornerSign[]>();
const wideAdviceCache = new WeakMap<RacingTrack, Map<number, RacingCornerSign[]>>();
/**
 * A circuit's corner speed signs, in lap order (pure, cached per circuit; display and the bots' notes only). `clean` is
 * the car-centre clean edge the limit is judged against (a level's own kerb, racingCleanX; Normal's by default).
 */
export function racingCornerAdvice(track: RacingTrack, clean = RACING_CLEAN_X): RacingCornerSign[] {
  if (clean !== RACING_CLEAN_X) {
    let byClean = wideAdviceCache.get(track);
    if (!byClean) wideAdviceCache.set(track, (byClean = new Map()));
    let wide = byClean.get(clean);
    if (!wide) byClean.set(clean, (wide = buildAdvice(track, clean)));
    return wide;
  }
  let list = adviceCache.get(track);
  if (!list) {
    list = buildAdvice(track, clean);
    adviceCache.set(track, list);
  }
  return list;
}

function buildAdvice(track: RacingTrack, clean: number): RacingCornerSign[] {
  const list: RacingCornerSign[] = [];
  for (const corner of track.corners) {
    const limit = racingCornerLimit(track, corner, clean);
    const kmh = racingSignKmh(limit);
    if (kmh < RACING_SIGN_BELOW_KMH) list.push({ corner, limit, kmh });
  }
  return list;
}

/** A state's corner signs (its level's kerb and hairpins). */
export function racingCornerAdviceOf(state: Pick<RacingState, "seed" | "rev"> & { lv?: RacingLevelSettings }): RacingCornerSign[] {
  return racingCornerAdvice(racingTrackOf(state), racingCleanX(state));
}

/* ================================ The state ================================ */

export interface RacingState {
  rev: number;
  seed: number;
  tick: number;
  /** Input events that did something (0 → the run scores 0). */
  acted: number;
  /** Race distance (0 … RACING_TOTAL), speed, lateral position. */
  s: number;
  v: number;
  x: number;
  /** The held joystick. */
  steer: number;
  pedal: number;
  /** racingRev 2: the front wheels' steer (smoothed towards the stick's target; 0 on racingRev 1). */
  wheel: number;
  /** 1 on a tick with a wheel on the grass / against the tyre wall. */
  off: number;
  wall: number;
  /** The current sector (0 … 8; 8 once finished) and whether it has had contact. */
  sector: number;
  dirty: number;
  /** Clean sectors so far and their bit mask (bit k = sector k clean). */
  clean: number;
  cleanMask: number;
  /** Ticks off track and wall impacts (the reveal's facts). */
  offTicks: number;
  wallHits: number;
  /** Contacts begun (a tick with grass or wall after one with neither). */
  contacts: number;
  /** The tick the second lap was completed (0 until then). */
  finishTick: number;
  /** racingRev 3: the speed the car left the tarmac at (0 while on it), and the speed the recovery pulls back to (0 when none). */
  offFrom?: number;
  rec?: number;
  /** A difficulty level's play settings (racingRev 4; absent at Normal: see RacingLevelSettings). */
  lv?: RacingLevelSettings;
  /** racingRev 6: 1 while behind the lane's barrier on the lane's side, and the lanes driven so far. */
  alt?: number;
  alts?: number;
  /** racingRev 6: push-to-pass's ticks left and the tick it was used on (0 = not yet). */
  push?: number;
  pushAt?: number;
  /** racingRev 6: the race time (ticks) at the end of each sector passed (feedback only). */
  splits?: readonly number[];
  /** racingRev 7: the slowest the car has gone in the corner it is in (0: not in one, -1: it has left the road there), the surge's
   *  ticks left, the clean exits so far (full and short) and the tick and size (2 full, 1 short, 0 none) of the last corner's end. */
  carry?: number;
  surge?: number;
  exits?: number;
  shorts?: number;
  exitAt?: number;
  exitOf?: number;
  /** racingRev 7: 1 while a push asked for on the brake waits for the brake to be let go. */
  armed?: number;
}

export function racingInit(seed: number): RacingState {
  return {
    rev: RACING_REV_STD,
    seed: seed | 0,
    tick: 0,
    acted: 0,
    s: 0,
    v: 0,
    x: 0,
    steer: 0,
    pedal: 0,
    wheel: 0,
    off: 0,
    wall: 0,
    sector: 0,
    dirty: 0,
    clean: 0,
    cleanMask: 0,
    offTicks: 0,
    wallHits: 0,
    contacts: 0,
    finishTick: 0,
  };
}

/** Lateral push of a curve at speed v (units a tick, towards the outside, signed as c): speed² × curvature, plus the slide past the grip limit. */
export function racingPush(c: number, v: number): number {
  const push = Math.trunc((c * v * v * RACING_STEER_K) / (RACING_C_BAL * RACING_VMAX * RACING_VMAX));
  const over = v - racingBalanceSpeed(c);
  return over > 0 && c !== 0 ? push + Math.sign(c) * over * RACING_SLIDE_K : push;
}

/** Lateral move from a steer at speed v. */
export function racingSteerMove(steer: number, v: number): number {
  return Math.trunc((steer * RACING_STEER_K * v) / (RACING_STICK_MAX * RACING_VMAX));
}

/** racingRev 3's gravel floor for a speed the car left the tarmac at: two thirds of it, never below racingRev 1's cap. */
export function racingV3OffFloor(offFrom: number, keep = RACING_V3_OFF_KEEP): number {
  return Math.max(Math.floor((offFrom * keep) / 100), Math.min(offFrom, RACING_OFF_CAP));
}

/**
 * racingRev 3's speed for a tick (the pedal, the gravel's floor, the faster recovery): on the gravel the car slows at
 * racingRev 1's rate to its floor, the throttle holds it there and cannot raise it past it, and off the throttle the
 * gravel drags as before; back on the tarmac the throttle pulls RACING_V3_RECOVER_MUL times harder until `rec`.
 */
function racingV3Speed(s0: RacingState, v0: number, offBefore: boolean, vmax = RACING_VMAX, accel = RACING_ACCEL): number {
  let v = v0;
  const own = s0.rev >= RACING_REV_7 ? racingV7Of(s0) : null;
  // (A state already off with no speed noted, never reached in play, keeps its own speed as the floor.)
  const floor = offBefore ? (own ? Math.min(s0.offFrom || v0, own.gravel) : racingV3OffFloor(s0.offFrom || v0, s0.lv ? s0.lv.keep : RACING_V3_OFF_KEEP)) : RACING_VMAX;
  const gain = (mul: number) => Math.floor((mul * accel * s0.pedal * (vmax - v)) / (RACING_STICK_MAX * vmax));
  if (s0.pedal > 0) {
    if (!offBefore) v += (s0.rec ?? 0) > v ? (own ? Math.max(1, gain(own.recover) >> 4) : gain(RACING_V3_RECOVER_MUL)) : gain(1);
    else if (v < floor) v = Math.min(floor, v + gain(1));
  } else if (s0.pedal < 0) v -= Math.floor((RACING_BRAKE * -s0.pedal) / RACING_STICK_MAX);
  else v -= RACING_COAST;
  if (offBefore) {
    if (v > floor) v = Math.max(floor, v - Math.max(RACING_OFF_MIN, Math.floor(v / (own ? own.drag : RACING_OFF_DIV))));
    else if (s0.pedal <= 0) v -= v >> 7;
  }
  return v;
}

/** racingRev 7: keeps the slowest speed through a signed corner and, as the car leaves it, gives the surge it has earned. */
function cleanExit(s: RacingState, seg: number, v: number): void {
  const signs = racingCornerAdviceOf(s);
  const at = (k: number) => signs.find((a) => k >= a.corner.start && k < a.corner.start + a.corner.len);
  const was = at(racingSegAt(s.s));
  const now = at(seg);
  if (was) {
    if (s.off || s.wall) s.carry = -1;
    else if ((s.carry ?? 0) >= 0) s.carry = s.carry ? Math.min(s.carry, v) : v;
  }
  if (was === now) return;
  if (was) {
    const own = racingV7Of(s);
    const share = (s.carry ?? 0) > 0 ? Math.floor((s.carry! * 100) / was.limit) : 0;
    s.exitAt = s.tick;
    s.exitOf = share >= own.near ? 2 : share >= own.close ? 1 : 0;
    if (s.exitOf === 2) s.exits = (s.exits ?? 0) + 1;
    if (s.exitOf === 1) s.shorts = (s.shorts ?? 0) + 1;
    if (s.exitOf) s.surge = s.exitOf === 2 ? own.surge : own.surgeShort;
  }
  s.carry = 0;
}

/** racingRev 7 (display): the tyres are dusty from the gravel, so the car pulls away slowly. */
export const racingDusty = (s: RacingState): boolean => s.rev >= RACING_REV_7 && (s.off === 1 || (s.rec ?? 0) > s.v);

/** racingRev 7 (display): the slowest speed (units) that still gives the next sharp corner's full surge, while it is in reach. */
export function racingExitMark(s: RacingState): number | null {
  if (s.rev < RACING_REV_7 || s.finishTick > 0) return null;
  const seg = racingSegAt(s.s);
  for (const a of racingCornerAdviceOf(s)) {
    const to = a.corner.start - seg;
    if (to > 60 || to <= -a.corner.len || (to <= 0 && (s.carry ?? 0) < 0)) continue;
    return Math.ceil((a.limit * racingV7Of(s).near) / 100);
  }
  return null;
}

export function racingStep(prev: RacingState, input: ArcadeInputEvent | null): RacingState {
  if (racingIsOver(prev)) return prev;
  const s0 = { ...prev, tick: prev.tick + 1 };
  if (input && input.k === RACING_INPUT_STICK) {
    s0.steer = clampInt(Math.trunc(input.a), -RACING_STICK_MAX, RACING_STICK_MAX);
    s0.pedal = clampInt(Math.trunc(input.b), -RACING_STICK_MAX, RACING_STICK_MAX);
    s0.acted += 1;
  }
  const v6 = s0.rev >= RACING_REV_6;
  const v7 = s0.rev >= RACING_REV_7;
  // racingRev 6's push-to-pass: once a race, on the pit straight, never while braking. racingRev 7 keeps one asked for on the brake
  // and starts it on the tick the brake is let go, if the car is still on that straight (racingRev 6 loses it).
  if (v6 && (s0.armed || (input && input.k === RACING_INPUT_PUSH))) {
    const ready = racingPushReady(prev);
    if (ready && s0.pedal >= 0) {
      s0.push = RACING_V6_TRIAL.pushTicks;
      s0.pushAt = s0.tick;
      s0.acted += 1;
    }
    if (v7) s0.armed = ready && s0.pedal < 0 ? 1 : 0;
  }
  const v2 = s0.rev >= RACING_REV_2;
  if (v2) {
    // The wheels follow the stick's target at the smoothing rate, also on the grid (the car shows it).
    const want = racingV2SteerTarget(s0.steer);
    s0.wheel += clampInt(want - s0.wheel, -RACING_V2_WHEEL_RATE, RACING_V2_WHEEL_RATE);
    // The car waits on its grid spot until the lights go out.
    if (s0.tick <= RACING_V2_GO) return s0;
  }
  const track = racingTrackOf(s0);
  const c = track.curve[racingSegAt(s0.s)]!;

  // Speed.
  let v = s0.v;
  const cleanX = s0.lv ? s0.lv.kerb - RACING_CAR_HALF : RACING_CLEAN_X;
  const wallLimit = s0.lv ? s0.lv.wall - RACING_CAR_HALF : RACING_WALL_LIMIT;
  const offBefore = Math.abs(s0.x) > cleanX;
  // racingRev 6: the lane's side of the road is paved between its mouth and its exit, so it never reads as grass there.
  const plan = v6 ? racingAltOf(s0)! : null;
  const seg = racingSegAt(s0.s);
  const mouth = racingAltMouth(s0);
  const zone = plan ? racingAltZone(plan, mouth, seg) : 0;
  const paved = (at: number) => !!plan && zone > 0 && at * plan.side > 0;
  if (v6) {
    const offNow = offBefore && !paved(s0.x);
    const pushing = (s0.push ?? 0) > 0 && s0.pedal >= 0;
    if (s0.pedal < 0) s0.push = 0;
    else if (s0.push) s0.push -= 1;
    // The push holds the throttle down by itself, so the thumb can leave the stick to press its button.
    v = pushing ? racingV3Speed({ ...s0, pedal: RACING_STICK_MAX }, v, offNow, RACING_V6_TRIAL.pushVmax, RACING_V6_TRIAL.pushAccel) : (s0.surge ?? 0) > 0 ? racingV3Speed(s0, v, offNow, racingV7Of(s0).top, racingV7Of(s0).pull) : racingV3Speed(s0, v, offNow);
    if (s0.surge) s0.surge -= 1;
  } else if (s0.rev >= RACING_REV_3) v = racingV3Speed(s0, v, offBefore);
  else {
    if (s0.pedal > 0) {
      if (!(offBefore && v >= RACING_OFF_CAP)) v += Math.floor((RACING_ACCEL * s0.pedal * (RACING_VMAX - v)) / (RACING_STICK_MAX * RACING_VMAX));
    } else if (s0.pedal < 0) v -= Math.floor((RACING_BRAKE * -s0.pedal) / RACING_STICK_MAX);
    else v -= RACING_COAST;
    if (offBefore) {
      if (v > RACING_OFF_CAP) v -= Math.max(RACING_OFF_MIN, Math.floor(v / RACING_OFF_DIV));
      else v -= v >> 7;
    }
  }
  v = clampInt(v, 0, v7 ? Math.max(RACING_V6_TRIAL.pushVmax, racingV7Of(s0).top) : v6 ? RACING_V6_TRIAL.pushVmax : RACING_VMAX);

  // Sideways: the steer, and the curve pushing outwards (a right-hander pushes left).
  let x = s0.x + racingSteerMove(v2 ? s0.wheel : s0.steer, v) - racingPush(c, v);
  let wall = 0;
  const outer = x > wallLimit || x < -wallLimit;
  if (outer) x = x > 0 ? wallLimit : -wallLimit;
  // racingRev 6: behind the mouth a barrier stands between the road and the lane; the car stays on the side it came in on.
  let barrier = false;
  let brushed = false;
  const altWas = s0.alt ?? 0;
  if (plan) {
    if (zone < 2) {
      if (altWas) s0.alts = (s0.alts ?? 0) + 1;
      s0.alt = 0;
    } else {
      const edge = (s0.lv ? s0.lv.kerb : RACING_KERB_X) - RACING_CAR_HALF;
      const inner = racingAltBand(s0).inner + RACING_CAR_HALF;
      brushed = altWas === 1;
      if (!altWas && seg < plan.from + mouth + 1 && s0.x * plan.side > (edge + inner) >> 1) s0.alt = 1;
      if (s0.alt && x * plan.side < inner) {
        x = inner * plan.side;
        barrier = true;
      } else if (!s0.alt && x * plan.side > edge) {
        x = edge * plan.side;
        barrier = true;
      }
    }
  }
  if (outer || barrier) {
    wall = 1;
    if (!s0.wall) {
      v = brushed ? v - Math.floor(v / RACING_V6_TRIAL.scrape) : Math.floor((v * (v7 && !barrier ? racingV7Of(s0).wall : 12)) / 16);
      s0.wallHits += 1;
    } else v -= v >> 5;
  }
  const off = Math.abs(x) > cleanX && !paved(x) ? 1 : 0;
  if ((off || wall) && !s0.off && !s0.wall) s0.contacts += 1;
  if (s0.rev >= RACING_REV_3) {
    // The speed the car leaves the tarmac at (its gravel floor and its recovery target), kept while it is off.
    if (off && !s0.off) s0.offFrom = v;
    else if (!off && s0.off) {
      s0.rec = v7 ? Math.min(racingV7Of(s0).clear, Math.max(s0.rec ?? 0, s0.offFrom ?? 0)) : (s0.offFrom ?? 0);
      s0.offFrom = 0;
    }
    if (!off && (s0.rec ?? 0) > 0 && v >= s0.rec!) s0.rec = 0;
  }
  s0.x = x;
  s0.v = v;
  s0.wall = wall;
  s0.off = off;
  if (off) s0.offTicks += 1;
  if (off || wall) s0.dirty = 1;

  // Distance, sectors and the finish.
  let s = s0.s + (v7 ? (v * racingV7Of(s0).road[racingCircuitOf(s0.seed)]!) >> 8 : v);
  if (plan && s0.alt) s += (v * plan.gain) >> 8;
  if (v7) cleanExit(s0, racingSegAt(s), v);
  if (s >= RACING_TOTAL) s = RACING_TOTAL;
  s0.s = s;
  while (s0.sector < RACING_SECTORS && s >= (s0.sector + 1) * RACING_SECTOR_LEN) {
    if (!s0.dirty) {
      s0.clean += 1;
      s0.cleanMask |= 1 << s0.sector;
    }
    s0.sector += 1;
    if (v6) s0.splits = [...(s0.splits ?? []), s0.tick - RACING_V2_GO];
    s0.dirty = 0;
  }
  if (s >= RACING_TOTAL && !s0.finishTick) s0.finishTick = s0.tick;
  return s0;
}

export function racingIsOver(s: RacingState): boolean {
  return s.finishTick > 0 || s.tick >= racingGoTick(s.rev) + RACING_RUN_TICKS;
}

/** The lap the car is on (1 or 2). */
export function racingLap(s: Pick<RacingState, "s">): number {
  return Math.min(RACING_LAPS, Math.floor(s.s / RACING_LAP) + 1);
}

/** Monotonic counters for the shared success / miss effects layer (display only). */
export function racingFxCounts(state: RacingState): { cleanSectors: number; laps: number; contacts: number } {
  return { cleanSectors: state.clean, laps: Math.floor(Math.min(state.s, RACING_TOTAL) / RACING_LAP), contacts: state.contacts };
}

/** HUD speed in km/h (display). */
export function racingKmh(v: number): number {
  return Math.round((v * RACING_KMH_AT_VMAX) / RACING_VMAX);
}

/* ================================ The standard ================================ */

export const RACING_CORE_MAX = 140;
export const RACING_SECTORS_MAX = 30;
export const RACING_FINISH_MAX = 10;
export const RACING_SPEED_MAX = 20;
/**
 * The speed part is full at this finish tick: the near-perfect level's median finish time on the dealt seeds
 * (scripts/racing-bands.ts, room seeds 0–59), and 0 at the buzzer.
 */
export const RACING_PAR_TICKS = 4850;
/**
 * racingRev 2's speed part is full at this race time (ticks from lights out): the near-perfect level's median on the
 * rev-2 deal (scripts/racing-bands.ts, room seeds 0–59).
 */
export const RACING_V2_PAR_TICKS = 4854;

/** The speed part's full-by race time for a revision. */
export function racingParTicks(rev: number): number {
  return rev >= RACING_REV_2 ? RACING_V2_PAR_TICKS : RACING_PAR_TICKS;
}

export const RACING_STD_SPEC: StdSpec = {
  field: "racingRev",
  rev: RACING_REV_STD,
  parts: [
    { key: "core", label: "Distance", max: RACING_CORE_MAX, of: RACING_LAPS, item: "lap", how: "a straight line, full at two complete laps" },
    { key: "sectors", label: "Clean sectors", max: RACING_SECTORS_MAX, of: RACING_SECTORS, item: "clean sector", how: `${RACING_SECTORS_MAX / RACING_SECTORS} each of ${RACING_SECTORS} sectors with no grass or wall` },
    { key: "finish", label: "Finish", max: RACING_FINISH_MAX, of: 1, how: "for completing both laps" },
    { key: "speed", label: "Speed", max: RACING_SPEED_MAX, of: 1, how: `on a finish: full by ${(RACING_PAR_TICKS / TICKS_PER_SECOND).toFixed(0)} s, 0 at the buzzer` },
  ],
};

/** racingRev 2's spec: the same four parts; speed on the race clock from lights out. */
export const RACING_V2_STD_SPEC: StdSpec = {
  field: "racingRev",
  rev: RACING_REV_2,
  parts: RACING_STD_SPEC.parts.map((p) =>
    p.key === "speed" ? { ...p, how: `on a finish: full by ${(RACING_V2_PAR_TICKS / TICKS_PER_SECOND).toFixed(0)} s from lights out, 0 at the buzzer` } : p,
  ),
};

/*
 * racingRev 3's score (3 Nov 2026): Pace, the race's average speed on a straight line (0 at RACING_V3_PACE_ZERO, full
 * at RACING_V3_PACE_FULL, both in tenths of a km/h: a finish's two laps over its race time, or the distance covered over
 * the whole 90 s), then clean sectors (5 each). No separate finish or speed part: finishing sooner is a higher pace.
 * Fitted to the brief's targets with scripts/racing-bands.ts (docs/arcade-standard/racing.md, racingRev 3).
 */
export const RACING_V3_PACE_MAX = 160;
export const RACING_V3_SECTORS_MAX = 40;
export const RACING_V3_PACE_ZERO = 1520;
export const RACING_V3_PACE_FULL = 2215;
/** The core's units: tenths of a km/h above the zero. */
export const RACING_V3_PACE_OF = RACING_V3_PACE_FULL - RACING_V3_PACE_ZERO;

const kmh10 = (n: number) => (n / 10).toFixed(1).replace(/\.0$/, "");

export const RACING_V3_STD_SPEC: StdSpec = {
  field: "racingRev",
  rev: RACING_REV_3,
  parts: [
    { key: "core", label: "Pace", max: RACING_V3_PACE_MAX, of: RACING_V3_PACE_OF, item: "tenth of a km/h", items: "tenths of a km/h", how: `your average speed, from nothing at ${kmh10(RACING_V3_PACE_ZERO)} km/h to all of it at ${kmh10(RACING_V3_PACE_FULL)} km/h` },
    { key: "sectors", label: "Clean sectors", max: RACING_V3_SECTORS_MAX, of: RACING_SECTORS, item: "clean sector", how: `${RACING_V3_SECTORS_MAX / RACING_SECTORS} for each of the ${RACING_SECTORS} sectors driven with no grass or wall` },
  ],
};

/** The race ticks a run's pace is measured over: a finish's race time, else the race clock so far (at most 90 s). */
export function racingPaceTicks(state: Pick<RacingState, "rev" | "tick" | "finishTick">): number {
  if (state.finishTick > 0) return state.finishTick - racingGoTick(state.rev);
  return Math.min(RACING_RUN_TICKS, racingRaceTicks(state));
}

/** The run's pace: its average speed in tenths of a km/h (0 before the race clock starts). */
export function racingPace10(state: Pick<RacingState, "rev" | "tick" | "finishTick" | "s">): number {
  const ticks = racingPaceTicks(state);
  if (ticks <= 0) return 0;
  const dist = clampInt(state.s, 0, RACING_TOTAL);
  return Math.floor((dist * 10 * RACING_KMH_AT_VMAX) / (ticks * RACING_VMAX));
}

/**
 * racingRev 4's pace part per circuit, in tenths of a km/h: nothing at `zero`, all of it at `full` (each circuit's
 * oracle reaches `full` exactly, so 200 is reachable on all three); the same spread as racingRev 3.
 */
export const RACING_V4_PACE: readonly { zero: number; full: number }[] = [
  { zero: 1520, full: 2215 },
  { zero: 1690, full: 2385 },
  { zero: 1335, full: 2030 },
];

/** racingRev 5's pace part per circuit (tenths of a km/h): rev 4's spread below the realistic elite's par. */
export const RACING_V5_PACE: readonly { zero: number; full: number }[] = [
  { zero: 2115 - 695, full: 2115 },
  { zero: 2275 - 695, full: 2275 },
  { zero: 1890 - 695, full: 1890 },
];

/** The pace range a run is scored on (racingRev 5 / 4: its circuit's; racingRev 3: the fixed one). */
export function racingPaceRange(state: Pick<RacingState, "rev" | "seed"> & { lv?: RacingLevelSettings }): { zero: number; full: number } {
  if (state.rev < RACING_REV_4) return { zero: RACING_V3_PACE_ZERO, full: RACING_V3_PACE_FULL };
  const base = (state.rev >= RACING_REV_5 ? RACING_V5_PACE : RACING_V4_PACE)[racingCircuitOf(state.seed)]!;
  // A level's own full pace (racingLevel.pace) and spread (racingLevel.spread; Normal's otherwise).
  if (!state.lv) return base;
  const full = state.lv.pace?.[racingCircuitOf(state.seed)] ?? base.full;
  return { zero: full - (state.lv.spread ?? base.full - base.zero), full };
}

export const RACING_V4_STD_SPEC: StdSpec = {
  field: "racingRev",
  rev: RACING_REV_4,
  parts: [
    { key: "core", label: "Pace", max: RACING_V3_PACE_MAX, of: RACING_V3_PACE_OF, item: "tenth of a km/h", items: "tenths of a km/h", how: "your average speed, all of it at the circuit's par pace" },
    { key: "sectors", label: "Clean sectors", max: RACING_V3_SECTORS_MAX, of: RACING_SECTORS, item: "clean sector", how: `${RACING_V3_SECTORS_MAX / RACING_SECTORS} for each of the ${RACING_SECTORS} sectors driven with no grass or wall` },
  ],
};

/** racingRev 5's spec: rev 4's parts, the pace at the circuit's new par, clean sectors full at RACING_V5_CLEAN_FULL. */
export function racingV5Spec(cleanFull: number = RACING_V5_CLEAN_FULL): StdSpec {
  return {
    field: "racingRev",
    rev: RACING_REV_5,
    parts: [
      { key: "core", label: "Pace", max: RACING_V3_PACE_MAX, of: RACING_V3_PACE_OF, item: "tenth of a km/h", items: "tenths of a km/h", how: "your average speed, all of it at the circuit's par pace" },
      { key: "sectors", label: "Clean sectors", max: RACING_V3_SECTORS_MAX, of: cleanFull, item: "clean sector", how: `each sector driven with no grass or wall counts, ${cleanFull} of the ${RACING_SECTORS} for all of it` },
    ],
  };
}
export const RACING_V5_STD_SPEC: StdSpec = racingV5Spec();

/** racingRev 6's parts: the race (progress up to 149, 150 at the flag) and the finish time. */
export const RACING_V6_RACE_MAX = 150;
export const RACING_V6_TIME_MAX = 50;
export const RACING_V6_STD_SPEC: StdSpec = {
  field: "racingRev",
  rev: RACING_REV_6,
  parts: [
    { key: "core", label: "Race", max: RACING_V6_RACE_MAX, of: 1, item: "race", how: `all of it for finishing both laps; short of the flag, your share of the two laps, up to ${RACING_V6_RACE_MAX - 1}` },
    { key: "time", label: "Finish time", max: RACING_V6_TIME_MAX, of: 1, item: "race", how: "on a finish: all of it at the circuit’s target time, less for every second after it, none at 90 s" },
  ],
};

/** racingRev 7: the same parts under its own stamp. */
export const RACING_V7_STD_SPEC: StdSpec = { ...RACING_V6_STD_SPEC, rev: RACING_REV_7 };
/**
 * racingRev 7's trial values (docs/arcade-standard/racing.md). `near` and `close`: the share of a corner's sign (of 100) the car
 * must carry through the whole of it, wheels on the road, for a full and a short surge. `surge` and `surgeShort`: how long they
 * last, ticks; `pull` and `top`: the car's pull and top speed during one (RACING_ACCEL and RACING_VMAX are its usual). `road`: how much of the road a tick covers on each
 * circuit, of 256 (more than 256: the circuit is that much shorter). `time`: the race time that fills the time part, tenths of a
 * second. Both by level, then circuit.
 */
export interface RacingV7Level {
  near: number;
  close: number;
  surge: number;
  surgeShort: number;
  pull: number;
  top: number;
  /**
   * What running wide costs (re-tuned 2 Jan 2027, so that never braking cannot win): `gravel` is the speed the stones drag a car down
   * to, taking 1/`drag` of its speed a tick; its dusty tyres then pull at `recover` sixteenths until it is back at the speed it left
   * the road at, or at `clear`; the first touch of the tyre wall leaves `wall` sixteenths of the speed.
   */
  gravel: number;
  drag: number;
  recover: number;
  clear: number;
  wall: number;
  road: readonly [number, number, number];
  time: readonly [number, number, number];
}
export const RACING_V7_LEVELS: Readonly<Record<"easy" | "normal" | "hard" | "expert", RacingV7Level>> = {
  easy: { near: 62, close: 48, surge: 120, surgeShort: 35, pull: 46, top: 3200, gravel: 500, drag: 40, recover: 8, clear: 1600, wall: 8, road: [264, 258, 287], time: [723, 693, 720] },
  normal: { near: 70, close: 58, surge: 200, surgeShort: 60, pull: 70, top: 3600, gravel: 200, drag: 50, recover: 4, clear: 1700, wall: 6, road: [247, 242, 269], time: [735, 706, 731] },
  hard: { near: 72, close: 60, surge: 220, surgeShort: 50, pull: 75, top: 3600, gravel: 200, drag: 50, recover: 4, clear: 1900, wall: 6, road: [240, 234, 259], time: [748, 719, 758] },
  expert: { near: 74, close: 66, surge: 300, surgeShort: 40, pull: 80, top: 3600, gravel: 200, drag: 50, recover: 4, clear: 2100, wall: 4, road: [235, 229, 251], time: [768, 745, 761] },
};
export const racingV7Of = (state: { lv?: RacingLevelSettings }): RacingV7Level => RACING_V7_LEVELS[state.lv?.name ?? "normal"];

/** racingRev 6's target race time in ticks (from lights out) on a state's circuit. */
export function racingV6TimeTicks(state: Pick<RacingState, "seed"> & { rev?: number; lv?: RacingLevelSettings }): number {
  const c = racingCircuitOf(state.seed);
  if ((state.rev ?? 0) >= RACING_REV_7) return racingV7Of(state).time[c]! * 6;
  return (state.lv?.time?.[c] ?? RACING_V6_TRIAL.time[c]!) * 6;
}

function racingV6Parts(state: RacingState): StdPart[] {
  const spec = state.rev >= RACING_REV_7 ? RACING_V7_STD_SPEC : RACING_V6_STD_SPEC;
  const finished = state.finishTick > 0;
  const dist = clampInt(state.s, 0, RACING_TOTAL);
  const ticks = finished ? state.finishTick - RACING_V2_GO : 0;
  const secs = (n: number) => `${(n / TICKS_PER_SECOND).toFixed(1)} s`;
  const target = racingV6TimeTicks(state);
  return [
    stdPart(spec, "core", finished ? RACING_V6_RACE_MAX : Math.min(RACING_V6_RACE_MAX - 1, Math.floor(((RACING_V6_RACE_MAX - 1) * dist) / RACING_TOTAL)), finished ? "both laps" : `${Math.floor((dist * 100) / RACING_TOTAL)}% of 2 laps`),
    stdPart(spec, "time", finished ? stdSpeed(RACING_V6_TIME_MAX, ticks, target, RACING_RUN_TICKS) : 0, finished ? `${secs(ticks)} (target ${secs(target)})` : "no finish"),
  ];
}

/** A revision's spec (null for an unknown one). */
export function racingStdSpecFor(rev: number): StdSpec | null {
  return rev === RACING_REV_7 ? RACING_V7_STD_SPEC : rev === RACING_REV_STD ? RACING_STD_SPEC : rev === RACING_REV_2 ? RACING_V2_STD_SPEC : rev === RACING_REV_3 ? RACING_V3_STD_SPEC : rev === RACING_REV_4 ? RACING_V4_STD_SPEC : rev === RACING_REV_5 ? RACING_V5_STD_SPEC : rev === RACING_REV_6 ? RACING_V6_STD_SPEC : null;
}

/** racingRev 3's parts: pace and clean sectors. */
function racingV3Parts(state: RacingState): StdPart[] {
  const cleanFull = state.rev >= RACING_REV_5 ? (state.lv?.cleanFull ?? RACING_V5_CLEAN_FULL) : RACING_SECTORS;
  const spec = state.rev >= RACING_REV_5 ? (cleanFull === RACING_V5_CLEAN_FULL ? RACING_V5_STD_SPEC : racingV5Spec(cleanFull)) : state.rev >= RACING_REV_4 ? RACING_V4_STD_SPEC : RACING_V3_STD_SPEC;
  const range = racingPaceRange(state);
  const dist = clampInt(state.s, 0, RACING_TOTAL);
  const pct = Math.floor((dist * 100) / RACING_TOTAL);
  const finished = state.finishTick > 0;
  const pace = racingPace10(state);
  const lead = finished ? `2 laps in ${(racingPaceTicks(state) / TICKS_PER_SECOND).toFixed(1)} s` : `${pct}% of 2 laps`;
  return [
    stdPart(spec, "core", stdLine(RACING_V3_PACE_MAX, pace - range.zero, range.full - range.zero), `${lead}, average ${kmh10(pace)} km/h`),
    stdPart(spec, "sectors", stdLine(RACING_V3_SECTORS_MAX, state.clean, cleanFull), `${state.clean} of ${RACING_SECTORS} clean`),
  ];
}

/** The run's parts (null off racingRev 1 to 6). */
export function racingStdParts(state: RacingState): StdPart[] | null {
  const spec = racingStdSpecFor(state.rev);
  if (!spec) return null;
  if (state.rev >= RACING_REV_6) return racingV6Parts(state);
  if (state.rev >= RACING_REV_3) return racingV3Parts(state);
  const dist = clampInt(state.s, 0, RACING_TOTAL);
  const pct = Math.floor((dist * 100) / RACING_TOTAL);
  const finished = state.finishTick > 0;
  const go = racingGoTick(state.rev);
  const raceTicks = finished ? state.finishTick - go : 0;
  const secs = (raceTicks / TICKS_PER_SECOND).toFixed(1);
  return [
    stdPart(spec, "core", stdLine(RACING_CORE_MAX, dist, RACING_TOTAL), finished ? "2 of 2 laps" : `${pct}% of 2 laps`),
    stdPart(spec, "sectors", stdLine(RACING_SECTORS_MAX, state.clean, RACING_SECTORS), `${state.clean} of ${RACING_SECTORS} clean`),
    stdPart(spec, "finish", finished ? RACING_FINISH_MAX : 0, finished ? "both laps" : "not finished"),
    stdPart(spec, "speed", finished ? stdSpeed(RACING_SPEED_MAX, raceTicks, racingParTicks(state.rev), RACING_RUN_TICKS) : 0, finished ? `${secs} s` : "no finish"),
  ];
}

export function racingScore(state: RacingState): number {
  const parts = racingStdParts(state);
  return parts ? stdScore(parts, state.acted > 0) : 0;
}

/** The core's straight line for the help (liveBands): 140 at two laps, in per mille of the race. */
export const RACING_V1_BAND_CURVE = bandCurve([0, 1000], [0, RACING_CORE_MAX]);
/** racingRev 2's core: the same straight line. */
export const RACING_V2_BAND_CURVE = RACING_V1_BAND_CURVE;
/** racingRev 3's core: Pace, a straight line in tenths of a km/h above the zero. */
export const RACING_V3_BAND_CURVE = bandCurve([0, RACING_V3_PACE_OF], [0, RACING_V3_PACE_MAX]);

/** For the skill-band tool and the reveal: units = per mille of the race (racingRev 3: tenths of a km/h of pace above the zero), points = the core, bonus = the features. */
export function racingBandParts(state: RacingState): BandParts {
  const parts = racingStdParts(state) ?? [];
  const core = parts[0]?.points ?? 0;
  const features: Record<string, number> = {};
  for (const p of parts.slice(1)) features[p.key] = p.points;
  return stdBandParts(
    racingStdSpecFor(state.rev) ?? RACING_STD_SPEC,
    { core, features, penalty: 0 },
    state.rev >= RACING_REV_3 && state.rev < RACING_REV_6 ? clampInt(racingPace10(state) - racingPaceRange(state).zero, 0, racingPaceRange(state).full - racingPaceRange(state).zero) : Math.floor((clampInt(state.s, 0, RACING_TOTAL) * 1000) / RACING_TOTAL),
    parts.map((p) => `${p.label} ${p.points}`).join(" · "),
    state.finishTick > 0,
  );
}

/** The parts' sum before the 1…200 hold (checks). */
export function racingPartsSum(state: RacingState): number {
  return stdSum(racingStdParts(state) ?? []);
}

/* ================================ Checkpoints ================================ */

export const RACING_CHECKPOINT_INTERVAL = 120;
export const RACING_CHECKPOINT_KEYS = ["tick", "s", "v", "x", "steer", "pedal", "sector", "clean", "acted", "checksum"] as const;
export type RacingCheckpoint = Record<(typeof RACING_CHECKPOINT_KEYS)[number], number>;

export function racingChecksum(s: RacingState): number {
  let h = 2166136261;
  const mix = (n: number) => {
    h = Math.imul(h ^ (n | 0), 16777619);
  };
  mix(s.tick);
  mix(s.s);
  mix(s.v);
  mix(s.x);
  mix(s.steer);
  mix(s.pedal);
  mix(s.sector);
  mix(s.dirty);
  mix(s.clean);
  mix(s.cleanMask);
  mix(s.offTicks);
  mix(s.wallHits);
  mix(s.contacts);
  mix(s.finishTick);
  mix(s.acted);
  // racingRev 2's smoothed wheel (racingRev 1 checksums exactly as before).
  if (s.rev >= RACING_REV_2) mix(s.wheel);
  // racingRev 3's gravel speed and recovery target.
  if (s.rev >= RACING_REV_3) {
    mix(s.offFrom ?? 0);
    mix(s.rec ?? 0);
  }
  // A level's play settings (Normal has none and checksums exactly as racingRev 4).
  if (s.lv) {
    mix(s.lv.keep);
    mix(s.lv.kerb);
    mix(s.lv.wall);
    mix(s.lv.tight);
    for (const t of s.lv.tightBy ?? []) mix(t);
    for (const p of s.lv.pace ?? []) mix(p);
    mix(s.lv.spread ?? 0);
  }
  if (s.rev >= RACING_REV_6) {
    mix(s.alt ?? 0);
    mix(s.alts ?? 0);
    mix(s.push ?? 0);
    mix(s.pushAt ?? 0);
    for (const t of s.lv?.time ?? []) mix(t);
    mix(s.lv?.mouth ?? 0);
  }
  if (s.rev >= RACING_REV_7) {
    mix(s.carry ?? 0);
    mix(s.surge ?? 0);
    mix(s.exits ?? 0);
    mix(s.shorts ?? 0);
    if (s.armed) mix(s.armed);
  }
  return h >>> 0;
}

export function racingCheckpoint(s: RacingState): RacingCheckpoint {
  return { tick: s.tick, s: s.s, v: s.v, x: s.x, steer: s.steer, pedal: s.pedal, sector: s.sector, clean: s.clean, acted: s.acted, checksum: racingChecksum(s) };
}

/* ================================ The game ================================ */

/** A plain fallback draw (the art lives in racing.renderer.ts). */
function drawPlain(ctx: CanvasRenderingContext2D, state: RacingState, size: CanvasSize): void {
  const { width: w, height: h } = size;
  ctx.fillStyle = "#F2A65A";
  ctx.fillRect(0, 0, w, h * 0.42);
  ctx.fillStyle = "#3E5A2C";
  ctx.fillRect(0, h * 0.42, w, h * 0.58);
  const shift = (state.x / RACING_ROAD_X) * w * 0.3;
  ctx.fillStyle = "#3A3A40";
  ctx.beginPath();
  ctx.moveTo(w / 2 - 6, h * 0.42);
  ctx.lineTo(w / 2 + 6, h * 0.42);
  ctx.lineTo(w * 0.95 - shift, h);
  ctx.lineTo(w * 0.05 - shift, h);
  ctx.fill();
  ctx.fillStyle = "#24252A";
  ctx.fillRect(w / 2 - 30, h * 0.78, 60, 34);
  ctx.fillStyle = "#fff";
  ctx.font = "600 14px sans-serif";
  ctx.fillText(`${racingKmh(state.v)} km/h  lap ${racingLap(state)}/2`, 12, 22);
}

export const racingGame: ArcadeGame<RacingState, ArcadeInputEvent | null> = {
  key: "racing",
  runTicks: RACING_RUN_TICKS,
  init: racingInit,
  step: racingStep,
  isOver: racingIsOver,
  score: racingScore,
  draw: drawPlain,
  inputRanges: RACING_INPUT_RANGES,
};

/** racingRev 2: the lights, then the race (the run is the lights longer). */
export function racingInitV2(seed: number): RacingState {
  return { ...racingInit(seed), rev: RACING_REV_2 };
}
export const racingGameV2: ArcadeGame<RacingState, ArcadeInputEvent | null> = {
  ...racingGame,
  runTicks: RACING_V2_RUN_TICKS,
  init: racingInitV2,
};

/** racingRev 3: racingRev 2's start and stick, the softer gravel and the pace score. */
export function racingInitV3(seed: number): RacingState {
  return { ...racingInit(seed), rev: RACING_REV_3, offFrom: 0, rec: 0 };
}
export const racingGameV3: ArcadeGame<RacingState, ArcadeInputEvent | null> = {
  ...racingGameV2,
  init: racingInitV3,
};

/** racingRev 4: racingRev 3's car on the three named circuits. */
export function racingInitV4(seed: number): RacingState {
  return { ...racingInit(seed), rev: RACING_REV_4, offFrom: 0, rec: 0 };
}
export const racingGameV4: ArcadeGame<RacingState, ArcadeInputEvent | null> = {
  ...racingGameV2,
  init: racingInitV4,
};
/** racingRev 5: racingRev 4's play; the score reads the state's revision. */
export function racingInitV5(seed: number): RacingState {
  return { ...racingInit(seed), rev: RACING_REV_5, offFrom: 0, rec: 0 };
}
export const racingGameV5: ArcadeGame<RacingState, ArcadeInputEvent | null> = {
  ...racingGameV2,
  init: racingInitV5,
};

/** racingRev 6: racingRev 5's car and circuits with push-to-pass and the lanes, scored on the finish. */
export function racingInitV6(seed: number): RacingState {
  return { ...racingInit(seed), rev: RACING_REV_6, offFrom: 0, rec: 0, alt: 0, alts: 0, push: 0, pushAt: 0, splits: [] };
}
export const racingGameV6: ArcadeGame<RacingState, ArcadeInputEvent | null> = {
  ...racingGameV2,
  init: racingInitV6,
  inputRanges: RACING_V6_INPUT_RANGES,
};

/** racingRev 7: racingRev 6's race with clean exits and every circuit one length of race. */
export function racingInitV7(seed: number): RacingState {
  return { ...racingInitV6(seed), rev: RACING_REV_7, carry: 0, surge: 0, exits: 0, shorts: 0, exitAt: 0, exitOf: 0 };
}
export const racingGameV7: ArcadeGame<RacingState, ArcadeInputEvent | null> = { ...racingGameV6, init: racingInitV7 };

/** The game for a stored stamp (unstamped and 1: racingRev 1; 2: the lights start and the softer joystick; 3: the softer gravel and the pace score). */
export function racingGameFor(rev?: number | null, lv?: RacingLevelSettings | null): ArcadeGame<RacingState, ArcadeInputEvent | null> {
  const r = rev ?? 1;
  if (lv && r >= RACING_REV_4) return racingLevelGame(lv, r >= RACING_REV_7 ? RACING_REV_7 : r >= RACING_REV_6 ? RACING_REV_6 : r >= RACING_REV_5 ? RACING_REV_5 : RACING_REV_4);
  return r >= RACING_REV_7 ? racingGameV7 : r >= RACING_REV_6 ? racingGameV6 : r >= RACING_REV_5 ? racingGameV5 : r >= RACING_REV_4 ? racingGameV4 : r >= RACING_REV_3 ? racingGameV3 : r >= RACING_REV_2 ? racingGameV2 : racingGame;
}

/** A stored level's settings, whole numbers only (a malformed stamp plays as Normal). */
export function racingLevelOf(raw: unknown): RacingLevelSettings | null {
  if (!raw || typeof raw !== "object") return null;
  const o = raw as Record<string, unknown>;
  const n = (k: string) => (typeof o[k] === "number" && Number.isFinite(o[k]) ? Math.trunc(o[k] as number) : null);
  const keep = n("keep");
  const road = n("road");
  const kerb = n("kerb");
  const wall = n("wall");
  const tight = n("tight");
  const aids = n("aids");
  if (keep === null || road === null || kerb === null || wall === null || tight === null || aids === null) return null;
  const pace = Array.isArray(o["pace"]) && o["pace"].length === RACING_CIRCUITS.length && o["pace"].every((p) => typeof p === "number" && Number.isFinite(p)) ? (o["pace"] as number[]).map((p) => Math.trunc(p)) : null;
  const spread = n("spread");
  const tightBy = Array.isArray(o["tightBy"]) && o["tightBy"].length === RACING_CIRCUITS.length && o["tightBy"].every((t) => typeof t === "number" && Number.isFinite(t)) ? (o["tightBy"] as number[]).map((t) => Math.trunc(t)) : null;
  const cleanFull = n("cleanFull");
  const time = Array.isArray(o["time"]) && o["time"].length === RACING_CIRCUITS.length && o["time"].every((t) => typeof t === "number" && Number.isFinite(t)) ? (o["time"] as number[]).map((t) => Math.trunc(t)) : null;
  const mouth = n("mouth");
  return { keep, road, kerb, wall, tight, ...(tightBy ? { tightBy } : {}), aids, ...(pace ? { pace } : {}), ...(spread !== null && spread > 0 ? { spread } : {}), ...(cleanFull !== null && cleanFull > 0 ? { cleanFull } : {}), ...(time ? { time } : {}), ...(mouth !== null && mouth > 0 ? { mouth } : {}), ...(o["name"] === "easy" || o["name"] === "hard" || o["name"] === "expert" ? { name: o["name"] } : {}) };
}

const levelGames = new Map<string, ArcadeGame<RacingState, ArcadeInputEvent | null>>();
/** racingRev 4 at a level: the same game with the level's settings in its state (cached per settings). */
function racingLevelGame(lv: RacingLevelSettings, rev: number = RACING_REV_4): ArcadeGame<RacingState, ArcadeInputEvent | null> {
  const own = racingLevelOf(lv);
  const v5 = rev >= RACING_REV_5;
  const v6 = rev >= RACING_REV_6;
  const v7 = rev >= RACING_REV_7;
  if (!own) return v7 ? racingGameV7 : v6 ? racingGameV6 : v5 ? racingGameV5 : racingGameV4;
  const key = `${v7 ? 7 : v6 ? 6 : v5 ? 5 : 4}:${JSON.stringify(own)}`;
  let game = levelGames.get(key);
  if (!game) {
    game = v7 ? { ...racingGameV7, init: (seed: number) => ({ ...racingInitV7(seed), lv: own }) } : v6 ? { ...racingGameV6, init: (seed: number) => ({ ...racingInitV6(seed), lv: own }) } : v5 ? { ...racingGameV5, init: (seed: number) => ({ ...racingInitV5(seed), lv: own }) } : { ...racingGameV4, init: (seed: number) => ({ ...racingInitV4(seed), lv: own }) };
    levelGames.set(key, game);
  }
  return game;
}
