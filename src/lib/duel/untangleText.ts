/**
 * Untangle's help and intro words (Dec 2026, untangleRev 1), in plain words from the numbers in untangle.ts,
 * untangleLevels.ts and standard/untangleRules.ts. instructions.ts lists them with every game's. Shared and pure.
 */
import type { PuzzleInstructions } from "./instructions";
import { untangleHelpScore } from "./standard/untangleRules";

/** A fresh copy each call (instructions.ts fills `{max}` into the copy it keeps). */
export function untangleInstructions(): PuzzleInstructions {
  return {
    goal: "Drag the beads until no two threads cross.",
    how: [
      { action: "Drag a bead", detail: "and its threads follow it. Crossed threads turn red, with a knot where they cross." },
      { action: "One drag is one move.", detail: "Undo takes the last move back and Reset all of them; both are free." },
      { action: "It ends", detail: "the moment no threads cross. Par is the fewest drags that can do it." },
      { action: "From Normal up", detail: "some beads are pinned (steel, with a pin head): they cannot move.", helpOnly: true },
      { action: "On a computer,", detail: "drag with the mouse; Z undoes and R resets.", helpOnly: true },
      { action: "Same beads", detail: "for everyone.", helpOnly: true },
    ],
    score: untangleHelpScore(),
  };
}
