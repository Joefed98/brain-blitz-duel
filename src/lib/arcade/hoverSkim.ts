/**
 * Hover, hoverRev 17 (31 Dec 2026, the race Joe agreed; docs/build-dec-2026/races-final-dec31.md, rules and tables in
 * docs/arcade-standard/hover.md "hoverRev 17"): a saucer with an engine under each side, one a thumb, over a course of ledges,
 * tunnels, gates and forks. Its own sim: hoverRev 16 (hoverRace.ts) and 1 to 14 (hover.ts) are untouched and replay there.
 *
 * Flight: both engines lift, and bring the ship level when it is within HK_FREE of level. One alone lifts and tips the ship away
 * from itself, right over if it is held. Upside down, both drive it down. Neither: it falls, turning as it was. Engines take a few
 * ticks to spool, so the ship has weight. It always flies on; low down it runs quicker than high up.
 *
 * Momentum is speed above the base that fades all the time, so it has to be fed:
 *  - a roll (right over and round) is a surge as it comes round;
 *  - a skip: touch a lit face belly first, flat and at a shallow angle, and the ship is thrown off it with more speed. Every touch
 *    is thrown at least HK_KICK, so contacts are always separate, and tips the nose on, so it must be set flat again before the
 *    next one: a short press in every hop, then let it fall. Too long a press floats off the beat, too short lands on the nose;
 *  - a power skip: a touch out of a dive driven upside down.
 * Each one within HK_CHAIN_TICKS of the last is worth more. A scrape (a little too steep, or a corner) loses part of it and the
 * chain. A crash loses all speed and holds the ship half a second, longer each time up to a second and a half.
 *
 * Input (kind 10, ARCADE_INPUT_BUTTON, `a`): the engines held from this tick on: 0 none, 1 left, 2 right, 3 both.
 * Scoring (200 in all): 150 at the line (0 to 149 for the distance short of it) and up to 50 for the time against the deal's own
 * proved best run (`best`, seconds, dealt with the round).
 * Units: places 1/256 px, speeds 1/65536 px a tick, angles 65536 a turn (clockwise, nose down), turning 1/256 of that a tick.
 * Integer maths only; `step` is pure.
 */
import type { Level } from "@/lib/levels/levels";
import { ARCADE_INPUT_BUTTON, inputRange, type ArcadeGame, type ArcadeInputEvent } from "./engine";
import { stdPart, stdScore, type StdPart, type StdSpec } from "./arcadeStandard";
import { hashInts } from "./cards/cards";
import { HK_COURSE_START, HK_HIGH, hoverSkimCourse, type HkCourse, type HkSolid } from "./hoverSkimCourse";
import { HOVER_SKIM_LEVELS, HOVER_SKIM_LEVELS_V18, type HoverSkimLevel } from "./retroLevels";
import { bandCurve } from "./scoreBands";
import { icos, isin } from "./trig";

export const HOVER_REV_SKIM = 17;
/** hoverRev 18 (2 Jan 2027): the same race on levels that really differ. Only the level table, the courses and the time's line are new. */
export const HOVER_REV_LEVELS = 18;
export { HOVER_SKIM_LEVELS, HOVER_SKIM_LEVELS_V18 };
/** The stamps this sim plays. */
export const isHoverSkimRev = (rev: number | null | undefined): boolean => rev === HOVER_REV_SKIM || rev === HOVER_REV_LEVELS;
export const hoverSkimTable = (rev: number): Readonly<Record<Level, HoverSkimLevel>> => (rev >= HOVER_REV_LEVELS ? HOVER_SKIM_LEVELS_V18 : HOVER_SKIM_LEVELS);

/** px a second to this sim's speed; px a second² to its change a tick; radians a second (and a second²) to turning. */
const V = (v: number): number => Math.round((v * 65_536) / 60);
const A = (a: number): number => Math.round((a * 65_536) / 3_600);
const W = (r: number): number => Math.round((r * 65_536 * 256) / (6.283185 * 60));
const T = (r: number): number => Math.round((r * 65_536 * 256) / (6.283185 * 3_600));
const RAD = (r: number): number => Math.round((r * 65_536) / 6.283185);

