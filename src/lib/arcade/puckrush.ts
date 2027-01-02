/**
 * Puck Rush (Sports, 18 Dec 2026; docs/arcade-standard/puckrush.md; Joe's signed round-3 gallery, #752): air hockey
 * against a keeper bot. The puck is served to a spot in your half; pull back below it and let go to shoot, flicking
 * sideways as you let go to curl it. The keeper at the far end reads the puck's current line (never your finger), moves
 * at a capped speed after a set delay and only so far. Beat its read with a bank off a side rail or a curl. Born on the
 * arcade scoring standard (`puckRev` 1).
 *
 * The sim is 2D and top-down, in table units (PR_U to one of the mockup's table units): x across (−PR_HW … PR_HW), y
 * along the table from your end (−PR_HL) to the keeper's goal line (PR_HL). Integer physics only; the 3D view and the 2D
 * renderer both draw this state through the same camera (puckrushView.ts) and never write to it.
 *
 * One input a shot (k1): `a` and `b` the puck's speed across and up the table (table units ÷ PR_U a tick), `c` the spin
 * step (−3 … 3: a flick right is positive and bends the shot left). The sim takes a shot only when the puck is ready (at
 * rest in your half) or coming back down your half (a one-timer), holds its speed to PR_VMIN … PR_VMAX, slows a curled
 * shot to three quarters, and applies the spin as a fixed sideways push each tick until the puck first touches anything.
 *
 * Every serve starts the same way (the keeper on its spot, the sliding bar at its start), so each serve is its own small
 * duel; the deal (serve spots, the keeper's speed, delay and reach, the bar's period) comes from the seed, and the first
 * `target` serves are proved at the deal: each has a goal that beats the keeper's read (prDeal, the oracle prBestShot).
 *
 * Scoring (puckRev 1, the arcade standard; 200 in all): Goals 120 on a straight line, full at the level's target; Beat
 * the read 40 (5 for each goal off a bank or a curl that goes in on the far side from a keeper drawn at least a quarter
 * of its reach the other way, up to 8); Speed 25 (a win only: full by PR_PAR_PER_GOAL ticks a goal of the target, 0 at the buzzer); Accuracy 15 (the
 * share of shots that scored). Any played run scores at least 1; no input scores 0.
 *
 * puckRev 2 (22 Dec 2026, the agreed gameplay decisions, docs/gameplay/games/puckrush.md): the same table, keeper and
 * shot. Goals 150, Accuracy 30 (the share of shots that scored, weighted by the share of the goals made) and Speed 20; no
 * points for beating the read. Every serve carries its own obstacles (PR2_TRIAL `course`): Normal teaches the pillar and
 * the sliding bar one at a time, Hard and Expert play them together. `openTick` marks the tick a puck coming back down
 * becomes playable. A shot on its way at the buzzer is played out once and counts. puckRev 1 is exactly as before.
 *
 * puckRev 3 (23 Dec 2026, Joe's new control): the stick follows the thumb and strikes the puck (PR3_TRIAL, prStep3). The
 * stick is a solid, heavy disc in your half: on the tick it meets the puck, the puck leaves along the line from the stick's
 * centre through its own, at a speed set by how fast the stick was moving into it, so a hard strike shoots, a soft one
 * nudges and a still stick stops the puck. No pull-back, no spin. One input kind (k2): where the thumb wants the stick and
 * whether it is touching, at most once a tick and only when it changes; the replay works the strikes out. The puck is
 * always free: the same drag in every direction, and it can be struck again wherever the stick reaches. A shot is a strike
 * that sends the puck over halfway. The keeper acts on the puck as it was `delay` ticks before, always, so taps never reset
 * it. Goals, accuracy, speed, quotas, courses, rails and the keeper are puckRev 2's.
 */
import { inputRange, rngBelow, type ArcadeGame, type ArcadeInputEvent } from "./engine";
import { stdEach, stdLine, stdPart, stdScore, stdSpeed, stdSpeedInt, stdSum, type StdPart, type StdSpec } from "./arcadeStandard";
import { bandCurve, type BandParts } from "./scoreBands";
import { hashInts } from "./cards/cards";
import { icos, isin, isqrt } from "./trig";

export const PUCKRUSH_REV = 1;
/** puckRev 2: goals, accuracy by progress and speed (the agreed gameplay decisions). */
export const PUCKRUSH_REV_AGREED = 2;
/** puckRev 3: the stick follows the thumb and strikes the puck (Joe's new control, 23 Dec 2026). */
export const PUCKRUSH_REV_STICK = 3;
/**
 * puckRev 4: the pieces at their signed size (stick, puck, keeper, pillars and ten lamps), a keeper that glides across its goal,
 * a table that builds with your goals, your end tilted so a puck that comes back never hides in a corner, and a saved shot
 * worth half a goal (the difficulty pass, 2 Jan 2027).
 */
export const PUCKRUSH_REV_BUILD = 4;
export const PUCKRUSH_REV_DEALT = PUCKRUSH_REV_BUILD;
/** A stored revision as the sim reads it (anything past 4 plays as 4). */
export const puckRevOf = (rev?: number | null): number => ((rev ?? 1) >= PUCKRUSH_REV_BUILD ? PUCKRUSH_REV_BUILD : (rev ?? 1) >= PUCKRUSH_REV_STICK ? PUCKRUSH_REV_STICK : (rev ?? 1) >= PUCKRUSH_REV_AGREED ? PUCKRUSH_REV_AGREED : PUCKRUSH_REV);
export const PR_RUN_TICKS = 60 * 60;
export const PR_INPUT_SHOT = 1;
/** puckRev 3: where the thumb wants the stick (a, b: table sim units) and whether it is touching (c). */
export const PR_INPUT_STICK = 2;

/** One table unit (the mockup's SCENE block) in sim units. */
export const PR_U = 16384;
const u = (n: number) => Math.round(n * PR_U);
export const PR_HW = PR_U; // half width
export const PR_HL = u(1.8); // half length: your end −PR_HL, the goal line PR_HL
export const PR_PR = u(0.085); // the puck's radius
export const PR_KY = u(1.58); // the keeper's track (its body reaches the goal line, so nothing passes behind it)
export const PR_PILLAR_R = u(0.07);
export const PR_BAR_HALF_T = u(0.03);
export const PR_SPOT_START_Y = u(-1.55);
/** The midline: a shot is taken only below it (your half). */
export const PR_MID = 0;

/** Shot speeds (sim units a tick) and the curl. */
export const PR_VMIN = u(0.03);
export const PR_VMAX = u(0.13);
/** The least forward speed a shot keeps (so every shot heads up the table). */
export const PR_VY_MIN = u(0.012);
export const PR_SPIN_STEPS = 3;
/** The sideways push a tick for each spin step (sim units a tick²). */
export const PR_SPIN_ACC = 7;
/** Speed kept off a side or back rail (÷ 16), off a pillar or the bar, and off the keeper (a save). */
const RAIL_KEEP = 15;
const KEEPER_KEEP = 10;
/** Friction: a puck heading up the table keeps 511/512 a tick, a puck coming back 31/32 (it stops in your half). */
const STOP_SPEED = u(0.0025);
/** A shot not settled after this many ticks is over (a miss). */
const SHOT_LIMIT = 300;

export const PR_SERVE_TICKS = 24;
export const PR_SHOW_TICKS = 40;
/** Speed is full when the target is reached within this many ticks a goal. */
export const PR_PAR_PER_GOAL = 150;

/* ================================ Levels ================================ */

export type PrLevel = "easy" | "normal" | "hard" | "expert";
export interface PrLevelRules {
  /** The goal mouth's half width, the keeper's radius and reach (how far its centre goes either side). */
  goalHalf: number;
  keeperR: number;
  reach: number;
  /** The keeper's speed (sim units a tick) and reaction delay (ticks), before the deal's small seeded change. */
  keeperSpeed: number;
  delay: number;
  /** The sideways push a tick for each spin step (sim units a tick²). */
  spinAcc: number;
  target: number;
  /** Pillars (centre x, y) and the sliding bar (y, half width, half travel), table sim units. */
  pillars: readonly (readonly [number, number])[];
  bar: { y: number; half: number; travel: number } | null;
}

/** The mockup's LV3 (goal width, keeper size and reach, target, pillars, bar) with the keeper's pace. */
export const PR_LEVELS: Readonly<Record<PrLevel, PrLevelRules>> = {
  easy: { goalHalf: u(0.36), keeperR: u(0.14), reach: u(0.08), keeperSpeed: u(0.02), delay: 24, spinAcc: 40, target: 8, pillars: [], bar: null },
  normal: { goalHalf: u(0.3), keeperR: u(0.145), reach: u(0.15), keeperSpeed: u(0.025), delay: 20, spinAcc: 36, target: 10, pillars: [], bar: null },
  hard: { goalHalf: u(0.28), keeperR: u(0.15), reach: u(0.19), keeperSpeed: u(0.028), delay: 18, spinAcc: 36, target: 10, pillars: [[0, u(0.72)]], bar: null },
  expert: {
    goalHalf: u(0.27), keeperR: u(0.155), reach: u(0.22), keeperSpeed: u(0.03), delay: 16, spinAcc: 40, target: 12,
    pillars: [[u(-0.46), u(0.7)], [u(0.46), u(0.7)]], bar: { y: u(-0.05), half: u(0.28), travel: u(0.42) },
  },
};
export const PR_LEVEL_ORDER: readonly PrLevel[] = ["easy", "normal", "hard", "expert"];
export function prLevelOf(level: unknown): PrLevel {
  return level === "easy" || level === "hard" || level === "expert" ? level : "normal";
}

/** What a serve of puckRev 2 carries: an open table, the pillars, the sliding bar, or both. */
export type PrCourse = "open" | "pillar" | "bar" | "both";
/**
 * puckRev 2's Trial values, for Joe's tuning (docs/gameplay/games/puckrush.md), all in one place: the goal quota, what each
 * serve carries (in order, then round again), and the level's pillars and bar. The rest of a level is PR_LEVELS'.
 */
export const PR2_TRIAL: Readonly<Record<PrLevel, { target: number; course: readonly PrCourse[]; pillars: PrLevelRules["pillars"]; bar: NonNullable<PrLevelRules["bar"]> | null }>> = {
  easy: { target: 8, course: ["open"], pillars: [], bar: null },
  normal: {
    target: 10,
    course: ["open", "open", "pillar", "pillar", "pillar", "pillar", "bar", "bar", "bar", "bar"],
    pillars: [[0, u(0.72)]],
    bar: { y: u(-0.05), half: u(0.22), travel: u(0.42) },
  },
  hard: { target: 10, course: ["both"], pillars: [[0, u(0.72)]], bar: { y: u(-0.05), half: u(0.24), travel: u(0.42) } },
  expert: { target: 12, course: ["both"], pillars: PR_LEVELS.expert.pillars, bar: PR_LEVELS.expert.bar },
};
/** puckRev 2 (Trial): Speed is full within this many ticks a goal, and the proof shoots this long after a serve is ready. */
export const PR2_PAR_PER_GOAL = 180;
export const PR2_ORACLE_WAIT = 45;

/**
 * puckRev 3's Trial values, for Joe's tuning, all in one place (quotas and obstacles stay in PR2_TRIAL, the keeper in
 * PR_LEVELS). Lengths in sim units, speeds in sim units a tick.
 */
