/**
 * Downhill (Sports, Dec 2026; docs/arcade-standard/downhill.md): a slalom down a seeded course on the arcade engine,
 * born on the arcade scoring standard (`downhillRev` 1). The first half: written and proved, unregistered.
 *
 * You are a skier. The course is a long run of 24 gates (two poles each) down a hill between two snow fences, and ten
 * gold flags placed off the straight line between gates. You lean left or right; the skier carves sideways at a speed
 * set by the lean and runs downhill under gravity, held back by drag and by carving (the harder you carve, the more
 * speed you lose). Pass between a gate's poles to take it; a pole you clip slows you and bounces you off; a fence
 * stops your sideways run and costs speed. Reach the finish line, or the clock stops you at 60 s.
 *
 * Rooms are identical for every player: the whole course (every gate's place, every gold flag's place, the finish and
 * the par time) is dealt at init from the seed (`downhillPlan`); nothing in the run depends on the player but the
 * player's own skier.
 *
 * Input (one event a tick, the phone's log): kind 7 (ARCADE_INPUT_DRAG), `a` = the lean, −64 (hard left) … 64 (hard
 * right), 0 straight. The phone turns a drag (the finger's sideways offset from where it went down), the arrow keys
 * or, behind one permission tap, the phone's tilt into a lean and sends it only on ticks where it changes; the sim
 * holds it in between. Every control writes the same lean, so a replay never knows which one made it.
 *
 * The pole push and the tuck (Joe's gallery, #724, signed off 14 Dec 2026): kind 10 (ARCADE_INPUT_BUTTON), `a` = 1 a
 * pole push (the phone's quick swipe down, or ↑ / Space), 2 tuck (a finger held down and still, or ↓ held), 3 stand
 * up (the finger lifted, or ↓ released).
 *  - The push: while the skis run flat (|sideways| ≤ DH_FLAT_VX) a ring closes round the boots on the skier's beat:
 *    it first meets DH_BEAT_FIRST ticks after the skis went flat, then every DH_BEAT ticks. A push within
 *    DH_PUSH_FULL ticks of a meeting adds the level's `push` to the speed down the hill, within DH_PUSH_HALF ticks
 *    half of it, further off nothing; one push a beat. Mid-carve (the skis not flat) a push does nothing.
 *  - The tuck: tucked, the drag is set from the level's `tuckTop` (more speed) and the sideways speed follows the lean
 *    at `tuckTurn` (wider turns). Any change of lean ends it (sliding the finger leans and stands him up), and so does
 *    a push.
 *
 * Ghosts (later, not this half): other players' runs would be drawn from their stored logs replayed on this same
 * seed, display only, never touching this sim (see the note in src/puzzles/downhill.tsx).
 *
 * Scoring (downhillRev 1, the arcade standard; 200 in all): Gates 130 on a straight line of the 24 gates passed; Gold
 * flags 30 (3 for each of the 10); Speed 40, only on a finished run: full at the course's par time or better, 0 three
 * seconds after par (DH_SPEED_GAP; Joe, 13 Dec 2026: as Slipstream's, not at the buzzer), a straight line between. Any
 * run that played scores at least 1; no input scores 0.
 *
 * Integer maths only: positions and speeds in 1/256 px, distances through the engine's isqrt, no floats, no wall
 * clock, the engine's PRNG for the deal. `step` is pure.
 */
import type { Level } from "@/lib/levels/levels";
import { ARCADE_INPUT_BUTTON, ARCADE_INPUT_DRAG, clampInt, inputRange, rngBelow, type ArcadeGame, type ArcadeInputEvent } from "./engine";
import { stdEach, stdLine, stdPart, stdScore, stdSpeedInt, stdSum, type StdPart, type StdSpec } from "./arcadeStandard";
import { hashInts } from "./cards/cards";
import { DR_EV, DR_FOLD, DR_HALF, DR_MISS_TICKS, DR_RUN_TICKS, downhillRaceDeal, skiCos, skiSin, skiStart, skiTick, type DownhillRacePlan, type SkiBody } from "./downhillRace";

/** downhillRev 1 (Dec 2026): gates, gold flags and speed. Stored rounds replay on it. */
export const DOWNHILL_REV_V1 = 1;
/**
 * downhillRev 2 (22 Dec 2026, the agreed gameplay, docs/gameplay/games/downhill.md): a race against the clock. No gold
 * flags and no gate points: a missed gate adds time, a clipped one costs speed (as before). The course is 150 (up to
 * 149 by how far down for a run that never finishes) and the adjusted time 50.
 */
export const DOWNHILL_REV_V2 = 2;
/**
 * downhillRev 3 (23 Dec 2026, the long mountain, docs/gameplay/games/downhill.md): the same race down a hill 1,700 m long
 * and 700 m high. The slope changes under the skis (glides of 15° to pitches of 35°) and sets how fast they run; the
 * course is 30 m wide with 40 to 60 gates, on a 120 s clock. A small lean keeps the tuck.
 */
export const DOWNHILL_REV_V3 = 3;
/**
 * downhillRev 4 (26 Dec 2026, the clean run, docs/gameplay/games/downhill.md): the same skis on a hill 1,050 m long, 25 to 36
 * gates and a 75 s clock. Every gate taken without touching a pole pays (Clean gates 60), the course is 100 and the
 * adjusted time 40, so a fast run with gates missed is never a full one. Open stretches and linked runs come in a dealt order.
 */
export const DOWNHILL_REV_V4 = 4;
/**
 * downhillRev 5 (31 Dec 2026, the race; docs/build-dec-2026/races-final-dec31.md): one long steep mountain in six parts on a 90 s
 * clock, on skis with weight (downhillRace.ts owns the skis and the deal). The finish pays 150 and the time 50 against a proved best run,
 * whose time at the end of each part is dealt with the seed.
 */
export const DOWNHILL_REV_V5 = 5;
/**
 * downhillRev 6 (2 Jan 2027, docs/arcade-standard/downhill.md "Levels that are steps"): the same race, the same skis and the same scoring on
 * mountains that ask for more at each level (downhillRace.ts DOWNHILL_LEVELS_V6), each level with its own proved deal.
 */
export const DOWNHILL_REV = 6;

/* ---- downhillRev 4's Trial values (Joe tunes these; the levels' own are in DOWNHILL_LEVELS_V4) ---- */
/** The course's length (px: 1,050 m), the same on every deal. */
export const DH4_LENGTH = 21000;
/** The run's clock (ticks: 75 s). */
export const DH4_RUN_TICKS = 75 * 60;
/** The three parts: the course, the clean gates and the time. */
export const DH4_COURSE_MAX = 100;
export const DH4_CLEAN_MAX = 60;
export const DH4_TIME_MAX = 40;
/** The most of the course's share a run that never finishes can have. */
export const DH4_UNFINISHED_MAX = 99;
/** The time part: none of it left this many ticks after par (20 s, so 2 points a second). */
export const DH4_TIME_GAP = 1200;
/**
 * Each missed gate still adds this to the time (ticks: 2 s). Rooms place finishers by their adjusted time, so the points a
 * missed gate loses are not enough on their own: without it the first to cut the sharpest gates would win the round.
 */
export const DH4_MISS_TICKS = 120;
/** The hill: three pitches and three glides in turn (35° to 15° again), so every hill falls the same 433 m. */
export const DH4_PITCHES = [430, 520, 700] as const;
export const DH4_GLIDES = [268, 268, 290] as const;
/** Gates in an open stretch, almost in line (so two long gaps to tuck or push down). */
export const DH4_OPEN_GATES = 3;

/* ---- downhillRev 3's Trial values (Joe tunes these; the levels' own are in DOWNHILL_LEVELS_V3) ---- */
/** The course's length (px: 1,700 m at 20 px a metre), the same on every deal. */
export const DH3_LENGTH = 34000;
/** The slope's width, fence net to fence net at the scenery's edge (px: 30 m), on the same centre line as before. */
export const DH3_W = 600;
/** The run's clock (ticks: 120 s). */
export const DH3_RUN_TICKS = 120 * 60;
/** The time part: none of it left this many ticks after par (25 s, so 2 points a second). */
export const DH3_TIME_GAP = 1500;
/** Each missed gate adds this to the time (ticks: 2 s; at 1 s a perfect skier gains by leaving out the sharpest gates). */
export const DH3_MISS_TICKS = 120;
/** The first gate's distance down the hill and the finish's past the last gate (px). */
export const DH3_FIRST_GATE = 700;
export const DH3_FINISH_AFTER = 600;
/**
 * The hill: its sections' slopes (metres down for each 1,000 along), a steep pitch then a glide in turn, each list dealt in a
 * seeded order. 268 is 15°, 700 is 35°. Every deal has all eight, so every hill falls the same 700 m.
 */
export const DH3_PITCHES = [430, 490, 550, 700] as const;
export const DH3_GLIDES = [268, 268, 290, 298] as const;
/** One section rolls into the next over this far (px: 40 m). */
export const DH3_ROLL = 800;
/** The slope the levels' `grav`, `top` and `tuckTop` are set for (their average): steeper runs faster, flatter slower. */
export const DH3_SLOPE_REF = 412;
/** Tucked, a lean up to this keeps the tuck (full lean is 64); a harder one stands him up. */
export const DH3_TUCK_LEAN = 26;
/** The skis run flat while the sideways speed is at most this. */
export const DH3_FLAT_VX = 136;

