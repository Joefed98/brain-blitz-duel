/**
 * Grappler, the race through the forest (swingRev 24, 2 Jan 2027; docs/arcade-standard/swing.md "swingRev 24"). The same name and the
 * same Captain as swingRev 21 to 23 and a different game: a long forest with three heights, a 90 second clock and one thumb.
 *
 * Hold in the air to throw the rope to the lit ring and swing. Drag down to pull the rope in: through the bottom of the swing that
 * turns into speed. Lift to let go with exactly the speed he has. With his feet on a trunk, a branch or the ground, a tap springs him
 * off it. A brass wheel can be gone right round: each time over the top the rope winds shorter and the throw out of it is longer.
 *
 * Integers only (CLAUDE.md rule 1). Places and speeds are 1/256 of a unit (and a tick), angles on the rope are 2^24ths of a turn from
 * hanging straight down, forward positive. The camera is in the state so a picture can be drawn from any one state; nothing that
 * moves him reads it.
 */
import { stdPart, stdScore, type StdPart, type StdSpec } from "./arcadeStandard";
import { isqrt, type ArcadeGame, type ArcadeInputEvent, type InputRange } from "./engine";
import { GR_FP, GR_LOW, GR_SLIDE, GR_TOP, GR_WATER, GR_WHEEL, grCourse, grStrip, type GrCourse, type GrRing, type GrSolid } from "./grapplerCourse";
import { GR_LEVELS, type GrLevel } from "./grapplerLevels";
import { bandCurve, type BandParts } from "./scoreBands";
import { iatan2, icos, isin } from "./trig";

export const SWING_REV_FOREST = 24;
export const GR_RUN_TICKS = 5400;
export const GR_CHECKPOINT_INTERVAL = 60;
/** How far the thumb can pull the rope in (1 to 8) or let it out (-1 to -8). */
export const GR_PULL = 8;
export const GR_INPUT_KIND = 1;
/** a: held or not. b: the pull. c: how many presses so far, mod 4, so a tap shorter than a tick is still a tap. */
export const GR_INPUT_RANGES: readonly InputRange[] = [{ k: GR_INPUT_KIND, a: [0, 1], b: [-GR_PULL, GR_PULL], c: [0, 3], d: [0, 0] }];

const FP = GR_FP;
const u = (v: number): number => Math.round(v * FP);
/** Rope angle units to a radian, and a radian's share. */
export const GR_RAD = 2670177;
const rad = (v: number): number => Math.round(v * GR_RAD);
const TURN = 1 << 24;

/** Everything about how he moves. The same at every level. */
export const GR_MOVE = {
  /** Gravity. */
  g: 123,
  /** How far the rope reaches, the shortest it gets, the fastest he goes on a vine and the fastest he falls. */
  reach: u(365),
  rope: u(74),
  fast: u(23),
  drop: u(19),
  /** His middle to his feet, and the round body that meets solid things (about what he covers tucked up). */
  foot: u(70),
  body: u(44),
  /** His middle to the bark when he lands on a trunk. */
  bark: u(46),
  /** Of the speed across the swing, the share a catch saves (256ths). */
  keep: 154,
  /** How much rope a full pull takes up on a vine and on a wheel, and how much a full drag up lets out (256ths). */
  pullIn: 72,
  pullWheel: 108,
  letOut: 51,
  /** The rope's pace in and out, a tick (256ths of its length). */
  reelIn: 249,
  reelOut: 263,
  /** Over an easy pace, speed fades this much of the rest each tick (256ths). The easy pace: in the canopy, in the middle, by the ground. */
  fade: 13,
  high: u(13.6),
  mid: u(9.4),
  low: u(7.9),
  /** Running: the forest floor is slow going, a branch is quick. */
  runFloor: u(4.6),
  runBranch: u(7),
  /** What a leap at the very edge adds: a branch springs, the soft ground hardly does. */
  offFloor: u(1.2),
  offBranch: u(2.4),
  /** Ticks his feet hold on a trunk, and how many of them a kick is at its best for. */
  plant: 16,
  kickBest: 7,
  /** Round a wheel, by turns done: how fast he goes round, and how fast the wheel throws him. */
  turns: 3,
  wind: 230,
  spin: [0, rad(0.145), rad(0.17), rad(0.195)],
  fling: [0, u(31), u(41), u(50)],
  /**
   * The gold part of the circle, by turns done: where it starts (coming down the far side) and where it ends (up the near side).
   * Lift anywhere in it and the wheel throws him forward: a lift on the way down is kept until he is through the bottom (`from`).
   */
  arc: [0, -(1 << 23), rad(-2.5), rad(-1.8)],
  arcEnd: rad(0.95),
  from: rad(0.3),
  /** The river: how long he is held the first time, how much longer each time, and the most (ticks). */
  hold: 30,
  holdMore: 15,
  holdMost: 90,
  /** The view across (units), how much of it is behind him, and the most the camera's speed changes in a tick. */
  view: u(820),
  behind: u(215),
  ease: u(1.6),
  /** The hardest the camera brakes when he is stopped dead at full speed. */
  brake: u(6.5),
} as const;
const M = GR_MOVE;
/** The tops of the trees: he brushes through the leaves here and goes no higher. */
const ROOF = u(20), LEAVES = u(150);