export const PR3_TRIAL = {
  /** The stick's radius: exactly what is drawn (PR_TABLE.malletR). */
  stickR: u(0.15),
  /** The fastest the stick can move, for touch, mouse and keys alike (6.9 table units a second), and the puck. */
  stickMax: u(0.115),
  puckMax: u(0.15),
  /** How far its centre may go: the side and near rails, and short of the sliding bar's edge. */
  stickX: u(0.85),
  stickLow: u(-1.65),
  stickHigh: u(-0.23),
  /** Where it rests at the start. */
  stickRest: [0, u(-1.35)] as const,
  /** Bounce between stick and puck (÷ 16): a puck at rest leaves at 21/16 of the stick's speed into it. */
  bounce: 5,
  /** The table's drag: a puck loses 1/256 of its speed a tick, the same in every direction. */
  drag: 256,
  /** Half the goal's width, the same at every level: a hard strike arrives before the keeper has moved, so what is
   *  open either side of it must be wide enough to aim at without a curl. The keeper, pillars and bar set the levels. */
  goalHalf: u(0.4),
  /** Serve spots: across ±x, and between the two y values. */
  spotX: u(0.45),
  spotY: [u(-1.0), u(-0.6)] as const,
  /** A shot still over halfway after this many ticks is over (a miss). */
  shotLimit: 240,
  /** Speed is full within this many ticks a goal (puckRev 2's 3 s; no serve needed more). */
  parPerGoal: PR2_PAR_PER_GOAL,
} as const;
/** The pieces' sizes and the stick's half of the table (sim units), as drawn and as they collide. */
export interface PrBody {
  puckR: number;
  stickR: number;
  pillarR: number;
  stickX: number;
  stickLow: number;
  stickHigh: number;
  stickRest: readonly [number, number];
  spotX: number;
  spotY: readonly [number, number];
}
const PR3_BODY: PrBody = {
  puckR: PR_PR, stickR: PR3_TRIAL.stickR, pillarR: PR_PILLAR_R, stickX: PR3_TRIAL.stickX, stickLow: PR3_TRIAL.stickLow, stickHigh: PR3_TRIAL.stickHigh,
  stickRest: PR3_TRIAL.stickRest, spotX: PR3_TRIAL.spotX, spotY: PR3_TRIAL.spotY,
};
/** puckRev 4's: what the signed picture measures (the stick about 180 px across at 390, the puck 61 to 69). */
export const PR4_BODY: PrBody = {
  puckR: u(0.148), stickR: u(0.34), pillarR: u(0.1), stickX: u(0.66), stickLow: u(-1.46), stickHigh: u(-0.425),
  stickRest: [0, u(-1.25)], spotX: u(0.5), spotY: [u(-0.64), u(-0.46)],
};
export const prBodyOf = (s: { rev?: number | null }): PrBody => (puckRevOf(s.rev) >= PUCKRUSH_REV_BUILD ? PR4_BODY : PR3_BODY);
/** puckRev 4: serves drop at least this far to one side, where a shot straight up the table meets the end wall, so each has to be aimed. */
export const PR4_SPOT_IN = u(0.4);
/** puckRev 4's keeper: its radius as signed. */
export const PR4_KEEPER_R = u(0.228);
/** puckRev 4: your end of the table tilts. Past these lines a slow puck gathers this much speed a tick, up to this, back to the middle of your half, and settles there. */
const PR4_TILT = { y: u(-0.95), x: u(0.56), push: u(0.0005), most: u(0.012), slow: u(0.015), rest: u(-0.35) } as const;
/** puckRev 4: the keeper glides home between serves no slower than this, and goes for a puck coming up faster than this. */
const PR4_HOME = u(0.02);
const PR4_COMING = u(0.01);

/** One quarter of a puckRev 4 run: what stands on the table, how the keeper plays, and how wide each serve's proved opening is. */
export interface PrStage {
  course: PrCourse;
  /** How far the keeper glides either side of the middle, how fast (sim units a tick), and how much further it would have gone while it waits at that side. */
  sway: number;
  glide: number;
  stay: number;
  /** Once it has seen a shot coming (`delay` ticks late) it goes for it at this speed, no further than `reach` from the middle. */
  keeperSpeed: number;
  delay: number;
  reach: number;
  /** 65536ths of a turn each way that still score. */
  open: number;
}
export interface PrBuildRules {
  target: number;
  stages: readonly [PrStage, PrStage, PrStage, PrStage];
}
const deg = (n: number) => Math.round((n * 65536) / 360);
const stage = (course: PrCourse, sway: number, stay: number, glide: number, keeperSpeed: number, delay: number, reach: number, open: number): PrStage => ({ course, sway: u(sway), stay: u(stay), glide: u(glide), keeperSpeed: u(keeperSpeed), delay, reach: u(reach), open: deg(open) });
/** puckRev 4's levels: ten goals, and a run in quarters by the goals made, each harder than the last. */
export const PR4_LEVELS: Readonly<Record<PrLevel, PrBuildRules>> = {
  easy: { target: 10, stages: [stage("open", 0.38, 0.4, 0.0065, 0.01, 36, 0.06, 3.3), stage("open", 0.38, 0.4, 0.0078, 0.013, 33, 0.08, 3.3), stage("open", 0.38, 0.4, 0.0091, 0.015, 30, 0.1, 3.1), stage("open", 0.38, 0.4, 0.0117, 0.017, 28, 0.12, 2.8)] },
  normal: { target: 10, stages: [stage("open", 0.38, 0.3, 0.007, 0.013, 32, 0.1, 3.2), stage("open", 0.38, 0.3, 0.009, 0.015, 29, 0.12, 2.9), stage("pillar", 0.38, 0.3, 0.01, 0.018, 26, 0.16, 2.5), stage("bar", 0.38, 0.3, 0.012, 0.021, 23, 0.18, 2.3)] },
  hard: { target: 10, stages: [stage("pillar", 0.36, 0.25, 0.01, 0.017, 26, 0.15, 2.2), stage("bar", 0.36, 0.25, 0.012, 0.02, 23, 0.18, 2), stage("both", 0.36, 0.25, 0.013, 0.022, 21, 0.2, 1.8), stage("both", 0.36, 0.25, 0.015, 0.025, 19, 0.22, 1.5)] },
  expert: { target: 10, stages: [stage("pillar", 0.36, 0.25, 0.011, 0.02, 23, 0.18, 2), stage("bar", 0.36, 0.25, 0.0125, 0.022, 21, 0.2, 1.8), stage("both", 0.36, 0.25, 0.014, 0.025, 19, 0.22, 1.5), stage("both", 0.36, 0.25, 0.016, 0.028, 17, 0.24, 1.3)] },
};
/** The quarter a goal count plays in. */
export const prStageAt = (goals: number, target: number): number => Math.min(3, Math.floor((goals * 4) / target));
/** Which way the keeper sets off on a serve of puckRev 4. */
export const prWay = (seed: number, serve: number): number => ((hashInts([seed >>> 0, serve, 0x676c6964]) >>> 3) & 1 ? 1 : -1);
/** Where a gliding keeper means to be `t` ticks into a serve: from the middle out, a wait at that side (`stay`), back across, and round again. */
function prGlideX(q: { sway: number; glide: number; stay: number }, t: number, way: number): number {
  const far = q.sway + q.stay;
  const v = (t * q.glide) % (4 * far);
  const x = v <= far ? v : v <= 3 * far ? 2 * far - v : v - 4 * far;
  return way * Math.max(-q.sway, Math.min(q.sway, x));
}
/** When puckRev 4's proof may strike (ticks after the serve is ready). */
const PR4_PROOF_WAITS: readonly number[] = Array.from({ length: 10 }, (_, i) => 42 + 5 * i);

/**
 * puckRev 4's proof has to be home for full Speed too (PR4_SPEED_FULL, 1440 ticks). It nearly always is, by about 120 ticks; the last
 * three serves are drawn again until what has been spent leaves a quick serve's ticks for each one still to come.
 */
const PR4_PROOF_END = 1436;
/** A quick serve of the last quarter: the drop, a 47 tick wait and the puck's way in, then the show after it (none after the tenth goal). */
const PR4_PROOF_SERVE = 127;
const PR4_PROOF_TRIES = 150;

/** The proof's strikes (the puck's speed a tick; the stick moves at 16/21 of that) and when they land. */
const PR3_PROOF_SPEED = u(0.145);
const PR3_PROOF_WAITS: readonly number[] = [45, 57, 66];
/** With a bar, a serve that has not been proved after 60 spots is searched at every third tick of the bar's swing instead (a few
 *  Expert deals in ten thousand have a keeper and a bar that leave almost no spot provable at the three waits above). */
const PR3_PROOF_WAITS_WIDE: readonly number[] = Array.from({ length: 13 }, (_, i) => 45 + 3 * i);
const PR3_WIDE_AFTER = 60;
/** The oracle's thumb never travels faster than this between strikes (2.4 table units a second). */
export const PR3_ORACLE_TRAVEL = u(0.04);

/* ================================ The deal ================================ */

export interface PrDeal {
  level: PrLevel;
  rules: PrLevelRules;
  keeperSpeed: number;
  delay: number;
  /** The bar's period (ticks; 0 without a bar). */
  barPeriod: number;
  /** Serve spots (sim units), in order. */
  spots: readonly (readonly [number, number])[];
  /** The proved shot for each of the first `target` serves (the oracle's; the check replays them). */
  proof: readonly PrShot[];
  /** puckRev 2: this deal as each kind of serve plays it (its obstacles in `rules`). */
  courses?: Readonly<Partial<Record<PrCourse, PrDeal>>>;
  /** puckRev 4: this deal as each quarter of a run plays it. */
  stages?: readonly PrDeal[];
  /** The pieces' sizes. */
  body: PrBody;
  /** puckRev 4: the keeper's glide. */
  sway?: { sway: number; glide: number; stay: number };
}

export interface PrShot {
  a: number;
  b: number;
  c: number;
}

export const PR_SERVES = 48;
/** The oracle shoots this many ticks after the puck is ready (a human's reaction). */
export const PR_ORACLE_WAIT = 15;

/* ================================ The state ================================ */

export const PR_SERVE = 0;
export const PR_READY = 1;
export const PR_LIVE = 2;
export const PR_SHOW = 3;

/** How a shot ended (the juice words and the reveal). */
export const PR_OUT_NONE = 0;
export const PR_OUT_GOAL = 1;
export const PR_OUT_SAVE = 2;
export const PR_OUT_MISS = 3;

export interface PrShotRecord {
  /** Where it was shot from (sim units) and its input. */
  x: number;
  y: number;
  a: number;
  b: number;
  c: number;
  /** 1 goal, 2 saved, 3 missed; and whether it beat the read. */
  out: number;
  beat: number;
}

