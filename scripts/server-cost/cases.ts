/**
 * Full-length runs for the server-cost tool (measure.mjs): every active game at every level, on the stamps rooms deal
 * today. Writes the stored puzzle and the answer a phone would send; nothing is scored here.
 *
 *   bun scripts/server-cost/cases.ts <out.json> [--part=k/n] [types…]
 *
 * An engine game (every arcade game, and the puzzles on the arcade engine) gets, for each of DEALS deals:
 *   idle    no input at all, played to the end;
 *   play    a random player that never dies while another way exists: it plays SEGMENT ticks at a time and, when a
 *           segment ends the run early, goes back and tries again, so the run lasts as long as the clock allows;
 *   flood   one random input on every tick up to the server's cap: the heaviest log the server accepts;
 *   both    the `play` run's length with an input on every tick (the longest and the busiest at once).
 * A puzzle gets its fairness kit's near-perfect player, an average player's round cut at 60 %, a good one's cut at 25 %
 * (unfinished boards are the ones graders search) and its spam players. A puzzle with no kit has its answers
 * captured from its own check scripts instead (capture.ts).
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { writeFileSync } from "node:fs";
import { encodeInputEvents, MAX_INPUT_EVENTS, type ArcadeInputEvent, type ArcadeGame } from "../../src/lib/arcade/engine";
import { ACTIVE_PUZZLE_TYPES, puzzleInfo, puzzleTimeLimitMs } from "../../src/lib/duel/catalogue";
import { generatePuzzle } from "../../src/lib/duel/generate.server";
import { BTL_MAX_ACTIONS, encodeBtl } from "../../src/lib/duel/ballTrackLogic";
import { COMMON_GROUND_TAP_MAX, commonSymbol, encodeCommonGroundTaps } from "../../src/lib/duel/commonGround";
import type { PuzzleData, PuzzleType } from "../../src/lib/duel/types";
import { LEVELS } from "../../src/lib/levels/levels";
import { cupsKitLog } from "../cups-kits";
import { thiefKitLog } from "../wordthief-kits";
import { KITS } from "../puzzle-fairness/kits";
import { makeRng, SKILLS, type Rng } from "../puzzle-fairness/kit";
import { simFor } from "./games";

const DEALS = 2;
/** Puzzles are cheap to grade but a few graders search, so their cost turns on the board: more deals, and plays cut short. */
const PUZZLE_DEALS = 12;
const SEGMENT = 45;
const TRIES = 10;
/** Goes back this many times in all before the longest run found is taken. */
const BACKTRACKS = 160;
const MAX_MS_PER_RUN = 8000;

const [out, ...rest] = process.argv.slice(2);
if (!out) throw new Error("usage: cases.ts <out.json> [--part=k/n] [types…]");
const part = rest.find((a) => a.startsWith("--part="))?.slice(7).split("/").map(Number) ?? [1, 1];
const only = rest.filter((a) => !a.startsWith("--"));

type Log = ArcadeInputEvent[];
interface Run { log: Log; ticks: number; over: boolean; score: number }

function randomEvent(game: ArcadeGame<any, any>, rng: Rng, t: number, last: ArcadeInputEvent | null): ArcadeInputEvent {
  const ranges = game.inputRanges ?? [];
  const range = rng.pick(ranges);
  // Half the time the same control moves a little (a finger dragging), else anywhere in its range.
  const near = last && last.k === range.k && rng.chance(0.5);
  const of = (key: "a" | "b" | "c" | "d") => {
    const [lo, hi] = range[key];
    if (!near) return rng.int(lo, hi);
    const reach = Math.max(1, Math.round((hi - lo) / 12));
    return Math.min(hi, Math.max(lo, last[key] + rng.int(-reach, reach)));
  };
  const e = { t, k: range.k, a: of("a"), b: of("b"), c: of("c"), d: of("d") };
  if (range.requireEdge && e.b === 0) e.b = 1;
  return e;
}

/** Steps `state` on from `from` to `to`, drawing inputs at `rate`; pushes what it drew to `log`. */
function advance(sim: { game: ArcadeGame<any, any>; taps: boolean }, state: any, from: number, to: number, rate: number, rng: Rng, log: Log) {
  let t = from;
  while (t < to) {
    t += 1;
    let e: ArcadeInputEvent | null = null;
    if (log.length < MAX_INPUT_EVENTS && rng.chance(rate)) {
      e = sim.taps ? { t, k: 0, a: 0, b: 0, c: 0, d: 0 } : randomEvent(sim.game, rng, t, log[log.length - 1] ?? null);
      log.push(e);
    }
    state = sim.game.step(state, sim.taps ? e !== null : e);
    if (sim.game.isOver(state)) return { state, t, over: true };
  }
  return { state, t, over: false };
}

function straight(sim: { game: ArcadeGame<any, any>; taps: boolean }, seed: number, rate: number, rng: Rng, limit = sim.game.runTicks): Run {
  const log: Log = [];
  const end = advance(sim, sim.game.init(seed), 0, limit, rate, rng, log);
  return { log, ticks: end.t, over: end.over, score: sim.game.score(end.state) };
}

