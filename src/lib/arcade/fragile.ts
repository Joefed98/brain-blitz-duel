/**
 * Fragile (fragileRev 1, Speed, 27 Dec 2026; docs/arcade-standard/fragile.md): glass globes, one thumb. Flick a globe up
 * off the rack, then keep every one you have up in the air: a globe goes the way you flicked it. In the air a globe fills
 * with light, and the more globes are up the faster all of them fill. A full one glows gold: flick it up through the ring
 * that slides along the top to bank it. You choose when to bring in the next globe, so you choose how much trouble you are
 * in. The floor breaks them.
 *
 * Juggling pays only when it is finished: a globe earns its mark by filling for a second as one of a group that have each
 * been flicked up again since the rack (three, four, five by level), and the mark pays when that globe is banked. The rack
 * tips each globe to one side, so a finger going straight up and down the middle does not keep them. A globe that comes
 * down under the thumb, where nobody could see it, hops up again with half its light gone instead of breaking.
 *
 * What each level adds (never only speed): Normal, two hard knocks break a globe (the first cracks it); Hard, a gold globe
 * you hold too long fades back to three quarters full; Expert, banded heavy globes that rise and drop faster than the rest.
 *
 * Deterministic: 60 ticks a second, integer 1/256 px positions and speeds, the seeded PRNG only in init (globe sizes,
 * colours, the heavy ones, the ring's phase and pace), no floats, no wall clock. The picture, sound and effects read this
 * state and never write to it.
 *
 * fragileRev 2 (30 Dec 2026) changes only how a touch is read, never what a globe, the ring or a score does: a finger put
 * down on a falling globe bounces it at once and the swipe that follows sends it on; a fresh touch reaches a little further
 * for the lowest falling globe; a touch or flick a moment too early waits for the globe, and one a moment too late still
 * finds it balanced on the spikes. A state without `rev` is revision 1 and steps exactly as it always did.
 */
import type { Level } from "@/lib/levels/levels";
import { LEVELS } from "@/lib/levels/levels";
import { stdLine, stdPart, stdScore, type StdPart, type StdSpec } from "./arcadeStandard";
import { ARCADE_INPUT_DRAG, clampInt, inputRange, rngBelow, type ArcadeGame, type ArcadeInputEvent, type InputRange } from "./engine";
import { hashInts } from "./cards/cards";
import { isin, isqrt } from "./trig";

export const FRAGILE_REV = 1;
/** The kinder touch (30 Dec 2026). */
export const FRAGILE_REV_TOUCH = 2;
/** The level pace (2 Jan 2027): revision 2's touch on FRAGILE_PACE_LEVELS. */
export const FRAGILE_REV_PACE = 3;
/** The level pace's second lap (2 Jan 2027): the same on FRAGILE_PACE2_LEVELS. What is dealt now. */
export const FRAGILE_REV_PACE2 = 4;
export type FragileRev = 1 | 2 | 3 | 4;
export function fragileRevOf(rev: unknown): FragileRev {
  return rev === FRAGILE_REV_PACE2 ? 4 : rev === FRAGILE_REV_PACE ? 3 : rev === FRAGILE_REV_TOUCH ? 2 : 1;
}

/* ================================ The hall ================================ */

/** The sim's own world (px); the renderer paints the hall on past it. */
export const FR_W = 390;
export const FR_H = 700;
export const FR_FP = 256;
/** 60 s. */
export const FR_RUN_TICKS = 3600;
/** The ring's middle height, and the height a globe's top meets its mouth (px). */
export const FR_RING_Y = 78;
export const FR_MOUTH_Y = 88;
/** The spikes' tips: a globe whose foot reaches them breaks. */
export const FR_FLOOR_Y = 652;
/** The rack, in the gap between the spikes: where the next globe waits, and how near a flick must start. */
export const FR_RACK_X = 195;
export const FR_RACK_Y = 660;
export const FR_RACK_REACH = 46;
/** The finger catches a globe this far outside its glass (px): the thumb covers small things. */
export const FR_REACH = 15;
/** Lose this many and the round can no longer be won (the run goes on). */
export const FR_SHIELDS = 4;
/** The next globe can go this many ticks after the last. */
export const FR_LOAD_TICKS = 26;
/** A globe earns its mark after filling this long as one of the level's group, and this many marked globes banked are all of "Juggled". */
export const FR_KEEP_TICKS = 60;
export const FR_JUGGLE_OF = 5;
/** What a thumb hides (px from the finger's place): this far to each side, above it, and down the thumb itself. */
export const FR_THUMB_SIDE = 34;
export const FR_THUMB_ABOVE = 24;
export const FR_THUMB_BELOW = 110;
/** A flick also takes a globe this much lower than the finger's own reach: it is under the thumb. */
const UNDER = 24;
/** A globe that lands under the thumb hops this high (px). */
const HOP_PX = 110;
/** A faded globe drops back to this share of full. */
const FADE_NUM = 3;
const FADE_DEN = 4;
/** A flick's strength is its fastest moment within this many ticks of touching the glass. */
const FOLLOW_TICKS = 6;
/** The same globe cannot be flicked again for this many ticks. */
const COOL_TICKS = 15;
const TAP_TICKS = 12;
const TAP_PX = 12;
const KEEP_POPS = 90;

