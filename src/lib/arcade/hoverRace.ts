/**
 * Hover, hoverRev 16 (the 22 Dec 2026 gameplay record, docs/gameplay/games/hover.md; rules and tables in
 * docs/arcade-standard/hover.md "hoverRev 16"): a flight race. Three red lights, a green, then a fixed distance of
 * barriers, gravity currents and forks to a finish line. Nothing ends a run early: time decides it. hoverRev 1 to 14
 * (hover.ts) are a separate sim, untouched: stored rounds replay there. (Number 15 is hover.ts's undealt prototype.)
 *
 * Flight: a tap is one kick up, no tap falls, exactly as before. A barrier can ask for a motion as the saucer crosses its
 * middle: rising, falling or level. The right one builds speed (a step, HR_STEPS at most) and a quarter of the energy
 * bar; the wrong one loses speed. A full bar stores one boost, at most one. The boost never lifts the saucer.
 *
 * A fork is two lanes: the wide one gives a step, the narrow one more, and one narrow lane holds a spare shield.
 * A current adds to or takes from gravity while the saucer is in it.
 *
 * Contact (a barrier, a fork's wall, the top or the bottom): a shield takes it and nothing slows. Without one the saucer
 * stalls, is set level in the opening it is at (or the next one), and goes on at base speed, safe for a moment. The
 * distance never moves in a stall, a contact voids the barrier's award, and the safe time is shorter than the gap
 * between barriers, so a crash never gains anything.
 *
 * The start: three lights a second apart, then green. The first tap within HR_GO_TICKS of green is a flying start (a
 * short acceleration); a tap on red forfeits it; a late or idle saucer starts normally, level for a second.
 *
 * Input (kind 10, ARCADE_INPUT_BUTTON, `a`): 1 a tap, 2 the boost. One event a tick.
 * Scoring (200 in all): the distance (0 to 149 unfinished, 150 at the line) and up to 50 for the time.
 * Units: 1/256 px. Integer maths only; `step` is pure.
 */
import type { Level } from "@/lib/levels/levels";
import { ARCADE_INPUT_BUTTON, clampInt, inputRange, rngBelow, type ArcadeGame, type ArcadeInputEvent } from "./engine";
import { stdPart, stdScore, type StdPart, type StdSpec } from "./arcadeStandard";
import { hashInts } from "./cards/cards";
import { HOVER_RACE_LEVELS } from "./retroLevels";
import { bandCurve } from "./scoreBands";

export const HOVER_REV_RACE = 16;
const FP = 256;

/* ================================ Trial values (Joe tunes these) ================================ */

/** A light a second, then green; the race itself. */
export const HR_LIGHTS = 3;
export const HR_LIGHT_TICKS = 60;
export const HR_RACE_TICKS = 90 * 60;
/** The flying start: the first tap this soon after green, and what it gives. */
export const HR_GO_TICKS = 18;
export const HR_LAUNCH_TICKS = 60;
export const HR_LAUNCH_SPEED = 384;
/** Base speed a tick, what a step adds, the most steps, what a wrong motion takes. */
export const HR_BASE_SPEED = 704;
export const HR_STEP_SPEED = 56;
export const HR_STEPS = 8;
export const HR_WRONG_STEPS = 2;
/** Steps a fork's lanes give: the wide one, the narrow one. */
export const HR_WIDE_STEPS = 1;
export const HR_NARROW_STEPS = 3;
/** Right motions that fill the energy bar; the stored boost's length and speed. */
export const HR_CHARGE_FULL = 4;
export const HR_BOOST_TICKS = 2 * 60;
export const HR_BOOST_SPEED = 384;
/** Rising and falling: at least this fast. (Level's tolerance is each level's own, `level` below.) */
export const HR_MOVE_VY = 256;
/** Contact: the stall, the level flight after it, the safe time after it, and a shield's. */
export const HR_STALL_TICKS = 45;
export const HR_HOLD_TICKS = 30;
export const HR_SAFE_TICKS = 45;
export const HR_SHIELD_SAFE_TICKS = 30;
/** An untapped saucer flies level this long after green. */
export const HR_START_HOLD_TICKS = 60;
/** The whole 50 for time at this many seconds or sooner, falling evenly to 0 at the 90. */
export const HR_FULL_TIME_S = 58;
/** The camera (display only): the zoom (the record compares 1.05 with 1.15) and the saucer's place across the screen (px). */
export const HR_ZOOM_PCT = 105;
export const HR_SHIP_SCREEN_X = 97;
/** The course: the clear opening, the spacing of each section, a fork's length, the sprint after the last barrier (px). */
export const HR_OPENING = 620;
export const HR_MOMENTUM_GATES = 12;
export const HR_MOMENTUM_GAP = 345;
export const HR_FORKS = 4;
export const HR_FORK_W = 240;
export const HR_FORK_GAP = 390;
export const HR_SLALOM_GATES = 10;
export const HR_SLALOM_GAP = 275;
export const HR_SPRINT_GATES = 2;
export const HR_SPRINT_GAP = 480;
export const HR_SPRINT_CLEAR = 760;

