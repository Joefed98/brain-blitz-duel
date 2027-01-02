/**
 * Records scripts/fixtures/sports-feel-legacy.json.gz: on main (b6cdac58, 30 Dec 2026), before "Sports feel", rooms' live
 * deal of Flightpath (bullRev 11), Top Bins (freekickRev 10), Curl Champ (curlRev 8) and Ringer (alleyRollRev 4) at every
 * level, played by seeded scripted input logs and by each game's proved flawless run, with the score and final state the
 * server's replay gave. Written once on the tree BEFORE the change; never re-record it (sports-feel-legacy-check replays it).
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { existsSync, writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { decodeInputEvents, encodeInputEvents, inputAt, recordInput, type ArcadeInputEvent, type InputRange } from "../src/lib/arcade/engine";
import { generatePuzzle } from "../src/lib/duel/generate.server";
import type { PuzzleData } from "../src/lib/duel/types";
import { FEEL_BEFORE, FEEL_TYPES, feelGameOf, feelOutcome, type FeelRun, type FeelType } from "./sports-feel-legacy-lib";
import { arcadeBProofFor } from "./arcade-b/proof";
import { controlsProofFor } from "./sports-controls/proof";
import { LEVELS, proofFor, type Level } from "./sports-gameplay/proof";

const OUT = new URL("./fixtures/sports-feel-legacy.json.gz", import.meta.url).pathname;
if (existsSync(OUT)) throw new Error("the fixture is frozen: it was recorded before the change");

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

/** Plays a log to the run's end and encodes it (no checkpoints). */
function finished(puzzle: any, at: (t: number, s: any) => ArcadeInputEvent | null, events: ArcadeInputEvent[]): string {
  const game = feelGameOf(puzzle);
  let state = game.init(puzzle.seed);
  for (let t = 1; t <= game.runTicks && !game.isOver(state); t++) state = game.step(state, at(t, state));
  return `${puzzle.seed}|${game.score(state)}|${encodeInputEvents(events)}|${state.tick}|`;
}

function scripted(puzzle: any, rnd: () => number, gap: number): string {
  const ranges = (feelGameOf(puzzle).inputRanges ?? []) as readonly InputRange[];
  const events: ArcadeInputEvent[] = [];
  let next = 1 + Math.floor(rnd() * gap);
  const pick = (r: readonly [number, number]) => Math.round(r[0] + (r[1] - r[0]) * rnd());
  return finished(puzzle, (t) => {
    if (t === next) {
      const r = ranges[Math.floor(rnd() * ranges.length)]!;
      recordInput(events, { t, k: r.k, a: pick(r.a), b: pick(r.b), c: pick(r.c), d: pick(r.d) }, ranges);
      next = t + 1 + Math.floor(rnd() * gap);
    }
    return inputAt(events, t);
  }, events);
}

/** Two seeds and logs a level that reach 200. */
async function flawless(type: FeelType, level: Level): Promise<{ seed: number; events: ArcadeInputEvent[] }[]> {
  const p = await (type === "freekick" ? controlsProofFor : type === "curling" ? arcadeBProofFor : proofFor)(type);
  const seeds = p.seeds(level);
  return [seeds[0]!, seeds[seeds.length >> 1]!].map((seed) => ({ seed, events: p.oracle(level, seed) ?? [] }));
}

const runs: FeelRun[] = [];
let n = 0;
for (const type of FEEL_TYPES) {
  const [field, rev] = FEEL_BEFORE[type];
  for (const level of LEVELS) {
    let dealt: any;
    for (let i = 0; i < 4; i++) {
      const puzzle: any = (dealt = generatePuzzle(type, { level }));
      if (puzzle[field] !== rev) throw new Error(`${type} deals ${field} ${puzzle[field]}`);
      const rnd = mulberry(++n * 7919 + 23);
      for (const [label, gap] of [["scripted fast", 12], ["scripted slow", 90]] as const) {
        const answer = scripted(puzzle, rnd, gap);
        runs.push({ type, level, label, puzzle, answer, ...feelOutcome(puzzle, answer) });
      }
    }
    for (const f of await flawless(type, level)) {
      const puzzle = { ...dealt, seed: f.seed } as PuzzleData;
      const at = new Map(f.events.map((e) => [e.t, e]));
      const answer = finished(puzzle, (t) => at.get(t) ?? null, f.events);
      runs.push({ type, level, label: "flawless", puzzle, answer, ...feelOutcome(puzzle, answer) });
    }
    console.log(type, level, runs.filter((r) => r.type === type && r.level === level).map((r) => r.score).join(" "));
  }
}
if (runs.some((r) => r.label === "flawless" && r.score !== 200)) throw new Error("a flawless run is short of 200");
writeFileSync(OUT, gzipSync(JSON.stringify({ recorded: "main b6cdac58, before Sports feel (30 Dec 2026)", runs }), { level: 9 }));
console.log(`${runs.length} runs written`);
