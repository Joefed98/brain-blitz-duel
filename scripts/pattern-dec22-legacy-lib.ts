/**
 * The Pattern gameplay build of 22 Dec 2026 (docs/gameplay/, src/lib/duel/patternDec22.ts): how main 73e2e2bc2 dealt and
 * graded the twelve Pattern games just before it. scripts/pattern-dec22-legacy-record.ts wrote the fixture once, on that
 * tree; each game's own check calls `legacyProblems` to prove its older stamp still deals (with `pinPrePatternDec22`) and
 * grades every recorded answer exactly as main did. Never re-record it.
 */
import { gunzipSync } from "node:zlib";
import { readFileSync } from "node:fs";
import { generatePuzzle, gradeAnswer } from "../src/lib/duel/generate.server";
import { DEAL_PINS, setDealPin, type DealPin } from "../src/lib/duel/dealEra";
import { withSeededRandom } from "../src/lib/duel/random";
import { puzzleTimeLimitMs } from "../src/lib/duel/registry";
import type { TrioPuzzleData } from "../src/lib/duel/trio";
import type { PuzzleData, PuzzleType } from "../src/lib/duel/types";
import { KITS } from "./puzzle-fairness/kits";
import { encodePipesTurnAnswer, pipesAfterTurns, type PipesTurn } from "../src/lib/duel/depth4/pipesTaps";
import { rotateMask, tileOpenings } from "../src/lib/duel/logic";
import { encodeGear, type GearAction } from "../src/lib/duel/ringsGear";
import type { PipesPuzzleData, RingsPuzzleData } from "../src/lib/duel/types";
import { LEVELS, SKILLS, hashText, makeRng, type Step } from "./puzzle-fairness/kit";
import { KIT_LEVELS, trioKitLog } from "./snap-trio-kits";
import { sentAnswer } from "./standard-lib";

export const LEGACY_FIXTURE = "scripts/fixtures/pattern-dec22-legacy.json.gz";
export const LEGACY_TYPES = ["push", "gravity", "pipes", "blockparty", "unblock", "iceslide", "laser", "flow", "trio", "blueprint", "untangle", "rings"] as const satisfies readonly PuzzleType[];
export const LEGACY_LEVELS = ["easy", "normal", "hard", "expert"] as const;
export type LegacyLevel = (typeof LEGACY_LEVELS)[number];
export const LEGACY_SEEDS = [22_120, 22_137, 22_154];

export interface LegacyCase {
  type: PuzzleType;
  level: LegacyLevel;
  seed: number;
  puzzle: PuzzleData;
  answers: { label: string; answer: string; msLeft: number; graded: unknown }[];
}

/** A room's deal at a level, as rooms seed it. */
export function dealAt(type: PuzzleType, level: LegacyLevel, seed: number): PuzzleData {
  const p = withSeededRandom(seed, () => generatePuzzle(type, { unblockRow: null, bankSeed: seed, ...(level === "normal" ? {} : { level }) }));
  // Lightbender's stats carry the wall-clock time its live board took: never the same twice.
  const stats = (p as { stats?: { generationMs?: number } }).stats;
  return stats?.generationMs === undefined ? p : ({ ...p, stats: { ...stats, generationMs: 0 } } as PuzzleData);
}

/** Runs `fn` with this build's stamps pinned off (nothing to pin on the tree the fixture was recorded on). */
export function beforeDec22<T>(fn: () => T): T {
  const pin = "prePatternDec22" as DealPin;
  if (!(pin in DEAL_PINS)) return fn();
  const was = setDealPin(pin, true);
  try {
    return fn();
  } finally {
    setDealPin(pin, was);
  }
}

export function legacyAnswers(puzzle: PuzzleData, seed: number): { label: string; answer: string; msLeft: number }[] {
  const limit = puzzleTimeLimitMs(puzzle);
  if (puzzle.type === "trio") return KIT_LEVELS.map((k) => ({ label: k, answer: trioKitLog(puzzle as TrioPuzzleData, k, seed), msLeft: 0 }));
  // The fairness kits play Pipeline and Turntable's retired answers, so their real logs are built here.
  if (puzzle.type === "pipes" || puzzle.type === "rings") return ownAnswers(puzzle, seed, limit);
  const kit = KITS[puzzle.type]!;
  const out: { label: string; answer: string; msLeft: number }[] = [{ label: "nothing", answer: kit.nothing(puzzle), msLeft: 0 }];
  for (const spam of kit.spam(puzzle, makeRng(hashText(`${puzzle.type}:dec22:${seed}`)), limit).slice(0, 2)) out.push({ label: `spam ${spam.label}`, answer: spam.answer, msLeft: 0 });
  for (const level of LEVELS) {
    const play = kit.play(puzzle, makeRng(hashText(`${puzzle.type}:dec22:${seed}:${level}`)), SKILLS[level], limit);
    const inTime = play.steps.filter((x) => x.atMs <= limit);
    for (const [name, at] of [["middle", Math.floor(inTime.length / 2)], ["last", inTime.length - 1]] as const) {
      const step = inTime[at];
      if (!step) continue;
      const answer = sentAnswer(puzzle, inTime.slice(0, at + 1));
      out.push({ label: `${level} ${name}`, answer, msLeft: Math.max(0, limit - step.atMs) });
    }
  }
  return out;
}

