/**
 * Swerve, the race (swerveRev 6, 31 Dec 2026; docs/arcade-standard/swerve.md "swerveRev 6"). The same name as the shooter of
 * swerveRev 1 to 5 and a different game: a heavy ship, one engine and deep space full of rock, against a 90 second clock.
 *
 * The left thumb points the nose, the right thumb is the engine. Engine on, the course comes round to the nose slowly and the
 * ship pulls up to its top speed. Engine off, the ship keeps the course and the speed it has and the nose swings free. Let go,
 * swing, press: the flip and burn throws the whole course round to the nose. A flick sideways rolls the ship on its edge through a
 * slot, a flick up flips it over a ridge, and both pay speed when they are done close to rock. Close passes fill the boost ring;
 * a flick down spends it. A hit costs all the speed and a hold.
 *
 * Integers only (CLAUDE.md rule 1). Places are 1/65536 m, speeds 1/65536 m a tick, unit vectors Q16, angles 65536ths of a turn.
 * The camera is part of the sim, because the stick is read on the screen the player sees: it reads the race and never changes
 * how the ship is moved except through that.
 */
import { isqrt, type ArcadeGame, type ArcadeInputEvent, type InputRange } from "./engine";
import { stdPart, stdScore, type StdPart, type StdSpec } from "./arcadeStandard";
import { bandCurve, type BandParts } from "./scoreBands";
import { icos, isin } from "./trig";
import {
  svrCourse,
  svrNear,
  svrSkin,
  svrLevels,
  type SvrCourse,
  type SvrLevel,
  type SvrRev,
  type SvrWay,
} from "./swerveRaceCourse";

/** The race as first built (31 Dec 2026), and everything from it on. */
export const SWERVE_REV_RACE = 6;
/** The race made readable and tuned again (2 Jan 2027). */
export const SWERVE_REV_SIGHT = 7;
/** The same race on levels that really differ (2 Jan 2027): the stamp rooms deal. */
export const SWERVE_REV_LEVELS = 8;
export const SVR_RUN_TICKS = 5400;
export const SVR_CHECKPOINT_INTERVAL = 60;
/** The stick's reach in the log: whole steps either side of the middle. */
export const SVR_STICK = 32;
/** The one input: what both thumbs hold. a and b the stick (right, up), c = the engine + the flick × 2 + a count of flicks × 16. */
export const SVR_INPUT_KIND = 1;
export const SVR_INPUT_RANGES: readonly InputRange[] = [
  {
    k: SVR_INPUT_KIND,
    a: [-SVR_STICK, SVR_STICK],
    b: [-SVR_STICK, SVR_STICK],
    c: [0, 63],
    d: [0, 0],
  },
];
export const SVR_ROLL_LEFT = 1;
export const SVR_ROLL_RIGHT = 2;
export const SVR_FLIP = 3;
export const SVR_BOOST = 4;

const Q = 65536;
/** 1 m/s as 1/65536 m a tick. */
const MS = Q / 60;
const ms = (v: number): number => Math.round(v * MS);
const DEG = (d: number): number => Math.round((d * Q) / 360);
const rnd = (v: number): number => Math.floor(v + 0.5);

/** Everything about how the ship flies. The same at every level: a level only changes the engine's top speed and the course. */
export const SVR_FLY = {
  /** The stick's own ease, then the nose's (ticks to close most of the gap): on the engine, and free. */
  stickEase: 7,
  noseOn: 15,
  noseOff: 9,
  /** The furthest the stick holds the nose from the course: on the engine, and free (degrees). */
  leanOn: 40,
  leanOff: 135,
  /** How hard the engine brings the course round to the nose (m/s² at full lean, thrust and side grip together). */
  grip: 46,
  /** Ticks to pull up to speed; to fall back to it from above on the engine; and coasting. */
  pull: 92,
  bleedOn: 260,
  bleedOff: 620,
  /** What sliding sideways on the engine costs (the lower the dearer). */
  scrub: 220,
  /** The flip and burn: the drift it needs (ticks), the least angle (degrees), its fastest swing (milliradians a tick), its ease in (ticks), its longest. */
  burnDrift: 16,
  burnFrom: 22,
  burnSwing: 62,
  burnEase: 16,
  burnFor: 80,
  /** What a burn costs: speed lost per radian (thousandths). */
  burnCost: 48,
  /** A roll and a flip (ticks), how high the flip carries the ship (m). */
  roll: 54,
  flip: 66,
  hop: 14,
  /** What a roll and a flip pay close to rock and cost in empty space (m/s). */
  rollPays: 15,
  flipPays: 24,
  wasted: 3,
  /** Ticks since the last paid roll or flip for the next to pay in full; sooner, it pays its share of that. */
  rest: 280,
  /** What every roll and flip takes from it (m/s), so that one after another gains nothing. */
  price: 4,
  /** How close a pass counts and how close counts twice (cm from hull to rock). */
  near: 450,
  tight: 200,
  /** How close a roll or a flip has to come to pay (cm). */
  trick: 280,
  /** What a close pass puts in the boost ring (of 1000); a very close one, or one in a roll or a flip, as much again. */
  charge: 40,
  /** The boost: the least it can be spent at, its longest (ticks) at a full ring, what it adds to the top speed (m/s), ticks to reach it. */
  boostFrom: 300,
  boostFor: 170,
  boostTop: 30,
  boostPull: 34,
  /** How gently a roll's or a flip's pay is fed in (the higher the gentler). */
  feed: 16,
  /** How fast the camera comes to rest beside a ship that is held after a hit (ticks; 9 in flight). */
  camRest: 9,
  /** And how hard it is drawn to it (ticks; 14 in flight). */
  camDraw: 14,
  /** The most the camera turns in a tick (Q16; 65536 is as good as no limit). */
  camTurn: 65536,
  /** A hold after a hit (ticks): the first, how much each next adds, the longest; then free of rock for a while. */
  hold: 30,
  holdMore: 15,
  holdMost: 90,
  free: 80,
} as const;
export type SvrFly = { readonly [K in keyof typeof SVR_FLY]: number };
/**
 * swerveRev 7: what it changes (2 Jan 2027). The engine alone is slower (swerveRaceLevels.ts) and what is earned is worth more, so the
 * clock asks for the burn, the flip and the boost, and holding the engine down no longer gets most of the way. The roll and the flip
 * take as long as before, so their turns are shared.
 */