/** What he is doing. */
export const GR_AIR = 0;
export const GR_ROPE = 1;
export const GR_RUN = 2;
export const GR_PLANT = 3;
export const GR_HELD = 4;

export interface GrState {
  gr: 24;
  level: GrLevel;
  seed: number;
  tick: number;
  /** The dealt course's proved best run (ticks). */
  best: number;
  /** His middle, and his speed in the air or on his feet. */
  x: number;
  y: number;
  vx: number;
  vy: number;
  mode: number;
  /** The bank or branch under him, and the trunk his feet are on (or just left). */
  on: number;
  trunk: number;
  skip: number;
  /** The thumb: held as he has it, held as the player has it, its pull, the presses counted, presses not yet answered. */
  down: number;
  want: number;
  pull: number;
  count: number;
  owe: number;
  acted: number;
  /** The rope: its ring, where that ring is, its length, its length as caught, the most it can be over the ground, the angle and its speed. */
  ring: number;
  ax: number;
  ay: number;
  len: number;
  base: number;
  clear: number;
  th: number;
  om: number;
  /** Times over the top of a wheel, and a lift on the way down the gold that is waiting for the bottom. */
  turns: number;
  armed: number;
  /** The ring he last let go of (not caught again until he has held or stood on something else). */
  was: number;
  /** Ticks since he started doing what he is doing. */
  since: number;
  /** His hand is out for a ring. */
  reach: number;
  /** Ticks left to leap after running off an edge, and for an early tap to wait for a trunk. */
  coyote: number;
  buffer: number;
  plant: number;
  /** His speed as he met the trunk. */
  edge: number;
  /** Thrown by a wheel, after this many turns: nothing slows him until he lands or catches. */
  flung: number;
  bonk: number;
  /** Ticks left in the hold after the river. */
  wait: number;
  /** The sliding vines he stopped by holding them: the last three, and how long each was held. */
  sa: number;
  da: number;
  sb: number;
  db: number;
  sc: number;
  dc: number;
  /** The pterodactyl: flying, where, and resting after it caught him. */
  bird: number;
  bx: number;
  by: number;
  rest: number;
  /** The furthest he has been, and the tick he crossed the line (0: not yet). */
  far: number;
  done: number;
  /** The camera: the view's left edge and its speed. */
  camX: number;
  camV: number;
  /** What he has done. */
  catches: number;
  high: number;
  lows: number;
  pulls: number;
  pulling: number;
  kicks: number;
  leaps: number;
  overs: number;
  flings: number;
  falls: number;
  knocks: number;
  birds: number;
  slips: number;
  lands: number;
  /** His speed the last time he caught, pulled, let go or landed (for the sounds and the picture). */
  lastV: number;
}
export const isGrState = (s: unknown): s is GrState => !!s && (s as GrState).gr === 24;

const clamp = (v: number, a: number, b: number): number => (v < a ? a : v > b ? b : v);
const div = (a: number, b: number): number => Math.trunc(a / b);
const hypot = (x: number, y: number): number => isqrt(x * x + y * y);

export function grInit(seed: number, level: GrLevel, best = GR_RUN_TICKS - 1): GrState {
  const x = u(60);
  return {
    gr: 24, level, seed, tick: 0, best, x, y: u(760) - M.foot, vx: 0, vy: 0, mode: GR_RUN, on: 0, trunk: -1, skip: -1,
    down: 0, want: 0, pull: 0, count: 0, owe: 0, acted: 0,
    ring: -1, ax: 0, ay: 0, len: 0, base: 0, clear: 0, th: 0, om: 0, turns: 0, armed: 0, was: -1, since: 0, reach: 0, coyote: 0, buffer: 0,
    plant: 0, edge: 0, flung: 0, bonk: 0, wait: 0, sa: -1, da: 0, sb: -1, db: 0, sc: -1, dc: 0, bird: 0, bx: 0, by: 0, rest: 0, far: x, done: 0,
    camX: x - M.behind, camV: 0,
    catches: 0, high: 0, lows: 0, pulls: 0, pulling: 0, kicks: 0, leaps: 0, overs: 0, flings: 0, falls: 0, knocks: 0, birds: 0, slips: 0, lands: 0, lastV: 0,
  };
}
export const grClone = (s: GrState): GrState => ({ ...s });

