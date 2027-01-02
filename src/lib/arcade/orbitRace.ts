/**
 * Orbit's race to the sun (orbitRev 20, 22 Dec 2026; docs/gameplay/games/orbit.md, docs/arcade-standard/orbit.md
 * "orbitRev 20"). Pure sim, no drawing: the shipped 3D and 2D views paint it from the older stamps' state fields.
 *
 * Everyone flies the same seeded course of 40 planets to the sun inside 90 seconds. The rocket circles a planet by itself
 * and charges up as it goes; one tap launches it straight ahead, and any planet it reaches catches it. The charge is the
 * launch: more charge is a faster flight that goes further, so a full one can pass a planet or two. Waiting is what it
 * costs. How the rocket arrives sets up the next launch: a flight aimed near the middle of a planet is caught deep (a
 * close orbit: faster round, a quicker charge, a tighter moment to launch), one that clips the edge is caught shallow (wide
 * and slow). A moon's ring slings a flight on faster; a black hole is a small target that comes out several planets on;
 * belts and asteroid fields crash. A crash, or a flight that will reach nothing, goes back to the last sector's planet
 * after a short delay. Nobody is ever out, and the furthest point reached is kept.
 *
 * The score: up to 149 for the furthest point, or 150 at the sun and up to 50 more for the time.
 *
 * One tick, in order: the input, then the move, sampled every pixel: on each sample a catch (a planet, then a black hole)
 * comes before a crash, so reaching the sun on the tick something else is touched is the sun. No launch after the buzzer,
 * but a flight already in the air then is flown out.
 */
import { clampInt, isqrt, type ArcadeInputEvent } from "./engine";
import { stdLine, stdSpeedInt, type StdBreakdown, type StdSpec } from "./arcadeStandard";
import { bandCurve } from "./scoreBands";
import { ANG_QUARTER } from "./trig";
import {
  FP, innerLobe, inside, orbitBeltRadius, orbitExtent, orbitFlightBeltK, orbitPathClearance, orbitPos, orbitSweepSteps, pathOffset, phaseAt, phaseRate, releaseVel,
  ORBIT_EIGHT, ORBIT_INPUT_TAP, ORBIT_REV_CRAFT, ORBIT_REV_PACED, ORBIT_REV_RACE, ORBIT_ROCKET_DIAMETER, ORBIT_RUN_TICKS, ORBIT_TOTAL, type Planet,
} from "./orbit";
import type { OrbitField, OrbitHole, OrbitMoon, OrbitRev3CompactPlanet, OrbitRev3State } from "./orbitRev3";

export { ORBIT_REV_RACE };
export type OrbitRaceLevel = "easy" | "normal" | "hard" | "expert";
export const ORBIT_RACE_LEVELS_LIST = ["easy", "normal", "hard", "expert"] as const;
export const isOrbitRace = (rev: number | null | undefined): boolean => (rev ?? 0) >= ORBIT_REV_RACE;
export const orbitRaceLevelOf = (level: unknown): OrbitRaceLevel => (level === "easy" || level === "hard" || level === "expert" ? level : "normal");

/** Trial numbers that hold at every level (docs/gameplay/games/orbit.md). Speeds are px ×256 a tick. */
export const OR = {
  runTicks: ORBIT_RUN_TICKS,
  /** A checkpoint every this many planets. */
  sector: 5,
  /** A full charge, and the charge a rocket has on being caught. */
  full: 65536,
  start: 0,
  /** Launch speed with no charge and with a full one. */
  slow: 960,
  fast: 2304,
  /** The longest a flight lasts: with the speed, how far each charge reaches. */
  flight: 84,
  /** A flight that will reach nothing ends this many ticks after launch at the soonest. */
  lostAfter: 24,
  /** Capture depth: the deepest orbit's size, how much faster it turns and charges (per cent), and the ticks to settle. */
  deepRing: 66,
  deepRate: 160,
  settle: 16,
  /** A slingshot's boost (per cent) and the fastest any flight goes. */
  sling: 145,
  topSpeed: 2816,
  /** A black hole's fly-in, and how far outside the orbit it comes out (px ×256). */
  warp: 30,
  warpOut: 40 * FP,
  /** The delay at the checkpoint after a crash or a missed flight. */
  recover: 40,
  /** Radii (px ×256): a moon, its slingshot ring, a black hole. */
  moon: 8 * FP,
  assist: 44 * FP,
  hole: 15 * FP,
} as const;
/**
 * orbitRev 22's numbers (2 Jan 2027, the race rule; docs/arcade-standard/orbit.md "orbitRev 22"): flights take longer over the same
 * ground, a full charge takes longer and carries less far than it did, and a crash or a missed flight goes back to the
 * furthest planet, not the sector's, and for less time.
 */
