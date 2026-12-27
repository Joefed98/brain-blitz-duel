/**
 * Puzzles B (26 Dec 2026, src/lib/duel/puzzlesB.ts): how claude/gameplay-batch-dec22 at 580bb7eef dealt and graded
 * Blueprint, Heave, Pipeline, Turntable, Codebreaker and Trail just before it. scripts/puzzles-b-legacy-record.ts wrote
 * the fixture once, on that tree; puzzles-b-legacy-check proves the stamp before still deals (with the `prePuzzlesB`
 * pin) and grades every recorded answer exactly as then. Never re-record it.
 */
import { generatePuzzle } from "../src/lib/duel/generate.server";
import { DEAL_PINS, setDealPin, type DealPin } from "../src/lib/duel/dealEra";
import { encodePipesLog, quarterTurns, runPipes, type PipesEvent } from "../src/lib/duel/pipesValve";
import { withSeededRandom } from "../src/lib/duel/random";
import { puzzleTimeLimitMs } from "../src/lib/duel/registry";
import { encodeGear, type GearAction } from "../src/lib/duel/ringsGear";
import type { PipesPuzzleData, PuzzleData, PuzzleType, RingsPuzzleData } from "../src/lib/duel/types";
import { LEVELS, SKILLS, hashText, makeRng, type Step } from "./puzzle-fairness/kit";
import { KITS } from "./puzzle-fairness/kits";
import { sentAnswer } from "./standard-lib";

export const LEGACY_FIXTURE = "scripts/fixtures/puzzles-b-legacy.json.gz";
export const LEGACY_TYPES = ["blueprint", "push", "pipes", "rings", "codebreaker", "trail"] as const satisfies readonly PuzzleType[];
export type LegacyType = (typeof LEGACY_TYPES)[number];
export const LEGACY_LEVELS = ["easy", "normal", "hard", "expert"] as const;
export type LegacyLevel = (typeof LEGACY_LEVELS)[number];
export const LEGACY_SEEDS = [26_120, 26_137, 26_154, 26_171];

export interface LegacyCase {
  type: LegacyType;
  level: LegacyLevel;
  seed: number;
  puzzle: PuzzleData;
  answers: { label: string; answer: string; msLeft: number; graded: unknown }[];
}

/** A room's deal at a level, as rooms seed it. */
export function dealAt(type: PuzzleType, level: LegacyLevel, seed: number): PuzzleData {
  return withSeededRandom(seed, () => generatePuzzle(type, { unblockRow: null, bankSeed: seed, ...(level === "normal" ? {} : { level }) }));
}

/** Runs `fn` with this batch's stamps pinned off (nothing to pin on the tree the fixture was recorded on). */
export function beforePuzzlesB<T>(fn: () => T): T {
  const pin = "prePuzzlesB" as DealPin;
  if (!(pin in DEAL_PINS)) return fn();
  const was = setDealPin(pin, true);
  try {
    return fn();
  } finally {
    setDealPin(pin, was);
  }
}

/** Whole, half-done, wasteful and empty play, at two paces, from the fairness kits or (Pipeline, Turntable) built here. */
export function legacyAnswers(puzzle: PuzzleData, seed: number): { label: string; answer: string; msLeft: number }[] {
  const limit = puzzleTimeLimitMs(puzzle);
  if (puzzle.type === "pipes") return pipesAnswers(puzzle as PipesPuzzleData, seed, limit);
  if (puzzle.type === "rings") return ringsAnswers(puzzle as RingsPuzzleData, seed, limit);
  const kit = KITS[puzzle.type]!;
  const out: { label: string; answer: string; msLeft: number }[] = [{ label: "nothing", answer: kit.nothing(puzzle), msLeft: 0 }];
  for (const spam of kit.spam(puzzle, makeRng(hashText(`${puzzle.type}:puzzles-b:${seed}`)), limit).slice(0, 2)) out.push({ label: `spam ${spam.label}`, answer: spam.answer, msLeft: 0 });
  for (const level of LEVELS) {
    const play = kit.play(puzzle, makeRng(hashText(`${puzzle.type}:puzzles-b:${seed}:${level}`)), SKILLS[level], limit);
    const inTime = play.steps.filter((x) => x.atMs <= limit);
    for (const [name, at] of [["middle", Math.floor(inTime.length / 2)], ["last", inTime.length - 1]] as const) {
      const step = inTime[at];
      if (!step) continue;
      out.push({ label: `${level} ${name}`, answer: sentAnswer(puzzle, inTime.slice(0, at + 1)), msLeft: Math.max(0, limit - step.atMs) });
    }
  }
  return out;
}

