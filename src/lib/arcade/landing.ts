/**
 * Landing Lights (Attention, real time, Dec 2026; `landingRev` 1): the deterministic sim.
 *
 * A fixed 360 × 640 world, 60 ticks a second, positions and speeds in 1/256 px integers (FP), no floats, no clock, no
 * Math.random. The arrival schedule (tick, entry point, heading target, colour, kind, low fuel) is dealt once on the
 * server from the room seed and stored on the round (`landingDeal.ts`); the sim only reads it, so the phone and the
 * server replay fly the same planes.
 *
 * Input is one drag at a time (k = 7, `a`, `b` the finger in world px, `c` 1 while held, 0 on release), logged on the
 * tick it applied. A press within 30 px of a plane grabs it. On revision 3 only a drag replaces its path. While held, the line's end
 * leads the finger by 42 px straight up, easing in over the first 24 px of the drag (`llLineEnd`), and a point joins the
 * path once it is over 6 px from the last. On release a path that ends on the runway of the plane's colour (or, for a
 * helicopter, on the helipad) is cleared to land: its runway points are replaced by the threshold, and the plane lands
 * when it gets there. A plane with no path, or past the end of an uncleared one, flies straight and turns back off
 * the field's edges.
 *
 * Two planes closer than 36 px touch: the run ends. Closer than 84 px is a close call; one that lasts over 1 s counts.
 * A low-fuel plane (Normal and up, one arrival in four) diverts if not landed within 25 s of arriving: it leaves, no
 * landing and no touch.
 *
 * Scoring (the arcade standard, `docs/arcade-standard/landing.md`): Landings 120 on a straight line, full at the level's
 * goal (a low-fuel landing counts 2); Survive 50, the share of the 75 s flown without a touch; Clean 30, less 5 for each
 * close call over 1 s and 5 for each diversion. 200 in all.
 */
import { clampInt, isqrt, setLength, inputRange, type ArcadeGame, type ArcadeInputEvent, type InputRange } from "./engine";
import { STD_MAX, stdFinal, stdLine, stdPart, type StdPart, type StdSpec } from "./arcadeStandard";
import { bandCurve } from "./scoreBands";

/** The first stamp's rules (rounds dealt before 22 Dec 2026 replay on them). */
export const LANDING_REV_FIRST = 1;
/**
 * The Attention gameplay build (22 Dec 2026, docs/gameplay/games/landing.md): Expert's traffic peaks, staggered
 * arrivals, contacts resolved before a landing on the same tick, a touched run at most 199, a run with no landing 0, and
 * the run's busiest moments and near misses recorded.
 */
export const LANDING_REV_TRAFFIC = 2;
/** 30 December. All arrivals can land. Tap to inspect an approach, tap again to commit, or draw a route. */
export const LANDING_REV = 3;

/* ---- landingRev 2's numbers (docs/gameplay/games/landing.md; Trial, for Joe's tuning) ---- */
/** Agreed: a traffic peak is this many planes in the air at once (Expert's reference run has two). */
export const LL_PEAK_PLANES = 7;
/** Agreed: this many separate peaks on Expert's clean reference run. */
export const LL_PEAKS = 2;
/** Trial: each peak holds at least this long without a break (2 s). */
export const LL_PEAK_TICKS = 120;
/** Trial: two peaks are separate once fewer than LL_PEAK_PLANES have been in the air this long between them (1 s; the
 * page asks only that the count drops). */
export const LL_LULL_TICKS = 60;
/** Trial: a plane comes in at least this far from where the one before it came in (px), so approaches are staggered. */
export const LL_STAGGER = 120;
/** Trial: a run that ends in a touch scores at most this, on the last tick as well. */
export const LL_TOUCH_CAP = 199;
export type LandingLevel = "easy" | "normal" | "hard" | "expert";
export const LANDING_LEVELS: readonly LandingLevel[] = ["easy", "normal", "hard", "expert"];

/** The world (px). */
export const LL_W = 360;
export const LL_H = 640;
/** Fixed point: 256 units a px. */
export const LL_FP = 256;
/** 75 s at 60 ticks a second. */
export const LL_RUN_TICKS = 4500;
export const LL_TICKS_PER_SECOND = 60;
/** A plane's collision radius (px): the drawn plane reaches it, within 2 px (the arcade bounds rule). */
export const LL_R = 18;
/** Two planes closer than this touch (centre to centre, px). */
export const LL_TOUCH = 2 * LL_R;
/** Closer than this is a close call (px); the two red rings meet at it. */
export const LL_WARN = 84;
/** A close call counts once it has lasted over this many ticks (1 s). */
export const LL_CLOSE_TICKS = 60;
/** A press within this of a plane's centre grabs it (px; a 60 px target). */
export const LL_GRAB = 30;
/** The line's end leads the finger by this much, straight up (px) ... */
export const LL_OFF = 42;
/** ... easing in over the first this much of the drag (px). */
export const LL_OFF_RAMP = 24;
/** A drawn point joins the path once it is over this far from the last one (px). */
export const LL_STEP = 6;
/** The most points a path holds; later points are not added. */
export const LL_PATH_MAX = 64;
/** A low-fuel plane's fuel: 25 s. */
export const LL_FUEL_TICKS = 1500;
/** Stored with a rev 3 deal. The replay and its signed result both use the same weight. */
export const LL_FUEL_UNITS = 2;
/** The drag event's kind (the arcade engine's drag). */
export const LL_INPUT = 7;
/** Each part of the score. */
export const LL_CORE_MAX = 120;
export const LL_SURVIVE_MAX = 50;
export const LL_CLEAN_MAX = 30;
export const LL_CLOSE_COST = 5;
export const LL_DIVERT_COST = 5;