/** Where a ring is at a tick: a sliding one stops while he hangs from it and goes on from there. */
export function grRingX(s: GrState, q: GrRing, tick = s.tick): number {
  if (q.kind !== GR_SLIDE) return q.x;
  if (s.mode === GR_ROPE && s.ring === q.i) return s.ax;
  const held = s.sa === q.i ? s.da : s.sb === q.i ? s.db : s.sc === q.i ? s.dc : 0;
  return q.x + div(q.amp * isin(q.ph + (tick - held) * q.sp), 16384);
}
/** His speed along the swing (1/256 unit a tick). */
export const grAlong = (s: GrState): number => div(s.len * s.om, GR_RAD);
export const grSpeed = (s: GrState): number => (s.mode === GR_ROPE ? Math.abs(grAlong(s)) : hypot(s.vx, s.vy));
/** The pace the air lets him keep: open in the canopy, thick by the ground. */
export const grEasy = (y: number): number =>
  y < u(360) ? M.high : y < u(480) ? M.high - div((M.high - M.mid) * (y - u(360)), u(120)) : y < u(760) ? M.mid : y < u(900) ? M.mid - div((M.mid - M.low) * (y - u(760)), u(140)) : M.low;
/** What a pull is worth at this point of the swing (256ths): 1.25 at the bottom, 1 at 20 degrees, nothing past 42. */
export const grPumpAt = (th: number): number => {
  if (Math.abs(th) > rad(2.4)) return 102;
  const t = div(th * 1024, GR_RAD);
  return clamp(320 - div(589 * t * t, 1048576), 0, 320);
};

/** The lit ring: the highest level in reach, then the nearest one ahead. A ring lights only while it is well ahead of him, so every catch is a real swing. */
export function grTarget(s: GrState, x = s.x, y = s.y, tick = s.tick): GrRing | null {
  const list = grStrip(grCourse(s.seed, s.level), x).rings;
  let best: GrRing | null = null, tier = -1, near = 0;
  for (let i = 0; i < list.length; i++) {
    const q = list[i]!;
    if (q.i === s.was) continue;
    const dy = y - q.y;
    if (dy < M.rope || dy > M.reach) continue;
    const dx = grRingX(s, q, tick) - x;
    if (dx < 3072 || dx > M.reach || dx * 20 < dy * 9) continue;
    const d = dx * dx + dy * dy;
    if (d > M.reach * M.reach) continue;
    if (q.tier > tier || (q.tier === tier && d < near)) {
      best = q;
      tier = q.tier;
      near = d;
    }
  }
  return best;
}

function place(s: GrState): void {
  const a = s.th >> 8;
  s.x = s.ax + div(s.len * isin(a), 16384);
  s.y = s.ay + div(s.len * icos(a), 16384);
}
const touches = (x: number, y: number, b: GrSolid): boolean => {
  const dx = x - clamp(x, b.x0, b.x1), dy = y - clamp(y, b.y0, b.y1);
  return dx * dx + dy * dy < M.body * M.body;
};

