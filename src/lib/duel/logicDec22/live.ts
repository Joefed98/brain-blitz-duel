/**
 * The Logic games' agreed gameplay changes (docs/gameplay/README.md "Puzzles · Logic", 22 Dec 2026). Each game's rules and
 * trial numbers are in its own file here; deal.server.ts deals them on the game's next stamp, as the last layer of
 * generate.server.ts. Any pinned older era deals the game as it was before. Shared and pure.
 */
import { activeDealPins } from "../dealEra";

/** True while new deals carry the agreed changes: nothing pinned. */
export function logicDec22Live(): boolean {
  return activeDealPins().length === 0;
}

export type LogicDec22Level = "easy" | "normal" | "hard" | "expert";
export const LOGIC_DEC22_LEVELS: readonly LogicDec22Level[] = ["easy", "normal", "hard", "expert"];

export function logicDec22Level(level: string | undefined | null): LogicDec22Level {
  return (LOGIC_DEC22_LEVELS as readonly string[]).includes(level ?? "") ? (level as LogicDec22Level) : "normal";
}
