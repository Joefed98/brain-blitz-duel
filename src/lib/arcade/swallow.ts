/**
 * Swallow the Sun (Retro, Dec 2026; docs/arcade-standard/swallow.md): you are a tiny black hole. Eat what is smaller,
 * keep off what is bigger, and finish on the sun. Born on the arcade scoring standard (`swallowRev` 1), from the pitch and
 * mockup Joe chose (PR 986, docs/design/new-games-dec26/).
 *
 * The control is a floating stick: hold and lean, up to SWALLOW_STICK px each way; let go and the hole glides to a stop.
 *
 * The skill is the skim. A world bigger than the hole tears a chunk out of it on a touch, but passing close WITHOUT
 * touching peels it: its area crosses to you a little every tick, so it shrinks while you grow. A world that was bigger
 * than you, peeled down and eaten, is a skim, and skims are the only way to be big enough in time. The sun is one, and
 * touching it while it is the bigger ends the run.
 *
 * It pays to travel: a bigger world's rim is SWALLOW_RIM parts, each good for one pass. Flying round over fresh rim peels at the
 * full rate; hanging still beside it, or going back over rim already used, peels at a quarter of it.
 *
 *   Easy: a small sun, a wide band to skim in, gentle bumps.
 *   Normal: you evaporate all the time, and the sun must be skimmed.
 *   Hard: the big worlds come in pairs that swing round each other, so a skim has to be timed; a narrower band.
 *   Expert: two flares sweep back and forth from the sun, so it is skimmed on the move; the narrowest band.
 *
 * Whole numbers throughout: places, speeds and radii in 1/256 px, sizes kept as radius squared, the engine's integer sine
 * and square root, a seeded PRNG used only at the deal (`swallowPlan`). A world's own path is a function of the tick; only
 * its pull towards the hole is remembered. A step never writes to the state it was given.
 *
 * Drawn = collides: a world's drawn edge is its radius, the hole's black edge (inside its bright rim) is its own.
 */
import type { Level } from "@/lib/levels/levels";
import { ARCADE_INPUT_DRAG, inputRange, isqrt, rngBelow, type ArcadeGame, type ArcadeInputEvent } from "./engine";
import { stdLine, stdPart, stdScore, stdSpeedInt, type StdPart, type StdSpec } from "./arcadeStandard";
import { hashInts } from "./cards/cards";
import { iatan2, icos, isin } from "./trig";

export const SWALLOW_REV = 1;
/**
 * Rev 2 (30 Dec 2026, Joe's phone notes: "the black hole sits in the centre and barely moves"): the thumb steers, and the hole
 * is seen to go where it says. A shorter stick (SWALLOW_STICK2), a quarter more speed, a hole that takes a new heading in about
 * three ticks instead of seven, and a camera that trails it, so the hole swings out across the screen with the thumb. The clock,
 * the worlds, the skims and the score are rev 1's; the deal is proved again. Rev 1 rounds play and score as they always did.
 */
export const SWALLOW_REV2 = 2;
export type SwallowRev = 1 | 2;
/** A stored stamp as a rev this build plays (1 for anything older or absent). */
export const swallowRevOf = (rev: unknown): SwallowRev => (rev === 2 ? 2 : 1);

/* ================================ World ================================ */

const FP = 256;
/** What the camera shows at zoom 1 (px); the world itself is a disc SWALLOW_EDGE px round the sun. */
export const SWALLOW_W = 390;
export const SWALLOW_H = 730;
export const SWALLOW_EDGE = 1150;
export const SWALLOW_RUN_TICKS = 75 * 60;
/** The stick's full lean (screen px). */
export const SWALLOW_STICK = 46;
/** Rev 2's full lean: a short push of the thumb, so it never has to walk off the screen. */
export const SWALLOW_STICK2 = 34;
/** What changes with the rev: the stick, the top speed (×1/100), how fast a new heading is taken and how fast it stops (×1/1024 a tick). */
export interface SwallowFeel {
  stick: number;
  speed: number;
  turn: number;
  stop: number;
}
export const SWALLOW_FEEL: Readonly<Record<SwallowRev, SwallowFeel>> = {
  1: { stick: SWALLOW_STICK, speed: 100, turn: 143, stop: 143 },
  2: { stick: SWALLOW_STICK2, speed: 125, turn: 330, stop: 250 },
};
/** Rev 2's camera: it closes this much of the way to the hole a tick (×1/1024), and never lets it further from the middle than this (view px). */
const CAMERA_EASE = 34;
export const SWALLOW_LEAD = { x: 104, y: 150 } as const;
export const SWALLOW_START_R = 9;
/** Smaller than this and the hole is gone (1/256 px: 5.2). */
const GONE_R = 1331;
/** For the first eight seconds it can't shrink below this (5.6 px). */
const FLOOR_R = 1434;
const FLOOR_TICKS = 480;
const INV_TICKS = 55;
/** What a world gives when it goes in whole (×1/100 of its area); peeled off it first, all of it crosses. */
export const SWALLOW_FEED = 35;

