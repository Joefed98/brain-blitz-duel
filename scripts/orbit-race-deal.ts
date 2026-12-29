/**
 * Builds Orbit's proved bank on orbitRev 20 (the race to the sun, 22 Dec 2026): src/lib/duel/orbitRaceBank.server.ts.
 * Each course has everything its level promises (orbit-race-course.ts) and a thumb-paced run (orbit-race-oracle.ts) that
 * reaches the sun with ORBIT_RACE_SPARE ticks or more inside the target, no crash and no missed flight, for exactly 200
 * through the server's grade.
 *
 *   bun scripts/orbit-race-deal.ts --level=normal --out=<dir>/normal.json    one level
 *   bun scripts/orbit-race-deal.ts --from=<dir> [--check]                    join them, or compare with the stored bank
 *   bun scripts/orbit-race-deal.ts --taps=normal --from=<dir>                 that level's planned taps, to <dir>/normal.taps.json
 *   bun scripts/orbit-race-deal.ts --witness --from=<dir>                     join those into ORBIT_RACE_WITNESS (orbit-race-check replays them)
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { gunzipSync, gzipSync } from "node:zlib";
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import { orbitCheckpoint, ORBIT_CHECKPOINT_INTERVAL, ORBIT_REV_RACE } from "../src/lib/arcade/orbit";
import { ORBIT_RACE_LEVELS, raceInit, type OrbitRaceState, type RaceCourse } from "../src/lib/arcade/orbitRace";
import { encodeOrbitExtras, orbitRev3Game, orbitStartForPuzzle } from "../src/lib/arcade/orbitRev3";
import { encodeOrbitRun } from "../src/lib/duel/orbit";
import type { OrbitRaceRow } from "../src/lib/duel/orbitRaceBank.server";
import type { OrbitPuzzleData, PuzzleData } from "../src/lib/duel/types";
import { ACTION_LEVELS, asPhone, dealCandidates, graded, type ActionLevel } from "./action-gameplay-lib";
import { raceCourse } from "./orbit-race-course";
import { racePlan } from "./orbit-race-oracle";

export const ORBIT_RACE_BANK_FILE = "src/lib/duel/orbitRaceBank.server.ts";
export const ORBIT_RACE_SPARE = 90;
export const ORBIT_RACE_KEEP = 32;
export const orbitRaceCandidates = (): number[] => dealCandidates(160, 0x4f52);

export const raceRow = (c: RaceCourse): OrbitRaceRow => ({
  p: c.planets.map((p) => [p.x, p.y, p.dir, p.hazard, p.colour, p.kind, p.rot]) as OrbitRaceRow["p"],
  h: c.holes.map((h) => [h.from, h.to, h.x, h.y]) as OrbitRaceRow["h"],
  x: encodeOrbitExtras({ dust: [], moons: c.moons, fields: c.fields }),
});
export const orbitRacePuzzle = (row: OrbitRaceRow, level: ActionLevel, seed = 1): OrbitPuzzleData =>
  ({ type: "orbit", seed, orbitRev: ORBIT_REV_RACE, planets: row.p, holes: row.h, extras: row.x, ...(level === "normal" ? {} : { level }) }) as OrbitPuzzleData;

/** A log as the phone sends it, and the server's grade of it. */
export function orbitRaceProof(puzzle: OrbitPuzzleData, events: readonly ArcadeInputEvent[]) {
  const game = { ...orbitRev3Game, init: orbitStartForPuzzle(puzzle)! };
  const { raw, state } = asPhone({ game, checkpoint: orbitCheckpoint as never, interval: ORBIT_CHECKPOINT_INTERVAL, encode: encodeOrbitRun as never }, puzzle.seed, events);
  return { raw, state: state as OrbitRaceState, ...graded(puzzle as PuzzleData, raw) };
}
/** The row for a candidate, when it is proved. */
export function orbitRaceProved(seed: number, level: ActionLevel): OrbitRaceRow | null {
  const c = raceCourse(seed, level);
  if (!c) return null;
  const plan = racePlan(raceInit(c, level));
  if (!plan || plan.state.endedTick > ORBIT_RACE_LEVELS[level].target - ORBIT_RACE_SPARE) return null;
  const row = raceRow(c);
  const g = orbitRaceProof(orbitRacePuzzle(row, level), plan.events);
  return g.score === 200 && !g.flagged && !g.state.race.crashes && !g.state.race.misses ? row : null;
}

