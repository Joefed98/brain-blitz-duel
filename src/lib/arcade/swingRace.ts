/**
 * Grappler's race through the jungle (swingRev 21, 22 Dec 2026; docs/gameplay/games/swing.md, docs/arcade-standard/swing.md
 * "swingRev 21"). Pure sim, no drawing: the jungle view paints it from the older stamps' state fields.
 *
 * Everyone swings the same seeded course to the line inside 90 seconds: about 45 rings, each one a choice. Hold to catch
 * the nearest ring ahead that is in reach, let go to fly, swipe to shorten or lengthen the vine. The speed of one swing
 * carries into the next. Seven kinds of challenge ask for different releases: a long crossing, a high catch over a rock,
 * a low way under a fallen trunk, a rising run of rings, a ring sliding on its rail, a narrow landing and a shortcut (a
 * low ring to grab early, or fly past it and take the far one). Falling in the river goes back to the last ring held;
 * on a tree-platform section, to the platform it started from. The pterodactyl sends its catch back the same way. The
 * clock runs on and nobody is out.
 *
 * The score: up to 149 for the furthest ring or platform held, or 150 at the line and up to 50 more for the time.
 *
 * One tick, in order: the input, the move, a landing, the line, then a fall, then the pterodactyl; so reaching the line on
 * the tick something else happens is the line. No press counts after the buzzer, but a flight already in the air is flown
 * out.
 */
import { clampInt, inputRange, isqrt, rngBelow, type ArcadeGame, type ArcadeInputEvent } from "./engine";
import { stdLine, stdPart, stdScore, stdSpeedInt, type StdPart, type StdSpec } from "./arcadeStandard";
import { bandCurve } from "./scoreBands";
import { ANG_PER_RAD, iatan2, icos, isin, TRIG_ONE } from "./trig";
import type { SwingLedge, SwingSlider, SwingSqueeze, SwingState } from "./swing";

const FP = 256;
export const SWING_REV_RACE = 21;
export type SwingRaceLevel = "easy" | "normal" | "hard" | "expert";
export const isSwingRace = (rev: number | null | undefined): boolean => (rev ?? 0) >= SWING_REV_RACE;
export const swingRaceLevelOf = (level: unknown): SwingRaceLevel => (level === "easy" || level === "hard" || level === "expert" ? level : "normal");

/** Trial numbers that hold at every level (docs/gameplay/games/swing.md). Speeds are px ×256 a tick. */
export const SR = {
  runTicks: 5400,
  worldH: 844,
  /** Px of jungle across the view: room for the ring held and the next one or two. */
  viewW: 480,
  body: 14 * FP,
  gravity: 77,
  maxFall: 12 * FP,
  topSpeed: 9 * FP,
  /** Each pass through the bottom of a swing adds this much (per cent, and at least so many px ×256 a tick). */
  pump: 10,
  pumpMin: 128,
  minRope: 24 * FP,
  /** A swipe: a fifth of the vine over this many ticks, between these shares (per cent) of its length at the catch. */
  reelTicks: 8,
  reelShort: 40,
  reelLong: 130,
  /** A press just out of reach still catches when a ring comes in reach this soon, if held. */
  buffer: 8,
  /** Leaving a platform: speed along the swing, and the walk to its middle. */
  kick: 8 * FP,
  walk: 6 * FP,
  ledgeThick: 10 * FP,
  /** After a fall: held still, then safe from the pterodactyl until this long after the fall. */
  hold: 24,
  safe: 90,
  /** Back on a ring: this vine, hanging this far behind it (16 units an angle step). */
  hangLen: 110 * FP,
  hangTh: 51900 * 16,
  /** The pterodactyl: how far behind it starts and is ever left, how far back a catch or a fall puts it, its beak. */
  chaseGap: 400 * FP,
  chaseLead: 560 * FP,
  chaseBack: 420 * FP,
  chaseReach: 34 * FP,
  /** The camera: how far across the view the ring held and the hero in flight sit (per cent), how many ticks of flight it looks ahead, the room left behind for a swing back, and the slack past the next catch (px). */
  camHeld: 32,
  camFly: 29,
  camLead: 12,
  camLeast: 22,
  camBack: 4 * FP,
  camAhead: 40,
  /** How gently it follows: a share of the way each tick (1 in so many), its top pace, and how gently that pace changes. */
  camPull: 7,
  camPace: 15 * FP,
  /** Its top pace after a fall (px a tick), and how near the edge a swing back may come before it follows (px). */
  camPan: 56 * FP,
  camEdge: 56 * FP,
  /** The most its pace may change in a tick when it is going the wrong way (px). */
  camBrake: 3 * FP,
  camEase: 5,
  /** The river. */
  river: 800,
} as const;

/**
 * swingRev 22 (the bigger Captain, 24 Dec 2026; docs/arcade-standard/swing.md "swingRev 22"): his body is 22 px either side
 * of its middle (swingRev 21: 14), so he is drawn half as big again and still hit by exactly what is drawn. The course
 * gives him exactly the same room: the vines hang 8 px higher over the same platforms, rocks and river, the trunks end
 * 16 px higher, the rocks and trunks are 16 px thinner, and the pterodactyl's beak reaches 8 px less far. So where his
 * middle may go is swingRev 21's to the pixel, 8 px higher: the same touches make the same run (swing-hero-check.ts).
 */
export const SWING_REV_HERO = 22;
export const SWING_HERO = { body: 22 * FP } as const;

/**
 * swingRev 23 (the swing that flows, 30 Dec 2026; docs/arcade-standard/swing.md "swingRev 23"). His body is 36 px either
 * side of its middle, on courses about half as long again laid out for it. A catch turns the flight into the swing without
 * losing its speed, the vines swing quicker, a release springs him up and on, and a press made early or a release a moment
 * after the swing has turned still counts.
 */