/** A world's rim, in this many parts; a part peels at the full rate once. */
export const SWALLOW_RIM = 24;
const RIM_ARC = Math.trunc(65536 / SWALLOW_RIM);
/** Over used rim, or hanging still: the full rate over this. */
export const SWALLOW_HOVER = 4;
/** A skim counts once this many parts of the rim have been flown over (an eighth of the way round). */
export const SWALLOW_SKIM_PARTS = 3;
/** Slower than its top speed over this and the hole is hanging still. */
const TRAVEL = 3;
/** How long a fresh part lasts: its arc at the top speed × 1024 ÷ this. */
const RIM_PACE = 614;

/** The camera's zoom ×4096 for a hole of radius 0, 4, 8 … 112 px (24 ÷ r^0.86, held to 0.42…3); a hole's speed is 2.05 screen px a tick, so it follows the same table. */
const ZOOM: readonly number[] = [12288, 12288, 12288, 11600, 9058, 7476, 6391, 5598, 4990, 4510, 4119, 3795, 3521, 3287, 3084, 2906, 2750, 2610, 2485, 2372, 2269, 2176, 2091, 2012, 1940, 1873, 1811, 1753, 1720];
export function swallowZoom(r: number): number {
  const i = Math.trunc(r / 1024);
  if (i >= ZOOM.length - 1) return ZOOM[ZOOM.length - 1]!;
  return ZOOM[i]! + Math.trunc(((ZOOM[i + 1]! - ZOOM[i]!) * (r - i * 1024)) / 1024);
}
/** The hole's top speed at a size (1/256 px a tick). */
export const swallowSpeed = (r: number, rev: SwallowRev = 1): number => Math.trunc((Math.trunc(2149580 / swallowZoom(r)) * SWALLOW_FEEL[rev].speed) / 100);

/* ================================ The deal ================================ */

export const DUST = 0;
export const MOON = 1;
export const ROCK = 2;
export const GIANT = 3;
export const BIG = 4;
export const SUN = 5;
export type SwallowKind = 0 | 1 | 2 | 3 | 4 | 5;

export interface SwallowLevel {
  /** The skim band, ×1/1000 of the hole's radius (+3 px). */
  band: number;
  /** Area peeled a tick, ×1/100,000 of the world's (the sun gives a third of it). */
  strip: number;
  /** The ladder's size, ×1/100: how much bigger than you the big worlds are when you reach them. */
  ladder: number;
  /** World speed ×1/100. */
  move: number;
  /** Area left after a bump, ×1/1000. */
  tear: number;
  sun: number;
  /** Area lost a tick at full size, ×1/1,000,000. */
  fade: number;
  /** The ladder's worlds that swing round each other in pairs (the first of each). */
  pairs: readonly number[];
  /** The sun's flares. */
  flares: boolean;
  /** Rings round what is too big to eat (the picture only). */
  rings: boolean;
}
export const SWALLOW_LEVELS: Readonly<Record<Level, SwallowLevel>> = {
  easy: { band: 700, strip: 700, ladder: 130, move: 60, tear: 640, sun: 112, fade: 400, pairs: [], flares: false, rings: true },
  normal: { band: 480, strip: 950, ladder: 103, move: 105, tear: 520, sun: 150, fade: 800, pairs: [], flares: false, rings: false },
  hard: { band: 450, strip: 950, ladder: 103, move: 120, tear: 480, sun: 150, fade: 800, pairs: [3, 5], flares: false, rings: false },
  expert: { band: 430, strip: 1000, ladder: 104, move: 130, tear: 600, sun: 154, fade: 600, pairs: [1, 3, 5], flares: true, rings: false },
};
export function swallowLevelOf(level?: Level | null): Level {
  return level && level in SWALLOW_LEVELS ? level : "normal";
}