export const SVR_FLY_7: SvrFly = {
  ...SVR_FLY,
  /** Heavier on the engine: longer to pull up to speed, and sliding sideways under power costs more. */
  pull: 120,
  scrub: 100,
  /** A burn gives speed for the way it is thrown round, where it cost some: the planned one is what the race is won with. */
  burnCost: -110,
  /** A flip pays far more than a roll, and both a little further from rock, now that the line shows where rock is. */
  trick: 330,
  rollPays: 17,
  flipPays: 56,
  /** The boost is twice the push. */
  boostTop: 60,
  boostFor: 215,
  /** More is fed in, so it is fed in more gently: no tick adds more speed than before. */
  boostPull: 46,
  feed: 25,
  /** Hits are met faster too: the camera stops sooner, or it would leave the ship behind. */
  camRest: 4,
  camDraw: 7,
  /** A burn is quicker too: the camera still never turns more than 2° in a tick. */
  camTurn: 2290,
};
export const svrFly = (rev: SvrRev): SvrFly => (rev >= 7 ? SVR_FLY_7 : SVR_FLY);
const TURNS = SVR_FLY;

/** Where the hull is tested: [along the nose, along the wing, a ball's radius], in 1/256 m. The drawn ship is built on the same numbers. */
export const SVR_HULL: readonly (readonly [number, number, number])[] = [
  [0, 0, 190],
  [640, 0, 130],
  [-520, 0, 170],
  [-90, 420, 130],
  [-90, -420, 130],
  [-230, 710, 90],
  [-230, -710, 90],
];

/* The roll's turn by tick: up on its edge, held there, then on round. The flip: once round. Whole numbers, eased at both ends. */
const smooth = (t: number, n: number): number => {
  const u = Math.max(0, Math.min(n, t));
  return rnd((Q * u * u * (3 * n - 2 * u)) / (n * n * n));
};
export const SVR_ROLL_TURN: readonly number[] = Array.from(
  { length: TURNS.roll + 1 },
  (_, t) =>
    rnd((DEG(83) * smooth(t, 16)) / Q) +
    rnd((DEG(14) * t) / TURNS.roll) +
    rnd((DEG(263) * smooth(t - 31, TURNS.roll - 31)) / Q),
);
export const SVR_FLIP_TURN: readonly number[] = Array.from({ length: TURNS.flip + 1 }, (_, t) =>
  smooth(t, TURNS.flip),
);

export interface SvrState {
  /** Marks a race state (Swerve's older states carry `sv`). */
  svr: SvrRev;
  level: SvrLevel;
  seed: number;
  tick: number;
  /** The proved best run of this course (ticks), dealt with it. */
  best: number;
  x: number;
  y: number;
  z: number;
  /** The course (Q16) and the speed along it. */
  cx: number;
  cy: number;
  cz: number;
  speed: number;
  /** The nose, and where it is being swung to. */
  nx: number;
  ny: number;
  nz: number;
  mx: number;
  my: number;
  mz: number;
  /** The camera's forward (and the one it eases to), its up, the point it follows and that point's own motion. */
  fx: number;
  fy: number;
  fz: number;
  gx: number;
  gy: number;
  gz: number;
  ux: number;
  uy: number;
  uz: number;
  ax: number;
  ay: number;
  az: number;
  vx: number;
  vy: number;
  vz: number;
  /** The thumbs: the stick as sent and eased (×256), the engine, the flick count last acted on, a flick waiting its turn. */
  sa: number;
  sb: number;
  ea: number;
  eb: number;
  engine: number;
  count: number;
  next: number;
  nextFor: number;
  drift: number;
  burn: number;
  bx: number;
  by: number;
  bz: number;
  bank: number;
  /** A roll or a flip in hand: ticks left, which way, whether it has paid; the tick the last one paid and what; the flip's own up. */
  rollT: number;
  rollDir: number;
  flipT: number;
  paid: number;
  paidAt: number;
  pay: number;
  hx: number;
  hy: number;
  hz: number;
  /** Speed on its way in (it is fed in, never dropped in). */
  surge: number;
  charge: number;
  boostT: number;
  /** Where on the course: the part, the leg reached on each of its ways, the way it is nearest, how far off that (1/256 m), the distance done. */
  part: number;
  legs: [number, number, number];
  way: number;
  off: number;
  along: number;
  far: number;
  /** A hit: ticks of hold left, how long it is, the place it happened and the place it starts again from. */
  holdT: number;
  holdN: number;
  kx: number;
  ky: number;
  kz: number;
  tx: number;
  ty: number;
  tz: number;
  free: number;
  /** Rocks passed lately: the rock × 4, with 1 when it was very close and 2 when it has paid for a roll or a flip. */
  seen: number[];
  crashes: number;
  burns: number;
  burnTurn: number;
  rolls: number;
  flips: number;
  passes: number;
  boosts: number;
  top: number;
  /** 1 once a thumb has done anything: a run nobody flew scores nothing. */
  acted: number;
  /** The tick the finish ring was crossed (0 = not yet). */
  done: number;
  /** What happened this tick, for sound and effects: 1 burn, 2 roll paid, 3 flip paid, 4 pass, 5 very close, 6 boost, 7 hit, 8 back, 9 part, 10 finish, 11 roll, 12 flip, 13 empty boost, 14 wasted. */
  cue: number;
}

