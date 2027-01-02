/**
 * The games a round is dealt from, in the era being dealt: catalogue.ts's two questions, less the games that left Practice only
 * on 2 Jan 2027 while a room saved before then is being read or dealt (dealEra.ts `roomPreJan2Games`; roomSettings.ts
 * `GAMES_TOKEN`). Every draw (selection.ts) and every room setting (roomSettings.ts) asks here. Apart from the catalogue because
 * the build reads that file by itself.
 */
import { dealtTypesInCategory as allDealtIn, isDealt as dealtAtAll, ROOM_GAMES_JAN2 } from "./catalogue";
import { dealPinned } from "./dealEra";
import type { PuzzleCategory, PuzzleType } from "./types";

export function isDealt(type: PuzzleType): boolean {
  return dealtAtAll(type) && !(ROOM_GAMES_JAN2.has(type) && dealPinned("roomPreJan2Games"));
}

export function dealtTypesInCategory(category: PuzzleCategory): PuzzleType[] {
  return allDealtIn(category).filter(isDealt);
}
