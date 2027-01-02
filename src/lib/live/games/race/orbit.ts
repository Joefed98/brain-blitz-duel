/** Orbit (orbitRev 21): planet to planet to the sun. Its course is dealt from a bank, so the ticket carries the whole of it (below). */
import { inputRange } from "@/lib/arcade/engine";
import { ORBIT_INPUT_TAP, ORBIT_REV_CRAFT } from "@/lib/arcade/orbit";
import { OR, ORBIT_CRAFT_BODY, ORBIT_RACE_OF, orbitRaceLevelOf, raceCourseFrom, raceInit, raceStep, raceUnits, type OrbitRaceState } from "@/lib/arcade/orbitRace";
import { bandStep } from "@/lib/arcade/scoreBands";
import type { OrbitExtrasRow, OrbitHoleRow, OrbitRev3CompactPlanet } from "@/lib/arcade/orbitRev3";
import type { RaceSolo } from "./solo";

/** One sixteenth of a planet; within it, whoever has wound up the longer is the nearer to going. */
const UNIT = 1_000;

export const orbitLive: RaceSolo<OrbitRaceState> = {
  id: "orbitlive",
  rev: 1,
  type: "orbit",
  runTicks: OR.runTicks,
  go: 0,
  inputRanges: [inputRange(ORBIT_INPUT_TAP)],
  late: "latest",
  deal: (p) => {
    if (p.type !== "orbit" || p.orbitRev !== ORBIT_REV_CRAFT || !p.planets || !p.holes || !p.extras) return null;
    const deal = packOrbit({ planets: p.planets, holes: p.holes, extras: p.extras });
    return deal && { seed: p.seed, deal };
  },
  course: (seed, level, deal) => {
    // What orbitRev3Game and orbitStartForPuzzle do with a race, without the older Orbits they would bring into the live server.
    const { planets, holes, extras } = unpackOrbit(deal);
    const gaps = holes.map(([from, to, x, y]) => ({ from, to, x, y }));
    const moons = extras.m.map(([x, y]) => ({ x, y }));
    const fields = extras.f.map(([ax, ay, bx, by, ...r]) => ({ ax: ax!, ay: ay!, bx: bx!, by: by!, rocks: Array.from({ length: r.length / 3 }, (_, i) => ({ x: r[i * 3]!, y: r[i * 3 + 1]!, r: r[i * 3 + 2]! })) }));
    const lv = orbitRaceLevelOf(level);
    const start = raceInit(raceCourseFrom(planets, gaps, moons, fields, lv, ORBIT_CRAFT_BODY), lv);
    return {
      init: () => start,
      step: bandStep(raceStep),
      over: (s) => s.ended !== 0,
      home: (s) => s.finished > 0,
      length: ORBIT_RACE_OF * UNIT,
      far: (s) => raceUnits(s) * UNIT + (s.flying ? UNIT - 1 : Math.trunc((s.race.charge * (UNIT - 2)) / OR.full)),
      pace: () => UNIT,
      letGo: () => null,
      shared: ["planets", "holes", "moons", "fields", "dust"],
    };
  },
};

/**
 * Orbit's dealt course in the 64 whole numbers a live ticket carries (crowd/protocol.ts). The course comes from a bank only the
 * main app has, so the ticket has to say all of it: every figure goes in the fewest values it can take, one long number
 * in all, cut into parts of up to a thousand million either side of nought.
 *
 * Whole or nothing: `packOrbit` unpacks what it made and gives null unless it is the same course, so a course outside these limits
 * is simply not raced live. live-race-check packs all 128.
 */
export interface OrbitCourseRows {
  planets: OrbitRev3CompactPlanet[];
  holes: OrbitHoleRow[];
  extras: OrbitExtrasRow;
}

const PX = 256;
const BASE = 2_000_000_001n;
const HALF = 1_000_000_000n;
const MOST = 64;

/** A figure's turn in the number: writing puts it in, reading takes it out. Both walk the course through `walk`. */
interface Turn {
  /** `value` is `low` plus `step` times one of `of` values. */
  (value: number, low: number, of: number, step?: number): number;
}

