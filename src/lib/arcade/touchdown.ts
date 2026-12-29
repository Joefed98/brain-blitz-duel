/**
 * Touchdown (Retro, Dec 2026; docs/arcade-standard/touchdown.md): fly a small craft down onto a landing pad against
 * gravity and a drifting wind on a limited tank, land slow, level and central, then the next pad. Born on the arcade
 * scoring standard (`touchdownRev` 1), built to the round-3 gallery Joe signed (#752,
 * docs/mockups/new-games-dec-2026/games/touchdown.md).
 *
 * The run is 75 s and a run of pads (4 to 6 by level). Each pad starts with the craft high in the world, a full tank
 * for that pad and the pad somewhere below. Gravity pulls; THRUST pushes along the craft's nose; the tilt slider sets
 * the lean the craft turns towards at a fixed rate (let go and the slider springs back, so the craft levels). Land
 * with the fall speed under the level's limit and the tilt under its limit, with both feet on the pad: the pad scores
 * and, after a one-second hold, the next pad comes. Too fast, too tilted, off the pad or any other part of the craft
 * touching first is a crash. A crash, or the tank running dry (the craft then falls to wherever it comes down; a soft
 * landing on the pad still counts that pad), ends the run.
 *
 * Wind is a dealt schedule, the same for every player: each pad has a steady wind and, by level, gusts. A gust is a
 * front moving across the world at TD_FRONT_PX a tick from the upwind edge, its body TD_GUST_LEN px long; inside the
 * body the wind is the gust's. Air drag pulls the craft's sideways speed towards the wind's (a 128-tick time
 * constant), so wind is a drift you lean against, not a shove.
 *
 * Geometry (what collides is what is drawn): the craft is the round-3 15 × 13 sprite in art pixels of TD_ART px,
 * rotated by nearest-pixel sampling (touchdownCraftGrid); every occupied cell is a 3 × 3 px box in the world. The
 * ground is TD_COLS columns TD_COL_PX wide, each with its top; Expert's pad is a deck that slides on a rail.
 *
 * Integer maths only: positions in 1/256 px (with a 1/16 sub-step carried in xf/yf), velocities in 1/4096 px a tick,
 * angles in quarter degrees with a fixed sine table; the PRNG is the engine's; no floats, no wall clock. `step` is pure.
 *
 * Input (kind 10, ARCADE_INPUT_BUTTON): `a` the slider's step 0…8 (4 is level), `b` the thrust bit. One event a tick,
 * sent only when either changes; the state holds the last one.
 *
 * Scoring (touchdownRev 1, 200 in all): Pads 120 shared evenly over the level's pads; Softness 30, per pad full at
 * half the speed limit or less, 0 at the limit; Centre 30, per pad full inside the gold band, half in the green, none
 * on the amber edge; Fuel 20, the fuel left at the landings across the run, full at the par amount. Any run that
 * played scores at least 1; no input scores 0.
 *
 * touchdownRev 2 (22 Dec 2026, the gameplay record, docs/gameplay/games/touchdown.md): the same craft, gravity, wind and
 * clock, with every rev 2 rule gated on `state.rev`, so a revision 1 log replays as it always did.
 *  - Five pads at every level and one gravity, thrust and set of landing limits; the levels change the pads' widths and
 *    heights, the obstacles, the wind and the fuel.
 *  - Nothing steadies the craft: the left thumb turns it either way (input `a` under 4 left, over 4 right) and it keeps
 *    the lean it is left at.
 *  - One tank for the run. A pad landed for the first time puts the level's share back (never the last, never past full).
 *  - A landing grades four things perfect, good or rough: centring, lean, sideways speed and fall speed. Past any limit
 *    is a crash: after TD2_CRASH_TICKS the craft is back at the start of that approach with the fuel it had.
 *  - A slow, level landing off the pad is safe and earns nothing; thrust lifts off again. With the tank empty, a crash
 *    or a landing off the pad ends the run.
 */
import type { Level } from "@/lib/levels/levels";
import { ARCADE_INPUT_BUTTON, inputRange, rngBelow, type ArcadeGame, type ArcadeInputEvent } from "./engine";
import { stdLine, stdPart, stdScore, stdSpeedInt, stdSum, type StdPart, type StdSpec } from "./arcadeStandard";
import { hashInts } from "./cards/cards";

/** touchdownRev 1: the stamp every round dealt before 22 Dec 2026 carries. */
export const TOUCHDOWN_REV = 1;
/** touchdownRev 2 (22 Dec 2026): one tank for the run, no steadying, graded landings, crashes return to the approach. */
export const TOUCHDOWN_REV2 = 2;
export type TouchdownRev = 1 | 2;
export function touchdownRevOf(rev?: number | null): TouchdownRev {
  return rev === TOUCHDOWN_REV2 ? 2 : 1;
}

/* ================================ World ================================ */

/** The world in px (the play screen maps it full width; what is below it is the ground's scene). */
export const TD_WORLD_W = 390;
export const TD_WORLD_H = 448;
/** One art pixel (the pixel look and the craft's cells), px. */
export const TD_ART = 3;
/** Ground columns. */
export const TD_COL_PX = 12;
export const TD_COLS = 33;
/** 1/256 px. */
export const TD_FP = 256;
/** Velocities are 1/4096 px a tick (TD_FP × TD_VSUB). */
export const TD_VSUB = 16;

/** The run: 75 s. */
export const TD_RUN_TICKS = 75 * 60;
/** The hold after a landing before the next pad (ticks). */
export const TD_HOLD_TICKS = 60;
/** The craft turns at this many quarter degrees a tick (30° a second). */
export const TD_TURN = 2;
/** The slider's steps (0 … 8, 4 level) and the lean a step asks for (quarter degrees: 7.5°, so 30° at either end). */
export const TD_SLIDER_STEPS = 9;
export const TD_SLIDER_LEVEL = 4;
export const TD_LEAN_STEP = 30;
/** The gust front's speed (px a tick) and its body's length (px). */
export const TD_FRONT_PX = 2;
export const TD_GUST_LEN = 150;
/** The craft's spawn height (its centre, px) and the side margins it is held inside (px). */
export const TD_SPAWN_Y = 110;
export const TD_SIDE_PX = 24;
/** Fastest speed either way (1/4096 px a tick: 180 px/s). */
export const TD_VMAX = 12288;
/** The reveal's flight trace: a point every this many ticks, at most TD_TRAIL_MAX points (the last pad's). */
export const TD_TRAIL_EVERY = 6;
export const TD_TRAIL_MAX = 240;

/** Input. */
export const TD_INPUT = ARCADE_INPUT_BUTTON;

/* ================================ Levels ================================ */

/** A level's run, as plain data (Joe tunes these himself). */
export interface TouchdownLevel {
  pads: number;
  /** Pad width: ground columns (Easy, Normal, Hard) or the deck's px (Expert). */
  padCols: number;
  deckPx: number;
  /** Gravity and thrust (1/4096 px a tick, each tick). */
  grav: number;
  thrust: number;
  /** The landing limits: fall speed in tenths of the readout (px/s ÷ 20), tilt in quarter degrees. */
  safeTenths: number;
  tiltQ: number;
  /** Steady wind: |base| from … to (1/4096 px a tick); 0 to 0 is calm. */
  windMin: number;
  windMax: number;
  /** Gusts a pad: at least, at most (each pad deals one in this range; 0 none), and a gust's speed. */
  gustMin: number;
  gustMax: number;
  gustV: number;
  /** Ticks of thrust in a pad's tank, and the fuel part's par a pad (ticks left at the landing). */
  tank: number;
  parFuel: number;
  /** The ground's shape: 0 rolling with the pad in it, 1 the pad on a ledge with a drop beside it, 2 Expert's rail. */
  terrain: 0 | 1 | 2 | 3 | 4 | 5 | 6;
  /** touchdownRev 2: the share of the tank a landed pad puts back (percent), and the two run-long pars. */
  refillPct?: number;
  /** Ticks of thrust across the whole run for all of Efficiency; the run's tick for all of Speed. */
  parUsed?: number;
  parTick?: number;
}

