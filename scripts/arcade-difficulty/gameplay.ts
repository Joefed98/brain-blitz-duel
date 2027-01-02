/**
 * A re-tuned Sports game's proof for arcade-difficulty-check from a GameplayProof (scripts/sports-gameplay/proof.ts): the
 * game's own oracle on every dealt seed, its log as the phone sends it.
 */
import type { Proof } from "./proof";
import { phoneAnswer, type GameplayProof } from "../sports-gameplay/proof";

export const fromGameplay = (p: GameplayProof, before: number): Proof => ({
  type: p.type as Proof["type"],
  field: p.field,
  rev: p.rev,
  before,
  count: (level) => p.seeds(level).length,
  win: (level, n) => {
    const seed = p.seeds(level)[n]!;
    const puzzle = p.puzzle(level, seed);
    const events = p.oracle(level, seed);
    if (!events) return { puzzle, raw: "" };
    return { puzzle, raw: phoneAnswer(p, level, puzzle, events).raw };
  },
  ...(p.levels ? { levels: p.levels } : {}),
  holds: (level, puzzle) => p.seeds(level).includes(puzzle.seed),
});
