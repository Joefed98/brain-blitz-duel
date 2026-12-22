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
 */
import { inputRange, rngBelow, type ArcadeGame, type ArcadeInputEvent } from "./engine";
import { stdEach, stdLine, stdPart, stdScore, stdSpeed, stdSum, type StdPart, type StdSpec } from "./arcadeStandard";
import { bandCurve, type BandParts } from "./scoreBands";
import { hashInts } from "./cards/cards";
import { icos, isin, isqrt } from "./trig";

export const PUCKRUSH_REV = 1;
/** puckRev 2: goals, accuracy by progress and speed (the agreed gameplay decisions). */
export const PUCKRUSH_REV_AGREED = 2;
export const PUCKRUSH_REV_DEALT = PUCKRUSH_REV_AGREED;
/** A stored revision as the sim reads it (anything past 2 plays as 2). */
export const puckRevOf = (rev?: number | null): number => ((rev ?? 1) >= PUCKRUSH_REV_AGREED ? PUCKRUSH_REV_AGREED : PUCKRUSH_REV);
export const PR_RUN_TICKS = 60 * 60;
export const PR_INPUT_SHOT = 1;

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

/** What serve `serve` carries at a level on puckRev 2. */
export function prCourseAt(level: PrLevel, serve: number): PrCourse {
  const course = PR2_TRIAL[level].course;
  return course[serve % course.length]!;
}

/** The deal for a seed and level: everything from the seed, the first `target` serves proved. */
export function prDeal(seed: number, level: PrLevel, rev: number = PUCKRUSH_REV): PrDeal {
  const v2 = puckRevOf(rev) >= PUCKRUSH_REV_AGREED;
  const key = `${seed >>> 0}:${level}${v2 ? ":2" : ""}`;
  const hit = dealCache.get(key);
  if (hit) return hit;
  const own = PR2_TRIAL[level];
  const rules: PrLevelRules = v2 ? { ...PR_LEVELS[level], target: own.target, pillars: own.pillars, bar: own.bar } : PR_LEVELS[level];
  let rng = hashInts([seed >>> 0, 0x5075636b, PR_LEVEL_ORDER.indexOf(level), ...(v2 ? [2] : [])]) | 0;
  const draw = (n: number) => {
    const r = rngBelow(rng, n);
    rng = r.state;
    return r.value;
  };
  // The keeper's pace: up to a tenth either way, its delay ±1 tick.
  const keeperSpeed = rules.keeperSpeed + trunc((rules.keeperSpeed * (draw(21) - 10)) / 100);
  const delay = rules.delay + draw(3) - 1;
  const barPeriod = rules.bar ? 140 + 2 * draw(31) : 0;
  const base: PrDeal = { level, rules, keeperSpeed, delay, barPeriod, spots: [], proof: [] };
  const course = (name: PrCourse): PrDeal => ({ ...base, rules: { ...rules, pillars: name === "open" || name === "bar" ? [] : rules.pillars, bar: name === "open" || name === "pillar" ? null : rules.bar } });
  const spots: [number, number][] = [];
  const proof: PrShot[] = [];
  for (let i = 0; i < PR_SERVES; i++) {
    for (let tries = 0; ; tries++) {
      const sx = u(-0.6) + draw(u(1.2) + 1);
      const sy = u(-1.0) + draw(u(0.4) + 1);
      if (i >= rules.target) {
        spots.push([sx, sy]);
        break;
      }
      const shot = v2
        ? prAnyGoal(course(prCourseAt(level, i)), sx, sy, PR2_ORACLE_WAIT, PR2_PROOF_MAX_TICKS)
        : prBestShot(base, sx, sy, PR_ORACLE_WAIT, PR_PROOF_MAX_TICKS);
      if (shot) {
        spots.push([sx, sy]);
        proof.push(shot);
        break;
      }
      if (tries > 200) throw new Error("puckrush: no provable serve");
    }
  }
  const deal: PrDeal = {
    ...base, spots, proof,
    ...(v2 ? { courses: Object.fromEntries([...new Set(own.course)].map((n) => [n, { ...course(n), spots, proof }])) } : {}),
  };
  if (dealCache.size > 64) dealCache.clear();
  dealCache.set(key, deal);
  return deal;
}

/* ================================ The sim ================================ */