/** Each level's numbers are Trial too: retroLevels.ts, HOVER_RACE_LEVELS. */
export { HOVER_RACE_LEVELS };

/* ================================ World ================================ */

export const HR_WORLD_W = 390;
export const HR_WORLD_H = 727;
/** The flight's floor (px); the energy bar's strip lies under it. */
export const HR_FLOOR = 671;
export const HR_SHIP_X = 33_280;
export const HR_SHIP_R = 3_456;
export const HR_BAR_W = 40;
export const HR_GRAVITY = 90;
export const HR_KICK = -1_664;
export const HR_TERMINAL = 2_304;
export const HR_SHIELD_R = 2_560;
/** An opening stays this far from the top and the floor (px). */
const EDGE = 34;

export const HR_START_TICKS = HR_LIGHTS * HR_LIGHT_TICKS;
export const HR_RUN_TICKS = HR_START_TICKS + HR_RACE_TICKS;

export const HR_NONE = 0;
export const HR_RISE = 1;
export const HR_FALL = 2;
export const HR_LEVEL = 3;

export const HR_INPUT = ARCADE_INPUT_BUTTON;
export const HR_TAP = 1;
export const HR_BOOST = 2;

/** A barrier (one opening, and the motion it asks for) or a fork (two lanes with a wall between). Fixed-point. */
export interface HrItem {
  x: number;
  w: number;
  top: number;
  h: number;
  ask: number;
  /** A fork's lower lane; absent on a barrier. */
  top2?: number;
  h2?: number;
  /** Which lane is the narrow one (0 the upper, 1 the lower). */
  narrow?: number;
  /** A spare shield in the middle of the narrow lane. */
  shield?: 1;
}
export interface HrCurrent {
  x: number;
  w: number;
  /** Added to gravity: below 0 it lifts. */
  pull: number;
}
export interface HrCourse {
  items: HrItem[];
  currents: HrCurrent[];
  len: number;
}

export function hoverRaceLevelOf(level?: Level | null): Level {
  return level && level in HOVER_RACE_LEVELS ? level : "normal";
}

/* ================================ The deal ================================ */