export interface SwallowBody {
  kind: SwallowKind;
  /** The centre of its little orbit (1/256 px) and the orbit's radius, start angle and speed. */
  hx: number;
  hy: number;
  or: number;
  oa: number;
  os: number;
  /** Its dealt radius (1/256 px). */
  r: number;
  /** 0 to 999: which look it has. */
  hue: number;
}
export interface SwallowPlan {
  level: Level;
  bodies: readonly SwallowBody[];
  /** Worlds to eat (dust and the sun are not counted). */
  worlds: number;
  startX: number;
  startY: number;
  /** The spiral's start angle and turn, for the picture. */
  angle: number;
  dir: 1 | -1;
}

/**
 * The ladder: eight worlds, each bigger than a hole that has eaten its way to them, so each has to be peeled first (or
 * outgrown on small things, which takes time the round doesn't have). Radius (px) and place along the spiral (px).
 */
const LADDER_R: readonly number[] = [12, 16, 22, 30, 41, 55, 72, 90];
const LADDER_AT: readonly number[] = [170, 360, 600, 930, 1360, 1930, 2670, 3640];
/** How many small worlds lie before each rung. */
const SMALL: readonly number[] = [5, 4, 4, 4, 4, 3, 3, 2];
export const SWALLOW_LADDER = LADDER_R.length;
const PATH = 3900;
const DUST_EACH = 16;

const plans = new Map<string, SwallowPlan>();

/** The round's spiral from its seed: a ladder of worlds winding in to the sun, small worlds and dust between the rungs. */
export function swallowPlan(seed: number, levelName?: Level | null): SwallowPlan {
  const level = swallowLevelOf(levelName);
  const key = `${level}/${seed}`;
  const known = plans.get(key);
  if (known) return known;
  const lv = SWALLOW_LEVELS[level];
  let rng = (seed ^ 0x51a10) | 0;
  const below = (n: number): number => {
    const v = rngBelow(rng, n);
    rng = v.state;
    return v.value;
  };
  const between = (a: number, b: number): number => a + below(b - a + 1);
  const dir = below(2) ? 1 : -1;
  const angle = below(65536);
  /** The spiral at `at` px along it, `off` px outward of its line (both 1/256 px). */
  const arm = (at: number, off: number) => {
    const reach = 850 * FP - Math.trunc((at * 420) / PATH) + off;
    const a = angle + dir * Math.trunc((at * 68000) / (PATH * FP));
    return { x: Math.trunc((reach * icos(a)) / 16384), y: Math.trunc((reach * isin(a)) / 16384) };
  };
  const bodies: SwallowBody[] = [];
  /** Room a body needs round its home. */
  const span = (b: { r: number; or: number }) => b.r + b.or;
  const free = (x: number, y: number, need: number, gap: number) =>
    bodies.every((b) => b.kind === DUST || isqrt((b.hx - x) * (b.hx - x) + (b.hy - y) * (b.hy - y)) >= span(b) + need + gap);
  const place = (from: number, to: number, spread: number, need: number, gap: number) => {
    let p = arm(from, 0);
    for (let tries = 0; tries < 80; tries++) {
      p = arm(between(from, to), between(-spread, spread));
      if (free(p.x, p.y, need, tries < 50 ? gap : gap >> 1)) break;
    }
    return p;
  };
  const kindOf = (r: number): SwallowKind => (r < 14 * FP ? MOON : r < 27 * FP ? ROCK : r < 60 * FP ? GIANT : BIG);
  const turn = (r: number) => Math.trunc(((52 + below(70) + Math.trunc((24 * 700 * FP) / Math.max(r, 6 * FP) / 24)) * lv.move) / 100) * (below(2) ? 1 : -1);
  const wander = (r: number) => Math.trunc((r * (30 + below(70)) * lv.move) / 10000);
  // The sun first, so everything keeps clear of it.
  bodies.push({ kind: SUN, hx: 0, hy: 0, or: 0, oa: 0, os: 0, r: lv.sun * FP, hue: 0 });
  const rung = LADDER_R.map((r) => Math.trunc((r * lv.ladder * between(94, 106) * FP) / 10000));
  const room = (k: number) => Math.trunc(rung[k]! * 2);
  // Biggest first, so the small ones fit round them.
  for (let k = SWALLOW_LADDER - 1; k >= 0; k--) {
    const at = LADDER_AT[k]! * FP;
    const r = rung[k]!;
    const paired = lv.pairs.includes(k - 1) ? k - 1 : -1;
    if (paired >= 0) {
      // This rung and the one below it swing round the point between them.
      const other = rung[paired]!;
      const apart = r + other + Math.trunc(((r + other) * between(14, 26)) / 100);
      const mid = Math.trunc((at + LADDER_AT[paired]! * FP) / 2);
      const p = place(mid - r, mid + r, r, apart, r >> 1);
      const oa = below(65536);
      const os = Math.trunc((44 + below(24) + 900 / (k + 6)) * (below(2) ? 1 : -1));
      bodies.push({ kind: kindOf(r), hx: p.x, hy: p.y, or: Math.trunc((apart * other) / (r + other)), oa, os, r, hue: below(1000) });
      bodies.push({ kind: kindOf(other), hx: p.x, hy: p.y, or: Math.trunc((apart * r) / (r + other)), oa: (oa + 32768) & 65535, os, r: other, hue: below(1000) });
      k--;
      continue;
    }
    const or = wander(r);
    const p = place(at - r, at + r, r, r + or, r >> 1);
    bodies.push({ kind: kindOf(r), hx: p.x, hy: p.y, or, oa: below(65536), os: turn(r), r, hue: below(1000) });
  }
  for (let k = 0; k < SWALLOW_LADDER; k++) {
    const from = k ? LADDER_AT[k - 1]! * FP : 40 * FP;
    const to = LADDER_AT[k]! * FP;
    for (let j = 0; j < SMALL[k]!; j++) {
      const r = Math.max(5 * FP + below(FP), Math.trunc((rung[k]! * between(24, 42)) / 100));
      const or = wander(r);
      const p = place(from, to, room(k), r + or, r);
      bodies.push({ kind: kindOf(r), hx: p.x, hy: p.y, or, oa: below(65536), os: turn(r), r, hue: below(1000) });
    }
    for (let j = 0; j < DUST_EACH; j++) {
      const r = Math.max(2 * FP, Math.trunc((rung[k]! * between(9, 17)) / 100));
      const p = place(from - rung[k]!, to, Math.trunc(rung[k]! * 3), r, FP * 3);
      bodies.push({ kind: DUST, hx: p.x, hy: p.y, or: wander(r) * 2, oa: below(65536), os: turn(r), r, hue: below(1000) });
    }
  }
  const st = arm(0, 0);
  const plan: SwallowPlan = { level, bodies, worlds: bodies.filter((b) => b.kind !== DUST && b.kind !== SUN).length, startX: st.x, startY: st.y, angle, dir };
  if (plans.size > 32) plans.clear();
  plans.set(key, plan);
  return plan;
}