export type OrbitRaceNumbers = { readonly [K in keyof typeof OR]: number };
/** A level's own flight: the speed with no charge and with a full one, and the longest it lasts (the same ground as orbitRev 20's shortest). */
const paced = (slow: number, fast: number): OrbitRaceNumbers => ({ ...OR, sector: 1, recover: 24, slow, fast, flight: Math.ceil((OR.slow * OR.flight) / slow), lostAfter: Math.ceil((OR.slow * OR.lostAfter) / slow), topSpeed: Math.trunc((fast * 4) / 3) });
/** Easy, Normal, Hard, Expert. */
export const OR22: readonly OrbitRaceNumbers[] = [paced(680, 1150), paced(560, 920), paced(500, 860), paced(480, 860)];
/** Which of them a course flies on: its level's place in the list, from 1. */
export type OrbitPaced = 1 | 2 | 3 | 4;
export const orbitPacedOf = (level: OrbitRaceLevel): OrbitPaced => (ORBIT_RACE_LEVELS_LIST.indexOf(level) + 1) as OrbitPaced;
/** A course's or a run's numbers: orbitRev 22's where it says so, orbitRev 20 and 21's otherwise. */
export const raceNumbers = (c: { paced?: OrbitPaced | undefined } | null | undefined): OrbitRaceNumbers => (c?.paced ? OR22[c.paced - 1]! : OR);
/** orbitRev 22: how long before the end of the hold after a slip a tap is kept (ticks, of its 24). Longer, and the rocket has turned too
 * far from where it was tapped: at 10, tapping early cost more than it saved. */
export const ORBIT_KEEP_TICKS = 6;
const BODY = ORBIT_ROCKET_DIAMETER / 2;
/** Half the craft's body on orbitRev 21 (px ×256): the 20 px body orbitRev 20 flies, half as big again. */
export const ORBIT_CRAFT_BODY = 15 * FP;
/** A course's body and how much bigger it is than orbitRev 20's (0 there). */
export const raceBody = (c: { body?: number | undefined } | null | undefined): number => c?.body ?? BODY;
export const raceGrow = (c: { body?: number | undefined } | null | undefined): number => raceBody(c) - BODY;
/** A moon's slingshot ring: as far outside the touch of the moon as it ever was. */
export const raceAssist = (c: { body?: number | undefined } | null | undefined): number => OR.assist + raceGrow(c);
/**
 * The planet a belt turns round, as the belt sees it: on orbitRev 21 the belt stands in by as much as the craft has grown,
 * so it is as clear of a craft on the next orbit as it was (orbitRev 20: the planet itself).
 */
export const raceBelted = (p: Planet, c: { body?: number | undefined } | null | undefined): Planet => (raceGrow(c) ? { ...p, ring: p.ring - raceGrow(c) } : p);
/** A launch crosses the belt at a slant, and a bigger body is longer in its way: this much off each end as well (an angle). */
const BELT_SLANT = 600;
/** How much shorter that belt is at each end (an angle), so that it bars the same share of the way round. */
export const raceBeltCut = (belted: Planet, c: { body?: number | undefined } | null | undefined): number => (raceGrow(c) ? Math.trunc((raceGrow(c) * 10430) / orbitBeltRadius(belted)) + BELT_SLANT : 0);

/** One level's trial numbers. Pairs run from the first planet to the last. */
export interface OrbitRaceCfg {
  /** Orbit size (px) and a lap at a shallow catch (ticks). */
  ring: readonly [number, number];
  lap: readonly [number, number];
  /** Ticks to a full charge at a shallow catch. */
  fill: number;
  /** The least ticks in a row an uncharged launch reaches the next planet, from the deepest orbit and the shallowest (3 fewer, at least 5, across an asteroid field). */
  window: number;
  /** The first planet that may be an ellipse and a figure of eight (0: none). */
  ellipse: number;
  eight: number;
  /** How many of each on the course. */
  belts: number;
  fields: number;
  moons: number;
  holes: number;
  /** Half the gap through an asteroid field, rock to rock (px). */
  gap: number;
  /** All of the speed at this time (ticks). */
  target: number;
  /** orbitRev 22: the least charge the engine lights at (0 to OR.full; absent: none). */
  light?: number;
}
export const ORBIT_RACE_LEVELS: Readonly<Record<OrbitRaceLevel, OrbitRaceCfg>> = {
  easy: { ring: [118, 104], lap: [160, 146], fill: 120, window: 11, ellipse: 0, eight: 0, belts: 0, fields: 0, moons: 2, holes: 0, gap: 44, target: 3300 },
  normal: { ring: [98, 74], lap: [122, 104], fill: 110, window: 8, ellipse: 8, eight: 21, belts: 6, fields: 3, moons: 4, holes: 2, gap: 40, target: 3000 },
  hard: { ring: [82, 56], lap: [106, 82], fill: 105, window: 6, ellipse: 6, eight: 16, belts: 10, fields: 4, moons: 4, holes: 2, gap: 36, target: 3000 },
  expert: { ring: [76, 54], lap: [102, 82], fill: 100, window: 5, ellipse: 4, eight: 12, belts: 14, fields: 4, moons: 4, holes: 3, gap: 38, target: 3150 },
};