/* ---- downhillRev 2's Trial values (Joe tunes these) ---- */
/** Each missed gate adds this to the time (ticks: 1 s). */
export const DH2_MISS_TICKS = 60;
/** Splits are taken as this many gates are behind. */
export const DH2_SPLITS = [8, 16] as const;
/** The course's share (a finish) and the most a run that never finishes can have of it. */
export const DH2_COURSE_MAX = 150;
export const DH2_UNFINISHED_MAX = 149;
/** The adjusted time's share: all of it at par or faster, none this many ticks after par (10 s, so 5 points a second). */
export const DH2_TIME_MAX = 50;
export const DH2_TIME_GAP = 600;
/** Gates in one linked run of turns (so three tight gaps). */
export const DH2_LINK_GATES = 4;

/* ================================ World ================================ */

/** The view (world px): the course scrolls up through it. */
export const DH_W = 390;
export const DH_H = 720;
/** The HUD band at the top of the view. */
export const DH_TOP = 60;
/** The skier is drawn this far below the HUD band (the camera looks downhill). */
export const DH_CAM = 170;
/** 60 s. */
export const DH_RUN_TICKS = 60 * 60;

export const DH_GATES = 24;
export const DH_GOLD = 10;
/** The skier's radius (drawn and collided alike). */
export const DH_SKIER_R = 8;
/** A pole's radius (0.05 m: the 3D view's pole is drawn this thick, so what is seen is what collides). */
export const DH_POLE_R = 1;
/**
 * A gate side's flag panel (the gallery's: the inner pole, a numbered cloth and an outer pole 0.78 m out): solid like a
 * pole, from the inner pole's centre this far out from the gate (whole px), so the drawn panel and outer pole collide.
 */
export const DH_PANEL_W = 16;
/** A gold flag's pickup radius (taken when the skier's centre comes within it + the skier's). */
export const DH_GOLD_R = 7;
/** The snow fences: the skier's centre stays between these (whole px). */
export const DH_FENCE_L = 26 + DH_SKIER_R;
export const DH_FENCE_R = DH_W - 26 - DH_SKIER_R;
export const DH_START_X = 195;
/** The first gate's distance down the hill (px) and the finish's distance past the last gate. */
export const DH_FIRST_GATE = 420;
export const DH_FINISH_AFTER = 320;
/** The push off the start: the skier's speed at tick 0 (1/256 px a tick). */
export const DH_START_VY = 256;
/** The slowest the skier ever goes (1/256 px a tick). */
export const DH_MIN_VY = 192;

export const DH_INPUT_LEAN = ARCADE_INPUT_DRAG;
export const DH_LEAN_MAX = 64;
/** Kind 10: `a` = DH_PUSH (a pole push), DH_TUCK (tuck), DH_STAND (stand up). */
export const DH_INPUT_ACT = ARCADE_INPUT_BUTTON;
export const DH_PUSH = 1;
export const DH_TUCK = 2;
export const DH_STAND = 3;
/** The skis run flat while the sideways speed is at most this (1/256 px a tick). */
export const DH_FLAT_VX = 96;
/** The push ring's first meeting, ticks after the skis went flat, then one every DH_BEAT ticks (0.4 s, 0.73 s). */
export const DH_BEAT_FIRST = 24;
export const DH_BEAT = 44;
/** A push this close (ticks) to a meeting is full; this close, half; further off, nothing. */
export const DH_PUSH_FULL = 4;
export const DH_PUSH_HALF = 10;

/* ================================ Levels ================================ */

/** A level's course and skis, as plain data (Joe tunes these himself). Speeds in 1/256 px a tick, places in px. */
export interface DownhillLevel {
  /** Between a gate's two pole centres, px. */
  gateW: number;
  /** Sideways from one gate's centre to the next, px [least, most]. */
  swing: readonly [number, number];
  /** Down the hill from one gate to the next, px [least, most]. */
  spacing: readonly [number, number];
  /** A gold flag's distance off the straight line between its two gates, px [least, most]. */
  goldOff: readonly [number, number];
  /** Gravity: speed gained a tick. */
  grav: number;
  /** Top speed running straight (the drag is set from it). */
  top: number;
  /** Sideways speed at full lean. */
  lat: number;
  /** How fast the sideways speed follows the lean, a tick. */
  turn: number;
  /** Speed lost to carving: |sideways| × carve ÷ 4096 a tick. */
  carve: number;
  /** The speed part's par: the course's length ÷ this speed, in ticks. */
  parSpeed: number;
  /** A full pole push's speed down the hill (a half push gives half). */
  push: number;
  /** Tucked: the top speed running straight, and the turn rate. */
  tuckTop: number;
  tuckTurn: number;
}

export const DOWNHILL_LEVELS: Readonly<Record<Level, DownhillLevel>> = {
  easy: { gateW: 124, swing: [40, 110], spacing: [300, 360], goldOff: [26, 44], grav: 7, top: 1152, lat: 832, turn: 89, carve: 20, parSpeed: 1045, push: 96, tuckTop: 1376, tuckTurn: 49 },
  normal: { gateW: 100, swing: [60, 140], spacing: [270, 330], goldOff: [30, 52], grav: 8, top: 1280, lat: 800, turn: 76, carve: 22, parSpeed: 1100, push: 104, tuckTop: 1536, tuckTurn: 42 },
  hard: { gateW: 86, swing: [76, 150], spacing: [250, 310], goldOff: [32, 56], grav: 9, top: 1408, lat: 896, turn: 83, carve: 24, parSpeed: 1100, push: 112, tuckTop: 1688, tuckTurn: 46 },
  expert: { gateW: 76, swing: [84, 156], spacing: [235, 295], goldOff: [30, 50], grav: 10, top: 1440, lat: 960, turn: 89, carve: 24, parSpeed: 1105, push: 112, tuckTop: 1728, tuckTurn: 49 },
};

/** A downhillRev 2 level: its runs of linked turns, tighter down the hill than the rest of the course. */
export interface DownhillLevelV2 extends DownhillLevel {
  /** How many linked runs the course has, one in each equal share of it. */
  links: number;
  /** Down the hill between linked gates, and their swing, px [least, most]. */
  linkSpacing: readonly [number, number];
  linkSwing: readonly [number, number];
}

/** downhillRev 2's levels (Trial): the same skis and gate widths, tighter spacing and more linked turns level by level. */
export const DOWNHILL_LEVELS_V2: Readonly<Record<Level, DownhillLevelV2>> = {
  easy: { ...DOWNHILL_LEVELS.easy, spacing: [310, 370], swing: [40, 105], links: 0, linkSpacing: [310, 370], linkSwing: [40, 105], parSpeed: 1130 },
  normal: { ...DOWNHILL_LEVELS.normal, links: 1, linkSpacing: [225, 250], linkSwing: [50, 80], parSpeed: 1200 },
  hard: { ...DOWNHILL_LEVELS.hard, links: 2, linkSpacing: [205, 230], linkSwing: [50, 80], parSpeed: 1240 },
  expert: { ...DOWNHILL_LEVELS.expert, links: 3, linkSpacing: [190, 215], linkSwing: [54, 84], parSpeed: 1260 },
};

/** A downhillRev 3 level: `spacing` and `linkSpacing` are shares (the gaps are scaled so every course is DH3_LENGTH long). */
export interface DownhillLevelV3 extends DownhillLevelV2 {
  gates: number;
  /** Par: a straight, standing run down this hill, times this ÷ 1,000. */
  parPace: number;
}

/** downhillRev 3's levels (Trial): more gates, tighter and with more linked turns level by level, on the same hill. */
export const DOWNHILL_LEVELS_V3: Readonly<Record<Level, DownhillLevelV3>> = {
  easy: { gates: 40, gateW: 132, swing: [90, 210], spacing: [760, 920], goldOff: [0, 0], links: 0, linkSpacing: [760, 920], linkSwing: [90, 210], grav: 10, top: 1660, lat: 1088, turn: 64, carve: 18, push: 144, tuckTop: 1880, tuckTurn: 34, parSpeed: 0, parPace: 928 },
  normal: { gates: 48, gateW: 112, swing: [120, 260], spacing: [650, 790], goldOff: [0, 0], links: 2, linkSpacing: [470, 550], linkSwing: [100, 170], grav: 10, top: 1940, lat: 1216, turn: 66, carve: 20, push: 160, tuckTop: 2230, tuckTurn: 36, parSpeed: 0, parPace: 962 },
  hard: { gates: 54, gateW: 98, swing: [140, 280], spacing: [590, 730], goldOff: [0, 0], links: 4, linkSpacing: [430, 500], linkSwing: [104, 176], grav: 11, top: 2200, lat: 1376, turn: 78, carve: 18, push: 176, tuckTop: 2480, tuckTurn: 42, parSpeed: 0, parPace: 1010 },
  expert: { gates: 60, gateW: 88, swing: [150, 270], spacing: [550, 680], goldOff: [0, 0], links: 6, linkSpacing: [400, 460], linkSwing: [110, 180], grav: 13, top: 2500, lat: 1536, turn: 96, carve: 17, push: 192, tuckTop: 2800, tuckTurn: 54, parSpeed: 0, parPace: 1082 },
};