export const TOUCHDOWN_LEVELS: Readonly<Record<Level, TouchdownLevel>> = {
  easy: { pads: 4, padCols: 14, deckPx: 0, grav: 11, thrust: 34, safeTenths: 20, tiltQ: 40, windMin: 0, windMax: 0, gustMin: 0, gustMax: 0, gustV: 0, tank: 480, parFuel: 150, terrain: 0 },
  normal: { pads: 5, padCols: 10, deckPx: 0, grav: 18, thrust: 41, safeTenths: 15, tiltQ: 32, windMin: 200, windMax: 820, gustMin: 0, gustMax: 1, gustV: 1700, tank: 480, parFuel: 120, terrain: 0 },
  hard: { pads: 6, padCols: 7, deckPx: 0, grav: 18, thrust: 43, safeTenths: 12, tiltQ: 24, windMin: 400, windMax: 1100, gustMin: 1, gustMax: 2, gustV: 2400, tank: 480, parFuel: 100, terrain: 1 },
  expert: { pads: 6, padCols: 0, deckPx: 72, grav: 25, thrust: 52, safeTenths: 10, tiltQ: 20, windMin: 300, windMax: 1100, gustMin: 1, gustMax: 2, gustV: 2400, tank: 480, parFuel: 90, terrain: 2 },
};

/* ---- touchdownRev 2: every Trial value, for Joe's tuning. ---- */

/** Pads a run, at every level. */
export const TD2_PADS = 5;
/** One tank for the run (ticks of thrust: 20 s), and the wait after a crash before the approach starts again. */
export const TD2_TANK = 1200;
export const TD2_CRASH_TICKS = 120;
/** Gravity and thrust, the same at every level (revision 1's Normal). */
const TD2_GRAV = 18;
const TD2_THRUST = 41;
/**
 * The landing's limits [perfect, good, rough]: up to the first is perfect, up to the second good, up to the third rough,
 * past it a crash. Fall and sideways speed in tenths of the readout (px/s ÷ 20), lean in quarter degrees. Centring is the
 * pad's own painted bands: gold perfect, green good, the amber edge rough, a foot off the pad no landing.
 */
export const TD2_FALL: readonly [number, number, number] = [7, 11, 15];
export const TD2_SIDE: readonly [number, number, number] = [3, 6, 10];
export const TD2_LEAN: readonly [number, number, number] = [10, 20, 32];
/** Precision points for each of a landing's four grades: rough, good, perfect (12 a pad). */
export const TD2_GRADE_POINTS: readonly [number, number, number] = [1, 2, 3];
/** A safe landing off the pad needs ground under both feet within this many px. */
export const TD2_REST_PX = 12;

const TD2_BASE = { pads: TD2_PADS, deckPx: 0, grav: TD2_GRAV, thrust: TD2_THRUST, safeTenths: TD2_FALL[2], tiltQ: TD2_LEAN[2], tank: TD2_TANK, parFuel: 0 } as const;

/**
 * touchdownRev 2's levels. `terrain` 3 broad open ground, 4 pads on hills and in dips, 5 a pad between rock stacks,
 * 6 a pad on a tower among other towers.
 */
export const TOUCHDOWN2_LEVELS: Readonly<Record<Level, TouchdownLevel>> = {
  easy: { ...TD2_BASE, padCols: 14, windMin: 0, windMax: 0, gustMin: 0, gustMax: 0, gustV: 0, terrain: 3, refillPct: 25, parUsed: 1450, parTick: 3450 },
  normal: { ...TD2_BASE, padCols: 10, windMin: 200, windMax: 600, gustMin: 0, gustMax: 1, gustV: 1400, terrain: 4, refillPct: 20, parUsed: 1450, parTick: 3450 },
  hard: { ...TD2_BASE, padCols: 8, windMin: 250, windMax: 700, gustMin: 0, gustMax: 1, gustV: 1700, terrain: 5, refillPct: 15, parUsed: 1500, parTick: 3500 },
  expert: { ...TD2_BASE, padCols: 7, windMin: 300, windMax: 750, gustMin: 1, gustMax: 2, gustV: 2000, terrain: 6, refillPct: 10, parUsed: 1500, parTick: 3500 },
};
/** A level's row at a revision. */
export function touchdownLevelRow(level: Level, rev: TouchdownRev): TouchdownLevel {
  return rev === 2 ? TOUCHDOWN2_LEVELS[level] : TOUCHDOWN_LEVELS[level];
}
/** Every tick of thrust a level gives a run: the tank and the pads' refills (all but the last's). */
export function touchdown2Supply(lv: TouchdownLevel): number {
  return lv.tank + (lv.pads - 1) * Math.floor((lv.tank * (lv.refillPct ?? 0)) / 100);
}

/** The level a run was dealt at (absent on a deal = Normal). */
export function touchdownLevelOf(level?: Level | null): Level {
  return level && level !== "normal" && level in TOUCHDOWN_LEVELS ? level : "normal";
}

/* ================================ The craft ================================ */

/** The round-3 craft, 15 × 13 art pixels: dome (c w W C), hull (g G d), running lights (r), legs (k), nozzle (e E). */
export const TD_CRAFT_ROWS: readonly string[] = [
  "......ccc......",
  ".....cwWcC.....",
  "....cWwccCC....",
  "....cccccCC....",
  "...gGGGgggggd..",
  "..gGgggggggggd.",
  ".gGgggggggggggd",
  ".ggrggrggrgggdd",
  "..ddddddddddd..",
  "...k..eEe..k...",
  "..k...eEe...k..",
  ".k...........k.",
  "kk...........kk",
];
/**
 * Half the span of the craft's feet when level (1/256 px): 22.5 px. The pad's score bands are judged on the craft's
 * centre: the gold band is the middle 12% each side; the green band runs out to halfway between the gold's edge and the
 * furthest the centre can sit with both feet still on the deck (half the pad less this), the amber edge beyond it.
 */
export const TD_FOOT_HALF = 5760;
/** The gold and green bands' half-widths (px) on a pad `width` px wide; the amber edge is the rest. */
export function touchdownCentreBands(width: number): { gold: number; green: number } {
  return { gold: (12 * width) / 100, green: (62 * width - (100 * TD_FOOT_HALF) / TD_FP) / 200 };
}
/** The sprite's own centre (art px): it sits on the craft's position. */
const CX = 7;
const CY = 6;
/** The rotated grid's half size (art px): ceil(hypot(15, 13) / 2) + 1. */
export const TD_GRID_R = 11;

/** sin and cos of 0 … 30° in quarter degrees, × 65536. */
const SIN_Q: readonly number[] = [0,286,572,858,1144,1430,1716,2001,2287,2573,2859,3144,3430,3715,4001,4286,4572,4857,5142,5427,5712,5997,6281,6566,6850,7135,7419,7703,7987,8271,8554,8838,9121,9404,9687,9970,10252,10534,10817,11098,11380,11662,11943,12224,12505,12785,13066,13346,13626,13905,14185,14464,14742,15021,15299,15577,15855,16132,16409,16686,16962,17238,17514,17789,18064,18339,18613,18887,19161,19434,19707,19980,20252,20524,20795,21066,21336,21607,21876,22146,22415,22683,22951,23219,23486,23753,24019,24285,24550,24815,25080,25343,25607,25870,26132,26394,26656,26917,27177,27437,27697,27956,28214,28472,28729,28986,29242,29498,29753,30007,30261,30515,30767,31019,31271,31522,31772,32022,32271,32520,32768];
const COS_Q: readonly number[] = [65536,65535,65534,65530,65526,65520,65514,65505,65496,65485,65474,65461,65446,65431,65414,65396,65376,65356,65334,65311,65287,65261,65234,65206,65177,65146,65115,65082,65048,65012,64975,64937,64898,64858,64816,64773,64729,64684,64637,64589,64540,64490,64439,64386,64332,64277,64220,64163,64104,64044,63983,63920,63856,63791,63725,63658,63589,63520,63449,63376,63303,63228,63152,63075,62997,62918,62837,62755,62672,62588,62503,62416,62328,62239,62149,62058,61966,61872,61777,61681,61584,61485,61386,61285,61183,61080,60976,60870,60764,60656,60547,60437,60326,60214,60100,59986,59870,59753,59635,59516,59396,59274,59152,59028,58903,58777,58650,58522,58393,58263,58131,57999,57865,57730,57594,57457,57319,57180,57040,56898,56756];
/** The largest lean the table covers (quarter degrees). */
export const TD_MAX_Q = SIN_Q.length - 1;