export function prInit(seed: number, level: PrLevel = "normal", rev: number = PUCKRUSH_REV): PrState {
  const deal = prDeal(seed, level, rev);
  const [sx] = deal.spots[0]!;
  return {
    tick: 0, rev: puckRevOf(rev), seed: seed >>> 0, lv: PR_LEVEL_ORDER.indexOf(level), phase: PR_SERVE, phaseTick: 0, serve: 0, readyTick: 0,
    x: sx, y: PR_SPOT_START_Y, vx: 0, vy: 0, spin: 0, touched: 0, rails: 0, shotTick: 0, kx: 0, ktx: 0, kdir: 0, reads: [], crossed: 0, wrong: 0,
    goals: 0, beats: 0, shots: 0, saves: 0, out: PR_OUT_NONE, outTick: 0, log: [], acted: 0, rejects: 0, ended: 0, endTick: 0, std: 1,
    ...(puckRevOf(rev) >= PUCKRUSH_REV_AGREED ? { openTick: -1 } : {}),
  };
}

export function prLevelAt(s: Pick<PrState, "lv">): PrLevel {
  return PR_LEVEL_ORDER[s.lv] ?? "normal";
}

/** The deal a state plays: on puckRev 2 with its serve's own obstacles in `rules`. */
export function prDealOf(s: Pick<PrState, "seed" | "lv" | "rev" | "serve">): PrDeal {
  const deal = prDeal(s.seed, prLevelAt(s), s.rev);
  return deal.courses?.[prCourseAt(prLevelAt(s), s.serve)] ?? deal;
}

/** Whether the sim takes a shot now: the puck at rest in your half, or coming back down it. */
export function prCanShoot(s: PrState): boolean {
  if (s.ended) return false;
  if (s.phase === PR_READY) return true;
  return s.phase === PR_LIVE && s.y < PR_MID && s.vy <= 0;
}

function serveNext(s: PrState, deal: PrDeal): PrState {
  const serve = Math.min(s.serve + 1, deal.spots.length - 1);
  const [sx] = deal.spots[serve]!;
  return { ...s, phase: PR_SERVE, phaseTick: s.tick, serve, x: sx, y: PR_SPOT_START_Y, vx: 0, vy: 0, spin: 0, touched: 0, rails: 0, crossed: 0, wrong: 0, ktx: 0 };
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

export function prStep(state: PrState, input: ArcadeInputEvent | null): PrState {
  if (state.ended) return state;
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
    { key: "core", label: "Goals", max: PR2_GOALS_MAX, item: "goal", how: "a straight line over the goals, all of it at the level's target" },
    { key: "accuracy", label: "Accuracy", max: PR2_ACC_MAX, how: "the share of your shots that scored, times the share of the target reached" },
    { key: "speed", label: "Speed", max: PR2_SPEED_MAX, how: `reach the target fast: all of it within ${PR2_PAR_PER_GOAL / 60} s a goal, none at the buzzer` },
  ],
};

export function prTarget(s: Pick<PrState, "lv" | "rev">): number {
  return s.rev >= PUCKRUSH_REV_AGREED ? PR2_TRIAL[prLevelAt(s)].target : PR_LEVELS[prLevelAt(s)].target;
}

export function puckRushStdParts(state: PrState): StdPart[] | null {
  if (!state || !state.std) return null;
  const target = prTarget(state);
  const won = state.ended === 1;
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

export const PR_BAND_CURVE = bandCurve([0, 1], [0, PR2_GOALS_MAX]);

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
  return { tick: s.tick, goals: s.goals, ended: s.ended, checksum: hashInts(flat) };
}

const INPUT_RANGES = [inputRange(PR_INPUT_SHOT, [-PR_VMAX * 2, PR_VMAX * 2], [-PR_VMAX * 2, PR_VMAX * 2], [-PR_SPIN_STEPS, PR_SPIN_STEPS])];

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
      inputRanges: INPUT_RANGES,
    };
    games.set(key, g);
  }
  return g;
}
export const puckRushGame = puckRushGameFor("normal");

/** The oracle's whole run for a deal: each proved shot PR_ORACLE_WAIT ticks after its serve is ready (an input log). */
export function prOracleEvents(seed: number, level: PrLevel, rev: number = PUCKRUSH_REV): ArcadeInputEvent[] {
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
