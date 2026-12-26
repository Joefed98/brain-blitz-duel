/**
 * The Word gameplay build's deals (22 Dec 2026, stamps.ts): generatePuzzle asks here first for a Word game of the build,
 * at any level, and gets its own board from the room's seed; null while a check pins an older era (or for any other game).
 */
import type { Level } from "@/lib/levels/levels";
import type { GenerateContext } from "../generate.server";
import type { PuzzleData, PuzzleType } from "../types";
import { dealLookoutPlay } from "./lookout.server";
import { dealNucleusPlay } from "./nucleus.server";
import { dealRoundaboutPlay } from "./roundabout.server";
import { dealSliderPlay } from "./sliderDeal.server";
import { dealStrikeoutPlay } from "./strikeout.server";
import { dealForagePlay } from "./forage.server";
import { dealInterlockPlay } from "./interlock.server";
import { dealSwapwordPlay } from "./swapword.server";
import { dealThiefPlay } from "./thief.server";
import { wordPlayDealt } from "./stamps";

export function dealWordPlay(type: PuzzleType, context: GenerateContext): PuzzleData | null {
  if (!wordPlayDealt(type)) return null;
  const level: Level = context.level ?? "normal";
  switch (type) {
    case "wordslide": return dealSliderPlay(level, context.bankSeed);
    case "letterwheel": return dealRoundaboutPlay(level, context.bankSeed);
    case "wordsearch": return dealLookoutPlay(level, context.bankSeed);
    case "strikeout": return dealStrikeoutPlay(level, context.bankSeed);
    case "swapword": return dealSwapwordPlay(level, context.bankSeed);
    case "tilegrid": return dealInterlockPlay(level, context.bankSeed);
    case "wordhunt": return dealForagePlay(level, context.bankSeed);
    case "wordsmith": return dealNucleusPlay(level, context.bankSeed);
    case "wordthief": return dealThiefPlay(level, context.bankSeed);
    default: return null;
  }
}