/** Pipeline's turn log and Turntable's gear log: the par line whole and cut short, with wasted turns, Undo and Reset. */
function ownAnswers(puzzle: PuzzleData, seed: number, limit: number): { label: string; answer: string; msLeft: number }[] {
  const rng = makeRng(hashText(`${puzzle.type}:dec22:${seed}`));
  const out: { label: string; answer: string; msLeft: number }[] = [{ label: "nothing", answer: "", msLeft: 0 }];
  const plays: [string, number, number, number][] = [["par fast", 0, 1, 1], ["par slow", 0, 1, 3], ["waste", 3, 1, 1.5], ["waste a lot", 14, 1, 1], ["half", 0, 0.5, 1], ["most", 2, 0.85, 2], ["one", 0, 0.01, 1]];
  for (const [label, waste, share, pace] of plays) {
    const steps: Step[] = [];
    if (puzzle.type === "pipes") {
      const p = puzzle as PipesPuzzleData;
      const line: PipesTurn[] = [];
      p.tiles.forEach((tile, cell) => {
        const want = (p.solution?.[cell] ?? tileOpenings(tile)) & 15;
        const n = [0, 1, 2, 3].find((t) => rotateMask(tileOpenings(tile), t) === want)!;
        if (n === 3) line.push({ cell, turn: 3 });
        else for (let k = 0; k < n; k++) line.push({ cell, turn: 1 });
      });
      const turns: PipesTurn[] = [];
      for (let k = 0; k < waste; k++) {
        const cell = rng.below(p.tiles.length);
        turns.push({ cell, turn: 1 }, { cell, turn: 3 });
      }
      turns.push(...line.slice(0, Math.max(1, Math.ceil(line.length * share))));
      turns.forEach((_, i) => steps.push({ answer: encodePipesTurnAnswer(pipesAfterTurns(p.tiles, turns.slice(0, i + 1)), turns.slice(0, i + 1)), atMs: Math.round(700 * pace * (i + 1)) }));
    } else {
      const p = puzzle as RingsPuzzleData;
      const line = (p.solution ?? []).map((m) => ({ k: m % 2 ? ("r" as const) : ("l" as const), i: m >> 1 }));
      const acts: GearAction[] = [];
      const t = () => Math.round(1_500 * pace * (acts.length + 1));
      for (let k = 0; k < waste; k++) {
        acts.push({ k: rng.chance(0.5) ? "l" : "r", i: rng.below(3), t: t() });
        if (k % 3 !== 2) acts.push({ k: k % 2 ? "x" : "u", t: t() });
      }
      if (waste) acts.push({ k: "x", t: t() });
      for (const m of line.slice(0, Math.max(1, Math.ceil(line.length * share)))) acts.push({ ...m, t: t() });
      acts.forEach((_, i) => steps.push({ answer: encodeGear(acts.slice(0, i + 1)), atMs: acts[i]!.t }));
    }
    const inTime = steps.filter((x) => x.atMs <= limit);
    const last = inTime[inTime.length - 1]!;
    out.push({ label, answer: sentAnswer(puzzle, inTime), msLeft: Math.max(0, limit - last.atMs) }, { label: `${label} no timeline`, answer: last.answer, msLeft: 0 });
  }
  return out;
}

const plain = (v: unknown) => JSON.stringify(v);

let fixture: LegacyCase[] | null = null;
export function legacyCases(type: PuzzleType): LegacyCase[] {
  fixture ??= JSON.parse(gunzipSync(readFileSync(LEGACY_FIXTURE)).toString("utf8")) as LegacyCase[];
  return fixture.filter((c) => c.type === type);
}

/** Every way today's tree differs from main for this game's older stamp (empty: identical), and how much was compared. */
export function legacyProblems(type: PuzzleType): { problems: string[]; deals: number; answers: number } {
  const problems: string[] = [];
  let answers = 0;
  const cases = legacyCases(type);
  for (const c of cases) {
    const again = beforeDec22(() => dealAt(type, c.level, c.seed));
    if (plain(again) !== plain(c.puzzle)) problems.push(`${type} ${c.level} ${c.seed}: the pinned deal differs`);
    for (const a of c.answers) {
      answers++;
      const g = gradeAnswer(c.puzzle, a.answer, a.msLeft);
      if (plain(g) !== plain(a.graded)) problems.push(`${type} ${c.level} ${c.seed} ${a.label}: graded differently (${g.score} against ${(a.graded as { score: number }).score})`);
    }
  }
  return { problems, deals: cases.length, answers };
}