/** sin of a quarter-degree angle × 65536 (signed). */
export function tdSin(q: number): number {
  const a = Math.min(TD_MAX_Q, Math.abs(q));
  return q < 0 ? -SIN_Q[a]! : SIN_Q[a]!;
}
export function tdCos(q: number): number {
  return COS_Q[Math.min(TD_MAX_Q, Math.abs(q))]!;
}

/** One occupied cell of the rotated craft: grid place (i, j: 0 … 2R), its sprite letter, and the cell kind. */
export interface TouchdownCell {
  i: number;
  j: number;
  ch: string;
  /** 1 a leg, 2 a foot (a leg's bottom row), 0 the body. */
  leg: number;
}

const grids = new Map<number, readonly TouchdownCell[]>();

/**
 * The craft rotated by `q` quarter degrees (positive leans the nose right), sampled pixel by pixel: each cell of the
 * (2R + 1)² grid takes the sprite pixel its centre maps back to (rounded), exactly as the art draws it.
 */
export function touchdownCraftGrid(q: number): readonly TouchdownCell[] {
  let g = grids.get(q);
  if (g) return g;
  const s = tdSin(q);
  const c = tdCos(q);
  const out: TouchdownCell[] = [];
  const R = TD_GRID_R;
  const w = TD_CRAFT_ROWS[0]!.length;
  const h = TD_CRAFT_ROWS.length;
  for (let y = -R; y <= R; y++) {
    for (let x = -R; x <= R; x++) {
      const sx = Math.floor((c * x + s * y + 32768) / 65536) + CX;
      const sy = Math.floor((-s * x + c * y + 32768) / 65536) + CY;
      if (sx < 0 || sx >= w || sy < 0 || sy >= h) continue;
      const ch = TD_CRAFT_ROWS[sy]![sx]!;
      if (ch === ".") continue;
      out.push({ i: x + R, j: y + R, ch, leg: ch === "k" ? (sy === h - 1 ? 2 : 1) : 0 });
    }
  }
  g = out;
  grids.set(q, g);
  return g;
}

/* ================================ The deal ================================ */

export interface TouchdownGust {
  /** Pad tick the front enters the world, its way (1 from the left, -1 from the right) and its wind (1/4096 px a tick). */
  start: number;
  dir: number;
  v: number;
}

/** One pad as dealt (never changed). */
export interface TouchdownPad {
  /** Each column's ground top (px). */
  ground: readonly number[];
  /** The pad's top (px) and its x range at rest (px); Expert's deck slides by `slide`. */
  padY: number;
  padL: number;
  padR: number;
  /** Expert: the rail's centre, the slide's half-travel (px), period and phase (ticks); null elsewhere. */
  slide: { mid: number; amp: number; period: number; phase: number } | null;
  /** Expert's deck thickness (px; 0 elsewhere). */
  deck: number;
  /** The spawn: centre x (px) and sideways speed (1/4096 px a tick). */
  spawnX: number;
  spawnVx: number;
  /** The steady wind (1/4096 px a tick, + to the right) and the gusts. */
  wind: number;
  gusts: readonly TouchdownGust[];
}

function pick(rng: number, n: number): { rng: number; v: number } {
  const r = rngBelow(rng, n);
  return { rng: r.state, v: r.value };
}

/**
 * touchdownRev 2's ground (terrain 3 … 6), written over the rolling walk: the pad's first column and its top.
 *  3 (Easy): a broad pad in open rolling ground; 4 (Normal): the pad up on a hill or down in a dip, the ground stepping
 *  away from it; 5 (Hard): a stack of rock a few columns to each side of the pad; 6 (Expert): the pad on a tower over a
 *  low floor, with one or two other towers standing apart from it.
 */
function terrain2(rng0: number, lv: TouchdownLevel, ground: number[]): { rng: number; padY: number; c0: number } {
  const H = TD_WORLD_H;
  let rng = rng0;
  const next = (n: number): number => {
    const r = pick(rng, n);
    rng = r.rng;
    return r.v;
  };
  const w = lv.padCols;
  if (lv.terrain === 3) {
    const c0 = 2 + next(TD_COLS - 4 - w);
    const padY = art(Math.floor((H * 80) / 100));
    for (let c = c0; c < c0 + w; c++) ground[c] = padY;
    return { rng, padY, c0 };
  }
  if (lv.terrain === 4) {
    const c0 = 2 + next(TD_COLS - 4 - w);
    const padY = art(Math.floor((H * (60 + next(25))) / 100));
    for (let c = c0; c < c0 + w; c++) ground[c] = padY;
    // The ground walks away from the pad either side, up out of a dip or down off a hill.
    const lo = Math.floor((H * 58) / 100);
    const hi = Math.floor((H * 90) / 100);
    for (const dir of [-1, 1]) {
      let y = padY;
      for (let c = dir < 0 ? c0 - 1 : c0 + w; c >= 0 && c < TD_COLS; c += dir) {
        y = Math.max(lo, Math.min(hi, y + next(25) - 12));
        ground[c] = art(y);
      }
    }
    return { rng, padY, c0 };
  }
  if (lv.terrain === 5) {
    const c0 = 7 + next(TD_COLS - 14 - w + 1);
    const padY = art(Math.floor((H * (72 + next(11))) / 100));
    for (let c = c0; c < c0 + w; c++) ground[c] = padY;
    // Two stacks, two columns wide: the gap to the pad and the height are dealt for each side.
    const stack = (at: number) => {
      const top = art(Math.floor((H * (52 + next(10))) / 100));
      for (let c = at; c < at + 2; c++) if (c >= 0 && c < TD_COLS) ground[c] = top;
    };
    stack(c0 - 4 - next(3));
    stack(c0 + w + 2 + next(3));
    return { rng, padY, c0 };
  }
  // Expert: a low floor, the pad's tower, and other towers at least five columns from it.
  for (let c = 0; c < TD_COLS; c++) ground[c] = art(Math.floor((H * (88 + next(4))) / 100));
  const c0 = 3 + next(TD_COLS - 6 - w + 1);
  const padY = art(Math.floor((H * (54 + next(19))) / 100));
  for (let c = c0; c < c0 + w; c++) ground[c] = padY;
  const spots: number[] = [];
  for (let c = 1; c <= TD_COLS - 3; c++) if (c + 1 < c0 - 5 || c > c0 + w + 4) spots.push(c);
  const towers = 1 + next(2);
  let first = -99;
  for (let i = 0; i < towers && spots.length; i++) {
    const at = spots[next(spots.length)]!;
    if (Math.abs(at - first) < 5) continue;
    first = at;
    const top = art(Math.floor((H * (48 + next(16))) / 100));
    ground[at] = top;
    ground[at + 1] = top;
  }
  return { rng, padY, c0 };
}

/** Px snapped down to the art grid. */
const art = (px: number): number => Math.floor(px / TD_ART) * TD_ART;

