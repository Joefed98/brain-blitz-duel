/**
 * What each Arcade · Sports game's agreed-gameplay stamp (22 Dec 2026, docs/gameplay/README.md) brings to the shared
 * tools: sports-gameplay-deal.ts writes its proved deal, sports-gameplay-check.ts proves it. A proof run is the game's
 * oracle, played under the real clock and input limits, encoded as the phone sends it (a checkpoint every interval) and
 * graded by the server's own gradeAnswer.
 */
import { checkInputEvents, encodeInputEvents, type ArcadeGame, type ArcadeInputEvent } from "../../src/lib/arcade/engine";
import { gradeAnswer } from "../../src/lib/duel/gradeAnswer.server";
import type { PuzzleData } from "../../src/lib/duel/types";
import type { StdPart, StdSpec } from "../../src/lib/arcade/arcadeStandard";
import { roomSeed } from "../arcade-skill-bands/games";

export type Level = "easy" | "normal" | "hard" | "expert";
export const LEVELS: readonly Level[] = ["easy", "normal", "hard", "expert"];
/** No input sooner than this after what it answers (0.25 s; scripts/arcade-skill-bands HUMAN_LIMITS). */
export const REACT_TICKS = 15;

/* eslint-disable @typescript-eslint/no-explicit-any */
export interface GameplayProof {
  type: string;
  field: string;
  rev: number;
  /** The era pin that deals this stamp once the game has a newer one. */
  laterPin?: import("../../src/lib/duel/dealEra").DealPin;
  /** The newer stamp has its own level settings: gameLevels.ts mirrors those, so this proof does not read them. */
  laterLevels?: true;
  spec: StdSpec;
  /** The sim a level plays on. */
  game: (level: Level, puzzle: PuzzleData) => ArcadeGame<any, ArcadeInputEvent | null>;
  checkpoint: (state: any) => any;
  keys: readonly string[];
  interval: number;
  parts: (state: any) => StdPart[] | null;
  /** The dealt puzzle on a seed (level stamped only off Normal). */
  puzzle: (level: Level, seed: number) => PuzzleData;
  /** The flawless run's inputs, or null when the oracle finds none on this seed. */
  oracle: (level: Level, seed: number) => ArcadeInputEvent[] | null;
  /** Seeds rooms can deal at a level (the proved deal's, or the bank's). */
  seeds: (level: Level) => readonly number[];
  /** What the deal stamps beside a seed (numbers the generated file keeps with it); null drops the seed. Absent: nothing. */
  extras?: (level: Level, seed: number) => readonly number[] | null;
  extrasNote?: string;
  /** The generated deal file and its export's stem, and how many candidate seeds a level tries. */
  dealFile?: string;
  dealName?: string;
  candidates?: number;
  /** The level settings the sim reads, and their mirror in gameLevels.ts (compared exactly). */
  levels?: Readonly<Record<Level, unknown>>;
  /** The game's own assertions on the page's rules. */
  rules: (ok: (cond: boolean, label: string) => void) => void;
}

/** A run as the phone sends it: events, end tick, a checkpoint every interval. */
export function phoneAnswer(p: GameplayProof, level: Level, puzzle: PuzzleData, events: readonly ArcadeInputEvent[]): { raw: string; state: any } {
  const game = p.game(level, puzzle);
  const seed = (puzzle as { seed: number }).seed;
  const at = new Map(events.map((e) => [e.t, e]));
  let s = game.init(seed) as any;
  const cps: string[] = [];
  let tick = 0;
  while (!game.isOver(s) && tick < game.runTicks) {
    tick += 1;
    s = game.step(s, at.get(tick) ?? null);
    if (tick % p.interval === 0) {
      const c = p.checkpoint(s);
      cps.push(p.keys.map((k) => c[k] ?? 0).join(":"));
    }
  }
  return { raw: `${seed}|${game.score(s)}|${encodeInputEvents([...events])}|${tick}|${cps.join(",")}`, state: s };
}

export interface ProofRun {
  score: number;
  flagged: boolean;
  legal: boolean;
  ticks: number;
  events: number;
  state: any;
}

/** The oracle's run on a dealt puzzle through the server's grade. */
export function proofRun(p: GameplayProof, level: Level, seed: number): ProofRun {
  const puzzle = p.puzzle(level, seed);
  const events = p.oracle(level, seed);
  if (!events) return { score: 0, flagged: false, legal: false, ticks: 0, events: 0, state: null };
  const game = p.game(level, puzzle);
  const legal = checkInputEvents(events, game.runTicks, game.inputRanges ?? []).ok;
  const { raw, state } = phoneAnswer(p, level, puzzle, events);
  const g = gradeAnswer(puzzle, raw, 0) as { score: number; extra?: { flagged?: boolean } };
  return { score: g.score, flagged: Boolean(g.extra?.flagged), legal, ticks: state.tick, events: events.length, state };
}

export const reaches200 = (r: ProofRun) => r.score === 200 && !r.flagged && r.legal;

/** Candidate seeds: the tuning seeds 0-59, then fresh ones from 10000 (roomSeed), the same for every level. */
export const candidateSeeds = (n: number): number[] => Array.from({ length: n }, (_, i) => roomSeed(i < 60 ? i : 10000 + i - 60));

export async function proofFor(type: string): Promise<GameplayProof> {
  return ((await import(`./${type}.ts`)) as { proof: GameplayProof }).proof;
}
