/**
 * Orbit — planet hopping. The ship orbits its planet at a constant angular
 * speed; a tap (k = 0) releases it tangentially in a straight line. Crossing a
 * later planet's orbit ring captures it (pure geometry). Leaving the screen or
 * 150 ticks without capture ends the run. Outside asteroid belts crash only free flight.
 * A release that misses planet n + 1 but is caught by n + 2 skips n + 1 (it
 * counts as passed). Capture rings shrink every ten planets (×0.8, floor 45%);
 * asteroid belts may appear on planets 31–39 only. Reaching planet 40 ends the run with a
 * time bonus. The course is built in full at init and every hop is checked to
 * have a safe release window.
 */

import {
  clampInt,
  finishScore,
  inputRange,
  isqrt,
  rngBelow,
  TICKS_PER_SECOND,
  type ArcadeGame,
  type ArcadeInputEvent,
  type CanvasSize,
  type InputRange,
} from "./engine";
import { ANG_QUARTER, iatan2, icos, isin, TRIG_ONE } from "./trig";

/* ============================== Constants ============================== */

export const FP = 256;
export const ORBIT_WORLD_W = 390;
export const ORBIT_WORLD_H = 620;
export const ORBIT_RUN_TICKS = 90 * TICKS_PER_SECOND;
/** Planet 40, the sun: bigger body and a large orbit. */
const SUN_R = 40 * FP;
const SUN_RING = 128 * FP;
export const ORBIT_INPUT_TAP = 0;
export const ORBIT_INPUT_CHECKPOINT = 1;
export const ORBIT_TOTAL = 40;
/** Rev stamp for the wider zig-zag/scrolling-camera course (orbitRev3.ts). */
export const ORBIT_REV3 = 3;
/** Rev 4: a rev-3 bank course plus black holes (puzzle.holes); see orbitRev3.ts. */
export const ORBIT_REV4 = 4;
/** Rev 5 (Oct 2026 score bands): rev-4 play (planets and any holes from the puzzle), scored on the shared band curve; see orbitRev3.ts. */
export const ORBIT_REV_BAND = 5;
/** Rev 6 (Tuning A): rev-5 courses and bands; a 1 s fly-in after a black hole and an earlier end to a missed hop (orbitRev3.ts). */
export const ORBIT_REV_TUNED = 6;
/** Rev 7 (Tuning F): rev-6 play with swept black holes: every hole ahead swallows the rocket the moment its drawn body touches the disc (orbitRev3.ts). */
export const ORBIT_REV_SWEPT = 7;
/** Rev 8 (taller worlds, batch 3): rev-7 play framed in a taller 390 × 650 view (orbitRev3.ts, orbitCamera.ts). */
export const ORBIT_REV_TALL = 8;
/** orbitRev 9 (scoring targets, 18 Oct 2026, docs/scoring-targets.md): orbitRev 8 play, each band knot's points lifted through BAND_TARGET_MAP. */
export const ORBIT_REV_TARGET = 9;
/** orbitRev 10 (score bands, 19 Oct 2026, docs/scoring-targets.md): orbitRev 9 play, scored on its strict curve (band 3). */
export const ORBIT_REV_STRICT = 10;
/**
 * orbitRev 12 (world expansion, 25 Oct 2026, docs/expansions/e7.md): orbitRev 10's course, holes and base
 * scoring in a bigger 450 × 782 view, plus stardust trails, slingshot moons, asteroid fields and perfect orbits,
 * which alone earn the extra 50 to 200 (orbitRev3.ts "World expansion").
 */
export const ORBIT_REV_XP = 12;
/**
 * orbitRev 13 (the arcade scoring standard, 29 Oct 2026, docs/arcade-standard/orbit.md): orbitRev 12's play exactly
 * (the same feature-bank course, holes and features, the same view, an orbitRev 12 log replays tick for tick),
 * scored on the standard (orbitRev3.ts ORBIT_STD): planets in a straight line, speed only at the sun, fixed
 * feature shares, 200 in all.
 */
export const ORBIT_REV_STD = 13;
/**
 * orbitRev 14 (the fuel meter, 1 Nov 2026, docs/arcade-standard/orbit.md): a fuel tank that drains only in free
 * flight and refills on every catch (empty ends the flight, in place of dying off-screen), any planet the rocket
 * reaches catches it, and the courses zigzag harder (their own proved bank, orbitFuelBank.server.ts). Scored on
 * orbitRev 13's parts (orbitRev3.ts ORBIT_STD), 200 in all.
 */
export const ORBIT_REV_FUEL = 14;
/**
 * orbitRev 15 (the Action overhaul, 15 Nov 2026, docs/arcade-standard/orbit.md "orbitRev 15"): orbitRev 14's course,
 * fuel, features, view and parts, with grace: a crash or an empty tank with no checkpoint set no longer ends the run.
 * The rocket respawns at the last planet it caught, with a full tank, held in orbit for ORBIT_GRACE_HOLD_TICKS (taps
 * ignored), so the slip costs time. The manual SET CHECKPOINT stays: its one respawn is instant (no hold). The run ends
 * only at the sun or the buzzer.
 */
export const ORBIT_REV_GRACE = 15;
/**
 * orbitRev 16 (the Action overhaul, stage 3, 15 Nov 2026, docs/arcade-standard/orbit.md "orbitRev 16"): orbitRev 15's
 * play exactly (the same fuel-bank courses, rings, catches, black holes, features, grace and parts; an orbitRev 15 log
 * replays tick for tick) with bigger planets: each planet's body circle (`r`, the bounds its art is held to) is
 * ORBIT_BIG_PCT of orbitRev 15's, as far as the rocket's own path round it leaves ORBIT_BIG_AIR (its radius and 3 px of
 * space) and never smaller than before (orbitBigPlanets). The body is collided with by nothing (a catch is the orbit's
 * region, a crash a belt, rock, moon or the figure-eight's crossing), so the course plays as before.
 */
export const ORBIT_REV_BIG = 16;
/**
 * orbitRev 17 (D5 item H4, 22 Nov 2026, docs/arcade-standard/orbit.md "orbitRev 17"): orbitRev 16's play exactly at
 * every level (the same courses and banks, catches, black holes, features, grace and parts), except the lost flight: a
 * free flight that can no longer reach anything ends at once (orbitFlightLost, orbitRev3.ts) and takes the slip's usual
 * path (SET CHECKPOINT's respawn, else grace's hold), instead of burning the rest of the tank in empty space.
 */