export interface PrState {
  tick: number;
  rev: number;
  seed: number;
  /** The level's index in PR_LEVEL_ORDER. */
  lv: number;
  phase: number;
  phaseTick: number;
  serve: number;
  /** The tick the current serve became ready (the bar's clock). */
  readyTick: number;
  /** The puck (sim units, units a tick), its spin step and whether the shot has touched anything yet. */
  x: number;
  y: number;
  vx: number;
  vy: number;
  spin: number;
  touched: number;
  rails: number;
  shotTick: number;
  /** The keeper: its x, the target it is chasing and the way it last moved (−1, 0, 1). */
  kx: number;
  ktx: number;
  kdir: number;
  /** The keeper's reads of the last few ticks (physTick's ring). */
  reads: number[];
  /** Whether the puck has crossed the keeper's line this shot, and whether the keeper was wrong-footed then. */
  crossed: number;
  wrong: number;
  goals: number;
  beats: number;
  shots: number;
  saves: number;
  /** The last shot's outcome (PR_OUT_*) and the tick it happened, for the words over the table. */
  out: number;
  outTick: number;
  log: PrShotRecord[];
  acted: number;
  rejects: number;
  /** 0 running, 1 the target reached (a win), 2 the buzzer. */
  ended: number;
  endTick: number;
  std: number;
  /** puckRev 2: the tick the puck last became playable (a serve ready, or a rebound come back over the midline). */
  openTick?: number;
  /** puckRev 4: the quarter of the run being played (0 to 3, by the goals made when the puck was served). */
  stage?: number;
  /** puckRev 4: the shots already taken when this serve dropped, and the goals made with a serve's first shot. */
  before?: number;
  clean?: number;
  /** puckRev 3: the stick's centre, where the thumb wants it and whether it is touching. */
  mx?: number;
  my?: number;
  tx?: number;
  ty?: number;
  on?: number;
  /** puckRev 3: the stick's moves of the last two ticks (its speed into the puck). */
  m1x?: number;
  m1y?: number;
  m2x?: number;
  m2y?: number;
  /** puckRev 3: whether the stick has met the puck since it was last over halfway; the last strike's place, speed and tick. */
  struck?: number;
  hx?: number;
  hy?: number;
  hvx?: number;
  hvy?: number;
  hits?: number;
  hitTick?: number;
  /** puckRev 3: how hard the last strike was (the puck's change of speed, sim units a tick), for the sound. */
  hitV?: number;
}

/* ================================ Physics ================================ */

/** The mutable world one tick of physics works on (the sim and the oracle share it). */
interface World {
  x: number;
  y: number;
  vx: number;
  vy: number;
  spin: number;
  touched: number;
  rails: number;
  kx: number;
  ktx: number;
  kdir: number;
  crossed: number;
  wrong: number;
  /** The keeper's reads of the last `delay` ticks (a ring; the keeper acts on the oldest). */
  reads: number[];
  /** Ticks since the shot, and since the serve was ready (the bar). */
  since: number;
  barT: number;
  /** Set by the tick: 0 nothing, PR_OUT_* when the shot ended this tick, 4 a save (the shot goes on). */
  event: number;
}

function trunc(n: number): number {
  return Math.trunc(n);
}

/** The goal line's scoring half-width (sim units): a puck scores when its centre crosses inside it. Both renderers draw
 *  the mouth's gap at exactly this (the bounds rule). */
export function prMouth(rules: Pick<PrLevelRules, "goalHalf">): number {
  return rules.goalHalf - (PR_PR >> 1);
}

/** The bar's centre x at `t` ticks after the serve was ready: a steady glide end to end and back. */
export function prBarX(deal: PrDeal, t: number): number {
  const bar = deal.rules.bar;
  if (!bar || !deal.barPeriod) return 0;
  const p = deal.barPeriod;
  const half = p / 2;
  const v = ((t % p) + p) % p;
  const a = bar.travel;
  return v < half ? -a + trunc((2 * a * v) / half) : a - trunc((2 * a * (v - half)) / half);
}

/** Reflects the puck off a circle (centre cx, cy; the puck within reach r of it). */
function offCircle(w: World, cx: number, cy: number, r: number, keep: number): boolean {
  const dx = w.x - cx;
  const dy = w.y - cy;
  const d2 = dx * dx + dy * dy;
  if (d2 >= r * r || d2 === 0) return false;
  const d = Math.max(1, isqrt(d2));
  const dot = w.vx * dx + w.vy * dy;
  // Out along the normal to the contact distance.
  w.x = cx + trunc((dx * r) / d);
  w.y = cy + trunc((dy * r) / d);
  if (dot < 0) {
    w.vx = trunc(((w.vx - trunc((2 * dot * dx) / d2)) * keep) / 16);
    w.vy = trunc(((w.vy - trunc((2 * dot * dy) / d2)) * keep) / 16);
  }
  return true;
}

/** One tick of the puck and keeper. */
function physTick(w: World, deal: PrDeal, noKeeper = false): void {
  const rules = deal.rules;
  w.event = 0;
  w.since++;
  w.barT++;
  // The keeper acts on the puck's line as it was `delay` ticks ago (its reaction time): where that straight line
  // meets its track while the puck headed up the table, home while it came back. It moves at a capped speed.
  const ahead = PR_KY - w.y;
  const read = w.vy > 0 ? (ahead > 0 ? w.x + trunc((w.vx * ahead) / w.vy) : w.x) : 0;
  const slot = w.since % deal.delay;
  let target = w.since >= deal.delay ? w.reads[slot]! : 0;
  w.reads[slot] = Math.max(-rules.reach, Math.min(rules.reach, read));
  target = Math.max(-rules.reach, Math.min(rules.reach, target));
  w.ktx = target;
  const move = Math.max(-deal.keeperSpeed, Math.min(deal.keeperSpeed, target - w.kx));
  w.kx += move;
  if (move !== 0) w.kdir = move > 0 ? 1 : -1;

  // The puck: spin, move, friction.
  if (w.spin && !w.touched && w.vy > 0) w.vx -= w.spin * deal.rules.spinAcc;
  w.x += w.vx;
  w.y += w.vy;
  if (w.vy > 0) {
    w.vx -= trunc(w.vx / 512);
    w.vy -= trunc(w.vy / 512);
  } else {
    w.vx -= trunc(w.vx / 32);
    w.vy -= trunc(w.vy / 32);
  }
  // Side rails.
  const lim = PR_HW - PR_PR;
  if (w.x > lim) {
    w.x = 2 * lim - w.x;
    w.vx = -trunc((w.vx * RAIL_KEEP) / 16);
    w.touched = 1;
    w.rails++;
  } else if (w.x < -lim) {
    w.x = -2 * lim - w.x;
    w.vx = -trunc((w.vx * RAIL_KEEP) / 16);
    w.touched = 1;
    w.rails++;
  }
  // Your end's rail.
  const bottom = -PR_HL + PR_PR;
  if (w.y < bottom) {
    w.y = 2 * bottom - w.y;
    w.vy = -trunc((w.vy * RAIL_KEEP) / 16);
    w.touched = 1;
  }
  // The goal line: in the mouth it scores, elsewhere the back rail.
  const mouth = prMouth(rules);
  if (w.y >= PR_HL && Math.abs(w.x) < mouth) {
    // Read beaten: in on the far side from the keeper, which is off its spot the other way.
    w.wrong = Math.abs(w.kx) * 4 >= rules.reach && Math.sign(w.kx) !== Math.sign(w.x) ? 1 : 0;
    w.event = PR_OUT_GOAL;
    return;
  }
  const back = PR_HL - PR_PR;
  if (w.y > back && Math.abs(w.x) >= mouth) {
    // Off the back rail beside the goal: wide, the shot is over.
    w.y = back;
    w.event = PR_OUT_MISS;
    return;
  }
  // Pillars and the bar.
  for (const [px, py] of rules.pillars) if (offCircle(w, px, py, PR_PILLAR_R + PR_PR, RAIL_KEEP)) w.touched = 1;
  if (rules.bar) {
    const bx = prBarX(deal, w.barT);
    const top = rules.bar.y + PR_BAR_HALF_T + PR_PR;
    const bot = rules.bar.y - PR_BAR_HALF_T - PR_PR;
    if (w.y > bot && w.y < top && Math.abs(w.x - bx) <= rules.bar.half + PR_PR) {
      if (w.vy > 0) w.y = 2 * bot - w.y;
      else w.y = 2 * top - w.y;
      w.vy = -trunc((w.vy * RAIL_KEEP) / 16);
      w.touched = 1;
    }
  }
  // The keeper: a save sends the puck back down.
  if (!noKeeper && offCircle(w, w.kx, PR_KY, rules.keeperR + PR_PR, KEEPER_KEEP)) {
    if (w.vy > 0) w.vy = -w.vy;
    w.touched = 1;
    w.event = 4;
  }
  if (Math.abs(w.vx) + Math.abs(w.vy) < STOP_SPEED) {
    w.vx = 0;
    w.vy = 0;
    w.event = w.y < PR_MID ? 5 : PR_OUT_MISS;
  } else if (w.since > SHOT_LIMIT) w.event = PR_OUT_MISS;
}

/** A shot's speeds as the sim takes them: held to PR_VMIN … PR_VMAX and heading up; a curl at three quarters. */
export function prLaunch(a: number, b: number, c: number): { vx: number; vy: number; spin: number } {
  let vx = a;
  let vy = Math.max(PR_VY_MIN, b);
  const s = isqrt(vx * vx + vy * vy);
  const want = Math.max(PR_VMIN, Math.min(PR_VMAX, s));
  if (s !== want) {
    vx = trunc((vx * want) / s);
    vy = Math.max(PR_VY_MIN, trunc((vy * want) / s));
  }
  const spin = Math.max(-PR_SPIN_STEPS, Math.min(PR_SPIN_STEPS, c));
  if (spin) {
    vx = trunc((vx * 3) / 4);
    vy = trunc((vy * 3) / 4);
  }
  return { vx, vy, spin };
}

/** What one shot does from a fresh serve (the keeper home, the bar `barT` ticks into its glide): the oracle's measure. */
export function prTryShot(deal: PrDeal, x: number, y: number, barT: number, shot: PrShot): { out: number; beat: number; ticks: number } {
  const l = prLaunch(shot.a, shot.b, shot.c);
  const w: World = { x, y, vx: l.vx, vy: l.vy, spin: l.spin, touched: 0, rails: 0, kx: 0, ktx: 0, kdir: 0, crossed: 0, wrong: 0, reads: [], since: -1, barT: barT - 1, event: 0 };
  let saved = false;
  for (let t = 1; t <= SHOT_LIMIT + 2; t++) {
    physTick(w, deal);
    if (w.event === 4) saved = true;
    if (w.event === PR_OUT_GOAL) {
      const beat = (w.rails > 0 || l.spin !== 0) && w.wrong ? 1 : 0;
      return { out: PR_OUT_GOAL, beat: saved ? 0 : beat, ticks: t };
    }
    if (w.event === PR_OUT_MISS || w.event === 5) return { out: saved ? PR_OUT_SAVE : PR_OUT_MISS, beat: 0, ticks: t };
    // A save that comes back down is the end of this shot for the oracle.
    if (saved && w.vy < 0 && w.y < PR_KY - u(0.4)) return { out: PR_OUT_SAVE, beat: 0, ticks: t };
  }
  return { out: PR_OUT_MISS, beat: 0, ticks: SHOT_LIMIT };
}

/**
 * The aim preview's path (display only): where a shot from (x, y) would go with no keeper in the way, as sim points,
 * until it scores, goes wide, comes back past where it started or `maxTicks` pass. `barT`: ticks since the serve was ready.
 */
