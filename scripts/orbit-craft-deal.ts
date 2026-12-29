/**
 * Builds Orbit's courses on orbitRev 21 (the bigger craft, 24 Dec 2026; docs/arcade-standard/orbit.md "orbitRev 21"):
 * src/lib/duel/orbitCraftBank.server.ts. They are orbitRev 20's own dealt courses: every planet, belt and black hole where
 * it was, with the asteroids and the slingshot moons moved straight out from the line they flank by as much as the craft's
 * half has grown (an asteroid with an orbit in the way there stays put and is that much smaller), so the way through is as
 * wide as before. Each is proved again: a thumb-paced run (orbit-race-oracle.ts)
 * reaches the sun for exactly 200 through the server's grade, no crash, no missed flight, ORBIT_RACE_SPARE ticks or more
 * inside the target, and no more than ORBIT_CRAFT_SLOWER later than the best run on the orbitRev 20 course (one course of the
 * 128, expert 25, has none that near and keeps its quickest).
 *
 *   bun scripts/orbit-craft-deal.ts --level=normal --part=1/2 --out=<file>     prove part of a level
 *   bun scripts/orbit-craft-deal.ts --level=hard --only=2,21 --out=<file>      prove these courses alone
 *   bun scripts/orbit-craft-deal.ts --from=<dir> [--check]                     join <dir>/<level>-<k>.json, or compare
 *   bun scripts/orbit-craft-deal.ts --size=36                                  how a craft of that size fits the dealt courses
 */
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { gunzipSync, gzipSync } from "node:zlib";
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import { FP, orbitBeltRadius, orbitCheckpoint, orbitExtent, orbitPos, ORBIT_CHECKPOINT_INTERVAL, ORBIT_REV_CRAFT, ORBIT_TOTAL } from "../src/lib/arcade/orbit";
import { OR, ORBIT_CRAFT_BODY, ORBIT_RACE_LEVELS, raceBody, raceCourseFrom, raceGrow, raceInit, raceBelted, racePlanet, raceVel, type OrbitRaceLevel, type OrbitRaceState, type RaceCourse } from "../src/lib/arcade/orbitRace";
import { decodeOrbitExtras, decodeOrbitHoles, encodeOrbitExtras, orbitRev3Game, orbitStartForPuzzle, type OrbitExtrasRow, type OrbitRock } from "../src/lib/arcade/orbitRev3";
import { encodeOrbitRun } from "../src/lib/duel/orbit";
import { ORBIT_RACE_BANK, type OrbitRaceRow } from "../src/lib/duel/orbitRaceBank.server";
import type { OrbitPuzzleData, PuzzleData } from "../src/lib/duel/types";
import { ACTION_LEVELS, asPhone, graded, type ActionLevel } from "./action-gameplay-lib";
import { raceWindow } from "./orbit-race-course";
import { orbitRaceWitness, ORBIT_RACE_SPARE } from "./orbit-race-deal";
import { racePlan, tapAt } from "./orbit-race-oracle";

export const ORBIT_CRAFT_BANK_FILE = "src/lib/duel/orbitCraftBank.server.ts";
/** The proved taps of every course, in the bank's order. */
export const ORBIT_CRAFT_WITNESS = "scripts/fixtures/orbit-craft-witness.json.gz";
/** Ticks the best planned run may be slower than orbitRev 20's on the same course. */
export const ORBIT_CRAFT_SLOWER = 90;

const far = (a: { x: number; y: number }, b: { x: number; y: number }): number => Math.hypot(a.x - b.x, a.y - b.y);
export const courseOfRow = (row: OrbitRaceRow, level: OrbitRaceLevel, body?: number): RaceCourse => {
  const x = decodeOrbitExtras(row.x);
  return raceCourseFrom(row.p, decodeOrbitHoles(row.h), x.moons, x.fields, level, body);
};