/** A downhillRev 4 level: as downhillRev 3's, with stretches of open gates, almost in line. */
export interface DownhillLevelV4 extends DownhillLevelV3 {
  /** How many open stretches the course has. */
  opens: number;
  /** Down the hill between an open stretch's gates (a share, as `spacing`), and their swing, px [least, most]. */
  openSpacing: readonly [number, number];
  openSwing: readonly [number, number];
}

/** downhillRev 4's levels (Trial): downhillRev 3's skis, gate widths and rhythm, on the shorter hill. */
export const DOWNHILL_LEVELS_V4: Readonly<Record<Level, DownhillLevelV4>> = {
  easy: { ...DOWNHILL_LEVELS_V3.easy, gates: 25, links: 0, opens: 2, openSpacing: [900, 1040], openSwing: [20, 70], parPace: 956 },
  normal: { ...DOWNHILL_LEVELS_V3.normal, gates: 30, links: 2, opens: 2, openSpacing: [780, 920], openSwing: [20, 70], parPace: 990 },
  hard: { ...DOWNHILL_LEVELS_V3.hard, gates: 33, links: 3, opens: 2, openSpacing: [720, 860], openSwing: [20, 70], parPace: 1040 },
  expert: { ...DOWNHILL_LEVELS_V3.expert, gates: 36, links: 4, opens: 2, openSpacing: [680, 810], openSwing: [20, 70], parPace: 1114 },
};

/** What a stamp's race is played on: its fences (where the skier's centre stops), clock, gates and penalties. */
export interface DownhillWorld {
  fenceL: number;
  fenceR: number;
  runTicks: number;
  missTicks: number;
  timeGap: number;
  flatVx: number;
  /** The points for a finish, and the most without one; for the clean gates (downhillRev 4); and for the adjusted time. */
  courseMax: number;
  unfinishedMax: number;
  cleanMax: number;
  timeMax: number;
}
const WORLD_V1: DownhillWorld = { fenceL: DH_FENCE_L, fenceR: DH_FENCE_R, runTicks: DH_RUN_TICKS, missTicks: DH2_MISS_TICKS, timeGap: DH2_TIME_GAP, flatVx: DH_FLAT_VX, courseMax: DH2_COURSE_MAX, unfinishedMax: DH2_UNFINISHED_MAX, cleanMax: 0, timeMax: DH2_TIME_MAX };
const WORLD_V3: DownhillWorld = { fenceL: DH_START_X - (DH3_W >> 1) + 26 + DH_SKIER_R, fenceR: DH_START_X + (DH3_W >> 1) - 26 - DH_SKIER_R, runTicks: DH3_RUN_TICKS, missTicks: DH3_MISS_TICKS, timeGap: DH3_TIME_GAP, flatVx: DH3_FLAT_VX, courseMax: DH2_COURSE_MAX, unfinishedMax: DH2_UNFINISHED_MAX, cleanMax: 0, timeMax: DH2_TIME_MAX };
const WORLD_V4: DownhillWorld = { ...WORLD_V3, runTicks: DH4_RUN_TICKS, missTicks: DH4_MISS_TICKS, timeGap: DH4_TIME_GAP, courseMax: DH4_COURSE_MAX, unfinishedMax: DH4_UNFINISHED_MAX, cleanMax: DH4_CLEAN_MAX, timeMax: DH4_TIME_MAX };
/** The race: `timeGap` is not used (its time part runs from the deal's par to the end of the clock). */
const WORLD_V5: DownhillWorld = { ...WORLD_V3, fenceL: DH_START_X - DR_HALF, fenceR: DH_START_X + DR_HALF, runTicks: DR_RUN_TICKS, missTicks: DR_MISS_TICKS, timeGap: 0 };
export function downhillWorld(rev: number): DownhillWorld {
  return rev >= DOWNHILL_REV_V5 ? WORLD_V5 : rev >= DOWNHILL_REV_V4 ? WORLD_V4 : downhillMountain(rev) ? WORLD_V3 : WORLD_V1;
}

/** The gates a split is taken at: a third and two thirds of the way through them (8 and 16 of 24). */
export function downhillSplitGates(gates: number): readonly [number, number] {
  return [Math.trunc(gates / 3), Math.trunc((2 * gates) / 3)];
}

/** The level a run was dealt at (absent on a deal = Normal). */
export function downhillLevelOf(level?: Level | null): Level {
  return level && level !== "normal" && level in DOWNHILL_LEVELS ? level : "normal";
}

/* ================================ The deal ================================ */

/** A gate: its centre (whole px across) and its line down the hill (whole px). */
export interface DownhillGate {
  x: number;
  y: number;
  /** downhillRev 5: half this gate, its middle to a pole (px); its part of the mountain; 1 a slalom gate (single poles). */
  hw?: number;
  part?: number;
  pole?: 1;
  /** downhillRev 5: on one way of a fork only, and beside the next gate (either will do). */
  way?: 1 | 2;
  twin?: 1;
}
export interface DownhillGold {
  x: number;
  y: number;
}
export interface DownhillPlan {
  gates: readonly DownhillGate[];
  gold: readonly DownhillGold[];
  /** The finish line, px down the hill. */
  finish: number;
  /** The speed part's par, ticks. */
  par: number;
  /** downhillRev 3 on: the hill's slope at places down it (y px, metres down for each 1,000 along), straight between them. */
  hill?: readonly DownhillSlope[];
  /** downhillRev 3 on: par at each split's gate, ticks. */
  parSplits?: readonly number[];
  /** downhillRev 5: the mountain as its skis read it: the parts, the rolls' lips, the trees, the slopes. */
  race?: DownhillRacePlan;
}
export interface DownhillSlope {
  y: number;
  g: number;
}

function draw(rng: number, lo: number, hi: number): { rng: number; v: number } {
  const r = rngBelow(rng, hi - lo + 1);
  return { rng: r.state, v: lo + r.value };
}

/** The whole course, from the seed and the level alone. */
export function downhillPlan(seed: number, levelName: Level = "normal"): DownhillPlan & { rng: number } {
  const lv = DOWNHILL_LEVELS[downhillLevelOf(levelName)];
  let rng = (seed ^ 0x5d1e) | 0;
  const half = lv.gateW >> 1;
  const lo = DH_FENCE_L + half + 12;
  const hi = DH_FENCE_R - half - 12;
  const gates: DownhillGate[] = [];
  let r = rngBelow(rng, 2);
  rng = r.state;
  let dir = r.value === 0 ? -1 : 1;
  let x = DH_START_X;
  let y = DH_FIRST_GATE;
  for (let i = 0; i < DH_GATES; i++) {
    if (i > 0) {
      const sp = draw(rng, lv.spacing[0], lv.spacing[1]);
      rng = sp.rng;
      y += sp.v;
    }
    const sw = draw(rng, lv.swing[0], lv.swing[1]);
    rng = sw.rng;
    // Slalom: the gates swing from side to side; one that would leave the hill swings back the other way.
    let nx = x + dir * (i === 0 ? sw.v >> 1 : sw.v);
    if (nx < lo || nx > hi) nx = x - dir * (i === 0 ? sw.v >> 1 : sw.v);
    nx = clampInt(nx, lo, hi);
    gates.push({ x: nx, y });
    x = nx;
    dir = -dir;
  }
  // Gold flags: ten of the gaps between gates (never the first), each beside the straight line between its gates.
  const gaps: number[] = [];
  for (let i = 2; i < DH_GATES; i++) gaps.push(i);
  for (let i = 0; i < DH_GOLD; i++) {
    r = rngBelow(rng, gaps.length - i);
    rng = r.state;
    const j = i + r.value;
    const t = gaps[i]!;
    gaps[i] = gaps[j]!;
    gaps[j] = t;
  }
  const chosen = gaps.slice(0, DH_GOLD).sort((a, b) => a - b);
  const gold: DownhillGold[] = [];
  for (const g of chosen) {
    const a = gates[g - 1]!;
    const b = gates[g]!;
    const off = draw(rng, lv.goldOff[0], lv.goldOff[1]);
    rng = off.rng;
    r = rngBelow(rng, 2);
    rng = r.state;
    const side = r.value === 0 ? -1 : 1;
    gold.push({ x: clampInt(((a.x + b.x) >> 1) + side * off.v, DH_FENCE_L + 12, DH_FENCE_R - 12), y: (a.y + b.y) >> 1 });
  }
  const finish = gates[DH_GATES - 1]!.y + DH_FINISH_AFTER;
  const par = Math.trunc((finish * 256 + lv.parSpeed - 1) / lv.parSpeed);
  return { gates, gold, finish, par, rng };
}