export const ORBIT_PACED_LEVELS: Readonly<Record<OrbitRaceLevel, OrbitRaceCfg>> = {
  easy: { ...ORBIT_RACE_LEVELS.easy, fill: 220, light: 11000, target: 4200 },
  normal: { ...ORBIT_RACE_LEVELS.normal, fill: 220, light: 7000, target: 4110 },
  hard: { ...ORBIT_RACE_LEVELS.hard, fill: 240, light: 2000, target: 4200 },
  expert: { ...ORBIT_RACE_LEVELS.expert, fill: 240, light: 4000, target: 4200 },
};
export const raceCfg = (r: { level: OrbitRaceLevel; paced?: OrbitPaced | undefined }): OrbitRaceCfg => (r.paced ? ORBIT_PACED_LEVELS : ORBIT_RACE_LEVELS)[r.level];
/** Has the engine lit (orbitRev 22: a moment after each catch; always, before it)? */
export const raceLit = (r: { level: OrbitRaceLevel; charge: number; paced?: OrbitPaced | undefined }): boolean => r.charge >= (raceCfg(r).light ?? 0);

/** orbitRev 20's own fields on the shared Orbit state (`race`; absent on every older stamp). */
export interface OrbitRaceFields {
  level: OrbitRaceLevel;
  /** The planet being circled at the size and pace of its catch (`planets` keeps every planet as dealt). */
  here: Planet;
  /** Charge, 0 to OR.full. */
  charge: number;
  /** How the rocket was caught: 0 (deepest) to 256 (shallowest), and the tick it was. */
  depth: number;
  caught: number;
  /** Half the craft's body, px ×256 (orbitRev 21 on; absent on orbitRev 20: 10 px). */
  body?: number;
  /** orbitRev 22 on: its own numbers (raceNumbers). */
  paced?: OrbitPaced;
  /** This flight's length so far and the charge it left with. */
  launched: number;
  /** Crashes, missed flights and planets passed without stopping (feedback only). */
  crashes: number;
  misses: number;
  skips: number;
  /** Why and when the last flight was lost (0 none, 1 crash, 2 missed). */
  why: number;
  lostAt: number;
  /** orbitRev 22 on: 1 while a tap made in the last moments of the hold after a slip waits for the hold to end. */
  kept?: number;
}
export type OrbitRaceState = OrbitRev3State & { race: OrbitRaceFields };
export const isRaceState = (s: object | null | undefined): s is OrbitRaceState => !!(s as { race?: unknown } | null | undefined)?.race;

/* ================================ Flying ================================ */

/** Launch speed for a charge. */
export const raceSpeed = (charge: number, o: OrbitRaceNumbers = OR): number => o.slow + Math.trunc(((o.fast - o.slow) * clampInt(charge, 0, o.full)) / o.full);
/** How much faster (per cent) a catch this deep turns and charges, and its orbit's size (per cent). */
export const raceRate = (depth: number): number => OR.deepRate - Math.trunc(((OR.deepRate - 100) * depth) / 256);
export const raceRing = (depth: number): number => OR.deepRing + Math.trunc(((100 - OR.deepRing) * depth) / 256);
/** Charge gained a tick. */
export const raceGain = (cfg: OrbitRaceCfg, depth: number): number => Math.trunc((OR.full * raceRate(depth)) / (100 * cfg.fill));

/** The planet as flown after a catch at `depth`: its orbit's size and pace. A figure of eight keeps its size (its pair fills it). */
export function racePlanet(p: Planet, depth: number): Planet {
  const pct = p.kind === ORBIT_EIGHT ? 100 : raceRing(depth);
  return { ...p, ring: Math.trunc((p.ring * pct) / 100), omega: Math.trunc((p.omega * raceRate(depth)) / 100) };
}

/** Where the rocket is on `here` at `angle`, `since` ticks after a catch on the outer ring of size `ring`: it settles in. */
function settled(here: Planet, ring: number, angle: number, since: number): { x: number; y: number } {
  if (since >= OR.settle || here.ring >= ring) return orbitPos(here, angle);
  const left = OR.settle - since;
  const now = here.ring + Math.trunc(((ring - here.ring) * left * left) / (OR.settle * OR.settle));
  const o = pathOffset({ ...here, ring: now }, angle);
  return { x: here.x + o.u, y: here.y + o.v };
}