/* ================================ Trial values (Joe tunes these) ================================ */

export const HK_LIGHTS = 3;
export const HK_LIGHT_TICKS = 60;
export const HK_RACE_TICKS = 90 * 60;
/** The flying start: both engines on this soon after green (not before), and the momentum it gives. */
export const HK_GO_TICKS = 18;
export const HK_LAUNCH = V(40);
/** An untouched ship flies level this long after green. */
export const HK_START_HOLD_TICKS = 60;
/** The engines: how fast one comes on and goes off (of 256 a tick), their lift together, gravity. */
export const HK_SPOOL_UP = 64;
export const HK_SPOOL_DOWN = 48;
export const HK_LIFT = A(1_800);
export const HK_GRAVITY = A(720);
/** Past these it is slowed, never stopped dead: rising, falling, driven down. */
export const HK_RISE = V(330);
export const HK_FALL = V(430);
export const HK_DRIVE = V(650);
/** Turning: one engine's twist, the most it turns, and the angle within which both bring it level. */
export const HK_TWIST = T(20);
export const HK_SPIN_MAX = W(11);
export const HK_FREE = RAD(1.45);
/** Past HK_FREE it is going over: one engine whips it round this much harder (of 256), and it hangs, gravity this much of itself (of 256). */
export const HK_WHIP = 420;
export const HK_HANG = 150;
/** Pace: the share quicker at the floor and slower at the top (of 1000), what leaning with the engines on adds, how soon it answers (ticks). */
export const HK_LOW = 160;
export const HK_LEAN = V(34);
export const HK_ANSWER = 51;
/** Rubbing along the very top takes this share of its pace each tick (one in so many). */
export const HK_DRAG = 40;
/** Momentum: what fades each tick (of 10,000), the most there is. */
export const HK_FADE = 26;
export const HK_GAIN_MAX = V(190);
/** What a skip and a roll give, by their place in the chain, and what a power skip adds. */
export const HK_SKIP_GAIN: readonly number[] = [12, 14, 17, 20, 24].map(V);
export const HK_ROLL_GAIN: readonly number[] = [50, 56, 62, 68, 74].map(V);
export const HK_POWER_GAIN = V(32);
export const HK_CHAIN_TICKS = 110;
/** A roll counts as it comes to within this of level again. */
export const HK_ROLL_AT = 65_536 - RAD(0.7);
/** The skip: flat to within this, shallower than this share of the pace (of 1000), and harder than a brush. */
export const HK_FLAT = RAD(0.5);
export const HK_SHALLOW = 1_700;
export const HK_BRUSH = V(50);
/** How it is thrown: at least this fast, or this share of how it came in (of 1000); and how far it tips the nose. */
export const HK_KICK = V(245);
export const HK_BOUNCE = 560;
export const HK_TIP = W(1.2);
/** A dive this fast makes the next touch a power skip. */
export const HK_DIVE = V(500);
/** The scrape: as far over as this, as steep as this (of 1000); what it leaves of the momentum and of the pace (of 1000). */
export const HK_ROUGH = RAD(1.4);
export const HK_STEEP = 2_500;
export const HK_SCRAPE_KEEPS = 450;
export const HK_SCRAPE_PACE = 860;
/** A crash's hold, by how many there have been; the pace it goes on at (of the base, of 1000); the safe time after. */
export const HK_HOLD: readonly number[] = [30, 45, 60, 75, 90];
export const HK_AGAIN = 350;
export const HK_SAFE_TICKS = 54;
/** A block longer than this (px) is a wall: a ship that can't be hurt goes through a shorter one and never through a wall. */
export const HK_LONG = 120;
/** How far a ship that can't be hurt slides along a wall's face in a tick (1/256 px): under its fastest fall (hoverRev 18). */
export const HK_SLIDE = 7 * 256;
/** The most a ship that can't be hurt moves up or down in a tick (1/256 px): a little over its fastest dive (hoverRev 18). */
export const HK_STEP = 12 * 256;

/* ================================ World ================================ */

