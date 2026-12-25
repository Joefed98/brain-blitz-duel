/**
 * Between the choice and the lesson: the choice stays, as a picture, until the lesson has found its move on a drawn board
 * (screenHold.ts). A slow phone may take a few frames to lay the coins out, and an empty board is never shown.
 */
import { holdScreen, screenOf } from "@/components/moments/screenHold";

/** A lesson that hasn't drawn by then shows as it is. */
const HELD_MS = 4_000;
let release: (() => void) | null = null;

/** Called while `from`'s screen is still on the page. */
export function holdForLesson(from: Element): void {
  const screen = screenOf(from);
  if (!screen) return;
  release?.();
  const hold = holdScreen(screen, "intro");
  const timer = window.setTimeout(() => release?.(), HELD_MS);
  release = () => {
    release = null;
    window.clearTimeout(timer);
    hold.release();
  };
}

/** The lesson is drawn, or has gone. */
export function lessonDrawn(): void {
  release?.();
}
