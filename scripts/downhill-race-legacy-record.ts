/**
 * Records scripts/fixtures/downhill-race-legacy.json.gz: on the 30 December batch (e7e7076d3), before Downhill's race (downhillRev 5),
 * every stamp Downhill ever dealt (downhillRev 1 to 4) at every level, played by seeded scripted input logs and by its flawless run, with
 * what the server's grade gave. Written once on the tree BEFORE the change; never re-record it (downhill-race-legacy-check replays it).
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { existsSync, writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { downhillGameFor } from "../src/lib/arcade/downhill";
import { encodeInputEvents, inputAt, recordInput, type ArcadeInputEvent } from "../src/lib/arcade/engine";
import type { DealPin } from "../src/lib/duel/dealEra";
import { generatePuzzle } from "../src/lib/duel/generate.server";
import type { PuzzleData } from "../src/lib/duel/types";
import { proof as race4 } from "./arcade-b/downhill";
import { downhillOracleRun } from "./downhill-oracle";
import { LEGACY_REVS, legacyOutcome, type LegacyRun } from "./downhill-race-legacy-lib";
import { proof as race3 } from "./sports-controls/downhill";
import { proof as race2 } from "./sports-gameplay/downhill";
import { LEVELS, type Level } from "./sports-gameplay/proof";
import { rand } from "./downhill-race-players";

const OUT = new URL("./fixtures/downhill-race-legacy.json.gz", import.meta.url).pathname;
if (existsSync(OUT)) throw new Error("the fixture is frozen: it was recorded before the change");

const PINS: Record<number, DealPin[]> = { 1: ["sportsPreGameplay"], 2: ["sportsPreControls"], 3: ["arcadePreB"], 4: [] };
const flawless = (rev: number, level: Level, seed: number): ArcadeInputEvent[] => (rev === 1 ? downhillOracleRun(seed, level).events : { 2: race2, 3: race3, 4: race4 }[rev]!.oracle(level, seed)!);

function finished(puzzle: any, at: (t: number) => ArcadeInputEvent | null, events: ArcadeInputEvent[]): string {
  const game = downhillGameFor(puzzle.level ?? "normal", puzzle.downhillRev);
  let state = game.init(puzzle.seed);
  for (let t = 1; t <= game.runTicks && !game.isOver(state); t++) state = game.step(state, at(t));
  return `${puzzle.seed}|${game.score(state)}|${encodeInputEvents(events)}|${state.tick}|`;
}

const runs: LegacyRun[] = [];
let n = 0;
for (const rev of LEGACY_REVS)
  for (const level of LEVELS) {
    for (let i = 0; i < 6; i++) {
      const puzzle: any = generatePuzzle("downhill", { level }, { pins: PINS[rev]! });
      if (puzzle.downhillRev !== rev) throw new Error(`dealt downhillRev ${puzzle.downhillRev}, not ${rev}`);
      const r = rand(++n * 7919 + 23), gap = i % 2 ? 90 : 12, ranges = downhillGameFor(level, rev).inputRanges!, events: ArcadeInputEvent[] = [];
      let next = 1 + Math.floor(r() * gap);
      const answer = finished(puzzle, (t) => {
        if (t === next) {
          // Mostly leans about the middle, so the runs get down the hill; every fourth an act.
          const act = r() < 0.25, [lo, hi] = ranges[act ? 1 : 0]!.a, mid = act ? lo + (hi - lo) * r() : (r() + r() + r() - 1.5) * hi * 1.3;
          recordInput(events, { t, k: ranges[act ? 1 : 0]!.k, a: Math.max(lo, Math.min(hi, Math.round(mid))), b: 0, c: 0, d: 0 }, ranges);
          next = t + 1 + Math.floor(r() * gap);
        }
        return inputAt(events, t);
      }, events);
      runs.push({ rev, level, label: i % 2 ? "scripted slow" : "scripted fast", puzzle, answer, ...legacyOutcome(puzzle, answer) });
    }
    for (let i = 0, got = 0; got < 2 && i < 40; i++) {
      const puzzle: any = generatePuzzle("downhill", { level }, { pins: PINS[rev]! }), events = flawless(rev, level, puzzle.seed), at = new Map(events.map((e) => [e.t, e])), answer = finished(puzzle, (t) => at.get(t) ?? null, events), out = legacyOutcome(puzzle as PuzzleData, answer);
      if (out.score !== 200) continue;
      got++;
      runs.push({ rev, level, label: "flawless", puzzle, answer, ...out });
    }
    console.log(`downhillRev ${rev} ${level}: ${runs.filter((x) => x.rev === rev && x.level === level).map((x) => x.score).join(" ")}`);
  }
writeFileSync(OUT, gzipSync(JSON.stringify({ recorded: "the 30 December batch e7e7076d3, before Downhill's race (31 Dec 2026)", runs }), { level: 9 }));
console.log(`${runs.length} runs written`);
