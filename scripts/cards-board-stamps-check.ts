/* eslint-disable @typescript-eslint/no-explicit-any */
import { readFileSync } from "node:fs";
import { inputAt, recordInput, type ArcadeGame, type ArcadeInputEvent, type InputRange } from "../src/lib/arcade/engine";
import { generatePuzzle, gradeAnswer } from "../src/lib/duel/generate.server";
import { withSeededRandom } from "../src/lib/duel/random";
import type { PuzzleData } from "../src/lib/duel/types";
import * as FC from "../src/lib/arcade/cards/freecell";
import * as TP from "../src/lib/arcade/cards/tripeaks";
import { encodeFreecellRun, encodeTripeaksRun } from "../src/lib/duel/cards";
import * as MJ from "../src/lib/arcade/mahjong";
import { encodeMahjongRun } from "../src/lib/duel/mahjong";

type L = "easy" | "hard" | "expert";
const LEVELS: L[] = ["easy", "hard", "expert"];
type Ev = { k: number; a: number; b: number; c: number; d: number };
const mv = (k: number, a = 0, b = 0, c = 0): Ev => ({ k, a, b, c, d: 0 });
/** HUMAN_LIMITS' 0.25 s to react and 0.15 s to move, in ticks: a witness's gap between inputs. */
const GAP = 24;

/** Plays inputs one every `gap` ticks from tick `gap`, recording them as the phone does; the raw run and final state. */
function play(game: ArcadeGame<any, any>, seed: number, inputs: readonly Ev[], gap: number, checkpoint: (s: any) => unknown, encode: (run: any) => string): { raw: string; state: any } {
  let state = game.init(seed);
  const events: ArcadeInputEvent[] = [];
  const checkpoints: unknown[] = [];
  let k = 0;
  while (!game.isOver(state) && state.tick < game.runTicks) {
    const t = state.tick + 1;
    if (k < inputs.length && t >= gap * (k + 1)) recordInput(events, { ...inputs[k++]!, t }, (game.inputRanges ?? []) as readonly InputRange[]);
    state = game.step(state, inputAt(events, t));
    if (state.tick % 300 === 0) checkpoints.push(checkpoint(state));
  }
  return { raw: encode({ seed, claimedScore: game.score(state), events, endTick: state.tick, checkpoints }), state };
}
import { freecellSolution, tripeaksParSolution } from "./cards/solutions";
import { strict as assert } from "node:assert";
import { writeFileSync } from "node:fs";
import { execSync } from "node:child_process";
import { replayFreecellRun, replayTripeaksRun } from "../src/lib/duel/cards";
import { replayMahjongRun } from "../src/lib/duel/mahjong";
import { createHash } from "node:crypto";

