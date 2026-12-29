/**
 * Blueprint's help and intro words (Dec 2026, blueprintRev 1), in plain words from the numbers in blueprint.ts,
 * blueprintLevels.ts and standard/blueprintRules.ts. instructions.ts lists them with every game's. Shared and pure.
 */
import type { PuzzleInstructions } from "./instructions";
import { BLUEPRINT_MISSED_CHECK } from "./blueprint";
import { prePatternDec22Pinned } from "./patternDec22";
import { prePuzzlesBPinned } from "./puzzlesB";
import { blueprintHelpScore } from "./standard/blueprintRules";

/** A fresh copy each call (instructions.ts fills `{max}` into the copy it keeps). */
export function blueprintInstructions(): PuzzleInstructions {
  return prePuzzlesBPinned() || prePatternDec22Pinned() ? blueprintInstructionsBefore() : blueprintKeptInstructions();
}

/** blueprintRev 3 (26 Dec 2026, puzzlesB/blueprint.ts). */
function blueprintKeptInstructions(): PuzzleInstructions {
  return {
    goal: "Stack cubes to match every shadow.",
    how: [
      { action: "Tap a square", detail: "to add a cube. Flick a stack down, or tap Remove, to take one off." },
      { action: "Front, Side and Top", detail: "are the shadows to match. Yours fill them in: bright is right, hatched is missing, coral is too many." },
      { action: "A match is kept at once:", detail: "the shadows turn gold and nothing can undo it. Then lose cubes for more, down to par." },
      { action: "Done", detail: "ends the round once a match is kept. A match on par ends it for you, and at the buzzer your best match counts.", helpOnly: true },
      { action: "From Normal up", detail: "your shadows update only on Check until your first match; then they follow your build. A Check costs no points.", helpOnly: true },
      { action: "On Normal and Hard", detail: "tap one shadow card to light it: that view follows your build from the start. One lamp a puzzle.", helpOnly: true },
      { action: "One tall stack", detail: "can fill a peak in the front and the side at once. That is how to reach par.", helpOnly: true },
      { action: "Swipe the platform sideways", detail: "or tap a turn arrow to see its other sides. It only turns your view.", helpOnly: true },
      { action: "Expert", detail: "shows the front and the side only.", helpOnly: true },
      { action: "On a computer,", detail: "the arrows pick a square, Space adds a cube, Backspace removes one, Z undoes, Enter checks or ends.", helpOnly: true },
      { action: "Same shadows", detail: "for everyone.", helpOnly: true },
    ],
    score: blueprintHelpScore(false),
  };
}

function blueprintInstructionsBefore(): PuzzleInstructions {
  return {
    goal: "Stack cubes to match every shadow.",
    how: [
      { action: "Tap a square", detail: "to add a cube there; Remove takes the top cube off the gold stack." },
      { action: "Front, Side and Top", detail: "are the shadows to match. Yours fill them in: bright is right, hatched is missing, coral is too many." },
      ...(prePatternDec22Pinned() ? [] : [{ action: "Swipe the platform", detail: "or tap a turn arrow to see its other sides. It only turns your view.", helpOnly: true }]),
      { action: "Press Check", detail: "when every shadow matches. Many stacks work: fewer cubes score more." },
      prePatternDec22Pinned()
        ? { action: "From Normal up", detail: `your shadows update only on Check, and a Check that misses costs ${BLUEPRINT_MISSED_CHECK}.`, helpOnly: true }
        : { action: "From Normal up", detail: "your shadows update only on Check. A Check that misses costs no points, only time.", helpOnly: true },
      ...(prePatternDec22Pinned() ? [] : [{ action: "Undo and Remove are free:", detail: "only the cubes standing at the end count.", helpOnly: true }]),
      { action: "On Normal and Hard", detail: "tap one shadow card to light it: that view stays live for the rest of the puzzle. One lamp a puzzle.", helpOnly: true },
      { action: "Swipe the platform", detail: "or tap a turn arrow to see its other sides. It only turns your view.", helpOnly: true },
      { action: "Expert", detail: "shows the front and the side only.", helpOnly: true },
      { action: "On a computer,", detail: "the arrows pick a square, Space adds a cube, Backspace removes one, Z undoes, Enter checks.", helpOnly: true },
      { action: "Same shadows", detail: "for everyone.", helpOnly: true },
    ],
    score: blueprintHelpScore(false),
  };
}