/* ================================ Flares ================================ */

export const SWALLOW_FLARES = 2;
/** From the sun's edge outwards, and each side of its line (px). */
export const FLARE_LEN = 300;
export const FLARE_HALF = 13;
/** One sweep out and back. */
const FLARE_CYCLE = 840;
/** The first flare's angle at a tick: it swings a third of a turn each way, slowing before it turns back. */
export function flareAngle(plan: SwallowPlan, tick: number): number {
  return (plan.angle + 9000 + Math.trunc((21845 * isin(Math.trunc(((tick % FLARE_CYCLE) * 65536) / FLARE_CYCLE))) / 16384)) & 65535;
}

/* ================================ State ================================ */

export type SwallowEventKind = "eat" | "peel" | "tear" | "skim" | "burn" | "sun" | "gone";
export interface SwallowEvent {
  t: number;
  k: SwallowEventKind;
  x: number;
  y: number;
  /** The world's index. */
  n: number;
  r: number;
}
const EVENT_KEEP = 150;

export const CAUSE_SUN = 1;
export const CAUSE_TORN = 2;
export const CAUSE_FADED = 3;

export interface SwallowState {
  rev: number;
  plan: SwallowPlan;
  tick: number;
  acted: 0 | 1;
  /** The stick (screen px, −46 to 46). */
  ax: number;
  ay: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** The hole's radius squared, and its radius (1/256 px). */
  mass: number;
  r: number;
  inv: number;
  /** Each world's radius squared now (0: eaten), its pull towards the hole, and what it is to you: 1 being eaten, 2 peeled while it was the bigger. */
  size: readonly number[];
  px: readonly number[];
  py: readonly number[];
  mark: readonly number[];
  /** Each world's used rim: bit k for the part of it from k ÷ SWALLOW_RIM of a turn. */
  rim: readonly number[];
  /** Ticks of the full rate left from the last fresh part, and the world it is on (−1: none). */
  fresh: number;
  freshOn: number;
  eaten: number;
  skims: number;
  bumps: number;
  /** The world being skimmed this tick (−1: none), and whether at the full rate. */
  skimming: number;
  full: 0 | 1;
  /** 0 playing, 1 the sun eaten, 2 gone (burned, torn or faded), 3 out of time. */
  ended: 0 | 1 | 2 | 3;
  cause: number;
  /** The camera's zoom ×4096, easing to the hole's size (the picture only). */
  zoom: number;
  /** Rev 2: the middle of the picture (1/256 px), trailing the hole (the picture only; not on rev 1, whose hole is always in the middle). */
  cx?: number;
  cy?: number;
  /** Rev 2: the tick a world was last eaten or peeled (the picture's nudge only). */
  fedAt?: number;
  events: readonly SwallowEvent[];
}

