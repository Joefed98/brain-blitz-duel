/**
 * Lane D's moments, group 4: the call-site helpers (5 Dec 2026, docs/sound-cues/moments-group4.md). A moment whose own sound
 * has come from Joe's pick plays it in place of the generic sound it played before, and only once the file has decoded: until
 * then (a first tap not yet decoded, a check with no audio) the moment plays exactly what it played before, so it is never
 * silent and never doubled. Presentation only; nothing here reads or writes game state.
 */
import { visualFx } from "@/lib/fx";
import { cueHasFile, playCueSlot } from "@/lib/sound";
import type { GameTheme } from "@/lib/fx/theme";

/** The verdict `correct` of a moment that has its own slot: the slot's file and the burst, or `fallback` (fx.onCorrect) as before. */
export function correctOr(slot: string, fallback: () => void, theme?: GameTheme): void {
  if (!cueHasFile(slot)) {
    fallback();
    return;
  }
  visualFx("onCorrect", undefined, theme);
  playCueSlot(slot);
}

/** Plays a moment's own slot (silent while its file isn't there yet); true when it played. */
export function playMoment(slot: string, volume = 1): boolean {
  if (!cueHasFile(slot)) return false;
  return playCueSlot(slot, volume);
}