/** The seed's course at a level: launch, momentum, currents and forks, slalom, sprint. */
export function hoverRaceCourse(seed: number, levelName: Level): HrCourse {
  const lv = HOVER_RACE_LEVELS[levelName];
  let rng = (seed ^ 0x40bec) | 0;
  const below = (n: number): number => {
    const r = rngBelow(rng, n);
    rng = r.state;
    return r.value;
  };
  const items: HrItem[] = [];
  const currents: HrCurrent[] = [];
  const lo = EDGE + (lv.gap >> 1);
  const hi = HR_FLOOR - EDGE - (lv.gap >> 1);
  let x = HR_OPENING + (HR_SHIP_X >> 8);
  let mid = HR_FLOOR >> 1;
  let last = [0, 0];
  /** A barrier whose opening lies the way its motion goes: higher for rising, lower for falling, much the same for level. */
  const bar = (want: number): void => {
    let ask = want;
    const room = 40 + (lv.swing >> 2);
    if (ask === HR_RISE && mid - lo < room) ask = HR_FALL;
    else if (ask === HR_FALL && hi - mid < room) ask = HR_RISE;
    const by = room + below(lv.swing - room + 1);
    const next = ask === HR_RISE ? mid - by : ask === HR_FALL ? mid + by : mid - 40 + below(81);
    mid = Math.max(lo, Math.min(hi, next));
    items.push({ x: x * FP, w: HR_BAR_W * FP, top: (mid - (lv.gap >> 1)) * FP, h: lv.gap * FP, ask });
    last = [last[1]!, ask];
  };
  /** The next motion: any, but never the same three times running. */
  const any = (): number => {
    const a = 1 + below(3);
    return a === last[0] && a === last[1] ? 1 + (a % 3) : a;
  };
  // Momentum: one of each motion first, so the course teaches them in order.
  for (let i = 0; i < HR_MOMENTUM_GATES; i++) {
    bar(i < 3 ? i + 1 : any());
    x += HR_MOMENTUM_GAP;
  }
  // Currents and forks: a barrier inside a current, a fork, a barrier.
  const shieldAt = 1 + below(HR_FORKS - 1);
  let lift = below(2);
  for (let i = 0; i < HR_FORKS; i++) {
    currents.push({ x: (x - 190) * FP, w: 420 * FP, pull: lift ? -lv.current : lv.current });
    lift = 1 - lift;
    bar(any());
    x += HR_FORK_GAP;
    const narrow = below(2);
    const upper = narrow === 0 ? lv.narrow : lv.gap;
    const lower = narrow === 0 ? lv.gap : lv.narrow;
    const spare = HR_FLOOR - 2 * EDGE - upper - lower - 60;
    const top = EDGE + below((spare >> 1) + 1);
    const top2 = HR_FLOOR - EDGE - lower - below((spare >> 1) + 1);
    items.push({
      x: x * FP, w: HR_FORK_W * FP, top: top * FP, h: upper * FP, top2: top2 * FP, h2: lower * FP, ask: HR_NONE, narrow,
      ...(i === shieldAt ? { shield: 1 as const } : {}),
    });
    mid = narrow === 0 ? top2 + (lower >> 1) : top + (upper >> 1);
    x += HR_FORK_W + HR_MOMENTUM_GAP;
    bar(any());
    x += HR_FORK_GAP;
  }
  // Slalom: up and down, with a level one now and then.
  let up = below(2);
  for (let i = 0; i < HR_SLALOM_GATES; i++) {
    bar(i % 4 === 3 ? HR_LEVEL : up ? HR_RISE : HR_FALL);
    up = last[1] === HR_RISE ? 0 : last[1] === HR_FALL ? 1 : up;
    x += HR_SLALOM_GAP;
  }
  x += HR_SPRINT_GAP - HR_SLALOM_GAP;
  for (let i = 0; i < HR_SPRINT_GATES; i++) {
    bar(any());
    if (i < HR_SPRINT_GATES - 1) x += HR_SPRINT_GAP;
  }
  return { items, currents, len: (x + HR_BAR_W + HR_SPRINT_CLEAR) * FP - HR_SHIP_X };
}

/* ================================ State ================================ */