export function swallowInit(seed: number, level?: Level | null, rev: SwallowRev = 1): SwallowState {
  const plan = swallowPlan(seed, level);
  const r = SWALLOW_START_R * FP;
  return {
    rev, plan, tick: 0, acted: 0, ax: 0, ay: 0, x: plan.startX, y: plan.startY, vx: 0, vy: 0, mass: r * r, r, inv: 0,
    size: plan.bodies.map((b) => b.r * b.r), px: plan.bodies.map(() => 0), py: plan.bodies.map(() => 0), mark: plan.bodies.map(() => 0), rim: plan.bodies.map(() => 0), fresh: 0, freshOn: -1,
    eaten: 0, skims: 0, bumps: 0, skimming: -1, full: 0, ended: 0, cause: 0, zoom: 10650, ...(rev >= 2 ? { cx: plan.startX, cy: plan.startY, fedAt: 0 } : {}), events: [],
  };
}

const div = (a: number, b: number): number => Math.trunc(a / b);
const len = (x: number, y: number): number => isqrt(x * x + y * y);

/** Where world `i` is (1/256 px). */
export function swallowAt(s: SwallowState, i: number, tick = s.tick): { x: number; y: number } {
  const b = s.plan.bodies[i]!;
  if (!b.or) return { x: b.hx, y: b.hy };
  const a = (b.oa + b.os * tick) & 65535;
  return { x: b.hx + div(b.or * icos(a), 16384) + s.px[i]!, y: b.hy + div(b.or * isin(a), 16384) + s.py[i]! };
}
/** The part of world `i`'s rim the hole is over, from the line between them. */
export const swallowRimPart = (dx: number, dy: number): number => Math.trunc(iatan2(dy, dx) / RIM_ARC) % SWALLOW_RIM;
/** How many parts of a rim are used. */
export function rimUsed(rim: number): number {
  let n = 0;
  for (let b = rim; b; b &= b - 1) n++;
  return n;
}
/** How far out a skim still peels (1/256 px from edge to edge). */
export const swallowBand = (level: Level, r: number): number => div(r * SWALLOW_LEVELS[level].band, 1000) + 3 * FP;

export function swallowClampStick(x: number, y: number, stick: number = SWALLOW_STICK): { x: number; y: number } {
  const d = isqrt(x * x + y * y);
  if (d <= stick) return { x: Math.trunc(x), y: Math.trunc(y) };
  return { x: div(x * stick, d), y: div(y * stick, d) };
}

/* ================================ Step ================================ */

