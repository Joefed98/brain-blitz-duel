/**
 * Three Cups' help and intro words (Dec 2026, cupsRev 1), in plain words from the numbers in cups.ts, cupsRules.ts and
 * cupsLevels.ts. instructions.ts lists them with every game's; the stage's definition parts (src/puzzles/cups.tsx) carry
 * the same. Shared and pure.
 */
import type { PuzzleInstructions } from "./instructions";
import { CUPS_PICK_MS } from "./cups";
import { cupsHelpScore } from "./standard/cupsRules";

/** A fresh copy each call (instructions.ts fills `{max}` into the copy it keeps). */
export function cupsInstructions(): PuzzleInstructions {
  return {
    goal: "Follow the charge under the cups and pick the cup it is under.",
    how: [
      { action: "Watch the charge", detail: "go under a cup, then keep your eyes on that cup as the cups swap." },
      { action: "Tap the cup", detail: "when they stop. Quick picks score more." },
      { action: "Each round is faster,", detail: "with more swaps. A 4th cup joins, then a 5th." },
      { action: "Fake swaps:", detail: "two cups start to swap, then go back. Don’t be fooled.", helpOnly: true },
      { action: `You have ${CUPS_PICK_MS / 1000} seconds`, detail: "to pick once the cups stop. No pick is a miss.", helpOnly: true },
      { action: "One miss too many", detail: "ends the run: the Misses dots show how many you have.", helpOnly: true },
      { action: "On a computer,", detail: "keys 1 to 5 pick the cups from the left.", helpOnly: true },
      { action: "Same shuffles", detail: "for everyone.", helpOnly: true },
    ],
    score: cupsHelpScore(),
  };
}
