import { useEffect, useRef, useState } from "react";

import { FX_EVENT, type FxEvent } from "@/lib/fx";
import { comboLevel } from "@/lib/feel/combo";
import { feelHeartbeat } from "@/lib/feel/feelHaptics";
import { feelLive } from "@/lib/feel/live";
import { pilotLook } from "@/lib/feel/pilot";
import { labelSeconds, pilotOnScreen, SURGE_FLASH_MS, SURGE_FROM_S, SURGE_PULSE_MS, SURGE_PULSE_PEAK, surgeBeat } from "@/lib/feel/surge";
import { prefersReducedMotion } from "@/lib/motion";
import { frameBox } from "./ComboCharge";

/**
 * The last ten seconds' Surge (lane C, PR C4, Joe's decisions of 29 Nov 2026; presentation only), mounted by FxLayer
 * beside it. Feel only: the timer and its red pulse are lane A's.
 *
 *  - At the 10 s mark (the timer's own onTimerWarning10 effect event) one strong gold flash runs round the play area's
 *    edges only (Joe, 29 Nov 2026: never the full-screen surge during play; the middle stays fully visible).
 *  - Then each time lane A's timer moves to its next second (its spoken label changes, on the render that restarts its
 *    red pulse) the edges beat once, subtly, in red, peaking at the same moment as the timer's pulse (18 % in), and
 *    from 5 s the heartbeat haptic keeps time (twice a second over the last three).
 *  - It doesn't fight the combo's charge: while the frame is charged (C2) the beat is the frame breathing in its own
 *    colour, not a second, red border.
 *  - The edge sits on the same box as the charging frame: the play area less the game's scoreboard rows.
 *  - Reduced motion: the gold flash is a soft edge tint (a plain fade), and the edge holds a faint, still glow (no
 *    beat); the haptic stays.
 *
 * A pilot's live round only (lib/feel/surge.ts pilotOnScreen, lib/feel/live.ts); no markup at all otherwise.
 */
type Box = { x: number; y: number; w: number; h: number };

export function SurgePulse({ layer }: { layer: { current: HTMLElement | null } }) {
  const edge = useRef<HTMLDivElement>(null);
  const flashEl = useRef<HTMLDivElement>(null);
  const [flash, setFlash] = useState(0);
  const [box, setBox] = useState<Box | null>(null);
  const [beat, setBeat] = useState(0);
  const [tone, setTone] = useState<"warn" | "charge">("warn");
  const [still, setStill] = useState(false);

  useEffect(() => {
    let watch: MutationObserver | null = null;
    let last: number | null = null;
    const timers = new Set<ReturnType<typeof setTimeout>>();
    const stop = () => {
      watch?.disconnect();
      watch = null;
      last = null;
      timers.forEach(clearTimeout);
      timers.clear();
      setBox(null);
    };
    const place = (): Box | null => {
      const l = layer.current;
      const stage = document.querySelector("[data-game-stage]");
      const arena = stage?.querySelector<HTMLElement>("[data-game-arena]");
      if (!l || !arena) return null;
      const a = arena.getBoundingClientRect();
      const r = l.getBoundingClientRect();
      return frameBox({ x: a.left - r.left, y: a.top - r.top, w: a.width, h: a.height }, pilotLook(pilotOnScreen()));
    };
    const onSecond = (seconds: number | null) => {
      if (seconds === null || seconds === last) return;
      last = seconds;
      const b = surgeBeat(seconds);
      if (!b.pulse) {
        if (seconds < 1) stop();
        return;
      }
      const at = place();
      if (!at) return;
      setBox(at);
      setTone(comboLevel() > 0 ? "charge" : "warn");
      setStill(prefersReducedMotion());
      // The first second (10 s left) is the gold edge flash; the red beat takes over from the next.
      if (seconds === SURGE_FROM_S) setFlash((n) => n + 1);
      else setBeat((n) => n + 1);
      // The heartbeat on the beat (and half a second later over the last three).
      for (let i = 0; i < b.beats; i++) {
        const t = setTimeout(() => {
          timers.delete(t);
          feelHeartbeat();
        }, i * (SURGE_PULSE_MS / 2));
        timers.add(t);
      }
    };
    const start = () => {
      const stage = document.querySelector("[data-game-stage]");
      if (!pilotOnScreen() || !feelLive(stage)) return;
      const timer = document.querySelector<HTMLElement>('[role="timer"]');
      if (!timer) return;
      watch?.disconnect();
      watch = new MutationObserver(() => onSecond(labelSeconds(timer.getAttribute("aria-label"))));
      watch.observe(timer, { attributes: true, attributeFilter: ["aria-label"] });
      onSecond(labelSeconds(timer.getAttribute("aria-label")));
    };
    const onFx = (event: Event) => {
      const hook = (event as CustomEvent<FxEvent>).detail?.hook;
      if (hook === "onTimerWarning10") start();
      else if (hook === "onTimeUp" || hook === "onComplete") stop();
    };
    window.addEventListener(FX_EVENT, onFx);
    return () => {
      window.removeEventListener(FX_EVENT, onFx);
      stop();
    };
  }, [layer]);

  // Each beat: the edge rises to its peak with the timer's pulse (18 % in) and falls away within the second.
  useEffect(() => {
    const el = edge.current;
    if (!beat || !el || still || typeof el.animate !== "function") return;
    const peak = tone === "charge" ? 0.5 : 0.7;
    el.animate([{ opacity: 0 }, { opacity: peak, offset: SURGE_PULSE_PEAK }, { opacity: 0 }], { duration: SURGE_PULSE_MS - 40, easing: "ease-out" });
  }, [beat]); // eslint-disable-line react-hooks/exhaustive-deps

  // The 10 s mark: one strong gold flash on the edges (a soft tint under reduced motion), gone within the second.
  useEffect(() => {
    const el = flashEl.current;
    if (!flash || !el || typeof el.animate !== "function") return;
    el.animate(
      still ? [{ opacity: 0 }, { opacity: 0.4 }, { opacity: 0 }] : [{ opacity: 0 }, { opacity: 1, offset: SURGE_PULSE_PEAK }, { opacity: 0.85, offset: 0.4 }, { opacity: 0 }],
      { duration: SURGE_FLASH_MS, easing: "ease-out" },
    );
  }, [flash]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!box) return null;
  const at = { left: box.x, top: box.y, width: box.w, height: box.h };
  return (
    <div className="feel-surge" aria-hidden="true">
      <div ref={flashEl} className="feel-surge-flash" style={at} />
      <div ref={edge} className="feel-surge-edge" data-tone={tone} data-still={still ? "" : undefined} style={at} />
    </div>
  );
}