/** Pad `k` of a seed's run at a level (pure: the same for every player and the server). */
export function touchdownPad(seed: number, levelName: Level, k: number, rev: TouchdownRev = 1): TouchdownPad {
  const lv = touchdownLevelRow(touchdownLevelOf(levelName), rev);
  let rng = (seed ^ Math.imul(k + 1, 0x9e3779b1) ^ 0x70d0) | 0;
  const H = TD_WORLD_H;
  const ground: number[] = new Array(TD_COLS).fill(0);
  let r: { rng: number; v: number };
  // Rolling ground: a walk between 0.76 H and 0.9 H, a step a column.
  let y = Math.floor((H * 82) / 100);
  for (let c = 0; c < TD_COLS; c++) {
    r = pick(rng, 19);
    rng = r.rng;
    y = Math.max(Math.floor((H * 76) / 100), Math.min(Math.floor((H * 90) / 100), y + r.v - 9));
    ground[c] = art(y);
  }
  let padY = art(Math.floor((H * 80) / 100));
  let padL = 0;
  let padR = 0;
  let slide: TouchdownPad["slide"] = null;
  let deck = 0;
  if (lv.terrain >= 3) {
    const t = terrain2(rng, lv, ground);
    rng = t.rng;
    padY = t.padY;
    padL = t.c0 * TD_COL_PX;
    padR = (t.c0 + lv.padCols) * TD_COL_PX;
  } else if (lv.terrain === 0) {
    r = pick(rng, TD_COLS - 4 - lv.padCols);
    rng = r.rng;
    const c0 = 2 + r.v;
    for (let c = c0; c < c0 + lv.padCols; c++) ground[c] = padY;
    padL = c0 * TD_COL_PX;
    padR = (c0 + lv.padCols) * TD_COL_PX;
  } else if (lv.terrain === 1) {
    // The pad on a ledge: the high side a cliff above it, the other side a drop.
    padY = art(Math.floor((H * 70) / 100));
    r = pick(rng, TD_COLS - 14 - lv.padCols);
    rng = r.rng;
    const c0 = 6 + r.v;
    r = pick(rng, 2);
    rng = r.rng;
    const highLeft = r.v === 0;
    for (let c = 0; c < TD_COLS; c++) {
      r = pick(rng, 3);
      rng = r.rng;
      if (c >= c0 && c < c0 + lv.padCols) ground[c] = padY;
      else if ((c < c0) === highLeft) ground[c] = art(Math.floor((H * 66) / 100) + r.v * TD_ART - TD_ART);
      else ground[c] = art(Math.floor((H * 86) / 100) + r.v * TD_ART);
    }
    padL = c0 * TD_COL_PX;
    padR = (c0 + lv.padCols) * TD_COL_PX;
  } else {
    // Expert: two spires at a fifth and four fifths, the floor low between them, the deck raised on a rail.
    const s1 = 6;
    const s2 = TD_COLS - 7;
    for (let c = 0; c < TD_COLS; c++) {
      if (c === s1 || c === s2) ground[c] = art(Math.floor((H * 42) / 100) + (c === s2 ? 9 : 0));
      else if (c > s1 && c < s2) ground[c] = art(Math.floor((H * 86) / 100));
    }
    padY = art(Math.floor((H * 60) / 100));
    deck = 9;
    const railL = (s1 + 2) * TD_COL_PX;
    const railR = s2 * TD_COL_PX - TD_COL_PX;
    const mid = Math.floor((railL + railR) / 2);
    const amp = Math.floor((railR - railL - lv.deckPx) / 2);
    r = pick(rng, 360);
    rng = r.rng;
    const period = 420 + r.v;
    r = pick(rng, period);
    rng = r.rng;
    slide = { mid, amp, period, phase: r.v };
    padL = mid - (lv.deckPx >> 1);
    padR = padL + lv.deckPx;
  }
  // The spawn: within 110 px of the pad's middle (Expert: anywhere across, so some pads mean clearing a spire).
  const padMid = (padL + padR) >> 1;
  const wide = lv.terrain === 2 || lv.terrain === 6;
  const sx0 = wide ? 40 : Math.max(60, padMid - 110);
  const sx1 = wide ? TD_WORLD_W - 40 : Math.min(TD_WORLD_W - 60, padMid + 110);
  r = pick(rng, sx1 - sx0 + 1);
  rng = r.rng;
  const spawnX = sx0 + r.v;
  r = pick(rng, 2049);
  rng = r.rng;
  const spawnVx = r.v - 1024;
  let wind = 0;
  if (lv.windMax > 0) {
    r = pick(rng, lv.windMax - lv.windMin + 1);
    rng = r.rng;
    const mag = lv.windMin + r.v;
    r = pick(rng, 2);
    rng = r.rng;
    wind = r.v ? mag : -mag;
  }
  const gusts: TouchdownGust[] = [];
  if (lv.gustMax > 0) {
    r = pick(rng, lv.gustMax - lv.gustMin + 1);
    rng = r.rng;
    const n = lv.gustMin + r.v;
    let at = 60;
    for (let g = 0; g < n; g++) {
      r = pick(rng, 240);
      rng = r.rng;
      const start = at + r.v;
      r = pick(rng, 2);
      rng = r.rng;
      gusts.push({ start, dir: r.v ? 1 : -1, v: lv.gustV });
      at = start + 300;
    }
  }
  return { ground, padY, padL, padR, slide, deck, spawnX, spawnVx, wind, gusts };
}

/** Expert's deck offset from its rest place at a pad tick (px; 0 for a pad that does not slide). */
export function touchdownSlide(pad: Pick<TouchdownPad, "slide">, padTick: number): number {
  const sl = pad.slide;
  if (!sl) return 0;
  const half = sl.period >> 1;
  const u = (padTick + sl.phase) % sl.period;
  const q = u < half ? u : sl.period - u;
  return -sl.amp + Math.floor((2 * sl.amp * q) / half);
}

/** The pad's x range at a pad tick (px). */
export function touchdownPadSpan(pad: TouchdownPad, padTick: number): { l: number; r: number } {
  const d = touchdownSlide(pad, padTick);
  return { l: pad.padL + d, r: pad.padR + d };
}

/** The gust front's x and the body's x range at a pad tick (px), or null while it is off the world. */
export function touchdownGustAt(g: TouchdownGust, padTick: number): { front: number; l: number; r: number } | null {
  if (padTick < g.start) return null;
  const run = (padTick - g.start) * TD_FRONT_PX;
  if (run > TD_WORLD_W + TD_GUST_LEN) return null;
  if (g.dir > 0) return { front: run, l: run - TD_GUST_LEN, r: run };
  const front = TD_WORLD_W - run;
  return { front, l: front, r: front + TD_GUST_LEN };
}

/** The wind (1/4096 px a tick) at x px on a pad tick: the steady wind, or a gust's inside its body. */
export function touchdownWindAt(pad: TouchdownPad, padTick: number, xPx: number): { v: number; gust: number } {
  for (let i = 0; i < pad.gusts.length; i++) {
    const g = pad.gusts[i]!;
    const at = touchdownGustAt(g, padTick);
    if (at && xPx >= at.l && xPx < at.r) return { v: g.dir * g.v, gust: i + 1 };
  }
  return { v: pad.wind, gust: 0 };
}

/* ================================ State ================================ */

/** A display event the art and sounds read (never read back by the sim). */
export interface TouchdownPop {
  t: number;
  /** 1 landed, 2 crashed, 3 tank dry, 4 next pad, 5 gust reached the craft, 6 the burn started. */
  k: number;
  /** For a landing: the points it added, its zone (2 gold, 1 green, 0 amber) and softness (0 … 1000). */
  v: number;
  z: number;
  s: number;
}

/** One landed pad's facts (what the scoring reads). */
export interface TouchdownLanding {
  /** Fall speed at touchdown (1/4096 px a tick), the centre's offset from the pad's centre (1/256 px). */
  vy: number;
  off: number;
  /** 0 … 1000 softness, 0 / 500 / 1000 centre, fuel left (ticks). */
  soft: number;
  centre: number;
  fuel: number;
  tilt: number;
  /** touchdownRev 2: the sideways speed (1/4096 px a tick) and the grades (centring, lean, sideways, fall: 0 rough, 1 good, 2 perfect). */
  vx?: number;
  grades?: readonly [number, number, number, number];
}