/** downhillRev 2's course: the slalom with its linked runs, no gold flags. From the seed and the level alone. */
export function downhillPlanV2(seed: number, levelName: Level = "normal"): DownhillPlan & { rng: number } {
  const lv = DOWNHILL_LEVELS_V2[downhillLevelOf(levelName)];
  let rng = (seed ^ 0x5d2e) | 0;
  const half = lv.gateW >> 1;
  const lo = DH_FENCE_L + half + 12;
  const hi = DH_FENCE_R - half - 12;
  // Where the linked runs start: one in each equal share of the course after its first two gates.
  let linked = 0;
  const share = lv.links ? Math.trunc((DH_GATES - 2) / lv.links) : 0;
  for (let k = 0; k < lv.links; k++) {
    const r = rngBelow(rng, share - DH2_LINK_GATES + 1);
    rng = r.state;
    const start = 2 + k * share + r.value;
    for (let j = 1; j < DH2_LINK_GATES; j++) linked |= 1 << (start + j);
  }
  const gates: DownhillGate[] = [];
  const side = rngBelow(rng, 2);
  rng = side.state;
  let dir = side.value === 0 ? -1 : 1;
  let x = DH_START_X;
  let y = DH_FIRST_GATE;
  for (let i = 0; i < DH_GATES; i++) {
    const tight = (linked & (1 << i)) !== 0;
    if (i > 0) {
      const sp = tight ? draw(rng, lv.linkSpacing[0], lv.linkSpacing[1]) : draw(rng, lv.spacing[0], lv.spacing[1]);
      rng = sp.rng;
      y += sp.v;
    }
    const sw = tight ? draw(rng, lv.linkSwing[0], lv.linkSwing[1]) : draw(rng, lv.swing[0], lv.swing[1]);
    rng = sw.rng;
    const by = i === 0 ? sw.v >> 1 : sw.v;
    let nx = x + dir * by;
    if (nx < lo || nx > hi) nx = x - dir * by;
    nx = clampInt(nx, lo, hi);
    gates.push({ x: nx, y });
    x = nx;
    dir = -dir;
  }
  const finish = gates[DH_GATES - 1]!.y + DH_FINISH_AFTER;
  return { gates, gold: [], finish, par: Math.trunc((finish * 256 + lv.parSpeed - 1) / lv.parSpeed), rng };
}

/** The slope (metres down for each 1,000 along) at `y` px down the hill, straight between its places. */
export function downhillSlopeAt(hill: readonly DownhillSlope[], y: number): number {
  let a = hill[0]!;
  if (y <= a.y) return a.g;
  for (let i = 1; i < hill.length; i++) {
    const b = hill[i]!;
    if (y < b.y) return a.g + Math.trunc(((b.g - a.g) * (y - a.y)) / (b.y - a.y));
    a = b;
  }
  return a.g;
}

/** downhillRev 3's course: the hill, the slalom down it and its par. From the seed and the level alone. */
export function downhillPlanV3(seed: number, levelName: Level = "normal"): DownhillPlan & { rng: number } {
  const lv = DOWNHILL_LEVELS_V3[downhillLevelOf(levelName)];
  const w = WORLD_V3;
  const n = lv.gates;
  let rng = (seed ^ 0x5d3e) | 0;
  const deal = (from: readonly number[]): number[] => {
    const out = [...from];
    for (let i = out.length - 1; i > 0; i--) {
      const r = rngBelow(rng, i + 1);
      rng = r.state;
      const t = out[i]!;
      out[i] = out[r.value]!;
      out[r.value] = t;
    }
    return out;
  };
  // The hill: a pitch, then a glide, four times over, each rolling into the next.
  const pitches = deal(DH3_PITCHES);
  const glides = deal(DH3_GLIDES);
  const each = Math.trunc(DH3_LENGTH / (2 * pitches.length));
  const hill: DownhillSlope[] = [];
  for (let i = 0; i < 2 * pitches.length; i++) {
    const g = i % 2 ? glides[i >> 1]! : pitches[i >> 1]!;
    if (i > 0) hill.push({ y: i * each + (DH3_ROLL >> 1), g });
    else hill.push({ y: 0, g });
    if (i < 2 * pitches.length - 1) hill.push({ y: (i + 1) * each - (DH3_ROLL >> 1), g });
  }
  hill.push({ y: DH3_LENGTH, g: hill[hill.length - 1]!.g });

  // Where the linked runs start: one in each equal share of the course after its first two gates.
  const linked = new Set<number>();
  const share = lv.links ? Math.trunc((n - 2) / lv.links) : 0;
  for (let k = 0; k < lv.links; k++) {
    const r = rngBelow(rng, share - DH2_LINK_GATES + 1);
    rng = r.state;
    for (let j = 1; j < DH2_LINK_GATES; j++) linked.add(2 + k * share + r.value + j);
  }
  // The gaps between gates, then scaled so the finish is DH3_LENGTH down every course.
  const gaps: number[] = [0];
  let sum = 0;
  for (let i = 1; i < n; i++) {
    const [lo, hi] = linked.has(i) ? lv.linkSpacing : lv.spacing;
    const sp = draw(rng, lo, hi);
    rng = sp.rng;
    sum += sp.v;
    gaps.push(sum);
  }
  const span = DH3_LENGTH - DH3_FIRST_GATE - DH3_FINISH_AFTER;
  const half = lv.gateW >> 1;
  const lo = w.fenceL + half + 12;
  const hi = w.fenceR - half - 12;
  const side = rngBelow(rng, 2);
  rng = side.state;
  let dir = side.value === 0 ? -1 : 1;
  let x = DH_START_X;
  const gates: DownhillGate[] = [];
  for (let i = 0; i < n; i++) {
    const [a, b] = linked.has(i) ? lv.linkSwing : lv.swing;
    const sw = draw(rng, a, b);
    rng = sw.rng;
    const by = i === 0 ? sw.v >> 1 : sw.v;
    let nx = x + dir * by;
    if (nx < lo || nx > hi) nx = x - dir * by;
    nx = clampInt(nx, lo, hi);
    gates.push({ x: nx, y: DH3_FIRST_GATE + Math.trunc((span * gaps[i]!) / sum) });
    x = nx;
    dir = -dir;
  }
  return { gates, gold: [], finish: DH3_LENGTH, ...parDown(lv, hill, gates, DH3_LENGTH), hill, rng };
}

/** Par: a straight, standing run down this very hill at the level's pace, and its time at each split's gate. */
function parDown(lv: DownhillLevelV3, hill: readonly DownhillSlope[], gates: readonly DownhillGate[], length: number): { par: number; parSplits: number[] } {
  const at = downhillSplitGates(gates.length).map((g) => gates[g - 1]!.y * 256);
  const splits: number[] = [];
  let y = 0;
  let vy = DH_START_VY;
  let vr = 0;
  let t = 0;
  while (y < length * 256) {
    ({ vy, vr } = downhillSpeedsV3(lv, 0, vy, 0, 0, vr, downhillSlopeAt(hill, y >> 8)));
    y += vy;
    t += 1;
    if (splits.length < at.length && y >= at[splits.length]!) splits.push(t);
  }
  const pace = (ticks: number) => Math.trunc((ticks * lv.parPace) / 1000);
  return { par: pace(t), parSplits: splits.map(pace) };
}

/** A stretch of downhillRev 4's course: 0 gates one by one, 1 a linked run, 2 an open stretch. */
const DH4_LINKED = 1;
const DH4_OPEN = 2;

/**
 * downhillRev 4's course: a hill that opens on a pitch or a glide, and gates in stretches dealt in a seeded order (linked
 * runs to stand up for, open ones to tuck or push down, the rest one by one), so where the speed is made and where it has to
 * be given up is another question on every course. From the seed and the level alone.
 */
export function downhillPlanV4(seed: number, levelName: Level = "normal"): DownhillPlan & { rng: number } {
  const lv = DOWNHILL_LEVELS_V4[downhillLevelOf(levelName)];
  const w = WORLD_V4;
  const n = lv.gates;
  let rng = (seed ^ 0x5d4e) | 0;
  const below = (k: number): number => {
    const r = rngBelow(rng, k);
    rng = r.state;
    return r.value;
  };
  const deal = (from: readonly number[]): number[] => {
    const out = [...from];
    for (let i = out.length - 1; i > 0; i--) {
      const j = below(i + 1);
      const t = out[i]!;
      out[i] = out[j]!;
      out[j] = t;
    }
    return out;
  };
  // The hill: pitches and glides in turn, each rolling into the next.
  const pitches = deal(DH4_PITCHES);
  const glides = deal(DH4_GLIDES);
  const first = below(2);
  const parts = pitches.length + glides.length;
  const each = Math.trunc(DH4_LENGTH / parts);
  const hill: DownhillSlope[] = [];
  for (let i = 0; i < parts; i++) {
    const g = (i + first) % 2 ? glides[i >> 1]! : pitches[i >> 1]!;
    hill.push({ y: i > 0 ? i * each + (DH3_ROLL >> 1) : 0, g });
    hill.push({ y: i < parts - 1 ? (i + 1) * each - (DH3_ROLL >> 1) : DH4_LENGTH, g });
  }

  // The stretches after the first two gates, never three linked runs on end. `kind[i]` is the gap down to gate i.
  const alone = n - 2 - lv.links * DH2_LINK_GATES - lv.opens * DH4_OPEN_GATES;
  const stretches = [...Array<number>(lv.links).fill(DH4_LINKED), ...Array<number>(lv.opens).fill(DH4_OPEN), ...Array<number>(alone).fill(0)];
  let order = deal(stretches);
  for (let i = 0; i < 20 && order.some((k, j) => k === DH4_LINKED && order[j + 1] === k && order[j + 2] === k); i++) order = deal(stretches);
  const kind: number[] = [0, 0];
  for (const k of order) {
    kind.push(0);
    for (let j = 1; j < (k === DH4_LINKED ? DH2_LINK_GATES : k === DH4_OPEN ? DH4_OPEN_GATES : 1); j++) kind.push(k);
  }

  // The gaps between gates, then scaled so the finish is DH4_LENGTH down every course.
  const gaps: number[] = [0];
  let sum = 0;
  for (let i = 1; i < n; i++) {
    const [least, most] = kind[i] === DH4_LINKED ? lv.linkSpacing : kind[i] === DH4_OPEN ? lv.openSpacing : lv.spacing;
    sum += least + below(most - least + 1);
    gaps.push(sum);
  }
  const span = DH4_LENGTH - DH3_FIRST_GATE - DH3_FINISH_AFTER;
  const half = lv.gateW >> 1;
  const lo = w.fenceL + half + 12;
  const hi = w.fenceR - half - 12;
  let dir = below(2) === 0 ? -1 : 1;
  let x = DH_START_X;
  const gates: DownhillGate[] = [];
  for (let i = 0; i < n; i++) {
    const [least, most] = kind[i] === DH4_LINKED ? lv.linkSwing : kind[i] === DH4_OPEN ? lv.openSwing : lv.swing;
    const swing = least + below(most - least + 1);
    const by = i === 0 ? swing >> 1 : swing;
    let nx = x + dir * by;
    if (nx < lo || nx > hi) nx = x - dir * by;
    nx = clampInt(nx, lo, hi);
    gates.push({ x: nx, y: DH3_FIRST_GATE + Math.trunc((span * gaps[i]!) / sum) });
    x = nx;
    dir = -dir;
  }
  return { gates, gold: [], finish: DH4_LENGTH, ...parDown(lv, hill, gates, DH4_LENGTH), hill, rng };
}