/** The whole course in one order. Writing, `from` has it; reading, it is filled in as it goes. */
function walk(turn: Turn, from: OrbitCourseRows | null): OrbitCourseRows {
  const planets: number[][] = [];
  const n = turn(from?.planets.length ?? 0, 1, 64);
  for (let i = 0; i < n; i++) {
    const p = from?.planets[i] as readonly number[] | undefined;
    const [lx, ly] = planets[i - 1] ?? [0, 0];
    const x = i ? turn(p?.[0] ?? 0, lx! - 300 * PX, 601, PX) : turn(p?.[0] ?? 0, 0, 1_001, PX);
    const y = i ? turn(p?.[1] ?? 0, ly! - 340 * PX, 256, PX) : turn(p?.[1] ?? 0, 0, 1);
    const dir = turn(p?.[2] ?? 0, -1, 2, 2);
    const belt = turn(p && p[3] !== -1 ? 1 : 0, 0, 2) ? turn(p?.[3] ?? 0, 0, 64, 1_024) : -1;
    const shaped = turn(p && (p[5] || p[6]) ? 1 : 0, 0, 2);
    planets.push([x, y, dir, belt, i % 4, shaped ? turn(p?.[5] ?? 0, 0, 3) : 0, shaped ? turn(p?.[6] ?? 0, 0, 16, 4_096) : 0]);
  }
  const holes: number[][] = [];
  for (let i = 0, count = turn(from?.holes.length ?? 0, 0, 4); i < count; i++) {
    const h = from?.holes[i] as readonly number[] | undefined;
    const at = turn(h?.[0] ?? 0, 0, n);
    holes.push([at, at + turn((h?.[1] ?? 0) - at, 1, 8), turn(h?.[2] ?? 0, 0, 1_024, PX), turn(h?.[3] ?? 0, planets[at]![1]! - 200 * PX, 401, PX)]);
  }
  const m: number[][] = [];
  for (let i = 0, count = turn(from?.extras.m.length ?? 0, 0, 8); i < count; i++) {
    const e = from?.extras.m[i];
    m.push([turn(e?.[0] ?? 0, 0, 1_024, PX), turn(e?.[1] ?? 0, -7_999 * PX, 8_000, PX)]);
  }
  const f: number[][] = [];
  for (let i = 0, count = turn(from?.extras.f.length ?? 0, 0, 8); i < count; i++) {
    const e = from?.extras.f[i];
    const ax = turn(e?.[0] ?? 0, 0, 262_144);
    const ay = turn(e?.[1] ?? 0, -2_097_151, 2_097_152);
    const row = [ax, ay, turn(e?.[2] ?? 0, ax, 12_801, 2), turn(e?.[3] ?? 0, ay - 25_600, 25_601, 2)];
    const rocks = turn(e ? (e.length - 4) / 3 : 0, 0, 7);
    // The rocks stand in line with the gate, a few pixels apart.
    const [left, top] = [Math.floor(ax / PX) * PX, Math.floor(ay / PX) * PX];
    for (let k = 0; k < rocks; k++) row.push(turn(e?.[4 + k * 3] ?? 0, left - 160 * PX, 481, PX), turn(e?.[5 + k * 3] ?? 0, top - 160 * PX, 321, PX), turn(e?.[6 + k * 3] ?? 0, 1_280, 12, PX));
    f.push(row);
  }
  return { planets, holes, extras: { d: [], m, f } } as unknown as OrbitCourseRows;
}

export function unpackOrbit(deal: readonly number[]): OrbitCourseRows {
  let all = 0n;
  for (let i = deal.length - 1; i >= 0; i--) all = all * BASE + BigInt(deal[i]!) + HALF;
  return walk((_, low, of, step = 1) => {
    const at = Number(all % BigInt(of));
    all /= BigInt(of);
    return low + at * step;
  }, null);
}

/** The course as a ticket's numbers, or null for one they can't say. */
export function packOrbit(course: OrbitCourseRows): number[] | null {
  const turns: [bigint, bigint][] = [];
  let fits = true;
  walk((value, low, of, step = 1) => {
    const at = (value - low) / step;
    if (!Number.isInteger(at) || at < 0 || at >= of) fits = false;
    else turns.push([BigInt(at), BigInt(of)]);
    return value;
  }, course);
  if (!fits) return null;
  // The last figure in is the first out, so they go in backwards.
  let all = 0n;
  for (let i = turns.length - 1; i >= 0; i--) all = all * turns[i]![1] + turns[i]![0];
  const deal: number[] = [];
  for (; all > 0n; all /= BASE) deal.push(Number((all % BASE) - HALF));
  const { planets, holes, extras } = course;
  return deal.length <= MOST && JSON.stringify(unpackOrbit(deal)) === JSON.stringify({ planets, holes, extras: { d: extras.d, m: extras.m, f: extras.f } }) ? deal : null;
}