export interface HoverRaceState {
  /** Marks this sim's states (the older revisions' sim never has it). */
  race16: 1;
  tick: number;
  y: number;
  vy: number;
  distance: number;
  /** Momentum steps, the energy bar (0 … HR_CHARGE_FULL − 1), a stored boost, the boost's ticks left. */
  steps: number;
  charge: number;
  stored: number;
  boost: number;
  /** The start: a tap on red, the first race tap made, the flying start's ticks left, whether it was won. */
  jumped: number;
  started: number;
  launch: number;
  flying: number;
  /** Level flight's ticks left (at the start, after a stall). */
  hold: number;
  /** The stall's ticks left; the safe time's; whether contact is off (until the safe time is up and nothing is touched). */
  stall: number;
  safe: number;
  ghost: number;
  shields: number;
  /** The next item to pass; whether this one was touched. */
  next: number;
  spoiled: number;
  right: number;
  wrong: number;
  /** Right motions in a row now, and the most of them. */
  run: number;
  best: number;
  narrows: number;
  boosts: number;
  used: number;
  wrecks: number;
  picked: number;
  /** 1 across the line, 2 out of time. */
  ended: number;
  acted: number;
  /** The last thing that happened, for sounds and labels: its kind and tick (display only; outside the checksum). */
  pop: number;
  popAt: number;
  course: HrCourse;
}
export const HR_POP_RIGHT = 1;
export const HR_POP_WRONG = 2;
export const HR_POP_STORED = 3;
export const HR_POP_BOOST = 4;
export const HR_POP_FLYING = 5;
export const HR_POP_NARROW = 6;
export const HR_POP_PICK = 7;
export const HR_POP_SHIELD = 8;
export const HR_POP_WRECK = 9;
export const HR_POP_FINISH = 10;

export function isHoverRace(state: unknown): state is HoverRaceState {
  return Boolean(state) && typeof state === "object" && (state as { race16?: unknown }).race16 === 1;
}

export function hoverRaceInit(seed: number, level: Level): HoverRaceState {
  return {
    race16: 1, tick: 0, y: (HR_FLOOR * FP) >> 1, vy: 0, distance: 0, steps: 0, charge: 0, stored: 0, boost: 0, jumped: 0, started: 0,
    launch: 0, flying: 0, hold: HR_START_HOLD_TICKS, stall: 0, safe: 0, ghost: 0, shields: HOVER_RACE_LEVELS[level].shields, next: 0, spoiled: 0,
    right: 0, wrong: 0, run: 0, best: 0, narrows: 0, boosts: 0, used: 0, wrecks: 0, picked: 0, ended: 0, acted: 0, pop: 0, popAt: 0,
    course: hoverRaceCourse(seed, level),
  };
}

/** The speed the saucer flies at now (1/256 px a tick). */
export function hoverRaceSpeed(s: HoverRaceState): number {
  return HR_BASE_SPEED + s.steps * HR_STEP_SPEED + (s.boost > 0 ? HR_BOOST_SPEED : 0) + (s.launch > 0 ? HR_LAUNCH_SPEED : 0);
}