export const ORBIT_REV_LOST = 17;
/**
 * orbitRev 18 (Overcharge, stage 12 O3, 4 Dec 2026; docs/arcade-standard/orbit.md "orbitRev 18"): orbitRev 17's play
 * exactly at every level, on the same ladder banks, with one seeded 8 s window (overcharge.ts) in which every planet
 * reached counts twice towards Planets (its line and cap unchanged). Its start is orbitRev 17's plus the window
 * (orbitStartForPuzzle, from the puzzle's seed); the shared step adds the extra (orbitRev3.ts).
 */
export const ORBIT_REV_OC = 18;
/**
 * orbitRev 19 (the Action redesign build, 18 Dec 2026; the signed Action gallery #712: "no SET CHECKPOINT";
 * docs/arcade-standard/orbit.md "orbitRev 19"): orbitRev 18's play exactly at every level, on the same courses, seeds
 * and Overcharge window, except that SET CHECKPOINT is gone: its input is never honoured (`noCp`), so on Normal and Hard
 * every slip takes grace's 3 s hold at the planet the flight left, as Expert's always did. Easy keeps its automatic
 * checkpoints (they never had a button). Parts, lines and maxima are orbitRev 18's.
 */
export const ORBIT_REV_CHASE = 19;
/**
 * orbitRev 20 (the race to the sun, 22 Dec 2026; docs/gameplay/games/orbit.md, orbitRace.ts): new rules, courses and
 * scoring on the same state fields, so the older stamps' views draw it.
 */
export const ORBIT_REV_RACE = 20;
/**
 * orbitRev 21 (the bigger craft, 24 Dec 2026; docs/arcade-standard/orbit.md "orbitRev 21"): orbitRev 20's race with a body
 * half as big again, on its own proved courses. Everything the body has to clear stands that much further off
 * (orbitRace.ts raceGrow), so the same line is as safe as before. orbitRev 20 rounds play exactly as they did.
 */
export const ORBIT_REV_CRAFT = 21;
/**
 * orbitRev 22 (2 Jan 2027, the race rule; docs/arcade-standard/orbit.md "orbitRev 22"): orbitRev 21's craft and courses on a
 * longer race: the engine lights only once the trail reaches its mark, flights take longer, and a lost flight costs less.
 */
export const ORBIT_REV_PACED = 22;
/** orbitRev 16's body size, % of orbitRev 15's (the sun's too). */
export const ORBIT_BIG_PCT = 140;
/** orbitRev 16: the space kept between a body and its own orbit path: the rocket's radius (10 px) and 3 px. */
export const ORBIT_BIG_AIR = 13 * FP;
/** The expansion's features and view: orbitRev 12, its score-only successor 13, the fuel revision 14, grace 15, the bigger planets 16 and the lost flight 17 (display, layout). */
export function orbitXpRev(rev: number | null | undefined): boolean {
  return rev === ORBIT_REV_XP || rev === ORBIT_REV_STD || rev === ORBIT_REV_FUEL || rev === ORBIT_REV_GRACE || rev === ORBIT_REV_BIG || rev === ORBIT_REV_LOST || rev === ORBIT_REV_OC || rev === ORBIT_REV_CHASE || rev === ORBIT_REV_RACE || rev === ORBIT_REV_CRAFT || rev === ORBIT_REV_PACED;
}
const FLIGHT_MAX = 150;
export const ORBIT_FLIGHT_MAX = FLIGHT_MAX;
/** The current planet sits this far down the screen. */
const VIEW_ANCHOR = 440 * FP;
const VIEW_BELOW = (ORBIT_WORLD_H * FP) - VIEW_ANCHOR;
export const ORBIT_HAZARD_FROM = 31;
const HAZARD_FROM = ORBIT_HAZARD_FROM;
const HAZARD_SPAN = ANG_QUARTER;
/** Enclosing diameter of the drawn rocket (nose +10, fins within radius 10). */
export const ORBIT_ROCKET_DIAMETER = 20 * FP;
/** 2.5 enclosing rocket diameters, in integer 1/256px world units. */
export const ORBIT_BELT_CLEARANCE = 50 * FP;
export const ORBIT_BELT_HALF_WIDTH = 2 * FP;
export const ORBIT_BELT_REVISION = 2;
export const orbitBeltRadius = (p: Planet) => p.ring + ORBIT_BELT_CLEARANCE;
export function orbitBeltOffset(p: Planet, angle: number) {
  const radius = orbitBeltRadius(p);
  return { u: Math.trunc(radius * icos(angle) / TRIG_ONE), v: Math.trunc(radius * isin(angle) / TRIG_ONE) };
}
/** Exact 12-second revolution, derived from integer sim ticks without drift. */
export const ORBIT_BELT_PERIOD_TICKS = 12 * TICKS_PER_SECOND;
export const ORBIT_BELT_SPAN = HAZARD_SPAN;

export function orbitBeltStart(p: Planet, tick: number): number {
  return p.hazard < 0 ? -1 : (p.hazard + Math.trunc(((tick % ORBIT_BELT_PERIOD_TICKS) * 65536) / ORBIT_BELT_PERIOD_TICKS)) & 65535;
}
/** Captures reach one planet past the next — a skip. */
export const ORBIT_LOOKAHEAD = 2;
const LOOKAHEAD = ORBIT_LOOKAHEAD;
/** Off-screen margin above the view a skip may fly through. */
const ABOVE_VIEW = 160 * FP;
/** Minimum run of consecutive safe release samples per hop. */
export const ORBIT_SAFE_RUN = 4;
const SAFE_RUN = ORBIT_SAFE_RUN;
export const ORBIT_TRAIL_TICKS = 10;

export const ORBIT_INPUT_RANGES: readonly InputRange[] = [inputRange(ORBIT_INPUT_TAP), inputRange(ORBIT_INPUT_CHECKPOINT)];

/* ================================ Course =============================== */

/** Orbit shapes: a circle, an ellipse (from planet 11), a figure-eight round a pair (from planet 21). */
export const ORBIT_CIRCLE = 0;
export const ORBIT_ELLIPSE = 1;
export const ORBIT_EIGHT = 2;
export const ORBIT_ELLIPSE_FROM = 11;
const ELLIPSE_FROM = ORBIT_ELLIPSE_FROM;
export const ORBIT_EIGHT_FROM = 21;
const EIGHT_FROM = ORBIT_EIGHT_FROM;
/** Ellipse minor axis, % of the major. */
const ELLIPSE_B_PCT = 60;
/** Figure-eight: half-width = ring × this %, height = half-width × B %. */
const EIGHT_A_PCT = 150;
const EIGHT_B_PCT = 45;
/** Lobe centres and capture radius, % of the half-width. */
const LOBE_C_PCT = 55;
const LOBE_R_PCT = 50;
/** Releasing within this share of the half-width of the crossing hits the pair. */
const EIGHT_INNER_PCT = 30;
/** Lap length (ticks) for each five planets, and the release-flight speed in step. */
const LAPS = [110, 100, 90, 80, 72, 66, 60, 56];
const FLIGHT_SLOW = 1024; // 4.0 px/tick
const FLIGHT_FAST = 1408; // 5.5 px/tick