export const SWING_REV_FLOW = 23;
export const SWING_FLOW = {
  body: 36 * FP,
  /** The pull on a vine, the most speed (px ×256 a tick) and what a pass through the bottom adds. */
  gravity: 98,
  topSpeed: 10 * FP,
  pump: 12,
  pumpMin: 150,
  /** The share of the flight's speed a catch keeps at least (per cent). */
  carry: 88,
  /** A release's spring: up, and on (px ×256 a tick). */
  up: 230,
  on: 60,
  /** A release this many ticks after the swing turned back still goes on, at least this fast. */
  late: 9,
  lateOn: 3 * FP,
  /** An early press is kept this long. */
  buffer: 14,
  kick: 9 * FP,
  /** More room between the rings either side of a rock or a trunk (px). */
  wide: 40,
} as const;

/** One level's trial numbers (px, ticks). */
export interface SwingRaceCfg {
  /** How far a hand reaches. */
  reach: number;
  /** An ordinary swing, and a long crossing. */
  gap: readonly [number, number];
  long: readonly [number, number];
  /** Rings between two challenges. */
  rhythm: readonly [number, number];
  /** Half a narrow landing and half an ordinary platform. */
  narrow: number;
  platform: number;
  /** A sliding ring: how far each way and how long there and back. */
  slide: readonly [number, number];
  period: readonly [number, number];
  /** The challenges on the course, how many of each. */
  kinds: Readonly<Record<SwingRaceKind, number>>;
  /** The pterodactyl's pace (px ×256 a tick; 0: none) and the share of the course it appears at (per mille). */
  chase: number;
  chaseFrom: number;
  /** All of the speed at this time (ticks). */
  target: number;
}
export type SwingRaceKind = "long" | "high" | "low" | "rising" | "moving" | "narrow" | "shortcut";
export const SWING_RACE_KINDS: readonly SwingRaceKind[] = ["long", "high", "low", "rising", "moving", "narrow", "shortcut"];
export const SWING_RACE_LEVELS: Readonly<Record<SwingRaceLevel, SwingRaceCfg>> = {
  easy: { reach: 165, gap: [180, 215], long: [250, 270], rhythm: [1, 2], narrow: 40, platform: 48, slide: [0, 0], period: [200, 240], kinds: { long: 3, high: 0, low: 0, rising: 2, moving: 0, narrow: 3, shortcut: 4 }, chase: 0, chaseFrom: 1000, target: 3300 },
  normal: { reach: 135, gap: [185, 225], long: [255, 280], rhythm: [0, 2], narrow: 28, platform: 42, slide: [30, 45], period: [180, 240], kinds: { long: 2, high: 2, low: 2, rising: 2, moving: 2, narrow: 2, shortcut: 3 }, chase: 400, chaseFrom: 750, target: 3000 },
  hard: { reach: 125, gap: [195, 235], long: [265, 290], rhythm: [0, 2], narrow: 23, platform: 36, slide: [35, 55], period: [160, 210], kinds: { long: 2, high: 2, low: 2, rising: 2, moving: 4, narrow: 2, shortcut: 3 }, chase: 420, chaseFrom: 0, target: 3120 },
  expert: { reach: 118, gap: [200, 240], long: [275, 300], rhythm: [0, 1], narrow: 20, platform: 32, slide: [40, 60], period: [140, 190], kinds: { long: 3, high: 3, low: 3, rising: 2, moving: 5, narrow: 2, shortcut: 3 }, chase: 500, chaseFrom: 0, target: 3300 },
};

/** swingRev 23's courses: about half as many challenges again, wider apart, with a longer hand to match. */
const flowCfg = (c: SwingRaceCfg, kinds: SwingRaceCfg["kinds"], target: number): SwingRaceCfg => ({
  ...c, reach: c.reach + 20, gap: [c.gap[0] + 12, c.gap[1] + 12], long: [c.long[0] + 14, c.long[1] + 14], narrow: c.narrow + 12, platform: c.platform + 14, kinds, target,
});
export const SWING_FLOW_LEVELS: Readonly<Record<SwingRaceLevel, SwingRaceCfg>> = {
  easy: flowCfg(SWING_RACE_LEVELS.easy, { long: 5, high: 0, low: 0, rising: 3, moving: 0, narrow: 4, shortcut: 5 }, 3700),
  normal: flowCfg(SWING_RACE_LEVELS.normal, { long: 4, high: 3, low: 3, rising: 3, moving: 3, narrow: 3, shortcut: 4 }, 3300),
  hard: flowCfg(SWING_RACE_LEVELS.hard, { long: 4, high: 3, low: 3, rising: 3, moving: 5, narrow: 3, shortcut: 4 }, 3200),
  expert: flowCfg(SWING_RACE_LEVELS.expert, { long: 5, high: 4, low: 4, rising: 3, moving: 6, narrow: 3, shortcut: 4 }, 3200),
};

