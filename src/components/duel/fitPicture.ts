/**
 * A results picture that fits its scrolling column (the accessibility pass, 25 Dec 2026): when what a game's results
 * draw is taller than the column holds, the picture narrows (its shape kept, centred) until the lines under it are on
 * screen, down to `floor` of the column's width; past that the column scrolls as it did. A picture that already fits
 * keeps its full width. Layout only: worked out before the first paint and again when the column's size changes.
 */
import { useLayoutEffect, type RefObject } from "react";

/** The box that scrolls round a node (the page itself when none does). */
export function scrollerOf(node: HTMLElement | null): HTMLElement | null {
  for (let el = node?.parentElement ?? null; el; el = el.parentElement) {
    const o = getComputedStyle(el).overflowY;
    if (o === "auto" || o === "scroll") return el;
  }
  return (document.scrollingElement as HTMLElement | null) ?? null;
}

/**
 * How much taller than its column what a picture stands in is (px), in any scrolling box round it: a game's own column
 * can stand at its full height inside the reveal's. For a game that sizes its own picture (`data-fits-itself` on what
 * holds it, so the reveal's fit leaves it alone and its text is drawn at the size it is shown).
 */
export function columnOver(picture: HTMLElement | null): number {
  let over = 0;
  for (let el = scrollerOf(picture); el && el !== document.scrollingElement; el = scrollerOf(el)) over = Math.max(over, el.scrollHeight - el.clientHeight);
  return over;
}

/** Narrows `ref`'s picture (`aspect` = width over height) until its column stops scrolling. `key` refits on a new picture. */
export function useFitPicture(ref: RefObject<HTMLElement | null>, aspect: number, key: unknown, floor = 0.6): void {
  useLayoutEffect(() => {
    const el = ref.current;
    const scroller = scrollerOf(el);
    if (!el || !scroller) return;
    let last = "";
    const fit = () => {
      const now = `${scroller.clientWidth}x${scroller.clientHeight}`;
      if (now === last) return;
      last = now;
      el.style.width = "";
      el.style.alignSelf = "";
      const over = scroller.scrollHeight - scroller.clientHeight;
      const full = el.clientWidth;
      if (over <= 1 || !full) return;
      el.style.width = `${Math.floor(Math.max(full * floor, full - (over + 1) * aspect))}px`;
      el.style.alignSelf = "center";
    };
    fit();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(fit);
    ro.observe(scroller);
    return () => ro.disconnect();
  }, [ref, aspect, key, floor]);
}