export const isSvrState = (s: unknown): s is SvrState =>
  !!s && ((s as SvrState).svr === 6 || (s as SvrState).svr === 7 || (s as SvrState).svr === 8);
export const svrLen = (x: number, y: number, z: number): number => isqrt(x * x + y * y + z * z);

/** How far along a leg of a way a point is, and how far off it (1/256 m). */
export function svrNearest(
  way: SvrWay,
  j: number,
  x: number,
  y: number,
  z: number,
): { t: number; d: number } {
  const o = way.posts[j]!,
    a = x - o.x,
    b = y - o.y,
    c = z - o.z,
    t = Math.max(
      0,
      Math.min(way.len[j]!, rnd((a * way.dx[j]! + b * way.dy[j]! + c * way.dz[j]!) / Q)),
    );
  return {
    t,
    d: svrLen(
      a - rnd((way.dx[j]! * t) / Q),
      b - rnd((way.dy[j]! * t) / Q),
      c - rnd((way.dz[j]! * t) / Q),
    ),
  };
}
const before = (way: SvrWay, j: number): number => {
  let n = 0;
  for (let i = 0; i < j; i++) n += way.len[i]!;
  return n;
};

/** A point some way ahead of the ship along the way it is on (1/256 m), into the parts after it. */
export function svrAhead(
  c: SvrCourse,
  s: Pick<SvrState, "part" | "way" | "legs" | "x" | "y" | "z">,
  metres: number,
  way = s.way,
): [number, number, number] {
  let part = Math.min(s.part, c.parts.length - 1),
    w = c.parts[part]!.ways[way] ?? c.parts[part]!.ways[0]!,
    j = Math.min(s.legs[way] ?? 0, w.len.length - 1);
  let t = svrNearest(w, j, rnd(s.x / 256), rnd(s.y / 256), rnd(s.z / 256)).t + metres * 256;
  for (;;) {
    if (t <= w.len[j]!) break;
    if (j < w.len.length - 1) {
      t -= w.len[j]!;
      j++;
      continue;
    }
    if (part >= c.parts.length - 1) break;
    t -= w.len[j]!;
    part++;
    w = c.parts[part]!.ways[0]!;
    j = 0;
  }
  const o = w.posts[j]!;
  return [
    o.x + rnd((w.dx[j]! * t) / Q),
    o.y + rnd((w.dy[j]! * t) / Q),
    o.z + rnd((w.dz[j]! * t) / Q),
  ];
}

export function svrInit(seed: number, level: SvrLevel, best: number, rev: SvrRev): SvrState {
  const base = svrLevels(rev)[level].base;
  return {
    svr: rev,
    level,
    seed,
    tick: 0,
    best,
    x: 0,
    y: 0,
    z: 0,
    cx: 0,
    cy: 0,
    cz: Q,
    speed: rnd(ms(base) / 2),
    nx: 0,
    ny: 0,
    nz: Q,
    mx: 0,
    my: 0,
    mz: Q,
    fx: 0,
    fy: 0,
    fz: Q,
    gx: 0,
    gy: 0,
    gz: Q,
    ux: 0,
    uy: Q,
    uz: 0,
    ax: 0,
    ay: 0,
    az: 0,
    vx: 0,
    vy: 0,
    vz: rnd(ms(base) / 2),
    sa: 0,
    sb: 0,
    ea: 0,
    eb: 0,
    engine: 1,
    count: 0,
    next: 0,
    nextFor: 0,
    drift: 0,
    burn: 0,
    bx: 0,
    by: 0,
    bz: Q,
    bank: 0,
    rollT: 0,
    rollDir: 1,
    flipT: 0,
    paid: 0,
    paidAt: -SVR_FLY.rest,
    pay: 0,
    hx: 0,
    hy: Q,
    hz: 0,
    surge: 0,
    charge: 0,
    boostT: 0,
    part: 0,
    legs: [0, 0, 0],
    way: 0,
    off: 0,
    along: 0,
    far: 0,
    holdT: 0,
    holdN: 0,
    kx: 0,
    ky: 0,
    kz: 0,
    tx: 0,
    ty: 0,
    tz: 0,
    free: 0,
    seen: [],
    crashes: 0,
    burns: 0,
    burnTurn: 0,
    rolls: 0,
    flips: 0,
    passes: 0,
    boosts: 0,
    top: 0,
    acted: 0,
    done: 0,
    cue: 0,
  };
}
export const svrClone = (s: SvrState): SvrState => ({
  ...s,
  legs: [s.legs[0], s.legs[1], s.legs[2]],
  seen: s.seen.slice(),
});