/** A rock or trunk: the body may not touch it (1/256 px). Rocks stand in the river, trunks hang from the canopy. */
export interface SwingRaceBlock {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
}
/** Where a fall goes back to. */
interface Home {
  /** The ring (or -1) or the platform (or -1). */
  ring: number;
  ledge: number;
}
/** swingRev 21's own fields on the shared Swing state (`race`; absent on every older stamp). */
export interface SwingRaceFields {
  level: SwingRaceLevel;
  /** Rocks and trunks, in course order. */
  blocks: SwingRaceBlock[];
  /** For each ring, the platform its section starts from (-1: open swinging). */
  from: number[];
  /** The kind of challenge each ring belongs to ("" for an ordinary swing); help for the checks and the run map. */
  kinds: string[];
  /** A shortcut's low ring (skipping it is the direct way). */
  low: number[];
  /** Half his body (swingRev 22 and later; absent: SR.body). */
  body?: number;
  startX: number;
  finishX: number;
  home: Home;
  /** The furthest ring or platform held (its x). */
  best: number;
  finishTick: number | null;
  /** The held press still waiting for a ring (ticks left), and the ring just let go of. */
  want: number;
  /** Safe from the pterodactyl until this tick. */
  safeTo: number;
  camV: number;
  camTo: number;
  falls: number;
  /** Why the last fall was (0 none, 1 river, 2 rock or trunk, 3 the pterodactyl). */
  why: number;
  skips: number;
  bestStreak: number;
  /** 1 on swingRev 23: its own numbers. */
  flow?: 1;
}
export type SwingRaceState = SwingState & { race: SwingRaceFields };
export const isSwingRaceState = (s: object | null | undefined): s is SwingRaceState => !!(s as { race?: unknown } | null | undefined)?.race;
/** Half the body a state plays with. */
export const raceBodyOf = (s: { race: SwingRaceFields }): number => s.race.body ?? SR.body;
/** The highest his middle goes: as high among the leaves over the vines at either size. */
export const raceRoofOf = (s: { race: SwingRaceFields }): number => 2 * SR.body - raceBodyOf(s);
/** How far ahead of its place the pterodactyl's beak is. */
export const raceBeakOf = (s: { race: SwingRaceFields }): number => SR.chaseReach + SR.body - raceBodyOf(s);
export const swingRaceCfg = (s: SwingRaceState): SwingRaceCfg => raceCfgOf(s.race);
const raceCfgOf = (r: Pick<SwingRaceFields, "level" | "flow">): SwingRaceCfg => (r.flow ? SWING_FLOW_LEVELS : SWING_RACE_LEVELS)[r.level];

/* ================================ Moving ================================ */

/** What the flight and swing rules move: a slice of the state, so a planner can look ahead with it. */
export type RaceBody = Pick<SwingState, "x" | "y" | "vx" | "vy" | "rope" | "len" | "th" | "om" | "grabLen" | "reelTo" | "reelLeft" | "pumps"> & {
  /** 1 on swingRev 23, and the ticks since the swing last turned back from going on. */
  flow?: 1;
  turn?: number;
};
const SUB = 16;
const TURN = 65536 * SUB;
const KANG = SUB * ANG_PER_RAD;
const signed = (th: number): number => (th >= TURN / 2 ? th - TURN : th);

function capped(b: RaceBody): void {
  const max = Math.trunc(((b.flow ? SWING_FLOW.topSpeed : SR.topSpeed) * KANG) / b.len);
  b.om = clampInt(b.om, -max, max);
}
function place(b: RaceBody, ax: number, ay: number): void {
  const t = b.th >> 4;
  b.x = ax + Math.trunc((b.len * isin(t)) / TRIG_ONE);
  b.y = ay + Math.trunc((b.len * icos(t)) / TRIG_ONE);
}
/** Taking hold of ring `i` at (ax, ay): the part of the speed along the swing carries on. */
export function raceCatch(b: RaceBody, i: number, ax: number, ay: number): void {
  const dx = b.x - ax, dy = b.y - ay;
  b.len = Math.max(SR.minRope, isqrt(dx * dx + dy * dy));
  const t = iatan2(dx, dy);
  b.th = t * SUB;
  b.om = Math.trunc(((b.vx * icos(t) - b.vy * isin(t)) * SUB * ANG_PER_RAD) / (TRIG_ONE * b.len));
  if (b.flow) {
    // The flight turns into the swing: nearly all of its speed goes on round, never a dead stop at the vine's end.
    const least = Math.trunc((Math.trunc((isqrt(b.vx * b.vx + b.vy * b.vy) * SWING_FLOW.carry) / 100) * KANG) / b.len);
    if (Math.abs(b.om) < least) b.om = b.om < 0 && b.vx < 0 ? -least : least;
    b.turn = 0;
  }
  b.rope = i;
  b.grabLen = b.len;
  b.reelTo = b.len;
  b.reelLeft = 0;
  b.pumps = 0;
  capped(b);
  place(b, ax, ay);
}
export function raceKick(b: RaceBody): void {
  b.om += Math.trunc(((b.flow ? SWING_FLOW.kick : SR.kick) * KANG) / b.len);
  capped(b);
}
export function raceLetGo(b: RaceBody): void {
  const t = b.th >> 4;
  const k = TRIG_ONE * SUB * ANG_PER_RAD;
  b.vx = Math.trunc((b.len * icos(t) * b.om) / k);
  b.vy = Math.trunc((-b.len * isin(t) * b.om) / k);
  if (b.flow) {
    // A release a moment after the swing turned is the top of the swing's; and every release on the way on springs.
    if (b.om <= 0 && (b.turn ?? 0) > 0 && b.turn! <= SWING_FLOW.late) [b.vx, b.vy] = [SWING_FLOW.lateOn, -SWING_FLOW.up];
    else if (b.vx > 0) [b.vx, b.vy] = [b.vx + SWING_FLOW.on, b.vy - SWING_FLOW.up];
    b.turn = 0;
  }
  b.rope = -1;
  b.reelLeft = 0;
}
export function raceReel(b: RaceBody, up: boolean): void {
  if (b.rope < 0) return;
  const to = up ? Math.max(Math.trunc((b.grabLen * SR.reelShort) / 100), Math.trunc((b.len * 80) / 100)) : Math.min(Math.trunc((b.grabLen * SR.reelLong) / 100), Math.trunc((b.len * 120) / 100));
  b.reelTo = Math.max(SR.minRope, to);
  b.reelLeft = SR.reelTicks;
}
/** One tick on the vine at (ax, ay), or in the air. */
export function raceMove(b: RaceBody, ax: number, ay: number, roof: number = SR.body): void {
  if (b.rope < 0) {
    b.vy = Math.min(SR.maxFall, b.vy + SR.gravity);
    b.x += b.vx;
    b.y += b.vy;
    if (b.y < roof) {
      b.y = roof;
      if (b.vy < 0) b.vy = 0;
    }
    return;
  }
  const was = b.om;
  b.om -= Math.trunc(((b.flow ? SWING_FLOW.gravity : SR.gravity) * isin(b.th >> 4) * SUB * ANG_PER_RAD) / (TRIG_ONE * b.len));
  if (b.reelLeft > 0) {
    // A shorter vine swings faster (its length squared times its turning speed stays the same).
    const old = b.len;
    b.len += Math.trunc((b.reelTo - b.len) / b.reelLeft);
    b.reelLeft -= 1;
    b.om = Math.trunc((b.om * old * old) / (b.len * b.len));
  }
  const s0 = signed(b.th);
  b.th = (b.th + b.om) & (TURN - 1);
  const s1 = signed(b.th);
  if (b.om !== 0 && s0 < 0 !== s1 < 0 && Math.abs(s0) < TURN / 4 && Math.abs(s1) < TURN / 4) {
    const add = Math.max(1, Math.trunc(((b.flow ? SWING_FLOW.pumpMin : SR.pumpMin) * KANG) / b.len), Math.trunc((Math.abs(b.om) * (b.flow ? SWING_FLOW.pump : SR.pump)) / 100));
    b.om += b.om > 0 ? add : -add;
    b.pumps += 1;
  }
  if (b.flow) b.turn = was > 0 && b.om <= 0 ? 1 : b.om > 0 || !b.turn ? 0 : b.turn + 1;
  capped(b);
  place(b, ax, ay);
}