function grab(s: GrState, c: GrCourse, q: GrRing): void {
  const ax = grRingX(s, q), dx = s.x - ax, dy = s.y - q.y;
  const len = Math.max(M.rope, hypot(dx, dy)), at = iatan2(dx, dy), v = hypot(s.vx, s.vy);
  let along = div(s.vx * icos(at) - s.vy * isin(at), 16384);
  if (along > 0) along += div(M.keep * (v - along), 256);
  if (q.kind === GR_SLIDE) {
    if (s.sa !== q.i) {
      if (s.sb !== q.i) {
        s.sc = s.sb;
        s.dc = s.db;
      }
      const d = s.sb === q.i ? s.db : 0;
      s.sb = s.sa;
      s.db = s.da;
      s.sa = q.i;
      s.da = d;
    }
  }
  s.mode = GR_ROPE;
  s.since = 0;
  s.ring = q.i;
  s.ax = ax;
  s.ay = q.y;
  s.len = s.base = len;
  s.th = (at > 32768 ? at - 65536 : at) * 256;
  s.om = div(along * GR_RAD, len);
  s.turns = s.armed = s.flung = s.reach = s.buffer = s.pulling = 0;
  // A rope too long for the ground under it draws itself up, with no gain.
  let under = u(GR_WATER - 40);
  const list = grStrip(c, ax).plats;
  for (let i = 0; i < list.length; i++) {
    const p = list[i]!;
    if (p.floor && p.x1 > ax - u(220) && p.x0 < ax + u(260) && p.y < under) under = p.y;
  }
  s.clear = under - M.foot - u(6) - q.y;
  s.catches++;
  if (q.tier === GR_TOP) s.high++;
  else if (q.tier === GR_LOW) s.lows++;
  s.lastV = Math.abs(along);
}
/** Off the rope with the speed he has. `thrown`: by the wheel, in the gold. */
function letGo(s: GrState, thrown: boolean): void {
  let v = grAlong(s), th = s.th;
  s.flung = 0;
  if (thrown) {
    v = M.fling[s.turns]!;
    th = clamp(th, M.from, rad(0.75));
    s.flung = s.turns;
    s.flings++;
  }
  const a = th >> 8;
  s.vx = div(v * icos(a), 16384);
  s.vy = -div(v * isin(a), 16384);
  s.mode = GR_AIR;
  s.was = s.ring;
  s.ring = -1;
  s.since = s.reach = s.turns = s.armed = 0;
  s.lastV = Math.abs(v);
}
function kick(s: GrState, q: number): void {
  // q: how good it is, 256 at its best.
  s.mode = GR_AIR;
  s.since = 0;
  s.vx = Math.min(M.fast, Math.max(u(7), div(s.edge * 236, 256)) + div(u(2.6) * q, 256));
  s.vy = -(u(7.2) + div(u(3.8) * q, 256)) + Math.min(0, div(s.vy, 4));
  s.skip = s.trunk;
  s.was = -1;
  s.buffer = 0;
  s.kicks++;
  s.lastV = s.vx;
}
function leap(s: GrState, edge: boolean, soft: boolean): void {
  s.mode = GR_AIR;
  s.since = s.coyote = 0;
  s.was = -1;
  if (edge) {
    s.vx = Math.min(M.fast, s.vx + (soft ? M.offFloor : M.offBranch));
    s.leaps++;
  }
  s.vy = edge ? -u(11.6) : -u(9.6);
  s.lastV = s.vx;
}
function knock(s: GrState): void {
  if (!s.bonk) s.knocks++;
  s.bonk = 30;
}
/** Into the river: all his speed gone, and he is held a moment while he climbs out on the far bank, a little longer each time. */
function fall(s: GrState, c: GrCourse): void {
  let p = c.plats.find((q) => q.floor && q.x1 > s.x)!;
  for (const q of c.plats) if (q.floor && q.x1 > s.x && q.x0 < p.x0) p = q;
  s.wait = Math.min(M.holdMost, M.hold + M.holdMore * s.falls);
  s.falls++;
  s.mode = GR_HELD;
  s.since = 0;
  s.on = p.i;
  s.x = Math.max(s.x, p.x0 + u(46));
  for (const b of c.solids) if (b.kind === "log" && b.x1 > s.x - u(50) && b.x0 < s.x + u(50)) s.x = b.x1 + u(50);
  s.y = p.y - M.foot;
  s.vx = s.vy = s.reach = s.coyote = s.buffer = s.flung = 0;
  s.ring = s.was = -1;
}
/** Will he meet a trunk within a few ticks? Then an early tap waits for it. */
export function grMeeting(s: GrState, ticks: number): boolean {
  if (s.vx <= 0) return false;
  const list = grStrip(grCourse(s.seed, s.level), s.x).trunks;
  for (let i = 0; i < list.length; i++) {
    const q = list[i]!;
    if (q.i === s.skip) continue;
    const t = div(q.x - M.bark - s.x, s.vx);
    if (q.x - M.bark < s.x || t > ticks) continue;
    const y = s.y + s.vy * t + div(M.g * t * t, 2);
    if (y > q.y0 - u(24) && y < q.y1 + u(24)) return true;
  }
  return false;
}

