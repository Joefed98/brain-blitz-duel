/** An Ascend board for the welcome's screens, dealt as Easy's: sixteen numbers, lowest first, on its own clock. */
import type { PuzzleData } from "../../src/lib/duel/types";

const AT = [
  [82, 52], [40, 14], [12, 30], [66, 30], [36, 34], [88, 12], [60, 12], [14, 12],
  [62, 48], [14, 50], [38, 52], [14, 70], [38, 72], [62, 68], [86, 72], [50, 90],
] as const;

export function welcomeAscend(): PuzzleData {
  const spots = AT.map(([x, y], i) => ({ n: i + 1, x, y }));
  return { type: "numhunt", level: "easy", spots, layouts: [spots], tapRev: 1, moveMs: 0, timeLimitMs: 60_000, layoutRev: 1, ascendRev: 2 } as unknown as PuzzleData;
}