export type RaceView = Pick<SwingState, "anchors" | "ledges" | "sliders" | "slideLock"> & { race: SwingRaceFields };
/** Where ring `i` is on state tick `tick`: a sliding ring runs along its rail until someone holds it. */
export function raceRingAt(s: Pick<SwingState, "anchors" | "sliders" | "slideLock">, i: number, tick: number): { x: number; y: number } {
  const a = s.anchors[i]!;
  const list = s.sliders;
  if (!list) return a;
  for (let n = 0; n < list.length; n++) {
    const sl = list[n]!;
    if (sl.i !== i) continue;
    if ((s.slideLock ?? 0) & (1 << n)) return a;
    const p = sl.period;
    const ph = (((tick + sl.off) % p) + p) % p;
    const tri = ph < p / 2 ? ph : p - ph;
    return { x: sl.x + Math.trunc((sl.amp * (4 * tri - p)) / p), y: a.y };
  }
  return a;
}
/** The ring a press at (x, y) takes: the nearest in reach at or ahead of the hero, else the nearest behind; -1 for none. */
export function raceTarget(s: RaceView, x: number, y: number, tick: number): number {
  const reach = raceCfgOf(s.race).reach * FP;
  let ahead = -1, aheadD = reach * reach, behind = -1, behindD = reach * reach;
  for (let i = 0; i < s.anchors.length; i++) {
    const home = s.anchors[i]!.x;
    if (home < x - 2 * reach) continue;
    if (home > x + 2 * reach) break;
    const a = raceRingAt(s, i, tick);
    const dx = a.x - x, dy = a.y - y;
    const d = dx * dx + dy * dy;
    if (dx >= 0) {
      if (d <= aheadD) {
        aheadD = d;
        ahead = i;
      }
    } else if (d <= behindD) {
      behindD = d;
      behind = i;
    }
  }
  return ahead >= 0 ? ahead : behind;
}
/** Whether the body at (x, y) touches a rock or a trunk. */
export function raceBlocked(blocks: readonly SwingRaceBlock[], x: number, y: number, body: number = SR.body): boolean {
  for (const b of blocks) {
    if (b.x0 > x + body) break;
    if (x + body > b.x0 && x - body < b.x1 && y + body > b.y0 && y - body < b.y1) return true;
  }
  return false;
}
/** The platform a body falling from `py` to `y` at `x` lands on, or -1. */
export function raceLanding(ledges: readonly SwingLedge[], x: number, py: number, y: number, body: number = SR.body): number {
  for (let i = 0; i < ledges.length; i++) {
    const l = ledges[i]!;
    if (Math.abs(x - l.x) <= l.half && py + body <= l.top && y + body >= l.top) return i;
  }
  return -1;
}

/* ================================= Step ================================= */