/** Pipeline's event log: dry then opened, opened early, spilled, wasteful, reset and never opened. */
function pipesAnswers(p: PipesPuzzleData, seed: number, limit: number): { label: string; answer: string; msLeft: number }[] {
  const rng = makeRng(hashText(`pipes:puzzles-b:${seed}`));
  const line: { cell: number; dir: 1 | -1 }[] = [];
  p.tiles.forEach((tile, cell) => {
    const to = (p.solution?.[cell] ?? tile.sides) & 15;
    const n = quarterTurns(tile.sides, to);
    const cw = runPipes(p, Array.from({ length: n }, () => ({ t: 0, k: "turn", cell, dir: 1 }) as PipesEvent), 0).sides[cell] === to;
    for (let k = 0; k < n; k++) line.push({ cell, dir: cw ? 1 : -1 });
  });
  const out: { label: string; answer: string; msLeft: number }[] = [{ label: "nothing", answer: "", msLeft: 0 }];
  const plays: [label: string, waste: number, share: number, pace: number, openAt: number | null, reset: boolean][] = [
    ["dry, then opened", 0, 1, 500, Infinity, false], ["opened at once", 0, 1, 300, 0, false], ["opened at 20 s", 0, 1, 700, 20_000, false],
    ["wasteful", 9, 1, 500, Infinity, false], ["half, spilled", 2, 0.5, 700, Infinity, false], ["never opened", 0, 1, 500, null, false], ["reset", 4, 0.7, 600, 25_000, true],
  ];
  for (const [label, waste, share, pace, openAt, reset] of plays) {
    const log: PipesEvent[] = [];
    let t = 0;
    let opened = false;
    const put = (e: { k: "turn"; cell: number; dir: 1 | -1 } | { k: "open" | "reset" }) => log.push({ ...e, t: (t += pace) } as PipesEvent);
    const open = () => { if (!opened && openAt !== null && t >= openAt) { opened = true; put({ k: "open" }); } };
    for (let k = 0; k < waste; k++) { open(); put({ k: "turn", cell: rng.below(p.tiles.length), dir: rng.chance(0.5) ? 1 : -1 }); }
    if (reset) put({ k: "reset" });
    for (const m of line.slice(0, Math.ceil(line.length * share))) { open(); put({ k: "turn", ...m }); }
    if (!opened && openAt !== null) put({ k: "open" });
    const inTime = log.filter((e) => e.t <= limit);
    const water = runPipes(p, inTime, limit);
    out.push({ label, answer: encodePipesLog(water.sides, inTime), msLeft: water.filledAt === null ? 0 : Math.max(0, limit - water.filledAt) });
  }
  return out;
}

/** Turntable's gear log: the par line whole and cut short, with wasted turns, Undo and Reset. */
function ringsAnswers(p: RingsPuzzleData, seed: number, limit: number): { label: string; answer: string; msLeft: number }[] {
  const rng = makeRng(hashText(`rings:puzzles-b:${seed}`));
  const out: { label: string; answer: string; msLeft: number }[] = [{ label: "nothing", answer: "", msLeft: 0 }];
  const plays: [string, number, number, number][] = [["par fast", 0, 1, 1], ["par slow", 0, 1, 3], ["waste", 3, 1, 1.5], ["waste a lot", 14, 1, 1], ["half", 0, 0.5, 1], ["most", 2, 0.85, 2], ["one", 0, 0.01, 1]];
  for (const [label, waste, share, pace] of plays) {
    const line = (p.solution ?? []).map((m) => ({ k: m % 2 ? ("r" as const) : ("l" as const), i: m >> 1 }));
    const acts: GearAction[] = [];
    const t = () => Math.round(1_500 * pace * (acts.length + 1));
    for (let k = 0; k < waste; k++) {
      acts.push({ k: rng.chance(0.5) ? "l" : "r", i: rng.below(3), t: t() });
      if (k % 3 !== 2) acts.push({ k: k % 2 ? "x" : "u", t: t() });
    }
    if (waste) acts.push({ k: "x", t: t() });
    for (const m of line.slice(0, Math.max(1, Math.ceil(line.length * share)))) acts.push({ ...m, t: t() });
    const steps: Step[] = acts.map((a, i) => ({ answer: encodeGear(acts.slice(0, i + 1)), atMs: a.t })).filter((x) => x.atMs <= limit);
    const last = steps[steps.length - 1]!;
    out.push({ label, answer: sentAnswer(p as PuzzleData, steps), msLeft: Math.max(0, limit - last.atMs) }, { label: `${label} no timeline`, answer: last.answer, msLeft: 0 });
  }
  return out;
}