/** The lane of a fork a height is nearer to: 0 the upper, 1 the lower. */
export function hrLane(item: HrItem, y: number): number {
  if (item.top2 === undefined) return 0;
  return y < (item.top + item.h + item.top2) >> 1 ? 0 : 1;
}
function openingOf(item: HrItem, y: number): [number, number] {
  return hrLane(item, y) === 1 ? [item.top2!, item.h2!] : [item.top, item.h];
}
/** Whether the saucer (its box, HR_SHIP_R each way) touches an item's solid parts. */
export function hrTouches(item: HrItem, distance: number, y: number): boolean {
  const left = item.x - distance;
  if (left >= HR_SHIP_X + HR_SHIP_R || left + item.w <= HR_SHIP_X - HR_SHIP_R) return false;
  const inside = (top: number, h: number) => y - HR_SHIP_R >= top && y + HR_SHIP_R <= top + h;
  return !(inside(item.top, item.h) || (item.top2 !== undefined && inside(item.top2, item.h2!)));
}
/** The current the saucer is in: what it adds to gravity. */
export function hrPull(course: HrCourse, distance: number): number {
  const at = distance + HR_SHIP_X;
  for (const c of course.currents) if (at >= c.x && at < c.x + c.w) return c.pull;
  return 0;
}
/** The motion a vertical speed is, at a level tolerance: does it answer `ask`? */
export function hrAnswers(ask: number, vy: number, tolerance: number): boolean {
  if (ask === HR_RISE) return vy <= -HR_MOVE_VY;
  if (ask === HR_FALL) return vy >= HR_MOVE_VY;
  if (ask === HR_LEVEL) return Math.abs(vy) <= tolerance;
  return true;
}
/** Where the spare shield of a fork is: the middle of its narrow lane. */
export function hrShieldAt(item: HrItem): { x: number; y: number } {
  return item.narrow === 1 ? { x: item.x + (item.w >> 1), y: item.top2! + (item.h2! >> 1) } : { x: item.x + (item.w >> 1), y: item.top + (item.h >> 1) };
}

function pop(s: HoverRaceState, kind: number): void {
  s.pop = kind;
  s.popAt = s.tick;
}

function gain(s: HoverRaceState, steps: number): void {
  s.steps = Math.min(HR_STEPS, s.steps + steps);
}

/** The saucer's centre has crossed the item's middle (a barrier) or left it (a fork). */
function judge(s: HoverRaceState, item: HrItem, tolerance: number): void {
  if (item.narrow !== undefined) {
    if (s.spoiled || s.ghost) return;
    const thin = hrLane(item, s.y) === item.narrow;
    gain(s, thin ? HR_NARROW_STEPS : HR_WIDE_STEPS);
    if (thin) {
      s.narrows += 1;
      pop(s, HR_POP_NARROW);
    }
    return;
  }
  if (s.spoiled || s.ghost || item.ask === HR_NONE) return;
  if (hrAnswers(item.ask, s.vy, tolerance)) {
    s.right += 1;
    s.run += 1;
    s.best = Math.max(s.best, s.run);
    gain(s, 1);
    pop(s, HR_POP_RIGHT);
    if (!s.stored) {
      s.charge += 1;
      if (s.charge >= HR_CHARGE_FULL) {
        s.charge = 0;
        s.stored = 1;
        pop(s, HR_POP_STORED);
      }
    }
  } else {
    s.wrong += 1;
    s.run = 0;
    s.steps = Math.max(0, s.steps - HR_WRONG_STEPS);
    pop(s, HR_POP_WRONG);
  }
}