const FP = 256;
export const HK_SHIP_R = 12 * FP;
export { HK_HIGH };
/** Where the ship waits for the lights (1/256 px). */
export const HK_COURSE_START_X = HK_COURSE_START * FP;
/** What a phone shows ahead of the ship at the least (px); every phone shows the same (hoverSkim.renderer.ts). */
export const HK_AHEAD = 384;
/** The arena's shape (the play area of a 390 × 844 phone); the renderer fills whatever slot it is given. */
export const HK_WORLD_W = 390;
export const HK_WORLD_H = 760;

export const HK_START_TICKS = HK_LIGHTS * HK_LIGHT_TICKS;
export const HK_RUN_TICKS = HK_START_TICKS + HK_RACE_TICKS;

export const HK_INPUT = ARCADE_INPUT_BUTTON;
export const HK_LEFT = 1;
export const HK_RIGHT = 2;
export const HK_BOTH = 3;

export const HK_POP_SKIP = 1;
export const HK_POP_POWER = 2;
export const HK_POP_ROLL = 3;
export const HK_POP_SCRAPE = 4;
export const HK_POP_CRASH = 5;
export const HK_POP_FLYING = 6;
export const HK_POP_BRUSH = 7;
export const HK_POP_FINISH = 8;

export interface HoverSkimState {
  /** Marks this sim's states. */
  skim17: 1;
  rev: number;
  tick: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** The angle, unwound: a whole roll takes it a turn on, then it is wound back one. */
  a: number;
  w: number;
  /** The engines held, and how far each has spooled (0 to 256). */
  act: number;
  left: number;
  right: number;
  gain: number;
  chain: number;
  chainAt: number;
  /** The fastest it has just been driven down. */
  dive: number;
  /** Level flight's ticks left at the start. */
  level: number;
  hold: number;
  safe: number;
  skips: number;
  powers: number;
  rolls: number;
  scrapes: number;
  crashes: number;
  bestChain: number;
  /** The most momentum it has had. */
  top: number;
  flying: number;
  ended: number;
  acted: number;
  /** The last thing that happened: its kind, tick and place, and which way the face looked (display only; outside the checksum). */
  pop: number;
  popAt: number;
  popX: number;
  popY: number;
  popSide: number;
  /** The base speed, and the deal's proved best run (seconds). */
  base: number;
  best: number;
  /** The finish that pays all of the time part (seconds): the best run itself on hoverRev 17. */
  full: number;
  course: HkCourse;
}

export function isHoverSkim(state: unknown): state is HoverSkimState {
  return Boolean(state) && typeof state === "object" && (state as { skim17?: unknown }).skim17 === 1;
}
export function hoverSkimLevelOf(level?: Level | null): Level {
  return level && level in HOVER_SKIM_LEVELS ? level : "normal";
}

const courses = new Map<string, HkCourse>();
/** A seed's course at a level (the last few are kept: a replay, a reveal and a picture ask for the same one). */
export function hoverSkimCourseOf(seed: number, level: Level, rev: number = HOVER_REV_SKIM): HkCourse {
  const key = `${rev}:${level}:${seed}`;
  let c = courses.get(key);
  if (!c) {
    c = hoverSkimCourse(seed, hoverSkimTable(rev)[level]);
    if (courses.size > 7) courses.delete(courses.keys().next().value!);
    courses.set(key, c);
  }
  return c;
}

export function hoverSkimInit(seed: number, level: Level, best: number, rev: number = HOVER_REV_SKIM): HoverSkimState {
  const course = hoverSkimCourseOf(seed, level, rev);
  return {
    skim17: 1, rev, tick: 0, x: HK_COURSE_START * FP, y: 430 * FP, vx: 0, vy: 0, a: 0, w: 0, act: 0, left: 0, right: 0, gain: 0, chain: 0, chainAt: -9_999, dive: 0,
    level: HK_START_HOLD_TICKS, hold: 0, safe: 0, skips: 0, powers: 0, rolls: 0, scrapes: 0, crashes: 0, bestChain: 0, top: 0, flying: 0, ended: 0, acted: 0,
    pop: 0, popAt: -9_999, popX: 0, popY: 0, popSide: 1, base: V(hoverSkimTable(rev)[level].base), best, full: best + (hoverSkimTable(rev)[level].grace ?? 0), course,
  };
}

