import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

import { EDGE_BEAT_MS, EDGE_BEAT_PEAK, EDGE_FLASH_MS, EDGE_GO_MS, EDGE_HOLD_BUILD_MS, EDGE_HOLD_END_MS, edgeBox, onEdgeFlash, onEdgeHold, type EdgeBox, type EdgeEvent, type EdgeHoldMode, type EdgeTone } from "@/lib/feel/edge";
import { prefersReducedMotion } from "@/lib/motion";

/**
 * The shared screen edge's flashes and beats (lane C, PR C6; lib/feel/edge.ts has the rules and the API, `edgeFlash`).
 * Mounted by FxLayer; drawn in a layer fixed to the window (a portal on the page's body), round the whole window on
 * every device. Nothing in the markup until the first call, nor 2 s after the last. A fine edge glow: a thin line and a
 * glow about 16 px deep (a flash a little stronger), never over the middle of the screen, pointer-events none.
 *
 *  - "flash": one strong flash, gone within EDGE_FLASH_MS; reduced motion a gentle fade (a soft tint).
 *  - "beat": a subtle pulse peaking EDGE_BEAT_PEAK in, gone before the next second; reduced motion a faint still glow
 *    that holds while beats keep coming and goes 1.5 s after the last.
 */
const STILL_HOLD_MS = 1500;
/** With no flash or beat for this long the layer leaves the markup again. */
export const EDGE_IDLE_MS = 2000;

export function ScreenEdge() {
  const flashEl = useRef<HTMLDivElement>(null);
  const beatEl = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState<EdgeBox | null>(null);
  const [flash, setFlash] = useState<{ tone: EdgeTone; n: number; ms: number; go: boolean } | null>(null);
  const [beat, setBeat] = useState<{ tone: EdgeTone; n: number } | null>(null);
  const [still, setStill] = useState<EdgeTone | null>(null);
  const stillTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const idleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const holdEl = useRef<HTMLDivElement>(null);
  const [hold, setHold] = useState<{ tone: EdgeTone; mode: EdgeHoldMode; n: number } | null>(null);

  useEffect(() => {
    const off = onEdgeFlash((e: EdgeEvent) => {
      const b = edgeBox();
      if (!b) return;
      setBox(b);
      if (idleTimer.current) clearTimeout(idleTimer.current);
      const ms = e.ms ?? (e.kind === "go" ? EDGE_GO_MS : EDGE_FLASH_MS);
      idleTimer.current = setTimeout(() => setBox(null), Math.max(EDGE_IDLE_MS, STILL_HOLD_MS + 100, ms + 300));
      if (e.kind === "flash" || e.kind === "go") setFlash({ tone: e.tone, n: e.n, ms, go: e.kind === "go" });
      else if (prefersReducedMotion()) {
        setStill(e.tone);
        if (stillTimer.current) clearTimeout(stillTimer.current);
        stillTimer.current = setTimeout(() => setStill(null), STILL_HOLD_MS);
      } else setBeat({ tone: e.tone, n: e.n });
    });
    // Overcharge's held glow (edgeHold): the layer stays while it is held.
    let holds = 0;
    const offHold = onEdgeHold((e) => {
      const b = edgeBox();
      if (!b) return;
      setBox(b);
      if (idleTimer.current) clearTimeout(idleTimer.current);
      setHold({ tone: e.tone, mode: e.mode, n: ++holds });
      if (e.mode === "off" || e.mode === "ending")
        idleTimer.current = setTimeout(() => setBox(null), (e.mode === "ending" ? EDGE_HOLD_END_MS : 0) + Math.max(EDGE_IDLE_MS, STILL_HOLD_MS + 100));
    });
    return () => {
      off();
      offHold();
      if (stillTimer.current) clearTimeout(stillTimer.current);
      if (idleTimer.current) clearTimeout(idleTimer.current);
    };
  }, []);

  useEffect(() => {
    const el = flashEl.current;
    if (!flash || !el || typeof el.animate !== "function") return;
    // A longer flash (the 10 s mark's, FEEL_TIMINGS.surgeFlashMs) peaks sooner in its length and fades gently.
    const long = flash.ms > EDGE_FLASH_MS;
    el.animate(
      prefersReducedMotion()
        ? flash.go
          ? [{ opacity: 0.4 }, { opacity: 0.25, offset: 0.4 }, { opacity: 0 }]
          : [{ opacity: 0 }, { opacity: 0.4, offset: long ? 0.25 : 0.5 }, { opacity: 0 }]
        : flash.go
          ? // GO: in at once, then a gentle fade.
            [{ opacity: 1 }, { opacity: 0.85, offset: 0.15 }, { opacity: 0.5, offset: 0.5 }, { opacity: 0.18, offset: 0.8 }, { opacity: 0 }]
          : long
          ? [{ opacity: 0 }, { opacity: 1, offset: 0.1 }, { opacity: 0.85, offset: 0.25 }, { opacity: 0.45, offset: 0.6 }, { opacity: 0 }]
          : [{ opacity: 0 }, { opacity: 1, offset: EDGE_BEAT_PEAK }, { opacity: 0.85, offset: 0.4 }, { opacity: 0 }],
      { duration: flash.ms, easing: "ease-out" },
    );
  }, [flash]);

  useEffect(() => {
    const el = beatEl.current;
    if (!beat || !el || typeof el.animate !== "function") return;
    el.animate([{ opacity: 0 }, { opacity: 0.7, offset: EDGE_BEAT_PEAK }, { opacity: 0 }], { duration: EDGE_BEAT_MS, easing: "ease-out" });
  }, [beat]);

  // The held glow: built, held, ended in three slow pulses (or gentle steps under reduced motion), cleared.
  useEffect(() => {
    const el = holdEl.current;
    if (!hold || !el || typeof el.animate !== "function") return;
    el.getAnimations?.().forEach((a) => a.cancel());
    const still = prefersReducedMotion();
    if (hold.mode === "build")
      // Reduced motion: the same length, a calm linear rise to a softer glow.
      el.animate(still ? [{ opacity: 0 }, { opacity: 0.45 }] : [{ opacity: 0 }, { opacity: 0.9 }], { duration: EDGE_HOLD_BUILD_MS, easing: still ? "linear" : "ease-in", fill: "forwards" });
    else if (hold.mode === "ending")
      el.animate(
        still
          ? [{ opacity: 0.9 }, { opacity: 0.6, offset: 0.33 }, { opacity: 0.3, offset: 0.66 }, { opacity: 0 }]
          : [{ opacity: 0.9 }, { opacity: 0.25, offset: 1 / 6 }, { opacity: 0.9, offset: 2 / 6 }, { opacity: 0.25, offset: 3 / 6 }, { opacity: 0.9, offset: 4 / 6 }, { opacity: 0.25, offset: 5 / 6 }, { opacity: 0 }],
        { duration: EDGE_HOLD_END_MS, easing: still ? "steps(1, end)" : "ease-in-out", fill: "forwards" },
      );
  }, [hold]);

  if (!box || typeof document === "undefined") return null;
  const at = { left: box.x, top: box.y, width: box.w, height: box.h };
  return createPortal(
    <div className="feel-edge-layer" aria-hidden="true">
      <div ref={flashEl} className="feel-edge-flash" data-tone={flash?.tone} style={at} />
      <div ref={beatEl} className="feel-edge-beat" data-tone={beat?.tone ?? still ?? undefined} data-still={still ? "" : undefined} style={at} />
      {hold ? <div ref={holdEl} className="feel-edge-hold" data-tone={hold.tone} data-mode={hold.mode} style={at} /> : null}
    </div>,
    document.body,
  );
}
