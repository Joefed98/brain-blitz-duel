/** What each re-tuned game hands arcade-difficulty-check (scripts/arcade-difficulty/proofs/<type>.ts exports `proof`). */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { generatePuzzle } from "../../src/lib/duel/generate.server";
import { withSeededRandom } from "../../src/lib/duel/random";
import type { PuzzleData, PuzzleType } from "../../src/lib/duel/types";
import type { DealPin } from "../../src/lib/duel/dealEra";
import type { Level } from "../../src/lib/levels/levels";

export interface Proof {
  type: PuzzleType;
  /** The stamp's field, the stamp rooms deal now and the one they dealt before the difficulty pass, by level. */
  field: string;
  rev: number;
  before: number | Readonly<Record<Level, number>>;
  /** The era that deals the stamp before, where it is not arcadePreDifficulty (the four races of 31 Dec 2026 have their own). */
  pin?: DealPin;
  /** Where the rounds on the stamp before are stored, where not in arcade-difficulty-legacy.json.gz (race-levels-legacy-record.ts). */
  legacy?: string;
  /** How many deals a level has, and the winning log of the n-th, on the puzzle a room would hold. */
  count: (level: Level) => number;
  win: (level: Level, n: number) => { puzzle: PuzzleData; raw: string };
  /** The seed (or other identity) of the n-th deal as rooms deal it, to prove that the proved list is the dealt one. */
  holds: (level: Level, puzzle: any) => boolean;
  /** The sim's settings off Normal, where gameLevels.ts keeps a copy of them (compared exactly). */
  levels?: Readonly<Record<Level, unknown>>;
  /** What else the stamp promises (a touch kept, say), on built states. */
  also?: (ok: (cond: boolean, label: string) => void) => void;
}

/** The puzzle a room holds at a level, with another seed of the same list. */
export function dealtWith(type: PuzzleType, level: Level, over: Record<string, unknown>): PuzzleData {
  const p = withSeededRandom(1, () => generatePuzzle(type, { bankSeed: 1, ...(level !== "normal" ? { level } : {}) }));
  return { ...p, ...over } as unknown as PuzzleData;
}
