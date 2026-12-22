/**
 * Blueprint's help and intro words (Dec 2026, blueprintRev 1), in plain words from the numbers in blueprint.ts,
 * blueprintLevels.ts and standard/blueprintRules.ts. instructions.ts lists them with every game's. Shared and pure.
 */
import type { PuzzleInstructions } from "./instructions";
import { BLUEPRINT_MISSED_CHECK } from "./blueprint";
import { prePatternDec22Pinned } from "./patternDec22";
import { blueprintHelpScore } from "./standard/blueprintRules";

/** A fresh copy each call (instructions.ts fills `{max}` into the copy it keeps). */
export function blueprintInstructions(): PuzzleInstructions {
  return {
    goal: "Build a stack of cubes that casts the shadows you are shown.",
    how: [
      { action: "Tap a column", detail: "to add a cube to it; Remove takes the picked column's top cube off." },
      { action: "Front, Side and Top", detail: "are the goal's shadows. Yours sit beside them." },
      { action: "Press Check", detail: "when every shadow matches. Many stacks work: fewer cubes score more." },
      prePatternDec22Pinned()
        ? { action: "From Normal up", detail: `your shadows update only on Check, and a Check that misses costs ${BLUEPRINT_MISSED_CHECK}.`, helpOnly: true }
        : { action: "From Normal up", detail: "your shadows update only on Check. A Check that misses costs no points, only time.", helpOnly: true },
      ...(prePatternDec22Pinned() ? [] : [{ action: "Undo and Remove are free:", detail: "only the cubes standing at the end count.", helpOnly: true }]),
      { action: "On Normal and Hard", detail: "tap one shadow card to light it: that view stays live for the rest of the puzzle. One lamp a puzzle.", helpOnly: true },
      { action: "Expert", detail: "shows the front and the side only.", helpOnly: true },
      { action: "On a computer,", detail: "the arrows pick a column, Space adds a cube, Backspace removes one, Z undoes, Enter checks.", helpOnly: true },
      { action: "Same shadows", detail: "for everyone.", helpOnly: true },
    ],
    score: blueprintHelpScore(false),
  };
}