export function prPath(deal: PrDeal, x: number, y: number, barT: number, shot: PrShot, maxTicks = 120): { x: number; y: number }[] {
  const l = prLaunch(shot.a, shot.b, shot.c);
  const w: World = { x, y, vx: l.vx, vy: l.vy, spin: l.spin, touched: 0, rails: 0, kx: 0, ktx: 0, kdir: 0, crossed: 0, wrong: 0, reads: [], since: -1, barT: barT - 1, event: 0 };
  const out = [{ x, y }];
  for (let t = 0; t < maxTicks; t++) {
    physTick(w, deal, true);
    out.push({ x: w.x, y: w.y });
    if (w.event === PR_OUT_GOAL || w.event === PR_OUT_MISS || w.event === 5 || (w.vy < 0 && w.y < y)) break;
  }
  return out;
}

/** The oracle's candidate shots, in the order it tries them: integer directions, three speeds, every spin step. */
const ORACLE_ANGLES: readonly number[] = (() => {
  const out: number[] = [];
  // Angle units (65536 a turn) off straight up: 0, then ±182 (1°) … ±10920 (60°), every 1.5°.
  for (let i = 0; i <= 40; i++) {
    if (i === 0) out.push(0);
    else out.push(i * 273, -i * 273);
  }
  return out;
})();
const ORACLE_SPEEDS: readonly number[] = [PR_VMAX, trunc((PR_VMAX * 7) / 8), trunc((PR_VMAX * 3) / 4)];
const ORACLE_SPINS: readonly number[] = [3, -3, 2, -2, 1, -1, 0];

/** The shot from (x, y) up the table at an angle (units off straight up) and speed. */
export function prShotAt(angle: number, speed: number, spin: number): PrShot {
  return { a: trunc((isin(angle) * speed) / 16384), b: trunc((icos(angle) * speed) / 16384), c: spin };
}

/** puckRev 2's proof shot: the first goal within `maxTicks`, the plainest first (no spin, then more). */
function prAnyGoal(deal: PrDeal, x: number, y: number, barT: number, maxTicks: number): PrShot | null {
  for (const spin of [0, 1, -1, 2, -2, 3, -3])
    for (const speed of ORACLE_SPEEDS)
      for (const angle of ORACLE_ANGLES) {
        const shot = prShotAt(angle, speed, spin);
        const r = prTryShot(deal, x, y, barT, shot);
        if (r.out === PR_OUT_GOAL && r.ticks <= maxTicks) return shot;
      }
  return null;
}

/**
 * The oracle's shot for a fresh serve from (x, y), taken `barT` ticks after it was ready: the first goal that beats the
 * read (a bank or a curl past a wrong-footed keeper) within `maxTicks`, else null.
 */
export function prBestShot(deal: PrDeal, x: number, y: number, barT: number, maxTicks: number): PrShot | null {
  for (const spin of ORACLE_SPINS) {
    for (const speed of ORACLE_SPEEDS) {
      for (const angle of ORACLE_ANGLES) {
        const shot = prShotAt(angle, speed, spin);
        const r = prTryShot(deal, x, y, barT, shot);
        if (r.out === PR_OUT_GOAL && r.beat && r.ticks <= maxTicks) return shot;
      }
    }
  }
  return null;
}

/** The longest a proved shot may take (so the oracle's run is inside Speed's par). */
export const PR_PROOF_MAX_TICKS = PR_PAR_PER_GOAL - PR_SHOW_TICKS - PR_SERVE_TICKS - PR_ORACLE_WAIT - 2;

export const PR2_PROOF_MAX_TICKS = PR2_PAR_PER_GOAL - PR_SHOW_TICKS - PR_SERVE_TICKS - PR2_ORACLE_WAIT - 2;

const dealCache = new Map<string, PrDeal>();

/* ================================ puckRev 3: the stick ================================ */

/** The stick over one tick: where it starts, how far it moves, and its speed as the puck feels it. */
interface StickMove {
  x: number;
  y: number;
  dx: number;
  dy: number;
  ux: number;
  uy: number;
}
interface World3 {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rails: number;
  kx: number;
  ktx: number;
  kdir: number;
  reads: number[];
  /** Ticks since the serve was ready (the bar's and the keeper's clock). */
  barT: number;
  /** 0 nothing, PR_OUT_GOAL, PR_OUT_MISS (wide), 4 the keeper's touch, 5 at rest. */
  event: number;
  /** How hard the stick met the puck this tick (0: it didn't). */
  hit: number;
  /** puckRev 4: which way the keeper set off. */
  way: number;
}

/** The stick's speed as the puck feels it: this tick's move, averaged with the last one unless it has only just set off
 *  (touch screens report a steady thumb unevenly: one tick nothing, the next tick double). */
function stickSpeed(d0: number, d1: number, moving: boolean): number {
  return moving ? trunc((d0 + d1) / 2) : d0;
}

/** Moves the puck one tick with the stick in its way: at the instant they meet, the puck takes the strike. */
function meetStick(w: World3, m: StickMove, R: number): void {
  const r2 = R * R;
  const gap = (k: number): [number, number] => [w.x + trunc((w.vx * k) / 128) - m.x - trunc((m.dx * k) / 128), w.y + trunc((w.vy * k) / 128) - m.y - trunc((m.dy * k) / 128)];
  const near = (k: number): boolean => {
    const [gx, gy] = gap(k);
    return gx * gx + gy * gy < r2;
  };
  let k = -1;
  for (let i = 0; i <= 128 && k < 0; i += 8) if (near(i)) k = i;
  if (k < 0) {
    w.x += w.vx;
    w.y += w.vy;
    return;
  }
  for (let step = 4; step && k; step >>= 1) if (near(k - step)) k -= step;
  let [nx, ny] = gap(k);
  if (!nx && !ny) ny = R;
  const d = Math.max(1, isqrt(nx * nx + ny * ny));
  const px = w.x + trunc((w.vx * k) / 128);
  const py = w.y + trunc((w.vy * k) / 128);
  const into = trunc(((m.ux - w.vx) * nx + (m.uy - w.vy) * ny) / d);
  if (into > 0) {
    const j = trunc((into * (16 + PR3_TRIAL.bounce)) / 16);
    w.vx += trunc((j * nx) / d);
    w.vy += trunc((j * ny) / d);
    const v = isqrt(w.vx * w.vx + w.vy * w.vy);
    if (v > PR3_TRIAL.puckMax) {
      w.vx = trunc((w.vx * PR3_TRIAL.puckMax) / v);
      w.vy = trunc((w.vy * PR3_TRIAL.puckMax) / v);
    }
    w.hit = j;
  }
  w.x = px + trunc((w.vx * (128 - k)) / 128);
  w.y = py + trunc((w.vy * (128 - k)) / 128);
  // Never inside the stick at the end of the tick.
  const ex = w.x - m.x - m.dx;
  const ey = w.y - m.y - m.dy;
  const e2 = ex * ex + ey * ey;
  if (e2 < r2) {
    const e = Math.max(1, isqrt(e2));
    w.x = m.x + m.dx + trunc(((e2 ? ex : 0) * R) / e);
    w.y = m.y + m.dy + (e2 ? trunc((ey * R) / e) : R);
  }
}

/** Off the sliding bar: out through its nearest side; it carries a puck it slides into along with it. */
function offBar(w: World3, deal: PrDeal): void {
  const bar = deal.rules.bar;
  if (!bar) return;
  const bx = prBarX(deal, w.barT);
  const dx = w.x - bx;
  const dy = w.y - bar.y;
  const px = bar.half + deal.body.puckR - Math.abs(dx);
  const py = PR_BAR_HALF_T + deal.body.puckR - Math.abs(dy);
  if (px <= 0 || py <= 0) return;
  if (py <= px) {
    const side = dy < 0 ? -1 : 1;
    w.y += side * py;
    if (w.vy * side < 0) w.vy = -trunc((w.vy * RAIL_KEEP) / 16);
  } else {
    const side = dx < 0 ? -1 : 1;
    const bv = bx - prBarX(deal, w.barT - 1);
    w.x += side * px;
    if ((w.vx - bv) * side < 0) w.vx = bv - trunc(((w.vx - bv) * RAIL_KEEP) / 16);
  }
}

/** The drag on one axis: at least one unit a tick, so nothing glides for ever. */
function dragged(v: number): number {
  return v === 0 ? 0 : v - (trunc(v / PR3_TRIAL.drag) || Math.sign(v));
}

/** The keeper's tick: it goes where the puck's line (or its own glide) was `delay` ticks ago, whatever the stick is doing. */
function keeperTick(w: World3, deal: PrDeal, read: number): void {
  w.barT++;
  const slot = w.barT % deal.delay;
  const target = w.barT > deal.delay ? w.reads[slot]! : 0;
  w.reads[slot] = read;
  w.ktx = target;
  const move = Math.max(-deal.keeperSpeed, Math.min(deal.keeperSpeed, target - w.kx));
  w.kx += move;
  if (move !== 0) w.kdir = move > 0 ? 1 : -1;
}

/** puckRev 4's tilted end: a slow puck low in your half or out by its corners drifts back to the middle of it and settles. */
function tilt(w: World3): void {
  if (w.y > PR4_TILT.rest) return;
  const low = w.y < PR4_TILT.y && w.vy < PR4_TILT.most;
  const wide = Math.abs(w.x) > PR4_TILT.x && w.vx * Math.sign(w.x) > -PR4_TILT.most;
  const slow = Math.abs(w.vx) + Math.abs(w.vy) < PR4_TILT.slow;
  if (low) w.vy += PR4_TILT.push;
  else if (slow) w.vy -= trunc(w.vy / 16);
  if (wide) w.vx -= Math.sign(w.x) * PR4_TILT.push;
  else if (slow) w.vx -= trunc(w.vx / 16);
}