/** touchdownRev 2: a landing's grade as a whole is its worst part: 0 rough, 1 good, 2 perfect. */
export function touchdownGrade(l: Pick<TouchdownLanding, "grades">): number {
  return l.grades ? Math.min(...l.grades) : 0;
}
/** How many of a run's landings were perfect in every part (touchdownRev 2). */
export function touchdownPerfects(landings: readonly TouchdownLanding[]): number {
  return landings.filter((l) => l.grades && touchdownGrade(l) === 2).length;
}

export interface TouchdownState {
  rev: number;
  tick: number;
  seed: number;
  level: Level;
  lv: TouchdownLevel;
  /** This pad (0 …), its deal, and the tick it started. */
  pad: number;
  deal: TouchdownPad;
  padStart: number;
  /** 0 flying, 1 landed and holding (until holdEnd); touchdownRev 2: 2 down off the pad, 3 crashed (until holdEnd). */
  phase: number;
  holdEnd: number;
  /** The craft's centre (1/256 px) with the 1/16 sub-steps, its velocity (1/4096 px a tick), its lean (quarter °). */
  x: number;
  y: number;
  xf: number;
  yf: number;
  vx: number;
  vy: number;
  ang: number;
  /** The controls as last sent: the slider's step and the thrust bit; burning is thrust with fuel. */
  slider: number;
  thrust: number;
  burning: number;
  fuel: number;
  /** 1 once the tank ran dry (the run ends where the craft comes down). */
  dry: number;
  /** The gust the craft is in (0 none, else its index + 1) and the wind it feels. */
  inGust: number;
  wind: number;
  landings: TouchdownLanding[];
  /** 0 playing, 1 every pad landed, 2 lost. `why`: 1 crashed, 2 the tank dry, 3 the clock. */
  ended: number;
  why: number;
  endTick: number;
  /** The crash: where (1/256 px), the fall speed and lean then. */
  crashX: number;
  crashY: number;
  crashVy: number;
  crashAng: number;
  acted: number;
  /** touchdownRev 2: ticks of thrust burnt in the run, crashes, and the fuel the last landing put back (ticks). */
  used: number;
  crashes: number;
  refill: number;
  pops: TouchdownPop[];
  /** This pad's flight: x px, y px, burning, every TD_TRAIL_EVERY ticks (the reveal's trace; display only). */
  trail: number[];
  /** Where the craft first met a gust on this pad (px; -1 none) and whether it was leaning into it then. */
  gustX: number;
  gustY: number;
  gustLean: number;
}

function startPad(s: TouchdownState, k: number, tick: number): TouchdownState {
  const deal = touchdownPad(s.seed, s.level, k, touchdownRevOf(s.rev));
  return {
    ...s,
    pad: k,
    deal,
    padStart: tick,
    phase: 0,
    holdEnd: 0,
    x: deal.spawnX * TD_FP,
    y: TD_SPAWN_Y * TD_FP,
    xf: 0,
    yf: 0,
    vx: deal.spawnVx,
    vy: 341,
    ang: 0,
    burning: 0,
    fuel: s.rev >= 2 ? s.fuel : s.lv.tank,
    inGust: 0,
    wind: deal.wind,
    trail: [deal.spawnX, TD_SPAWN_Y, 0],
    gustX: -1,
    gustY: -1,
    gustLean: 0,
  };
}

export function touchdownInit(seed: number, levelName?: Level | null, rev: TouchdownRev = 1): TouchdownState {
  const level = touchdownLevelOf(levelName);
  const lv = touchdownLevelRow(level, rev);
  const base: TouchdownState = {
    rev,
    tick: 0,
    seed,
    level,
    lv,
    pad: 0,
    deal: touchdownPad(seed, level, 0, rev),
    padStart: 0,
    phase: 0,
    holdEnd: 0,
    x: 0,
    y: 0,
    xf: 0,
    yf: 0,
    vx: 0,
    vy: 0,
    ang: 0,
    slider: TD_SLIDER_LEVEL,
    thrust: 0,
    burning: 0,
    fuel: lv.tank,
    dry: 0,
    inGust: 0,
    wind: 0,
    landings: [],
    ended: 0,
    why: 0,
    endTick: 0,
    crashX: 0,
    crashY: 0,
    crashVy: 0,
    crashAng: 0,
    acted: 0,
    used: 0,
    crashes: 0,
    refill: 0,
    pops: [],
    trail: [],
    gustX: -1,
    gustY: -1,
    gustLean: 0,
  };
  return startPad(base, 0, 0);
}

/* ================================ Rules ================================ */

function pushPop(pops: TouchdownPop[], p: TouchdownPop): TouchdownPop[] {
  const out = pops.length >= 12 ? pops.slice(pops.length - 11) : pops.slice();
  out.push(p);
  return out;
}

/** n ÷ d rounded towards 0 (d > 0), the same for either sign. */
function sdiv(n: number, d: number): number {
  return n < 0 ? -Math.floor(-n / d) : Math.floor(n / d);
}

/** The readout's tenths (px/s ÷ 20) for a speed in 1/4096 px a tick. */
export function touchdownTenths(v: number): number {
  return Math.floor((Math.abs(v) * 30) / 4096);
}

/** The ground's top at column c (px; off the world's sides, the edge column's). */
export function touchdownGroundTop(pad: TouchdownPad, c: number): number {
  return pad.ground[Math.max(0, Math.min(TD_COLS - 1, c))]!;
}

/** Each occupied cell's world box (1/256 px) for a craft at (x, y) leaning q. */
export function touchdownCellBox(x: number, y: number, cell: TouchdownCell): { l: number; t: number; r: number; b: number } {
  const half = (TD_ART * TD_FP) >> 1;
  const step = TD_ART * TD_FP;
  const l = x - half + (cell.i - TD_GRID_R) * step;
  const t = y - half + (cell.j - TD_GRID_R) * step;
  return { l, t, r: l + step, b: t + step };
}

/** What the craft touches at (x, y, q) on a pad tick: nothing, or the cells that overlap ground or deck. */
interface Contact {
  /** Every overlapping cell, whether each overlaps only the pad's surface, and how far it is in from the top (1/256 px). */
  cells: { cell: TouchdownCell; onPad: boolean; depth: number }[];
}

function contactAt(pad: TouchdownPad, padTick: number, x: number, y: number, q: number): Contact | null {
  const span = touchdownPadSpan(pad, padTick);
  const padY = pad.padY * TD_FP;
  const deckB = (pad.padY + pad.deck) * TD_FP;
  const pl = span.l * TD_FP;
  const pr = span.r * TD_FP;
  // Quick reject: the craft's lowest possible cell (TD_GRID_R + 1 art px below its centre) above every surface near it.
  const reach = (TD_GRID_R + 1) * TD_ART * TD_FP;
  let near = pad.deck ? padY : Infinity;
  const n0 = Math.floor((x - reach) / (TD_COL_PX * TD_FP));
  const n1 = Math.floor((x + reach) / (TD_COL_PX * TD_FP));
  for (let c = n0; c <= n1; c++) near = Math.min(near, touchdownGroundTop(pad, c) * TD_FP);
  if (y + reach <= near) return null;
  let hits: Contact["cells"] | null = null;
  for (const cell of touchdownCraftGrid(q)) {
    const b = touchdownCellBox(x, y, cell);
    let groundHit = false;
    let onPadGround = true;
    let depth = 0;
    // The ground's columns under the cell (Easy, Normal and Hard's pad is ground at the pad's top inside its span).
    const c0 = Math.floor(b.l / (TD_COL_PX * TD_FP));
    const c1 = Math.floor((b.r - 1) / (TD_COL_PX * TD_FP));
    for (let c = c0; c <= c1; c++) {
      const top = touchdownGroundTop(pad, c) * TD_FP;
      if (b.b <= top) continue;
      groundHit = true;
      depth = Math.max(depth, b.b - top);
      const colL = c * TD_COL_PX * TD_FP;
      const colR = colL + TD_COL_PX * TD_FP;
      if (pad.deck || top !== padY || colL < pl || colR > pr) onPadGround = false;
    }
    // Expert's deck.
    const deckHit = pad.deck > 0 && b.r > pl && b.l < pr && b.b > padY && b.t < deckB;
    const hit = groundHit || deckHit;
    const onPad = pad.deck ? deckHit && !groundHit : onPadGround;
    if (!hit) continue;
    (hits ??= []).push({ cell, onPad, depth });
  }
  return hits ? { cells: hits } : null;
}