/** An angle brought to within half a turn of level. */
export function hkWrap(a: number): number {
  return ((a + 32_768) & 65_535) - 32_768;
}
/** The pace the ship settles to at a height, without momentum or lean. */
export function hkPace(base: number, y: number): number {
  return base + Math.trunc((base * HK_LOW * (2 * y - HK_HIGH * FP)) / (1_000 * HK_HIGH * FP));
}

function pop(s: HoverSkimState, kind: number, side = 1): void {
  s.pop = kind;
  s.popAt = s.tick;
  s.popX = s.x;
  s.popY = s.y;
  s.popSide = side;
}
/** Momentum given: the pace jumps with it, so it is felt at once. */
function give(s: HoverSkimState, by: number): void {
  const was = s.gain;
  s.gain = Math.min(HK_GAIN_MAX, s.gain + by);
  s.vx += s.gain - was;
  s.top = Math.max(s.top, s.gain);
}
/** The next link of the chain: its place, 0 to 4. */
function link(s: HoverSkimState): number {
  s.chain = s.tick - s.chainAt <= HK_CHAIN_TICKS ? s.chain + 1 : 1;
  s.chainAt = s.tick;
  s.bestChain = Math.max(s.bestChain, s.chain);
  return Math.min(5, s.chain) - 1;
}
function scrape(s: HoverSkimState, side: number): void {
  s.scrapes += 1;
  s.gain = Math.trunc((s.gain * HK_SCRAPE_KEEPS) / 1_000);
  s.vx = Math.trunc((s.vx * HK_SCRAPE_PACE) / 1_000);
  s.chain = 0;
  s.chainAt = -9_999;
  s.dive = 0;
  pop(s, HK_POP_SCRAPE, side);
}
/** The most a held ship is carried in a tick (1/256 px): a glide back into clear air, never a jump. */
const HK_CARRY = 18 * 256;
function crash(s: HoverSkimState): void {
  s.hold = HK_HOLD[Math.min(HK_HOLD.length - 1, s.crashes)]!;
  s.crashes += 1;
  s.gain = 0;
  s.chain = 0;
  s.chainAt = -9_999;
  s.dive = 0;
  s.vx = 0;
  s.vy = 0;
  pop(s, HK_POP_CRASH);
}

/** The solids that could touch something at `x` (1/256 px), in the course's order. */
export function hkNear(c: HkCourse, x: number): readonly HkSolid[] {
  return c.bins[Math.max(0, Math.min(c.bins.length - 1, x >> 15))]!;
}
/**
 * Where a ship held at (x, y) is carried to: the nearest clear air at the next stretch of course, well inside it. `round` (hoverRev 18):
 * the nearest it can reach without going through the wall it is over or under, if there is any.
 */
export function hkClear(c: HkCourse, x: number, y: number, round = false): number {
  const at = x >> 8;
  const shut: [number, number][] = [];
  for (let b = (at - 24) >> 7; b <= (at + 72) >> 7; b++) {
    for (const q of c.bins[Math.max(0, Math.min(c.bins.length - 1, b))]!) if (q.x < at + 72 && q.x + q.w > at - 24) shut.push([q.y, q.y + q.h]);
  }
  shut.sort((p, q) => p[0] - q[0]);
  let best = HK_HIGH >> 1;
  let far = Infinity;
  let from = 0;
  const me = y >> 8;
  let roof = 0;
  let floor = HK_HIGH;
  if (round) {
    for (const q of hkNear(c, x)) {
      if (q.w <= HK_LONG || q.x >= at + 10 || q.x + q.w <= at - 10) continue;
      if (q.y + (q.h >> 1) < me) roof = Math.max(roof, q.y + q.h);
      else floor = Math.min(floor, q.y);
    }
  }
  const air = (a: number, b: number) => {
    if (b - a < 60) return;
    const pad = Math.min(90, (b - a) >> 1);
    const to = Math.max(a + pad, Math.min(b - pad, me));
    if (to < roof || to > floor) return;
    if (Math.abs(to - me) < far) {
      far = Math.abs(to - me);
      best = to;
    }
  };
  for (const [a, b] of shut) {
    if (a > from) air(from, a);
    from = Math.max(from, b);
  }
  if (from < HK_HIGH) air(from, HK_HIGH);
  return round && far === Infinity ? hkClear(c, x, y) : best * FP;
}

