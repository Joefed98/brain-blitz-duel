/**
 * Records scripts/fixtures/sports-gameplay-legacy.json.gz: on main 73e2e2bc, before the Arcade · Sports gameplay build
 * (22 Dec 2026), rooms' live deal of each of the 12 games at every level, played by seeded scripted input logs (and an
 * oracle where one is quick), with the score and final state the server's replay gave. Written once on the tree BEFORE
 * the build; never re-record it (sports-gameplay-legacy-check replays it).
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { encodeInputEvents, inputAt, recordInput, type ArcadeInputEvent, type InputRange } from "../src/lib/arcade/engine";
import { generatePuzzle } from "../src/lib/duel/generate.server";
import type { PuzzleData } from "../src/lib/duel/types";
import { oracleRun } from "./racing-oracle";
import { downhillOracleEvents } from "./downhill-oracle";
import { slipstreamOracleEvents } from "./slipstream-oracle";
import { puckRushOracleRun } from "./puckrush-oracle";
import { ringer3OracleEvents } from "./ringer3-oracle";
import { swOracleRun } from "./swish10-oracle";
import { flight10OracleRun } from "./flight10-oracle";
import { SPORTS_TYPES, legacyGameOf, outcomeOf, type LegacyRun } from "./sports-gameplay-legacy-lib";

const OUT = new URL("./fixtures/sports-gameplay-legacy.json.gz", import.meta.url).pathname;
if (existsSync(OUT)) throw new Error("the fixture is frozen: it was recorded before the build");

function mulberry(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const answerOf = (seed: number, score: number, events: ArcadeInputEvent[], tick: number) => `${seed}|${score}|${encodeInputEvents(events)}|${tick}|`;

function scripted(puzzle: PuzzleData, rnd: () => number, gap: number): string {
  const game = legacyGameOf(puzzle);
  const ranges = (game.inputRanges ?? []) as readonly InputRange[];
  const events: ArcadeInputEvent[] = [];
  const seed = (puzzle as any).seed as number;
  let state = game.init(seed);
  let next = 1 + Math.floor(rnd() * gap);
  const pick = (r: readonly [number, number]) => Math.round(r[0] + (r[1] - r[0]) * rnd());
  for (let t = 1; t <= game.runTicks && !game.isOver(state); t++) {
    if (t === next) {
      const r = ranges[Math.floor(rnd() * ranges.length)]!;
      recordInput(events, { t, k: r.k, a: pick(r.a), b: pick(r.b), c: pick(r.c), d: pick(r.d) }, ranges);
      next = t + 1 + Math.floor(rnd() * gap);
    }
    state = game.step(state, inputAt(events, t));
  }
  return answerOf(seed, game.score(state), events, state.tick);
}

function oracle(p: any, level: any): string | null {
  const seed = p.seed as number;
  const run = (events: ArcadeInputEvent[] | null | undefined) => {
    if (!events) return null;
    const game = legacyGameOf(p);
    let s = game.init(seed);
    const at = new Map(events.map((e) => [e.t, e]));
    for (let t = 1; t <= game.runTicks && !game.isOver(s); t++) s = game.step(s, at.get(t) ?? null);
    return answerOf(seed, game.score(s), events, s.tick);
  };
  switch (p.type) {
    case "racing": return run(oracleRun(seed, p.racingRev, p.racingLevel));
    case "downhill": return run(downhillOracleEvents(seed, level).events);
    case "slipstream": return run(slipstreamOracleEvents(seed, level).events);
    case "puckrush": return run((puckRushOracleRun(seed, level) as any).events);
    case "alleyroll": return run(ringer3OracleEvents(seed, level));
    case "bintoss": return run(swOracleRun(seed, level).events);
    case "bullseye": return run(flight10OracleRun(seed, level).events);
    default: return null;
  }
}

const runs: LegacyRun[] = [];
let n = 0;
const only = process.argv.find((a) => a.startsWith("--type="))?.slice(7);
const part = process.argv.find((a) => a.startsWith("--part="))?.slice(7);
if (process.argv.includes("--merge")) {
  for (const type of SPORTS_TYPES) runs.push(...(JSON.parse(readFileSync(`${part}/${type}.json`, "utf8")) as LegacyRun[]));
}
else for (const type of SPORTS_TYPES)
  if (type === only) for (const level of ["easy", "normal", "hard", "expert"] as const)
    for (let i = 0; i < 6; i++) {
      const puzzle = generatePuzzle(type, { level });
      const rnd = mulberry(++n * 7919 + SPORTS_TYPES.indexOf(type) * 104729);
      const logs: [string, string | null][] = [["scripted fast", scripted(puzzle, rnd, 12)], ["scripted slow", scripted(puzzle, rnd, 90)]];
      if (i === 0) logs.push(["oracle", oracle(puzzle, level)]);
      for (const [label, answer] of logs) if (answer) runs.push({ type, level, label, puzzle, answer, ...outcomeOf(puzzle, answer) });
      if (i === 5) console.log(type, level, runs.filter((r) => r.type === type && r.level === level).map((r) => r.score).join(" "));
    }
if (only) writeFileSync(`${part}/${only}.json`, JSON.stringify(runs));
else writeFileSync(OUT, gzipSync(JSON.stringify({ recorded: "main 73e2e2bc, before the Arcade · Sports gameplay build (22 Dec 2026)", runs }), { level: 9 }));
console.log(`${runs.length} runs written`);
