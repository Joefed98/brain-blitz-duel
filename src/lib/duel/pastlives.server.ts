/**
 * Past Lives' deal for a round (pastRev 2, 30 Dec 2026; docs/arcade-standard/pastlives.md): a seed from the level's proved list
 * (pastlivesDeal.server.ts), so 200 is reachable on every dealt round. Server-only (the lists are).
 */
import { dealPinned } from "./dealEra";
import type { Level } from "@/lib/levels/levels";
import { PAST_REV, PAST_REV_FIRST } from "@/lib/arcade/pastlives";
import { PAST_DEALS } from "./pastlivesDeal.server";
import type { PastLivesPuzzleData } from "./types";

/**
 * pastRev 2: of the proved seeds, the ones a player who only pauses for every ghost would take to 190 now that a brush is free
 * (scripts/pastlives-lazy.ts). They stay in the list for the rounds already dealt on them and are not dealt again.
 */
export const PAST_LEFT_OUT: Readonly<Record<Level, readonly number[]>> = {
  easy: [1744349067, 1588766733, 1269387509, 91943518, 1212293538, 1091242655, 810970307, 1493430835],
  normal: [1382758488, 361239408, 1775661748],
  hard: [],
  expert: [],
};
/** The seeds a level deals on pastRev 2, each proved at 200 (pastlives-polish-check). */
export const pastDealt = (level: Level): readonly number[] => PAST_DEALS[level].filter((seed) => !PAST_LEFT_OUT[level].includes(seed));

/** The puzzle a room (or practice) deals for its own random seed; `level` is stored only off Normal. */
export function generatePastLives(roomSeed: number, level?: Level | null): PastLivesPuzzleData {
  const lv: Level = level ?? "normal";
  const first = dealPinned("newGamesPrePolish");
  const list = first ? PAST_DEALS[lv] : pastDealt(lv);
  return { type: "pastlives", seed: list[(roomSeed >>> 0) % list.length]!, pastRev: first ? PAST_REV_FIRST : PAST_REV, ...(lv === "normal" ? {} : { level: lv }) };
}