/** A tick on the rope. */
function swing(s: GrState, c: GrCourse): void {
  const q = c.rings[s.ring]!, wheel = q.kind === GR_WHEEL;
  s.om -= div(M.g * isin(s.th >> 8) * GR_RAD, 16384 * s.len);
  // The pump: all of a pull through the bottom turns into speed; one made early or late only shortens the rope.
  const take = s.turns ? 159 : s.pull > 0 ? 256 - div((wheel ? M.pullWheel : M.pullIn) * s.pull, GR_PULL) : 256 + div(M.letOut * -s.pull, GR_PULL);
  const want = Math.max(M.rope, div(s.base * take, 256));
  if (Math.abs(want - s.len) > 128) {
    const old = s.len, len = clamp(want, div(old * M.reelIn, 256), div(old * M.reelOut, 256));
    const p = 256 + (len < old ? grPumpAt(s.th) : 256), dl = old - len, d1 = div(s.om * dl * p, len * 256);
    s.om += d1 + div(d1 * dl * (p - 256), 2 * len * 256);
    s.len = len;
    if (len < old && !s.pulling) {
      s.pulling = 1;
      s.pulls++;
      s.lastV = Math.abs(grAlong(s));
    }
  }
  if (s.len > s.clear && s.clear > M.rope) {
    const len = Math.max(s.clear, div(s.len * 249, 256));
    s.om = div(s.om * s.len, len);
    s.base = div(s.base * len, s.len);
    s.len = len;
  }
  const v = Math.abs(grAlong(s)), e = grEasy(s.y);
  if (v > e && !wheel) s.om -= div(s.om * M.fade * (v - e), v * 256);
  const top = s.turns ? div(M.spin[s.turns]! * 11, 10) : div(M.fast * GR_RAD, s.len);
  s.om = clamp(s.om, -top, top);
  // Hanging nearly still, his legs get him going again.
  if (Math.abs(s.th) < rad(0.9) && Math.abs(grAlong(s)) < u(3.5)) s.om += div((s.om < 0 ? -9 : 9) * GR_RAD, s.len);
  const was = s.th;
  s.th += s.om;
  if (wheel) {
    // Over the top the rope stays tight only if he is fast enough; then it winds round the ring and the spin quickens.
    const cos = icos(s.th >> 8), along = grAlong(s);
    if (cos < 0 && along * along * 16384 + 113 * s.len * cos < 0) {
      place(s);
      letGo(s, false);
      s.vx = div(s.vx, 2);
      return;
    }
    if (was < TURN / 2 && s.th >= TURN / 2) {
      s.th -= TURN;
      s.turns++;
      s.overs++;
      if (s.turns > M.turns) {
        // Out of rope.
        s.turns = 0;
        place(s);
        letGo(s, false);
        s.vx = div(s.vx, 5);
        s.vy = 0;
        knock(s);
        return;
      }
      s.base = div(s.base * M.wind, 256);
      s.om = M.spin[s.turns]!;
    } else if (was > -TURN / 2 && s.th <= -TURN / 2) s.th += TURN;
  } else if (Math.abs(s.th) > rad(1.78)) {
    s.th = s.th > 0 ? rad(1.78) : -rad(1.78);
    s.om = -div(s.om, 5);
  }
  const px = s.x, py = s.y;
  place(s);
  const list = grStrip(c, s.x).solids;
  for (let i = 0; i < list.length; i++)
    if (touches(s.x, s.y, list[i]!)) {
      s.th = was;
      s.om = -div(s.om, 4);
      s.x = px;
      s.y = py;
      knock(s);
      letGo(s, false);
      return;
    }
  s.vx = s.x - px;
  s.vy = s.y - py;
  if (s.armed && s.th >= M.from) letGo(s, true);
}
/** Is he in the gold part of the wheel's circle, where a lift throws him on? */
export const grGold = (s: GrState): boolean => s.mode === GR_ROPE && s.turns > 0 && s.om > 0 && s.th >= M.arc[s.turns]! && s.th <= M.arcEnd;

