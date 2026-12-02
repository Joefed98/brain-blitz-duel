import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

import { EDGE_BEAT_MS, EDGE_BEAT_PEAK, EDGE_FLASH_MS, EDGE_GO_MS, EDGE_HOLD_BUILD_MS, EDGE_HOLD_END_MS, edgeBox, edgeStep, onEdgeFlash, onEdgeHold, type EdgeBox, type EdgeEvent, type EdgeHoldMode, type EdgeTone } from "@/lib/feel/edge";
import { FEEL_TIMINGS } from "@/lib/feel/timings";
import { arcadeReducedEffects } from "@/lib/fx/lowEnd";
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
 *
 * The stronger looks (Joe, 2 Dec 2026; FEEL_TIMINGS.edges), only with full effects (`emphatic`: no reduced motion, no
 * Battery saver or slow-phone reduced effects, which keep the calm edge exactly as it was): GO's line brighter and its
 * glow wider; a beat with a strength drawn a step stronger in opacity and width; Overcharge's held edge stronger, with a
 * slow deep pulse for the whole window. Edges only: every glow is an inset box-shadow reaching at most EDGE_REACH_MAX_PX.
 */
/** Whether the stronger looks apply now: full effects only. */
export function edgeEmphatic(): boolean {
  return !prefersReducedMotion() && !arcadeReducedEffects();
}
/** How far in any glow of the stronger looks may reach, px (glow blur + spread): the middle stays untouched. */
export const EDGE_REACH_MAX_PX = 44;
const E = FEEL_TIMINGS.edges;
const px = (v: number) => `${v}px`;
/** A beat's look at its step: peak opacity and the inline sizes its CSS rule reads. */
export function beatLook(strength: number): { peak: number; vars: Record<string, string> } {
  const b = E.surgeBeat;
  return {
    peak: edgeStep(b.opacity, strength),
    vars: { "--edge-line": px(edgeStep(b.linePx, strength)), "--edge-glow": px(edgeStep(b.glowPx, strength)), "--edge-spread": px(edgeStep(b.spreadPx, strength)) },
  };
}
const GO_VARS = { "--edge-line": px(E.go.linePx), "--edge-glow": px(E.go.glowPx), "--edge-spread": px(E.go.spreadPx), "--edge-whiten": `${Math.round(E.go.whiten * 100)}%` };
const HOLD_VARS = { "--edge-line": px(E.overcharge.linePx), "--edge-glow": px(E.overcharge.glowPx), "--edge-spread": px(E.overcharge.spreadPx) };
const STILL_HOLD_MS = 1500;
/** With no flash or beat for this long the layer leaves the markup again. */
export const EDGE_IDLE_MS = 2000;

export function ScreenEdge() {
  const flashEl = useRef<HTMLDivElement>(null);
  const beatEl = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState<EdgeBox | null>(null);
  const [flash, setFlash] = useState<{ tone: EdgeTone; n: number; ms: number; go: boolean } | null>(null);
  const [beat, setBeat] = useState<{ tone: EdgeTone; n: number; strength?: number } | null>(null);
  const [emph, setEmph] = useState(false);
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
      setEmph(edgeEmphatic());
      if (idleTimer.current) clearTimeout(idleTimer.current);
      const ms = e.ms ?? (e.kind === "go" ? EDGE_GO_MS : EDGE_FLASH_MS);
      idleTimer.current = setTimeout(() => setBox(null), Math.max(EDGE_IDLE_MS, STILL_HOLD_MS + 100, ms + 300));
      if (e.kind === "flash" || e.kind === "go") setFlash({ tone: e.tone, n: e.n, ms, go: e.kind === "go" });
      else if (prefersReducedMotion()) {
        setStill(e.tone);
        if (stillTimer.current) clearTimeout(stillTimer.current);
        stillTimer.current = setTimeout(() => setStill(null), STILL_HOLD_MS);
      } else setBeat({ tone: e.tone, n: e.n, ...(e.strength === undefined ? {} : { strength: e.strength }) });
    });
    // Overcharge's held glow (edgeHold): the layer stays while it is held.
    let holds = 0;
    const offHold = onEdgeHold((e) => {
      const b = edgeBox();
      if (!b) return;
      setBox(b);
      setEmph(edgeEmphatic());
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
    // A beat with a strength (the last ten seconds) peaks a step higher each second; a plain one stays subtle (0.7).
    const peak = beat.strength !== undefined && edgeEmphatic() ? beatLook(beat.strength).peak : 0.7;
    el.animate([{ opacity: 0 }, { opacity: peak, offset: EDGE_BEAT_PEAK }, { opacity: 0 }], { duration: EDGE_BEAT_MS, easing: "ease-out" });
  }, [beat]);

  // The held glow: built, held, ended in three slow pulses (or gentle steps under reduced motion), cleared.
  useEffect(() => {
    const el = holdEl.current;
    if (!hold || !el || typeof el.animate !== "function") return;
    el.getAnimations?.().forEach((a) => a.cancel());
    const still = prefersReducedMotion();
    const strong = edgeEmphatic();
    if (hold.mode === "build")
      // Reduced motion: the same length, a calm linear rise to a softer glow; the stronger look rises to its pulse's top.
      el.animate(still ? [{ opacity: 0 }, { opacity: 0.45 }] : [{ opacity: 0 }, { opacity: strong ? E.overcharge.pulseHigh : 0.9 }], { duration: EDGE_HOLD_BUILD_MS, easing: still ? "linear" : "ease-in", fill: "forwards" });
    else if (hold.mode === "on" && strong)
      // The whole window (Joe, 2 Dec 2026): a slow deep pulse, high to low and back, until the end's three pulses.
      el.animate([{ opacity: E.overcharge.pulseHigh }, { opacity: E.overcharge.pulseLow, offset: 0.5 }, { opacity: E.overcharge.pulseHigh }], { duration: E.overcharge.pulseMs, easing: "ease-in-out", iterations: Infinity });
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
    <div className="feel-edge-layer" aria-hidden="true" data-emph={emph ? "" : undefined}>
      <div ref={flashEl} className="feel-edge-flash" data-tone={flash?.tone} data-go={flash?.go ? "" : undefined} style={emph && flash?.go ? { ...at, ...GO_VARS } : at} />
      <div
        ref={beatEl}
        className="feel-edge-beat"
        data-tone={beat?.tone ?? still ?? undefined}
        data-still={still ? "" : undefined}
        data-strength={emph && beat?.strength !== undefined && !still ? beat.strength.toFixed(2) : undefined}
        style={emph && beat?.strength !== undefined && !still ? { ...at, ...beatLook(beat.strength).vars } : at}
      />
      {hold ? <div ref={holdEl} className="feel-edge-hold" data-tone={hold.tone} data-mode={hold.mode} style={emph ? { ...at, ...HOLD_VARS } : at} /> : null}
    </div>,
    document.body,
  );
}