/** One tick, on the state itself (`step` hands it a copy). `act`: the engines held. */
export function hoverSkimAdvance(s: HoverSkimState, act: number): void {
  if (s.ended) return;
  s.tick += 1;
  const was = s.act;
  s.act = act;
  if (act) s.acted = 1;
  const spool = (v: number, on: boolean) => (on ? Math.min(256, v + HK_SPOOL_UP) : Math.max(0, v - HK_SPOOL_DOWN));
  s.left = spool(s.left, (act & HK_LEFT) !== 0);
  s.right = spool(s.right, (act & HK_RIGHT) !== 0);
  if (s.tick <= HK_START_TICKS) return;
  if (s.tick === HK_START_TICKS + 1) s.vx = Math.trunc((s.base * 6) / 10);
  if (!s.flying && act === HK_BOTH && was !== HK_BOTH && s.tick - HK_START_TICKS <= HK_GO_TICKS) {
    s.flying = 1;
    give(s, HK_LAUNCH);
    pop(s, HK_POP_FLYING);
  }

  if (s.hold > 0) {
    // Held: it is righted and carried into clear air, and is there when it goes on.
    s.a = Math.trunc((hkWrap(s.a) * 9) / 10);
    s.w = 0;
    const way = hkClear(s.course, s.x, s.y, s.rev >= HOVER_REV_LEVELS) - s.y;
    const most = s.rev >= HOVER_REV_LEVELS ? HK_CARRY : Math.max(HK_CARRY, Math.ceil(Math.abs(way) / s.hold));
    s.y += Math.max(-most, Math.min(most, Math.trunc(way / Math.max(1, Math.min(8, s.hold)))));
    s.hold -= 1;
    if (s.hold === 0) {
      s.safe = HK_SAFE_TICKS;
      s.vx = Math.trunc((s.base * HK_AGAIN) / 1_000);
    }
    finish(s);
    return;
  }
  if (s.safe > 0) s.safe -= 1;

  // Turning.
  const both = Math.min(s.left, s.right);
  const lean = hkWrap(s.a);
  const over = lean > HK_FREE || lean < -HK_FREE;
  s.w += Math.trunc((Math.trunc(((s.left - s.right) * HK_TWIST) / 256) * (over ? HK_WHIP : 256)) / 256);
  if (both > 0 && !over) s.w -= Math.trunc((Math.trunc((lean * 569) / 100) + Math.trunc(s.w / 4)) * both / 256);
  else if (both > 0) s.w -= Math.trunc((s.w * both) / 2_560);
  else s.w -= Math.trunc(s.w / (act ? 67 : 37));
  s.w = Math.max(-HK_SPIN_MAX, Math.min(HK_SPIN_MAX, s.w));
  s.a += s.w >> 8;
  if (s.a >= HK_ROLL_AT || s.a <= -HK_ROLL_AT) {
    s.a += s.a > 0 ? -65_536 : 65_536;
    s.rolls += 1;
    give(s, HK_ROLL_GAIN[link(s)]!);
    pop(s, HK_POP_ROLL);
  }

  // Rising and falling.
  const push = s.left + s.right;
  const cos = icos(s.a);
  if (act) s.level = 0;
  if (s.level > 0) {
    s.level -= 1;
    s.vy = 0;
  } else {
    s.vy += (over && act !== HK_BOTH ? Math.trunc((HK_GRAVITY * HK_HANG) / 256) : HK_GRAVITY) - Math.trunc((((HK_LIFT * push) / 512) * cos) / 16_384);
    const most = push > 128 && cos < -4_900 ? HK_DRIVE : HK_FALL;
    if (s.vy > most) s.vy -= Math.trunc((s.vy - most) / 6);
    else if (s.vy < -HK_RISE) s.vy -= Math.trunc((s.vy + HK_RISE) / 6);
  }
  s.dive = Math.max(s.vy, s.dive - V(6));

  // Pace.
  s.gain -= Math.trunc((s.gain * HK_FADE) / 10_000);
  const want = hkPace(s.base, s.y) + s.gain + Math.trunc((HK_LEAN * push * isin(s.a)) / (512 * 16_384));
  s.vx += Math.trunc((want - s.vx) / HK_ANSWER);
  const px = s.x;
  const py = s.y;
  s.x += s.vx >> 8;
  s.y += s.vy >> 8;

  // Contact.
  if (s.y < HK_SHIP_R) {
    // Pressed against the very top it drags, and what momentum it had goes.
    s.y = HK_SHIP_R;
    s.vy = Math.max(0, s.vy);
    s.vx -= Math.trunc(s.vx / HK_DRAG);
    s.gain -= Math.trunc(s.gain / HK_DRAG);
  }
  if (s.y > HK_HIGH * FP - HK_SHIP_R) {
    s.y = HK_HIGH * FP - HK_SHIP_R;
    if (s.safe <= 0) crash(s);
    else s.vy = -HK_KICK;
  } else if (s.rev < HOVER_REV_LEVELS) touch(s);
  else if (s.safe <= 0 || !slide(s, px, py)) {
    const most = s.safe > 0 ? HK_STEP : HK_CARRY;
    touch(s);
    s.y = Math.max(py - most, Math.min(py + most, s.y));
  }
  finish(s);
}