/** A tick on his feet. */
function run(s: GrState, c: GrCourse, press: boolean): void {
  const p = c.plats[s.on]!, pace = p.floor ? M.runFloor : M.runBranch;
  if (s.vx > pace) s.vx -= div((s.vx - pace) * (p.floor ? 9 : 2), 256) + 1;
  else s.vx = Math.min(pace, s.vx + 41);
  if (press) {
    leap(s, p.x1 - s.x < s.vx * 8, p.floor);
    return;
  }
  s.x += s.vx;
  s.y = p.y - M.foot;
  s.vy = 0;
  if (p.floor) {
    const list = grStrip(c, s.x).solids;
    for (let i = 0; i < list.length; i++) {
      const b = list[i]!;
      if (b.kind !== "log" || s.x + M.body <= b.x0 || s.x >= b.x1 || b.y1 !== p.y) continue;
      // Over a fallen trunk he did not see.
      s.x = b.x0 - M.body;
      s.mode = GR_AIR;
      s.since = 0;
      s.vx = u(3.4);
      s.vy = -u(10.5);
      s.was = -1;
      knock(s);
      return;
    }
  }
  if (s.x > p.x1 + u(6)) {
    s.mode = GR_AIR;
    s.since = 2;
    s.coyote = 6;
    s.was = -1;
  }
}
/** A tick in the air. */
function fly(s: GrState, c: GrCourse, feet: number): void {
  s.vy = Math.min(M.drop, s.vy + M.g);
  const e = grEasy(s.y);
  if (s.vx > e && !s.flung) s.vx -= div(M.fade * (s.vx - e), 256);
  // Up among the leaves he brushes to a stop, and goes no higher.
  if (s.y < LEAVES && s.vy < 0) s.vy -= div(s.vy * (LEAVES - s.y), LEAVES * 4);
  const px = s.x;
  s.x += s.vx;
  s.y += s.vy;
  if (s.y < ROOF) {
    s.y = ROOF;
    s.vy = Math.max(0, s.vy);
  }
  const here = grStrip(c, s.x);
  if (s.vx > 0)
    for (let i = 0; i < here.trunks.length; i++) {
      const q = here.trunks[i]!, face = q.x - M.bark;
      if (q.i === s.skip || px > face + 256 || s.x < face || s.y < q.y0 - u(24) || s.y > q.y1 + u(24)) continue;
      s.x = face;
      s.trunk = q.i;
      s.edge = s.vx;
      s.plant = s.flung = 0;
      if (s.buffer > 0) {
        kick(s, 256);
        return;
      }
      if (!s.down) {
        // Thumb up, feet first.
        s.mode = GR_PLANT;
        s.since = 0;
        s.vx = 0;
        s.vy = div(s.vy, 2);
        s.lastV = s.edge;
        s.lands++;
      } else {
        // Thumb still down, his hands are out and he hits it with them.
        s.skip = q.i;
        s.vx = u(2.2);
        s.vy = Math.max(0, div(s.vy * 77, 256));
        knock(s);
      }
      return;
    }
  for (let i = 0; i < here.solids.length; i++) {
    const b = here.solids[i]!;
    if (!touches(s.x, s.y, b)) continue;
    const nx = clamp(s.x, b.x0, b.x1), ny = clamp(s.y, b.y0, b.y1);
    let dx = s.x - nx, dy = s.y - ny, d = hypot(dx, dy);
    if (d < 3) {
      dx = -1;
      dy = 0;
      d = 1;
    }
    if (dy * 10 < -3 * d) {
      // Off the top of anything, and onward.
      s.y = ny + div(dy * (M.body + FP), d);
      s.vy = -u(6);
      s.vx = Math.max(b.kind === "log" ? s.vx : div(s.vx * 154, 256), u(3));
      s.flung = 0;
      knock(s);
      return;
    }
    s.x = nx + div(dx * (M.body + 128), d);
    s.y = ny + div(dy * (M.body + 128), d);
    const into = div(s.vx * dx + s.vy * dy, d);
    if (into < 0) {
      s.flung = 0;
      s.vx -= div(into * 5 * dx, 4 * d);
      s.vy -= div(into * 5 * dy, 4 * d);
      if (into < -u(4)) {
        knock(s);
        s.vx = div(s.vx * 154, 256);
      }
    }
  }
  if (s.vy >= 0)
    for (let i = 0; i < here.plats.length; i++) {
      const p = here.plats[i]!;
      if (s.x < p.x0 - u(18) || s.x > p.x1 + u(10) || feet > p.y + FP || s.y + M.foot < p.y) continue;
      s.mode = GR_RUN;
      s.since = 0;
      s.on = p.i;
      s.y = p.y - M.foot;
      s.coyote = s.reach = s.buffer = s.flung = 0;
      s.lastV = s.vy;
      s.lands++;
      s.vx = div(Math.max(FP, s.vx) * (s.down ? 179 : 256), 256);
      s.vy = 0;
      s.was = -1;
      return;
    }
}
/** The pterodactyl keeps its own steady pace, and cannot come down to the forest floor. */
function bird(s: GrState): void {
  if (!s.bird) {
    if (s.x * 100 <= grCourse(s.seed, s.level).finish * GR_LEVELS[s.level].birdFrom) return;
    s.bird = 1;
    s.bx = s.x - u(1000);
    s.by = s.y - u(200);
  }
  if (s.rest > 0) {
    s.rest--;
    s.bx -= u(2);
    s.by -= u(1);
    return;
  }
  s.bx += GR_LEVELS[s.level].bird;
  s.by += clamp(div(Math.min(s.y, u(800)) - u(10) - s.by, 20), -u(5), u(5));
  if (s.mode !== GR_HELD && Math.abs(s.bx - s.x) < u(62) && Math.abs(s.by - s.y) < u(62)) {
    s.mode = GR_AIR;
    s.since = s.reach = s.vx = s.turns = s.armed = s.flung = s.pulling = 0;
    s.ring = s.was = -1;
    s.vy = u(2);
    s.rest = 200;
    s.birds++;
  } else if (s.bx > s.x + u(200)) s.bx -= u(8);
}
/** The camera. It only watches, and its speed changes a little at a time, so a catch, a release or a fall never jerks the picture. */
function look(s: GrState, px: number): void {
  // Round a wheel it watches the wheel, with the way he is about to be thrown in view and room for the whole of his circle. On a vine it goes with the swing and a little
  // with him. In the air and on his feet it goes with him.
  const round = s.mode === GR_ROPE && (s.turns > 0 || s.th > rad(1.7)), rope = s.mode === GR_ROPE;
  const at = round ? s.ax + Math.min(u(30), u(150) - s.len) : rope ? s.ax + div((s.x - s.ax) * 3, 4) : s.x;
  const moved = s.x - px, pace = round || Math.abs(moved) > u(60) ? 0 : clamp(rope ? div(moved * 3, 4) : moved, -u(10), u(48));
  const off = at - M.behind - s.camX, more = pace + div(off, 14) - s.camV;
  // The further he is from his place on the screen, the more it may hurry.
  const most = M.ease + Math.min(M.ease, div(Math.abs(off), 90));
  let by = clamp(div(more, 4), -most, most);
  // Stopped dead by a trunk or thrown back, he must not be left behind: it brakes as evenly as will keep him in the picture.
  // On a wheel what must stay in is the near side of his circle, not him: he comes back to it every turn.
  const near = round ? s.ax - s.len : s.x, fast = s.camV - (round ? 0 : moved), room = near - s.camX - u(round ? 60 : 110);
  if (fast > 0) {
    const need = room > u(20) ? div(fast * fast, 2 * room) : M.brake;
    if (need > u(1)) by = Math.min(by, -Math.min(need, M.brake, fast));
  }
  s.camV += by;
  s.camX += s.camV;
}