/** The parts sum of a list of landings (the live HUD's figure and the landing's juice). */
function landedSum(lv: TouchdownLevel, landings: readonly TouchdownLanding[]): number {
  return stdSum(touchdownParts(lv, landings));
}

function endRun(s: TouchdownState, ended: number, why: number, pop: TouchdownPop | null): TouchdownState {
  return { ...s, ended, why, endTick: s.tick, burning: 0, pops: pop ? pushPop(s.pops, pop) : s.pops };
}

export function touchdownStep(prev: TouchdownState, input: ArcadeInputEvent | null): TouchdownState {
  if (prev.ended) return prev;
  let s: TouchdownState = { ...prev, tick: prev.tick + 1 };

  if (input && input.k === TD_INPUT) {
    s.acted = 1;
    s.slider = Math.max(0, Math.min(TD_SLIDER_STEPS - 1, input.a));
    s.thrust = input.b ? 1 : 0;
  }

  if (s.rev >= 2 && s.phase !== 0 && s.phase !== 1) {
    // touchdownRev 2: crashed (back to the start of this approach once the wait is over), or down off the pad.
    if (s.phase === 3) {
      s.burning = 0;
      if (s.tick >= TD_RUN_TICKS) return endRun(s, 2, 3, null);
      if (s.tick >= s.holdEnd) s = { ...startPad(s, s.pad, s.tick), pops: pushPop(s.pops, { t: s.tick, k: 7, v: 0, z: 0, s: 0 }) };
      return s;
    }
    if (!s.thrust || s.fuel <= 0) {
      s.burning = 0;
      return s.tick >= TD_RUN_TICKS ? endRun(s, 2, 3, null) : s;
    }
    s.phase = 0; // Thrust lifts it off again: the tick flies as any other.
  }

  if (s.phase === 1) {
    if (s.tick >= s.holdEnd) s = { ...startPad(s, s.pad + 1, s.tick), pops: pushPop(s.pops, { t: s.tick, k: 4, v: 0, z: 0, s: 0 }) };
    if (s.tick >= TD_RUN_TICKS) return endRun(s, 2, 3, null);
    return s;
  }

  const lv = s.lv;
  const pt = s.tick - s.padStart;

  // Turn towards the slider's lean.
  // touchdownRev 2: the thumb turns the craft while it is held, and nothing brings it back.
  const turn = Math.sign(s.slider - TD_SLIDER_LEVEL);
  const target = s.rev >= 2 ? (turn ? turn * TD_MAX_Q : s.ang) : (s.slider - TD_SLIDER_LEVEL) * TD_LEAN_STEP;
  if (s.ang < target) s.ang = Math.min(target, s.ang + TD_TURN);
  else if (s.ang > target) s.ang = Math.max(target, s.ang - TD_TURN);

  // Thrust along the nose, while the tank lasts.
  let ax = 0;
  let ay = lv.grav;
  const wasBurning = s.burning;
  s.burning = s.thrust && s.fuel > 0 ? 1 : 0;
  if (s.burning) {
    s.fuel -= 1;
    if (s.rev >= 2) s.used += 1;
    ax += sdiv(lv.thrust * tdSin(s.ang), 65536);
    ay -= sdiv(lv.thrust * tdCos(s.ang), 65536);
    if (!wasBurning) s.pops = pushPop(s.pops, { t: s.tick, k: 6, v: 0, z: 0, s: 0 });
    if (s.fuel === 0 && !s.dry) {
      s.dry = 1;
      s.pops = pushPop(s.pops, { t: s.tick, k: 3, v: 0, z: 0, s: 0 });
    }
  }

  // The wind where the craft is: drag pulls its sideways speed towards the wind's.
  const xPx = s.x >> 8;
  const w = touchdownWindAt(s.deal, pt, xPx);
  if (w.gust && w.gust !== s.inGust) {
    s.pops = pushPop(s.pops, { t: s.tick, k: 5, v: 0, z: 0, s: 0 });
    if (s.gustX < 0) {
      const g = s.deal.gusts[w.gust - 1]!;
      s.gustX = xPx;
      s.gustY = s.y >> 8;
      // Leaning into it: a gust from the left (pushing right) wants a lean left.
      s.gustLean = g.dir > 0 ? (s.ang < 0 ? 1 : 0) : s.ang > 0 ? 1 : 0;
    }
  }
  s.inGust = w.gust;
  s.wind = w.v;
  ax += sdiv(w.v - s.vx, 128);

  s.vx = Math.max(-TD_VMAX, Math.min(TD_VMAX, s.vx + ax));
  s.vy = Math.max(-TD_VMAX, Math.min(TD_VMAX, s.vy + ay));
  const tx = s.xf + s.vx;
  const ty = s.yf + s.vy;
  s.x += tx >> 4;
  s.y += ty >> 4;
  s.xf = tx & 15;
  s.yf = ty & 15;

  // The world's sides and top hold the craft in.
  const minX = TD_SIDE_PX * TD_FP;
  const maxX = (TD_WORLD_W - TD_SIDE_PX) * TD_FP;
  if (s.x < minX) {
    s.x = minX;
    s.xf = 0;
    if (s.vx < 0) s.vx = 0;
  } else if (s.x > maxX) {
    s.x = maxX;
    s.xf = 0;
    if (s.vx > 0) s.vx = 0;
  }
  if (s.y < 8 * TD_FP) {
    s.y = 8 * TD_FP;
    s.yf = 0;
    if (s.vy < 0) s.vy = 0;
  }

  // The flight's trace (display only).
  if (pt % TD_TRAIL_EVERY === 0 && s.trail.length < TD_TRAIL_MAX * 3) s.trail = [...s.trail, s.x >> 8, s.y >> 8, s.burning];

  // Touchdown?
  const hit = contactAt(s.deal, pt, s.x, s.y, s.ang);
  if (hit) return s.rev >= 2 ? touchdown2(s, prev, pt, hit) : touchdown(s, pt, hit);

  if (s.tick >= TD_RUN_TICKS) return endRun(s, 2, 3, null);
  return s;
}

