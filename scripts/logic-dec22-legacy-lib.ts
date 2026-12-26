/** The deals and graded plays of the Logic gameplay build's legacy fixtures (see logic-dec22-legacy-record.ts). Script-only. */
import { generatePuzzle, gradeAnswer } from "../src/lib/duel/generate.server";
import { puzzleTimeLimitMs } from "../src/lib/duel/registry";
import { withSeededRandom } from "../src/lib/duel/random";
import type { PuzzleData, PuzzleType } from "../src/lib/duel/types";
import { minesweeperGameFor } from "../src/lib/arcade/minesweeper";
import { bot as minesBot } from "./arcade-skill-bands/bots/minesweeper";
import { Human } from "./arcade-skill-bands/human";
import { encodeOracle } from "./cards-board-oracles";
import { SKILLS, hashText, makeRng } from "./puzzle-fairness/kit";
import { KITS } from "./puzzle-fairness/kits";
import { sentAnswer } from "./standard-lib";

export const LEGACY_LEVELS = [null, "easy", "hard", "expert"] as const;
export const LEGACY_SEEDS = [11, 207, 5003] as const;
const PLAYERS = ["average", "good", "near"] as const;

export interface LegacyCase {
  answer: string;
  msRemaining: number;
  graded: unknown;
}
export interface LegacyEntry {
  level: string | null;
  seed: number;
  puzzle: PuzzleData;
  cases: LegacyCase[];
}

/** A grade as stored: undefined fields dropped, and nothing that depends on the machine. */
export const storedGrade = (g: unknown): unknown =>
  JSON.parse(JSON.stringify(g, (k, v) => (k === "replayMs" || k === "arcadeDiag" ? undefined : v)));

export function legacyDeal(type: PuzzleType, level: string | null, seed: number): PuzzleData {
  return withSeededRandom(seed, () => generatePuzzle(type, { bankSeed: seed, ...(level ? { level: level as never } : {}) }));
}

/** Minefield (an engine game, no kit): the skill-band bots' runs as a phone sends them. */
function minesRuns(puzzle: PuzzleData): string[] {
  const { seed, minesRev: rev } = puzzle as { seed: number; minesRev: number };
  return (["weak", "average", "good", "elite"] as const).map((who) =>
    encodeOracle(seed, minesBot({ game: minesweeperGameFor(rev), seed, rev, human: new Human("minesweeper", seed, who) }).events ?? [], "minesweeper", rev));
}

export function legacyEntries(type: PuzzleType): LegacyEntry[] {
  const kit = KITS[type];
  const out: LegacyEntry[] = [];
  for (const level of LEGACY_LEVELS)
    for (const seed of LEGACY_SEEDS) {
      const puzzle = legacyDeal(type, level, seed);
      const limit = puzzleTimeLimitMs(puzzle);
      const cases: LegacyCase[] = [];
      const add = (answer: string, msRemaining: number) => cases.push({ answer, msRemaining, graded: storedGrade(gradeAnswer(puzzle, answer, msRemaining)) });
      add("", 0);
      if (type === "minesweeper") for (const answer of minesRuns(puzzle)) add(answer, 0);
      if (kit) {
        add(kit.nothing(puzzle), 0);
        for (const s of kit.spam(puzzle, makeRng(hashText(`dec22:${type}:${seed}`)), limit).slice(0, 2)) add(s.answer, 0);
        for (const who of PLAYERS) {
          const skill = SKILLS[who];
          const play = kit.play(puzzle, makeRng(hashText(`dec22:${type}:${seed}:${who}`)), skill, limit);
          const steps = play.steps.filter((s) => s.atMs <= limit);
          if (!steps.length) continue;
          const last = steps[steps.length - 1]!;
          const half = steps.slice(0, Math.max(1, steps.length >> 1));
          add(play.timed ? last.answer : sentAnswer(puzzle, steps), Math.max(0, limit - last.atMs));
          add(play.timed ? half[half.length - 1]!.answer : sentAnswer(puzzle, half), 0);
          add(last.answer, Math.max(0, limit - last.atMs));
        }
      }
      out.push({ level, seed, puzzle, cases });
    }
  return out;
}