/** One tick. */
export function grStep(s: GrState, e: Pick<ArcadeInputEvent, "a" | "b" | "c"> | null): void {
  if (s.done || s.tick >= GR_RUN_TICKS) return;
  const c = grCourse(s.seed, s.level);
  s.tick++;
  s.since++;
  if (s.bonk) s.bonk--;
  if (e) {
    s.acted = 1;
    s.want = e.a;
    s.pull = e.b;
    if (e.c !== s.count) s.owe = Math.min(2, s.owe + 1);
    s.count = e.c;
  }
  // The thumb: every press counts, one too short for a tick included; a press while he still holds is a lift first.
  const held = s.down === 1;
  let press = false;
  if (s.owe) {
    if (held) s.down = 0;
    else {
      s.down = 1;
      s.owe--;
      press = true;
    }
  } else if (!s.want) s.down = 0;
  const lift = held && !s.down;
  if (lift) s.reach = s.buffer = 0;
  const px = s.x, feet = s.y + M.foot;
  // The wheel throws him, or the branch ends, after he has moved this tick: the air takes over on the next, so no tick moves him twice.
  let moved = false;
  if (s.mode === GR_HELD) {
    if (--s.wait <= 0) {
      s.mode = GR_RUN;
      s.since = 0;
    }
  } else if (s.mode === GR_ROPE) {
    if (lift && !s.armed) {
      if (!grGold(s)) letGo(s, false);
      else if (s.th >= M.from) letGo(s, true);
      else s.armed = 1;
    }
    if (s.mode === GR_ROPE) {
      if (s.ring === s.sa && c.rings[s.ring]!.kind === GR_SLIDE) s.da++;
      swing(s, c);
      moved = true;
    }
  } else if (s.mode === GR_PLANT) {
    s.plant++;
    s.vy = div(s.vy * 220, 256) + 41;
    s.y += s.vy;
    if (press) kick(s, s.plant <= M.kickBest ? 256 : 256 - div((s.plant - M.kickBest) * 128, M.kickBest));
    else if (s.plant >= M.plant) {
      s.mode = GR_AIR;
      s.since = 0;
      s.skip = s.trunk;
      s.vx = u(2.6);
      s.vy = u(1);
      s.slips++;
    }
  } else if (s.mode === GR_RUN) {
    run(s, c, press);
    moved = !press;
  }
  if (s.mode === GR_AIR) {
    if (press && s.since > 1) {
      if (s.coyote > 0) leap(s, true, c.plats[s.on]!.floor);
      else if (grMeeting(s, 8)) s.buffer = 9;
      else s.reach = 1;
    }
    if (s.coyote > 0) s.coyote--;
    if (s.buffer > 0) s.buffer--;
    // A thumb that stays down after a spring reaches for a ring as he rises.
    if (s.down && !s.reach && !s.buffer && s.since > 12) s.reach = 1;
    const q = s.reach ? grTarget(s) : null;
    if (q) grab(s, c, q);
    else if (!moved) fly(s, c, feet);
  }
  if (s.mode === GR_AIR || s.mode === GR_PLANT || s.mode === GR_RUN) if (s.y > u(GR_WATER - 20)) fall(s, c);
  bird(s);
  look(s, px);
  if (s.x > s.far) s.far = s.x;
  if (s.x >= c.finish) s.done = s.tick;
}