export const LL_KIND_PROP = 0;
export const LL_KIND_JET = 1;
export const LL_KIND_HELI = 2;
/** The helicopters' colour index (white, the "H" pad). */
export const LL_HELI_C = 4;

export interface LandingLevelSpec {
  /** Runways in use (the first n of LL_RUNWAYS). */
  rws: number;
  /** Most planes in the air at once (the deal keeps to it). */
  maxAir: number;
  /** Landings for the full core part (a low-fuel landing counts 2). */
  goal: number;
  /** One arrival in this many is a jet (0: none). */
  jetEvery: number;
  /** One arrival in this many is a helicopter (0: none). */
  heliEvery: number;
  /** One arrival in four is low on fuel. */
  fuel: boolean;
  /** Propeller planes' speed (FP a tick). */
  prop: number;
  /** The gap between arrivals at the start and at the end (ticks). */
  gap: readonly [number, number];
}

/** The four levels (the design page's table). */
export const LANDING_LEVEL_SPECS: Readonly<Record<LandingLevel, LandingLevelSpec>> = {
  easy: { rws: 2, maxAir: 4, goal: 18, jetEvery: 0, heliEvery: 0, fuel: false, prop: 137, gap: [150, 95] },
  normal: { rws: 3, maxAir: 6, goal: 26, jetEvery: 0, heliEvery: 0, fuel: true, prop: 137, gap: [165, 100] },
  hard: { rws: 3, maxAir: 8, goal: 32, jetEvery: 4, heliEvery: 0, fuel: true, prop: 137, gap: [145, 85] },
  expert: { rws: 4, maxAir: 10, goal: 38, jetEvery: 4, heliEvery: 6, fuel: true, prop: 137, gap: [125, 72] },
};

/** Jets' and helicopters' speed (FP a tick: 52 and 26 px/s). */
export const LL_JET_SPEED = 222;
export const LL_HELI_SPEED = 111;

export interface LandingRunway {
  /** Colour index (0 orange circle, 1 cyan triangle, 2 lime square, 3 violet diamond). */
  c: number;
  /** The threshold (px). */
  x: number;
  y: number;
  /** Heading as a unit step (one of the four axes). */
  dx: number;
  dy: number;
  /** Length (px). */
  len: number;
  /** Heading in degrees (0 east, 90 south). */
  ang: number;
}

/** The runways (the mockup's places on a 360 × 640 field). */
export const LL_RUNWAYS: readonly LandingRunway[] = [
  { c: 0, x: 79, y: 218, dx: 1, dy: 0, len: 158, ang: 0 },
  { c: 1, x: 274, y: 320, dx: 0, dy: 1, len: 108, ang: 90 },
  { c: 2, x: 108, y: 550, dx: 1, dy: 0, len: 158, ang: 0 },
  { c: 3, x: 281, y: 96, dx: -1, dy: 0, len: 144, ang: 180 },
];
/** The helipad's centre (Expert's helicopters land on it from any side) and its landing reach (px). */
export const LL_HELIPAD = { x: 47, y: 397, reach: 26 } as const;
/** The approach point: this far before a runway's threshold (px). */
export const LL_APPROACH = 50;
/** A path ending this far along a runway (from 20 px short of its threshold to half its length) and this close to its
 * centre line is cleared to land on it (px). */
export const LL_ZONE_BEFORE = 20;
export const LL_ZONE_ACROSS = 22;

/** One dealt arrival: [tick, entry x, entry y, heading target x, target y, colour, kind, low fuel (0/1)] (px). */
export type LandingArrival = readonly [number, number, number, number, number, number, number, number];

export interface LandingPlane {
  id: number;
  c: number;
  kind: number;
  /** Position and velocity (FP; the velocity's length is the plane's speed). */
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** The path ahead: x, y pairs (FP). */
  path: number[];
  /** Cleared to land at the path's end. */
  ok: number;
  /** Fuel ticks left, or -1 (not a low-fuel plane). */
  fuel: number;
  /** Once inside the field it turns back off its edges. */
  inside: number;
}

export interface LandingLanding {
  id: number;
  c: number;
  kind: number;
  tick: number;
  /** Landed on low fuel (counts 2). */
  fuel: number;
}

export interface LandingDivert {
  id: number;
  c: number;
  kind: number;
  tick: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
}

export interface LandingWarn {
  a: number;
  b: number;
  since: number;
  counted: number;
}