/* ================================ Motion ================================ */

/**
 * downhillRev 3's skis for one tick on a slope of `g`: as downhillSpeeds, with the pull down the hill following the slope
 * (so the speed it settles at does too), kept to 1/64 of a unit (`vr` carries the part left over).
 */
export function downhillSpeedsV3(lv: DownhillLevel, vx: number, vy: number, lean: number, tuck: number, vr: number, g: number): { vx: number; vy: number; vr: number } {
  const want = downhillLatTarget(lv, lean);
  const turn = tuck ? lv.tuckTurn : lv.turn;
  const top = tuck ? lv.tuckTop : lv.top;
  let nvx = vx;
  if (nvx < want) nvx = Math.min(want, nvx + turn);
  else if (nvx > want) nvx = Math.max(want, nvx - turn);
  const pull = Math.trunc((lv.grav * 64 * g) / DH3_SLOPE_REF);
  const drag = Math.trunc((vy * vy * 64) / Math.trunc((top * top) / lv.grav));
  const carve = ((nvx < 0 ? -nvx : nvx) * lv.carve) >> 6;
  const total = vr + pull - drag - carve;
  const nvy = vy + (total >> 6);
  return nvy <= DH_MIN_VY ? { vx: nvx, vy: DH_MIN_VY, vr: 0 } : { vx: nvx, vy: nvy, vr: total & 63 };
}

/** The sideways speed a lean asks for. */
export function downhillLatTarget(lv: DownhillLevel, lean: number): number {
  return Math.trunc((clampInt(lean, -DH_LEAN_MAX, DH_LEAN_MAX) * lv.lat) / DH_LEAN_MAX);
}

/** One tick of the skis (no gates, fences or poles): the new sideways and downhill speeds (tucked: `tuck` 1). */
export function downhillSpeeds(lv: DownhillLevel, vx: number, vy: number, lean: number, tuck = 0): { vx: number; vy: number } {
  const want = downhillLatTarget(lv, lean);
  const turn = tuck ? lv.tuckTurn : lv.turn;
  const top = tuck ? lv.tuckTop : lv.top;
  let nvx = vx;
  if (nvx < want) nvx = Math.min(want, nvx + turn);
  else if (nvx > want) nvx = Math.max(want, nvx - turn);
  const drag = Math.trunc((vy * vy) / Math.trunc((top * top) / lv.grav));
  const carve = ((nvx < 0 ? -nvx : nvx) * lv.carve) >> 12;
  const nvy = Math.max(DH_MIN_VY, vy + lv.grav - drag - carve);
  return { vx: nvx, vy: nvy };
}

/** The skier's centre across the hill at the moment it crosses `lineY` (all 1/256 px), on the tick's straight move. */
export function downhillCrossX(x0: number, y0: number, x1: number, y1: number, lineY: number): number {
  if (y1 === y0) return x1;
  return x0 + Math.trunc(((x1 - x0) * (lineY - y0)) / (y1 - y0));
}

/** A gate's two pole centres across the hill, 1/256 px. */
export function downhillPoles(lv: DownhillLevel, g: DownhillGate): [number, number] {
  const half = g.hw ?? lv.gateW >> 1;
  return [(g.x - half) * 256, (g.x + half) * 256];
}

/* ================================ State ================================ */

/**
 * A moment the renderer shows (display only, but deterministic): 1 gate, 2 missed gate, 3 pole, 4 gold, 5 fence,
 * 6 finish, 7 a full push, 8 a half push, 9 a push off the beat (nothing), 10 a push mid-carve (nothing), 11 tucked,
 * 12 a split (downhillRev 2). downhillRev 5's own: 3 a pole knocked flat on the arm, 5 a net, 8 a push off the beat, 9 a jab (worth
 * nothing), 13 a fall, 14 up again, 15 off a lip, 16 landed heavily, 17 landed low, 18 the skis thrown across.
 */
export interface DownhillPop {
  t: number;
  k: number;
  x: number;
  y: number;
}

export interface DownhillState {
  rev: number;
  /** The level's name (absent = Normal) and its data. */
  level?: Level;
  lv: DownhillLevel;
  plan: DownhillPlan;
  tick: number;
  /** The engine PRNG's state after the deal (nothing random happens after init). */
  rng: number;
  /** The skier: centre across and down the hill, and speeds (1/256 px, 1/256 px a tick). */
  px: number;
  py: number;
  vx: number;
  vy: number;
  /** The lean held (−64 … 64). */
  lean: number;
  /** 1 while tucked. */
  tuck: number;
  /** Ticks the skis have run flat (0 while carving): the push ring's clock. */
  flat: number;
  /** The beat (counted from the skis going flat, 1 = the first meeting) last pushed on, 0 none since they went flat. */
  beat: number;
  /** Pushes: full and half. */
  pushes: number;
  halfPushes: number;
  /** The next gate to cross. */
  next: number;
  /** Gates passed and missed, and the passed ones as a bitmask. */
  passed: number;
  missed: number;
  gmask: number;
  /** Gates whose poles were clipped (bitmask) and the pole hits in all. */
  pmask: number;
  poles: number;
  /** Gold flags taken (bitmask) and their count. */
  got: number;
  gold: number;
  /** Fence touches, and whether the skier is on a fence now (−1 left, 1 right, 0 not). */
  fences: number;
  onFence: number;
  /** 0 running, 1 finished, 2 the clock ran out. */
  ended: number;
  endTick: number;
  acted: number;
  /** downhillRev 2 on: the adjusted time (ticks) as each split's gate went by. */
  splits?: readonly number[];
  /** downhillRev 3 on: the speed's part under one unit (1/64s), and the masks' second words (gates 30 on). */
  vr?: number;
  gmaskHi?: number;
  pmaskHi?: number;
  /** downhillRev 5: the skier's body (every number the race is decided on). */
  ski?: Readonly<SkiBody>;
  /** The last few moments, newest last (the renderer's pops). */
  pops: readonly DownhillPop[];
}

/** The stamp a game asked for `rev` is played on. */
function downhillRevOf(rev: number): number {
  return rev >= DOWNHILL_REV ? DOWNHILL_REV : rev >= DOWNHILL_REV_V5 ? DOWNHILL_REV_V5 : rev >= DOWNHILL_REV_V4 ? DOWNHILL_REV_V4 : downhillMountain(rev) ? DOWNHILL_REV_V3 : downhillRace(rev) ? DOWNHILL_REV_V2 : DOWNHILL_REV_V1;
}

/** Whether a stamp is the race (downhillRev 2 on): the adjusted time, no gold flags. */
export function downhillRace(rev: number): boolean {
  return rev >= DOWNHILL_REV_V2;
}

/** Whether a stamp is played down the mountain (downhillRev 3 on): its slopes, its wider piste, its signed look. */
export function downhillMountain(rev: number): boolean {
  return rev >= DOWNHILL_REV_V3;
}

/** Whether gate `i` was passed (its bit in the masks: 30 gates a word). */
export function downhillGatePassed(state: Pick<DownhillState, "gmask" | "gmaskHi">, i: number): boolean {
  return ((i < 30 ? state.gmask : (state.gmaskHi ?? 0)) & (1 << (i < 30 ? i : i - 30))) !== 0;
}

/** Whether gate `i` was taken clean: passed, and neither side of it touched. */
export function downhillGateClean(state: Pick<DownhillState, "gmask" | "gmaskHi" | "pmask" | "pmaskHi">, i: number): boolean {
  return downhillGatePassed(state, i) && ((i < 30 ? state.pmask : (state.pmaskHi ?? 0)) & (1 << (i < 30 ? i : i - 30))) === 0;
}

/** The gates taken clean so far. */
export function downhillClean(state: Pick<DownhillState, "gmask" | "gmaskHi" | "pmask" | "pmaskHi" | "next">): number {
  let n = 0;
  for (let i = 0; i < state.next; i++) if (downhillGateClean(state, i)) n += 1;
  return n;
}