export const grShare = (s: GrState): number => (s.done ? 100 : Math.min(99, Math.floor((100 * Math.max(0, s.far)) / grCourse(s.seed, s.level).finish)));
/** The same in thousandths, 1000 only over the line. */
export const grPermille = (s: GrState): number => (s.done ? 1000 : Math.min(999, Math.floor((1000 * Math.max(0, s.far)) / grCourse(s.seed, s.level).finish)));
/** The course: 150 for the flag; short of it, up to 149 by how far he got. */
export const grCoursePoints = (s: GrState): number => (s.done ? 150 : Math.min(149, Math.floor((149 * Math.max(0, s.far)) / grCourse(s.seed, s.level).finish)));
/** Time: 50 at the course's proved best run or faster, none at the clock. */
export const grTimePoints = (s: GrState): number => (s.done ? clamp(Math.floor((50 * (GR_RUN_TICKS - s.done)) / Math.max(1, GR_RUN_TICKS - s.best)), 0, 50) : 0);
const secs = (ticks: number): string => {
  const t = Math.floor(ticks / 6);
  return `${Math.floor(t / 10)}.${t % 10} s`;
};
/** swingRev 24 on the arcade scoring standard (arcadeStandard.ts): two parts, 200. */
export const GR_STD_SPEC: StdSpec = {
  field: "swingRev",
  rev: SWING_REV_FOREST,
  parts: [
    { key: "core", label: "Course", max: 150, of: 1, item: "course", how: "all 150 for reaching the flag; short of it, up to 149 by how far you got" },
    { key: "time", label: "Time", max: 50, of: 1, item: "run", how: "a finished run: all 50 at the course\u2019s best time or faster, fewer the closer you are to 90 seconds" },
  ],
};
export function grStdParts(s: GrState): StdPart[] {
  return [
    stdPart(GR_STD_SPEC, "core", grCoursePoints(s), s.done ? "finished" : `${grShare(s)}% of the way`),
    stdPart(GR_STD_SPEC, "time", grTimePoints(s), s.done ? `${secs(s.done)} (best ${secs(s.best)})` : "not finished"),
  ];
}
export const grScore = (s: GrState): number => stdScore(grStdParts(s), s.acted === 1);
/** The band curve (liveBands.ts): the way covered, in per cent, on a straight line to the flag. */
export const GR_V24_BAND_CURVE = bandCurve([0, 100], [0, 150]);
export function grBandParts(s: GrState): BandParts {
  const parts = grStdParts(s), pct = grShare(s);
  return { units: pct, points: parts[0]!.points, bonus: parts[1]!.points, penalty: 0, finished: s.done > 0, text: `${pct}% of the way` };
}

export interface GrCheckpoint {
  tick: number;
  checksum: number;
}
export function grCheckpoint(s: GrState): GrCheckpoint {
  let h = 0x811c9dc5;
  for (const v of [s.tick, s.x, s.y, s.vx, s.vy, s.mode, s.on, s.ring, s.len, s.th, s.om, s.turns, s.reach, s.plant, s.wait, s.da, s.bx, s.by, s.far, s.done, s.falls, s.catches]) h = Math.imul(h ^ (v | 0), 0x01000193) ^ (h >>> 13);
  return { tick: s.tick, checksum: h >>> 0 };
}

/** The race as an arcade game. `best` is the dealt course's proved run (ticks). */
export function grapplerRaceGame(level: GrLevel, best: number, draw: ArcadeGame<GrState, ArcadeInputEvent | null>["draw"] = () => {}): ArcadeGame<GrState, ArcadeInputEvent | null> {
  return {
    key: `swing-forest-${level}`,
    runTicks: GR_RUN_TICKS,
    init: (seed) => grInit(seed, level, best),
    step: (state, input) => {
      const next = { ...state };
      grStep(next, input);
      return next;
    },
    isOver: (state) => state.done > 0 || state.tick >= GR_RUN_TICKS,
    score: grScore,
    draw,
    inputRanges: GR_INPUT_RANGES,
  };
}