export interface LandingState {
  tick: number;
  level: LandingLevel;
  arrivals: readonly LandingArrival[];
  next: number;
  planes: LandingPlane[];
  landings: LandingLanding[];
  diverts: LandingDivert[];
  /** Landing points (a low-fuel landing counts 2). */
  pts: number;
  /** Close calls that lasted over 1 s. */
  close: number;
  warns: LandingWarn[];
  crash: { tick: number; a: number; b: number; x: number; y: number } | null;
  /** The finger: held, where it went down, where it is (px), and the plane it holds (id, or -1). */
  held: number;
  sx: number;
  sy: number;
  fx: number;
  fy: number;
  sel: number;
  /** Rev 3. An inspected approach is a preview only. Grabbing a plane no longer revokes its clearance. */
  armed?: number;
  fuelUnits?: typeof LL_FUEL_UNITS;
  drawing?: boolean;
  /** Any input at all (a run with none scores 0). */
  acted: number;
  grabs: number;
  /** landingRev 2 on: the rules' stamp and what the run records (absent on a landingRev 1 state). */
  rev?: number;
  rec?: LandingRecord;
}

/** What a landingRev 2 run records: its busiest moments and every near miss (display; no part of the score). */
export interface LandingRecord {
  /** The most planes in the air at once. */
  peak: number;
  /** Ticks with LL_PEAK_PLANES or more in the air. */
  busy: number;
  /** Each unbroken spell at LL_PEAK_PLANES or more: [first tick, ticks]. */
  spells: [number, number][];
  /** Each time two planes came inside the warning distance: who, when, how long and how close (px); `counted` once it
   * lasted over a second (a close call). */
  near: { a: number; b: number; from: number; ticks: number; px: number; counted: number; at?: { x: number; y: number } }[];
}

/** The separate traffic peaks of a run: spells of at least LL_PEAK_TICKS, LL_LULL_TICKS or more after the one before. */
export function landingPeaks(spells: readonly (readonly [number, number])[]): number {
  let peaks = 0;
  let end = -LL_RUN_TICKS;
  for (const [from, ticks] of spells) {
    if (ticks >= LL_PEAK_TICKS && from - end >= LL_LULL_TICKS) {
      peaks += 1;
      end = from + ticks;
    } else if (from - end < LL_LULL_TICKS) end = from + ticks;
  }
  return peaks;
}

export function landingLevelSpec(level: LandingLevel): LandingLevelSpec {
  return LANDING_LEVEL_SPECS[level] ?? LANDING_LEVEL_SPECS.normal;
}

/** The runways a level uses. */
export function landingRunways(level: LandingLevel): readonly LandingRunway[] {
  return LL_RUNWAYS.slice(0, landingLevelSpec(level).rws);
}

/** A plane's speed (FP a tick). */
export function landingSpeed(level: LandingLevel, kind: number): number {
  if (kind === LL_KIND_JET) return LL_JET_SPEED;
  if (kind === LL_KIND_HELI) return LL_HELI_SPEED;
  return landingLevelSpec(level).prop;
}

/** A runway's approach point (px). */
export function landingApproach(r: LandingRunway): { x: number; y: number } {
  return { x: r.x - r.dx * LL_APPROACH, y: r.y - r.dy * LL_APPROACH };
}

/** The line's end for a finger at (fx, fy) in a drag that went down at (sx, sy) (px, integers). */
export function llLineEnd(sx: number, sy: number, fx: number, fy: number): { x: number; y: number } {
  const dx = fx - sx;
  const dy = fy - sy;
  const dist = isqrt(dx * dx + dy * dy);
  const off = dist >= LL_OFF_RAMP ? LL_OFF : Math.trunc((LL_OFF * dist) / LL_OFF_RAMP);
  return { x: clampInt(fx, 0, LL_W), y: clampInt(fy - off, 0, LL_H) };
}

/** Whether a point (FP) is in the landing zone of runway `r`; and where along it (FP). */
function runwayZone(r: LandingRunway, x: number, y: number): { inZone: boolean; along: number } {
  const rx = r.x * LL_FP;
  const ry = r.y * LL_FP;
  const along = (x - rx) * r.dx + (y - ry) * r.dy;
  const across = Math.abs((x - rx) * -r.dy + (y - ry) * r.dx);
  const inZone = along >= -LL_ZONE_BEFORE * LL_FP && along <= Math.trunc((r.len * LL_FP) / 2) && across < LL_ZONE_ACROSS * LL_FP;
  return { inZone, along };
}

function nearPad(x: number, y: number): boolean {
  const dx = x - LL_HELIPAD.x * LL_FP;
  const dy = y - LL_HELIPAD.y * LL_FP;
  const r = LL_HELIPAD.reach * LL_FP;
  return dx * dx + dy * dy <= r * r;
}

/** On release: whether the path ends where this plane lands, and if so its landing points put in. */
function clearToLand(level: LandingLevel, p: LandingPlane): number {
  const n = p.path.length;
  if (n < 2) return 0;
  const lx = p.path[n - 2]!;
  const ly = p.path[n - 1]!;
  if (p.c === LL_HELI_C) {
    if (!nearPad(lx, ly)) return 0;
    while (p.path.length >= 2 && nearPad(p.path[p.path.length - 2]!, p.path[p.path.length - 1]!)) p.path.length -= 2;
    p.path.push(LL_HELIPAD.x * LL_FP, LL_HELIPAD.y * LL_FP);
    return 1;
  }
  const r = landingRunways(level).find((q) => q.c === p.c);
  if (!r || !runwayZone(r, lx, ly).inZone) return 0;
  // The points on the runway itself go; the plane flies to the threshold and lands there.
  while (p.path.length >= 2) {
    const z = runwayZone(r, p.path[p.path.length - 2]!, p.path[p.path.length - 1]!);
    if (!z.inZone || z.along < -8 * LL_FP) break;
    p.path.length -= 2;
  }
  p.path.push(r.x * LL_FP, r.y * LL_FP);
  return 1;
}