export function swallowStep(prev: SwallowState, input: ArcadeInputEvent | null): SwallowState {
  if (prev.ended) return prev;
  const s: SwallowState = { ...prev, tick: prev.tick + 1, skimming: -1, full: 0 };
  const { plan } = s;
  const rev = swallowRevOf(s.rev);
  const feel = SWALLOW_FEEL[rev];
  const lv = SWALLOW_LEVELS[plan.level];
  const cutoff = s.tick - EVENT_KEEP;
  const events: SwallowEvent[] = prev.events.length && prev.events[0]!.t < cutoff ? prev.events.filter((e) => e.t >= cutoff) : prev.events.slice();
  s.events = events;
  const say = (k: SwallowEventKind, x: number, y: number, n: number, r: number) => void events.push({ t: s.tick, k, x, y, n, r });

  if (input && input.k === ARCADE_INPUT_DRAG) {
    const st = swallowClampStick(input.a, input.b, feel.stick);
    s.ax = st.x;
    s.ay = st.y;
    if (st.x || st.y) s.acted = 1;
  }

  s.zoom += div((swallowZoom(s.r) - s.zoom) * 31, 1024);
  const top = swallowSpeed(s.r, rev);
  /** Rev 1's speed at this size: what throws and draws things, whatever the thumb can do. */
  const pace = swallowSpeed(s.r);
  const bite = s.ax || s.ay ? feel.turn : feel.stop;
  s.vx += div((div(s.ax * top, feel.stick) - s.vx) * bite, 1024);
  s.vy += div((div(s.ay * top, feel.stick) - s.vy) * bite, 1024);
  s.x += s.vx;
  s.y += s.vy;
  const out = len(s.x, s.y);
  if (out > SWALLOW_EDGE * FP) {
    s.x = div(s.x * SWALLOW_EDGE * FP, out);
    s.y = div(s.y * SWALLOW_EDGE * FP, out);
  }
  if (s.inv > 0) s.inv--;

  // It fades all the time, more the bigger it is (up to 24 px).
  let mass = s.mass;
  if (s.acted) mass -= div(mass * div(lv.fade * Math.min(1024, Math.max(307, div(s.r * 1024, 24 * FP))), 1024), 1_000_000);
  if (s.tick < FLOOR_TICKS && mass < FLOOR_R * FLOOR_R) mass = FLOOR_R * FLOOR_R;
  let r = isqrt(mass);
  const lose = (cause: number) => {
    s.ended = 2;
    s.cause = cause;
    say("gone", s.x, s.y, -1, r);
  };
  const size = prev.size.slice();
  let px = prev.px as number[];
  let py = prev.py as number[];
  let mark = prev.mark as number[];
  let rim = prev.rim as number[];
  let own = false;
  const write = () => {
    if (own) return;
    own = true;
    px = px.slice();
    py = py.slice();
    mark = mark.slice();
    rim = rim.slice();
  };
  const moving = len(s.vx, s.vy) * TRAVEL >= top;
  if (s.fresh > 0) s.fresh--;
  const grow = (area: number) => {
    mass += area;
    r = isqrt(mass);
  };
  const bump = (dx: number, dy: number, d: number, n: number) => {
    s.inv = INV_TICKS;
    s.bumps++;
    mass = div(mass * lv.tear, 1000);
    if (s.tick < FLOOR_TICKS && mass < FLOOR_R * FLOOR_R) mass = FLOOR_R * FLOOR_R;
    say("tear", s.x, s.y, n, r);
    r = isqrt(mass);
    s.vx = div(div(dx * pace, d) * 26, 10);
    s.vy = div(div(dy * pace, d) * 26, 10);
  };

  if (r < GONE_R) lose(CAUSE_FADED);
  const { bodies } = plan;
  for (let i = 0; i < bodies.length && !s.ended; i++) {
    const m = size[i]!;
    if (!m) continue;
    const b = bodies[i]!;
    const sun = b.kind === SUN;
    // Far away: nothing to do.
    const reach = b.or + b.r + r * 3 + 1024 + (sun ? FLARE_LEN * FP : 0) + Math.abs(px[i]!) + Math.abs(py[i]!);
    if (Math.abs(b.hx - s.x) > reach || Math.abs(b.hy - s.y) > reach) continue;
    let bx = b.hx;
    let by = b.hy;
    if (b.or) {
      const a = (b.oa + b.os * s.tick) & 65535;
      bx += div(b.or * icos(a), 16384) + px[i]!;
      by += div(b.or * isin(a), 16384) + py[i]!;
    }
    const br = isqrt(m);
    const dx = s.x - bx;
    const dy = s.y - by;
    const d = Math.max(1, len(dx, dy));
    const gap = d - r - br;
    const band = div(r * lv.band, 1000) + 3 * FP;
    const eating = (mark[i]! & 1) === 1;
    if (br < r || eating) {
      if (eating !== gap < 0) {
        write();
        mark[i] = gap < 0 ? mark[i]! | 1 : mark[i]! & ~1;
      }
      const wide = div(r * 3, 2);
      if (gap < wide && b.or) {
        // Drawn in: the nearer and the smaller, the faster.
        const share = div((wide - Math.max(0, gap)) * 1024, wide + FP);
        const small = 1024 - div(div(br * 1024, r) * 6, 10);
        const p = Math.min(d, div(div(div(pace * 62, 100) * share, 1024) * Math.max(0, small), 1024));
        write();
        px[i] = px[i]! + div(dx * p, d);
        py[i] = py[i]! + div(dy * p, d);
      }
      if (d < div(r * 92, 100) + (br >> 2)) {
        size[i] = 0;
        grow(div(m * SWALLOW_FEED, 100));
        const skimmed = (mark[i]! & 2) === 2;
        if (sun) {
          s.ended = 1;
          say("sun", bx, by, i, br);
        } else {
          if (b.kind !== DUST) s.eaten++;
          say("eat", bx, by, i, br);
          if (skimmed) {
            s.skims++;
            say("skim", bx, by, i, b.r);
          }
        }
      }
    } else if (gap < 0) {
      if (sun) {
        say("burn", s.x, s.y, i, r);
        lose(CAUSE_SUN);
      } else if (!s.inv) {
        bump(dx, dy, d, i);
        if (r < GONE_R) lose(CAUSE_TORN);
      } else {
        // Just torn: held at its edge.
        s.x = bx + div(dx * (r + br), d);
        s.y = by + div(dy * (r + br), d);
      }
    } else if (gap < band) {
      // The skim: a share of its area crosses over.
      // never faster than the hole can take in (so a giant is no quicker a meal than the next world up).
      const part = swallowRimPart(dx, dy);
      if (moving && !((rim[i]! >> part) & 1)) {
        write();
        rim[i] = rim[i]! | (1 << part);
        s.freshOn = i;
        s.fresh = 1 + div(div(d * 402, SWALLOW_RIM * 64) * 1024, top * RIM_PACE);
      }
      const full = moving && s.freshOn === i && s.fresh > 0;
      // A quicker hole is over a fresh part for less time, so it peels as much of it (rev 1: the plain rate).
      const most0 = Math.min(div(m * (sun ? Math.trunc(lv.strip / 3) : lv.strip), 100_000), div(mass * lv.strip * 14, 1_000_000));
      const q = full ? div(most0 * feel.speed, 100) : div(most0, SWALLOW_HOVER);
      size[i] = m - q;
      grow(q);
      s.skimming = i;
      s.full = full ? 1 : 0;
      if (b.kind !== DUST && !(mark[i]! & 2) && rimUsed(rim[i]!) >= SWALLOW_SKIM_PARTS) {
        write();
        mark[i] = mark[i]! | 2;
      }
      if (s.tick % 5 === 0) say("peel", bx, by, i, br);
    }
    if (sun && lv.flares && size[i] && !s.ended && !s.inv) {
      const a = flareAngle(plan, s.tick);
      const far = br + FLARE_LEN * FP;
      for (let f = 0; f < SWALLOW_FLARES; f++) {
        const cx = icos(a + f * 32768);
        const cy = isin(a + f * 32768);
        const along = div(s.x * cx + s.y * cy, 16384);
        const off = div(s.y * cx - s.x * cy, 16384);
        if (along <= 0 || along > far + r || Math.abs(off) >= r + FLARE_HALF * FP) continue;
        // Thrown clear to the side it came from.
        const side = off < 0 ? -1 : 1;
        bump(-cy * side, cx * side, 16384, i);
        say("burn", s.x, s.y, i, r);
        if (r < GONE_R) lose(CAUSE_TORN);
        break;
      }
    }
  }
  s.size = size;
  s.px = px;
  s.py = py;
  s.mark = mark;
  s.rim = rim;
  s.mass = mass;
  s.r = r;
  if (s.cx !== undefined && s.cy !== undefined) {
    // The camera trails the hole, so a push of the thumb is seen at once; it is never read by a rule.
    const hold = (v: number, most: number) => Math.max(-most, Math.min(most, v));
    const lx = div(SWALLOW_LEAD.x * FP * 4096, s.zoom);
    const ly = div(SWALLOW_LEAD.y * FP * 4096, s.zoom);
    if (s.skimming >= 0 || s.eaten !== prev.eaten || !s.acted) s.fedAt = s.tick;
    s.cx = s.x - hold(div((s.x - s.cx) * (1024 - CAMERA_EASE), 1024), lx);
    s.cy = s.y - hold(div((s.y - s.cy) * (1024 - CAMERA_EASE), 1024), ly);
  }
  if (!s.ended && s.tick >= SWALLOW_RUN_TICKS) {
    s.ended = 3;
    say("gone", s.x, s.y, -1, r);
  }
  return s;
}

