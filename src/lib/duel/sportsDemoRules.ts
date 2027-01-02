import type { PuzzleData } from "./types";
import { HOMERUN_REV_7, HOMERUN_REV_8, HOMERUN_REV_9, HOMERUN_REV_10, HOMERUN_REV_DEALT } from "@/lib/arcade/homerun";
import { FREEKICK_REV_DEALT } from "@/lib/arcade/freekick";
import { FREEKICK_REV_8, FREEKICK_REV_9, FREEKICK_REV_10, FREEKICK_REV_11 } from "@/lib/arcade/freekickV8";
import { dealPinned } from "./dealEra";

/**
 * The Home Run and Top Bins overhaul's demo rule (15 Nov 2026): homerunRev 5 (the innings) and freekickRev 5 (the
 * layered kick) are new games, so only a demo recorded on the stamp rooms deal, on Normal (no `level`), plays; an
 * older demo stays stopped and the intro shows its still. Pure, so a check can ask it (introDemo.functions.ts does).
 */
export function sportsDemoPlays(type: string, puzzle: PuzzleData | null | undefined): boolean {
  // Comebacks build 2 (18 Dec 2026): rooms deal homerunRev 7, so only a demo recorded on rev 7 plays; the stored rev-5
  // demo stops (no demo on the intro) until one is recorded on rev 7.
  // 22 Dec 2026: rooms deal homerunRev 8, so only a demo recorded on rev 8 plays.
  // 23 Dec 2026: rooms deal homerunRev 9; until its demo is recorded (after tuning) the intro shows its still.
  // 26 Dec 2026: rooms deal homerunRev 10, so only a demo recorded on rev 10 plays.
  if (type === "homerun") return puzzle?.type === "homerun" && puzzle.homerunRev === (dealPinned("homerunPreV7") ? HOMERUN_REV_DEALT : dealPinned("homerunPreV8") ? HOMERUN_REV_7 : dealPinned("homerunPreSwipe") ? HOMERUN_REV_8 : dealPinned("arcadePreB") ? HOMERUN_REV_9 : HOMERUN_REV_10) && !puzzle.level;
  // Comebacks build 2 (18 Dec 2026): rooms deal freekickRev 8, so only a demo recorded on rev 8 plays; the stored
  // rev-6 demo stops (no demo on the intro) until one is recorded on rev 8. The agreed gameplay (22 Dec 2026): the same, on
  // freekickRev 9; natural controls (23 Dec 2026): on freekickRev 10; sports feel (30 Dec 2026): on
  // freekickRev 11.
  if (type === "freekick") return puzzle?.type === "freekick" && puzzle.freekickRev === (dealPinned("freekickPreV8") ? FREEKICK_REV_DEALT : dealPinned("sportsPreGameplay") ? FREEKICK_REV_8 : dealPinned("sportsPreControls") ? FREEKICK_REV_9 : dealPinned("sportsPreFeel") ? FREEKICK_REV_10 : FREEKICK_REV_11) && !puzzle.level;
  return true;
}