export function landingInit(level: LandingLevel, arrivals: readonly LandingArrival[], rev: number = LANDING_REV_FIRST, fuelUnits: typeof LL_FUEL_UNITS = LL_FUEL_UNITS): LandingState {
  return {
    tick: 0,
    level,
    arrivals,
    next: 0,
    planes: [],
    landings: [],
    diverts: [],
    pts: 0,
    close: 0,
    warns: [],
    crash: null,
    held: 0,
    sx: 0,
    sy: 0,
    fx: 0,
    fy: 0,
    sel: -1,
    acted: 0,
    grabs: 0,
    ...(rev >= LANDING_REV ? { armed: -1, drawing: false, fuelUnits } : {}),
    ...(rev >= LANDING_REV_TRAFFIC ? { rev, rec: { peak: 0, busy: 0, spells: [], near: [] } } : {}),
  };
}

/** A copy that `landingAdvance` may change without touching the original (the deal's planner branches on it). */
export function landingClone(s: LandingState): LandingState {
  return {
    ...s,
    planes: s.planes.map((p) => ({ ...p, path: p.path.slice() })),
    landings: s.landings.slice(),
    diverts: s.diverts.slice(),
    warns: s.warns.map((w) => ({ ...w })),
    crash: s.crash ? { ...s.crash } : null,
    ...(s.rec ? { rec: { ...s.rec, spells: s.rec.spells.map((w): [number, number] => [w[0], w[1]]), near: s.rec.near.map((n) => ({ ...n })) } } : {}),
  };
}

export function landingIsOver(s: LandingState): boolean {
  return s.crash !== null || s.tick >= LL_RUN_TICKS;
}

/** The painted runway, including its arrow. The last leg always joins in the indicated direction. */
function targetAt(s: LandingState, p: LandingPlane, x: number, y: number): boolean {
  if (p.c === LL_HELI_C) return nearPad(x * LL_FP, y * LL_FP);
  const r = landingRunways(s.level).find((q) => q.c === p.c);
  if (!r) return false;
  const along = (x - r.x) * r.dx + (y - r.y) * r.dy;
  const across = (x - r.x) * r.dy - (y - r.y) * r.dx;
  return along >= -LL_APPROACH - 12 && along <= r.len + 6 && Math.abs(across) <= LL_ZONE_ACROSS + 4;
}

function joinApproach(s: LandingState, p: LandingPlane, finger = false): void {
  // Trim only the tail inside the strip. Keep the player's holding loop and its order of waypoints.
  const path = p.path;
  while (path.length) {
    const x = path.at(-2)! / LL_FP;
    const y = path.at(-1)! / LL_FP;
    // If it was the finger that finished on the strip, discard the parallel lead-in too.
    if (!targetAt(s, p, x, y) && !(finger && targetAt(s, p, x, y + LL_OFF))) break;
    path.length -= 2;
  }
  if (p.c === LL_HELI_C) path.push(LL_HELIPAD.x * LL_FP, LL_HELIPAD.y * LL_FP);
  else {
    const r = landingRunways(s.level).find((q) => q.c === p.c)!;
    const at = landingApproach(r);
    path.push(at.x * LL_FP, at.y * LL_FP, r.x * LL_FP, r.y * LL_FP);
  }
  p.ok = 1;
}

function traceRoute(s: LandingState, p: LandingPlane, down: boolean): void {
  const dx = s.fx - s.sx;
  const dy = s.fy - s.sy;
  if (!s.drawing) {
    if (dx * dx + dy * dy <= LL_STEP * LL_STEP) {
      if (!down) {
        if (s.armed === p.id) {
          p.path = [];
          joinApproach(s, p);
          s.armed = -1;
        } else s.armed = p.id;
      }
      return;
    }
    s.armed = -1;
    s.drawing = true;
    p.ok = 0;
    p.path = [];
  }
  const end = llLineEnd(s.sx, s.sy, s.fx, s.fy);
  // The line leads a thumb. A mouse or finger finishing on the strip is just as intentional.
  if (!down) {
    const onTip = targetAt(s, p, end.x, end.y);
    if (onTip || targetAt(s, p, s.fx, s.fy)) {
      joinApproach(s, p, !onTip);
      return;
    }
  }
  const path = p.path;
  const x = end.x * LL_FP;
  const y = end.y * LL_FP;
  const ax = x - (path.at(-2) ?? p.x);
  const ay = y - (path.at(-1) ?? p.y);
  if (ax * ax + ay * ay <= LL_STEP * LL_FP * (LL_STEP * LL_FP)) return;
  if (path.length >= (LL_PATH_MAX - 2) * 2) {
    // Keep following a long drag. Remove the least visible bend, preserving both endpoints.
    let least = Infinity;
    let at = 2;
    for (let i = 2; i + 3 < path.length; i += 2) {
      const a = path[i]! - path[i - 2]!;
      const b = path[i + 1]! - path[i - 1]!;
      const area = Math.abs(a * (path[i + 3]! - path[i + 1]!) - b * (path[i + 2]! - path[i]!));
      if (area < least) {
        least = area;
        at = i;
      }
    }
    path.splice(at, 2);
  }
  path.push(x, y);
}