/** The line a moon was set 31 px beside (orbit-race-course.ts): the launch that passes a planet, before that moon was there. */
export function moonLine(c: RaceCourse, k: number): { nx: number; ny: number; off: number; ux: number; uy: number } {
  const m = c.moons[k]!, bare: RaceCourse = { ...c, holes: [], moons: c.moons.slice(0, k) };
  let best = { nx: 0, ny: 0, off: 1e9, ux: 0, uy: 0 };
  for (let h = 0; h + 2 <= ORBIT_TOTAL; h++) {
    if (far(c.planets[h]!, m) > 420 * FP) continue;
    const w = raceWindow(bare, h, h + 2, 128, OR.full, OR.flight);
    if (!w.len) continue;
    const here = racePlanet(c.planets[h]!, 128), at = orbitPos(here, w.angle), v = raceVel(here, w.angle, 0), len = Math.hypot(v.vx, v.vy);
    const off = ((m.x - at.x) * -v.vy + (m.y - at.y) * v.vx) / len, along = ((m.x - at.x) * v.vx + (m.y - at.y) * v.vy) / len / FP;
    if (along < 80 || along > 180 || Math.abs(Math.abs(off) / FP - 31) >= Math.abs(Math.abs(best.off) - 31)) continue;
    best = { nx: (-v.vy / len) * Math.sign(off), ny: (v.vx / len) * Math.sign(off), off: Math.abs(off) / FP, ux: v.vx / len, uy: v.vy / len };
  }
  return best;
}
/**
 * How a course's asteroids and moons make room for the bigger craft: moved out by its growth and this many px more (a launch
 * that crosses a gate at a slant needs a little more than one straight through), or "trim": every asteroid stays put and is
 * that much smaller, so each is touched exactly where it was; or "moon±n": the
 * moons that many px along their line as well (a slingshot met a tick later can leave a belt in the way further on). A course
 * takes the first that proves.
 */
export type CraftRoom = number | "trim" | `moon${number}`;
export const CRAFT_ROOMS: readonly CraftRoom[] = [0, 1, 2, 3, 4, "trim", "moon4", "moon-4", "moon8", "moon-8", "moon12", "moon-12", "moon16", "moon-16", "moon20", "moon-20"];
/** orbitRev 20's course `row` for a craft of half `body`: its asteroids and moons moved out. Null when one can't be. */
export function grownCourse(row: OrbitRaceRow, level: OrbitRaceLevel, body: number, room: CraftRoom = 0): { course: RaceCourse; smaller: number } | null {
  const old = courseOfRow(row, level), grown = raceGrow({ body }), more = grown + (typeof room === "number" ? room * FP : 0), slide = typeof room === "string" && room !== "trim" ? Number(room.slice(4)) : 0;
  const clear = (x: number, y: number, r: number): boolean => old.planets.every((p) => far(p, { x, y }) >= orbitExtent(p) + r) && old.holes.every((h) => far(h, { x, y }) >= r + OR.hole);
  let smaller = 0;
  const fields = [];
  for (const f of old.fields) {
    const dx = f.bx - f.ax, dy = f.by - f.ay, len = Math.hypot(dx, dy), mx = (f.ax + f.bx) / 2, my = (f.ay + f.by) / 2;
    const rocks: OrbitRock[] = [];
    for (const side of [-1, 1]) {
      const row1 = f.rocks.filter((k) => Math.sign((k.x - mx) * dx + (k.y - my) * dy) === side).sort((a, b) => far(a, { x: mx, y: my }) - far(b, { x: mx, y: my }));
      for (const k of row1) {
        const x = k.x + Math.trunc((side * dx * more) / len), y = k.y + Math.trunc((side * dy * more) / len);
        // One with an orbit in the way stays where it was, smaller by as much, so it is touched exactly where it was.
        if (room !== "trim" && clear(x, y, k.r + raceBody({ body }))) rocks.push({ x: x - (x % FP), y: y - (y % FP), r: k.r });
        else {
          smaller++;
          rocks.push({ ...k, r: k.r - grown });
        }
      }
    }
    const gx = Math.trunc((dx * more) / len), gy = Math.trunc((dy * more) / len);
    fields.push({ ax: f.ax - gx, ay: f.ay - gy, bx: f.bx + gx, by: f.by + gy, rocks });
  }
  const moons = [];
  for (let k = 0; k < old.moons.length; k++) {
    const m = old.moons[k]!, line = moonLine(old, k);
    if (Math.abs(line.off - 31) > 1.5) return null;
    // Straight out; along the line a little when an orbit is in the way there.
    const spot = [slide, 0, 4, -4, 8, -8, 12, -12, 16, -16, 20, -20, 25, -25, 30, -30].map((s) => ({ x: Math.trunc(m.x + line.nx * more + line.ux * s * FP), y: Math.trunc(m.y + line.ny * more + line.uy * s * FP) }))
      .find((q) => clear(q.x, q.y, OR.moon + raceBody({ body })) && fields.every((f) => f.rocks.every((r) => far(r, q) >= OR.moon + raceBody({ body }) + r.r)));
    if (!spot) return null;
    moons.push({ x: spot.x - (spot.x % FP), y: spot.y - (spot.y % FP) });
  }
  return { course: { planets: raceCourseFrom(row.p, [], [], [], level, body).planets, holes: old.holes, moons, fields, body }, smaller };
}
/** The least room (px) a circling craft of half `body` keeps from a neighbour's belt. */
export const beltRoom = (c: RaceCourse, body: number): number =>
  Math.min(...c.planets.flatMap((p, i) => (p.hazard < 0 ? [] : c.planets.flatMap((q, j) => (i === j ? [] : [(far(p, q) - orbitBeltRadius(raceBelted(p, { body })) - orbitExtent(q) - body) / FP - 2])))), 99);