function finish(s: HoverSkimState): void {
  if (s.x >= s.course.len * FP) {
    s.ended = 1;
    pop(s, HK_POP_FINISH);
  } else if (s.tick >= HK_RUN_TICKS) s.ended = 2;
}

/**
 * hoverRev 18: a ship that can't be hurt meets the face of a long wall. It stops there and is slid past the wall's end, a step a tick,
 * until it flies on. (hoverRev 17 put it past the end at once, a jump of up to 124 px; `touch` still does for its rounds.) True if it slid.
 */
function slide(s: HoverSkimState, px: number, py: number): boolean {
  for (const q of hkNear(s.course, s.x)) {
    if (q.w <= HK_LONG || !hkMeets(q, s.x, s.y)) continue;
    const l = q.x * FP;
    const t = q.y * FP;
    const b = t + q.h * FP;
    if (s.x > l - 9 * FP && (s.y < t + 5 * FP || s.y > b - 5 * FP)) continue;
    s.x = Math.min(s.x, Math.max(px, l - HK_SHIP_R));
    const way = hkClear(s.course, s.x, py, true) - py;
    s.y = py + Math.max(-HK_SLIDE, Math.min(HK_SLIDE, way));
    s.vy = 0;
    s.safe = Math.max(s.safe, 2);
    return true;
  }
  return false;
}
/** Whether a ship at (x, y) overlaps a block (1/256 px). */
function hkMeets(q: HkSolid, x: number, y: number): boolean {
  const dx = x - Math.max(q.x * FP, Math.min((q.x + q.w) * FP, x));
  const dy = y - Math.max(q.y * FP, Math.min((q.y + q.h) * FP, y));
  return dx * dx + dy * dy < HK_SHIP_R * HK_SHIP_R;
}