function applyInput(s: LandingState, e: ArcadeInputEvent): void {
  if (e.k !== LL_INPUT) return;
  s.acted = 1;
  const x = e.a;
  const y = e.b;
  const down = e.c === 1;
  // A cancelled pointer is a release without a tap or a landing instruction. The stage
  // clamps real coordinates to the field. This pair is inside the drag log's signed range.
  if (s.armed !== undefined && !down && x === -1 && y === -1) {
    s.held = 0;
    s.sel = -1;
    s.armed = -1;
    s.drawing = false;
    return;
  }
  if (down && !s.held) {
    s.held = 1;
    s.sx = x;
    s.sy = y;
    s.fx = x;
    s.fy = y;
    s.sel = -1;
    // The nearest plane within reach (ties: the earlier arrival).
    let best = (LL_GRAB * LL_FP) * (LL_GRAB * LL_FP);
    for (const p of s.planes) {
      const dx = p.x - x * LL_FP;
      const dy = p.y - y * LL_FP;
      const d = dx * dx + dy * dy;
      if (d <= best) {
        if (d === best && s.sel >= 0) continue;
        best = d;
        s.sel = p.id;
      }
    }
    const p = s.planes.find((q) => q.id === s.sel);
    if (s.armed !== undefined) {
      s.drawing = false;
      if (!p) s.armed = -1;
    }
    if (p) {
      if (s.armed === undefined) {
        p.path = [];
        p.ok = 0;
      }
      s.grabs += 1;
    }
    return;
  }
  if (!s.held) return;
  s.fx = x;
  s.fy = y;
  const p = s.sel >= 0 ? s.planes.find((q) => q.id === s.sel) : undefined;
  if (s.armed !== undefined) {
    if (p) traceRoute(s, p, down);
    if (!down) {
      s.held = 0;
      s.sel = -1;
      s.drawing = false;
    }
    return;
  }
  if (down) {
    if (!p) return;
    const end = llLineEnd(s.sx, s.sy, x, y);
    const n = p.path.length;
    const lx = n >= 2 ? p.path[n - 2]! : s.sx * LL_FP;
    const ly = n >= 2 ? p.path[n - 1]! : s.sy * LL_FP;
    const dx = end.x * LL_FP - lx;
    const dy = end.y * LL_FP - ly;
    if (dx * dx + dy * dy > (LL_STEP * LL_FP) * (LL_STEP * LL_FP) && n < LL_PATH_MAX * 2) p.path.push(end.x * LL_FP, end.y * LL_FP);
    return;
  }
  // Release.
  s.held = 0;
  if (p) p.ok = clearToLand(s.level, p);
  s.sel = -1;
}

function spawn(s: LandingState): void {
  while (s.next < s.arrivals.length && s.arrivals[s.next]![0] <= s.tick) {
    const [, ex, ey, tx, ty, c, kind, fuel] = s.arrivals[s.next]!;
    const v = setLength((tx - ex) * LL_FP, (ty - ey) * LL_FP, landingSpeed(s.level, kind));
    s.planes.push({ id: s.next, c, kind, x: ex * LL_FP, y: ey * LL_FP, vx: v.vx, vy: v.vy, path: [], ok: 0, fuel: fuel ? LL_FUEL_TICKS : -1, inside: 0 });
    s.next += 1;
  }
}

/** Moves one plane a tick; true when it lands. */
function fly(s: LandingState, p: LandingPlane): boolean {
  const speed = landingSpeed(s.level, p.kind);
  let budget = speed;
  let followed = false;
  while (budget > 0 && p.path.length >= 2) {
    followed = true;
    const dx = p.path[0]! - p.x;
    const dy = p.path[1]! - p.y;
    const d = isqrt(dx * dx + dy * dy);
    if (d > 0) {
      const v = setLength(dx, dy, speed);
      p.vx = v.vx;
      p.vy = v.vy;
    }
    if (d <= budget) {
      p.x = p.path[0]!;
      p.y = p.path[1]!;
      p.path.splice(0, 2);
      budget -= d;
    } else {
      p.x += Math.trunc((dx * budget) / d);
      p.y += Math.trunc((dy * budget) / d);
      budget = 0;
    }
  }
  if (p.path.length < 2 && p.ok) return true;
  if (budget > 0) {
    if (followed) {
      p.x += Math.trunc((p.vx * budget) / speed);
      p.y += Math.trunc((p.vy * budget) / speed);
    } else {
      p.x += p.vx;
      p.y += p.vy;
    }
  }
  const m = 12 * LL_FP;
  if (!p.inside && p.x >= m && p.x <= LL_W * LL_FP - m && p.y >= m && p.y <= LL_H * LL_FP - m) p.inside = 1;
  if (p.inside && p.path.length < 2) {
    if ((p.x < m && p.vx < 0) || (p.x > LL_W * LL_FP - m && p.vx > 0)) p.vx = -p.vx;
    if ((p.y < m && p.vy < 0) || (p.y > LL_H * LL_FP - m && p.vy > 0)) p.vy = -p.vy;
  }
  return false;
}