/** The ship's own right and up (Q16) from its nose, the camera's up, its bank and whatever roll and flip it is in. */
export function svrBody(s: SvrState): {
  n: [number, number, number];
  r: [number, number, number];
  u: [number, number, number];
  hop: number;
} {
  const F = svrFly(s.svr);
  // Right = up × nose, for a z-ahead, y-up, x-right space.
  let rx = (s.uy * s.nz - s.uz * s.ny) / Q,
    ry = (s.uz * s.nx - s.ux * s.nz) / Q,
    rz = (s.ux * s.ny - s.uy * s.nx) / Q;
  const l = svrLen(rnd(rx), rnd(ry), rnd(rz)) || 1;
  rx = rnd((rx * Q) / l);
  ry = rnd((ry * Q) / l);
  rz = rnd((rz * Q) / l);
  let ux = rnd((s.ny * rz - s.nz * ry) / Q),
    uy = rnd((s.nz * rx - s.nx * rz) / Q),
    uz = rnd((s.nx * ry - s.ny * rx) / Q);
  const g = s.bank + (s.rollT ? s.rollDir * SVR_ROLL_TURN[F.roll - s.rollT]! : 0);
  if (g) {
    const c = icos(g),
      k = isin(g),
      ax = rnd((rx * c - ux * k) / 16384),
      ay = rnd((ry * c - uy * k) / 16384),
      az = rnd((rz * c - uz * k) / 16384);
    ux = rnd((ux * c + rx * k) / 16384);
    uy = rnd((uy * c + ry * k) / 16384);
    uz = rnd((uz * c + rz * k) / 16384);
    rx = ax;
    ry = ay;
    rz = az;
  }
  let nx = s.nx,
    ny = s.ny,
    nz = s.nz,
    hop = 0;
  if (s.flipT) {
    const f = SVR_FLIP_TURN[F.flip - s.flipT]!,
      c = icos(f),
      k = isin(f),
      ax = rnd((nx * c + ux * k) / 16384),
      ay = rnd((ny * c + uy * k) / 16384),
      az = rnd((nz * c + uz * k) / 16384);
    ux = rnd((ux * c - nx * k) / 16384);
    uy = rnd((uy * c - ny * k) / 16384);
    uz = rnd((uz * c - nz * k) / 16384);
    nx = ax;
    ny = ay;
    nz = az;
    hop = svrHop(s);
  }
  return { n: [nx, ny, nz], r: [rx, ry, rz], u: [ux, uy, uz], hop };
}
/** How far a flip has carried the ship off its line (1/65536 m). */
export const svrHop = (s: SvrState, F = svrFly(s.svr)): number =>
  s.flipT ? rnd((F.hop * Q * (16384 - icos(rnd(((F.flip - s.flipT) * Q) / F.flip)))) / 32768) : 0;

export interface SvrInput {
  a: number;
  b: number;
  engine: boolean;
  flick: number;
}