const latest = { freecell: 7, tripeaks: 6, mahjong: 5 };
type Key = keyof typeof latest;
function witness(key: Key, rev: number, level: L | undefined, seed: number, partial = false) {
  const puzzle = { type: key, [key + "Rev"]: rev, seed, ...(level ? { level } : {}) } as PuzzleData;
  const run = (game: ArcadeGame<any, any>, inputs: Ev[], checkpoint: any, encode: any) => {
    const { raw } = play(game, seed, partial ? inputs.slice(0, 12) : inputs, GAP, checkpoint, encode);
    return { puzzle, raw };
  };
  if (key === "freecell") {
    const moves = level ? lines[level][seed]!.split(",").filter(Boolean).map(m => m.split(":").map(Number)) : freecellSolution(seed, rev);
    return run(FC.freecellGameAt(rev, level), moves.map(m => mv(FC.FC_INPUT_MOVE, m[0], m[1], m[2])), FC.fcCheckpoint, encodeFreecellRun);
  }
  if (key === "tripeaks") {
    const index = level ? TP.tpV4Deals(level)[seed]! : seed;
    return run(TP.tripeaksGameAt(rev, level), tripeaksParSolution(index).map(t => mv(TP.TP_INPUT_TAP, t)), TP.tpCheckpoint, encodeTripeaksRun);
  }
  return run(MJ.mahjongGameAt(rev, level), MJ.mahjongBuild(seed, level, rev).order.flatMap(pair => pair.map(a => mv(MJ.MAHJONG_INPUT_TAP, a))), MJ.mahjongCheckpoint, encodeMahjongRun);
}
const fixture = new URL("./fixtures/cards-board-before-stamps.json", import.meta.url);
const lines = { ...JSON.parse(readFileSync(new URL("./fixtures/freecell-solutions-levels.json", import.meta.url), "utf8")), ...JSON.parse(readFileSync(new URL("./fixtures/freecell-solutions-levels-v6.json", import.meta.url), "utf8")) };
function result({ puzzle: p, raw }: ReturnType<typeof witness>) {
  const replay = p.type === "freecell" ? replayFreecellRun(p.seed, raw, p.freecellRev, p.level)
    : p.type === "tripeaks" ? replayTripeaksRun(p.seed, raw, p.tripeaksRev, p.level)
    : p.type === "mahjong" ? replayMahjongRun(p.seed, raw, p.mahjongRev, p.level) : null;
  assert(replay && !replay.flagged);
  return { score: replay.score, hash: createHash("sha256").update(JSON.stringify(replay)).digest("hex") };
}
const keys = Object.keys(latest) as Key[];
if (process.argv.includes("--record-base")) {
  assert.equal(execSync("git rev-parse HEAD").toString().trim(), "1c24d90c0a2d18ae8a2d6856f9a986e99037e299");
  execSync("git diff --exit-code HEAD -- src");
  const records = [];
  for (const key of keys) for (let rev = 1; rev < latest[key]; rev++) {
    for (const level of [undefined, ...(rev >= ({ freecell: 6, tripeaks: 4, mahjong: 2 })[key] ? LEVELS : [])]) {
      for (const partial of [true, false]) {
        const w = witness(key, rev, level, 3, partial);
        records.push({ ...w, ...result(w) });
      }
    }
  }
  writeFileSync(fixture, JSON.stringify(records, null, 2) + "\n", { flag: "wx" });
}
const records = JSON.parse(readFileSync(fixture, "utf8"));
for (const { puzzle, raw, score, hash } of records) assert.deepEqual(result({ puzzle, raw }), { score, hash });
console.log(records.length, "legacy replays match the base");

import { setDealPin } from "../src/lib/duel/dealEra";
import { FC_DEALS } from "../src/lib/arcade/cards/freecellDeals.data";
import { TP_DEALS } from "../src/lib/arcade/cards/tripeaksDeals.data";

// The stamps this check deals and grades; freecellRev 8 and tripeaksRev 8 (22 Dec 2026) have freecell-costs-check and summit-park-check.
setDealPin("freecellPreCosts", true); setDealPin("tripeaksPrePark", true); setDealPin("mahjongPreBridges", true);
const pins = { freecell: "freecellPreTable", tripeaks: "tripeaksPreTable", mahjong: "mahjongPreTurtle" } as const;
for (const key of keys) for (const level of [undefined, ...LEVELS]) {
  const live = () => withSeededRandom(13, () => generatePuzzle(key, { bankSeed: 0, level: level ?? "normal" }));
  const deal = () => {
    if (key !== "tripeaks") return live();
    const prior = setDealPin("tripeaksPreStock", true);
    try { return live(); } finally { setDealPin("tripeaksPreStock", prior); }
  };
  const puzzle = deal();
  if (key === "tripeaks") {
    assert.equal(Reflect.get(live(), "tripeaksRev"), 7);
  }
  const stamp = key + "Rev";
  assert.equal(Reflect.get(puzzle, stamp), latest[key]);
  const previous = setDealPin(pins[key], true);
  try {
    assert.equal(Reflect.get(deal(), stamp), latest[key] - 1);
  } finally {
    setDealPin(pins[key], previous);
  }
  const count = key === "mahjong" ? MJ.MAHJONG_TURTLE_DEALS
    : key === "freecell" ? level ? FC.fcLevelBank(level, latest.freecell).length : FC_DEALS.length
    : level ? TP.tpV4Deals(level).length : TP_DEALS.length;
  assert(count > 0);
  for (let seed = 0; seed < count; seed++) {
    const { raw } = witness(key, latest[key], level, seed);
    const p = { ...puzzle, seed };
    const grade = gradeAnswer(p, raw, 0);
    assert.equal(grade.score, 200, JSON.stringify({ key, level, seed, score: grade.score }));
  }
  console.log(key, level ?? "normal", count, "deals graded at 200");
}