/** Follow one plane on its current course, without adding future traffic or changing the live state.
 * The planner and the conflict markers both use the same integer steps as replay. The last sample
 * still counts for separation, even if this is a landing tick. Positions are in fixed-point units. */
export function landingFlightPath(s: LandingState, plane: LandingPlane, ticks: number): { path: number[]; landed: boolean } {
  const p = { ...plane, path: plane.path.slice() };
  const path: number[] = [];
  const span = Math.min(ticks, p.fuel >= 0 ? p.fuel : ticks);
  for (let t = 0; t < span; t++) {
    const landed = fly(s, p);
    path.push(p.x, p.y);
    if (landed) return { path, landed };
  }
  return { path, landed: false };
}

/** What the selected plane would do if the finger lifted here, or if a second tap accepted the preview. */
export function landingPreview(s: LandingState): LandingPlane | null {
  if (s.armed === undefined) return null;
  const id = s.held ? s.sel : s.armed;
  const plane = s.planes.find((p) => p.id === id);
  if (!plane) return null;
  const preview = { ...plane, path: plane.path.slice() };
  if (s.drawing) traceRoute({ ...s }, preview, false);
  else {
    preview.path = [];
    joinApproach(s, preview);
  }
  return preview;
}

/** One tick, changing `s` itself (the stage's step copies first; the deal's planner steps its own copies). */
export function landingAdvance(s: LandingState, input: ArcadeInputEvent | null): LandingState {
  if (landingIsOver(s)) return s;
  s.tick += 1;
  if (input) applyInput(s, input);
  spawn(s);
  if (s.rec) return advancePlay(s, s.rec);
  const keep: LandingPlane[] = [];
  for (const p of s.planes) {
    if (fly(s, p)) {
      const fuel = p.fuel >= 0 ? 1 : 0;
      s.landings.push({ id: p.id, c: p.c, kind: p.kind, tick: s.tick, fuel });
      s.pts += fuel ? 2 : 1;
      if (s.sel === p.id) s.sel = -1;
      continue;
    }
    if (p.fuel >= 0) {
      p.fuel -= 1;
      if (p.fuel <= 0) {
        s.diverts.push({ id: p.id, c: p.c, kind: p.kind, tick: s.tick, x: p.x, y: p.y, vx: p.vx, vy: p.vy });
        if (s.sel === p.id) s.sel = -1;
        continue;
      }
    }
    keep.push(p);
  }
  s.planes = keep;
  // Touches end the run; close calls are counted once they last over a second.
  const touch = LL_TOUCH * LL_FP;
  const warn = LL_WARN * LL_FP;
  const warns: LandingWarn[] = [];
  for (let i = 0; i < keep.length; i++) {
    const a = keep[i]!;
    for (let j = i + 1; j < keep.length; j++) {
      const b = keep[j]!;
      const dx = a.x - b.x;
      const dy = a.y - b.y;
      const d2 = dx * dx + dy * dy;
      if (d2 >= warn * warn) continue;
      if (d2 < touch * touch && !s.crash) {
        s.crash = { tick: s.tick, a: a.id, b: b.id, x: Math.trunc((a.x + b.x) / 2), y: Math.trunc((a.y + b.y) / 2) };
      }
      const lo = Math.min(a.id, b.id);
      const hi = Math.max(a.id, b.id);
      const old = s.warns.find((w) => w.a === lo && w.b === hi);
      const w = old ? { ...old } : { a: lo, b: hi, since: s.tick, counted: 0 };
      if (!w.counted && s.tick - w.since >= LL_CLOSE_TICKS) {
        w.counted = 1;
        s.close += 1;
      }
      warns.push(w);
    }
  }
  s.warns = warns;
  if (s.crash) {
    s.held = 0;
    s.sel = -1;
  }
  return s;
}

/**
 * landingRev 2's tick after the arrivals: every plane flies, then contacts are resolved with every plane still in the
 * air (one reaching its runway on this tick included), and only then do landings and empty tanks count.
 */