function survive(sim: { game: ArcadeGame<any, any>; taps: boolean }, seed: number, rate: number, rng: Rng): Run {
  const { game } = sim;
  const start = Date.now();
  const spots = [{ state: structuredClone(game.init(seed)), t: 0, n: 0 }];
  let log: Log = [];
  let best: Run = { log: [], ticks: 0, over: false, score: 0 };
  let back = 0;
  while (true) {
    const at = spots[spots.length - 1]!;
    let next: { state: any; t: number; log: Log } | null = null;
    for (let i = 0; i < TRIES && !next; i++) {
      const tryLog = log.slice(0, at.n);
      // Some tries touch nothing, some a lot: a run mostly dies of the wrong amount of input.
      const end = advance(sim, structuredClone(at.state), at.t, Math.min(game.runTicks, at.t + SEGMENT), i === 0 ? 0 : rate * (0.3 + (i % 4) * 0.6), rng, tryLog);
      const done = end.t >= game.runTicks;
      if (end.t > best.ticks) best = { log: tryLog.slice(), ticks: end.t, over: end.over, score: game.score(end.state) };
      if (!end.over || done) next = { state: end.state, t: end.t, log: tryLog };
    }
    if (next) {
      log = next.log;
      if (next.t >= game.runTicks) return best;
      spots.push({ state: structuredClone(next.state), t: next.t, n: log.length });
    } else {
      back += 1;
      if (back > BACKTRACKS || Date.now() - start > MAX_MS_PER_RUN) return best;
      spots.length = Math.max(1, spots.length - (1 + (back % 6)));
    }
    if (Date.now() - start > MAX_MS_PER_RUN) return best;
  }
}

const seedOf = (p: PuzzleData): number => ("seed" in p ? Number((p as { seed: number }).seed) : 1);
const encode = (sim: { taps: boolean }, seed: number, run: Run) =>
  `${seed}|${run.score}|${sim.taps ? run.log.map((e) => e.t).join(",") : encodeInputEvents(run.log)}|${run.ticks}|`;

/** Puzzles with neither a fairness kit nor a check that sends whole answers on today's stamp through the grader. */
const OWN: Partial<Record<PuzzleType, (p: any) => [string, string][]>> = {
  commonground: (p) => {
    const right = p.cards.slice(1).map((card: number[], i: number) => ({ s: commonSymbol(p.cards[i], card), t: 400 + i * 480 }));
    const wrong = Array.from({ length: COMMON_GROUND_TAP_MAX }, (_, i) => ({ s: p.cards[0][i % p.cards[0].length], t: 100 + i * 99 }));
    return [["play", encodeCommonGroundTaps(right)], ["spam", encodeCommonGroundTaps(wrong)]];
  },
  cups: (p) => [["play", cupsKitLog(p, "perfect", 1)], ["spam", cupsKitLog(p, "spam", 1)]],
  wordthief: (p) => [["play", thiefKitLog(p, "near", 1)], ["spam", thiefKitLog(p, "spam", 1)]],
  balltrack: (p) => {
    const taps = p.solution.flatMap((v: number, i: number) => (v !== p.start[i] ? [{ k: "t" as const, i, t: 900 * (i + 1) }] : []));
    const goes = Array.from({ length: BTL_MAX_ACTIONS }, (_, i) => ({ k: "g" as const, t: 100 + i * 140 }));
    return [["play", encodeBtl([...taps, { k: "g", t: 9000 }])], ["spam", encodeBtl(goes)]];
  },
};

const cases: any[] = [];
const types = (only.length ? only : ACTIVE_PUZZLE_TYPES).filter((_, i) => i % part[1]! === part[0]! - 1) as PuzzleType[];
for (const type of types) {
  const engine = simFor(generatePuzzle(type, { bankSeed: 1 }) as PuzzleData) !== null;
  for (const level of LEVELS) {
    for (let deal = 0; deal < (engine ? DEALS : PUZZLE_DEALS); deal++) {
      const rng = makeRng(1000 * deal + 7 * LEVELS.indexOf(level) + type.length);
      const puzzle = generatePuzzle(type, { level, bankSeed: 4001 + deal * 977 }) as PuzzleData;
      const base = { type, category: puzzleInfo(type).category, level, deal, puzzle };
      const sim = simFor(puzzle);
      if (sim) {
        const seed = seedOf(puzzle);
        const runTicks = sim.game.runTicks;
        const add = (kind: string, run: Run) => cases.push({ ...base, kind, runTicks, ticks: run.ticks, over: run.over, score: run.score, inputs: run.log.length, answer: encode(sim, seed, run) });
        const tries: [string, () => Run][] = [
          ["idle", () => straight(sim, seed, 0, rng)],
          ["play", () => survive(sim, seed, deal ? 1 / 20 : 1 / 8, rng)],
          ["flood", () => straight(sim, seed, 1, rng)],
          ["both", () => survive(sim, seed, 0.9, rng)],
        ];
        for (const [kind, make] of tries) {
          try {
            add(kind, make());
          } catch (e) {
            console.log(`${type} ${level} ${kind}: ${String(e).slice(0, 140)}`);
          }
        }
      } else {
        const own = OWN[type];
        if (own) for (const [kind, answer] of own(puzzle)) cases.push({ ...base, kind, answer, msRemaining: 0 });
        const kit = KITS[type];
        if (!kit) continue;
        try {
          const limit = puzzleTimeLimitMs(puzzle);
          for (const [kind, skill, cut] of [["play", SKILLS.near, 1], ["slow", SKILLS.average, 0.6], ["cut", SKILLS.good, 0.25]] as const) {
            const steps = kit.play(puzzle, rng, skill, limit).steps.filter((x) => x.atMs <= limit);
            const last = steps[Math.max(0, Math.ceil(steps.length * cut) - 1)];
            if (last) cases.push({ ...base, kind, answer: last.answer, msRemaining: cut === 1 ? Math.max(0, limit - last.atMs) : 0 });
          }
          for (const spam of kit.spam(puzzle, rng, limit)) cases.push({ ...base, kind: "spam", answer: spam.answer, msRemaining: 0 });
        } catch (e) {
          console.log(`${type} ${level} kit: ${String(e).slice(0, 140)}`);
        }
      }
    }
  }
}
writeFileSync(out, JSON.stringify(cases));
console.log(`${cases.length} cases, ${new Set(cases.map((c) => c.type)).size} games`);