export interface Planet {
  x: number;
  y: number;
  r: number;
  /** Circle radius; ellipse major semi-axis; figure-eight half-width base. */
  ring: number;
  omega: number;
  dir: number;
  /** Hazard arc start phase, or -1. */
  hazard: number;
  colour: number;
  kind: number;
  /** Ellipse orientation (angle units). */
  rot: number;
  /** Release-flight speed, 1/256 px a tick. */
  speed: number;
}

/** Ring size in % for each band of ten planets (1–10, 11–20 …): ×0.8 per band, floor 45%. */
const RING_BANDS = [100, 80, 64, 51];
const RING_BASE = 98;

function tierOf(i: number): number {
  return Math.min(LAPS.length - 1, Math.trunc(i / 5));
}

export function planetShape(i: number) {
  if (i === ORBIT_TOTAL) {
    const tier = tierOf(i);
    return {
      r: SUN_R,
      ring: SUN_RING,
      omega: Math.trunc(65536 / LAPS[tier]!),
      speed: FLIGHT_SLOW + Math.trunc(((FLIGHT_FAST - FLIGHT_SLOW) * tier) / (LAPS.length - 1)),
    };
  }
  const r = (28 - Math.trunc((10 * i) / ORBIT_TOTAL)) * FP;
  const band = i === 0 ? 0 : Math.min(RING_BANDS.length - 1, Math.trunc((i - 1) / 10));
  const ring = Math.trunc((RING_BASE * RING_BANDS[band]! * FP) / 100);
  const tier = tierOf(i);
  return {
    r,
    ring,
    omega: Math.trunc(65536 / LAPS[tier]!),
    speed: FLIGHT_SLOW + Math.trunc(((FLIGHT_FAST - FLIGHT_SLOW) * tier) / (LAPS.length - 1)),
  };
}

const eightA = (p: Planet) => Math.trunc((p.ring * EIGHT_A_PCT) / 100);
const ellipseB = (p: Planet) => Math.trunc((p.ring * ELLIPSE_B_PCT) / 100);

/** Furthest the path reaches from the planet's centre (for spacing and the screen edge). */
export function orbitExtent(p: { kind: number; ring: number }): number {
  return p.kind === ORBIT_EIGHT ? Math.trunc((p.ring * EIGHT_A_PCT) / 100) : p.ring;
}

/** Rocket swept against the circular arc, including its endpoints; never called on orbit. */
export function orbitFlightHitsBelt(p: Planet, x0: number, y0: number, x1: number, y1: number, tick: number): boolean {
  return orbitFlightBeltK(p, x0, y0, x1, y1, tick) >= 0;
}

/** Sample steps a swept flight segment is tested in: one per started px of its longer axis. */
export function orbitSweepSteps(x0: number, y0: number, x1: number, y1: number): number {
  return Math.max(1, Math.trunc((Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) + FP - 1) / FP));
}

/**
 * The first sample (0..orbitSweepSteps) at which the swept segment touches the
 * planet's belt, or -1. orbitFlightHitsBelt is exactly `>= 0` of this, so the
 * belt test itself is unchanged; orbitRev 7 also uses the index to order a
 * belt against a black hole on the same tick.
 */
export function orbitFlightBeltK(p: Planet, x0: number, y0: number, x1: number, y1: number, tick: number, body: number = ORBIT_ROCKET_DIAMETER / 2, cut = 0): number {
  const from = orbitBeltStart(p, tick);
  if (from < 0) return -1;
  // orbitRev 21: a bigger body on a belt shorter at each end (`cut`, an angle), so the way past it is as wide as it was.
  const start = (from + cut) & 65535, span = HAZARD_SPAN - 2 * cut;
  const radius = orbitBeltRadius(p);
  const pad = body + ORBIT_BELT_HALF_WIDTH + FP / 2;
  const steps = Math.max(1, Math.trunc((Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) + FP - 1) / FP));
  const first = orbitBeltOffset(p, start), last = orbitBeltOffset(p, (start + span) & 65535);
  for (let k = 0; k <= steps; k++) {
    const dx = x0 + Math.trunc((x1 - x0) * k / steps) - p.x;
    const dy = y0 + Math.trunc((y1 - y0) * k / steps) - p.y;
    const d2 = dx * dx + dy * dy;
    if (d2 < (radius - pad) ** 2 || d2 > (radius + pad) ** 2) continue;
    if (((iatan2(dy, dx) - start) & 65535) < span) return k;
    if ((dx - first.u) ** 2 + (dy - first.v) ** 2 <= pad * pad ||
        (dx - last.u) ** 2 + (dy - last.v) ** 2 <= pad * pad) return k;
  }
  return -1;
}

export function flightHitsBelts(planets: readonly Planet[], x0: number, y0: number, x1: number, y1: number, tick: number): boolean {
  // Includes departure, arrival and every other belt crossed by a skipped flight.
  return planets.some((p) => orbitFlightHitsBelt(p, x0, y0, x1, y1, tick));
}

/** Offset of the path point at this phase from the planet centre, 1/256 px. */
export function pathOffset(p: Planet, phase: number): { u: number; v: number } {
  if (p.kind === ORBIT_ELLIPSE) {
    const u = Math.trunc((p.ring * icos(phase)) / TRIG_ONE);
    const v = Math.trunc((ellipseB(p) * isin(phase)) / TRIG_ONE);
    return {
      u: Math.trunc((u * icos(p.rot) - v * isin(p.rot)) / TRIG_ONE),
      v: Math.trunc((u * isin(p.rot) + v * icos(p.rot)) / TRIG_ONE),
    };
  }
  if (p.kind === ORBIT_EIGHT) {
    const a = eightA(p);
    return {
      u: Math.trunc((a * icos(phase)) / TRIG_ONE),
      v: Math.trunc((Math.trunc((a * EIGHT_B_PCT) / 100) * isin((phase * 2) & 65535)) / TRIG_ONE),
    };
  }
  return { u: Math.trunc((p.ring * icos(phase)) / TRIG_ONE), v: Math.trunc((p.ring * isin(phase)) / TRIG_ONE) };
}

