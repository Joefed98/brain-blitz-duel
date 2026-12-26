/**
 * Untangle's help and intro words (Dec 2026, untangleRev 1), in plain words from the numbers in untangle.ts,
 * untangleLevels.ts and standard/untangleRules.ts. instructions.ts lists them with every game's. Shared and pure.
 */
import type { PuzzleInstructions } from "./instructions";
import { prePatternDec22Pinned } from "./patternDec22";
import { untangleHelpScore } from "./standard/untangleRules";

/** A fresh copy each call (instructions.ts fills `{max}` into the copy it keeps). */
export function untangleInstructions(): PuzzleInstructions {
  if (!prePatternDec22Pinned())
    return {
      goal: "Move the beads until no two threads cross.",
      how: [
        { action: "Drag a bead", detail: "and its threads follow it. Or tap a bead, then tap where it goes." },
        { action: "It ends", detail: "when you let go with no threads crossing; passing through on the way doesn’t count." },
        { action: "One drag is one move.", detail: "Undo gives the last move back and Reset gives them all back; the clock runs on." },
        { action: "A bead goes back", detail: "if you drop it on another bead, or if a thread would run through a bead it isn’t tied to. That costs nothing.", helpOnly: true },
        { action: "Par", detail: "is the fewest drags that can do it. Look for one bead that undoes several knots.", helpOnly: true },
        { action: "From Normal up", detail: "some beads are fixed (steel, with a dark middle): they cannot move.", helpOnly: true },
        { action: "Red threads", detail: "cross another thread. The crossings left are counted above the board.", helpOnly: true },
        { action: "On a computer,", detail: "drag with the mouse; Z undoes and R resets.", helpOnly: true },
        { action: "Same beads", detail: "for everyone.", helpOnly: true },
      ],
      score: untangleHelpScore(),
    };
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
