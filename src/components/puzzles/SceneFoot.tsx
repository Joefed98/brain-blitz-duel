import { useLayoutEffect, useRef } from "react";

/**
 * A game whose scenery runs to the bottom edge of the screen (Flightpath, Swish, Ringer; Joe, 24 Dec 2026; display only).
 * Its play column has no bottom padding (polish-layout/bottom.css, data-scene-foot), so on a phone with a home bar the
 * scene goes on under the bar. `view.foot` is how much of the scene lies there: the renderer keeps everything a player
 * taps or watches above it, and the stage measures a flick without it. 0 wherever the scene does not fill the slot.
 */
export function SceneFoot({ view }: { view: { foot?: number } }) {
  const mark = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const play = mark.current?.closest<HTMLElement>("[data-arcade-play]");
    const slot = play?.querySelector<HTMLElement>("[data-arena-slot][data-arena-fill]");
    if (!play || !slot || typeof ResizeObserver === "undefined") return;
    const bar = document.createElement("div");
    bar.style.cssText = "position:fixed;left:0;bottom:0;width:1px;height:env(safe-area-inset-bottom,0px);visibility:hidden;pointer-events:none";
    play.appendChild(bar);
    const read = () => {
      const edge = play.getBoundingClientRect().bottom - bar.offsetHeight;
      view.foot = slot.hasAttribute("data-arena-fill") ? Math.max(0, Math.round(slot.getBoundingClientRect().bottom - edge)) : 0;
    };
    read();
    // the inset can arrive after the round's first frame
    const watch = new ResizeObserver(read);
    for (const el of [bar, play, slot]) watch.observe(el);
    return () => {
      watch.disconnect();
      bar.remove();
      view.foot = 0;
    };
  }, [view]);
  return <span ref={mark} hidden data-scene-foot="" />;
}