export function orbitPos(p: Planet, phase: number) {
  const o = pathOffset(p, phase);
  return { x: p.x + o.u, y: p.y + o.v };
}

/**
 * orbitRev 16: the closest the planet's own orbit path comes to a body centre (each lobe's on a figure-eight), 1/256 px,
 * over 1,024 phases (integer only).
 */
export function orbitPathClearance(p: Planet): number {
  const centres = p.kind === ORBIT_EIGHT ? [-orbitLobes(p), orbitLobes(p)] : [0];
  let best = Infinity;
  for (let phase = 0; phase < 65536; phase += 64) {
    const o = pathOffset(p, phase);
    for (const c of centres) {
      const d2 = (o.u - c) * (o.u - c) + o.v * o.v;
      if (d2 < best) best = d2;
    }
  }
  return isqrt(best);
}

/**
 * orbitRev 16's planets: each body circle ORBIT_BIG_PCT of the stored shape's, capped so the drawn body (a figure-eight's
 * two at 80 %) keeps ORBIT_BIG_AIR from its own path, never below the old size; the sun ORBIT_BIG_PCT. Positions,
 * rings, speeds and every other field are unchanged (display bounds only).
 */
export function orbitBigPlanets(planets: readonly Planet[]): Planet[] {
  return planets.map((p, i) => {
    const grown = Math.trunc((p.r * ORBIT_BIG_PCT) / 100);
    if (i === ORBIT_TOTAL) return { ...p, r: grown };
    const room = orbitPathClearance(p) - ORBIT_BIG_AIR;
    const cap = p.kind === ORBIT_EIGHT ? Math.trunc((room * 100) / 80) : room;
    return { ...p, r: Math.max(p.r, Math.min(grown, cap)) };
  });
}

/** Phase advance this tick: constant, except an ellipse is fastest nearest the planet. */
export function phaseRate(p: Planet, phase: number): number {
  if (p.kind !== ORBIT_ELLIPSE) return p.omega;
  const o = pathOffset(p, phase);
  const dist = Math.max(FP, isqrt(Math.trunc(o.u / 16) ** 2 + Math.trunc(o.v / 16) ** 2) * 16);
  const mean = Math.trunc((p.ring + ellipseB(p)) / 2);
  return clampInt(Math.trunc((p.omega * mean) / dist), 1, 4 * p.omega);
}

/** True when a figure-eight release is at the crossing between the pair (unsafe). */
export function innerLobe(p: Planet, phase: number): boolean {
  if (p.kind !== ORBIT_EIGHT) return false;
  return Math.abs(pathOffset(p, phase).u) < Math.trunc((eightA(p) * EIGHT_INNER_PCT) / 100);
}

export function releaseVel(p: Planet, angle: number) {
  // Tangent of the path at this phase, scaled to the planet's flight speed.
  const a = pathOffset(p, angle);
  const b = pathOffset(p, (angle + p.dir * 256) & 65535);
  const dx = b.u - a.u;
  const dy = b.v - a.v;
  const len = Math.max(1, isqrt(dx * dx + dy * dy));
  return { vx: Math.trunc((dx * p.speed) / len), vy: Math.trunc((dy * p.speed) / len) };
}

function outside(from: Planet, x: number, y: number): boolean {
  return x < 0 || x > ORBIT_WORLD_W * FP || y < from.y - VIEW_ANCHOR - ABOVE_VIEW || y > from.y + VIEW_BELOW;
}

/** Lobe centres of a figure-eight (the pair of planets), as offsets. */
export function orbitLobes(p: { ring: number }): number {
  return Math.trunc((Math.trunc((p.ring * EIGHT_A_PCT) / 100) * LOBE_C_PCT) / 100);
}

/** Is the point inside planet p's capture region (the region the path encloses)? */
export function inside(p: Planet, x: number, y: number): boolean {
  const dx = x - p.x;
  const dy = y - p.y;
  if (p.kind === ORBIT_ELLIPSE) {
    const u = Math.trunc((dx * icos(p.rot) + dy * isin(p.rot)) / TRIG_ONE / 16);
    const v = Math.trunc((-dx * isin(p.rot) + dy * icos(p.rot)) / TRIG_ONE / 16);
    const A = Math.trunc(p.ring / 16);
    const B = Math.trunc(ellipseB(p) / 16);
    return u * u * B * B + v * v * A * A <= A * A * B * B;
  }
  if (p.kind === ORBIT_EIGHT) {
    const c = orbitLobes(p);
    const r = Math.trunc((eightA(p) * LOBE_R_PCT) / 100);
    const l = (dx + c) ** 2 + dy * dy;
    const rr = (dx - c) ** 2 + dy * dy;
    return Math.min(l, rr) <= r * r;
  }
  return dx * dx + dy * dy <= p.ring * p.ring;
}

/** Phase on planet p's path for a captured point. */
export function phaseAt(p: Planet, x: number, y: number): number {
  const dx = x - p.x;
  const dy = y - p.y;
  if (p.kind === ORBIT_ELLIPSE) {
    const u = Math.trunc((dx * icos(p.rot) + dy * isin(p.rot)) / TRIG_ONE);
    const v = Math.trunc((-dx * isin(p.rot) + dy * icos(p.rot)) / TRIG_ONE);
    return iatan2(Math.trunc((v * p.ring) / Math.max(1, ellipseB(p))), u);
  }
  if (p.kind === ORBIT_EIGHT) {
    // Nearest of 64 sample points on the path.
    let best = 0;
    let bestD = Infinity;
    for (let k = 0; k < 64; k++) {
      const o = pathOffset(p, k * 1024);
      const d = Math.trunc((o.u - dx) / 16) ** 2 + Math.trunc((o.v - dy) / 16) ** 2;
      if (d < bestD) {
        bestD = d;
        best = k * 1024;
      }
    }
    return best;
  }
  return iatan2(dy, dx);
}

/** First later planet whose capture region contains the point, or -1. */
export function captureAt(planets: readonly Planet[], cur: number, x: number, y: number): number {
  for (let j = cur + 1; j <= cur + LOOKAHEAD && j < planets.length; j++) {
    if (inside(planets[j]!, x, y)) return j;
  }
  return -1;
}