/** One tick, in place. `e` is the log's event for the tick, or null. */
export function svrStep(s: SvrState, e: Pick<ArcadeInputEvent, "a" | "b" | "c"> | null): void {
  if (s.done || s.tick >= SVR_RUN_TICKS) return;
  const C = svrCourse(s.seed, s.level, s.svr),
    L = svrLevels(s.svr)[s.level],
    F = svrFly(s.svr),
    base = ms(L.base);
  s.tick++;
  s.cue = 0;
  if (e) {
    s.sa = e.a;
    s.sb = e.b;
    s.engine = e.c & 1;
    s.acted = 1;
    const count = e.c >> 4;
    if (count !== s.count) {
      s.count = count;
      s.next = (e.c >> 1) & 7;
      s.nextFor = 16;
    }
  }
  s.ea += rnd((s.sa * 256 - s.ea) / F.stickEase);
  s.eb += rnd((s.sb * 256 - s.eb) / F.stickEase);
  if (Math.abs(s.sa * 256 - s.ea) < F.stickEase) s.ea = s.sa * 256;
  if (Math.abs(s.sb * 256 - s.eb) < F.stickEase) s.eb = s.sb * 256;

  if (s.holdT) {
    hold(s, C);
    return;
  }
  if (s.free) s.free--;

  /* A flick: a roll, a flip or the boost; one asked for a moment early waits its turn. */
  if (s.next) {
    if (s.next === SVR_BOOST) {
      if (s.charge >= F.boostFrom) {
        s.boostT = Math.max(s.boostT, 0) + rnd((F.boostFor * s.charge) / 1000);
        s.charge = 0;
        s.boosts++;
        s.cue = 6;
      } else s.cue = 13;
      s.next = 0;
    } else if (!s.rollT && !s.flipT) {
      s.paid = 0;
      if (s.next === SVR_FLIP) {
        s.flipT = F.flip + 1;
        s.hx = s.ux;
        s.hy = s.uy;
        s.hz = s.uz;
        s.cue = 12;
      } else {
        s.rollT = F.roll + 1;
        s.rollDir = s.next === SVR_ROLL_LEFT ? -1 : 1;
        s.cue = 11;
      }
      s.next = 0;
    } else if (--s.nextFor <= 0) s.next = 0;
  }

  /* The nose: where the stick holds it, measured from the course on the screen the player sees. */
  // In a flip the nose is going over, so the engine steers nothing: a flip is a promise to go straight for a second.
  const on = s.engine === 1 && !s.flipT;
  const cn = (s.cx * s.nx + s.cy * s.ny + s.cz * s.nz) / Q;
  if (on) {
    if (!s.burn && s.drift >= F.burnDrift && cn < icos(DEG(F.burnFrom)) * 4) {
      s.burn = 1;
      s.bx = s.nx;
      s.by = s.ny;
      s.bz = s.nz;
      s.burns++;
      s.cue = 1;
    }
    s.drift = 0;
  } else {
    if (!s.flipT) s.drift++;
    s.burn = 0;
  }
  let ox: number, oy: number, oz: number;
  if (s.burn) {
    ox = s.bx;
    oy = s.by;
    oz = s.bz;
  } else {
    // Right on the screen = up × forward.
    const rx = rnd((s.uy * s.fz - s.uz * s.fy) / Q),
      ry = rnd((s.uz * s.fx - s.ux * s.fz) / Q),
      rz = rnd((s.ux * s.fy - s.uy * s.fx) / Q);
    const m = Math.min(SVR_STICK * 256, svrLen(s.ea, s.eb, 0));
    ox = s.cx;
    oy = s.cy;
    oz = s.cz;
    if (m > 128 && !s.flipT) {
      let px = rnd((rx * s.ea + s.ux * s.eb) / m),
        py = rnd((ry * s.ea + s.uy * s.eb) / m),
        pz = rnd((rz * s.ea + s.uz * s.eb) / m);
      const k = (px * s.cx + py * s.cy + pz * s.cz) / Q;
      px -= rnd((s.cx * k) / Q);
      py -= rnd((s.cy * k) / Q);
      pz -= rnd((s.cz * k) / Q);
      const l = svrLen(px, py, pz);
      if (l > 4000) {
        // Gentle in the middle, all there at the edge.
        const full = SVR_STICK * 256,
          g = rnd(
            (DEG(on ? F.leanOn : F.leanOff) * rnd((m * (45 * full + 55 * m)) / (100 * full))) /
              full,
          ),
          c = icos(g),
          i = isin(g);
        ox = rnd((s.cx * c) / 16384 + (px * i * 4) / l);
        oy = rnd((s.cy * c) / 16384 + (py * i * 4) / l);
        oz = rnd((s.cz * c) / 16384 + (pz * i * 4) / l);
      }
    }
  }
  const ease = on ? F.noseOn : F.noseOff;
  s.mx += rnd((ox - s.mx) / ease);
  s.my += rnd((oy - s.my) / ease);
  s.mz += rnd((oz - s.mz) / ease);
  let l = svrLen(s.mx, s.my, s.mz) || 1;
  s.mx = rnd((s.mx * Q) / l);
  s.my = rnd((s.my * Q) / l);
  s.mz = rnd((s.mz * Q) / l);
  s.nx += rnd((s.mx - s.nx) / ease);
  s.ny += rnd((s.my - s.ny) / ease);
  s.nz += rnd((s.mz - s.nz) / ease);
  l = svrLen(s.nx, s.ny, s.nz) || 1;
  s.nx = rnd((s.nx * Q) / l);
  s.ny = rnd((s.ny * Q) / l);
  s.nz = rnd((s.nz * Q) / l);

  /* The course: the engine brings it round to the nose, slowly; a burn throws it round. Coasting, it stays as it is. */
  const cos = (s.cx * s.nx + s.cy * s.ny + s.cz * s.nz) / Q;
  let turned = 0;
  if (on) {
    const px = s.nx - rnd((s.cx * cos) / Q),
      py = s.ny - rnd((s.cy * cos) / Q),
      pz = s.nz - rnd((s.cz * cos) / Q),
      side = svrLen(px, py, pz);
    // Milliradians × 1000 a tick.
    let w = Math.min(
      50000,
      rnd((side * F.grip * 1000 * 1000) / (3600 * Math.max(s.speed, ms(12)))),
    );
    if (s.burn) {
      // How far there is to go: the sine, or past a right angle the whole quarter and more.
      const left = cos > 0 ? rnd((side * 1000) / Q) : 1000 + rnd((-cos * 1000) / Q);
      w = Math.max(
        w,
        Math.min(rnd((F.burnSwing * 1000 * smooth(s.burn, F.burnEase)) / Q), left * 105),
      );
      if (left < 60 || s.burn >= F.burnFor) s.burn = 0;
      else s.burn++;
      s.speed -= rnd((s.speed * w * F.burnCost) / 1e9);
      s.burnTurn += w;
    }
    if (side > 60) {
      turned = w;
      s.cx += rnd((px * w * Q) / (side * 1e6));
      s.cy += rnd((py * w * Q) / (side * 1e6));
      s.cz += rnd((pz * w * Q) / (side * 1e6));
      l = svrLen(s.cx, s.cy, s.cz) || 1;
      s.cx = rnd((s.cx * Q) / l);
      s.cy = rnd((s.cy * Q) / l);
      s.cz = rnd((s.cz * Q) / l);
    }
  }

  /* The speed. */
  const top = base + (s.boostT ? ms(F.boostTop) : 0);
  if (s.boostT) {
    s.speed += rnd(Math.max(0, top - s.speed) / F.boostPull);
    s.boostT--;
  }
  if (s.engine && !s.burn && s.flipT && s.speed < base) s.speed += rnd((base - s.speed) / F.pull);
  else if (on && s.speed < base)
    s.speed += rnd(((base - s.speed) * Math.max(0, cos)) / (Q * F.pull)) + (cos > 0 ? 40 : 0);
  else if (s.speed > base && !s.boostT)
    s.speed -= rnd((s.speed - base) / (on ? F.bleedOn : F.bleedOff));
  if (on && !s.burn) s.speed -= rnd((s.speed * (Q - cos)) / (Q * F.scrub));
  if (s.surge) {
    const k = Math.trunc(s.surge / F.feed) || Math.sign(s.surge);
    s.surge -= k;
    s.speed += k;
  }
  const wide = L.wide * 256;
  if (s.off > wide) {
    const slow = rnd((base * 46) / 100);
    if (s.speed > slow)
      s.speed -= rnd(((s.speed - slow) * Math.min(256, rnd((s.off - wide) / 10))) / (256 * 40));
  }
  s.speed = Math.max(ms(4), s.speed);
  if (s.speed > s.top) s.top = s.speed;
  const dx = rnd((s.cx * s.speed) / Q),
    dy = rnd((s.cy * s.speed) / Q),
    dz = rnd((s.cz * s.speed) / Q);
  s.x += dx;
  s.y += dy;
  s.z += dz;

  /* The bank leans into the turn, and follows the nose out in a drift. */
  {
    const rx = (s.uy * s.fz - s.uz * s.fy) / Q,
      ry = (s.uz * s.fx - s.ux * s.fz) / Q,
      rz = (s.ux * s.fy - s.uy * s.fx) / Q;
    const lean = ((s.nx - s.cx) * rx + (s.ny - s.cy) * ry + (s.nz - s.cz) * rz) / Q,
      most = DEG(44);
    s.bank += rnd(
      (Math.max(-most, Math.min(most, rnd((lean * DEG(on ? 74 : 40)) / Q))) - s.bank) / 14,
    );
  }
  if (s.rollT) {
    s.rollT--;
    if (!s.rollT) spent(s);
  }
  if (s.flipT) {
    s.flipT--;
    if (!s.flipT) spent(s);
  }

  place(s, C);
  camera(s, C, dx, dy, dz, turned);
  if (!s.done) rocks(s, C);
}