function touch(s: HoverSkimState): void {
  for (const q of hkNear(s.course, s.x)) {
    const l = q.x * FP;
    const t = q.y * FP;
    const r = l + q.w * FP;
    const b = t + q.h * FP;
    const dx = s.x - Math.max(l, Math.min(r, s.x));
    const dy = s.y - Math.max(t, Math.min(b, s.y));
    if (dx * dx + dy * dy >= HK_SHIP_R * HK_SHIP_R) continue;
    const onto = s.x > l - 9 * FP;
    const top = s.y < t + 5 * FP && onto;
    const under = !top && s.y > b - 5 * FP && onto;
    const out = top ? t - HK_SHIP_R : b + HK_SHIP_R;
    const n = top ? 1 : -1;
    if (s.safe > 0) {
      if (top || under) {
        // Set down softly and righted: the touch after a crash never counts, and never crashes again.
        s.y = out;
        s.vy = top ? Math.min(s.vy, -Math.trunc(HK_KICK / 2)) : Math.max(0, s.vy);
        s.a = Math.trunc(hkWrap(s.a) / 2);
        s.w = 0;
      } else if (q.w > HK_LONG) {
        // Never through a long wall: out by its nearer side.
        s.y = s.y - t < b - s.y ? t - HK_SHIP_R : b + HK_SHIP_R;
        s.vy = 0;
      } else s.safe = Math.max(s.safe, 2);
      return;
    }
    if (top || under) {
      const into = s.vy * n;
      s.y = out;
      if (into <= 0) return;
      // Belly first: how far its underside is from facing the surface.
      const off = Math.abs(top ? hkWrap(s.a) : hkWrap(s.a + 32_768));
      const pace = Math.max(V(120), s.vx);
      const lit = (q.lit & (top ? 1 : 2)) !== 0;
      if (lit && off <= HK_FLAT && into * 1_000 < pace * HK_SHALLOW) {
        const hard = into > HK_BRUSH;
        s.vy = -n * (hard ? Math.max(HK_KICK, Math.trunc((into * HK_BOUNCE) / 1_000)) : Math.trunc(HK_KICK / 2));
        s.w = Math.trunc(s.w / 4) + HK_TIP;
        if (!hard) pop(s, HK_POP_BRUSH, n);
        else {
          const power = s.dive >= HK_DIVE;
          s.skips += 1;
          if (power) s.powers += 1;
          give(s, HK_SKIP_GAIN[link(s)]! + (power ? HK_POWER_GAIN : 0));
          s.dive = 0;
          pop(s, power ? HK_POP_POWER : HK_POP_SKIP, n);
        }
        return;
      }
      if (lit && off <= HK_ROUGH && into * 1_000 < pace * HK_STEEP) {
        s.vy = -n * Math.trunc(HK_KICK / 2);
        s.a = Math.trunc((hkWrap(s.a) * 6) / 10);
        s.w = Math.trunc(s.w / 4);
        scrape(s, n);
        return;
      }
      // A soft knock on the dome from below is only a scrape.
      if (under && into < V(180)) {
        s.vy = Math.trunc(HK_KICK / 3);
        s.w = Math.trunc(s.w / 2);
        scrape(s, n);
        return;
      }
    } else if (dx < 0 && dy < 0 && s.y < t - 3 * FP) {
      // Its edge caught the near corner of a ledge from above: over it, scraped.
      s.y = t - HK_SHIP_R;
      s.vy = Math.min(s.vy, -Math.trunc(HK_KICK / 2));
      scrape(s, 1);
      return;
    }
    crash(s);
    return;
  }
}

/* ================================ Scoring ================================ */

/** Race ticks flown so far (0 on the lights). */
export function hoverSkimTicks(s: HoverSkimState): number {
  return Math.max(0, s.tick - HK_START_TICKS);
}
/** How far of the course has been flown, 0 to its length (1/256 px). */
export function hoverSkimFlown(s: HoverSkimState): number {
  return Math.max(0, Math.min(s.x, s.course.len * FP) - HK_COURSE_START * FP);
}
/** The course from the start to the line (1/256 px). */
export function hoverSkimLength(c: HkCourse): number {
  return (c.len - HK_COURSE_START) * FP;
}

export const HK_CORE_MAX = 150;
export const HK_TIME_MAX = 50;
export const HOVER_SKIM_STD_SPEC: StdSpec = {
  field: "hoverRev",
  rev: HOVER_REV_SKIM,
  parts: [
    { key: "core", label: "Distance", max: HK_CORE_MAX, of: 100, item: "per cent of the course", items: "per cent of the course", how: "150 for crossing the finish line; short of it, up to 149 for the share of the course you flew" },
    { key: "speed", label: "Speed", max: HK_TIME_MAX, of: HK_TIME_MAX, item: "point", items: "points", how: "a finish level with this course’s best run pays it all, falling evenly to 0 at 90 s" },
  ],
};
/** hoverRev 18: a finish within the level's `grace` of the course's best run pays all of the time part. */
export const HOVER_LEVELS_STD_SPEC: StdSpec = {
  ...HOVER_SKIM_STD_SPEC,
  rev: HOVER_REV_LEVELS,
  parts: HOVER_SKIM_STD_SPEC.parts.map((p) => (p.key === "speed" ? { ...p, how: "a finish close behind this course’s best run pays it all, falling evenly to 0 at 90 s" } : p)),
};
/** The core's line on the share of the course, for the help's bands. */
export const HK_V17_BAND_CURVE = bandCurve([0, 100], [0, HK_CORE_MAX]);