/* The kinder touch (rev 2). */
/** A fresh touch that has caught nothing yet reaches this much further for the lowest falling globe (px). */
export const FR_KIND_REACH = 9;
/** After a touch lands on a globe a swipe has this long to send it on (ticks). */
export const FR_KIND_FOLLOW = 9;
/** A touch or flick that met nothing still takes a globe that falls to it this soon after (ticks). */
export const FR_KIND_EARLY = 6;
/** A globe balances on the spikes this long before it breaks (ticks). */
export const FR_KIND_LATE = 4;
/** A flick at the stand this near the end of the wait brings the next globe as soon as it is there (ticks). */
export const FR_KIND_LOAD = 8;
/** How high a tap sends a globe (px). */
const TAP_HIGH = 215;

/* ================================= Levels ================================= */

export interface FragileLevel {
  /** Globes in the round. */
  n: number;
  /** Gravity, 1/256 px a tick a tick; a heavy globe's. */
  g: number;
  heavyG: number;
  /** Ticks for a globe to fill at a rate of 1 (the rate is 0.62 + 0.38 a globe up). */
  fill: number;
  /** The ring's half width and how far it slides each side of the middle (px). */
  ring: number;
  move: number;
  /** The closing speed (1/256 px a tick) that cracks both globes; 0 never. */
  crack: number;
  /** How many must be filling together, each flicked up again since the rack, for them to earn their marks. */
  up: number;
  /** Ticks a globe stays gold before it fades; 0 never. */
  gold: number;
  /** How many of the round's globes are heavy. */
  heavy: number;
}

export const FRAGILE_LEVELS: Readonly<Record<Level, FragileLevel>> = {
  easy: { n: 14, g: 26, heavyG: 26, fill: 640, ring: 64, move: 30, crack: 0, up: 3, gold: 0, heavy: 0 },
  normal: { n: 18, g: 31, heavyG: 31, fill: 660, ring: 54, move: 75, crack: 3500, up: 4, gold: 0, heavy: 0 },
  hard: { n: 22, g: 34, heavyG: 34, fill: 680, ring: 48, move: 105, crack: 3300, up: 5, gold: 300, heavy: 0 },
  expert: { n: 25, g: 36, heavyG: 50, fill: 690, ring: 44, move: 125, crack: 3200, up: 5, gold: 270, heavy: 5 },
};

/** Revision 3's levels: Easy gives a newcomer's two globes time and a still, wide ring; Hard and Expert sit a step nearer a master. */
export const FRAGILE_PACE_LEVELS: Readonly<Record<Level, FragileLevel>> = {
  easy: { n: 9, g: 22, heavyG: 22, fill: 520, ring: 66, move: 24, crack: 0, up: 3, gold: 0, heavy: 0 },
  normal: FRAGILE_LEVELS.normal,
  hard: { ...FRAGILE_LEVELS.hard, g: 33, heavyG: 33, ring: 50, gold: 330 },
  expert: { ...FRAGILE_LEVELS.expert, n: 22, g: 34, heavyG: 42, ring: 50, move: 115, gold: 330, heavy: 3 },
};
/** Revision 4's: gentler again on Easy, Hard and Expert. */
export const FRAGILE_PACE2_LEVELS: Readonly<Record<Level, FragileLevel>> = {
  easy: { n: 7, g: 20, heavyG: 20, fill: 570, ring: 74, move: 12, crack: 0, up: 3, gold: 0, heavy: 0 },
  normal: FRAGILE_LEVELS.normal,
  hard: { ...FRAGILE_LEVELS.hard, n: 20, g: 31, heavyG: 31, ring: 54, move: 85, gold: 360 },
  expert: { ...FRAGILE_LEVELS.expert, n: 21, g: 33, heavyG: 38, ring: 52, move: 120, gold: 360, heavy: 4 },
};
/** A revision's level table. */
export const fragileLevelsOf = (rev: number | undefined): Readonly<Record<Level, FragileLevel>> =>
  rev === FRAGILE_REV_PACE2 ? FRAGILE_PACE2_LEVELS : rev === FRAGILE_REV_PACE ? FRAGILE_PACE_LEVELS : FRAGILE_LEVELS;
/** The settings a state is played on. */
export function fragileLevelFor(s: Pick<FragileState, "level" | "rev">): FragileLevel {
  return fragileLevelsOf(s.rev)[s.level];
}