/** A roll or a flip that never came near rock costs a little. */
function spent(s: SvrState): void {
  const F = svrFly(s.svr);
  if (!s.paid) {
    s.surge -= ms(F.wasted);
    s.cue = 14;
  }
}

/** Where the ship is on the course. */
function place(s: SvrState, C: SvrCourse): void {
  const x = rnd(s.x / 256),
    y = rnd(s.y / 256),
    z = rnd(s.z / 256);
  for (let guard = 0; guard < 3; guard++) {
    const part = C.parts[s.part]!;
    let out = false;
    part.ways.forEach((w, i) => {
      const j = s.legs[i as 0 | 1 | 2],
        o = w.posts[j + 1]!;
      if ((x - o.x) * w.nx[j]! + (y - o.y) * w.ny[j]! + (z - o.z) * w.nz[j]! < 0) return;
      if (j < w.len.length - 1) s.legs[i as 0 | 1 | 2] = j + 1;
      else if (svrNearest(w, j, x, y, z).d < 90 * 256) out = true;
    });
    if (!out) break;
    s.part++;
    s.legs = [0, 0, 0];
    s.way = 0;
    s.cue = s.cue || 9;
    if (s.part >= C.parts.length) {
      s.part = C.parts.length - 1;
      s.legs = [C.parts[s.part]!.ways[0]!.len.length - 1, 0, 0];
      s.done = s.tick;
      s.along = s.far = C.len;
      s.cue = 10;
      return;
    }
  }
  const part = C.parts[s.part]!;
  let best = -1,
    off = 0,
    along = 0;
  part.ways.forEach((w, i) => {
    const j = s.legs[i as 0 | 1 | 2],
      n = svrNearest(w, j, x, y, z),
      d = n.d - (i === s.way ? 4 * 256 : 0);
    if (best < 0 || d < best) {
      best = d;
      off = n.d;
      s.way = i;
      along = part.from + rnd(((before(w, j) + n.t) * part.len) / w.total);
    }
  });
  s.off = off;
  s.along = along;
  if (along > s.far) s.far = along;
}

/** The camera: eased twice, so that no change of course, nose or speed ever reaches the screen as a jolt. */
function camera(
  s: SvrState,
  C: SvrCourse,
  dx: number,
  dy: number,
  dz: number,
  turned: number,
): void {
  const a = svrAhead(C, s, 62),
    ax = a[0] - rnd(s.x / 256),
    ay = a[1] - rnd(s.y / 256),
    az = a[2] - rnd(s.z / 256),
    l = svrLen(ax, ay, az) || 1;
  // Mostly the course, some of the way ahead, and in a drift or a burn a share of the nose.
  const n = s.engine && !s.burn ? 22 : 62,
    w = 26;
  let gx = s.cx * 100 + s.nx * n + rnd((ax * Q * w) / l),
    gy = s.cy * 100 + s.ny * n + rnd((ay * Q * w) / l),
    gz = s.cz * 100 + s.nz * n + rnd((az * Q * w) / l);
  let k = svrLen(gx, gy, gz) || 1;
  gx = rnd((gx * Q) / k);
  gy = rnd((gy * Q) / k);
  gz = rnd((gz * Q) / k);
  const ease = turned > 25000 ? 11 : 13;
  s.gx += rnd((gx - s.gx) / ease);
  s.gy += rnd((gy - s.gy) / ease);
  s.gz += rnd((gz - s.gz) / ease);
  k = svrLen(s.gx, s.gy, s.gz) || 1;
  s.gx = rnd((s.gx * Q) / k);
  s.gy = rnd((s.gy * Q) / k);
  s.gz = rnd((s.gz * Q) / k);
  let sx = rnd((s.gx - s.fx) / 10),
    sy = rnd((s.gy - s.fy) / 10),
    sz = rnd((s.gz - s.fz) / 10);
  const F = svrFly(s.svr),
    step = svrLen(sx, sy, sz);
  if (step > F.camTurn) {
    sx = rnd((sx * F.camTurn) / step);
    sy = rnd((sy * F.camTurn) / step);
    sz = rnd((sz * F.camTurn) / step);
  }
  s.fx += sx;
  s.fy += sy;
  s.fz += sz;
  k = svrLen(s.fx, s.fy, s.fz) || 1;
  s.fx = rnd((s.fx * Q) / k);
  s.fy = rnd((s.fy * Q) / k);
  s.fz = rnd((s.fz * Q) / k);
  // Its up is carried along, and finds level again slowly whenever the ship is not going straight up or down.
  const level = rnd(Math.max(0, Q - Math.abs(s.fy)) / 90);
  let ux = s.ux,
    uy = s.uy + level,
    uz = s.uz;
  const d = (ux * s.fx + uy * s.fy + uz * s.fz) / Q;
  ux -= rnd((s.fx * d) / Q);
  uy -= rnd((s.fy * d) / Q);
  uz -= rnd((s.fz * d) / Q);
  k = svrLen(ux, uy, uz) || 1;
  s.ux = rnd((ux * Q) / k);
  s.uy = rnd((uy * Q) / k);
  s.uz = rnd((uz * Q) / k);
  // The point it follows has a weight of its own.
  const rest = s.holdT ? F.camRest : 9,
    // (Drawn in harder a tick at a time, so the camera is not thrown.)
    draw = s.holdT ? Math.max(F.camDraw, 12 - (s.holdN - s.holdT)) : 14;
  s.vx += rnd((dx - s.vx) / rest);
  s.vy += rnd((dy - s.vy) / rest);
  s.vz += rnd((dz - s.vz) / rest);
  // It rises with half of a flip, so the ship goes up the screen and the camera goes with it.
  const hop = svrHop(s) / 2;
  s.ax += s.vx + rnd((s.x + rnd((s.hx * hop) / Q) - s.ax) / draw);
  s.ay += s.vy + rnd((s.y + rnd((s.hy * hop) / Q) - s.ay) / draw);
  s.az += s.vz + rnd((s.z + rnd((s.hz * hop) / Q) - s.az) / draw);
}