function stepAt(state: HoverRaceState, input: ArcadeInputEvent | null, tolerance: number): HoverRaceState {
  if (state.ended) return state;
  const s: HoverRaceState = { ...state, tick: state.tick + 1 };
  const a = input && input.k === HR_INPUT ? input.a : 0;
  const tap = a === HR_TAP;
  if (tap || a === HR_BOOST) s.acted = 1;
  if (s.tick <= HR_START_TICKS) {
    if (tap) s.jumped = 1;
    return s;
  }
  if (tap && !s.started) {
    s.started = 1;
    if (!s.jumped && s.tick - HR_START_TICKS <= HR_GO_TICKS) {
      s.launch = HR_LAUNCH_TICKS;
      s.flying = 1;
      pop(s, HR_POP_FLYING);
    }
  }
  const { items } = s.course;
  if (s.stall > 0) {
    // It slides to the opening's middle over the stall, and is there when it goes on.
    const at = items[s.next];
    let aim = (HR_FLOOR * FP) >> 1;
    if (at) {
      const [top, h] = openingOf(at, s.y);
      aim = top + (h >> 1);
    }
    s.y += Math.trunc((aim - s.y) / s.stall);
    s.vy = 0;
    s.stall -= 1;
    if (s.stall === 0) {
      s.hold = HR_HOLD_TICKS;
      s.safe = HR_SAFE_TICKS;
      s.ghost = 1;
    }
  } else {
    if (a === HR_BOOST && s.stored) {
      s.stored = 0;
      s.boost = HR_BOOST_TICKS;
      s.boosts += 1;
      pop(s, HR_POP_BOOST);
    }
    if (tap) {
      s.hold = 0;
      s.vy = HR_KICK;
    } else if (s.hold > 0) {
      s.hold -= 1;
      s.vy = 0;
    } else s.vy = clampInt(s.vy + HR_GRAVITY + hrPull(s.course, s.distance), -HR_TERMINAL, HR_TERMINAL);
    s.y += s.vy;
    s.distance += hoverRaceSpeed(s);
    if (s.boost > 0) s.boost -= 1;
    if (s.launch > 0) s.launch -= 1;

    // Contact, one box against the walls, as they are after the move.
    const at = items[s.next];
    const wall = Boolean(at) && hrTouches(at!, s.distance, s.y);
    const prev = items[s.next - 1];
    const tail = Boolean(prev) && hrTouches(prev!, s.distance, s.y);
    const edge = s.y - HR_SHIP_R <= 0 || s.y + HR_SHIP_R >= HR_FLOOR * FP;
    const hit = wall || tail || edge;
    if (wall) {
      s.spoiled = 1;
      s.run = 0;
    }
    if (edge) {
      const up = s.y - HR_SHIP_R <= 0;
      s.y = up ? HR_SHIP_R + 1 : HR_FLOOR * FP - HR_SHIP_R - 1;
      s.vy = up ? 0 : HR_KICK;
    }
    if (s.ghost) {
      if (s.safe > 0) s.safe -= 1;
      if (s.safe === 0 && !hit) s.ghost = 0;
    } else if (hit) {
      s.ghost = 1;
      if (s.shields > 0) {
        s.shields -= 1;
        s.used += 1;
        s.safe = HR_SHIELD_SAFE_TICKS;
        pop(s, HR_POP_SHIELD);
      } else {
        s.wrecks += 1;
        s.stall = HR_STALL_TICKS;
        s.steps = 0;
        s.boost = 0;
        s.launch = 0;
        s.vy = 0;
        pop(s, HR_POP_WRECK);
      }
    }

    if (at?.shield && !s.picked && !s.ghost) {
      const p = hrShieldAt(at);
      const reach = HR_SHIP_R + HR_SHIELD_R;
      const dx = p.x - s.distance - HR_SHIP_X;
      const dy = p.y - s.y;
      if (Math.abs(dx) <= reach && dx * dx + dy * dy <= reach * reach) {
        s.picked = 1;
        s.shields += 1;
        pop(s, HR_POP_PICK);
      }
    }
    // Passing: a barrier at its middle, a fork as its walls end.
    const now = items[s.next];
    if (now && !s.stall && s.distance + HR_SHIP_X >= now.x + (now.narrow === undefined ? now.w >> 1 : now.w)) {
      judge(s, now, tolerance);
      s.next += 1;
      s.spoiled = 0;
    }
  }
  if (!s.stall && s.distance >= s.course.len) {
    s.ended = 1;
    pop(s, HR_POP_FINISH);
  } else if (s.tick >= HR_RUN_TICKS) s.ended = 2;
  return s;
}

/* ================================ Scoring ================================ */

/** Race ticks flown so far (0 on the lights). */
export function hoverRaceTicks(s: HoverRaceState): number {
  return Math.max(0, s.tick - HR_START_TICKS);
}