function touchdown(s: TouchdownState, pt: number, hit: Contact): TouchdownState {
  const lv = s.lv;
  const span = touchdownPadSpan(s.deal, pt);
  const feet = touchdownCraftGrid(s.ang).filter((c) => c.leg === 2);
  let footL = Infinity;
  let footR = -Infinity;
  for (const f of feet) {
    const b = touchdownCellBox(s.x, s.y, f);
    footL = Math.min(footL, b.l);
    footR = Math.max(footR, b.r);
  }
  const legsOnly = hit.cells.every((h) => h.cell.leg > 0 && h.onPad);
  const feetOn = footL >= span.l * TD_FP && footR <= span.r * TD_FP;
  const fallOk = s.vy * 30 <= lv.safeTenths * 4096;
  const tiltOk = Math.abs(s.ang) <= lv.tiltQ;
  if (legsOnly && feetOn && fallOk && tiltOk) {
    // Rest on the pad: the lowest cell's bottom on its top.
    let low = -Infinity;
    for (const c of touchdownCraftGrid(s.ang)) low = Math.max(low, touchdownCellBox(s.x, s.y, c).b);
    const y = s.y - (low - s.deal.padY * TD_FP);
    const L = lv.safeTenths * 4096;
    const wv = Math.max(0, s.vy) * 30;
    const soft = 2 * wv <= L ? 1000 : Math.max(0, Math.floor((1000 * 2 * (L - wv)) / L));
    const mid = (span.l + span.r) * (TD_FP >> 1);
    const off = s.x - mid;
    const width = (span.r - span.l) * TD_FP;
    const a = Math.abs(off) * 100;
    const centre = a <= 12 * width ? 1000 : 2 * a <= 62 * width - 100 * TD_FOOT_HALF ? 500 : 0;
    const landing: TouchdownLanding = { vy: Math.max(0, s.vy), off, soft, centre, fuel: s.fuel, tilt: s.ang };
    const before = landedSum(lv, s.landings);
    const landings = [...s.landings, landing];
    const gain = landedSum(lv, landings) - before;
    let out: TouchdownState = {
      ...s,
      y,
      yf: 0,
      vx: 0,
      vy: 0,
      burning: 0,
      landings,
      phase: 1,
      holdEnd: s.tick + TD_HOLD_TICKS,
      trail: s.trail.length < TD_TRAIL_MAX * 3 ? [...s.trail, s.x >> 8, y >> 8, 0] : s.trail,
      pops: pushPop(s.pops, { t: s.tick, k: 1, v: gain, z: centre === 1000 ? 2 : centre ? 1 : 0, s: soft }),
    };
    if (landings.length >= lv.pads) out = endRun(out, 1, 0, null);
    else if (s.dry) out = endRun(out, 2, 2, null);
    return out;
  }
  return {
    ...endRun(s, 2, s.dry ? 2 : 1, { t: s.tick, k: 2, v: 0, z: 0, s: 0 }),
    crashX: s.x,
    crashY: s.y,
    crashVy: s.vy,
    crashAng: s.ang,
  };
}

/** A figure's grade against [perfect, good, rough] (2, 1, 0), or -1 past the last. `v` and the limits share units. */
function grade2(v: number, lim: readonly [number, number, number], unit: number): number {
  return v <= lim[0] * unit ? 2 : v <= lim[1] * unit ? 1 : v <= lim[2] * unit ? 0 : -1;
}

/** touchdownRev 2: the craft met the ground. A graded pad, a safe landing off it, or a crash. */
function touchdown2(s: TouchdownState, prev: TouchdownState, pt: number, hit: Contact): TouchdownState {
  const span = touchdownPadSpan(s.deal, pt);
  const boxes = touchdownCraftGrid(s.ang).filter((c) => c.leg === 2).map((f) => touchdownCellBox(s.x, s.y, f));
  const footL = Math.min(...boxes.map((b) => b.l));
  const footR = Math.max(...boxes.map((b) => b.r));
  const fall = grade2(Math.max(0, s.vy) * 30, TD2_FALL, 4096);
  const side = grade2(Math.abs(s.vx) * 30, TD2_SIDE, 4096);
  const lean = grade2(Math.abs(s.ang), TD2_LEAN, 1);
  // Down on its legs, on top of what they met (a leg against a rock's side is a crash).
  const onLegs = hit.cells.every((h) => h.cell.leg > 0 && h.depth <= (TD_ART + 1) * TD_FP);
  if (onLegs && fall >= 0 && side >= 0 && lean >= 0) {
    if (hit.cells.every((h) => h.onPad) && footL >= span.l * TD_FP && footR <= span.r * TD_FP) return landed2(s, span, [lean, side, fall]);
    // Off the pad: safe only with ground close under both feet.
    const under = (x: number): number => touchdownGroundTop(s.deal, Math.floor(x / (TD_COL_PX * TD_FP))) * TD_FP;
    const low = Math.max(...boxes.map((b) => b.b));
    if (under(footL) - low <= TD2_REST_PX * TD_FP && under(footR - 1) - low <= TD2_REST_PX * TD_FP) {
      const down: TouchdownState = { ...s, x: prev.x, y: prev.y, xf: 0, yf: 0, ang: prev.ang, vx: 0, vy: 0, burning: 0, phase: 2 };
      down.pops = pushPop(s.pops, { t: s.tick, k: 8, v: 0, z: 0, s: 0 });
      return s.fuel > 0 ? (s.tick >= TD_RUN_TICKS ? endRun(down, 2, 3, null) : down) : endRun(down, 2, 2, null);
    }
  }
  const crash: TouchdownState = {
    ...s,
    burning: 0,
    phase: 3,
    holdEnd: s.tick + TD2_CRASH_TICKS,
    crashes: s.crashes + 1,
    crashX: s.x,
    crashY: s.y,
    crashVy: s.vy,
    crashAng: s.ang,
    pops: pushPop(s.pops, { t: s.tick, k: 2, v: 0, z: 0, s: 0 }),
  };
  // Nothing left to fly the approach again with.
  if (s.fuel <= 0) return endRun(crash, 2, 2, null);
  return s.tick >= TD_RUN_TICKS ? endRun(crash, 2, 3, null) : crash;
}

/** touchdownRev 2: a pad landed for the first time, graded, the tank topped up unless it is the last. */
function landed2(s: TouchdownState, span: { l: number; r: number }, [lean, side, fall]: readonly [number, number, number]): TouchdownState {
  const lv = s.lv;
  let low = -Infinity;
  for (const c of touchdownCraftGrid(s.ang)) low = Math.max(low, touchdownCellBox(s.x, s.y, c).b);
  const y = s.y - (low - s.deal.padY * TD_FP);
  const off = s.x - (span.l + span.r) * (TD_FP >> 1);
  const width = (span.r - span.l) * TD_FP;
  const a = Math.abs(off) * 100;
  const centre = a <= 12 * width ? 2 : 2 * a <= 62 * width - 100 * TD_FOOT_HALF ? 1 : 0;
  const landing: TouchdownLanding = { vy: Math.max(0, s.vy), off, soft: 500 * fall, centre: 500 * centre, fuel: s.fuel, tilt: s.ang, vx: s.vx, grades: [centre, lean, side, fall] };
  const landings = [...s.landings, landing];
  const last = landings.length >= lv.pads;
  const fuel = last ? s.fuel : Math.min(lv.tank, s.fuel + Math.floor((lv.tank * lv.refillPct!) / 100));
  const before = touchdownPartsSum(s);
  let out: TouchdownState = {
    ...s,
    y,
    yf: 0,
    vx: 0,
    vy: 0,
    burning: 0,
    landings,
    refill: fuel - s.fuel,
    fuel,
    dry: fuel > 0 ? 0 : 1,
    phase: 1,
    holdEnd: s.tick + TD_HOLD_TICKS,
    trail: s.trail.length < TD_TRAIL_MAX * 3 ? [...s.trail, s.x >> 8, y >> 8, 0] : s.trail,
  };
  if (last) out = endRun(out, 1, 0, null);
  else if (s.tick >= TD_RUN_TICKS) out = endRun(out, 2, 3, null);
  out.pops = pushPop(s.pops, { t: s.tick, k: 1, v: touchdownPartsSum(out) - before, z: touchdownGrade(landing), s: 500 * fall });
  return out;
}

/** The pad's tick now (the deck's slide and the gusts read it). */
export function touchdownPadTick(s: Pick<TouchdownState, "tick" | "padStart">): number {
  return s.tick - s.padStart;
}

/* ================================ Scoring ================================ */

export const TD_CORE_MAX = 120;
export const TD_SOFT_MAX = 30;
export const TD_CENTRE_MAX = 30;
export const TD_FUEL_MAX = 20;