function advancePlay(s: LandingState, rec: LandingRecord): LandingState {
  const landed = new Set<number>();
  for (const p of s.planes) if (fly(s, p)) landed.add(p.id);
  const touch = LL_TOUCH * LL_FP;
  const warn = LL_WARN * LL_FP;
  const warns: LandingWarn[] = [];
  for (let i = 0; i < s.planes.length; i++) {
    const a = s.planes[i]!;
    for (let j = i + 1; j < s.planes.length; j++) {
      const b = s.planes[j]!;
      const dx = a.x - b.x;
      const dy = a.y - b.y;
      const d2 = dx * dx + dy * dy;
      if (d2 >= warn * warn) continue;
      if (d2 < touch * touch && !s.crash) {
        s.crash = { tick: s.tick, a: a.id, b: b.id, x: Math.trunc((a.x + b.x) / 2), y: Math.trunc((a.y + b.y) / 2) };
      }
      const lo = Math.min(a.id, b.id);
      const hi = Math.max(a.id, b.id);
      const old = s.warns.find((w) => w.a === lo && w.b === hi);
      const w = old ? { ...old } : { a: lo, b: hi, since: s.tick, counted: 0 };
      if (!w.counted && s.tick - w.since >= LL_CLOSE_TICKS) {
        w.counted = 1;
        s.close += 1;
      }
      warns.push(w);
      // The near miss's own line: one for each time the pair came this close.
      const px = Math.trunc(isqrt(d2) / LL_FP);
      const line = old ? rec.near.find((n) => n.a === lo && n.b === hi && n.from === w.since) : undefined;
      if (line) {
        line.ticks += 1;
        line.px = Math.min(line.px, px);
        if (s.armed !== undefined && w.counted && !line.counted) {
          // This pair can land on the very tick it loses Clean. Keep its position before removal.
          line.at = { x: Math.trunc((a.x + b.x) / 2), y: Math.trunc((a.y + b.y) / 2) };
        }
        line.counted = w.counted;
      } else rec.near.push({ a: lo, b: hi, from: s.tick, ticks: 1, px, counted: 0 });
    }
  }
  if (s.crash) {
    // The run ends here: a plane at its runway on this tick has not landed.
    s.warns = warns;
    s.held = 0;
    s.sel = -1;
  } else {
    const keep: LandingPlane[] = [];
    for (const p of s.planes) {
      if (landed.has(p.id)) {
        const fuel = p.fuel >= 0 ? 1 : 0;
        s.landings.push({ id: p.id, c: p.c, kind: p.kind, tick: s.tick, fuel });
        s.pts += fuel ? (s.fuelUnits ?? 2) : 1;
      } else {
        if (p.fuel >= 0) p.fuel -= 1;
        if (p.fuel !== 0) {
          keep.push(p);
          continue;
        }
        s.diverts.push({ id: p.id, c: p.c, kind: p.kind, tick: s.tick, x: p.x, y: p.y, vx: p.vx, vy: p.vy });
      }
      if (s.sel === p.id) s.sel = -1;
    }
    s.planes = keep;
    const up = new Set(keep.map((p) => p.id));
    s.warns = warns.filter((w) => up.has(w.a) && up.has(w.b));
  }
  if (s.armed !== undefined && s.armed >= 0 && !s.planes.some((p) => p.id === s.armed)) s.armed = -1;
  // The run's busiest moments.
  const n = s.planes.length;
  rec.peak = Math.max(rec.peak, n);
  if (n >= LL_PEAK_PLANES) {
    rec.busy += 1;
    const last = rec.spells[rec.spells.length - 1];
    if (last && last[0] + last[1] === s.tick) last[1] += 1;
    else rec.spells.push([s.tick, 1]);
  }
  return s;
}

export function landingStep(s: LandingState, input: ArcadeInputEvent | null): LandingState {
  if (landingIsOver(s)) return s;
  return landingAdvance(landingClone(s), input);
}

/* ---- Scoring: the arcade standard ---- */

/** "Easy 18, Normal 26, Hard 32, Expert 38": each level's goal, for the Landings line. */
const LANDING_GOALS = (["easy", "normal", "hard", "expert"] as const).map((l) => `${l[0]!.toUpperCase()}${l.slice(1)} ${landingLevelSpec(l).goal}`).join(", ");

const SPECS = new Map<string, StdSpec>();

/** The spec for a level (the core's full count is the level's goal); one object a level. */
export function landingStdSpec(level: LandingLevel, rev: number = LANDING_REV): StdSpec {
  const key = `${level}:${rev}`;
  const have = SPECS.get(key);
  if (have) return have;
  const goal = landingLevelSpec(level).goal;
  const spec: StdSpec = {
    field: "landingRev",
    rev,
    parts: [
      { key: "core", label: "Landings", max: LL_CORE_MAX, of: goal, item: "landing", how: `all of it at the goal for your level (${LANDING_GOALS}), a low-fuel landing counts 2` },
      { key: "survive", label: "Survive", max: LL_SURVIVE_MAX, of: LL_RUN_TICKS, item: "tick", how: "the share of the 75 s flown without a touch" },
      { key: "clean", label: "Clean", max: LL_CLEAN_MAX, of: 1, how: "less 5 for each close call over 1 s and each low-fuel diversion" },
    ],
  };
  SPECS.set(key, spec);
  return spec;
}

/** The live (Normal) spec, as LIVE_BANDS and the help read it. */
export const LL_STD_SPEC: StdSpec = landingStdSpec("normal");
/** The core's straight line on Normal's goal (LIVE_BANDS' curve for a game on the standard). */
export const LL_BAND_CURVE = bandCurve([0, LANDING_LEVEL_SPECS.normal.goal], [0, LL_CORE_MAX]);

/** The ticks flown without a touch. */
export function landingSurvived(s: LandingState): number {
  return s.crash ? s.crash.tick : s.tick;
}

export interface LandingScore {
  core: number;
  survive: number;
  clean: number;
  sum: number;
  score: number;
}

