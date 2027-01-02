/**
 * The Logic games' agreed gameplay changes (docs/gameplay/README.md "Puzzles · Logic", 22 Dec 2026). Each game's rules and
 * trial numbers are in its own file here; deal.server.ts deals them on the game's next stamp, as the last layer of
 * generate.server.ts. Any pinned older era deals the game as it was before. Shared and pure.
 */
import { activeDealPins } from "../dealEra";

/** Switches none of these games read (Ball Tracker's old marble run, for the arcade checks; puzzlesA.ts), and puzzlesB.ts's, whose pin deals exactly these stamps. */
const UNRELATED: readonly string[] = ["balltrackPreLogic", "prePuzzlesA", "prePuzzlesB", "preLevelPace", "preLevelPace2"];

/** True while new deals carry the agreed changes: no older era pinned. */
export function logicDec22Live(): boolean {
  return activeDealPins().every((pin) => UNRELATED.includes(pin));
}

export type LogicDec22Level = "easy" | "normal" | "hard" | "expert";
export const LOGIC_DEC22_LEVELS: readonly LogicDec22Level[] = ["easy", "normal", "hard", "expert"];

export function logicDec22Level(level: string | undefined | null): LogicDec22Level {
  return (LOGIC_DEC22_LEVELS as readonly string[]).includes(level ?? "") ? (level as LogicDec22Level) : "normal";
}

/** Each puzzle's new stamp on every deal (Minefield's is its minesRev). */
export const LOGIC_DEC22_STAMPS: Readonly<Record<string, readonly [field: string, value: number]>> = {
  tents: ["tentsRev", 1],
  lightup: ["lampRev", 1],
  trail: ["trailRev", 1],
  bridges: ["bridgesRev", 2],
  shikaku: ["shikakuRev", 1],
  nonogram: ["mosaicRev", 1],
  sudoku: ["sudokuRev", 3],
  safe: ["safeRev", 1],
};
/** False for a saved intro demo played on a game's rules before this build while its own (or later ones) are dealt: it shows the still instead. */
export function logicDec22DemoPlays(type: string, puzzle: object | null | undefined): boolean {
  const stamp = LOGIC_DEC22_STAMPS[type];
  return !stamp || !puzzle || !logicDec22Live() || Number((puzzle as Record<string, unknown>)[stamp[0]]) >= stamp[1];
}