function secure(s: SwingRaceState, x: number): void {
  if (x > s.race.best) s.race.best = x;
}
function hang(s: SwingRaceState, ring: number): void {
  const a = s.anchors[ring]!;
  Object.assign(s, { vx: 0, vy: 0, rope: ring, len: SR.hangLen, grabLen: SR.hangLen, reelTo: SR.hangLen, reelLeft: 0, th: SR.hangTh, om: 0, pumps: 0, ledgeOn: -1 });
  place(s, a.x, a.y);
  // Never set down inside a rock or trunk: straight under the ring if the usual place is one.
  if (raceBlocked(s.race.blocks, s.x, s.y, raceBodyOf(s))) {
    s.th = 0;
    place(s, a.x, a.y);
  }
}
function back(s: SwingRaceState, why: number): void {
  const { ring, ledge } = s.race.home;
  if (ledge >= 0) {
    const l = s.ledges![ledge]!;
    Object.assign(s, { x: l.x, y: l.top - raceBodyOf(s), vx: 0, vy: 0, rope: -1, om: 0, reelLeft: 0, ledgeOn: ledge });
  } else hang(s, ring);
  s.ledgeHold = 0;
  if (s.race.flow) s.turn = 0;
  s.respawn = SR.hold;
  s.restarts = (s.restarts ?? 0) + 1;
  s.missTick = s.tick;
  s.grabTick = s.tick;
  s.streak = 0;
  s.race.want = 0;
  s.race.why = why;
  s.race.falls += why === 3 ? 0 : 1;
  s.race.safeTo = s.tick + SR.safe;
  if ((s.chaseX ?? 0) !== 0) s.chaseX = Math.min(s.chaseX!, s.x - SR.chaseBack);
}
function grab(s: SwingRaceState, target: number, at: number): void {
  const a = raceRingAt(s, target, at);
  const n = (s.sliders ?? []).findIndex((sl) => sl.i === target);
  if (n >= 0 && !((s.slideLock ?? 0) & (1 << n))) {
    s.anchors = s.anchors.slice();
    s.anchors[target] = a;
    s.slideLock = (s.slideLock ?? 0) | (1 << n);
  }
  const standing = (s.ledgeOn ?? -1) >= 0;
  if (s.rope >= 0) raceLetGo(s);
  raceCatch(s, target, a.x, a.y);
  if (standing) {
    s.ledgeOn = -1;
    raceKick(s);
  }
  s.grabTick = s.tick;
  s.race.want = 0;
  if (target > (s.bestHook ?? -1)) {
    if (target > (s.bestHook ?? -1) + 1 && s.race.low.includes(target - 1)) s.race.skips += 1;
    s.bestHook = target;
    s.streak = (s.streak ?? 0) + 1;
    s.race.bestStreak = Math.max(s.race.bestStreak, s.streak);
  }
  // On a platform section the platform it starts from stays the way back; anywhere else it is this ring.
  const from = s.race.from[target]!;
  if (from < 0 || s.race.home.ledge !== from) s.race.home = { ring: target, ledge: -1 };
  secure(s, a.x);
}
function land(s: SwingRaceState, i: number): void {
  const l = s.ledges![i]!;
  s.y = l.top - raceBodyOf(s);
  s.vx = 0;
  s.vy = 0;
  s.ledgeHold = 0;
  s.ledgeOn = i;
  s.race.want = 0;
  s.race.home = { ring: -1, ledge: i };
  secure(s, l.x);
  if (i === s.ledges!.length - 1) finish(s);
}
function finish(s: SwingRaceState): void {
  s.race.finishTick = s.tick;
  s.race.best = s.race.finishX;
  s.ended = 1;
  s.endedTick = s.tick;
}
/** The move, a landing, the line and a fall; true when the hero fell. */
function moved(s: SwingRaceState): number {
  const py = s.y;
  const a = s.rope >= 0 ? s.anchors[s.rope]! : null;
  raceMove(s, a ? a.x : 0, a ? a.y : 0, raceRoofOf(s));
  if (s.x >= s.race.finishX) {
    finish(s);
    return 0;
  }
  if (s.rope < 0 && s.vy > 0) {
    const i = raceLanding(s.ledges!, s.x, py, s.y, raceBodyOf(s));
    if (i >= 0) {
      land(s, i);
      return 0;
    }
  }
  if (s.y + raceBodyOf(s) >= SR.river * FP) return 1;
  return raceBlocked(s.race.blocks, s.x, s.y, raceBodyOf(s)) ? 2 : 0;
}

export function swingRaceStep(state: SwingRaceState, input: ArcadeInputEvent | null): SwingRaceState {
  const s: SwingRaceState = { ...state, tick: state.tick + 1, race: { ...state.race } };
  if (s.ended) return s;
  if (input) s.acted = 1;
  let why = 0;
  if ((s.respawn ?? 0) > 0) s.respawn = s.respawn! - 1;
  else {
    const press = input !== null && input.k === 12 && input.a === 1;
    const release = input !== null && input.k === 12 && input.a !== 1;
    const on = s.ledgeOn ?? -1;
    if (on >= 0) {
      // On a platform: to its middle first; a press on the way waits until then.
      const mid = s.ledges![on]!.x;
      if (s.x !== mid) s.x += clampInt(mid - s.x, -SR.walk, SR.walk);
      if (press) s.ledgeHold = 1;
      if (release) s.ledgeHold = 0;
      if (s.ledgeHold && s.x === mid) {
        const target = raceTarget(s, s.x, s.y, state.tick);
        s.ledgeHold = 0;
        if (target >= 0) grab(s, target, state.tick);
      }
    } else {
      if (press) s.race.want = s.race.flow ? SWING_FLOW.buffer : SR.buffer;
      if (release) {
        s.race.want = 0;
        if (s.rope >= 0) raceLetGo(s);
      }
      if (s.race.want > 0) {
        const target = raceTarget(s, s.x, s.y, state.tick);
        if (target >= 0) grab(s, target, state.tick);
        else s.race.want -= 1;
      }
      if (input && input.k === 4) raceReel(s, input.a === 0);
    }
    if ((s.ledgeOn ?? -1) < 0) why = moved(s);
  }
  if (s.x > s.maxX) s.maxX = s.x;
  if (why) back(s, why);
  if (!s.ended) chase(s);
  camera(s);
  if (!s.ended && s.tick >= SR.runTicks) {
    // The buzzer: a flight already in the air is flown out (no more presses).
    while (s.rope < 0 && (s.ledgeOn ?? -1) < 0 && !(s.respawn ?? 0) && !s.ended) if (moved(s)) break;
    s.ended = 1;
    if (s.race.finishTick !== null) s.race.finishTick = s.tick;
    s.endedTick = s.tick;
  }
  return s;
}

function chase(s: SwingRaceState): void {
  const cfg = swingRaceCfg(s);
  if (!cfg.chase) return;
  const r = s.race;
  if ((s.chaseX ?? 0) === 0) {
    if (r.best < r.startX + Math.trunc(((r.finishX - r.startX) * cfg.chaseFrom) / 1000) || (r.best === r.startX && s.ledgeOn === 0)) return;
    s.chaseX = s.x - SR.chaseGap;
    s.chaseY = s.y;
    r.safeTo = Math.max(r.safeTo, s.tick);
    return;
  }
  // It waits while the hero is set down again, and is never left far behind.
  if (s.tick >= r.safeTo) s.chaseX = Math.max(s.chaseX! + cfg.chase, s.x - SR.chaseLead);
  s.chaseY = s.chaseY! + clampInt(Math.trunc((s.y - s.chaseY!) / 4), -3 * FP, 3 * FP);
  if (s.tick >= r.safeTo && s.chaseX! + raceBeakOf(s) >= s.x - raceBodyOf(s)) {
    s.caught = (s.caught ?? 0) + 1;
    back(s, 3);
  }
}