/** How deep a flight along (vx, vy) through (x, y) goes into planet `p`: 0 through its middle, 256 along its edge. */
export function raceDepth(p: Planet, x: number, y: number, vx: number, vy: number): number {
  const v = Math.max(1, isqrt(vx * vx + vy * vy));
  let cx = p.x;
  if (p.kind === ORBIT_EIGHT) cx += (x < p.x ? -1 : 1) * Math.trunc(orbitExtent(p) / 2);
  const off = Math.trunc(Math.abs((x - cx) * vy - (y - p.y) * vx) / v);
  const size = p.kind === ORBIT_EIGHT ? Math.trunc(orbitExtent(p) / 2) : p.ring;
  return clampInt(Math.trunc((off * 256) / Math.max(1, size)), 0, 256);
}

export interface RaceCourse {
  planets: Planet[];
  holes: OrbitHole[];
  moons: OrbitMoon[];
  fields: OrbitField[];
  /** Half the craft's body, px ×256 (absent: orbitRev 20's 10 px). */
  body?: number;
  /** orbitRev 22's numbers. */
  paced?: OrbitPaced;
}
interface Touch {
  /** What the flight met first on this tick's stretch. */
  hit: "none" | "planet" | "hole" | "crash";
  at: number;
  x: number;
  y: number;
}
const near2 = (ax: number, ay: number, bx: number, by: number, r: number): boolean => (ax - bx) * (ax - bx) + (ay - by) * (ay - by) <= r * r;

/** One tick's flight from (x0, y0) to (x1, y1), sampled every px: the first thing met. `tick` < 0 leaves the belts out. */
function sweep(c: RaceCourse, cur: number, x0: number, y0: number, x1: number, y1: number, tick: number): Touch {
  const steps = orbitSweepSteps(x0, y0, x1, y1);
  const lx = Math.min(x0, x1), hx = Math.max(x0, x1), ly = Math.min(y0, y1), hy = Math.max(y0, y1);
  const close = (cx: number, cy: number, r: number) => cx + r >= lx && cx - r <= hx && cy + r >= ly && cy - r <= hy;
  let belt = -1;
  const body = raceBody(c);
  const catchers: number[] = [];
  for (let j = 0; j < c.planets.length; j++) {
    const p = c.planets[j]!;
    if (tick >= 0 && p.hazard >= 0 && close(p.x, p.y, orbitBeltRadius(p) + 16 * FP + raceGrow(c))) {
      const k = orbitFlightBeltK(raceBelted(p, c), x0, y0, x1, y1, tick, body, raceBeltCut(raceBelted(p, c), c));
      if (k >= 0 && (belt < 0 || k < belt)) belt = k;
    }
    if (j !== cur && close(p.x, p.y, orbitExtent(p))) catchers.push(j);
  }
  const holes = c.holes.filter((h) => h.to > cur && close(h.x, h.y, OR.hole + BODY));
  const moons = c.moons.filter((m) => close(m.x, m.y, OR.moon + body));
  const rocks = c.fields.flatMap((f) => f.rocks.filter((r) => close(r.x, r.y, r.r + body)));
  if (belt < 0 && !catchers.length && !holes.length && !moons.length && !rocks.length) return { hit: "none", at: -1, x: x1, y: y1 };
  for (let k = 1; k <= steps; k++) {
    const x = x0 + Math.trunc(((x1 - x0) * k) / steps), y = y0 + Math.trunc(((y1 - y0) * k) / steps);
    for (const j of catchers) if (inside(c.planets[j]!, x, y)) return { hit: "planet", at: j, x, y };
    for (const h of holes) if (near2(x, y, h.x, h.y, OR.hole + BODY)) return { hit: "hole", at: c.holes.indexOf(h), x, y };
    if (belt >= 0 && k >= belt) return { hit: "crash", at: 0, x, y };
    for (const m of moons) if (near2(x, y, m.x, m.y, OR.moon + body)) return { hit: "crash", at: 1, x, y };
    for (const r of rocks) if (near2(x, y, r.x, r.y, r.r + body)) return { hit: "crash", at: 2, x, y };
  }
  return { hit: "none", at: -1, x: x1, y: y1 };
}