/** The hull against the rock: a hit, a close pass, or neither. */
function rocks(s: SvrState, C: SvrCourse): void {
  const F = svrFly(s.svr),
    px = rnd(s.x / 256),
    py = rnd(s.y / 256),
    pz = rnd(s.z / 256),
    list = svrNear(C, px, py, pz);
  if (!list.length) return;
  let body: ReturnType<typeof svrBody> | null = null,
    hx = 0,
    hy = 0,
    hz = 0;
  const hop = svrHop(s);
  if (hop) {
    hx = rnd((s.hx * hop) / (Q * 256));
    hy = rnd((s.hy * hop) / (Q * 256));
    hz = rnd((s.hz * hop) / (Q * 256));
  }
  const near = rnd((F.near * 256) / 100),
    tight = rnd((F.tight * 256) / 100);
  for (const k of list) {
    const x = px + hx - k.x,
      y = py + hy - k.y,
      z = pz + hz - k.z,
      reach = k.r + near + 820;
    if (x * x + y * y + z * z > reach * reach) continue;
    body ??= svrBody(s);
    let gap = 1e9;
    for (const h of SVR_HULL) {
      const ax = x + (body.n[0] * h[0] + body.r[0] * h[1]) / Q,
        ay = y + (body.n[1] * h[0] + body.r[1] * h[1]) / Q,
        az = z + (body.n[2] * h[0] + body.r[2] * h[1]) / Q;
      const X = rnd(ax),
        Y = rnd(ay),
        Z = rnd(az),
        d = svrSkin(k, X, Y, Z, svrLen(X, Y, Z)) - h[2];
      if (d < gap) gap = d;
    }
    if (gap < 0) {
      if (!s.free) {
        crash(s, C);
        return;
      }
      continue;
    }
    if (gap > near) continue;
    const turning = s.rollT > 0 || s.flipT > 0,
      trick = turning && gap < rnd((F.trick * 256) / 100),
      close = gap < tight || trick;
    let at = s.seen.findIndex((v) => v >> 2 === k.group),
      add = 0;
    if (at < 0) {
      add = close ? F.charge * 2 : F.charge;
      s.seen.push(k.group * 4 + (close ? 1 : 0));
      if (s.seen.length > 14) s.seen.shift();
      at = s.seen.length - 1;
      s.passes++;
    } else if (close && !(s.seen[at]! & 1)) {
      add = F.charge;
      s.seen[at] = s.seen[at]! | 1;
    }
    if (add) {
      s.charge = Math.min(1000, s.charge + add);
      s.cue = s.cue || (close ? 5 : 4);
    }
    // A rock pays for one roll or flip, so there is nothing in spinning beside the same one.
    if (trick && !s.paid && !(s.seen[at]! & 2)) {
      s.paid = 1;
      s.seen[at] = s.seen[at]! | 2;
      const share = Math.min(F.rest, s.tick - s.paidAt);
      s.paidAt = s.tick;
      s.pay = rnd((ms(s.flipT ? F.flipPays : F.rollPays) * share) / F.rest) - ms(F.price);
      s.surge += s.pay;
      if (s.flipT) {
        s.flips++;
        s.cue = 3;
      } else {
        s.rolls++;
        s.cue = 2;
      }
    }
  }
}

function crash(s: SvrState, C: SvrCourse): void {
  const F = svrFly(s.svr);
  s.crashes++;
  s.holdN = s.holdT = Math.min(F.holdMost, F.hold + F.holdMore * (s.crashes - 1));
  s.speed = 0;
  s.surge = 0;
  s.boostT = 0;
  s.burn = 0;
  s.drift = 0;
  s.next = 0;
  s.cue = 7;
  const hop = svrHop(s);
  s.x += rnd((s.hx * hop) / Q);
  s.y += rnd((s.hy * hop) / Q);
  s.z += rnd((s.hz * hop) / Q);
  s.rollT = 0;
  s.flipT = 0;
  s.kx = s.x;
  s.ky = s.y;
  s.kz = s.z;
  const p = svrAhead(C, s, 0);
  s.tx = p[0] * 256;
  s.ty = p[1] * 256;
  s.tz = p[2] * 256;
}