/** The camera (display only, kept with the state so every view shows the same): it eases after the ring held or the hero in the air and never jumps. */
function camera(s: SwingRaceState): void {
  const w = SR.viewW * FP;
  const r = s.race;
  const at = (pct: number) => Math.trunc((w * pct) / 100);
  const on = s.ledgeOn ?? -1;
  let to: number;
  if (s.rope >= 0 || on >= 0) {
    // Still on a ring or a platform: it stays put through the swing, with the next catch or landing in the view.
    const x = on >= 0 ? s.ledges![on]!.x : s.anchors[s.rope]!.x;
    const next = raceNextX(s, x);
    // (Never so far on that a swing back leaves the view.)
    const least = on >= 0 ? at(SR.camLeast) : Math.max(at(SR.camLeast), Math.min(s.len, SR.hangLen + 50 * FP) + SR.camBack);
    // (Where it already shows that, it settles where it is rather than going back; after a fall it goes all the way back.)
    to = clampInt(Math.max(next + SR.camAhead * FP - w, s.tick < r.safeTo ? 0 : s.camX), x - Math.max(at(SR.camHeld), least), x - least);
    r.camTo = to;
  } else {
    // In the air it only ever moves on, unless he flies backwards to the edge of the view.
    to = s.vx < 0 ? Math.min(r.camTo, s.x - at(SR.camLeast) + SR.camLead * s.vx) : Math.max(r.camTo, s.x - at(SR.camFly) + SR.camLead * s.vx);
    r.camTo = to;
  }
  // (Whatever comes next, he never gets near the edge behind him: a long swing back brings the view along in good time.)
  to = Math.min(to, s.x - SR.camEdge + SR.camLead * Math.min(0, s.vx));
  // A spring without overshoot: speed changes by a little each tick.
  const want = clampInt(Math.trunc((to - s.camX) / SR.camPull), -SR.camPace, SR.camPace);
  // After a fall it pans back to the hero in the time they are held still, slowing all the way to a stop as it ends.
  if ((s.respawn ?? 0) > 0) r.camV = clampInt(Math.trunc((2 * (to - s.camX)) / (s.respawn! + 1)), -SR.camPan, SR.camPan);
  // (Going the wrong way it brakes harder than it ever gathers pace.)
  else if ((want < 0 && r.camV > 0) || (want > 0 && r.camV < 0)) r.camV += clampInt(want - r.camV, -SR.camBrake, SR.camBrake);
  else r.camV += clampInt(Math.trunc((want - r.camV) / SR.camEase), -FP, FP);
  if (Math.abs(to - s.camX) < 12 && Math.abs(r.camV) < 12) r.camV = 0;
  s.camX += r.camV;
  // Never let the hero out of the view (after a fall it pans back while they are held still).
  if ((s.respawn ?? 0) > 0) return;
  const lo = s.x - (w - 60 * FP), hi = s.x - 34 * FP;
  if (s.camX < lo) s.camX = lo;
  if (s.camX > hi) s.camX = hi;
}
/** The far edge of what comes next after x: the next ring (a shortcut's far one too) or platform. */
export function raceNextX(s: SwingRaceState, x: number): number {
  let next = x;
  for (let i = 0; i < s.anchors.length; i++) {
    const a = s.sliders?.find((sl) => sl.i === i && !((s.slideLock ?? 0) & (1 << s.sliders!.indexOf(sl))));
    const ax = a ? a.x + a.amp : s.anchors[i]!.x;
    if (ax <= x + 8 * FP) continue;
    next = ax;
    if (s.race.low.includes(i)) continue;
    break;
  }
  for (const l of s.ledges!) if (l.x > x + 8 * FP && (next === x || l.x < next)) return l.x + l.half;
  return next;
}

/* ================================ Course ================================ */

interface Draft {
  anchors: { x: number; y: number }[];
  ledges: SwingLedge[];
  blocks: SwingRaceBlock[];
  sliders: SwingSlider[];
  from: number[];
  kinds: string[];
  low: number[];
}
const LEVEL_SALT: Record<SwingRaceLevel, number> = { easy: 0x1d3a7c15, normal: 0x2b9e4f61, hard: 0x37c5d08b, expert: 0x4f12e6a3 };
const START = 600;