export const TOUCHDOWN_STD_SPEC: StdSpec = {
  field: "touchdownRev",
  rev: TOUCHDOWN_REV,
  parts: [
    { key: "core", label: "Pads landed", max: TD_CORE_MAX, of: TOUCHDOWN_LEVELS.normal.pads, item: "pad", how: `the pads you land, ${TD_CORE_MAX} shared evenly over the level's pads` },
    { key: "soft", label: "Softness", max: TD_SOFT_MAX, of: TOUCHDOWN_LEVELS.normal.pads, item: "landing", how: "each pad's share: all of it at half the speed limit or slower, none at the limit" },
    { key: "centre", label: "Centre", max: TD_CENTRE_MAX, of: TOUCHDOWN_LEVELS.normal.pads, item: "landing", how: "each pad's share: all of it inside the gold band, half in the green, none on the amber edge" },
    { key: "fuel", label: "Fuel", max: TD_FUEL_MAX, of: 1, item: "tank", how: "the fuel left at your landings across the run, all of it at the level's par or more" },
  ],
};

/** The parts for a level's landings (the same lines the stored score is). */
export function touchdownParts(lv: TouchdownLevel, landings: readonly TouchdownLanding[]): StdPart[] {
  let soft = 0;
  let centre = 0;
  let fuel = 0;
  for (const l of landings) {
    soft += l.soft;
    centre += l.centre;
    fuel += l.fuel;
  }
  const n = landings.length;
  const par = lv.parFuel * lv.pads;
  return [
    stdPart(TOUCHDOWN_STD_SPEC, "core", stdLine(TD_CORE_MAX, n, lv.pads), `${n} of ${lv.pads} pads`),
    stdPart(TOUCHDOWN_STD_SPEC, "soft", Math.floor((TD_SOFT_MAX * soft) / (1000 * lv.pads)), n ? `${Math.round(soft / n / 10)}% soft on average` : "no landing"),
    stdPart(TOUCHDOWN_STD_SPEC, "centre", Math.floor((TD_CENTRE_MAX * centre) / (1000 * lv.pads)), n ? `${landings.filter((l) => l.centre === 1000).length} in the gold band` : "no landing"),
    stdPart(TOUCHDOWN_STD_SPEC, "fuel", stdLine(TD_FUEL_MAX, fuel, par), `${Math.floor((fuel * 100) / (lv.tank * lv.pads))}% of the tanks left`),
  ];
}

/** touchdownRev 2's parts: Landings 100, Precision 60, Efficiency 20 and Speed 20 (the last two need every pad). */
export const TD2_LANDINGS_MAX = 100;
export const TD2_PRECISION_MAX = 60;
export const TD2_EFFICIENCY_MAX = 20;
export const TD2_SPEED_MAX = 20;
export const TOUCHDOWN2_STD_SPEC: StdSpec = {
  field: "touchdownRev",
  rev: TOUCHDOWN_REV2,
  parts: [
    { key: "core", label: "Landings", max: TD2_LANDINGS_MAX, of: TD2_PADS, item: "pad", how: `${TD2_LANDINGS_MAX / TD2_PADS} for each pad you land, in order` },
    { key: "precision", label: "Precision", max: TD2_PRECISION_MAX, of: TD2_PRECISION_MAX, item: "point", how: `for centring, lean, sideways speed and fall speed: ${TD2_GRADE_POINTS[2]} perfect, ${TD2_GRADE_POINTS[1]} good, ${TD2_GRADE_POINTS[0]} rough` },
    { key: "efficiency", label: "Efficiency", max: TD2_EFFICIENCY_MAX, of: 1, item: "run", how: "with all five pads landed, the less fuel you burn the more it pays" },
    { key: "speed", label: "Speed", max: TD2_SPEED_MAX, of: 1, item: "run", how: "with all five pads landed, the sooner the better" },
  ],
};

function touchdown2Parts(s: TouchdownState): StdPart[] {
  const lv = s.lv;
  const n = s.landings.length;
  let pts = 0;
  for (const l of s.landings) for (const g of l.grades ?? []) pts += TD2_GRADE_POINTS[g]!;
  const all = n >= lv.pads;
  const perfects = touchdownPerfects(s.landings);
  return [
    stdPart(TOUCHDOWN2_STD_SPEC, "core", stdLine(TD2_LANDINGS_MAX, n, lv.pads), `${n} of ${lv.pads} pads`),
    stdPart(TOUCHDOWN2_STD_SPEC, "precision", pts, n ? `${perfects} perfect landing${perfects === 1 ? "" : "s"}` : "no landing"),
    stdPart(TOUCHDOWN2_STD_SPEC, "efficiency", all ? stdSpeedInt(TD2_EFFICIENCY_MAX, s.used, lv.parUsed!, touchdown2Supply(lv)) : 0, all ? `${Math.round((s.used * 100) / lv.tank)}% of a tank burnt` : "needs every pad"),
    stdPart(TOUCHDOWN2_STD_SPEC, "speed", all ? stdSpeedInt(TD2_SPEED_MAX, s.ended ? s.endTick : s.tick, lv.parTick!, TD_RUN_TICKS) : 0, all ? `${Math.ceil((s.ended ? s.endTick : s.tick) / 60)} s` : "needs every pad"),
  ];
}

export function touchdownStdParts(state: TouchdownState): StdPart[] | null {
  if (!state) return null;
  if (state.rev === TOUCHDOWN_REV2) return touchdown2Parts(state);
  if (state.rev !== TOUCHDOWN_REV) return null;
  return touchdownParts(state.lv, state.landings);
}

export function touchdownScore(state: TouchdownState): number {
  return stdScore(touchdownStdParts(state) ?? [], Boolean(state.acted));
}

/** The parts' sum before the at-least-1 rule (the live HUD). */
export function touchdownPartsSum(state: TouchdownState): number {
  return stdSum(touchdownStdParts(state) ?? []);
}

/* ============================== Checkpoints ============================== */

export const TD_CHECKPOINT_INTERVAL = 300;
export const TD_CHECKPOINT_KEYS = ["tick", "pad", "ended", "checksum"] as const;
export interface TouchdownCheckpoint {
  tick: number;
  pad: number;
  ended: number;
  checksum: number;
}

export function touchdownChecksum(state: TouchdownState): number {
  const l: number[] = [];
  for (const x of state.landings) l.push(x.vy, x.off, x.soft, x.centre, x.fuel, x.tilt);
  const two = state.rev >= 2 ? [state.used, state.crashes, state.refill] : [];
  return hashInts([
    ...two,
    state.tick, state.pad, state.padStart, state.phase, state.holdEnd, state.x, state.y, state.xf, state.yf, state.vx, state.vy,
    state.ang, state.slider, state.thrust, state.burning, state.fuel, state.dry, state.inGust, state.wind, state.ended, state.why,
    state.acted, hashInts(l), hashInts(state.trail),
  ]);
}

export function touchdownCheckpoint(state: TouchdownState): TouchdownCheckpoint {
  return { tick: state.tick, pad: state.pad, ended: state.ended, checksum: touchdownChecksum(state) };
}

/* ================================ Game ================================ */

export const TD_INPUT_RANGES = [inputRange(TD_INPUT, [0, TD_SLIDER_STEPS - 1], [0, 1])] as const;

const games = new Map<string, ArcadeGame<TouchdownState, ArcadeInputEvent | null>>();

/** Touchdown at a level (Normal when absent) and revision: what the phone plays and the server replays. */
export function touchdownGameFor(levelName?: Level | null, rev: TouchdownRev = 1): ArcadeGame<TouchdownState, ArcadeInputEvent | null> {
  const level = touchdownLevelOf(levelName);
  const key = `${level}/${rev}`;
  let g = games.get(key);
  if (!g) {
    g = {
      key: "touchdown",
      runTicks: TD_RUN_TICKS,
      init: (seed: number) => touchdownInit(seed, level, rev),
      step: touchdownStep,
      isOver: (state) => state.ended !== 0,
      score: touchdownScore,
      draw: () => {},
      inputRanges: TD_INPUT_RANGES,
    };
    games.set(key, g);
  }
  return g;
}

export const touchdownGame = touchdownGameFor("normal");