export function fragileLevelOf(level?: Level | null): Level {
  return level && (LEVELS as readonly string[]).includes(level) ? level : "normal";
}

/* ================================== State ================================= */

/** A globe of the round, in the order the rack gives them. */
export interface FragileGlobe {
  r: number;
  hue: number;
  heavy: number;
  /** The way the rack tips it as it goes up (1/256 px a tick, left below 0). */
  tip: number;
}

/** A globe in the air. */
export interface FragileFlyer {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** Light, 0 … FR_FULL. */
  f: number;
  /** Ticks since it turned gold (0 while it is not). */
  gold: number;
  cd: number;
  cracks: number;
  /** The follow-through: ticks left, and the strength counted so far. */
  hold: number;
  str: number;
  /** 1 once it has been flicked up again since the rack; ticks filled as one of the group (FR_KEEP_TICKS earns the mark). */
  saved: number;
  kept: number;
  /** Rev 2: the push sideways from where the glass was touched, the most the finger has turned it, and ticks balanced on the spikes. */
  side?: number;
  turn?: number;
  edge?: number;
}

/** What the kinder touch remembers (rev 2). */
export interface FragileKind {
  /** Globes this touch has taken. */
  caught: number;
  /** A touch that met nothing: where, the finger's speed (0, 0 a tap), and the ticks it still waits. */
  x: number;
  y: number;
  vx: number;
  vy: number;
  t: number;
  /** A flick at the stand waiting for the next globe: its speed. */
  qx: number;
  qy: number;
  /** 1 while the stroke that last saved a globe goes on: it brings nothing off the stand. */
  save: number;
}

/** Something that happened, for the picture and the sound: `k` what, `t` when, `x`/`y` px, `z` a detail. */
export interface FragilePop {
  k: number;
  t: number;
  x: number;
  y: number;
  z: number;
}
export const FR_POP = { launch: 1, flick: 2, full: 3, bank: 4, rim: 5, clink: 6, crack: 7, smash: 8, fade: 9, mark: 10, hop: 11 } as const;

export interface FragileState {
  level: Level;
  /** 2 or 3 from fragileRev 2, with what its touch remembers; absent on revision 1. */
  rev?: 2 | 3 | 4;
  kind?: FragileKind;
  tick: number;
  /** The round's globes and the next one on the rack. */
  rack: readonly FragileGlobe[];
  next: number;
  load: number;
  /** The ring's phase and pace (65536 to a turn). */
  phase: number;
  pace: number;
  up: readonly FragileFlyer[];
  banked: number;
  smashed: number;
  /** Marked globes banked. */
  juggled: number;
  most: number;
  /** The finger: its last places (px, newest first), 0 or 1 down, and where and when it came down. */
  down: number;
  path: readonly number[];
  fromX: number;
  fromY: number;
  fromT: number;
  acted: number;
  /** 0 playing, 1 every globe is in or gone, 2 the clock. */
  ended: number;
  endTick: number;
  pops: readonly FragilePop[];
}

/** A full globe: the fill counts hundredths of a rate-1 tick, so each level's full is `fill` × 100. */
export function fragileFull(s: Pick<FragileState, "level" | "rev">): number {
  return fragileLevelFor(s).fill * 100;
}

/** The rack's tip: 1.2 to 2.2 px a tick to one side. */
const TIP_MIN = 307;
const TIP_MORE = 257;
const SIZES = [21, 24, 24, 28] as const;

export function fragileInit(seed: number, levelName?: Level | null, rev: FragileRev = FRAGILE_REV): FragileState {
  const level = fragileLevelOf(levelName);
  const lv = fragileLevelsOf(rev)[level];
  let rng = seed | 0;
  const draw = (n: number) => {
    const d = rngBelow(rng, n);
    rng = d.state;
    return d.value;
  };
  const rack: FragileGlobe[] = [];
  for (let k = 0; k < lv.n; k++) rack.push({ r: k < 2 ? 25 : SIZES[draw(4)]!, hue: draw(4), heavy: 0, tip: (TIP_MIN + draw(TIP_MORE)) * (draw(2) ? 1 : -1) });
  // The heavy ones: one in each even share of the round after the first three, so they never all come together.
  for (let k = 0; k < lv.heavy; k++) {
    const from = 3 + Math.floor((k * (lv.n - 3)) / lv.heavy);
    const to = 3 + Math.floor(((k + 1) * (lv.n - 3)) / lv.heavy);
    const g = rack[from + draw(to - from)]!;
    g.heavy = 1;
    g.r = 24;
  }
  return {
    level, tick: 0, rack, next: 0, load: 0, phase: draw(65536), pace: 84 + draw(42), up: [], banked: 0, smashed: 0, juggled: 0, most: 0,
    down: 0, path: [], fromX: 0, fromY: 0, fromT: 0, acted: 0, ended: 0, endTick: 0, pops: [],
    ...(rev >= FRAGILE_REV_TOUCH ? { rev: rev as 2 | 3 | 4, kind: { caught: 0, x: 0, y: 0, vx: 0, vy: 0, t: 0, qx: 0, qy: 0, save: 0 } } : {}),
  };
}