/* ================================ Score ================================ */

/** Worlds 80 + Skims 40 + The sun 50 + Speed 30 = 200. Three worlds may be left behind at full marks: which three is the route. */
export const SWALLOW_WORLDS = 34;
export const SWALLOW_SKIMS = 6;
export const SWALLOW_SPEED = { fullAt: 52 * 60, zeroAt: 72 * 60 } as const;
export const SWALLOW_STD_SPEC: StdSpec = {
  field: "swallowRev",
  rev: SWALLOW_REV,
  parts: [
    { key: "core", label: "Worlds", max: 80, of: SWALLOW_WORLDS, item: "world", how: `all of it for ${SWALLOW_WORLDS} of the 37 worlds, so three can be left behind` },
    { key: "skims", label: "Skims", max: 40, of: SWALLOW_SKIMS, item: "skim", how: `all of it for ${SWALLOW_SKIMS} worlds that were bigger than you, peeled down and eaten` },
    { key: "sun", label: "The sun", max: 50, of: 1, item: "sun", how: "all of it when you eat the sun" },
    { key: "speed", label: "Speed", max: 30, of: 1, item: "finish", how: `full when the sun is eaten in ${SWALLOW_SPEED.fullAt / 60} seconds` },
  ],
};
/** Rev 2 scores on the same parts. */
export const SWALLOW2_STD_SPEC: StdSpec = { ...SWALLOW_STD_SPEC, rev: SWALLOW_REV2 };
export function swallowStdParts(s: SwallowState): StdPart[] | null {
  if (!s || (s.rev !== 1 && s.rev !== 2)) return null;
  const won = s.ended === 1;
  return [
    stdPart(SWALLOW_STD_SPEC, "core", stdLine(80, Math.min(s.eaten, SWALLOW_WORLDS), SWALLOW_WORLDS), `${Math.min(s.eaten, SWALLOW_WORLDS)} of ${SWALLOW_WORLDS}`),
    stdPart(SWALLOW_STD_SPEC, "skims", stdLine(40, s.skims, SWALLOW_SKIMS), `${Math.min(s.skims, SWALLOW_SKIMS)} of ${SWALLOW_SKIMS}`),
    stdPart(SWALLOW_STD_SPEC, "sun", won ? 50 : 0, won ? "eaten" : "not eaten"),
    stdPart(SWALLOW_STD_SPEC, "speed", won ? stdSpeedInt(30, s.tick, SWALLOW_SPEED.fullAt, SWALLOW_SPEED.zeroAt) : 0, won ? `${Math.floor(s.tick / 6) / 10} s` : "not finished"),
  ];
}
export function swallowScore(s: SwallowState): number {
  return stdScore(swallowStdParts(s) ?? [], s.acted === 1);
}