/** What lights a gate's lamps behind him: taken clean where a clean gate pays (downhillRev 4), passed on the older stamps. */
export function downhillGateLit(state: Pick<DownhillState, "rev" | "gmask" | "gmaskHi" | "pmask" | "pmaskHi">, i: number): boolean {
  return downhillWorld(state.rev).cleanMax ? downhillGateClean(state, i) : downhillGatePassed(state, i);
}

export function downhillInit(seed: number, levelName?: Level | null, rev: number = DOWNHILL_REV_V1, parAt?: readonly number[] | null): DownhillState {
  const level = downhillLevelOf(levelName);
  if (rev >= DOWNHILL_REV_V5) return raceInit(seed, level, downhillRevOf(rev), parAt);
  const race = downhillRace(rev);
  const long = downhillMountain(rev);
  const clean = rev >= DOWNHILL_REV_V4;
  const lv = clean ? DOWNHILL_LEVELS_V4[level] : long ? DOWNHILL_LEVELS_V3[level] : race ? DOWNHILL_LEVELS_V2[level] : DOWNHILL_LEVELS[level];
  const plan = clean ? downhillPlanV4(seed, level) : long ? downhillPlanV3(seed, level) : race ? downhillPlanV2(seed, level) : downhillPlan(seed, level);
  return {
    rev: downhillRevOf(rev),
    ...(race ? { splits: [] } : {}),
    ...(long ? { vr: 0, gmaskHi: 0, pmaskHi: 0 } : {}),
    ...(level === "normal" ? {} : { level }),
    lv,
    plan: { gates: plan.gates, gold: plan.gold, finish: plan.finish, par: plan.par, ...(plan.hill ? { hill: plan.hill, parSplits: plan.parSplits ?? [] } : {}) },
    tick: 0,
    rng: plan.rng,
    px: DH_START_X * 256,
    py: 0,
    vx: 0,
    vy: DH_START_VY,
    lean: 0,
    tuck: 0,
    flat: 0,
    beat: 0,
    pushes: 0,
    halfPushes: 0,
    next: 0,
    passed: 0,
    missed: 0,
    gmask: 0,
    pmask: 0,
    poles: 0,
    got: 0,
    gold: 0,
    fences: 0,
    onFence: 0,
    ended: 0,
    endTick: 0,
    acted: 0,
    pops: [],
  };
}

function pushPop(pops: readonly DownhillPop[], pop: DownhillPop): DownhillPop[] {
  const out = pops.length >= 8 ? pops.slice(pops.length - 7) : pops.slice();
  out.push(pop);
  return out;
}

/** downhillRev 5's par where a deal carries none (a stand-in course, never a room's): the mountain at 24 m/s, each part its share. */
function raceParAt(p: DownhillRacePlan): number[] {
  return p.parts.map((x) => 120 + Math.trunc(x.y1 / 8));
}

/** The race's start. `parAt`: the proved best run's clock at the end of each part (ticks), dealt with the seed. */
function raceInit(seed: number, level: Level, rev: number, parAt?: readonly number[] | null): DownhillState {
  const { rng, ...race } = downhillRaceDeal(seed, level, rev);
  const par = parAt && parAt.length === race.parts.length ? parAt : raceParAt(race);
  const ski = skiStart();
  return {
    rev,
    splits: [],
    vr: 0,
    gmaskHi: 0,
    pmaskHi: 0,
    ...(level === "normal" ? {} : { level }),
    lv: DOWNHILL_LEVELS_V4[level],
    plan: { gates: race.gates, gold: [], finish: race.finish, par: par[par.length - 1]!, hill: race.bends, parSplits: par.slice(0, -1), race },
    tick: 0,
    rng,
    px: ski.x,
    py: ski.y,
    vx: 0,
    vy: 0,
    lean: 0,
    tuck: 0,
    flat: 0,
    beat: 0,
    pushes: 0,
    halfPushes: 0,
    next: 0,
    passed: 0,
    missed: 0,
    gmask: 0,
    pmask: 0,
    poles: 0,
    got: 0,
    gold: 0,
    fences: 0,
    onFence: 0,
    ended: 0,
    endTick: 0,
    acted: 0,
    ski,
    pops: [],
  };
}

/** One tick of the race: the finger's lean, or down (DH_TUCK) or up (DH_STAND); the skis (downhillRace.ts) do the rest. */
function raceStep(state: DownhillState, input: ArcadeInputEvent | null): DownhillState {
  const tick = state.tick + 1;
  const plan = state.plan;
  const race = plan.race!;
  const q: SkiBody = { ...state.ski! };
  let lean = state.lean;
  let acted = state.acted;
  let act = 0;
  if (input && input.k === DH_INPUT_LEAN) {
    lean = clampInt(input.a, -DH_LEAN_MAX, DH_LEAN_MAX);
    q.ask = lean * 64;
    acted = 1;
  } else if (input && input.k === DH_INPUT_ACT && (input.a === DH_TUCK || input.a === DH_STAND)) {
    act = input.a;
    acted = 1;
  }
  const full = q.full;
  const ev = skiTick(race, q, act);
  let pops = state.pops;
  const x = Math.trunc(q.x / 256);
  const y = Math.trunc(q.y / 256);
  const pop = (k: number, px = x, py = y) => {
    pops = pushPop(pops, { t: tick, k, x: px, y: py });
  };
  let { gmask, pmask } = state;
  let gmaskHi = state.gmaskHi ?? 0;
  let pmaskHi = state.pmaskHi ?? 0;
  if (ev & DR_EV.push) pop(q.full > full ? 7 : 8);
  if (ev & DR_EV.jab) pop(9);
  if (ev & DR_EV.skid) pop(18);
  if (ev & DR_EV.off) pop(15);
  if (ev & DR_EV.land) pop(q.low ? 17 : 16);
  if (ev & DR_EV.net) pop(5);
  if (ev & DR_EV.up) pop(14);
  if (q.gate !== state.ski!.gate) {
    const g = race.gates[q.gate]!;
    const hi = q.gate >= 30;
    const bit = 1 << (hi ? q.gate - 30 : q.gate);
    if (q.missed > state.missed) pop(2, g.x, g.y);
    else if (hi) gmaskHi |= bit;
    else gmask |= bit;
    if (ev & DR_EV.block) {
      if (hi) pmaskHi |= bit;
      else pmask |= bit;
      pop(3, g.x + q.side * g.hw, g.y);
    } else if (ev & DR_EV.gate) pop(1, g.x, g.y);
  }
  if (ev & DR_EV.fall) pop(13);
  const tuck = q.down >= DR_FOLD ? 1 : 0;
  if (tuck && !state.tuck && !q.hold && !q.worth) pop(11);
  let splits = state.splits ?? [];
  const clock = tick + q.missed * DR_MISS_TICKS;
  while (splits.length < race.parts.length - 1 && q.y >= race.parts[splits.length]!.y1 * 256) {
    splits = [...splits, clock];
    pop(12);
  }
  let ended = 0;
  if (q.y >= race.finish * 256) {
    ended = 1;
    pop(6, x, race.finish);
  } else if (clock >= DR_RUN_TICKS) ended = 2;
  const v = Math.trunc(q.v / 256);
  return {
    ...state, tick, lean, tuck, acted, ski: q, splits, pops, gmask, gmaskHi, pmask, pmaskHi, ended, endTick: ended ? tick : 0,
    px: q.x, py: q.y, vx: Math.trunc((v * skiSin(q.th)) / 65536), vy: Math.trunc((v * skiCos(q.th)) / 65536),
    pushes: q.full, halfPushes: q.part, next: q.next, passed: q.taken, missed: q.missed, poles: q.blocks, onFence: q.onNet, fences: state.fences + (ev & DR_EV.net ? 1 : 0),
  };
}

/** The gates on the way he is taking (downhillRev 5's forks have two; before one, the gates of the shorter way). */
export function downhillGateCount(state: Pick<DownhillState, "plan" | "ski">): number {
  if (!state.plan.race) return state.plan.gates.length;
  const way = state.ski?.way || 1;
  return state.plan.race.gates.filter((g, i, all) => (g.way && !g.twin && !all[i - 1]?.twin ? g.way === way : !all[i - 1]?.twin)).length;
}

/**
 * The push ring at `flat` ticks of flat skis: the nearest meeting (1 = the first) and the ticks from it. The ring is
 * drawn closing on that meeting; a push is judged on it.
 */
export function downhillBeat(flat: number): { beat: number; off: number } {
  if (flat <= DH_BEAT_FIRST + (DH_BEAT >> 1)) return { beat: 1, off: flat - DH_BEAT_FIRST };
  const u = flat - DH_BEAT_FIRST;
  const n = Math.trunc((u + (DH_BEAT >> 1)) / DH_BEAT);
  return { beat: n + 1, off: u - n * DH_BEAT };
}

/** What a push at `flat` ticks of flat skis would do: 2 full, 1 half, 0 nothing (off the beat, or that beat used). */
export function downhillPushGrade(flat: number, usedBeat: number): number {
  if (flat <= 0) return 0;
  const { beat, off } = downhillBeat(flat);
  if (beat === usedBeat) return 0;
  const d = off < 0 ? -off : off;
  return d <= DH_PUSH_FULL ? 2 : d <= DH_PUSH_HALF ? 1 : 0;
}

const REACH_POLE = (DH_SKIER_R + DH_POLE_R) * 256;
const REACH_GOLD = (DH_SKIER_R + DH_GOLD_R) * 256;