const source = (bank: Record<ActionLevel, OrbitRaceRow[]>): string => `/**
 * Orbit's proved race courses on orbitRev 20 (the race to the sun, 22 Dec 2026; built by \`bun scripts/orbit-race-deal.ts\`, do
 * not edit): ${ORBIT_RACE_KEEP} courses a level, each with a thumb-paced run that reaches the sun ${ORBIT_RACE_SPARE} ticks or more inside the target
 * for exactly 200 through the server's grade.
 */
import type { OrbitExtrasRow, OrbitHoleRow, OrbitRev3CompactPlanet } from "@/lib/arcade/orbitRev3";

/** One course: its planets, black holes, and its moons and asteroid fields. */
export interface OrbitRaceRow {
  p: OrbitRev3CompactPlanet[];
  h: OrbitHoleRow[];
  x: OrbitExtrasRow;
}
export const ORBIT_RACE_BANK: Readonly<Record<"easy" | "normal" | "hard" | "expert", readonly OrbitRaceRow[]>> = {
${ACTION_LEVELS.map((l) => `  ${l}: [\n${bank[l].map((r) => `    ${JSON.stringify(r)},`).join("\n")}\n  ],`).join("\n")}
};

/** The course a room deals at a level: picked from the bank by the room's own seed. */
export function orbitRaceCourseForSeed(roomSeed: number, level: "easy" | "normal" | "hard" | "expert"): OrbitRaceRow {
  const rows = ORBIT_RACE_BANK[level];
  return rows[(roomSeed >>> 0) % rows.length]!;
}
`;

/** The planned taps of every dealt course, in the bank's order (the proof orbit-race-check replays through the server). */
export const ORBIT_RACE_WITNESS = "scripts/fixtures/orbit-race-witness.json.gz";
export const orbitRaceWitness = (): Record<ActionLevel, number[][]> => JSON.parse(gunzipSync(readFileSync(ORBIT_RACE_WITNESS)).toString());

/** The intro still's course: the first Normal one, as the puzzle stores it (the display's own copy, so no page loads the bank). */
export const ORBIT_INTRO_FILE = "src/puzzles/orbitIntroCourse.data.ts";
const introSource = (row: OrbitRaceRow): string => `/**
 * Orbit's intro still course (display only): the first Normal race course (orbitRaceBank.server.ts), so the still is drawn
 * by the live renderer on a real course. Written by scripts/orbit-race-deal.ts; never read by a sim or the server.
 */
export const ORBIT_INTRO_COURSE = ${JSON.stringify({ planets: row.p, holes: row.h, extras: row.x })} as const;
`;

if (import.meta.main) {
  const arg = (k: string) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3);
  const build = (level: ActionLevel): OrbitRaceRow[] => {
    const rows: OrbitRaceRow[] = [];
    let tried = 0;
    for (const seed of orbitRaceCandidates()) {
      if (rows.length >= ORBIT_RACE_KEEP) break;
      tried++;
      const row = orbitRaceProved(seed, level);
      if (row) rows.push(row);
      console.log(`${level} ${tried}: ${row ? "kept" : "no"} (${rows.length})`);
    }
    return rows;
  };
  const one = arg("level") as ActionLevel | undefined;
  const taps = arg("taps") as ActionLevel | undefined;
  if (taps) {
    const rows = JSON.parse(readFileSync(`${arg("from")}/${taps}.json`, "utf8")) as OrbitRaceRow[];
    writeFileSync(`${arg("from")}/${taps}.taps.json`, JSON.stringify(rows.map((row) => racePlan(orbitStartForPuzzle(orbitRacePuzzle(row, taps))!() as OrbitRaceState)!.taps)));
  } else if (process.argv.includes("--witness")) {
    const all = Object.fromEntries(ACTION_LEVELS.map((l) => [l, JSON.parse(readFileSync(`${arg("from")}/${l}.taps.json`, "utf8"))]));
    writeFileSync(ORBIT_RACE_WITNESS, gzipSync(JSON.stringify(all), { level: 9 }));
  } else if (one) writeFileSync(arg("out")!, JSON.stringify(build(one)));
  else {
    const from = arg("from");
    const bank = Object.fromEntries(ACTION_LEVELS.map((l) => [l, from ? JSON.parse(readFileSync(`${from}/${l}.json`, "utf8")) : build(l)])) as Record<ActionLevel, OrbitRaceRow[]>;
    for (const [file, text] of [[ORBIT_RACE_BANK_FILE, source(bank)], [ORBIT_INTRO_FILE, introSource(bank.normal[0]!)]] as const) {
      if (!process.argv.includes("--check")) writeFileSync(file, text);
      else {
        const same = existsSync(file) && readFileSync(file, "utf8") === text;
        console.log(`${same ? "PASS" : "FAIL"} ${file} ${same ? "matches" : "differs from"} a fresh build`);
        if (!same) process.exitCode = 1;
      }
    }
  }
}