/** The ring's middle (1/256 px) at a tick. */
export function fragileRingX(s: Pick<FragileState, "level" | "phase" | "pace">, tick: number): number {
  return FR_W * 128 + ((isin(s.phase + s.pace * tick) * fragileLevelFor(s).move) >> 6);
}

/** Ticks of light a globe gains each tick with `n` up, in hundredths. */
export function fragileRate(n: number): number {
  return 62 + 38 * n;
}

export function fragileOf(s: Pick<FragileState, "rack">, id: number): FragileGlobe {
  return s.rack[id]!;
}

function gravity(lv: FragileLevel, g: FragileGlobe): number {
  return g.heavy ? lv.heavyG : lv.g;
}

/** Has this globe earned its mark? */
export function fragileMarked(e: Pick<FragileFlyer, "kept">): boolean {
  return e.kept >= FR_KEEP_TICKS;
}

/** Is a globe at `gx`, `gy` (px) under a thumb whose tip is at `x`, `y`? */
export function fragileCovered(gx: number, gy: number, x: number, y: number): boolean {
  return Math.abs(gx - x) <= FR_THUMB_SIDE && gy >= y - FR_THUMB_ABOVE && gy <= y + FR_THUMB_BELOW;
}

/** The speed that carries a globe `px` up under gravity `g` (both 1/256 px). */
export function fragileRise(g: number, px: number): number {
  return isqrt(2 * g * px * FR_FP);
}

/** How high a flick of `v` (1/256 px a tick) sends a globe (px). */
export function fragileFlickHeight(v: number): number {
  return clampInt(200 + Math.floor((Math.max(0, v) * 15) / FR_FP), 200, 570);
}

const VX_MAX = 6 * FR_FP;

/** Where a finger going from `ax`, `ay` to `x`, `y` (px) comes nearest a globe's middle: from there to the globe across, and how far, squared (1/256 px). */
function touching(e: Pick<FragileFlyer, "x" | "y">, ax: number, ay: number, x: number, y: number): { nx: number; d2: number } {
  const sx = x - ax;
  const sy = y - ay;
  const len2 = sx * sx + sy * sy;
  const px = e.x - ax * FR_FP;
  // What is under the thumb is taken as if it were at its tip.
  const low = e.y - Math.max(ay, y) * FR_FP;
  const py = e.y - ay * FR_FP - clampInt(low, 0, UNDER * FR_FP);
  const along = len2 > 0 ? clampInt(Math.trunc((px * sx + py * sy) / len2), 0, FR_FP) : 0;
  const nx = px - sx * along;
  const ny = py - sy * along;
  return { nx, d2: nx * nx + ny * ny };
}

/* ================================== Step ================================== */