export const craftRow = (n: number, level: ActionLevel, x: OrbitExtrasRow): OrbitRaceRow => ({ p: ORBIT_RACE_BANK[level][n]!.p, h: ORBIT_RACE_BANK[level][n]!.h, x });
export const orbitCraftPuzzle = (row: OrbitRaceRow, level: ActionLevel, seed = 1): OrbitPuzzleData =>
  ({ type: "orbit", seed, orbitRev: ORBIT_REV_CRAFT, planets: row.p, holes: row.h, extras: row.x, ...(level === "normal" ? {} : { level }) }) as OrbitPuzzleData;
/** A log as the phone sends it, and the server's grade of it. */
export function orbitCraftProof(puzzle: OrbitPuzzleData, events: readonly ArcadeInputEvent[]) {
  const game = { ...orbitRev3Game, init: orbitStartForPuzzle(puzzle)! };
  const { raw, state } = asPhone({ game, checkpoint: orbitCheckpoint as never, interval: ORBIT_CHECKPOINT_INTERVAL, encode: encodeOrbitRun as never }, puzzle.seed, events);
  return { raw, state: state as OrbitRaceState, ...graded(puzzle as PuzzleData, raw) };
}
export const orbitCraftWitness = (): Record<ActionLevel, number[][]> => JSON.parse(gunzipSync(readFileSync(ORBIT_CRAFT_WITNESS)).toString());

interface Proved {
  n: number;
  x: OrbitExtrasRow;
  taps: number[];
  end: number;
}
const source = (bank: Record<ActionLevel, OrbitExtrasRow[]>): string => `/**
 * Orbit's courses on orbitRev 21 (the bigger craft, 24 Dec 2026; built by \`bun scripts/orbit-craft-deal.ts\`, do not edit):
 * orbitRev 20's own (orbitRaceBank.server.ts), planet for planet, with these asteroids and moons instead, each proved again
 * to reach exactly 200 through the server's grade.
 */
import type { OrbitExtrasRow } from "@/lib/arcade/orbitRev3";
import { ORBIT_RACE_BANK, type OrbitRaceRow } from "./orbitRaceBank.server";

export const ORBIT_CRAFT_EXTRAS: Readonly<Record<"easy" | "normal" | "hard" | "expert", readonly OrbitExtrasRow[]>> = {
${ACTION_LEVELS.map((l) => `  ${l}: [\n${bank[l].map((r) => `    ${JSON.stringify(r)},`).join("\n")}\n  ],`).join("\n")}
};

/** The course a room deals at a level: the one orbitRev 20 picks for the seed, with orbitRev 21's asteroids and moons. */
export function orbitCraftCourseForSeed(roomSeed: number, level: "easy" | "normal" | "hard" | "expert"): OrbitRaceRow {
  const n = (roomSeed >>> 0) % ORBIT_CRAFT_EXTRAS[level].length;
  const row = ORBIT_RACE_BANK[level][n]!;
  return { p: row.p, h: row.h, x: ORBIT_CRAFT_EXTRAS[level][n]! };
}
`;