/** The course of a seed at a level, in 1/256 px: the same rings, platforms, rocks and rails for everyone. */
export function swingRaceCourse(seed: number, level: SwingRaceLevel, rev: number = SWING_REV_RACE): Draft & { startX: number; finishX: number } {
  const c = raceCourse(seed, level, rev >= SWING_REV_FLOW);
  if (rev < SWING_REV_HERO) return c;
  const more = (rev >= SWING_REV_FLOW ? SWING_FLOW : SWING_HERO).body - SR.body;
  return {
    ...c,
    anchors: c.anchors.map((a) => ({ x: a.x, y: a.y - more })),
    blocks: c.blocks.map((b) => ({ x0: b.x0 + more, x1: b.x1 - more, y0: b.y0, y1: b.y0 === 0 ? b.y1 - 2 * more : b.y1 })),
  };
}
function raceCourse(seed: number, level: SwingRaceLevel, flow = false): Draft & { startX: number; finishX: number } {
  const cfg = (flow ? SWING_FLOW_LEVELS : SWING_RACE_LEVELS)[level];
  // swingRev 23: the bigger body needs more way past a rock or trunk, and a thicker one is left once its room is given.
  const wider = flow ? SWING_FLOW.wide : 0;
  let rng = (seed ^ LEVEL_SALT[level]) | 0;
  const below = (n: number): number => {
    const d = rngBelow(rng, n);
    rng = d.state;
    return d.value;
  };
  const from = (lo: number, hi: number): number => lo + below(hi - lo + 1);
  const pick = (r: readonly [number, number]): number => from(r[0], r[1]);
  const c: Draft = { anchors: [], ledges: [], blocks: [], sliders: [], from: [], kinds: [], low: [] };
  let section = -1;
  let kind = "";
  // The hero's place for the next piece: on ring (x, y), or on a platform at x with its rings' height y.
  let x = START, y = 370;
  const ring = (nx: number, ny: number, lowest = 480): void => {
    x = nx;
    y = clampInt(ny, 230, lowest);
    c.anchors.push({ x: x * FP, y: y * FP });
    c.from.push(section);
    c.kinds.push(kind);
  };
  const ledge = (lx: number, top: number, half: number): void => {
    c.ledges.push({ x: lx * FP, top: top * FP, half: half * FP, kind: 0, section: c.ledges.length, order: 0, crumble: 0 });
    x = lx;
  };
  /** Off a platform: the first ring, up and ahead within reach. */
  const off = (): void => {
    const top = c.ledges[c.ledges.length - 1]!.top / FP;
    const dx = Math.trunc((cfg.reach * 58) / 100) + below(9);
    ring(x + dx, top - 14 - Math.trunc((cfg.reach * 66) / 100) - below(9));
  };
  /** Back up to an ordinary height, a little at each ring. */
  const climb = (): void => {
    while (y > 400) ring(x + from(cfg.gap[0] - 10, cfg.gap[0] + 10), y - from(35, 58));
  };
  const swing = (): void => ring(x + pick(cfg.gap), clampInt(y + from(-45, 45), Math.min(y, 320), 440));

  const build: Record<SwingRaceKind, () => void> = {
    long: () => ring(x + pick(cfg.long), y + from(5, 40)),
    high: () => {
      // A rock stands in the way at the height of a flat flight: leave late, on the way up.
      if (y < 380) ring(x + pick(cfg.gap), from(400, 440));
      const x0 = x + 112 + below(8), wide = from(24, 32) + wider;
      c.blocks.push({ x0: x0 * FP, x1: (x0 + wide) * FP, y0: (y + from(66, 76)) * FP, y1: SR.worldH * FP });
      ring(x + from(198, 212) + wider, y - from(54, 70));
    },
    low: () => {
      // A trunk hangs in the way of a high one: leave early, low and flat.
      climb();
      const x0 = x + 96 + below(10), wide = from(30, 42) + wider;
      c.blocks.push({ x0: x0 * FP, x1: (x0 + wide) * FP, y0: 0, y1: (y + from(44, 56)) * FP });
      ring(x + from(196, 216) + wider, y + from(45, 70));
    },
    rising: () => {
      if (y < 400) ring(x + pick(cfg.gap), from(420, 450));
      for (let n = 0; n < 3; n++) ring(x + from(168, 190), y - from(44, 58));
    },
    moving: () => {
      const amp = pick(cfg.slide), period = 2 * Math.trunc(pick(cfg.period) / 2);
      swing();
      c.sliders.push({ i: c.anchors.length - 1, x: x * FP, amp: amp * FP, period, off: below(period) });
    },
    narrow: () => {
      // Off the vines on to a platform; over two rings; on to a narrow one.
      ledge(x + from(165, 190), clampInt(y + from(150, 175), 480, 570), cfg.platform);
      section = c.ledges.length - 1;
      off();
      swing();
      section = -1;
      ledge(x + from(165, 190), clampInt(y + from(150, 175), 480, 570), cfg.narrow);
      off();
    },
    shortcut: () => {
      // A ring well below, safe to grab early; past it, the far one is in reach of a long flight. The way by the low ring
      // is always the slower one, however well it is swung (swing-race-deal.ts proves it for every shortcut dealt).
      climb();
      const far = x + pick(cfg.long) + 2, level0 = y;
      ring(x + from(175, 185), y + from(115, 127), 570);
      c.low.push(c.anchors.length - 1);
      ring(far, level0 + from(15, 29));
    },
  };

  ledge(START, 560, cfg.platform);
  off();
  // The challenges in a drawn order: never the same twice running, an ordinary swing or two between them.
  const left = { ...cfg.kinds };
  let last = "";
  for (let total = SWING_RACE_KINDS.reduce((a, k) => a + left[k], 0); total > 0; total--) {
    kind = "";
    for (let n = pick(cfg.rhythm); n > 0; n--) swing();
    const most = Math.max(...SWING_RACE_KINDS.filter((k) => k !== last).map((k) => left[k]));
    const able = SWING_RACE_KINDS.filter((k) => left[k] > 0 && k !== last && left[k] >= most - 1);
    const next = able.length ? able[below(able.length)]! : (last as SwingRaceKind);
    kind = next;
    build[next]();
    left[next] -= 1;
    last = next;
  }
  kind = "";
  swing();
  // The last platform, across the line.
  ledge(x + from(180, 200), clampInt(y + 165, 480, 570), 60);
  return { ...c, startX: START * FP, finishX: x * FP - 40 * FP };
}

const COL = 40;
export function swingRaceInit(seed: number, level: SwingRaceLevel, rev: number = SWING_REV_RACE): SwingRaceState {
  const c = swingRaceCourse(seed, level, rev);
  const body = rev < SWING_REV_HERO ? SR.body : rev < SWING_REV_FLOW ? SWING_HERO.body : SWING_FLOW.body;
  const first = c.ledges[0]!;
  const cols = Math.trunc((c.finishX / FP + 1400) / COL) + 2;
  const camX = first.x - Math.trunc((SR.viewW * FP * SR.camLeast) / 100);
  const s: SwingRaceState = {
    x: first.x, y: first.top - body, vx: 0, vy: 0, rope: -1, len: SR.minRope, th: 0, om: 0, grabLen: SR.minRope, reelTo: 0, reelLeft: 0, pumps: 0,
    tick: 0, rng: seed | 0, camX, maxX: first.x, grabTick: 0, ended: 0, endedTick: 0,
    ceil: Array.from({ length: cols }, (_, i) => (52 + ((i * 7) % 5) * 6) * FP),
    floor: Array.from({ length: cols }, () => SR.river * FP),
    anchors: c.anchors, spikes: [], worldW: SR.viewW, worldH: SR.worldH,
    ledges: c.ledges, ledgeOn: 0, ledgeHold: 0, squeezes: [] as SwingSqueeze[], sliders: c.sliders, slideLock: 0, slide: 1, big: 1, dark: 2,
    streak: 0, bestHook: -1, restarts: 0, respawn: 0, missTick: 0, caught: 0, chaseX: 0, chaseY: 0,
    acted: 0,
    ...(rev >= SWING_REV_FLOW ? { flow: 1 as const, turn: 0 } : {}),
    race: {
      level, blocks: c.blocks, from: c.from, kinds: c.kinds, low: c.low, ...(body === SR.body ? {} : { body }), startX: c.startX, finishX: c.finishX, home: { ring: -1, ledge: 0 }, best: c.startX, finishTick: null,
      want: 0, safeTo: 0, camV: 0, camTo: camX, falls: 0, why: 0, skips: 0, bestStreak: 0, ...(rev >= SWING_REV_FLOW ? { flow: 1 as const } : {}),
    },
  } as SwingRaceState;
  return s;
}