export const HR_CORE_MAX = 150;
export const HR_SPEED_MAX = 50;
export const HOVER_RACE_STD_SPEC: StdSpec = {
  field: "hoverRev",
  rev: HOVER_REV_RACE,
  parts: [
    { key: "core", label: "Distance", max: HR_CORE_MAX, of: 100, item: "per cent of the course", items: "per cent of the course", how: "150 for crossing the finish line; short of it, up to 149 for the share of the course you flew" },
    { key: "speed", label: "Speed", max: HR_SPEED_MAX, of: HR_SPEED_MAX, item: "point", items: "points", how: `a finish by ${HR_FULL_TIME_S} s pays it all, falling evenly to 0 at 90 s` },
  ],
};
/** The core's line on the share of the course, for the help's bands. */
export const HR_V16_BAND_CURVE = bandCurve([0, 100], [0, HR_CORE_MAX]);

export function hoverRaceStdParts(state: HoverRaceState): StdPart[] | null {
  if (!isHoverRace(state)) return null;
  const done = state.ended === 1;
  const flown = Math.min(state.distance, state.course.len);
  const core = done ? HR_CORE_MAX : Math.min(HR_CORE_MAX - 1, Math.floor((HR_CORE_MAX * flown) / state.course.len));
  const slack = HR_RACE_TICKS - hoverRaceTicks(state);
  const speed = done ? Math.min(HR_SPEED_MAX, Math.floor((HR_SPEED_MAX * slack) / (HR_RACE_TICKS - HR_FULL_TIME_S * 60))) : 0;
  return [
    stdPart(HOVER_RACE_STD_SPEC, "core", core, done ? "across the line" : `${Math.floor((100 * flown) / state.course.len)}% of the course`),
    stdPart(HOVER_RACE_STD_SPEC, "speed", speed, done ? `finished in ${(hoverRaceTicks(state) / 60).toFixed(1)} s` : "no finish"),
  ];
}

export function hoverRaceScore(state: HoverRaceState): number {
  return stdScore(hoverRaceStdParts(state) ?? [], Boolean(state.acted));
}

/* ============================== Checkpoints ============================== */

export const HR_CHECKPOINT_INTERVAL = 300;
export const HR_CHECKPOINT_KEYS = ["tick", "y", "distance", "checksum"] as const;
export interface HoverRaceCheckpoint {
  tick: number;
  y: number;
  distance: number;
  checksum: number;
}
export function hoverRaceChecksum(s: HoverRaceState): number {
  return hashInts([
    s.tick, s.y, s.vy, s.distance, s.steps, s.charge, s.stored, s.boost, s.jumped, s.started, s.launch, s.flying, s.hold, s.stall, s.safe,
    s.ghost, s.shields, s.next, s.spoiled, s.right, s.wrong, s.run, s.best, s.narrows, s.boosts, s.used, s.wrecks, s.picked, s.ended, s.acted, s.course.len,
  ]);
}
export function hoverRaceCheckpoint(s: HoverRaceState): HoverRaceCheckpoint {
  return { tick: s.tick, y: s.y, distance: s.distance, checksum: hoverRaceChecksum(s) };
}

/* ================================ Game ================================ */

export const HR_INPUT_RANGES = [inputRange(HR_INPUT, [HR_TAP, HR_BOOST])] as const;
const games = new Map<Level, ArcadeGame<HoverRaceState, ArcadeInputEvent | null>>();

/** Hover hoverRev 16 at a level (Normal when absent). */
export function hoverRaceGameFor(levelName?: Level | null): ArcadeGame<HoverRaceState, ArcadeInputEvent | null> {
  const level = hoverRaceLevelOf(levelName);
  let g = games.get(level);
  if (!g) {
    const tolerance = HOVER_RACE_LEVELS[level].level;
    g = {
      key: "hover",
      runTicks: HR_RUN_TICKS,
      init: (seed: number) => hoverRaceInit(seed, level),
      step: (s, input) => stepAt(s, input, tolerance),
      isOver: (s) => s.ended !== 0,
      score: hoverRaceScore,
      draw: () => {},
      inputRanges: HR_INPUT_RANGES,
    };
    games.set(level, g);
  }
  return g;
}