/** The moon whose slingshot ring holds (x, y), or -1. */
const moonRing = (c: RaceCourse, x: number, y: number): number => c.moons.findIndex((m) => near2(x, y, m.x, m.y, raceAssist(c)));
const slung = (v: { vx: number; vy: number }, o: OrbitRaceNumbers): { vx: number; vy: number } => {
  const speed = Math.max(1, isqrt(v.vx * v.vx + v.vy * v.vy));
  const want = Math.min(o.topSpeed, Math.trunc((speed * o.sling) / 100));
  return want <= speed ? v : { vx: Math.trunc((v.vx * want) / speed), vy: Math.trunc((v.vy * want) / speed) };
};

export interface RaceFlight {
  hit: "planet" | "hole" | "crash" | "miss";
  /** The planet caught at (the hole's far planet for a hole). */
  to: number;
  ticks: number;
  depth: number;
  slung: boolean;
  x: number;
  y: number;
}
/** The flight a launch would make from `here` at `angle` with `charge`; the belts as they turn from `tick` (none under 0). */
export function raceFlight(c: RaceCourse, cur: number, here: Planet, from: { x: number; y: number }, angle: number, charge: number, tick: number, limit?: number): RaceFlight {
  const o = raceNumbers(c);
  limit ??= o.flight;
  let { x, y } = from;
  let v = raceVel(here, angle, charge, o);
  let ring = -1;
  let boosted = false;
  for (let t = 1; t <= limit; t++) {
    const s = sweep(c, cur, x, y, x + v.vx, y + v.vy, tick < 0 ? -1 : tick + t - 1);
    if (s.hit === "planet") return { hit: "planet", to: s.at, ticks: t, depth: raceDepth(c.planets[s.at]!, s.x, s.y, v.vx, v.vy), slung: boosted, x: s.x, y: s.y };
    if (s.hit === "hole") return { hit: "hole", to: c.holes[s.at]!.to, ticks: t, depth: 256, slung: boosted, x: s.x, y: s.y };
    if (s.hit === "crash") return { hit: "crash", to: -1, ticks: t, depth: 0, slung: boosted, x: s.x, y: s.y };
    x += v.vx;
    y += v.vy;
    const now = moonRing(c, x, y);
    if (ring >= 0 && now !== ring && !boosted) {
      boosted = true;
      v = slung(v, o);
    }
    ring = now;
  }
  return { hit: "miss", to: -1, ticks: limit, depth: 0, slung: boosted, x, y };
}

/** The launch: straight ahead along the orbit at the charge's speed. */
export function raceVel(here: Planet, angle: number, charge: number, o: OrbitRaceNumbers = OR): { vx: number; vy: number } {
  return releaseVel({ ...here, speed: raceSpeed(charge, o) }, angle);
}

/* ================================ Course ================================ */

const lerp = (pair: readonly [number, number], i: number): number => pair[0] + Math.trunc(((pair[1] - pair[0]) * i) / ORBIT_TOTAL);
/** The sun: its body and the ring that catches the rocket (px). */
export const ORBIT_RACE_SUN = { body: 44, ring: 74 } as const;

/** A planet's body, orbit and pace from its place on the course, its kind and the level. */
export function raceShape(level: OrbitRaceLevel, i: number, kind: number, body: number = BODY): Pick<Planet, "r" | "ring" | "omega" | "speed"> {
  const cfg = ORBIT_RACE_LEVELS[level];
  const omega = Math.trunc(65536 / lerp(cfg.lap, i));
  if (i === ORBIT_TOTAL) return { r: ORBIT_RACE_SUN.body * FP, ring: ORBIT_RACE_SUN.ring * FP, omega, speed: OR.slow };
  const size = lerp(cfg.ring, i);
  // A figure of eight reaches half as far again as its size each way, so it is drawn from a smaller one.
  const ring = (kind === ORBIT_EIGHT ? Math.trunc((size * 78) / 100) : size) * FP;
  const p = { x: 0, y: 0, r: 0, ring: Math.trunc((ring * (kind === ORBIT_EIGHT ? 100 : OR.deepRing)) / 100), omega, dir: 1, hazard: -1, colour: 0, kind, rot: 0, speed: OR.slow };
  // The body leaves the closest orbit 3 px more than the craft's own half clear of it (a pair's two bodies are drawn at 80 %).
  const room = orbitPathClearance(p) - 3 * FP - body;
  const most = kind === ORBIT_EIGHT ? Math.trunc((room * 100) / 80) : room;
  return { r: clampInt(Math.trunc((size * FP * 36) / 100), 8 * FP, Math.max(8 * FP, most)), ring, omega, speed: OR.slow };
}