/** Does releasing from planet i at this phase reach planet i + 1 safely? */
function hopOk(planets: readonly Planet[], i: number, angle: number, releaseTick = 0): boolean {
  const from = planets[i]!;
  if (innerLobe(from, angle)) return false;
  let { x, y } = orbitPos(from, angle);
  const { vx, vy } = releaseVel(from, angle);
  for (let t = 1; t <= FLIGHT_MAX; t++) {
    const previousX = x, previousY = y;
    x += vx;
    y += vy;
    if (flightHitsBelts(planets, previousX, previousY, x, y, releaseTick + t)) return false;
    if (outside(from, x, y)) return false;
    const j = captureAt(planets, i, x, y);
    if (j < 0) continue;
    if (j !== i + 1) return false;
    return true;
  }
  return false;
}

/** Every phase the ship actually occupies over one lap, in order. */
export function lapPhases(p: Planet): number[] {
  const out: number[] = [];
  let phase = 0;
  let travelled = 0;
  while (travelled < 65536 && out.length < 1000) {
    out.push(phase);
    const r = phaseRate(p, phase);
    travelled += r;
    phase = (phase + p.dir * r) & 65535;
  }
  return out;
}

function hasWindow(planets: readonly Planet[], i: number): boolean {
  const from = planets[i];
  if (!from) return false;
  const moving = planets.some((p) => p.hazard >= 0 && Math.abs(p.y - from.y) <= (FLIGHT_MAX * from.speed + orbitBeltRadius(p)));
  if (moving) {
    // Test release windows against moving flight-time belts at multiple epochs.
    // These are phase windows; live full-course logs additionally verify attainable phases.
    const phases = lapPhases(from);
    for (let epoch = 0; epoch < ORBIT_BELT_PERIOD_TICKS; epoch += 30) {
      let run = 0;
      for (let k = 0; k < phases.length * 2; k++) {
        const phase = phases[k % phases.length];
        if (phase === undefined) continue;
        run = hopOk(planets, i, phase, epoch + k) ? run + 1 : 0;
        if (run >= SAFE_RUN) return true;
      }
    }
    return false;
  }
  const good = lapPhases(from).map((phase) => hopOk(planets, i, phase));
  let run = 0;
  for (let k = 0; k < good.length * 2; k++) {
    run = good[k % good.length] ? run + 1 : 0;
    if (run >= SAFE_RUN) return true;
  }
  return false;
}

/** Test hook: shapes in the course and how many hops have a verified safe window. */
export function orbitCourseCheck(seed: number): { hops: number; safe: number; ellipses: number; eights: number; laps: number[]; speeds: number[] } {
  const { planets } = buildCourse(seed);
  let safe = 0;
  for (let i = 0; i < ORBIT_TOTAL; i++) if (hasWindow(planets, i)) safe++;
  return {
    hops: ORBIT_TOTAL,
    safe,
    ellipses: planets.filter((p) => p.kind === ORBIT_ELLIPSE).length,
    eights: planets.filter((p) => p.kind === ORBIT_EIGHT).length,
    laps: planets.map((p) => Math.round(65536 / p.omega)),
    speeds: planets.map((p) => p.speed / FP),
  };
}

function buildCourse(seed: number): { planets: Planet[]; rng: number } {
  let rng = seed | 0;
  const draw = (bound: number) => {
    const r = rngBelow(rng, bound);
    rng = r.state;
    return r.value;
  };
  const first = planetShape(0);
  const planets: Planet[] = [
    { x: 195 * FP, y: 0, ...first, dir: draw(2) ? 1 : -1, hazard: -1, colour: 0, kind: ORBIT_CIRCLE, rot: 0 },
  ];
  for (let i = 1; i <= ORBIT_TOTAL; i++) {
    const prev = planets[i - 1]!;
    const shape = planetShape(i);
    let placed = false;
    for (let attempt = 0; attempt < 160 && !placed; attempt++) {
      // Shape from the seed: figure-eights from 21 (one in four), ellipses from 11 (one in three).
      const roll = draw(12);
      const kind = i === ORBIT_TOTAL ? ORBIT_CIRCLE : i >= EIGHT_FROM && roll < 3 ? ORBIT_EIGHT : i >= ELLIPSE_FROM && roll < 7 && roll >= 3 ? ORBIT_ELLIPSE : ORBIT_CIRCLE;
      const rot = kind === ORBIT_ELLIPSE ? draw(16) * 4096 : 0;
      const extent = orbitExtent({ kind, ring: shape.ring });
      const lo = extent + 8 * FP;
      const hi = ORBIT_WORLD_W * FP - extent - 8 * FP;
      const x = lo + draw(Math.max(1, Math.trunc((hi - lo) / FP))) * FP;
      // Spacing is 1.15× the original 150–230 px.
      const y = prev.y - Math.trunc(((150 + draw(81)) * 115) / 100) * FP;
      const dx = x - prev.x;
      const dy = y - prev.y;
      const min = orbitExtent(prev) + extent + 24 * FP;
      if (dx * dx + dy * dy < min * min) continue;
      const hazard = i >= HAZARD_FROM && i < ORBIT_TOTAL && draw(2) === 1 ? draw(64) * 1024 : -1;
      // A figure-eight always runs so its outer tips travel upward (towards the next planet).
      const spin = draw(2) ? 1 : -1;
      const candidate: Planet = { x, y, ...shape, dir: kind === ORBIT_EIGHT ? -1 : spin, hazard, colour: i % 4, kind, rot };
      planets.push(candidate);
      if (hasWindow(planets, i - 1)) placed = true;
      else planets.pop();
    }
    if (!placed) {
      // Fallback: a plain circle straight above the previous path's side edge.
      const lo = shape.ring + 8 * FP;
      const hi = ORBIT_WORLD_W * FP - shape.ring - 8 * FP;
      const reach = orbitExtent(prev);
      const dir = draw(2) ? 1 : -1;
      // Try both sides and a few heights; keep the first one with a proven window.
      let chosen: Planet | null = null;
      for (const side of [-1, 1]) {
        for (const lift of [200, 230, 264, 300]) {
          const c: Planet = { x: clampInt(prev.x + side * reach, lo, hi), y: prev.y - lift * FP, ...shape, dir, hazard: -1, colour: i % 4, kind: ORBIT_CIRCLE, rot: 0 };
          planets.push(c);
          const ok = hasWindow(planets, i - 1);
          planets.pop();
          if (ok && !chosen) chosen = c;
        }
      }
      if (!chosen) throw new Error("Orbit course has no verified hop window");
      planets.push(chosen);
    }
  }
  // A later belt must not invalidate an earlier flight window. Gate the completed course too.
  for (let i = 0; i < ORBIT_TOTAL; i++) {
    if (!hasWindow(planets, i)) throw new Error(`Orbit seed ${seed} hop ${i} has no verified window`);
  }
  return { planets, rng };
}

/* ================================ State ================================ */

