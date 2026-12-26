/**
 * Records scripts/fixtures/arcade-b-legacy.json.gz: on the gameplay batch (580bb7ee, 26 Dec 2026), before "Game changes,
 * Arcade B", rooms' live deal of Curl Champ (curlRev 7), Downhill (downhillRev 3), Home Run (homerunRev 9), Rainbow Bridge
 * (inkRev 19) and Mahjong Solitaire (mahjongRev 6) at every level, played by seeded scripted input logs and by each game's
 * proved flawless run, with the score and final state the server's replay gave. Written once on the tree BEFORE the
 * change; never re-record it (arcade-b-legacy-check replays it).
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { existsSync, writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { decodeInputEvents, encodeInputEvents, inputAt, recordInput, type ArcadeInputEvent, type InputRange } from "../src/lib/arcade/engine";
import { mahjongBridgeBuild, MAHJONG_INPUT_TAP } from "../src/lib/arcade/mahjong";
import { generatePuzzle } from "../src/lib/duel/generate.server";
import type { PuzzleData } from "../src/lib/duel/types";
import { homerunDealSeedV8 } from "../src/lib/duel/homerunDealV8.server";
import { MAHJONG_BRIDGE_DEALS } from "../src/lib/duel/mahjongBridgeDeals.server";
import { ARCADE_B_BEFORE, ARCADE_B_TYPES, arcadeBGameOf, arcadeBOutcome, type ArcadeBRun, type ArcadeBType } from "./arcade-b-legacy-lib";
import { oracleRunV9 } from "./homerun-v9-oracle";
import { play, readFlexWitnesses, seedOf, witnessLevels } from "./ink-flex-courses";
import { controlsProofFor } from "./sports-controls/proof";
import { LEVELS, type Level } from "./sports-gameplay/proof";

const OUT = new URL("./fixtures/arcade-b-legacy.json.gz", import.meta.url).pathname;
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
  const game = arcadeBGameOf(puzzle);
  let state = game.init(puzzle.seed);
  for (let t = 1; t <= game.runTicks && !game.isOver(state); t++) state = game.step(state, at(t, state));
  return `${puzzle.seed}|${game.score(state)}|${encodeInputEvents(events)}|${state.tick}|`;
}

function scripted(puzzle: any, rnd: () => number, gap: number): string {
  const ranges = (arcadeBGameOf(puzzle).inputRanges ?? []) as readonly InputRange[];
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
async function flawless(type: ArcadeBType, level: Level): Promise<{ seed: number; events: ArcadeInputEvent[] }[]> {
  if (type === "homerun") return [homerunDealSeedV8(0, level), homerunDealSeedV8(60, level)].map((seed, i) => ({ seed, events: oracleRunV9(seed, level, i ? "contact" : "power").events }));
  if (type === "inkbridge") {
    const w = readFlexWitnesses()[level];
    return [0, 61].map((deal) => ({ seed: seedOf(deal), events: decodeInputEvents(play(level, witnessLevels(w[deal >> 1]!, deal & 1), w[deal >> 1]!.go[deal & 1])!.log) }));
  }
  if (type === "mahjong") return [0, 100].map((i) => {
    const seed = MAHJONG_BRIDGE_DEALS[level][i]!;
    return { seed, events: mahjongBridgeBuild(seed, level).order.flat().map((slot: number, n: number) => ({ t: 60 + n * 45, k: MAHJONG_INPUT_TAP, a: slot, b: 0, c: 0, d: 0 })) };
  });
  const p = await controlsProofFor(type);
  const seeds = p.seeds(level);
  return [seeds[0]!, seeds[seeds.length >> 1]!].map((seed) => ({ seed, events: p.oracle(level, seed) ?? [] }));
}

const runs: ArcadeBRun[] = [];
let n = 0;
for (const type of ARCADE_B_TYPES) {
  const [field, rev] = ARCADE_B_BEFORE[type];
  for (const level of LEVELS) {
    let dealt: any;
    for (let i = 0; i < 4; i++) {
      const puzzle: any = (dealt = generatePuzzle(type, { level }));
      if (puzzle[field] !== rev) throw new Error(`${type} deals ${field} ${puzzle[field]}`);
      const rnd = mulberry(++n * 7919 + 23);
      for (const [label, gap] of [["scripted fast", 12], ["scripted slow", 90]] as const) {
        const answer = scripted(puzzle, rnd, gap);
        runs.push({ type, level, label, puzzle, answer, ...arcadeBOutcome(puzzle, answer) });
      }
    }
    for (const f of await flawless(type, level)) {
      const puzzle = { ...dealt, seed: f.seed } as PuzzleData;
      const at = new Map(f.events.map((e) => [e.t, e]));
      const answer = finished(puzzle, (t) => at.get(t) ?? null, f.events);
      runs.push({ type, level, label: "flawless", puzzle, answer, ...arcadeBOutcome(puzzle, answer) });
    }
    console.log(type, level, runs.filter((r) => r.type === type && r.level === level).map((r) => r.score).join(" "));
  }
}
if (runs.some((r) => r.label === "flawless" && r.score !== 200)) throw new Error("a flawless run is short of 200");
writeFileSync(OUT, gzipSync(JSON.stringify({ recorded: "gameplay batch 580bb7ee, before Game changes, Arcade B (26 Dec 2026)", runs }), { level: 9 }));
console.log(`${runs.length} runs written`);