/** The course a puzzle stores: planets as [x, y, dir, hazard, colour, kind, rot], sizes from the level. */
export function raceCourseFrom(rows: readonly OrbitRev3CompactPlanet[], holes: readonly OrbitHole[], moons: readonly OrbitMoon[], fields: readonly OrbitField[], level: OrbitRaceLevel, body?: number, paced?: OrbitPaced): RaceCourse {
  return {
    planets: rows.map(([x, y, dir, hazard, colour, kind, rot], i) => ({ x, y, ...raceShape(level, i, kind, body), dir, hazard, colour, kind, rot })),
    holes: [...holes],
    moons: [...moons],
    fields: [...fields],
    ...(body === undefined ? {} : { body }),
    ...(paced ? { paced } : {}),
  };
}

/* ================================= Run ================================= */

const VIEW_ANCHOR = 440 * FP;

/** The start on a stored course. */
export function raceInit(c: RaceCourse, level: OrbitRaceLevel): OrbitRaceState {
  const p = c.planets[0]!;
  const angle = 3 * ANG_QUARTER;
  const pos = orbitPos(p, angle);
  return {
    rev: 3, tick: 0, rng: 0, cur: 0, angle, x: pos.x, y: pos.y, vx: 0, vy: 0, flying: 0, captured: 0, camY: p.y - VIEW_ANCHOR, worldW: 1000,
    releaseTick: -100, releaseX: 0, releaseY: 0, finished: 0, best: 0, checkpoint: 0, respawns: 1, respawnTick: -100, ended: 0, endedTick: 0, planets: c.planets as Planet[],
    band: 3, holes: c.holes, jumps: 0, skipped: 0, holeTick: -100, tuned: 1, warp: 0, swept: 1, worldH: 782, viewW: 450,
    xp: 1, std: 1, dust: [], moons: c.moons, fields: c.fields, dustGot: 0, slung: 0, threaded: 0, perfect: 0, boost: 0, moonIn: 0, reach: 0,
    hold: 0, big: 1, noCp: 1,
    race: { level, here: racePlanet(p, 256), charge: OR.start, depth: 256, caught: -100, launched: 0, crashes: 0, misses: 0, skips: 0, why: 0, lostAt: -100, ...(c.body === undefined ? {} : { body: c.body }), ...(c.paced ? { paced: c.paced } : {}) },
  } as OrbitRaceState;
}

/** Planet `i` as it is flown now: the one being circled at its caught size, the rest as dealt (every older stamp: as dealt). */
export function orbitShown(s: Pick<OrbitRev3State, "planets" | "cur" | "flying"> & { race?: OrbitRaceFields }, i: number): Planet {
  return s.race && i === s.cur && s.flying === 0 ? s.race.here : s.planets[i]!;
}

/** The rocket caught by planet `i` at (x, y): the orbit the arrival gives it. */
function caughtBy(s: OrbitRaceState, i: number, angle: number, depth: number): void {
  s.race.here = racePlanet(s.planets[i]!, depth);
  s.cur = i;
  s.angle = angle;
  s.vx = 0;
  s.vy = 0;
  s.flying = 0;
  s.boost = 0;
  s.moonIn = 0;
  s.race.charge = OR.start;
  s.race.depth = depth;
  s.race.caught = s.tick;
}
/** A catch ahead of the furthest planet moves the race on, and the checkpoint with it at a sector's edge. */
function reached(s: OrbitRaceState, i: number): void {
  if (i > s.best) {
    s.best = i;
    s.reach = 0;
    s.checkpoint = Math.trunc(i / raceNumbers(s.race).sector) * raceNumbers(s.race).sector;
  }
  s.captured += 1;
}
/** How far towards the next planet a flight from the furthest one has got, in sixteenths. */
function reaching(s: OrbitRaceState, x: number, y: number): void {
  if (s.cur !== s.best || s.cur >= ORBIT_TOTAL) return;
  const a = s.planets[s.cur]!, b = s.planets[s.cur + 1]!;
  const dx = b.x - a.x, dy = b.y - a.y;
  const part = clampInt(Math.trunc((((x - a.x) * dx + (y - a.y) * dy) * 16) / (dx * dx + dy * dy)), 0, 15);
  if (part > (s.reach ?? 0)) s.reach = part;
}
/** Back to the last sector's planet, held there for a moment. */
function recover(s: OrbitRaceState, why: number): void {
  if (why === 1) s.race.crashes += 1;
  else s.race.misses += 1;
  s.race.why = why;
  s.race.lostAt = s.tick;
  s.lostTick = why === 2 ? s.tick : -100;
  s.respawnTick = s.tick;
  s.autoRespawns = (s.autoRespawns ?? 0) + 1;
  const angle = 3 * ANG_QUARTER;
  caughtBy(s, s.checkpoint, angle, 256);
  s.race.caught = -100;
  s.hold = raceNumbers(s.race).recover;
  // orbitRev 22: the engine is still warm.
  if (s.race.paced) s.race.charge = raceCfg(s.race).light ?? 0;
  const pos = orbitPos(s.race.here, angle);
  s.x = pos.x;
  s.y = pos.y;
  s.camY = s.planets[s.cur]!.y - VIEW_ANCHOR;
}