export interface OrbitState {
  tick: number;
  rng: number;
  cur: number;
  angle: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** Ticks since release; 0 while orbiting. */
  flying: number;
  captured: number;
  camY: number;
  /** World-coordinate width this course was built for; renderer-facing, not used by sim logic except bounds. Rev1/2 = ORBIT_WORLD_W. */
  worldW: number;
  releaseTick: number;
  releaseX: number;
  releaseY: number;
  /** 1 once planet 40 is reached. */
  finished: number;
  /** Furthest planet passed (scores); chosen checkpoint (-1 until set); respawns left. */
  best: number;
  checkpoint: number;
  respawns: number;
  respawnTick: number;
  ended: number;
  endedTick: number;
  planets: Planet[];
}

const cache = new Map<number, { planets: Planet[]; rng: number }>();

function init(seed: number): OrbitState {
  let course = cache.get(seed | 0);
  if (!course) {
    course = buildCourse(seed);
    if (cache.size > 16) cache.clear();
    cache.set(seed | 0, course);
  }
  const p = course.planets[0]!;
  const angle = 3 * ANG_QUARTER;
  const pos = orbitPos(p, angle);
  return {
    tick: 0,
    rng: course.rng,
    cur: 0,
    angle,
    x: pos.x,
    y: pos.y,
    vx: 0,
    vy: 0,
    flying: 0,
    captured: 0,
    camY: p.y - VIEW_ANCHOR,
    worldW: ORBIT_WORLD_W,
    releaseTick: -100,
    releaseX: 0,
    releaseY: 0,
    finished: 0,
    best: 0,
    checkpoint: -1,
    respawns: 1,
    respawnTick: -100,
    ended: 0,
    endedTick: 0,
    planets: course.planets,
  };
}

function isOver(state: OrbitState): boolean {
  return state.ended !== 0;
}

export function orbitCanSetCheckpoint(state: OrbitState): boolean {
  // orbitRev 6: not while flying in from a black hole (rev-3 states only; older states have no warp).
  const warp = (state as { warp?: number }).warp ?? 0;
  // Levels: Easy sets its checkpoints itself and Expert has none (orbitRev3.ts orbitLevelFields): no SET CHECKPOINT.
  // orbitRev 19 (noCp): no SET CHECKPOINT at any level (only ever on rev-3 states, so the rev 1/2 step is unchanged).
  const lv = state as { cpAuto?: number; cpNone?: number; noCp?: number };
  if (lv.cpAuto || lv.cpNone || lv.noCp) return false;
  return state.ended === 0 && state.flying === 0 && warp === 0 && state.checkpoint < 0 && state.respawns > 0;
}

function step(state: OrbitState, input: ArcadeInputEvent | null): OrbitState {
  if (isOver(state)) return state;
  const tick = state.tick + 1;
  const s: OrbitState = { ...state, tick };
  const here = s.planets[s.cur]!;
  if (input?.k === ORBIT_INPUT_CHECKPOINT && orbitCanSetCheckpoint(s)) s.checkpoint = s.cur;
  let respawned = false;
  const die = () => {
    if (s.checkpoint >= 0 && s.respawns > 0) {
      // Keep the chosen planet for the result, but consume its active marker/respawn.
      s.respawns -= 1;
      s.respawnTick = tick;
      s.cur = s.checkpoint;
      const p = s.planets[s.cur]!;
      s.angle = 3 * ANG_QUARTER;
      const pos = orbitPos(p, s.angle);
      s.x = pos.x;
      s.y = pos.y;
      s.vx = 0;
      s.vy = 0;
      s.flying = 0;
      respawned = true;
      return;
    }
    s.ended = 2;
    s.endedTick = tick;
  };
  if (s.flying === 0) {
    if (!respawned && input !== null && input.k === ORBIT_INPUT_TAP && innerLobe(here, s.angle)) {
      // Let go at a figure-eight's crossing: straight into the pair.
      die();
      if (s.ended) return s;
    }
    if (respawned) {
      // Respawned this tick: hold orbit.
    } else if (input !== null && input.k === ORBIT_INPUT_TAP) {
      const v = releaseVel(here, s.angle);
      s.vx = v.vx;
      s.vy = v.vy;
      s.flying = 1;
      s.releaseTick = tick;
      s.releaseX = s.x;
      s.releaseY = s.y;
    } else {
      s.angle = (s.angle + here.dir * phaseRate(here, s.angle)) & 65535;
      const pos = orbitPos(here, s.angle);
      s.x = pos.x;
      s.y = pos.y;
    }
  }
  if (s.flying > 0) {
    const previousX = s.x, previousY = s.y;
    s.x += s.vx;
    s.y += s.vy;
    if (flightHitsBelts(s.planets, previousX, previousY, s.x, s.y, tick)) {
      die();
      if (respawned) {
        const checkpointPlanet = s.planets[s.cur];
        if (checkpointPlanet) s.camY = checkpointPlanet.y - VIEW_ANCHOR;
      }
      if (s.ended || respawned) return s;
    }
    const j = captureAt(s.planets, s.cur, s.x, s.y);
    if (j >= 0) {
      const to = s.planets[j]!;
      s.cur = j;
      s.angle = phaseAt(to, s.x, s.y);
      const pos = orbitPos(to, s.angle);
      s.x = pos.x;
      s.y = pos.y;
      s.flying = 0;
      s.captured += 1;
      if (j > s.best) s.best = j;
      if (j >= ORBIT_TOTAL) {
        s.ended = 1;
        s.endedTick = tick;
        s.finished = 1;
      }
    } else if (outside(here, s.x, s.y) || s.flying >= FLIGHT_MAX) die();
    else s.flying += 1;
    if (respawned) s.camY = s.planets[s.cur]!.y - VIEW_ANCHOR;
  }
  if (s.ended) return s;
  const target = s.planets[s.cur]!.y - VIEW_ANCHOR;
  s.camY += Math.trunc((target - s.camY) / 10);
  if (!s.ended && tick >= ORBIT_RUN_TICKS) {
    s.ended = 1;
    s.endedTick = tick;
  }
  return s;
}

function score(state: OrbitState): number {
  // 3 per furthest planet passed; reaching the sun = 130 + round(20 × ticks left ÷ run).
  if (state.finished) return finishScore(ORBIT_RUN_TICKS, state.endedTick);
  return clampInt(3 * state.best, 0, 130);
}

