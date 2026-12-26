/**
 * Records scripts/fixtures/sports-controls-legacy.json.gz: on the December gameplay batch (3d55db2c, 22 Dec 2026), before
 * the Sports 2 controls build (23 Dec 2026), rooms' live deal of Swish (binRev 11), Top Bins (freekickRev 9), Curl Champ
 * (curlRev 6) and Downhill (downhillRev 2) at every level, played by seeded scripted input logs and by each game's
 * proved flawless run, with the score and final state the server's replay gave. Written once on the tree BEFORE the
 * build; never re-record it (sports-2-controls-legacy-check replays it).
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { existsSync, writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { encodeInputEvents, inputAt, recordInput, type ArcadeInputEvent, type InputRange } from "../src/lib/arcade/engine";
import { generatePuzzle } from "../src/lib/duel/generate.server";
import { LEVELS, phoneAnswer, proofFor } from "./sports-gameplay/proof";
import { CONTROLS_TYPES, controlsGameOf, controlsOutcomeOf, type ControlsLegacyRun } from "./sports-controls-legacy-lib";

const OUT = new URL("./fixtures/sports-controls-legacy.json.gz", import.meta.url).pathname;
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

function scripted(puzzle: any, rnd: () => number, gap: number): string {
  const game = controlsGameOf(puzzle);
  const ranges = (game.inputRanges ?? []) as readonly InputRange[];
  const events: ArcadeInputEvent[] = [];
  let state = game.init(puzzle.seed);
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
  return `${puzzle.seed}|${game.score(state)}|${encodeInputEvents(events)}|${state.tick}|`;
}

const runs: ControlsLegacyRun[] = [];
let n = 0;
for (const type of CONTROLS_TYPES) {
  const p = await proofFor(type);
  for (const level of LEVELS) {
    for (let i = 0; i < 6; i++) {
      const puzzle = generatePuzzle(type, { level });
      const rnd = mulberry(++n * 6007 + 17);
      for (const [label, gap] of [["scripted fast", 12], ["scripted slow", 90]] as const) {
        const answer = scripted(puzzle, rnd, gap);
        runs.push({ type, level, label, puzzle, answer, ...controlsOutcomeOf(puzzle, answer) });
      }
    }
    const seeds = p.seeds(level);
    for (const seed of [seeds[0]!, seeds[seeds.length >> 1]!]) {
      const puzzle = p.puzzle(level, seed);
      const { raw } = phoneAnswer(p, level, puzzle, p.oracle(level, seed) ?? []);
      runs.push({ type, level, label: "flawless", puzzle, answer: raw, ...controlsOutcomeOf(puzzle, raw) });
    }
    console.log(type, level, runs.filter((r) => r.type === type && r.level === level).map((r) => r.score).join(" "));
  }
}
writeFileSync(OUT, gzipSync(JSON.stringify({ recorded: "gameplay batch 3d55db2c, before the Sports 2 controls build (23 Dec 2026)", runs }), { level: 9 }));
console.log(`${runs.length} runs written`);