export function fragileStep(prev: FragileState, input: ArcadeInputEvent | null): FragileState {
  if (prev.ended) return prev;
  const lv = fragileLevelFor(prev);
  const tick = prev.tick + 1;
  const s: FragileState = { ...prev, tick, up: prev.up.map((g) => ({ ...g })), pops: prev.pops };
  const pops: FragilePop[] = [];
  const pop = (k: number, x: number, y: number, z = 0) => pops.push({ k, t: tick, x: x >> 8, y: y >> 8, z });
  if (s.load > 0) s.load--;

  /* The finger. A drag event is a place (px) and whether it is down; between events it stays where it was. */
  const wasDown = prev.down === 1;
  const drag = input && input.k === FR_INPUT ? input : null;
  const nowDown = drag ? drag.c === 1 : wasDown;
  const x = drag ? drag.a : (prev.path[0] ?? 0);
  const y = drag ? drag.b : (prev.path[1] ?? 0);
  if (nowDown && !wasDown) {
    s.acted = 1;
    s.fromX = x;
    s.fromY = y;
    s.fromT = tick;
    s.path = [x, y];
  } else if (wasDown) s.path = [x, y, ...prev.path.slice(0, 4)];
  s.down = nowDown ? 1 : 0;
  // It moved this tick (the tick it lifts counts too): from its last place to this one, at its mean speed over two ticks.
  const moved = wasDown;
  const ax = prev.path[0] ?? x;
  const ay = prev.path[1] ?? y;
  let vx = 0;
  let vy = 0;
  if (moved) {
    if (prev.path.length >= 4) {
      vx = (x - prev.path[2]!) * 128;
      vy = (y - prev.path[3]!) * 128;
    } else {
      vx = (x - ax) * FR_FP;
      vy = (y - ay) * FR_FP;
    }
  }
  const tap = wasDown && !nowDown && tick - prev.fromT < TAP_TICKS && Math.abs(x - prev.fromX) < TAP_PX && Math.abs(y - prev.fromY) < TAP_PX;

  const flyers = s.up as FragileFlyer[];
  /* What the kinder touch remembers (rev 2): a fresh touch starts afresh. */
  const kind = prev.kind ? { ...prev.kind } : null;
  if (kind) {
    s.kind = kind;
    if (kind.t > 0) kind.t--;
    if (nowDown && !wasDown) Object.assign(kind, { caught: 0, t: 0, save: 0 });
    // Coming back down for another stroke.
    else if (vy > FR_FP) kind.save = 0;
  }
  /* A flick up off the rack brings in the next globe. */
  const launch = (vx: number, vy: number) => {
    const id = s.next++;
    const g = gravity(lv, s.rack[id]!);
    const high = clampInt(400 + Math.floor((-vy * 8) / FR_FP), 400, 530);
    flyers.push({ id, x: FR_RACK_X * FR_FP, y: FR_RACK_Y * FR_FP, vx: clampInt(Math.trunc((vx * 90) / FR_FP) + s.rack[id]!.tip, -5 * FR_FP, 5 * FR_FP), vy: -fragileRise(g, high), f: 0, gold: 0, cd: 12, cracks: 0, hold: 0, str: 0, saved: 0, kept: 0 });
    s.load = FR_LOAD_TICKS;
    pop(FR_POP.launch, FR_RACK_X * FR_FP, FR_RACK_Y * FR_FP, id);
    if (kind) Object.assign(kind, { caught: 1, t: 0, qx: 0, qy: 0 });
  };
  // Rev 2: the stroke that has just saved a globe is that globe's, and leaves the stand alone.
  if (moved && nowDown && !kind?.save && s.next < s.rack.length && (!s.load || (kind && s.load <= FR_KIND_LOAD)) && vy < -3 * FR_FP) {
    const dx = ax - FR_RACK_X;
    const dy = ay - FR_RACK_Y;
    if (dx * dx + dy * dy < FR_RACK_REACH * FR_RACK_REACH) {
      if (!s.load) launch(vx, vy);
      else if (kind) Object.assign(kind, { caught: 1, t: 0, qx: vx, qy: vy });
    }
  }
  if (kind && kind.qy < 0 && !s.load) launch(kind.qx, kind.qy);

  /* The globe the kinder touch is for: the lowest falling one this touch could mean, or on a fresh touch any other near it. */
  const fresh = kind !== null && nowDown && !wasDown;
  let meant = -1;
  if (kind && !kind.caught && (fresh || (moved && (vy < -2 * FR_FP || tap)))) {
    let bestY = -FR_H * FR_FP;
    for (const e of flyers) {
      if (e.cd > 1 || e.hold > 0) continue;
      const c = touching(e, fresh ? x : ax, fresh ? y : ay, x, y);
      const reach = (s.rack[e.id]!.r + FR_REACH + FR_KIND_REACH) * FR_FP;
      if (c.d2 >= reach * reach) continue;
      // Falling ones come first, the lowest of them before the rest.
      const rank = e.y - (e.vy > 0 ? 0 : 2 * FR_H * FR_FP);
      if (meant < 0 || rank > bestY) {
        bestY = rank;
        meant = e.id;
      }
    }
  }

  const ring = fragileRingX(s, tick);
  const full = lv.fill * 100;
  const rate = fragileRate(flyers.length);
  const gone = new Set<number>();
  /* The group: every globe still filling that has been flicked up again since the rack. */
  const group = flyers.filter((e) => e.saved && e.f < full).length;
  for (const e of flyers) {
    const globe = s.rack[e.id]!;
    const g = gravity(lv, globe);
    const rfp = globe.r * FR_FP;
    if (e.cd > 0) e.cd--;
    /* The flick: where the finger's path this tick comes nearest the glass. */
    if (kind && e.hold > 0) {
      // Rev 2: the swipe after the touch. A stronger one sends it higher, a wider one turns it, and where it was touched still counts.
      e.hold--;
      if (moved && -vy > e.str && vy < -2 * FR_FP) {
        e.str = -vy;
        e.vy = -fragileRise(g, fragileFlickHeight(-vy));
      }
      if (moved && Math.abs(vx) > (e.turn ?? 0)) {
        e.turn = Math.abs(vx);
        e.vx = clampInt(Math.trunc((vx * 77) / FR_FP) + (e.side ?? 0), -VX_MAX, VX_MAX);
      }
    } else if (e.hold > 0) {
      e.hold--;
      if (moved && -vy > e.str) {
        e.str = -vy;
        e.vy = -fragileRise(g, fragileFlickHeight(-vy));
        e.vx = clampInt(Math.trunc((vx * 77) / FR_FP), -VX_MAX, VX_MAX);
      }
    } else if (kind && e.cd <= 0) {
      /** Sends it up from a touch `nx` to its side: a flick at the finger's speed, or a tap (`fy` 0), which never slows a globe already going up faster. */
      const send = (nx: number, fx: number, fy: number) => {
        const up = -fragileRise(g, fy < 0 ? fragileFlickHeight(-fy) : TAP_HIGH);
        e.str = -fy;
        e.vy = fy < 0 ? up : Math.min(e.vy, up);
        e.side = Math.trunc((nx * (fy < 0 ? 9 : 15)) / FR_FP);
        e.turn = Math.abs(fx);
        e.vx = clampInt(Math.trunc((fx * 77) / FR_FP) + e.side, -VX_MAX, VX_MAX);
        e.cd = COOL_TICKS;
        e.saved = 1;
        e.hold = fy < 0 ? FOLLOW_TICKS : FR_KIND_FOLLOW;
        if (e.edge) e.edge = 0;
        kind.caught++;
        kind.save = 1;
        kind.t = 0;
        pop(FR_POP.flick, e.x, e.y, e.id);
      };
      if (fresh) {
        if (e.id === meant) send(touching(e, x, y, x, y).nx, 0, 0);
      } else if (moved && (vy < -2 * FR_FP || (tap && e.id === meant))) {
        const c = touching(e, ax, ay, x, y);
        const reach = rfp + (FR_REACH + (e.id === meant ? FR_KIND_REACH : 0)) * FR_FP;
        if (c.d2 < reach * reach) send(c.nx, tap ? 0 : vx, tap ? 0 : vy);
      }
      if (e.cd <= 0 && kind.t > 0 && !kind.caught && e.vy > 0) {
        // The touch came a moment before the globe did.
        const c = touching(e, kind.x, kind.y, kind.x, kind.y);
        const reach = rfp + FR_REACH * FR_FP;
        if (c.d2 < reach * reach) send(c.nx, kind.vx, kind.vy);
      }
    } else if (e.cd <= 0 && moved && (vy < -2 * FR_FP || tap)) {
      const { nx, d2 } = touching(e, ax, ay, x, y);
      const reach = rfp + FR_REACH * FR_FP;
      if (d2 < reach * reach) {
        e.str = tap ? 0 : -vy;
        e.vy = -fragileRise(g, tap ? TAP_HIGH : fragileFlickHeight(-vy));
        e.vx = clampInt(Math.trunc((vx * 77) / FR_FP) + Math.trunc((nx * (tap ? 15 : 9)) / FR_FP), -VX_MAX, VX_MAX);
        e.cd = COOL_TICKS;
        e.saved = 1;
        e.hold = tap ? 0 : FOLLOW_TICKS;
        pop(FR_POP.flick, e.x, e.y, e.id);
      }
    }
    e.vy += g;
    e.x += e.vx;
    e.y += e.vy;
    if (e.x < rfp) {
      e.x = rfp;
      e.vx = Math.trunc((Math.abs(e.vx) * 4) / 5);
    } else if (e.x > FR_W * FR_FP - rfp) {
      e.x = FR_W * FR_FP - rfp;
      e.vx = -Math.trunc((Math.abs(e.vx) * 4) / 5);
    }
    /* The light. */
    if (e.f < full) {
      if (e.saved && group >= lv.up && e.kept < FR_KEEP_TICKS && ++e.kept === FR_KEEP_TICKS) pop(FR_POP.mark, e.x, e.y, e.id);
      e.f = Math.min(full, e.f + rate);
      if (e.f >= full) pop(FR_POP.full, e.x, e.y, e.id);
    } else if (lv.gold && ++e.gold > lv.gold) {
      e.f = Math.floor((full * FADE_NUM) / FADE_DEN);
      e.gold = 0;
      pop(FR_POP.fade, e.x, e.y, e.id);
    }
    /* The rail and the ring in it. */
    if (e.vy < 0 && e.y - rfp <= FR_MOUTH_Y * FR_FP) {
      if (e.f >= full && Math.abs(e.x - ring) < lv.ring * FR_FP) {
        s.banked++;
        if (fragileMarked(e)) s.juggled++;
        gone.add(e.id);
        pop(FR_POP.bank, e.x, e.y, e.id);
      } else {
        e.y = FR_MOUTH_Y * FR_FP + rfp;
        e.vy = Math.trunc(-e.vy / 2);
        pop(FR_POP.rim, e.x, e.y, e.id);
      }
    } else if (e.vy > 0 && e.y + rfp >= FR_FLOOR_Y * FR_FP && nowDown && fragileCovered(e.x >> 8, e.y >> 8, x, y)) {
      // Under the thumb: it hops, and half a globe of light is gone.
      e.y = FR_FLOOR_Y * FR_FP - rfp;
      e.vy = -fragileRise(g, HOP_PX);
      e.f = Math.max(0, e.f - (full >> 1));
      e.gold = 0;
      pop(FR_POP.hop, e.x, e.y, e.id);
    } else if (kind && e.vy > 0 && e.y + rfp >= FR_FLOOR_Y * FR_FP && (e.edge ?? 0) < FR_KIND_LATE) {
      // Rev 2: it balances on the spikes for a moment, and a touch now still saves it.
      e.edge = (e.edge ?? 0) + 1;
      e.y = FR_FLOOR_Y * FR_FP - rfp;
      e.vy = 1;
      e.vx = 0;
    } else if (e.vy > 0 && e.y + rfp >= FR_FLOOR_Y * FR_FP) {
      s.smashed++;
      gone.add(e.id);
      pop(FR_POP.smash, e.x, FR_FLOOR_Y * FR_FP, e.id);
    }
  }

  /* A touch or a flick that met nothing is kept for a moment, for the globe that was nearly there (rev 2). */
  if (kind && !kind.caught) {
    if (moved && nowDown && vy < -2 * FR_FP) Object.assign(kind, { x, y, vx, vy, t: FR_KIND_EARLY });
    else if (fresh) Object.assign(kind, { x, y, vx: 0, vy: 0, t: FR_KIND_EARLY });
  }

  /* Glass on glass. A full globe is all light: it passes through the rest. */
  for (let i = 0; i < flyers.length; i++) {
    for (let j = i + 1; j < flyers.length; j++) {
      const p = flyers[i]!;
      const q = flyers[j]!;
      if (gone.has(p.id) || gone.has(q.id) || p.f >= full || q.f >= full || p.cd > 12 || q.cd > 12) continue;
      const dx = q.x - p.x;
      const dy = q.y - p.y;
      const sum = (s.rack[p.id]!.r + s.rack[q.id]!.r) * FR_FP;
      const d2 = dx * dx + dy * dy;
      if (d2 >= sum * sum) continue;
      const d = Math.max(1, isqrt(d2));
      const v = Math.trunc(((p.vx - q.vx) * dx + (p.vy - q.vy) * dy) / d);
      const apart = (sum - d) >> 1;
      p.x -= Math.trunc((dx * apart) / d);
      p.y -= Math.trunc((dy * apart) / d);
      q.x += Math.trunc((dx * apart) / d);
      q.y += Math.trunc((dy * apart) / d);
      if (v <= 0) continue;
      const kick = Math.trunc((v * 243) / FR_FP);
      const kx = Math.trunc((dx * kick) / d);
      const ky = Math.trunc((dy * kick) / d);
      p.vx -= kx;
      p.vy -= ky;
      q.vx += kx;
      q.vy += ky;
      // Nothing cracks out of sight, under the thumb.
      const hid = nowDown && (fragileCovered(p.x >> 8, p.y >> 8, x, y) || fragileCovered(q.x >> 8, q.y >> 8, x, y));
      const hard = lv.crack > 0 && v > lv.crack && !hid;
      pop(FR_POP.clink, (p.x + q.x) >> 1, (p.y + q.y) >> 1, hard ? 1 : 0);
      if (!hard) continue;
      for (const e of [p, q]) {
        e.cracks++;
        if (e.cracks > 1) {
          s.smashed++;
          gone.add(e.id);
          pop(FR_POP.smash, e.x, e.y, e.id);
        } else pop(FR_POP.crack, e.x, e.y, e.id);
      }
    }
  }

  if (gone.size) s.up = flyers.filter((e) => !gone.has(e.id));
  s.most = Math.max(s.most, s.up.length);
  if (s.banked + s.smashed >= s.rack.length) s.ended = 1;
  else if (tick >= FR_RUN_TICKS) s.ended = 2;
  if (s.ended) s.endTick = tick;
  if (pops.length || (prev.pops.length && prev.pops[0]!.t < tick - KEEP_POPS)) s.pops = [...prev.pops.filter((p) => p.t >= tick - KEEP_POPS), ...pops];
  return s;
}