export function orbitExtra(s: OrbitState) {
  return {
    passed: s.best,
    respawned: s.respawns === 0,
    checkpoint: s.checkpoint,
    captured: s.captured,
    total: ORBIT_TOTAL,
    survived: s.ended !== 2,
    survivedSeconds: s.tick / 60,
    finished: s.finished === 1,
    secondsLeft: s.finished ? Math.max(0, ORBIT_RUN_TICKS - s.tick) / 60 : 0,
  };
}

/* ============================= Checkpoints ============================= */

export const ORBIT_CHECKPOINT_INTERVAL = 300;
export const ORBIT_CHECKPOINT_KEYS = [
  "tick",
  "cur",
  "angle",
  "x",
  "y",
  "flying",
  "captured",
  "best",
  "checkpoint",
  "respawns",
  "ended",
  "rng",
  "checksum",
] as const;

export interface OrbitCheckpoint {
  tick: number;
  cur: number;
  angle: number;
  x: number;
  y: number;
  flying: number;
  captured: number;
  best: number;
  checkpoint: number;
  respawns: number;
  ended: number;
  rng: number;
  checksum: number;
}

export function orbitCheckpoint(state: OrbitState): OrbitCheckpoint {
  const snap = {
    tick: state.tick,
    cur: state.cur,
    angle: state.angle,
    x: state.x,
    y: state.y,
    flying: state.flying,
    captured: state.captured,
    best: state.best,
    checkpoint: state.checkpoint,
    respawns: state.respawns,
    ended: state.ended,
    rng: state.rng | 0,
  };
  let checksum = 0x811c9dc5;
  const values = Object.values(snap);
  // Rev 4 folds its black-hole counters in; older states never have them, so their sums are unchanged.
  const holes = state as { jumps?: number; skipped?: number; tuned?: number; warp?: number; swept?: number; worldH?: number };
  if (holes.jumps !== undefined) values.push(holes.jumps, holes.skipped ?? 0);
  // orbitRev 6 folds in its fly-in after those.
  if (holes.tuned) values.push(holes.tuned, holes.warp ?? 0);
  // orbitRev 7 (swept black holes) adds its marker last, so rev-4/5/6 checksums are unchanged.
  if (holes.swept) values.push(holes.swept);
  // orbitRev 8 (taller worlds): the view height, last.
  if (holes.worldH) values.push(holes.worldH);
  // orbitRev 12 (world expansion): its feature counters, last.
  const xp = state as { xp?: number; dustGot?: number; slung?: number; threaded?: number; perfect?: number; lapLeft?: number; arm?: number; boost?: number; moonIn?: number; vx?: number; vy?: number; reach?: number };
  if (xp.xp) values.push(xp.xp, xp.dustGot ?? 0, xp.slung ?? 0, xp.threaded ?? 0, xp.perfect ?? 0, xp.lapLeft ?? 0, xp.arm ?? 0, xp.boost ?? 0, xp.moonIn ?? 0, xp.vx ?? 0, xp.vy ?? 0, xp.reach ?? 0);
  // orbitRev 15 (grace): the fuel, the respawn hold and the automatic respawns, last (earlier states never carry `grace`).
  const grace = state as { grace?: number; fuel?: number; hold?: number; autoRespawns?: number };
  if (grace.grace) values.push(grace.grace, grace.fuel ?? 0, grace.hold ?? 0, grace.autoRespawns ?? 0);
  // Levels (Easy, Hard, Expert on orbitRev 16): the tank and the checkpoint rule, last (Normal states never carry them).
  const lv = state as { tank?: number; cpAuto?: number; cpNone?: number; cpUsed?: number };
  if (lv.tank !== undefined) values.push(lv.tank, lv.cpAuto ?? 0, lv.cpNone ?? 0, lv.cpUsed ?? 0);
  // orbitRev 18 (Overcharge, stage 12 O3): the window and its extra, last (earlier states never carry `oc`).
  const oc = state as { oc?: { from: number }; ocExtra?: number };
  if (oc.oc) values.push(oc.oc.from, oc.ocExtra ?? 0);
  // orbitRev 19 (no SET CHECKPOINT): its marker, last (earlier states never carry `noCp`).
  const nocp = state as { noCp?: number };
  if (nocp.noCp) values.push(nocp.noCp);
  // orbitRev 20 (the race to the sun): the catch, the charge and the slips, last (earlier states never carry `race`).
  const race = (state as { race?: { charge: number; depth: number; crashes: number; misses: number; skips: number; kept?: number } }).race;
  if (race) values.push(race.charge, race.depth, race.crashes, race.misses, race.skips, (state as { hold?: number }).hold ?? 0);
  // orbitRev 22: a tap kept through the end of the hold, only while there is one.
  if (race?.kept) values.push(race.kept);
  for (const value of values) {
    checksum ^= value | 0;
    checksum = Math.imul(checksum, 0x01000193) >>> 0;
  }
  return { ...snap, checksum };
}

/* =============================== Drawing =============================== */

export const ORBIT_BG = "#06060F";
export const ORBIT_GOLD = "#F5B82E";
export const ORBIT_RED = "#FF4D5E";
export const ORBIT_COLOURS = ["#2EC4B6", "#8B5CF6", "#3B82F6", "#22C55E"];