/** Whether the rest of this flight (at most `left` more ticks) passes anything that could catch it or sling it on. */
function reachesAnything(s: OrbitRaceState, left: number): boolean {
  const vlen = isqrt(s.vx * s.vx + s.vy * s.vy) + 1;
  const near = (cx: number, cy: number, r: number): boolean => {
    const wx = cx - s.x, wy = cy - s.y;
    if (wx * wx + wy * wy <= r * r) return true;
    const dot = wx * s.vx + wy * s.vy;
    if (dot <= 0) return false;
    if (dot >= left * (s.vx * s.vx + s.vy * s.vy)) return near2(cx, cy, s.x + left * s.vx, s.y + left * s.vy, r);
    return Math.abs(wx * s.vy - wy * s.vx) <= r * vlen;
  };
  const pad = 4 * FP;
  return (
    s.planets.some((p, j) => j !== s.cur && near(p.x, p.y, orbitExtent(p) + pad)) ||
    (s.holes ?? []).some((h) => h.to > s.cur && near(h.x, h.y, OR.hole + BODY + pad)) ||
    (!s.boost && (s.moons ?? []).some((m) => near(m.x, m.y, raceAssist(s.race) + pad)))
  );
}

/** One tick of a flight, with the belts as they stand at `tick`. */
function fly(s: OrbitRaceState, tick: number): void {
  const course: RaceCourse = { planets: s.planets, holes: s.holes!, moons: s.moons as OrbitMoon[], fields: s.fields as OrbitField[], ...(s.race.body === undefined ? {} : { body: s.race.body }), ...(s.race.paced ? { paced: s.race.paced } : {}) };
  const o = raceNumbers(s.race);
  const met = sweep(course, s.cur, s.x, s.y, s.x + s.vx, s.y + s.vy, tick);
  reaching(s, met.x, met.y);
  if (met.hit === "planet") {
    const p = s.planets[met.at]!;
    const depth = raceDepth(p, met.x, met.y, s.vx, s.vy);
    if (met.at > s.best) s.race.skips += Math.max(0, met.at - s.cur - 1);
    reached(s, met.at);
    caughtBy(s, met.at, phaseAt(p, met.x, met.y), depth);
    const pos = settled(s.race.here, p.ring, s.angle, 0);
    s.x = pos.x;
    s.y = pos.y;
    if (met.at === ORBIT_TOTAL) {
      s.finished = 1;
      s.ended = 1;
      s.endedTick = s.tick;
    }
  } else if (met.hit === "hole") {
    const h = s.holes![met.at]!;
    s.jumps = (s.jumps ?? 0) + 1;
    s.skipped = (s.skipped ?? 0) + Math.max(0, h.to - s.cur - 1);
    s.holeTick = s.tick;
    reached(s, h.to);
    caughtBy(s, h.to, 3 * ANG_QUARTER, 256);
    s.race.caught = -100;
    s.warp = OR.warp;
    const pos = warpPos(s.race.here, s.angle, OR.warp);
    s.x = pos.x;
    s.y = pos.y;
  } else if (met.hit === "crash") {
    recover(s, 1);
  } else {
    s.x += s.vx;
    s.y += s.vy;
    const ring = moonRing(course, s.x, s.y);
    const was = s.moonIn ?? 0;
    if (was && ring !== was - 1 && !s.boost) {
      s.boost = 1;
      s.slung = (s.slung ?? 0) | (1 << (was - 1));
      const v = slung(s, o);
      s.vx = v.vx;
      s.vy = v.vy;
    }
    s.moonIn = ring + 1;
    if (s.flying >= o.flight || (s.flying >= o.lostAfter && !s.moonIn && !reachesAnything(s, o.flight - s.flying))) recover(s, 2);
    else s.flying += 1;
  }
}

