/**
 * Past Lives' deal for a round (pastRev 3, 2 Jan 2027; docs/arcade-standard/pastlives.md): a seed from the level's proved list
 * (pastlivesDeal.server.ts), so 200 is reachable on every dealt round. Server-only (the lists are).
 */
import { dealPinned } from "./dealEra";
import type { Level } from "@/lib/levels/levels";
import { PAST_REV, PAST_REV_CORNERS, PAST_REV_FIRST } from "@/lib/arcade/pastlives";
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
/** pastRev 3, with fewer lives: the seeds more that a player who only pauses for every ghost would take to 190. */
export const PAST_LEFT_OUT_V3: Readonly<Record<Level, readonly number[]>> = {
  easy: [778888556, 2039856730, 1309728242, 1132990550],
  normal: [976847902],
  hard: [1138121134, 1443715607, 1947041499, 1729364242, 467591446, 1425654472, 1109823783, 2099587057],
  expert: [],
};
/** The seeds a level deals on pastRev 2, each proved at 200 (pastlives-polish-check). */
export const pastDealt = (level: Level): readonly number[] => PAST_DEALS[level].filter((seed) => !PAST_LEFT_OUT[level].includes(seed));
/** The seeds a level deals on pastRev 3, each proved at 200 (arcade-difficulty-check). */
export const pastDealtV3 = (level: Level): readonly number[] => pastDealt(level).filter((seed) => !PAST_LEFT_OUT_V3[level].includes(seed));

/** The puzzle a room (or practice) deals for its own random seed; `level` is stored only off Normal. */
export function generatePastLives(roomSeed: number, level?: Level | null): PastLivesPuzzleData {
  const lv: Level = level ?? "normal";
  const first = dealPinned("newGamesPrePolish");
  const before = dealPinned("arcadePreDifficulty");
  const list = first ? PAST_DEALS[lv] : before ? pastDealt(lv) : pastDealtV3(lv);
  return { type: "pastlives", seed: list[(roomSeed >>> 0) % list.length]!, pastRev: first ? PAST_REV_FIRST : before ? PAST_REV_CORNERS : PAST_REV, ...(lv === "normal" ? {} : { level: lv }) };
}
