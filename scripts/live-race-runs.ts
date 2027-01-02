/**
 * Whole races by each game's own scripted players, for the live race checks and sheets (live-race-kit.ts reads them from
 * fixtures/live-races/<game>.json): one dealt course a game, and up to sixteen runs on it from strongest to weakest, each worked out
 * by that game's existing bots and played through the real step. Only a tool: it is run when a race is added or a game's stamp moves.
 *
 *   bun scripts/live-race-runs.ts hover        (or any of the races; all eight one after another with no name)
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { encodeInputEvents, type ArcadeInputEvent } from "../src/lib/arcade/engine";
import { generatePuzzle } from "../src/lib/duel/generate.server";
import type { PuzzleData } from "../src/lib/duel/types";
import { raceTrack } from "../src/lib/live/games/race/field";
import { RACES } from "../src/lib/live/games/race/races";
import { simRandom } from "./live-field-sim";

export type Recorder = (puzzle: never, i: number) => Promise<ArcadeInputEvent[] | null> | ArcadeInputEvent[] | null;

/** Every `i` is another player: 0 the best, then weaker and weaker. */
export const RECORDERS: Record<string, Recorder> = {
  hover: async (p: { seed: number; raceBest: number }, i) => {
    const { HK_PLAYERS, hkFly } = await import("./hoverSkim-players");
    const who = ["master", "good", "good", "good", "careful", "good", "careful", "beginner"][i % 8]!;
    return hkFly(p.seed, "normal", HK_PLAYERS[who]!, i + 1, p.raceBest).events;
  },
  downhill: async (p: { seed: number }, i) => {
    const { PLAYERS, playRun } = await import("./downhill-race-players");
    const { downhillRaceDeal } = await import("../src/lib/arcade/downhillRace");
    return playRun(downhillRaceDeal(p.seed, "normal"), PLAYERS[i % 8 < 2 ? "master" : i % 8 < 6 ? "good" : "beginner"], i + 1).events;
  },
  vertigo: async (p: { seed: number }, i) => {
    const { PLAYERS, race } = await import("./vertigo-roll-players");
    return race(p.seed, "normal", PLAYERS[i % 8 < 2 ? "master" : i % 8 < 6 ? "good" : "beginner"]!, i + 1).events;
  },
  swerve: async (p: { seed: number }, i) => {
    const { PLAYERS } = await import("./swerve-race/players");
    const { fly } = await import("./swerve-race/pilot");
    return fly(p.seed, "normal", PLAYERS[i % 8 < 1 ? "master" : i % 8 < 6 ? "good" : "beginner"], i + 1).events as ArcadeInputEvent[];
  },
  slipstream: async (p: { seed: number }, i) => {
    const { slipstreamBotEvents } = await import("./slipstream-bots");
    const { Human } = await import("./arcade-skill-bands/human");
    const skill = (["elite", "near", "great", "good", "great", "average", "good", "weak"] as const)[i % 8]!;
    return slipstreamBotEvents(p.seed, null, skill, new Human("slipstream", p.seed + i, skill), 3).events;
  },
  racing: async (p: { seed: number }, i) => {
    const { ORACLE_TUNING, racingV6Drive } = await import("./racing-oracle");
    const r = simRandom(i + 1);
    return racingV6Drive(p.seed, { lane: i % 3 !== 2, pushFrom: [1190, 1240, 1290, 2480][i % 4]! }, null, { ...ORACLE_TUNING, share: 0.995 - i * 0.006 - r(4) / 1000, brakeShare: 0.99 - i * 0.008, line: (r(5) - 2) * 900 * (i % 2) }).events;
  },
  ricochet: async (p: { seed: number }, i) => {
    const { moonRacePlan } = await import("./moon-race-oracle");
    const { MOON_REV_FLIP, moonRaceGameFor } = await import("../src/lib/arcade/moonRace");
    if (i < 2) return moonRacePlan(p.seed, "normal", 60 - i * 20, 12 + i * 8, MOON_REV_FLIP).events;
    const { moonRaceBot } = await import("./arcade-skill-bands/bots/moonRace");
    const { Human } = await import("./arcade-skill-bands/human");
    const skill = (["elite", "near", "great", "good", "great", "average", "good", "weak"] as const)[i % 8]!;
    return moonRaceBot({ game: moonRaceGameFor("normal", MOON_REV_FLIP) as never, seed: p.seed, human: new Human("ricochet", p.seed + i, skill) } as never).events as ArcadeInputEvent[];
  },
  orbit: async (p: PuzzleData, i) => {
    const { orbitRev3Game, orbitStartForPuzzle } = await import("../src/lib/arcade/orbitRev3");
    const init = orbitStartForPuzzle(p as never)!;
    if (i < 3) return (await import("./orbit-race-oracle")).racePlan(init() as never, { beam: 4 - i, react: 12 + i * 6 })?.events ?? null;
    const { orbitRaceBot } = await import("./arcade-skill-bands/bots/orbitRace");
    const { Human } = await import("./arcade-skill-bands/human");
    const skill = (["elite", "near", "great", "good", "great", "average", "good", "weak"] as const)[i % 8]!;
    return orbitRaceBot({ game: { ...orbitRev3Game, init } as never, seed: 1, human: new Human("orbit", i * 7 + 1, skill) } as never).events as ArcadeInputEvent[];
  },
} as Record<string, Recorder>;

if (import.meta.main) {
  const names = process.argv.slice(2);
  mkdirSync("scripts/fixtures/live-races", { recursive: true });
  for (const solo of RACES.filter((r) => !names.length || names.includes(r.type))) {
    const puzzle = generatePuzzle(solo.type, { level: "normal" } as never);
    const dealt = solo.deal(puzzle);
    if (!dealt) throw new Error(`${solo.type}: this stamp can't be raced`);
    const track = raceTrack(solo, { ...dealt, level: "normal" });
    const runs: { home: number; far: number; log: string }[] = [];
    for (let i = 0; i < 16; i++) {
      const from = performance.now();
      const events = await RECORDERS[solo.type]!(puzzle as never, i);
      if (!events) continue;
      const at = new Map(events.map((e) => [e.t, e]));
      let lane = track.untouched(0);
      while (!track.over(lane)) lane = track.step(lane, at.get(lane.run.tick + 1) ?? null);
      runs.push({ home: lane.home, far: track.reach(lane), log: encodeInputEvents(events.filter((e) => e.t <= lane.run.tick)) });
      console.log(`${solo.type} ${i}: ${lane.home ? `${(lane.home / 1000).toFixed(3)} s` : `${Math.floor((100 * track.reach(lane)) / track.course.length)} %`}, ${events.length} inputs, splits ${lane.splits.join()} (${Math.round(performance.now() - from)} ms)`);
    }
    runs.sort((a, b) => (a.home || Infinity) - (b.home || Infinity) || b.far - a.far);
    writeFileSync(`scripts/fixtures/live-races/${solo.type}.json`, `${JSON.stringify({ type: solo.type, rev: solo.rev, puzzle, runs: runs.map((r) => r.log) })}\n`);
  }
}