/** One tick of the puck, the stick and the keeper on puckRev 3 and later. Returns where the stick ends up. */
function physTick3(w: World3, deal: PrDeal, m: StickMove | null): { mx: number; my: number } {
  const { rules, body, sway } = deal;
  const R = body.stickR + body.puckR;
  w.event = 0;
  w.hit = 0;
  const ahead = PR_KY - w.y;
  const coming = sway ? w.vy > PR4_COMING : w.vy > 0;
  const read = coming ? (ahead > 0 ? w.x + trunc((w.vx * ahead) / w.vy) : w.x) : 0;
  keeperTick(w, deal, sway && !coming ? prGlideX(sway, w.barT + 1, w.way) : Math.max(-rules.reach, Math.min(rules.reach, read)));

  let mx = m ? m.x + m.dx : 0;
  let my = m ? m.y + m.dy : 0;
  if (m) meetStick(w, m, R);
  else {
    w.x += w.vx;
    w.y += w.vy;
  }
  w.vx = dragged(w.vx);
  w.vy = dragged(w.vy);
  if (sway) tilt(w);
  // The rails: sides and your end.
  const lim = PR_HW - body.puckR;
  if (Math.abs(w.x) > lim) {
    const side = w.x > 0 ? 1 : -1;
    w.x = side * lim - (w.x - side * lim);
    if (w.vx * side > 0) {
      if (Math.abs(w.vx) > RAIL_HEARD) w.rails++;
      w.vx = -trunc((w.vx * RAIL_KEEP) / 16);
    }
  }
  const bottom = -PR_HL + body.puckR;
  if (w.y < bottom) {
    w.y = 2 * bottom - w.y;
    if (w.vy < 0) {
      if (-w.vy > RAIL_HEARD) w.rails++;
      w.vy = -trunc((w.vy * RAIL_KEEP) / 16);
    }
  }
  const mouth = prMouth(rules);
  if (w.y >= PR_HL && Math.abs(w.x) < mouth) {
    w.event = PR_OUT_GOAL;
    return { mx, my };
  }
  const back = PR_HL - body.puckR;
  if (w.y > back && Math.abs(w.x) >= mouth) {
    // Off the back rail beside the goal: wide. The puck is seen to bounce off it (prStep3's show).
    w.y = back;
    w.vy = -trunc((w.vy * RAIL_KEEP) / 16);
    w.event = PR_OUT_MISS;
    return { mx, my };
  }
  const c = w as unknown as World;
  for (const [px, py] of rules.pillars) offCircle(c, px, py, body.pillarR + body.puckR, RAIL_KEEP);
  offBar(w, deal);
  if (offCircle(c, w.kx, PR_KY, rules.keeperR + body.puckR, KEEPER_KEEP)) {
    if (w.vy > 0) w.vy = -w.vy;
    w.event = 4;
  }
  if (m) {
    // A puck pinned on a rail holds the stick off: they never overlap.
    const gx = w.x - mx;
    const gy = w.y - my;
    const g2 = gx * gx + gy * gy;
    if (g2 < R * R && g2 > 0) {
      const g = isqrt(g2);
      mx = clampTo(w.x - trunc((gx * R) / g), -body.stickX, body.stickX);
      my = clampTo(w.y - trunc((gy * R) / g), body.stickLow, body.stickHigh);
      // The stick already at the edge of its half: the puck slides out of the squeeze along the rail instead.
      const clear = () => (w.x - mx) * (w.x - mx) + (w.y - my) * (w.y - my) >= R * R;
      const beside = (o: number) => isqrt(Math.max(0, R * R - o * o)) + 1;
      if (!clear() && Math.abs(w.x) < lim) w.x = clampTo(mx + (w.x < mx ? -1 : 1) * beside(w.y - my), -lim, lim);
      if (!clear()) w.y = Math.max(bottom, my + (w.y < my ? -1 : 1) * beside(w.x - mx));
    }
  }
  if (!w.event && Math.abs(w.vx) + Math.abs(w.vy) < STOP_SPEED) {
    w.vx = 0;
    w.vy = 0;
    w.event = 5;
  }
  return { mx, my };
}
/** A rail is heard only when the puck meets it faster than this (not a puck held against it). */
const RAIL_HEARD = u(0.008);
function clampTo(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

/** Where the keeper has got to, and what it remembers, `barT` ticks into a serve nobody has struck yet. */
function prKeeperAt(deal: PrDeal, barT: number, way: number): { kx: number; reads: number[] } {
  const w: World3 = { x: 0, y: -PR_HL, vx: 0, vy: 0, rails: 0, kx: 0, ktx: 0, kdir: 0, reads: new Array<number>(deal.delay).fill(0), barT: 0, event: 0, hit: 0, way };
  const q = deal.sway;
  if (q) while (w.barT < barT) keeperTick(w, deal, prGlideX(q, w.barT + 1, way));
  return w;
}

/** What a puck struck from (x, y) at (vx, vy), `barT` ticks into its serve, does with the stick out of the way. */
export function prTryStrike(deal: PrDeal, x: number, y: number, barT: number, vx: number, vy: number, way = 1, k = prKeeperAt(deal, barT, way)): { out: number; ticks: number } {
  const w: World3 = { x, y, vx, vy, rails: 0, kx: k.kx, ktx: 0, kdir: 0, reads: k.reads.slice(), barT, event: 0, hit: 0, way };
  for (let t = 1; t <= PR3_TRIAL.shotLimit; t++) {
    physTick3(w, deal, null);
    if (w.event === PR_OUT_GOAL) return { out: PR_OUT_GOAL, ticks: t };
    if (w.event === 4) return { out: PR_OUT_SAVE, ticks: t };
    if (w.event || (w.vy < 0 && w.y < PR_MID)) return { out: PR_OUT_MISS, ticks: t };
  }
  return { out: PR_OUT_MISS, ticks: PR3_TRIAL.shotLimit };
}

/**
 * The oracle's strike on a puck at rest at (x, y): the stick's places tick by tick, from where it winds up to its follow
 * through, along the line at `angle` (units off straight up) so the puck leaves at `speed`. It gathers pace over three
 * ticks as a hand does and meets the puck on the fifth.
 */
export const PR3_STRIKE_TICK = 5;
export function prStrikePath(x: number, y: number, angle: number, speed: number, body: PrBody = PR3_BODY): (readonly [number, number])[] {
  const v = trunc((speed * 16) / (16 + PR3_TRIAL.bounce));
  const s = isin(angle);
  const c = icos(angle);
  const at = (back: number) => [x - trunc((s * back) / 16384), y - trunc((c * back) / 16384)] as const;
  // Quarters of the strike speed each tick: 1, 2, 3, 4, 4 (the meeting), then slowing.
  const run = trunc((v * 12) / 4);
  let back = body.stickR + body.puckR + run;
  const out = [at(back)];
  for (const q of [1, 2, 3, 4, 4, 2, 1]) {
    back -= trunc((v * q) / 4);
    out.push(at(back));
  }
  return out;
}

/** Whether a real stick on that path, meeting the puck `wait` ticks after the serve was ready, scores within `maxTicks`. */
function strikeScores(deal: PrDeal, x: number, y: number, angle: number, speed: number, wait: number, maxTicks: number, way: number): boolean {
  const { body } = deal;
  const path = prStrikePath(x, y, angle, speed, body);
  if (path.some(([px, py]) => Math.abs(px) > body.stickX || py < body.stickLow || py > body.stickHigh)) return false;
  const w: World3 = { x, y, vx: 0, vy: 0, rails: 0, kx: 0, ktx: 0, kdir: 0, reads: new Array<number>(deal.delay).fill(0), barT: 0, event: 0, hit: 0, way };
  let at = path[0]!;
  let d1: readonly [number, number] = [0, 0];
  let hits = 0;
  for (let t = 1; t <= wait + maxTicks; t++) {
    const to = path[Math.min(path.length - 1, Math.max(0, t - wait + PR3_STRIKE_TICK))]!;
    const d0 = [to[0] - at[0], to[1] - at[1]] as const;
    const moving = d1[0] !== 0 || d1[1] !== 0;
    physTick3(w, deal, { x: at[0], y: at[1], dx: d0[0], dy: d0[1], ux: stickSpeed(d0[0], d1[0], moving), uy: stickSpeed(d0[1], d1[1], moving) });
    if (w.hit) hits++;
    at = to;
    d1 = d0;
    if (w.event === PR_OUT_GOAL) return hits === 1;
    if (hits && (w.event || w.vy < 0)) return false;
  }
  return false;
}

/** Straight up, then a degree and a half further each way, to 48°. */
const PR3_PROOF_ANGLES: readonly number[] = ORACLE_ANGLES.slice(0, 65);
/**
 * puckRev 3's proof: the first plain strike that scores with room to spare (a degree and three ticks either way). `a` the
 * angle (units off straight up), `b` the puck's speed, `c` when it lands (ticks after the serve is ready: the player may
 * wait for the sliding bar).
 */
function prProofStrike(deal: PrDeal, x: number, y: number, wide: boolean, open = 182, way = 1, stood: Map<number, ReturnType<typeof prKeeperAt>> = new Map()): PrShot | null {
  // Where the keeper stands at each wait is the same for every angle, and every spot tried for a serve: worked out once.
  const keeper = (wait: number) => stood.get(wait) ?? (stood.set(wait, prKeeperAt(deal, wait, way)), stood.get(wait)!);
  const goes = (angle: number, speed: number, wait: number) =>
    prTryStrike(deal, x, y, wait, trunc((isin(angle) * speed) / 16384), trunc((icos(angle) * speed) / 16384), way, keeper(wait)).out === PR_OUT_GOAL;
  const speed = PR3_PROOF_SPEED;
  // puckRev 4: a keeper only ever stops a shot, so a line that misses an empty goal is left out once for every wait.
  const empty: PrDeal = { ...deal, rules: { ...deal.rules, bar: null, keeperR: -deal.body.puckR } };
  const lanes = new Map<number, boolean>();
  const lane = (angle: number): boolean => {
    const had = lanes.get(angle);
    if (had !== undefined) return had;
    const goal = prTryStrike(empty, x, y, 0, trunc((isin(angle) * speed) / 16384), trunc((icos(angle) * speed) / 16384), way, { kx: 0, reads: new Array<number>(deal.delay).fill(0) }).out === PR_OUT_GOAL;
    lanes.set(angle, goal);
    return goal;
  };
  for (const wait of deal.sway ? PR4_PROOF_WAITS : deal.rules.bar ? (wide ? PR3_PROOF_WAITS_WIDE : PR3_PROOF_WAITS) : PR3_PROOF_WAITS.slice(0, 1))
    for (const angle of PR3_PROOF_ANGLES) {
      if (deal.sway && !(lane(angle) && lane(angle - open) && lane(angle + open))) continue;
      if (!goes(angle, speed, wait) || !goes(angle - open, speed, wait) || !goes(angle + open, speed, wait)) continue;
      if (open > 182 && (!goes(angle - (open >> 1), speed, wait) || !goes(angle + (open >> 1), speed, wait))) continue;
      if (!goes(angle, speed, wait - 3) || !goes(angle, speed, wait + 3)) continue;
      if (strikeScores(deal, x, y, angle, speed, wait, PR3_TRIAL.parPerGoal - PR_SHOW_TICKS - PR_SERVE_TICKS - wait - 2, way)) return { a: angle, b: speed, c: wait };
    }
  return null;
}

/** What serve `serve` carries at a level on puckRev 2. */
export function prCourseAt(level: PrLevel, serve: number): PrCourse {
  const course = PR2_TRIAL[level].course;
  return course[serve % course.length]!;
}

/** The deal for a seed and level: everything from the seed, the first `target` serves proved. */
export function prDeal(seed: number, level: PrLevel, rev: number = PUCKRUSH_REV): PrDeal {
  const v2 = puckRevOf(rev) >= PUCKRUSH_REV_AGREED;
  const v3 = puckRevOf(rev) >= PUCKRUSH_REV_STICK;
  const build = puckRevOf(rev) >= PUCKRUSH_REV_BUILD ? PR4_LEVELS[level] : null;
  const body = prBodyOf({ rev });
  const key = `${seed >>> 0}:${level}${build ? ":4" : v3 ? ":3" : v2 ? ":2" : ""}`;
  const hit = dealCache.get(key);
  if (hit) return hit;
  const own = PR2_TRIAL[level];
  const rules: PrLevelRules = v2 ? { ...PR_LEVELS[level], target: own.target, pillars: own.pillars, bar: own.bar, ...(v3 ? { goalHalf: PR3_TRIAL.goalHalf } : {}), ...(build ? { target: build.target, keeperR: PR4_KEEPER_R } : {}) } : PR_LEVELS[level];
  let rng = hashInts([seed >>> 0, 0x5075636b, PR_LEVEL_ORDER.indexOf(level), ...(build ? [4] : v3 ? [3] : v2 ? [2] : [])]) | 0;
  const draw = (n: number) => {
    const r = rngBelow(rng, n);
    rng = r.state;
    return r.value;
  };
  // The keeper's pace: up to a tenth either way, its delay ±1 tick.
  const pace = draw(21) - 10;
  const late = draw(3) - 1;
  const keeperSpeed = rules.keeperSpeed + trunc((rules.keeperSpeed * pace) / 100);
  const delay = rules.delay + late;
  const barPeriod = rules.bar ? 140 + 2 * draw(31) : 0;
  const base: PrDeal = { level, rules, keeperSpeed, delay, barPeriod, spots: [], proof: [], body };
  const course = (name: PrCourse): PrDeal => ({ ...base, rules: { ...rules, pillars: name === "open" || name === "bar" ? [] : rules.pillars, bar: name === "open" || name === "pillar" ? null : rules.bar } });
  const spots: [number, number][] = [];
  const proof: PrShot[] = [];
  const faster = (v: number) => v + trunc((v * pace) / 100);
  const quarters = build?.stages.map((q) => {
    const own = course(q.course);
    return { ...own, rules: { ...own.rules, reach: q.reach }, keeperSpeed: faster(q.keeperSpeed), delay: q.delay + late, sway: { sway: q.sway, glide: faster(q.glide), stay: q.stay }, spots, proof };
  });
  let spent = 0;
  for (let i = 0; i < PR_SERVES; i++) {
    const stood = new Map<number, ReturnType<typeof prKeeperAt>>();
    for (let tries = 0; ; tries++) {
      const sx = build ? (draw(2) ? 1 : -1) * (PR4_SPOT_IN + draw(body.spotX - PR4_SPOT_IN + 1)) : v3 ? -body.spotX + draw(2 * body.spotX + 1) : u(-0.6) + draw(u(1.2) + 1);
      const sy = v3 ? body.spotY[0] + draw(body.spotY[1] - body.spotY[0] + 1) : u(-1.0) + draw(u(0.4) + 1);
      if (i >= rules.target) {
        spots.push([sx, sy]);
        break;
      }
      const at = build ? prStageAt(i, build.target) : 0;
      const shot = build
        ? prProofStrike(quarters![at]!, sx, sy, false, build.stages[at]!.open, prWay(seed, i), stood)
        : v3
        ? prProofStrike(course(prCourseAt(level, i)), sx, sy, tries >= PR3_WIDE_AFTER)
        : v2
        ? prAnyGoal(course(prCourseAt(level, i)), sx, sy, PR2_ORACLE_WAIT, PR2_PROOF_MAX_TICKS)
        : prBestShot(base, sx, sy, PR_ORACLE_WAIT, PR_PROOF_MAX_TICKS);
      const took = build && shot ? PR_SERVE_TICKS + shot.c + prTryStrike(quarters![at]!, sx, sy, shot.c, trunc((isin(shot.a) * shot.b) / 16384), trunc((icos(shot.a) * shot.b) / 16384), prWay(seed, i)).ticks + (i < rules.target - 1 ? PR_SHOW_TICKS : 0) : 0;
      if (shot && (!build || i < rules.target - 3 || tries > PR4_PROOF_TRIES || spent + took <= PR4_PROOF_END - Math.max(0, PR4_PROOF_SERVE * (rules.target - 1 - i) - PR_SHOW_TICKS))) {
        spent += took;
        spots.push([sx, sy]);
        proof.push(shot);
        break;
      }
      if (tries > (v3 ? 1000 : 200)) throw new Error("puckrush: no provable serve");
    }
  }
  const deal: PrDeal = {
    ...base, spots, proof,
    ...(quarters ? { stages: quarters } : v2 ? { courses: Object.fromEntries([...new Set(own.course)].map((n) => [n, { ...course(n), spots, proof }])) } : {}),
  };
  if (dealCache.size > 64) dealCache.clear();
  dealCache.set(key, deal);
  return deal;
}

/* ================================ The sim ================================ */

export function prInit(seed: number, level: PrLevel = "normal", rev: number = PUCKRUSH_REV): PrState {
  const deal = prDeal(seed, level, rev);
  const [sx, sy] = deal.spots[0]!;
  const stick = puckRevOf(rev) >= PUCKRUSH_REV_STICK;
  const [mx, my] = prBodyOf({ rev }).stickRest;
  return {
    tick: 0, rev: puckRevOf(rev), seed: seed >>> 0, lv: PR_LEVEL_ORDER.indexOf(level), phase: PR_SERVE, phaseTick: 0, serve: 0, readyTick: 0,
    x: sx, y: stick ? sy : PR_SPOT_START_Y, vx: 0, vy: 0, spin: 0, touched: 0, rails: 0, shotTick: 0, kx: 0, ktx: 0, kdir: 0, reads: [], crossed: 0, wrong: 0,
    goals: 0, beats: 0, shots: 0, saves: 0, out: PR_OUT_NONE, outTick: 0, log: [], acted: 0, rejects: 0, ended: 0, endTick: 0, std: 1,
    ...(puckRevOf(rev) >= PUCKRUSH_REV_AGREED ? { openTick: -1 } : {}),
    ...(stick ? { mx, my, tx: mx, ty: my, on: 0, m1x: 0, m1y: 0, m2x: 0, m2y: 0, struck: 0, hx: 0, hy: 0, hvx: 0, hvy: 0, hits: 0, hitTick: -999, hitV: 0 } : {}),
    ...(puckRevOf(rev) >= PUCKRUSH_REV_BUILD ? { stage: 0, before: 0, clean: 0 } : {}),
  };
}

export function prLevelAt(s: Pick<PrState, "lv">): PrLevel {
  return PR_LEVEL_ORDER[s.lv] ?? "normal";
}

/** The deal a state plays: on puckRev 2 with its serve's own obstacles in `rules`. */
export function prDealOf(s: Pick<PrState, "seed" | "lv" | "rev" | "serve" | "stage">): PrDeal {
  const deal = prDeal(s.seed, prLevelAt(s), s.rev);
  if (deal.stages) return deal.stages[s.stage ?? 0]!;
  return deal.courses?.[prCourseAt(prLevelAt(s), s.serve)] ?? deal;
}

/** Whether the sim takes a shot now: the puck at rest in your half, or coming back down it. */
export function prCanShoot(s: PrState): boolean {
  if (s.ended) return false;
  if (s.rev >= PUCKRUSH_REV_STICK) return (s.phase === PR_READY || s.phase === PR_LIVE) && s.y < PR_MID;
  if (s.phase === PR_READY) return true;
  return s.phase === PR_LIVE && s.y < PR_MID && s.vy <= 0;
}

function serveNext(s: PrState, deal: PrDeal): PrState {
  const serve = Math.min(s.serve + 1, deal.spots.length - 1);
  const [sx, sy] = deal.spots[serve]!;
  return { ...s, phase: PR_SERVE, phaseTick: s.tick, serve, x: sx, y: s.rev >= PUCKRUSH_REV_STICK ? sy : PR_SPOT_START_Y, vx: 0, vy: 0, spin: 0, touched: 0, rails: 0, crossed: 0, wrong: 0, ktx: 0, ...(s.stage === undefined ? {} : { stage: prStageAt(s.goals, deal.rules.target), before: s.shots }) };
}

/** One tick of a live puck and its keeper; `late` counts the ticks a shot plays on past the buzzer (puckRev 2). */
function liveTick(state: PrState, deal: PrDeal, late = 0): PrState {
  let s = state;
  const w: World = {
    x: s.x, y: s.y, vx: s.vx, vy: s.vy, spin: s.spin, touched: s.touched, rails: s.rails, kx: s.kx, ktx: s.ktx, kdir: s.kdir,
    crossed: s.crossed, wrong: s.wrong, reads: s.reads.slice(), since: s.tick + late - 1 - s.shotTick, barT: s.tick + late - 1 - s.readyTick, event: 0,
  };
  physTick(w, deal);
  s = { ...s, x: w.x, y: w.y, vx: w.vx, vy: w.vy, spin: w.spin, touched: w.touched, rails: w.rails, kx: w.kx, ktx: w.ktx, kdir: w.kdir, reads: w.reads, crossed: w.crossed, wrong: w.wrong };
  const mark = (out: number, beat: number): PrState => {
    const log = s.log.slice();
    const last = log[log.length - 1];
    if (last && last.out === PR_OUT_NONE) log[log.length - 1] = { ...last, out, beat };
    return { ...s, log, out, outTick: s.tick };
  };
  if (w.event === 4) {
    s = mark(PR_OUT_SAVE, 0);
    s.saves++;
  } else if (w.event === PR_OUT_GOAL) {
    const last = s.log[s.log.length - 1];
    const fresh = last ? last.out === PR_OUT_NONE : false;
    const beat = s.rev < PUCKRUSH_REV_AGREED && fresh && (s.rails > 0 || s.spin !== 0) && s.wrong ? 1 : 0;
    s = fresh ? mark(PR_OUT_GOAL, beat) : { ...s, out: PR_OUT_GOAL, outTick: s.tick };
    s = { ...s, goals: s.goals + 1, beats: s.beats + beat, phase: PR_SHOW, phaseTick: s.tick, vx: 0, vy: 0 };
    if (s.goals >= deal.rules.target) return { ...s, ended: 1, endTick: s.tick };
  } else if (w.event === PR_OUT_MISS) {
    const last = s.log[s.log.length - 1];
    s = last && last.out === PR_OUT_NONE ? mark(PR_OUT_MISS, 0) : s;
    s = { ...s, phase: PR_SHOW, phaseTick: s.tick, vx: 0, vy: 0 };
  } else if (w.event === 5) {
    // At rest in your half: ready to shoot again from where it stopped (the bar's clock runs on).
    const last = s.log[s.log.length - 1];
    s = last && last.out === PR_OUT_NONE ? mark(PR_OUT_MISS, 0) : s;
    s = { ...s, phase: PR_READY, phaseTick: s.tick };
  }
  return s;
}

/* ---------------- puckRev 3: one tick ---------------- */

/** The stick's move this tick: straight at the thumb, up to its top speed, inside your half. */
function moveStick(s: PrState): StickMove {
  const x = s.mx!, y = s.my!;
  let dx = s.on ? s.tx! - x : 0;
  let dy = s.on ? s.ty! - y : 0;
  const d = isqrt(dx * dx + dy * dy);
  if (d > PR3_TRIAL.stickMax) {
    dx = trunc((dx * PR3_TRIAL.stickMax) / d);
    dy = trunc((dy * PR3_TRIAL.stickMax) / d);
  }
  const moving = s.m1x !== 0 || s.m1y !== 0 || s.m2x !== 0 || s.m2y !== 0;
  return { x, y, dx, dy, ux: stickSpeed(dx, s.m1x!, moving), uy: stickSpeed(dy, s.m1y!, moving) };
}

/** The open shot's record closed with how it ended; the words and the clock over the table only when `say`. */
function closeShot(s: PrState, out: number, say: boolean): PrState {
  const log = s.log.slice();
  const last = log[log.length - 1];
  if (last && last.out === PR_OUT_NONE) log[log.length - 1] = { ...last, out };
  return { ...s, log, ...(say ? { out, outTick: s.tick } : {}) };
}
const openShot = (s: PrState): boolean => s.log[s.log.length - 1]?.out === PR_OUT_NONE;

/** One tick of the puck in play; `late` counts the ticks a shot plays on past the buzzer (the stick is out of it). */
function playTick3(state: PrState, deal: PrDeal, m: StickMove | null, late = 0): PrState {
  let s = state;
  const w: World3 = {
    x: s.x, y: s.y, vx: s.vx, vy: s.vy, rails: s.rails, kx: s.kx, ktx: s.ktx, kdir: s.kdir, reads: s.reads.slice(),
    barT: s.tick + late - 1 - s.readyTick, event: 0, hit: 0, way: s.stage === undefined ? 1 : prWay(s.seed, s.serve),
  };
  const wasUp = s.y >= PR_MID;
  const at = physTick3(w, deal, m);
  s = { ...s, x: w.x, y: w.y, vx: w.vx, vy: w.vy, rails: w.rails, kx: w.kx, ktx: w.ktx, kdir: w.kdir, reads: w.reads, ...(m ? { mx: at.mx, my: at.my } : {}) };
  if (w.hit) s = { ...s, struck: 1, hx: state.x, hy: state.y, hvx: w.vx, hvy: w.vy, hits: s.hits! + 1, hitTick: s.tick, hitV: w.hit };
  const up = w.y >= PR_MID;
  if (up && !wasUp) {
    // Over halfway: a strike that got here is a shot.
    s = { ...s, shotTick: s.tick, rails: 0 };
    if (s.struck) s = { ...s, struck: 0, shots: s.shots + 1, log: [...s.log, { x: s.hx!, y: s.hy!, a: s.hvx!, b: s.hvy!, c: 0, out: PR_OUT_NONE, beat: 0 }] };
  } else if (!up && wasUp && openShot(s)) s = closeShot(s, PR_OUT_MISS, false);
  let event = w.event;
  if (up && (event === 5 || s.tick + late - s.shotTick > PR3_TRIAL.shotLimit)) event = PR_OUT_MISS;
  if (event === 4) {
    if (openShot(s)) s = { ...closeShot(s, PR_OUT_SAVE, true), saves: s.saves + 1 };
  } else if (event === PR_OUT_GOAL) {
    s = { ...closeShot(s, PR_OUT_GOAL, true), goals: s.goals + 1, phase: PR_SHOW, phaseTick: s.tick, ...(s.clean !== undefined && s.shots - s.before! <= 1 ? { clean: s.clean + 1 } : {}) };
    if (s.goals >= deal.rules.target) return { ...s, ended: 1, endTick: s.tick };
  } else if (event === PR_OUT_MISS) s = { ...closeShot(s, PR_OUT_MISS, openShot(s)), phase: PR_SHOW, phaseTick: s.tick };
  else {
    const phase = event === 5 ? PR_READY : PR_LIVE;
    if (phase !== s.phase) s = { ...s, phase, phaseTick: s.tick };
  }
  return s;
}

function prStep3(state: PrState, input: ArcadeInputEvent | null): PrState {
  const deal = prDealOf(state);
  const { body } = deal;
  const R = body.stickR + body.puckR;
  let s: PrState = { ...state, tick: state.tick + 1 };
  if (input && input.k === PR_INPUT_STICK) {
    s.acted = 1;
    s.on = input.c ? 1 : 0;
    s.tx = clampTo(input.a, -body.stickX, body.stickX);
    s.ty = clampTo(input.b, body.stickLow, body.stickHigh);
  }
  const m = moveStick(s);
  const inPlay = s.phase === PR_READY || s.phase === PR_LIVE;
  s = { ...s, mx: m.x + m.dx, my: m.y + m.dy };
  if (inPlay) s = playTick3(s, deal, m);
  else if (s.phase === PR_SERVE) {
    // The puck comes down onto its spot (the art drops it); the keeper goes home.
    const [sx, sy] = deal.spots[s.serve]!;
    const home = deal.sway ? PR4_HOME : deal.keeperSpeed;
    const step = clampTo(-s.kx, -home, home);
    s = { ...s, x: sx, y: sy, kx: s.kx + step };
    if (s.tick - s.phaseTick >= PR_SERVE_TICKS) {
      s = { ...s, phase: PR_READY, phaseTick: s.tick, readyTick: s.tick, kx: 0, ktx: 0, kdir: 0, reads: new Array<number>(deal.delay).fill(0), struck: 0 };
      // It lands beside a stick already standing there, never under it.
      const gx = sx - s.mx!, gy = sy - s.my!;
      const g2 = gx * gx + gy * gy;
      if (g2 < R * R) {
        const g = Math.max(1, isqrt(g2));
        s = { ...s, x: g2 ? s.mx! + trunc((gx * R) / g) : sx, y: g2 ? s.my! + trunc((gy * R) / g) : sy + R };
      }
    }
  } else {
    // The show: a goal runs on into the net, a wide puck comes back off the rail; neither counts for anything.
    if (s.out === PR_OUT_GOAL && s.outTick === s.phaseTick) s = { ...s, x: s.x + trunc(s.vx / 2), y: Math.min(PR_HL + u(0.12), s.y + trunc(s.vy / 2)), vx: trunc(s.vx / 2), vy: trunc((s.vy * 3) / 4) };
    else {
      const w: World3 = { x: s.x, y: s.y, vx: s.vx, vy: s.vy, rails: 0, kx: s.kx, ktx: s.ktx, kdir: s.kdir, reads: s.reads.slice(), barT: s.tick - 1 - s.readyTick, event: 0, hit: 0, way: s.stage === undefined ? 1 : prWay(s.seed, s.serve) };
      const at = physTick3(w, deal, m);
      s = { ...s, x: w.x, y: Math.min(w.y, PR_HL - body.puckR), vx: w.vx, vy: w.vy, kx: w.kx, ktx: w.ktx, kdir: w.kdir, reads: w.reads, mx: at.mx, my: at.my };
    }
    if (s.tick - s.phaseTick >= PR_SHOW_TICKS) s = serveNext(s, deal);
  }
  s.m2x = state.m1x!;
  s.m2y = state.m1y!;
  s.m1x = s.mx! - state.mx!;
  s.m1y = s.my! - state.my!;
  if (!s.ended && s.tick >= PR_RUN_TICKS) {
    // A shot already struck is played out to its goal, save or miss; the stick adds nothing.
    const flying = () => s.phase === PR_LIVE && !s.ended && (openShot(s) || (s.struck === 1 && s.vy > 0));
    for (let late = 1; flying(); late++) s = playTick3(s, deal, null, late);
    if (!s.ended) s = { ...s, ended: 2, endTick: s.tick };
  }
  if (prCanShoot(s) && !prCanShoot(state)) s = { ...s, openTick: s.tick };
  return s;
}

export function prStep(state: PrState, input: ArcadeInputEvent | null): PrState {
  if (state.ended) return state;
  if (state.rev >= PUCKRUSH_REV_STICK) return prStep3(state, input);
  const deal = prDealOf(state);
  let s: PrState = { ...state, tick: state.tick + 1 };
  if (input && input.k === PR_INPUT_SHOT) {
    s.acted = 1;
    if (prCanShoot(s)) {
      const l = prLaunch(input.a, input.b, input.c);
      s = {
        ...s, phase: PR_LIVE, phaseTick: s.tick, vx: l.vx, vy: l.vy, spin: l.spin, touched: 0, rails: 0, shotTick: s.tick, crossed: 0, wrong: 0, reads: [],
        shots: s.shots + 1, log: [...s.log, { x: s.x, y: s.y, a: input.a, b: input.b, c: input.c, out: PR_OUT_NONE, beat: 0 }],
      };
    } else s.rejects++;
  }
  if (s.phase === PR_SERVE) {
    const [sx, sy] = deal.spots[s.serve]!;
    const k = s.tick - s.phaseTick;
    // The puck slides up to its spot; the keeper goes home.
    const y = PR_SPOT_START_Y + trunc(((sy - PR_SPOT_START_Y) * Math.min(k, PR_SERVE_TICKS)) / PR_SERVE_TICKS);
    const step = Math.max(-deal.keeperSpeed, Math.min(deal.keeperSpeed, -s.kx));
    s = { ...s, x: sx, y, kx: s.kx + step };
    if (k >= PR_SERVE_TICKS) s = { ...s, phase: PR_READY, phaseTick: s.tick, readyTick: s.tick, y: sy, kx: 0, ktx: 0, kdir: 0 };
  } else if (s.phase === PR_LIVE) {
    s = liveTick(s, deal);
    if (s.ended) return s;
  } else if (s.phase === PR_SHOW && s.tick - s.phaseTick >= PR_SHOW_TICKS) s = serveNext(s, deal);
  const v2 = s.rev >= PUCKRUSH_REV_AGREED;
  if (!s.ended && s.tick >= PR_RUN_TICKS) {
    // puckRev 2: a shot already on its way is played out to its goal, save or miss (SHOT_LIMIT ends it); nothing new.
    if (v2) for (let late = 1; s.phase === PR_LIVE && !s.ended && s.log[s.log.length - 1]?.out === PR_OUT_NONE; late++) s = liveTick(s, deal, late);
    if (!s.ended) s = { ...s, ended: 2, endTick: s.tick };
  }
  // puckRev 2: the instant the puck becomes playable (the art rings it).
  if (v2 && prCanShoot(s) && !prCanShoot(state)) s = { ...s, openTick: s.tick };
  return s;
}

/* ================================ Scoring ================================ */

export const PR_GOALS_MAX = 120;
export const PR_BEAT_MAX = 40;
export const PR_BEAT_EACH = 5;
export const PR_SPEED_MAX = 25;
export const PR_ACC_MAX = 15;

export const PR_STD_SPEC: StdSpec = {
  field: "puckRev",
  rev: PUCKRUSH_REV,
  parts: [
    { key: "core", label: "Goals", max: PR_GOALS_MAX, item: "goal", how: "a straight line over the goals, all of it at the level's target" },
    { key: "beat", label: "Read beaten", max: PR_BEAT_MAX, item: "goal", how: "5 for each goal off a bank or a curl that goes in on the far side from the keeper, up to 8" },
    { key: "speed", label: "Speed", max: PR_SPEED_MAX, how: `reach the target fast: all of it within ${PR_PAR_PER_GOAL / 60} s a goal, none at the buzzer` },
    { key: "accuracy", label: "Accuracy", max: PR_ACC_MAX, how: "the share of your shots that scored" },
  ],
};

/** puckRev 2's parts. */
export const PR2_GOALS_MAX = 150;
export const PR2_ACC_MAX = 30;
export const PR2_SPEED_MAX = 20;
export const PR_STD_SPEC_V2: StdSpec = {
  field: "puckRev",
  rev: PUCKRUSH_REV_AGREED,
  parts: [
    { key: "core", label: "Goals", max: PR2_GOALS_MAX, item: "goal", how: "a straight line over the goals, all of it at the level’s target" },
    { key: "accuracy", label: "Accuracy", max: PR2_ACC_MAX, how: "the share of your shots that scored, times the share of the target reached" },
    { key: "speed", label: "Speed", max: PR2_SPEED_MAX, how: `reach the target fast: all of it within ${PR2_PAR_PER_GOAL / 60} s a goal, none at the buzzer` },
  ],
};

/** puckRev 3's parts: puckRev 2's, on the stick. */
export const PR_STD_SPEC_V3: StdSpec = {
  field: "puckRev",
  rev: PUCKRUSH_REV_STICK,
  parts: PR_STD_SPEC_V2.parts.map((p) => (p.key === "accuracy" ? { ...p, how: "the share of your shots over halfway that scored, times the share of the target reached" } : p)),
};

/**
 * puckRev 4's parts: goals, with a little for a shot the keeper saves; goals made with a serve's first shot; and speed. Each of them
 * only ever rises while a run is played (puckRev 3 and older paid accuracy as a share, which fell with every miss).
 */
export const PR4_GOALS_MAX = 140;
/** Of a goal's 14, this much is for being on target: a saved shot earns it too, for the first so many shots on target of a run. */
export const PR4_TARGET_EACH = 3;
export const PR4_TARGET_SHOTS = 10;
/** Each goal made with the first shot of its serve. */
export const PR4_CLEAN_EACH = 2;
export const PR4_CLEAN_MAX = 20;
/** The last points are a master's: all of them for a win inside 24 s, none from 50 s. */
export const PR4_SPEED_MAX = 40;
export const PR4_SPEED_FULL = 24 * 60;
export const PR4_SPEED_NONE = 50 * 60;
export const PR_STD_SPEC_V4: StdSpec = {
  field: "puckRev",
  rev: PUCKRUSH_REV_BUILD,
  parts: [
    { key: "core", label: "Goals", max: PR4_GOALS_MAX, item: "goal", how: `14 for each goal, up to ten; a shot the keeper saves earns ${PR4_TARGET_EACH}, for your first ${PR4_TARGET_SHOTS} shots on target` },
    { key: "first", label: "First shots", max: PR4_CLEAN_MAX, item: "goal", how: `${PR4_CLEAN_EACH} more for each goal scored with the first shot after the puck drops` },
    { key: "speed", label: "Speed", max: PR4_SPEED_MAX, how: `reach the target fast: all of it inside ${PR4_SPEED_FULL / 60} s, none after ${PR4_SPEED_NONE / 60} s` },
  ],
};

export function prTarget(s: Pick<PrState, "lv" | "rev">): number {
  if (s.rev >= PUCKRUSH_REV_BUILD) return PR4_LEVELS[prLevelAt(s)].target;
  return s.rev >= PUCKRUSH_REV_AGREED ? PR2_TRIAL[prLevelAt(s)].target : PR_LEVELS[prLevelAt(s)].target;
}

export function puckRushStdParts(state: PrState): StdPart[] | null {
  if (!state || !state.std) return null;
  const target = prTarget(state);
  const won = state.ended === 1;
  if (state.rev >= PUCKRUSH_REV_BUILD)
    return [
      stdPart(PR_STD_SPEC_V4, "core", stdLine(PR4_GOALS_MAX - PR4_TARGET_SHOTS * PR4_TARGET_EACH, state.goals, target) + PR4_TARGET_EACH * Math.min(PR4_TARGET_SHOTS, state.goals + state.saves), `${state.goals} of ${target} goals, ${state.saves} saved`),
      stdPart(PR_STD_SPEC_V4, "first", stdEach(state.clean ?? 0, PR4_CLEAN_EACH, PR4_CLEAN_MAX), `${state.clean ?? 0} with the first shot`),
      stdPart(PR_STD_SPEC_V4, "speed", won ? stdSpeedInt(PR4_SPEED_MAX, state.endTick, PR4_SPEED_FULL, PR4_SPEED_NONE) : 0, won ? `${Math.max(0, Math.floor((PR_RUN_TICKS - state.endTick) / 60))} s left` : "no win"),
    ];
  if (state.rev >= PUCKRUSH_REV_AGREED)
    return [
      stdPart(PR_STD_SPEC_V2, "core", stdLine(PR2_GOALS_MAX, state.goals, target), `${state.goals} of ${target} goals`),
      stdPart(PR_STD_SPEC_V2, "accuracy", state.shots ? stdLine(PR2_ACC_MAX, state.goals * Math.min(state.goals, target), state.shots * target) : 0, `${state.goals} of ${state.shots} shots, ${state.goals} of ${target} goals`),
      stdPart(PR_STD_SPEC_V2, "speed", won ? stdSpeed(PR2_SPEED_MAX, state.endTick, target * PR2_PAR_PER_GOAL, PR_RUN_TICKS) : 0, won ? `${Math.max(0, Math.floor((PR_RUN_TICKS - state.endTick) / 60))} s left` : "no win"),
    ];
  const speed = won ? stdSpeed(PR_SPEED_MAX, state.endTick, target * PR_PAR_PER_GOAL, PR_RUN_TICKS) : 0;
  const acc = state.shots ? stdLine(PR_ACC_MAX, state.goals, state.shots) : 0;
  return [
    stdPart(PR_STD_SPEC, "core", stdLine(PR_GOALS_MAX, state.goals, target), `${state.goals} of ${target} goals`),
    stdPart(PR_STD_SPEC, "beat", stdEach(state.beats, PR_BEAT_EACH, PR_BEAT_MAX), `${state.beats} past the read`),
    stdPart(PR_STD_SPEC, "speed", speed, won ? `${Math.max(0, Math.floor((PR_RUN_TICKS - state.endTick) / 60))} s left` : "no win"),
    stdPart(PR_STD_SPEC, "accuracy", acc, `${state.goals} of ${state.shots} shots`),
  ];
}

export function puckRushScore(state: PrState): number {
  return stdScore(puckRushStdParts(state) ?? [], Boolean(state.acted));
}

export const PR_BAND_CURVE = bandCurve([0, 1], [0, PR4_GOALS_MAX]);

export function puckRushBandParts(state: PrState): BandParts {
  const parts = puckRushStdParts(state) ?? [];
  const core = parts[0]?.points ?? 0;
  return { units: state.goals, points: core, bonus: stdSum(parts) - core, penalty: 0, finished: state.ended === 1, text: `${state.goals} goals` };
}

/* ============================== Checkpoints ============================== */

export const PR_CHECKPOINT_INTERVAL = 300;
export const PR_CHECKPOINT_KEYS = ["tick", "goals", "ended", "checksum"] as const;
export interface PrCheckpoint {
  tick: number;
  goals: number;
  ended: number;
  checksum: number;
}

export function prCheckpoint(s: PrState): PrCheckpoint {
  const flat = [s.tick, s.phase, s.serve, s.x, s.y, s.vx, s.vy, s.spin, s.kx, s.kdir, s.goals, s.beats, s.shots, s.saves, s.ended, s.lv];
  if (s.rev >= PUCKRUSH_REV_STICK) flat.push(s.mx!, s.my!, s.on!, s.hits!);
  if (s.stage !== undefined) flat.push(s.stage);
  return { tick: s.tick, goals: s.goals, ended: s.ended, checksum: hashInts(flat) };
}

const INPUT_RANGES = [inputRange(PR_INPUT_SHOT, [-PR_VMAX * 2, PR_VMAX * 2], [-PR_VMAX * 2, PR_VMAX * 2], [-PR_SPIN_STEPS, PR_SPIN_STEPS])];

const INPUT_RANGES_V3 = [inputRange(PR_INPUT_STICK, [-PR_HW, PR_HW], [-PR_HL, 0], [0, 1])];

const games = new Map<string, ArcadeGame<PrState, ArcadeInputEvent | null>>();
/** The game at a level (Normal unless the stored puzzle says otherwise) and a stored revision (none: puckRev 1). */
export function puckRushGameFor(level?: unknown, rev?: number | null): ArcadeGame<PrState, ArcadeInputEvent | null> {
  const lv = prLevelOf(level);
  const r = puckRevOf(rev);
  const key = `${lv}:${r}`;
  let g = games.get(key);
  if (!g) {
    g = {
      key: "puckrush",
      runTicks: PR_RUN_TICKS,
      init: (seed) => prInit(seed, lv, r),
      step: prStep,
      isOver: (s) => s.ended !== 0,
      score: puckRushScore,
      draw: () => {},
      inputRanges: r >= PUCKRUSH_REV_STICK ? INPUT_RANGES_V3 : INPUT_RANGES,
    };
    games.set(key, g);
  }
  return g;
}
export const puckRushGame = puckRushGameFor("normal");

/** The oracle's whole run for a deal: each proved shot PR_ORACLE_WAIT ticks after its serve is ready (an input log). */
export function prOracleEvents(seed: number, level: PrLevel, rev: number = PUCKRUSH_REV): ArcadeInputEvent[] {
  if (puckRevOf(rev) >= PUCKRUSH_REV_STICK) return prOracleEvents3(seed, level, puckRevOf(rev));
  const game = puckRushGameFor(level, rev);
  const deal = prDeal(seed, level, rev);
  const wait = puckRevOf(rev) >= PUCKRUSH_REV_AGREED ? PR2_ORACLE_WAIT : PR_ORACLE_WAIT;
  let s = game.init(seed);
  const events: ArcadeInputEvent[] = [];
  let pending: ArcadeInputEvent | null = null;
  while (!s.ended) {
    const t = s.tick + 1;
    if (!pending && s.phase === PR_READY && s.tick - s.readyTick + 1 >= wait && s.serve < deal.proof.length) {
      const shot = deal.proof[s.serve]!;
      pending = { t, k: PR_INPUT_SHOT, a: shot.a, b: shot.b, c: shot.c, d: 0 };
    }
    const ev = pending && pending.t === t ? pending : null;
    if (ev) {
      events.push(ev);
      pending = null;
    }
    s = game.step(s, ev);
    if (s.tick > PR_RUN_TICKS + 5) break;
  }
  return events;
}

/**
 * puckRev 3's oracle, a hand at a human pace: when a goal goes in it drifts back towards the middle of its half; 12 ticks
 * (0.2 s) after the next puck appears it goes behind it, never faster than PR3_ORACLE_TRAVEL, waits, and strikes so the
 * stick meets the puck when the deal's proof says (0.6 to 1.1 s after the serve is ready).
 */
function prOracleEvents3(seed: number, level: PrLevel, rev: number): ArcadeInputEvent[] {
  const game = puckRushGameFor(level, rev);
  const deal = prDeal(seed, level, rev);
  let s = game.init(seed);
  const events: ArcadeInputEvent[] = [];
  let x = s.mx!, y = s.my!;
  const go = (gx: number, gy: number) => {
    const dx = gx - x, dy = gy - y;
    const d = isqrt(dx * dx + dy * dy);
    const k = d > PR3_ORACLE_TRAVEL ? PR3_ORACLE_TRAVEL / d : 1;
    x = k === 1 ? gx : x + trunc(dx * k);
    y = k === 1 ? gy : y + trunc(dy * k);
  };
  while (!s.ended && s.tick <= PR_RUN_TICKS) {
    const t = s.tick + 1;
    const wasX = x, wasY = y;
    const proof = deal.proof[s.serve];
    if (proof && s.phase !== PR_SHOW) {
      const [sx, sy] = deal.spots[s.serve]!;
      const path = prStrikePath(sx, sy, proof.a, proof.b, deal.body);
      const strikeAt = s.phase === PR_SERVE ? -1 : t - s.readyTick - proof.c + PR3_STRIKE_TICK;
      if (strikeAt > 0) [x, y] = path[Math.min(strikeAt, path.length - 1)]!;
      else if (s.phase !== PR_SERVE || s.tick - s.phaseTick >= 12) go(path[0]![0], path[0]![1]);
    } else go(deal.body.stickRest[0], deal.body.stickRest[1]);
    const ev = x !== wasX || y !== wasY ? { t, k: PR_INPUT_STICK, a: x, b: y, c: 1, d: 0 } : null;
    if (ev) events.push(ev);
    s = game.step(s, ev);
  }
  return events;
}
