import { useEffect, useLayoutEffect, useRef, useState } from "react";

import { useOvercharge } from "@/lib/feel/useOvercharge";

import "./overcharge-event.css";

/**
 * Overcharge's announcement outside the header (Hybrid A, signed Dec 2026; docs/mockups/game-header-dec-2026/final/README.md,
 * open point 4): the header stays the same through the window, and "Overcharge ×2 · 6s" stands in a small event pill at the foot
 * of the game region's left edge, above the controls, the way the gallery's bonus screens place it. It takes no taps and no
 * layout (absolute, pointer-events none), so the world's box never changes. It is announced once to screen readers as the window
 * opens; the visible seconds are decorative. No in-world "×2": no game has an approved clear region for it yet, so it is
 * suppressed everywhere (the gallery's rule: suppress it when the region is unknown). Read only: lane C's state.
 */
export function OverchargeEvent() {
  const overcharge = useOvercharge();
  const [said, setSaid] = useState("");
  const was = useRef(false);
  useEffect(() => {
    if (overcharge.active && !was.current) setSaid("Overcharge: double points");
    if (!overcharge.active && was.current) setSaid("");
    was.current = overcharge.active;
  }, [overcharge.active]);
  // Above the controls: the lowest control row in the lower half of the game region (a game's own buttons or the thumb row) lifts
  // the pill clear of it, measured once as the window opens (display only, never per frame).
  const pill = useRef<HTMLDivElement | null>(null);
  const [lift, setLift] = useState(0);
  useLayoutEffect(() => {
    if (!overcharge.active) return;
    const region = pill.current?.closest<HTMLElement>("[data-game-region]");
    if (!region) return;
    const box = region.getBoundingClientRect();
    let top = box.bottom;
    for (const el of region.querySelectorAll<HTMLElement>("button, [role='button'], [data-thumb-row]")) {
      const r = el.getBoundingClientRect();
      if (r.height > 0 && r.top > box.top + box.height / 2 && r.top < top) top = r.top;
    }
    setLift(Math.max(0, Math.round(box.bottom - top)));
  }, [overcharge.active]);
  return (
    <>
      <span className="sr-only" aria-live="polite">
        {said}
      </span>
      {overcharge.active ? (
        <div ref={pill} data-overcharge-event="" data-game-event-strip="" aria-hidden="true" className="overcharge-event" style={{ ["--overcharge-event-lift" as string]: `${lift}px` }}>
          <span className="overcharge-event-word">Overcharge</span>
          <span className="overcharge-event-mult">×2</span>
          <span className="overcharge-event-time">{Math.max(1, Math.ceil(overcharge.msLeft / 1000))}s</span>
        </div>
      ) : null}
    </>
  );
}