/* ================================= Scoring ================================ */

export const FR_BANK_MAX = 140;
export const FR_UP_MAX = 40;
export const FR_WHOLE_MAX = 20;
export const FR_BREAK_COST = 5;

export const FRAGILE_STD_SPEC: StdSpec = {
  field: "fragileRev",
  rev: FRAGILE_REV,
  parts: [
    { key: "core", label: "Banked", max: FR_BANK_MAX, of: FRAGILE_LEVELS.normal.n, item: "globe", how: "an equal share for each globe you send through the ring" },
    { key: "up", label: "Juggled", max: FR_UP_MAX, of: FR_JUGGLE_OF, item: "globe", how: "8 for each globe you bank that you kept up with enough others as it filled, up to five" },
    { key: "whole", label: "Unbroken", max: FR_WHOLE_MAX, of: FR_SHIELDS, item: "globe", how: `with half the globes banked, ${FR_WHOLE_MAX} less ${FR_BREAK_COST} for each one broken` },
  ],
};

/** The same parts under revision 2's stamp. */
export const FRAGILE2_STD_SPEC: StdSpec = { ...FRAGILE_STD_SPEC, rev: FRAGILE_REV_TOUCH };
/** And under revision 3's. */
export const FRAGILE3_STD_SPEC: StdSpec = { ...FRAGILE_STD_SPEC, rev: FRAGILE_REV_PACE };
/** And under revision 4's. */
export const FRAGILE4_STD_SPEC: StdSpec = { ...FRAGILE_STD_SPEC, rev: FRAGILE_REV_PACE2 };