export function downhillStep(state: DownhillState, input: ArcadeInputEvent | null): DownhillState {
  if (state.ended) return state;
  if (state.ski) return raceStep(state, input);
  const tick = state.tick + 1;
  const lv = state.lv;
  const plan = state.plan;
  const world = downhillWorld(state.rev);
  const long = downhillMountain(state.rev);
  const total = plan.gates.length;
  let lean = state.lean;
  let acted = state.acted;
  let tuck = state.tuck;
  let beat = state.beat;
  let pushes = state.pushes;
  let halfPushes = state.halfPushes;
  let pops: readonly DownhillPop[] = state.pops;
  let boost = 0;
  if (input && input.k === DH_INPUT_LEAN) {
    lean = clampInt(input.a, -DH_LEAN_MAX, DH_LEAN_MAX);
    acted = 1;
    // Sliding the finger leans and stands him up.
    if (lean !== state.lean && (!long || lean > DH3_TUCK_LEAN || lean < -DH3_TUCK_LEAN)) tuck = 0;
  } else if (input && input.k === DH_INPUT_ACT) {
    acted = 1;
    if (input.a === DH_TUCK && long && (lean > DH3_TUCK_LEAN || lean < -DH3_TUCK_LEAN)) {
      // Leaning too hard to fold up (downhillRev 3 on): nothing.
    } else if (input.a === DH_TUCK) {
      if (!tuck) pops = pushPop(pops, { t: tick, k: 11, x: state.px >> 8, y: state.py >> 8 });
      tuck = 1;
    } else if (input.a === DH_STAND) tuck = 0;
    else if (input.a === DH_PUSH) {
      // A push stands him up; it counts only on flat skis, on a beat not yet pushed on.
      tuck = 0;
      const grade = state.flat > 0 ? downhillPushGrade(state.flat, state.beat) : 0;
      if (grade) {
        boost = grade === 2 ? lv.push : lv.push >> 1;
        beat = downhillBeat(state.flat).beat;
        if (grade === 2) pushes += 1;
        else halfPushes += 1;
      }
      pops = pushPop(pops, { t: tick, k: grade === 2 ? 7 : grade === 1 ? 8 : state.flat > 0 ? 9 : 10, x: state.px >> 8, y: state.py >> 8 });
    }
  }
  let vr = state.vr;
  let vx: number;
  let vy: number;
  if (long) ({ vx, vy, vr } = downhillSpeedsV3(lv, state.vx, state.vy, lean, tuck, state.vr ?? 0, downhillSlopeAt(plan.hill!, state.py >> 8)));
  else ({ vx, vy } = downhillSpeeds(lv, state.vx, state.vy, lean, tuck));
  vy += boost;

  // Poles: the next gate's and the last one's (the skier can still clip a pole just past its line).
  let pmask = state.pmask;
  let pmaskHi = state.pmaskHi ?? 0;
  let poles = state.poles;
  for (const gi of [state.next - 1, state.next]) {
    if (gi < 0 || gi >= total || (gi < 30 ? pmask : pmaskHi) & (1 << (gi < 30 ? gi : gi - 30))) continue;
    const g = plan.gates[gi]!;
    const [pl, pr] = downhillPoles(lv, g);
    for (const [pole, out] of [[pl, -1], [pr, 1]] as const) {
      // The side's solid span: the inner pole out along the panel to the outer pole.
      const lo = out < 0 ? pole - DH_PANEL_W * 256 : pole;
      const hi = out < 0 ? pole : pole + DH_PANEL_W * 256;
      const x = state.px + vx;
      const cx = x < lo ? lo : x > hi ? hi : x;
      const dx = x - cx;
      const dy = state.py + vy - g.y * 256;
      if (dx * dx + dy * dy < REACH_POLE * REACH_POLE) {
        if (gi < 30) pmask |= 1 << gi;
        else pmaskHi |= 1 << (gi - 30);
        poles += 1;
        // Bounced off: half the speed down the hill, sideways turned away from the pole (off the panel: outwards).
        vy = Math.max(DH_MIN_VY, vy >> 1);
        const away = dx < 0 ? -1 : dx > 0 ? 1 : out;
        vx = away * Math.max(128, (vx < 0 ? -vx : vx) >> 1);
        pops = pushPop(pops, { t: tick, k: 3, x: cx >> 8, y: g.y });
        break;
      }
    }
  }

  let nx = state.px + vx;
  const ny = state.py + vy;
  let fences = state.fences;
  let onFence = 0;
  if (nx <= world.fenceL * 256 || nx >= world.fenceR * 256) {
    onFence = nx <= world.fenceL * 256 ? -1 : 1;
    nx = onFence < 0 ? world.fenceL * 256 : world.fenceR * 256;
    vx = 0;
    vy = Math.max(DH_MIN_VY, vy - (vy >> 3));
    if (state.onFence !== onFence) {
      fences += 1;
      pops = pushPop(pops, { t: tick, k: 5, x: nx >> 8, y: ny >> 8 });
    }
  }

  // Gates crossed this tick.
  let next = state.next;
  let passed = state.passed;
  let missed = state.missed;
  let gmask = state.gmask;
  let gmaskHi = state.gmaskHi ?? 0;
  let splits = state.splits;
  while (next < total && ny >= plan.gates[next]!.y * 256) {
    const g = plan.gates[next]!;
    const xc = downhillCrossX(state.px, state.py, nx, ny, g.y * 256);
    const [l, r] = downhillPoles(lv, g);
    if (xc > l && xc < r) {
      passed += 1;
      if (next < 30) gmask |= 1 << next;
      else gmaskHi |= 1 << (next - 30);
      pops = pushPop(pops, { t: tick, k: 1, x: g.x, y: g.y });
    } else {
      missed += 1;
      pops = pushPop(pops, { t: tick, k: 2, x: g.x, y: g.y });
    }
    next += 1;
    // The race: the split, on the adjusted time (this gate's miss in it).
    if (splits && splits.length < DH2_SPLITS.length && next === downhillSplitGates(total)[splits.length]) {
      splits = [...splits, tick + missed * world.missTicks];
      pops = pushPop(pops, { t: tick, k: 12, x: g.x, y: g.y });
    }
  }

  // Gold flags.
  let got = state.got;
  let gold = state.gold;
  for (let i = 0; i < plan.gold.length; i++) {
    if (got & (1 << i)) continue;
    const f = plan.gold[i]!;
    const dy = ny - f.y * 256;
    if (dy > REACH_GOLD || dy < -REACH_GOLD) continue;
    const dx = nx - f.x * 256;
    if (dx * dx + dy * dy < REACH_GOLD * REACH_GOLD) {
      got |= 1 << i;
      gold += 1;
      pops = pushPop(pops, { t: tick, k: 4, x: f.x, y: f.y });
    }
  }

  // The push ring's clock: it runs while the skis run flat, and starts again when they next go flat.
  const isFlat = (vx < 0 ? -vx : vx) <= world.flatVx;
  const flat = isFlat ? state.flat + 1 : 0;
  if (!isFlat) beat = 0;

  let ended = 0;
  let endTick = 0;
  if (ny >= plan.finish * 256) {
    ended = 1;
    endTick = tick;
    pops = pushPop(pops, { t: tick, k: 6, x: nx >> 8, y: plan.finish });
  } else if (tick >= world.runTicks) {
    ended = 2;
    endTick = tick;
  }
  return { ...state, tick, lean, tuck, flat, beat, pushes, halfPushes, px: nx, py: ny, vx, vy, next, passed, missed, gmask, pmask, poles, got, gold, fences, onFence, ended, endTick, acted, ...(splits ? { splits } : {}), ...(long ? { vr, gmaskHi, pmaskHi } : {}), pops };
}

/** The top of the view down the hill (whole px): the skier sits DH_CAM below the HUD band. */
export function downhillCamY(state: Pick<DownhillState, "py">): number {
  return (state.py >> 8) - DH_CAM;
}

/* ================================ Scoring ================================ */

export const DH_CORE_MAX = 130;
export const DH_GOLD_MAX = 30;
export const DH_GOLD_EACH = 3;
export const DH_SPEED_MAX = 40;
/** Speed is 0 this many ticks after par (3 s; until 13 Dec 2026 it ran to the 60 s buzzer). */
export const DH_SPEED_GAP = 180;

/** The verified race time (ticks): the run's, with each missed gate's penalty. */
export function downhillTime(state: Pick<DownhillState, "tick" | "missed" | "rev">): number {
  return state.tick + (downhillRace(state.rev) ? state.missed * downhillWorld(state.rev).missTicks : 0);
}

/** Par at split `i` (display only): the hill's own pace on downhillRev 3 on, else par shared out by the distance. */
export function downhillSplitPar(plan: DownhillPlan, i: number): number {
  return plan.parSplits?.[i] ?? downhillParAt(plan, plan.gates[downhillSplitGates(plan.gates.length)[i]! - 1]!.y);
}

/** Par at a place down the hill: par shared out by the distance (display only). */
export function downhillParAt(plan: DownhillPlan, y: number): number {
  return Math.trunc((plan.par * y) / plan.finish);
}