function draw(ctx: CanvasRenderingContext2D, state: OrbitState, size: CanvasSize): void {
  const scale = Math.min(size.width / ORBIT_WORLD_W, size.height / ORBIT_WORLD_H);
  const ox = (size.width - ORBIT_WORLD_W * scale) / 2;
  const oy = (size.height - ORBIT_WORLD_H * scale) / 2;
  ctx.save();
  ctx.fillStyle = ORBIT_BG;
  ctx.fillRect(0, 0, size.width, size.height);
  ctx.translate(ox, oy);
  ctx.scale(scale, scale);
  ctx.beginPath();
  ctx.rect(0, 0, ORBIT_WORLD_W, ORBIT_WORLD_H);
  ctx.clip();
  const cam = state.camY / FP;

  // Starfield with slow parallax.
  ctx.fillStyle = "#FFFFFF";
  const par = cam * 0.4;
  const band = Math.floor(par / 40);
  for (let row = band - 1; row < band + 18; row++) {
    for (let k = 0; k < 2; k++) {
      const h = Math.imul(row * 2 + k + 7, 2654435761) >>> 0;
      const sx = h % ORBIT_WORLD_W;
      const sy = row * 40 + ((h >>> 12) % 40) - par;
      ctx.globalAlpha = 0.25 + ((h >>> 20) % 50) / 100;
      ctx.fillRect(sx, sy, 1.5, 1.5);
    }
  }
  ctx.globalAlpha = 1;

  for (let i = Math.max(0, state.cur - 2); i < state.planets.length; i++) {
    const p = state.planets[i]!;
    const px = p.x / FP;
    const py = p.y / FP - cam;
    if (py < -200) break;
    if (py > ORBIT_WORLD_H + 200) continue;
    const sun = i === ORBIT_TOTAL;
    const colour = sun ? ORBIT_GOLD : ORBIT_COLOURS[p.colour]!;
    if (sun) {
      const glow = ctx.createRadialGradient(px, py, p.r / FP * 0.4, px, py, p.r / FP * 1.8);
      glow.addColorStop(0, "rgba(255,214,102,0.9)");
      glow.addColorStop(1, "rgba(255,170,40,0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(px, py, (p.r / FP) * 1.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#FFD666";
      ctx.beginPath();
      ctx.arc(px, py, p.r / FP, 0, Math.PI * 2);
      ctx.fill();
    }
    // The capture ring follows the path the ship will fly.
    ctx.strokeStyle = colour;
    ctx.globalAlpha = 0.22;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let k = 0; k <= 64; k++) {
      const o = pathOffset(p, (k * 1024) & 65535);
      if (k === 0) ctx.moveTo(px + o.u / FP, py + o.v / FP);
      else ctx.lineTo(px + o.u / FP, py + o.v / FP);
    }
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.lineWidth = 5;
    const bodies = p.kind === ORBIT_EIGHT ? [-orbitLobes(p) / FP, orbitLobes(p) / FP] : [0];
    for (const bx of bodies) {
      ctx.beginPath();
      ctx.arc(px + bx, py, (p.kind === ORBIT_EIGHT ? p.r * 0.8 : p.r) / FP - 3, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (i === state.checkpoint && state.respawns > 0) {
      ctx.fillStyle = ORBIT_GOLD;
      ctx.beginPath();
      ctx.arc(px, py - p.r / FP - 10, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    if (p.hazard >= 0) {
      ctx.strokeStyle = ORBIT_RED;
      ctx.lineWidth = 5;
      ctx.beginPath();
      for (let k = 0; k <= 16; k++) {
        const o = orbitBeltOffset(p, (orbitBeltStart(p, state.tick) + Math.trunc((HAZARD_SPAN * k) / 16)) & 65535);
        if (k === 0) ctx.moveTo(px + o.u / FP, py + o.v / FP);
        else ctx.lineTo(px + o.u / FP, py + o.v / FP);
      }
      ctx.stroke();
    }
  }

  // Release path, faintly, for a moment after the tap.
  const since = state.tick - state.releaseTick;
  if (since >= 0 && since < ORBIT_TRAIL_TICKS && state.flying > 0) {
    ctx.strokeStyle = ORBIT_GOLD;
    ctx.globalAlpha = 0.25 * (1 - since / ORBIT_TRAIL_TICKS);
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 6]);
    ctx.beginPath();
    ctx.moveTo(state.releaseX / FP, state.releaseY / FP - cam);
    ctx.lineTo(state.releaseX / FP + (state.vx / FP) * 90, state.releaseY / FP - cam + (state.vy / FP) * 90);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;
  }

  // Ship heading and trail.
  const here = state.planets[state.cur]!;
  let hx: number;
  let hy: number;
  if (state.flying > 0) {
    hx = state.vx;
    hy = state.vy;
  } else {
    const v = releaseVel(here, state.angle);
    hx = v.vx;
    hy = v.vy;
  }
  const len = Math.hypot(hx, hy) || 1;
  const ux = hx / len;
  const uy = hy / len;
  const sx = state.x / FP;
  const sy = state.y / FP - cam;
  ctx.strokeStyle = ORBIT_GOLD;
  ctx.lineWidth = 3;
  ctx.lineCap = "round";
  ctx.globalAlpha = 0.35;
  ctx.beginPath();
  ctx.moveTo(sx, sy);
  ctx.lineTo(sx - ux * 18, sy - uy * 18);
  ctx.stroke();
  ctx.globalAlpha = 1;
  ctx.fillStyle = state.ended === 2 ? ORBIT_RED : ORBIT_GOLD;
  ctx.beginPath();
  ctx.moveTo(sx + ux * 10, sy + uy * 10);
  ctx.lineTo(sx - ux * 6 - uy * 6, sy - uy * 6 + ux * 6);
  ctx.lineTo(sx - ux * 6 + uy * 6, sy - uy * 6 - ux * 6);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#FFFFFF";
  ctx.font = "600 16px ui-monospace, monospace";
  ctx.textAlign = "left";
  ctx.fillText(`Planets ${state.best} / ${ORBIT_TOTAL}`, 14, 26);
  if (state.checkpoint >= 0) {
    ctx.fillStyle = state.respawns > 0 ? ORBIT_GOLD : "rgba(255,255,255,0.4)";
    ctx.font = "600 12px ui-monospace, monospace";
    ctx.fillText(state.respawns > 0 ? `Checkpoint ${state.checkpoint} · 1 respawn` : `Checkpoint used`, 14, 44);
  }
  if (state.tick - state.respawnTick < 45) {
    ctx.globalAlpha = 1 - (state.tick - state.respawnTick) / 45;
    ctx.fillStyle = ORBIT_GOLD;
    ctx.font = "700 22px ui-monospace, monospace";
    ctx.textAlign = "center";
    ctx.fillText("RESPAWN", ORBIT_WORLD_W / 2, ORBIT_WORLD_H / 2);
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

export const orbitGame: ArcadeGame<OrbitState, ArcadeInputEvent | null> = {
  key: "orbit",
  runTicks: ORBIT_RUN_TICKS,
  init,
  step,
  isOver,
  score,
  draw,
  inputRanges: ORBIT_INPUT_RANGES,
};

/**
 * Dev-only practice jump: the seeded course's init state moved to orbit planet
 * `planet` (1-based). Never used by rooms, grading or replay.
 */
export function orbitDevStart(state: OrbitState, planet: number): OrbitState {
  const index = clampInt(Math.trunc(planet) - 1, 0, ORBIT_TOTAL - 1);
  if (index === 0) return state;
  const p = state.planets[index]!;
  const angle = 3 * ANG_QUARTER;
  const pos = orbitPos(p, angle);
  return { ...state, cur: index, best: index, angle, x: pos.x, y: pos.y, camY: p.y - VIEW_ANCHOR };
}
/** 1-based planets carrying an asteroid belt on this course. */
export function orbitBeltPlanets(state: Pick<OrbitState, "planets">): number[] {
  return state.planets.flatMap((p, i) => (p.hazard >= 0 ? [i + 1] : []));
}