export function fragileStdParts(s: FragileState): StdPart[] {
  const n = s.rack.length;
  const whole = s.ended && s.banked * 2 >= n ? Math.max(0, FR_WHOLE_MAX - FR_BREAK_COST * s.smashed) : 0;
  return [
    stdPart(FRAGILE_STD_SPEC, "core", stdLine(FR_BANK_MAX, s.banked, n), `${s.banked} of ${n} globes`),
    stdPart(FRAGILE_STD_SPEC, "up", stdLine(FR_UP_MAX, s.juggled, FR_JUGGLE_OF), `${Math.min(FR_JUGGLE_OF, s.juggled)} of ${FR_JUGGLE_OF} globes`),
    stdPart(FRAGILE_STD_SPEC, "whole", whole, s.smashed ? `${s.smashed} broken` : "none broken"),
  ];
}

export function fragileScore(s: FragileState): number {
  return stdScore(fragileStdParts(s), Boolean(s.acted));
}

/** Won: every globe is in or gone and fewer than four were broken. */
export function fragileWon(s: Pick<FragileState, "ended" | "smashed">): boolean {
  return s.ended === 1 && s.smashed < FR_SHIELDS;
}

/* =============================== Checkpoints ============================== */

export const FR_CHECKPOINT_INTERVAL = 300;
export const FR_CHECKPOINT_KEYS = ["tick", "banked", "smashed", "checksum"] as const;
export interface FragileCheckpoint {
  tick: number;
  banked: number;
  smashed: number;
  checksum: number;
}