export function hoverSkimStdParts(state: HoverSkimState): StdPart[] | null {
  if (!isHoverSkim(state)) return null;
  const done = state.ended === 1;
  const flown = hoverSkimFlown(state);
  const of = hoverSkimLength(state.course);
  const core = done ? HK_CORE_MAX : Math.min(HK_CORE_MAX - 1, Math.floor((HK_CORE_MAX * flown) / of));
  const spec = state.rev >= HOVER_REV_LEVELS ? HOVER_LEVELS_STD_SPEC : HOVER_SKIM_STD_SPEC;
  const slack = HK_RACE_TICKS - hoverSkimTicks(state);
  const speed = done ? Math.min(HK_TIME_MAX, Math.floor((HK_TIME_MAX * slack) / (HK_RACE_TICKS - state.full * 60))) : 0;
  return [
    stdPart(spec, "core", core, done ? "across the line" : `${Math.floor((100 * flown) / of)}% of the course`),
    stdPart(spec, "speed", speed, done ? `finished in ${(hoverSkimTicks(state) / 60).toFixed(1)} s, best run ${state.best} s` : "no finish"),
  ];
}
export function hoverSkimScore(state: HoverSkimState): number {
  return stdScore(hoverSkimStdParts(state) ?? [], Boolean(state.acted));
}

/* ============================== Checkpoints ============================== */

export const HK_CHECKPOINT_INTERVAL = 300;
export const HK_CHECKPOINT_KEYS = ["tick", "x", "y", "checksum"] as const;
export interface HoverSkimCheckpoint {
  tick: number;
  x: number;
  y: number;
  checksum: number;
}
export function hoverSkimChecksum(s: HoverSkimState): number {
  return hashInts([
    s.tick, s.x, s.y, s.vx, s.vy, s.a, s.w, s.act, s.left, s.right, s.gain, s.chain, s.chainAt, s.dive, s.level, s.hold, s.safe, s.skips, s.powers, s.rolls, s.scrapes,
    s.crashes, s.bestChain, s.top, s.flying, s.ended, s.acted, s.base, s.best, s.course.len, ...(s.rev > HOVER_REV_SKIM ? [s.rev, s.full] : []),
  ]);
}
export function hoverSkimCheckpoint(s: HoverSkimState): HoverSkimCheckpoint {
  return { tick: s.tick, x: s.x, y: s.y, checksum: hoverSkimChecksum(s) };
}

/* ================================ Game ================================ */

/** The best run a round without one is judged by (never dealt; a picture's or a check's own state). */
export const HK_BEST_DEFAULT = 66;
export const HK_INPUT_RANGES = [inputRange(HK_INPUT, [0, HK_BOTH])] as const;
const games = new Map<string, ArcadeGame<HoverSkimState, ArcadeInputEvent | null>>();

/** Hover hoverRev 17 or 18 at a level (Normal when absent), its time judged by the deal's best run (seconds). */
export function hoverSkimGameFor(levelName?: Level | null, best?: number | null, rev: number = HOVER_REV_SKIM): ArcadeGame<HoverSkimState, ArcadeInputEvent | null> {
  const level = hoverSkimLevelOf(levelName);
  const by = Math.max(30, Math.min(89, Math.trunc(best ?? HK_BEST_DEFAULT)));
  const key = `${rev}:${level}:${by}`;
  let g = games.get(key);
  if (!g) {
    g = {
      key: "hover",
      runTicks: HK_RUN_TICKS,
      init: (seed: number) => hoverSkimInit(seed, level, by, rev),
      step: (state, input) => {
        if (state.ended) return state;
        const s = { ...state };
        hoverSkimAdvance(s, input && input.k === HK_INPUT ? input.a & HK_BOTH : s.act);
        return s;
      },
      isOver: (s) => s.ended !== 0,
      score: hoverSkimScore,
      draw: () => {},
      inputRanges: HK_INPUT_RANGES,
    };
    games.set(key, g);
  }
  return g;
}