function raceSpec(rev: number): StdSpec {
  const w = downhillWorld(rev);
  if (rev >= DOWNHILL_REV_V5)
    return {
      field: "downhillRev",
      rev,
      parts: [
        { key: "core", label: "Course", max: w.courseMax, of: 1, item: "course", how: `all ${w.courseMax} for reaching the finish; short of it, up to ${w.unfinishedMax} by how far down the mountain you got` },
        { key: "time", label: "Time", max: w.timeMax, of: 1, item: "run", how: `a finished run: all of it at the best run’s time or faster, down to none at ${w.runTicks / 60} seconds; each missed gate adds ${w.missTicks / 60} seconds to your time` },
      ],
    };
  return {
    field: "downhillRev",
    rev,
    parts: [
      { key: "core", label: "Course", max: w.courseMax, of: 1, item: "course", how: `all ${w.courseMax} for reaching the finish; short of it, up to ${w.unfinishedMax} by how far down the course you got` },
      ...(w.cleanMax ? [{ key: "clean", label: "Clean gates", max: w.cleanMax, of: 1, item: "clean course", how: `an equal share for every gate you take without touching a pole, all ${w.cleanMax} for a clean course` }] : []),
      { key: "time", label: "Time", max: w.timeMax, of: 1, item: "run", how: `a finished run: all of it at the course’s par time or faster, then ${(w.timeMax * 60) / w.timeGap} fewer for each second after it; each missed gate adds ${w.missTicks / 60} second${w.missTicks === 60 ? "" : "s"} to your time` },
    ],
  };
}
export const DOWNHILL_STD_SPEC: StdSpec = raceSpec(DOWNHILL_REV);
export const DOWNHILL_STD_SPEC_V5: StdSpec = raceSpec(DOWNHILL_REV_V5);
export const DOWNHILL_STD_SPEC_V4: StdSpec = raceSpec(DOWNHILL_REV_V4);
export const DOWNHILL_STD_SPEC_V3: StdSpec = raceSpec(DOWNHILL_REV_V3);
export const DOWNHILL_STD_SPEC_V2: StdSpec = raceSpec(DOWNHILL_REV_V2);

export const DOWNHILL_STD_SPEC_V1: StdSpec = {
  field: "downhillRev",
  rev: DOWNHILL_REV_V1,
  parts: [
    { key: "core", label: "Gates", max: DH_CORE_MAX, of: DH_GATES, item: "gate", how: `every gate you pass counts the same, all ${DH_CORE_MAX} for all ${DH_GATES}` },
    { key: "gold", label: "Gold flags", max: DH_GOLD_MAX, of: DH_GOLD, item: "gold flag", how: `${DH_GOLD_EACH} for each of the ${DH_GOLD} flags` },
    { key: "speed", label: "Speed", max: DH_SPEED_MAX, of: 1, item: "run", how: "a finished run: all of it at the course's par time or faster, none 3 seconds after it" },
  ],
};

/** A run's time as the gallery's clock, "0:41.3" (integer maths; display only). */
export function downhillClock(ticks: number): string {
  const tenths = Math.floor(ticks / 6);
  const secs = Math.floor(tenths / 10);
  return `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, "0")}.${tenths % 10}`;
}

/** Tenths of a second as "41.3 s" (integer maths). */
export function downhillSeconds(ticks: number): string {
  const tenths = Math.floor(ticks / 6);
  return `${Math.floor(tenths / 10)}.${tenths % 10} s`;
}

export function downhillStdParts(state: DownhillState): StdPart[] | null {
  if (!state || (state.rev !== DOWNHILL_REV && state.rev !== DOWNHILL_REV_V5 && state.rev !== DOWNHILL_REV_V4 && state.rev !== DOWNHILL_REV_V3 && state.rev !== DOWNHILL_REV_V2 && state.rev !== DOWNHILL_REV_V1)) return null;
  const finished = state.ended === 1;
  if (downhillRace(state.rev)) {
    const spec = state.rev === DOWNHILL_REV ? DOWNHILL_STD_SPEC : state.rev === DOWNHILL_REV_V5 ? DOWNHILL_STD_SPEC_V5 : state.rev === DOWNHILL_REV_V4 ? DOWNHILL_STD_SPEC_V4 : state.rev === DOWNHILL_REV_V3 ? DOWNHILL_STD_SPEC_V3 : DOWNHILL_STD_SPEC_V2;
    const w = downhillWorld(state.rev);
    const total = state.plan.gates.length;
    const time = downhillTime(state);
    const down = clampInt(state.py >> 8, 0, state.plan.finish);
    const far = Math.floor((w.unfinishedMax * down) / state.plan.finish);
    return [
      stdPart(spec, "core", finished ? w.courseMax : far, finished ? "finished" : `${Math.floor((100 * down) / state.plan.finish)}% of the course`),
      ...(w.cleanMax ? [stdPart(spec, "clean", stdLine(w.cleanMax, downhillClean(state), total), `${downhillClean(state)} of ${total}`)] : []),
      stdPart(spec, "time", finished ? stdSpeedInt(w.timeMax, time, state.plan.par, w.timeGap ? state.plan.par + w.timeGap : w.runTicks) : 0, finished ? `${downhillSeconds(time)}${state.missed ? ` with ${state.missed} missed` : ""} (par ${downhillSeconds(state.plan.par)})` : "not finished"),
    ];
  }
  const speed = finished ? stdSpeedInt(DH_SPEED_MAX, state.endTick, state.plan.par, state.plan.par + DH_SPEED_GAP) : 0;
  return [
    stdPart(DOWNHILL_STD_SPEC_V1, "core", stdLine(DH_CORE_MAX, state.passed, DH_GATES), `${state.passed} of ${DH_GATES}`),
    stdPart(DOWNHILL_STD_SPEC_V1, "gold", stdEach(state.gold, DH_GOLD_EACH, DH_GOLD_MAX), `${state.gold} of ${DH_GOLD}`),
    stdPart(DOWNHILL_STD_SPEC_V1, "speed", speed, finished ? `${downhillSeconds(state.endTick)} (par ${downhillSeconds(state.plan.par)})` : "not finished"),
  ];
}

export function downhillScore(state: DownhillState): number {
  return stdScore(downhillStdParts(state) ?? [], Boolean(state.acted));
}

/** The parts' sum before the at-least-1 rule (the live HUD). */
export function downhillPartsSum(state: DownhillState): number {
  return stdSum(downhillStdParts(state) ?? []);
}

/* ============================== Checkpoints ============================== */

export const DH_CHECKPOINT_INTERVAL = 300;
export const DH_CHECKPOINT_KEYS = ["tick", "passed", "ended", "checksum"] as const;
export interface DownhillCheckpoint {
  tick: number;
  passed: number;
  ended: number;
  checksum: number;
}

export function downhillChecksum(state: DownhillState): number {
  if (state.ski) {
    const q = state.ski;
    return hashInts([state.tick, state.ended, state.acted, state.lean, state.gmask, state.gmaskHi ?? 0, state.pmask, state.pmaskHi ?? 0, state.fences, ...SKI_KEYS.map((k) => q[k])]);
  }
  return hashInts([state.tick, state.px, state.py, state.vx, state.vy, state.lean, state.tuck, state.flat, state.beat, state.pushes, state.halfPushes, state.next, state.passed, state.missed, state.gmask, state.pmask, state.poles, state.got, state.gold, state.fences, state.onFence, state.ended, state.acted, ...(downhillMountain(state.rev) ? [state.vr ?? 0, state.gmaskHi ?? 0, state.pmaskHi ?? 0] : [])]);
}

/** Every number of the skier's body, in one order. */
const SKI_KEYS = Object.keys(skiStart()).sort() as (keyof SkiBody)[];

export function downhillCheckpoint(state: DownhillState): DownhillCheckpoint {
  return { tick: state.tick, passed: state.passed, ended: state.ended, checksum: downhillChecksum(state) };
}

/* ================================ Game ================================ */

export const DH_INPUT_RANGES = [inputRange(DH_INPUT_LEAN, [-DH_LEAN_MAX, DH_LEAN_MAX]), inputRange(DH_INPUT_ACT, [DH_PUSH, DH_STAND])] as const;

const games = new Map<string, ArcadeGame<DownhillState, ArcadeInputEvent | null>>();

/** Downhill at a level (Normal when absent) and stamp (downhillRev 1 when absent): what the phone plays and the server replays. */
export function downhillGameFor(levelName?: Level | null, rev: number = DOWNHILL_REV_V1, parAt?: readonly number[] | null): ArcadeGame<DownhillState, ArcadeInputEvent | null> {
  const level = downhillLevelOf(levelName);
  // downhillRev 5 on: the deal's par is its own, so its game is too (only the course's stand-in par is kept).
  if (rev >= DOWNHILL_REV_V5 && parAt) return gameOf(level, rev, parAt);
  const key = `${level}:${downhillRevOf(rev)}`;
  let g = games.get(key);
  if (!g) games.set(key, (g = gameOf(level, rev)));
  return g;
}
function gameOf(level: Level, rev: number, parAt?: readonly number[]): ArcadeGame<DownhillState, ArcadeInputEvent | null> {
  return {
    key: "downhill",
    runTicks: downhillWorld(rev).runTicks,
    init: (seed: number) => downhillInit(seed, level, rev, parAt),
    step: downhillStep,
    isOver: (state) => state.ended !== 0,
    score: downhillScore,
    draw: () => {},
    inputRanges: DH_INPUT_RANGES,
  };
}

export const downhillGame = downhillGameFor("normal");
