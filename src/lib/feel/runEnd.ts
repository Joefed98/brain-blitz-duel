/**
 * The run's end (lane C, PR C1; Joe's review, 29 Nov 2026): the hit-stop holds the picture only on the moment a run
 * ends (the wall cleared, the last life gone, time up), when no input can matter any more. The game must never look
 * frozen while the player can still act. arcadeFeedback (lib/fx/arcade.ts) notes the end of a pilot game's run; the
 * arcade layer takes the note on that game's next drawn frame. Presentation only.
 */
import type { HitStop } from "./hitStop";

/** The hold on a run's end. */
export const RUN_END_HOLD: HitStop = "huge";
/** A note no frame takes within this long is dropped (the stage went away). */
export const RUN_END_NOTE_MS = 500;

const notes = new Map<string, number>();
const now = () => (typeof performance !== "undefined" ? performance.now() : Date.now());

/** A pilot game's run just ended (its observer saw `over` for the first time). */
export function noteRunEnd(game: string, at: number = now()): void {
  notes.set(game, at);
}

/** Takes the game's run-end note, if a fresh one is waiting. */
export function takeRunEnd(game: string, at: number = now()): boolean {
  const noted = notes.get(game);
  if (noted === undefined) return false;
  notes.delete(game);
  return at - noted <= RUN_END_NOTE_MS;
}

/** Test hook: forget every note. */
export function resetRunEndForTest(): void {
  notes.clear();
}