if (import.meta.main) {
  const arg = (k: string) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3);
  const level = arg("level") as ActionLevel | undefined;
  if (arg("size"))
    for (const size of arg("size")!.split(",").map(Number))
      for (const l of ACTION_LEVELS) {
        const body = (size * FP) / 2, rows = ORBIT_RACE_BANK[l];
        const grown = rows.map((r) => grownCourse(r, l, body)), planet = (b?: number) => rows.flatMap((r) => courseOfRow(r, l, b).planets.slice(0, -1).map((p) => p.r / FP));
        const mean = (list: number[]) => list.reduce((a, b) => a + b, 0) / list.length;
        console.log(`${size} px, ${l}: ${grown.filter(Boolean).length} of ${rows.length} courses fit; ${grown.reduce((a, g) => a + (g?.smaller ?? 0), 0)} asteroids smaller of ${rows.reduce((a, r) => a + decodeOrbitExtras(r.x).fields.reduce((b, f) => b + f.rocks.length, 0), 0)}; planets ${mean(planet()).toFixed(1)} -> ${mean(planet(body)).toFixed(1)} px; least room to a neighbour's belt ${Math.min(...rows.map((r) => beltRoom(courseOfRow(r, l), body))).toFixed(1)} px`);
      }
  else if (level) {
    const [k, of] = (arg("part") ?? "1/1").split("/").map(Number) as [number, number];
    const rooms = arg("rooms")?.split(",").map((r) => (Number.isNaN(Number(r)) ? r : Number(r))) as CraftRoom[] | undefined, only = arg("only")?.split(",").map(Number), out: Proved[] = [], old = orbitRaceWitness()[level];
    ORBIT_RACE_BANK[level].forEach((row, n) => {
      if (only ? !only.includes(n) : n % of !== k - 1) return;
      const before = racePlan(raceInit(courseOfRow(row, level), level))!.state.endedTick;
      let slower: Proved | null = null;
      for (const room of rooms ?? CRAFT_ROOMS) {
        const g = grownCourse(row, level, ORBIT_CRAFT_BODY, room), plan = g && racePlan(raceInit(g.course, level));
        if (!plan) {
          console.log(`${level} ${n}: room ${room}: ${g ? "no plan" : "doesn't fit"}`);
          continue;
        }
        const x = encodeOrbitExtras({ dust: [], moons: g.course.moons, fields: g.course.fields });
        const p = orbitCraftProof(orbitCraftPuzzle(craftRow(n, level, x), level), plan.events);
        const good = p.score === 200 && !p.flagged && !p.state.race.crashes && !p.state.race.misses && p.state.endedTick <= ORBIT_RACE_LEVELS[level].target - ORBIT_RACE_SPARE, near = p.state.endedTick <= before + ORBIT_CRAFT_SLOWER;
        console.log(`${level} ${n}: room ${room}: ${!good ? "NOT PROVED" : near ? "proved" : "slower"} ${p.score} at ${p.state.endedTick} (orbitRev 20 ${before}; ${old[n]!.length} -> ${plan.taps.length} taps; least asteroid ${(Math.min(...g.course.fields.flatMap((f) => f.rocks.map((r) => r.r))) / FP).toFixed(1)} px)`);
        if (!good) continue;
        if (!near) {
          if (!slower || slower.end > p.state.endedTick) slower = { n, x, taps: plan.taps, end: p.state.endedTick };
          continue;
        }
        out.push({ n, x, taps: plan.taps, end: p.state.endedTick });
        return;
      }
      if (slower) {
        out.push(slower);
        console.log(`${level} ${n}: proved ${slower.end}, slower than orbitRev 20's ${before} and still ${ORBIT_RACE_LEVELS[level].target - slower.end} ticks inside the target`);
      }
    });
    writeFileSync(arg("out")!, JSON.stringify(out));
  } else {
    const from = arg("from")!, got = (l: ActionLevel) => readdirSync(from).filter((f) => f.startsWith(`${l}-`) && f.endsWith(".json")).flatMap((f) => JSON.parse(readFileSync(`${from}/${f}`, "utf8")) as Proved[]).sort((a, b) => a.n - b.n);
    const all = Object.fromEntries(ACTION_LEVELS.map((l) => [l, got(l)])) as Record<ActionLevel, Proved[]>;
    for (const l of ACTION_LEVELS) if (all[l].length !== ORBIT_RACE_BANK[l].length) throw new Error(`${l}: ${all[l].length} of ${ORBIT_RACE_BANK[l].length} courses proved`);
    // The join is the last word: every course in it is graded again on the sim as it now stands.
    for (const l of ACTION_LEVELS)
      for (const r of all[l]) {
        const p = orbitCraftProof(orbitCraftPuzzle(craftRow(r.n, l, r.x), l), r.taps.map(tapAt));
        if (p.score !== 200 || p.flagged || p.state.race.crashes || p.state.race.misses) throw new Error(`${l} ${r.n}: ${p.score} on the server`);
      }
    const text = source(Object.fromEntries(ACTION_LEVELS.map((l) => [l, all[l].map((r) => r.x)])) as never);
    if (process.argv.includes("--check")) {
      const same = existsSync(ORBIT_CRAFT_BANK_FILE) && readFileSync(ORBIT_CRAFT_BANK_FILE, "utf8") === text;
      console.log(`${same ? "PASS" : "FAIL"} ${ORBIT_CRAFT_BANK_FILE} ${same ? "matches" : "differs from"} a fresh build`);
      if (!same) process.exitCode = 1;
    } else {
      writeFileSync(ORBIT_CRAFT_BANK_FILE, text);
      writeFileSync(ORBIT_CRAFT_WITNESS, gzipSync(JSON.stringify(Object.fromEntries(ACTION_LEVELS.map((l) => [l, all[l].map((r) => r.taps)]))), { level: 9 }));
    }
  }
}