/** The hold: the ship tumbles off the rock back to clear space, and comes round to face the way on. */
function hold(s: SvrState, C: SvrCourse): void {
  const F = svrFly(s.svr);
  s.holdT--;
  const t = smooth(s.holdN - s.holdT, s.holdN),
    ox = s.x,
    oy = s.y,
    oz = s.z;
  s.x = s.kx + rnd(((s.tx - s.kx) * t) / Q);
  s.y = s.ky + rnd(((s.ty - s.ky) * t) / Q);
  s.z = s.kz + rnd(((s.tz - s.kz) * t) / Q);
  const w = C.parts[s.part]!.ways[s.way]!,
    j = s.legs[s.way as 0 | 1 | 2];
  for (const [a, b] of [
    ["m", 9],
    ["n", 9],
    ["c", 7],
  ] as const) {
    const X = `${a}x` as "mx",
      Y = `${a}y` as "my",
      Z = `${a}z` as "mz";
    s[X] += rnd((w.dx[j]! - s[X]) / b);
    s[Y] += rnd((w.dy[j]! - s[Y]) / b);
    s[Z] += rnd((w.dz[j]! - s[Z]) / b);
    const l = svrLen(s[X], s[Y], s[Z]) || 1;
    s[X] = rnd((s[X] * Q) / l);
    s[Y] = rnd((s[Y] * Q) / l);
    s[Z] = rnd((s[Z] * Q) / l);
  }
  s.bank += rnd(-s.bank / 10);
  s.off = 0;
  camera(s, C, s.x - ox, s.y - oy, s.z - oz, 0);
  if (!s.holdT) {
    s.cx = s.nx = s.mx = w.dx[j]!;
    s.cy = s.ny = s.my = w.dy[j]!;
    s.cz = s.nz = s.mz = w.dz[j]!;
    s.free = F.free;
    s.cue = 8;
  }
}

/* --------------------------------- the score ---------------------------------- */

/** Course: 150 for the finish; short of it, the share of the way flown, below 150 whatever happens. */
export const svrCoursePoints = (s: SvrState): number =>
  s.done ? 150 : Math.min(149, Math.floor((149 * s.far) / svrCourse(s.seed, s.level, s.svr).len));
/** Time: 50 at the course's proved best run or faster, none at the clock. */
export const svrTimePoints = (s: SvrState): number =>
  s.done
    ? Math.max(
        0,
        Math.min(
          50,
          Math.floor((50 * (SVR_RUN_TICKS - s.done)) / Math.max(1, SVR_RUN_TICKS - s.best)),
        ),
      )
    : 0;
const secs = (ticks: number): string => {
  const t = Math.floor(ticks / 6);
  return `${Math.floor(t / 10)}.${t % 10} s`;
};
/** The race on the arcade scoring standard (arcadeStandard.ts): two parts, 200. swerveRev 6, 7 and 8 score alike; the stamp named is the dealt one. */
export const SVR_STD_SPEC: StdSpec = {
  field: "swerveRev",
  rev: SWERVE_REV_LEVELS,
  parts: [
    {
      key: "core",
      label: "Course",
      max: 150,
      of: 1,
      item: "course",
      how: "all 150 for flying through the finish ring; short of it, up to 149 by how far you got",
    },
    {
      key: "time",
      label: "Time",
      max: 50,
      of: 1,
      item: "run",
      how: "a finished run: all 50 at the course\u2019s best time or faster, fewer the closer you are to 90 seconds",
    },
  ],
};
export function svrStdParts(s: SvrState): StdPart[] {
  return [
    stdPart(
      SVR_STD_SPEC,
      "core",
      svrCoursePoints(s),
      s.done
        ? "finished"
        : `${Math.floor((100 * s.far) / svrCourse(s.seed, s.level, s.svr).len)}% of the way`,
    ),
    stdPart(
      SVR_STD_SPEC,
      "time",
      svrTimePoints(s),
      s.done ? `${secs(s.done)} (best ${secs(s.best)})` : "not finished",
    ),
  ];
}
export const svrScore = (s: SvrState): number => stdScore(svrStdParts(s), s.acted === 1);
/** The band curve (liveBands.ts): the way flown, in per cent, on a straight line to the finish. */
export const SVR_BAND_CURVE = bandCurve([0, 100], [0, 150]);
export function svrBandParts(s: SvrState): BandParts {
  const parts = svrStdParts(s),
    pct = s.done ? 100 : Math.floor((100 * s.far) / svrCourse(s.seed, s.level, s.svr).len);
  return {
    units: pct,
    points: parts[0]!.points,
    bonus: parts[1]!.points,
    penalty: 0,
    finished: s.done > 0,
    text: `${pct}% of the way`,
  };
}

export interface SvrCheckpoint {
  tick: number;
  checksum: number;
}
export function svrCheckpoint(s: SvrState): SvrCheckpoint {
  let h = 0x811c9dc5;
  for (const v of [
    s.tick,
    s.x,
    s.y,
    s.z,
    s.cx,
    s.cy,
    s.cz,
    s.nx,
    s.ny,
    s.nz,
    s.speed,
    s.charge,
    s.boostT,
    s.surge,
    s.part,
    s.along,
    s.crashes,
    s.fx,
    s.fy,
    s.fz,
    s.ux,
    s.rollT,
    s.flipT,
    s.holdT,
    s.done,
  ])
    h = Math.imul(h ^ (v | 0), 0x01000193) ^ (h >>> 13);
  return { tick: s.tick, checksum: h >>> 0 };
}

/** The race as an arcade game. `best` is the dealt course's proved run (ticks). */
export function swerveRaceGame(
  level: SvrLevel,
  best: number,
  rev: SvrRev,
  draw: ArcadeGame<SvrState, ArcadeInputEvent | null>["draw"] = () => {},
): ArcadeGame<SvrState, ArcadeInputEvent | null> {
  return {
    key: rev === 6 ? `swerve-race-${level}` : `swerve-race${rev}-${level}`,
    runTicks: SVR_RUN_TICKS,
    init: (seed) => svrInit(seed, level, best, rev),
    step: (state, input) => {
      const next = svrClone(state);
      svrStep(next, input);
      return next;
    },
    isOver: (state) => state.done > 0 || state.tick >= SVR_RUN_TICKS,
    score: svrScore,
    draw,
    inputRanges: SVR_INPUT_RANGES,
  };
}