export function landingScoreParts(s: LandingState): LandingScore {
  const spec = landingLevelSpec(s.level);
  const core = stdLine(LL_CORE_MAX, s.pts, spec.goal);
  // landingRev 2: a touch on the very last tick still costs a point, so a touched run never reaches 200 (LL_TOUCH_CAP).
  const full = s.rec && s.crash ? STD_MAX - LL_TOUCH_CAP : 0;
  const survive = Math.min(LL_SURVIVE_MAX - full, stdLine(LL_SURVIVE_MAX, landingSurvived(s), LL_RUN_TICKS));
  const clean = clampInt(LL_CLEAN_MAX - LL_CLOSE_COST * s.close - LL_DIVERT_COST * s.diverts.length, 0, LL_CLEAN_MAX);
  const sum = core + survive + clean;
  if (s.rec) {
    // landingRev 2: no landing, no score; a touch (on the last tick as well) keeps the run below 200.
    if (s.landings.length === 0) return { core: 0, survive: 0, clean: 0, sum: 0, score: 0 };
    return { core, survive, clean, sum, score: stdFinal(sum, true) };
  }
  return { core, survive, clean, sum, score: stdFinal(sum, s.acted === 1) };
}

export function landingScore(s: LandingState): number {
  return landingScoreParts(s).score;
}

/** The run's parts for the reveal (arcadeStandard's list; they add up to the stored score). */
export function landingStdParts(s: LandingState): StdPart[] {
  const spec = landingStdSpec(s.level, s.rev ?? LANDING_REV_FIRST);
  const p = landingScoreParts(s);
  const secs = Math.floor(landingSurvived(s) / LL_TICKS_PER_SECOND);
  const fuel = s.landings.filter((l) => l.fuel).length;
  return [
    stdPart(spec, "core", p.core, `${s.landings.length} landed${fuel ? `, ${fuel} on low fuel` : ""} (${s.pts} of ${landingLevelSpec(s.level).goal})`),
    stdPart(spec, "survive", p.survive, s.crash ? `touched at ${secs} s` : `all ${secs} s`),
    stdPart(spec, "clean", p.clean, `${s.close} close call${s.close === 1 ? "" : "s"}, ${s.diverts.length} diverted`),
  ];
}

/** The input ranges the server holds an event to (a finger anywhere on or just off the field). */
export const LL_INPUT_RANGES: readonly InputRange[] = [inputRange(LL_INPUT, [-64, LL_W + 64], [-64, LL_H + 64], [0, 1])];

/* ---- Checkpoints ---- */

export const LL_CHECKPOINT_INTERVAL = 60;

export interface LandingCheckpoint {
  tick: number;
  pts: number;
  close: number;
  diverts: number;
  planes: number;
  next: number;
  hash: number;
  checksum: number;
}

export const LL_CHECKPOINT_KEYS = ["tick", "pts", "close", "diverts", "planes", "next", "hash", "checksum"] as const;

export function landingCheckpoint(s: LandingState): LandingCheckpoint {
  let hash = 0;
  for (const p of s.planes) {
    hash = (Math.imul(hash, 31) + p.id) | 0;
    hash = (Math.imul(hash, 31) + p.x) | 0;
    hash = (Math.imul(hash, 31) + p.y) | 0;
    hash = (Math.imul(hash, 31) + p.path.length + p.ok * 1000 + p.fuel * 7) | 0;
  }
  // landingRev 2's own counts go into the hash, so the fields sent keep their shape.
  if (s.rec) for (const v of [s.rec.peak, s.rec.busy, s.rec.spells.length, s.rec.near.length]) hash = (Math.imul(hash, 31) + v) | 0;
  if (s.armed !== undefined) {
    for (const v of [s.armed, s.held, s.sel, Number(s.drawing)]) hash = (Math.imul(hash, 31) + v) | 0;
    for (const p of s.planes) for (const v of p.path) hash = (Math.imul(hash, 31) + v) | 0;
  }
  const snap = { tick: s.tick, pts: s.pts, close: s.close, diverts: s.diverts.length, planes: s.planes.length, next: s.next, hash };
  let checksum = 0x811c9dc5;
  for (const value of Object.values(snap)) {
    checksum ^= value | 0;
    checksum = Math.imul(checksum, 0x01000193) >>> 0;
  }
  return { ...snap, checksum };
}

/** The game for a dealt round (draw is the renderer's; the sim and the server replay never draw). */
export function landingGameFor(level: LandingLevel, arrivals: readonly LandingArrival[], rev: number = LANDING_REV_FIRST, fuelUnits: typeof LL_FUEL_UNITS = LL_FUEL_UNITS): ArcadeGame<LandingState, ArcadeInputEvent | null> {
  return {
    key: "landing",
    runTicks: LL_RUN_TICKS,
    init: () => landingInit(level, arrivals, rev, fuelUnits),
    step: landingStep,
    isOver: landingIsOver,
    score: landingScore,
    draw: () => {},
    inputRanges: LL_INPUT_RANGES,
  };
}

/** Whether a plane is a helicopter's colour. */
export const llIsHeli = (c: number) => c === LL_HELI_C;

export { STD_MAX };