export function fragileChecksum(s: FragileState): number {
  const l: number[] = [];
  for (const e of s.up) l.push(e.id, e.x, e.y, e.vx, e.vy, e.f, e.gold, e.cd, e.cracks, e.hold, e.str, e.saved, e.kept);
  const k = s.kind;
  if (k) {
    for (const e of s.up) l.push(e.side ?? 0, e.turn ?? 0, e.edge ?? 0);
    l.push(k.caught, k.x, k.y, k.vx, k.vy, k.t, k.qx, k.qy, k.save);
  }
  return hashInts([s.tick, s.next, s.load, s.phase, s.pace, s.banked, s.smashed, s.juggled, s.down, s.acted, s.ended, hashInts([...s.path]), hashInts(l)]);
}

export function fragileCheckpoint(s: FragileState): FragileCheckpoint {
  return { tick: s.tick, banked: s.banked, smashed: s.smashed, checksum: fragileChecksum(s) };
}

/* ================================== Game ================================== */

/** The finger: a and b its place (px, a little past the world's edges), c 1 while it is down. */
export const FR_INPUT = ARCADE_INPUT_DRAG;
export const FR_INPUT_RANGES: readonly InputRange[] = [inputRange(FR_INPUT, [-64, FR_W + 64], [-64, FR_H + 160], [0, 1])];

const games = new Map<string, ArcadeGame<FragileState, ArcadeInputEvent | null>>();

/** Fragile at a level (Normal when absent) and a revision (1 when absent): what the phone plays and the server replays. */
export function fragileGameFor(levelName?: Level | null, rev: FragileRev = FRAGILE_REV): ArcadeGame<FragileState, ArcadeInputEvent | null> {
  const level = fragileLevelOf(levelName);
  const id = `${level}/${rev}`;
  let g = games.get(id);
  if (!g) {
    g = {
      key: "fragile",
      runTicks: FR_RUN_TICKS,
      init: (seed) => fragileInit(seed, level, rev),
      step: fragileStep,
      isOver: (s) => s.ended !== 0,
      score: fragileScore,
      draw: () => {},
      inputRanges: FR_INPUT_RANGES,
    };
    games.set(id, g);
  }
  return g;
}

export const fragileGame = fragileGameFor("normal");