export function raceStep(state: OrbitRaceState, input: ArcadeInputEvent | null): OrbitRaceState {
  if (state.ended) return state;
  const s: OrbitRaceState = { ...state, tick: state.tick + 1, race: { ...state.race } };
  const cfg = raceCfg(s.race);
  let tap = input !== null && input.k === ORBIT_INPUT_TAP;
  if ((s.hold ?? 0) > 0) {
    // orbitRev 22: a tap in the hold's last moments goes as it ends (before it, and earlier in the hold, a tap is lost).
    if (tap && s.race.paced && s.hold! <= ORBIT_KEEP_TICKS) s.race.kept = 1;
    s.hold = s.hold! - 1;
    tap = false;
  } else if (s.race.kept) {
    s.race.kept = 0;
    // Never into the crossing between a pair: that is a crash nobody chose the moment of.
    tap = tap || !innerLobe(s.race.here, s.angle);
  }
  // orbitRev 22: no launch before the engine has lit.
  if (tap && s.flying === 0 && !raceLit(s.race)) tap = false;
  const here = s.race.here;
  if ((s.warp ?? 0) > 0) {
    // Out of a black hole: flying in to the orbit. A tap waits for it.
    s.warp = s.warp! - 1;
    s.angle = (s.angle + here.dir * phaseRate(here, s.angle)) & 65535;
    const pos = warpPos(here, s.angle, s.warp);
    s.x = pos.x;
    s.y = pos.y;
  } else if (s.flying === 0) {
    if (tap && innerLobe(here, s.angle)) {
      // Launched at the crossing between a pair of planets: straight into one.
      recover(s, 1);
      return over(s);
    }
    if (tap) {
      const v = raceVel(here, s.angle, s.race.charge, raceNumbers(s.race));
      s.vx = v.vx;
      s.vy = v.vy;
      s.flying = 1;
      s.boost = 0;
      s.moonIn = 0;
      s.race.launched = s.race.charge;
      s.releaseTick = s.tick;
      s.releaseX = s.x;
      s.releaseY = s.y;
    } else {
      if (!(s.hold ?? 0)) s.race.charge = Math.min(OR.full, s.race.charge + raceGain(cfg, s.race.depth));
      s.angle = (s.angle + here.dir * phaseRate(here, s.angle)) & 65535;
      const pos = settled(here, s.planets[s.cur]!.ring, s.angle, s.tick - s.race.caught);
      s.x = pos.x;
      s.y = pos.y;
    }
  }
  if (s.flying > 0) fly(s, s.tick);
  return over(s);
}
function over(s: OrbitRaceState): OrbitRaceState {
  s.camY += Math.trunc((s.planets[s.cur]!.y - VIEW_ANCHOR - s.camY) / 10);
  if (!s.ended && s.tick >= OR.runTicks) {
    // A flight already in the air at the buzzer is flown out: it can still reach a planet, or the sun at the full time.
    for (let n = 1; n <= raceNumbers(s.race).flight && s.flying > 0; n++) fly(s, s.tick + n);
    s.ended = 1;
    s.endedTick = s.tick;
  }
  return s;
}
function warpPos(p: Planet, angle: number, left: number): { x: number; y: number } {
  const o = pathOffset(p, angle);
  const len = Math.max(1, isqrt(o.u * o.u + o.v * o.v));
  const out = Math.trunc((OR.warpOut * left * left) / (OR.warp * OR.warp));
  return { x: p.x + o.u + Math.trunc((o.u * out) / len), y: p.y + o.v + Math.trunc((o.v * out) / len) };
}

/* ================================ Score ================================ */

/** The whole course in sixteenths of a planet. */
export const ORBIT_RACE_OF = ORBIT_TOTAL * 16;
export const ORBIT_RACE_STD_SPEC: StdSpec = {
  field: "orbitRev",
  rev: ORBIT_REV_RACE,
  parts: [
    { key: "core", label: "Course", max: 150, how: "how far you get towards the sun, all of it for reaching it" },
    { key: "pace", label: "Speed", max: 50, how: "the sooner you reach the sun, the more" },
  ],
};
/** orbitRev 21 (the bigger craft): the same parts and line. */
export const ORBIT_CRAFT_STD_SPEC: StdSpec = { ...ORBIT_RACE_STD_SPEC, rev: ORBIT_REV_CRAFT };
export const ORBIT_PACED_STD_SPEC: StdSpec = { ...ORBIT_RACE_STD_SPEC, rev: ORBIT_REV_PACED };
export const ORBIT_V20_BAND_CURVE = bandCurve([0, ORBIT_TOTAL], [0, 150]);
/** The furthest point reached, in sixteenths of a planet: under the whole course until the sun. */
export function raceUnits(s: Pick<OrbitRev3State, "finished" | "best" | "reach">): number {
  return s.finished ? ORBIT_RACE_OF : Math.min(ORBIT_RACE_OF - 1, s.best * 16 + clampInt(s.reach ?? 0, 0, 15));
}
export function raceBreakdown(s: OrbitRaceState): StdBreakdown {
  return {
    core: stdLine(150, raceUnits(s), ORBIT_RACE_OF),
    features: { pace: s.finished ? stdSpeedInt(50, s.endedTick, raceCfg(s.race).target, OR.runTicks) : 0 },
    penalty: 0,
  };
}