/* ============================== Checkpoints ============================== */

export const SWALLOW_CHECKPOINT_INTERVAL = 300;
export const SWALLOW_CHECKPOINT_KEYS = ["tick", "eaten", "ended", "checksum"] as const;
export interface SwallowCheckpoint {
  tick: number;
  eaten: number;
  ended: number;
  checksum: number;
}
export function swallowChecksum(s: SwallowState): number {
  return hashInts([s.tick, s.acted, s.ax, s.ay, s.x, s.y, s.vx, s.vy, s.r, s.inv, s.eaten, s.skims, s.bumps, s.ended, ...s.size.map(isqrt), ...s.px, ...s.py, ...s.mark, ...s.rim, s.fresh, s.freshOn]);
}
export function swallowCheckpoint(s: SwallowState): SwallowCheckpoint {
  return { tick: s.tick, eaten: s.eaten, ended: s.ended, checksum: swallowChecksum(s) };
}

/* ================================ Game ================================ */

const LEAN = [-SWALLOW_STICK, SWALLOW_STICK] as const;
export const SWALLOW_INPUT_RANGES = [inputRange(ARCADE_INPUT_DRAG, LEAN, LEAN)] as const;
export type SwallowGame = ArcadeGame<SwallowState, ArcadeInputEvent | null>;

const games = new Map<string, SwallowGame>();
/** Swallow the Sun at a level (Normal when absent) and a stored stamp (rev 1 when absent): what the phone plays and the server replays. */
export function swallowGameFor(levelName?: Level | null, rev: SwallowRev = 1): SwallowGame {
  const level = swallowLevelOf(levelName);
  const key = `${level}/${rev}`;
  let g = games.get(key);
  if (!g) {
    g = { key: "swallow", runTicks: SWALLOW_RUN_TICKS, init: (seed: number) => swallowInit(seed, level, rev), step: swallowStep, isOver: (s) => s.ended !== 0, score: swallowScore, draw: () => {}, inputRanges: SWALLOW_INPUT_RANGES };
    games.set(key, g);
  }
  return g;
}
export const swallowGame = swallowGameFor("normal");
