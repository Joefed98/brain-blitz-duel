/**
 * Codebreaker's help and intro words (Dec 2026, codebreakerRev 1), in plain words from the numbers in codebreaker.ts,
 * codebreakerLevels.ts and standard/codebreakerRules.ts. instructions.ts lists them with every game's. Shared and pure.
 */
import type { PuzzleInstructions } from "./instructions";
import { CODEBREAKER_LEVELS } from "./codebreakerLevels";
import { codebreakerHelpScore } from "./standard/codebreakerRules";

/** A fresh copy each call (instructions.ts fills `{max}` into the copy it keeps). */
export function codebreakerInstructions(): PuzzleInstructions {
  const n = CODEBREAKER_LEVELS.normal;
  return {
    goal: "Crack the hidden colour code in as few tries as you can.",
    how: [
      { action: "Tap colours", detail: "from the tray to fill the lit row, then press Check." },
      { action: "A gold bead", detail: "is a right colour in the right place; a gold ring a right colour in the wrong place." },
      { action: "The marks never say which pegs:", detail: "read the rows together and crack it before the tries run out." },
      { action: "Long-press a colour", detail: "in the tray to strike it out, again to tick it as in the code. Notes are yours alone.", helpOnly: true },
      { action: "Tap a placed peg", detail: "to lift it out, or Clear the row.", helpOnly: true },
      { action: "Every peg has a shape", detail: "etched in the glass, so colour is never the only clue.", helpOnly: true },
      { action: "On a computer,", detail: "keys 1 to 8 pick colours, Backspace lifts the last peg, Enter checks.", helpOnly: true },
      { action: "Same code", detail: "for everyone.", helpOnly: true },
    ],
    score: codebreakerHelpScore(n.par, n.tries),
  };
}