/* ================================= Score ================================ */

export const SWING_RACE_FINISH = 150;
export const SWING_RACE_SPEED = 50;
/** The course in equal parts, so the core moves in whole steps of its line. */
export const SWING_RACE_OF = 1000;
export const SWING_RACE_STD_SPEC: StdSpec = {
  field: "swingRev",
  rev: SWING_REV_RACE,
  parts: [
    { key: "core", label: "Course", max: SWING_RACE_FINISH, how: "the share of the course behind the furthest vine or platform you held, all of it only over the line" },
    { key: "pace", label: "Speed", max: SWING_RACE_SPEED, how: "for a finish, more the sooner you cross the line" },
  ],
};
/** swingRev 22: the same parts under its own stamp. */
export const SWING_HERO_STD_SPEC: StdSpec = { ...SWING_RACE_STD_SPEC, rev: SWING_REV_HERO };
/** swingRev 23: the same parts again. */
export const SWING_FLOW_STD_SPEC: StdSpec = { ...SWING_RACE_STD_SPEC, rev: SWING_REV_FLOW };
export const SWING_V21_BAND_CURVE = bandCurve([0, 1], [0, SWING_RACE_FINISH]);
export const swingRaceWon = (s: SwingRaceState): boolean => s.race.finishTick !== null;
/** The share of the course held, in `of` parts (the race strip's progress). */
export const swingRaceShare = (s: SwingRaceState, of: number): number => clampInt(Math.trunc((of * (s.race.best - s.race.startX)) / Math.max(1, s.race.finishX - s.race.startX)), 0, of);

/** What the result and the reveal read off a finished run. */
export function swingRaceCount(s: SwingRaceState) {
  return { finishTick: s.race.finishTick, permille: swingRaceWon(s) ? SWING_RACE_OF : Math.min(swingRaceShare(s, SWING_RACE_OF), SWING_RACE_OF - 1), falls: s.race.falls, caught: s.caught ?? 0, skips: s.race.skips, skipTotal: s.race.low.length, bestStreak: s.race.bestStreak };
}

const secs = (t: number): string => (Math.trunc((t * 10) / 60) / 10).toFixed(1);
export function swingRaceStdParts(s: SwingRaceState): StdPart[] {
  const cfg = swingRaceCfg(s);
  const won = swingRaceWon(s);
  const at = won ? SWING_RACE_OF : Math.min(swingRaceShare(s, SWING_RACE_OF), SWING_RACE_OF - 1);
  return [
    stdPart(SWING_RACE_STD_SPEC, "core", stdLine(SWING_RACE_FINISH, at, SWING_RACE_OF), won ? "over the line" : `${Math.trunc(at / 10)} % of the course`),
    stdPart(SWING_RACE_STD_SPEC, "pace", won ? stdSpeedInt(SWING_RACE_SPEED, s.race.finishTick!, cfg.target, SR.runTicks) : 0, won ? `${secs(s.race.finishTick!)} s, target ${secs(cfg.target)} s` : "no finish"),
  ];
}
export const swingRaceScore = (s: SwingRaceState): number => stdScore(swingRaceStdParts(s), Boolean(s.acted));

/* ================================= Game ================================= */

function game(level: SwingRaceLevel, rev: number = SWING_REV_RACE): ArcadeGame<SwingState, ArcadeInputEvent | null> {
  return {
    key: "swing",
    runTicks: SR.runTicks,
    init: (seed) => swingRaceInit(seed, level, rev),
    step: (s, input) => swingRaceStep(s as SwingRaceState, input),
    isOver: (s) => s.ended !== 0,
    score: (s) => swingRaceScore(s as SwingRaceState),
    draw: () => {},
    inputRanges: [inputRange(12, [0, 1]), inputRange(4, [0, 1])],
  };
}
export const swingRaceGames: Readonly<Record<SwingRaceLevel, ArcadeGame<SwingState, ArcadeInputEvent | null>>> = { easy: game("easy"), normal: game("normal"), hard: game("hard"), expert: game("expert") };
/** swingRev 22's (the bigger Captain). */
export const swingHeroGames: typeof swingRaceGames = { easy: game("easy", SWING_REV_HERO), normal: game("normal", SWING_REV_HERO), hard: game("hard", SWING_REV_HERO), expert: game("expert", SWING_REV_HERO) };
/** swingRev 23's (the swing that flows). */
export const swingFlowGames: typeof swingRaceGames = { easy: game("easy", SWING_REV_FLOW), normal: game("normal", SWING_REV_FLOW), hard: game("hard", SWING_REV_FLOW), expert: game("expert", SWING_REV_FLOW) };
export const swingRaceGameFor = (level: unknown, rev: number = SWING_REV_RACE) => (rev < SWING_REV_HERO ? swingRaceGames : rev < SWING_REV_FLOW ? swingHeroGames : swingFlowGames)[swingRaceLevelOf(level)];

/** The intro still's course: the first of Normal's proved deal (swingDealV21.server.ts; swing-race-check holds them equal). */
export const SWING_V21_INTRO_SEED = 1701166951;
