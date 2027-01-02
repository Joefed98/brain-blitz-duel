import { useCallback, useEffect, useLayoutEffect, useRef } from "react";

import { serverNow } from "@/lib/duel/clock";
import { prefersReducedMotion } from "@/lib/motion";

/**
 * Joe's room reveal flow (5 Dec 2026): your score first, then the room's race lanes, then round results, then standings,
 * all inside the reveal's existing time (no phase or timing change). A room reveal opens on "Your run"; this long after
 * the score lands it slides by itself to "Room". A tap on the switch stops it (the player can still flip either way).
 */
export const ROOM_SLIDE_AFTER_LAND_MS = 3000;
/** The slide's length; under reduced motion the same length as a fade, with no movement. */
export const ROOM_SLIDE_MS = 360;
/** How far the room view travels in from the right, px. */
export const ROOM_SLIDE_PX = 40;

/**
 * Calls `onSlide` once, `landMs + ROOM_SLIDE_AFTER_LAND_MS` after mount (landMs: when the score lands on the reveal's
 * own sequence, 0 when none plays), unless `stop()` was called first. Off (`on` false): nothing. `atMs` (a room with the pace
 * between rounds, momentTimings.ts): on the room's own clock instead, so every phone turns together, however late its reveal began.
 */
export function useAutoRoomView(on: boolean, landMs: number, onSlide: () => void, atMs?: number): { stop: () => void; stopped: () => boolean } {
  const mountedAt = useRef<number | null>(null);
  const stoppedRef = useRef(false);
  const slide = useRef(onSlide);
  slide.current = onSlide;
  useEffect(() => {
    // A new room waits locally for a readable answer before arming the slide.
    if (!on || stoppedRef.current || atMs === Infinity) return;
    if (mountedAt.current === null) mountedAt.current = performance.now();
    const due = atMs !== undefined ? atMs - serverNow() : mountedAt.current + landMs + ROOM_SLIDE_AFTER_LAND_MS - performance.now();
    const id = window.setTimeout(() => {
      if (stoppedRef.current) return;
      stoppedRef.current = true;
      slide.current();
    }, Math.max(0, due));
    return () => window.clearTimeout(id);
  }, [on, landMs, atMs]);
  const stop = useCallback(() => {
    stoppedRef.current = true;
  }, []);
  const stopped = useCallback(() => stoppedRef.current, []);
  return { stop, stopped };
}

/**
 * The room view's arrival: slides in from the right as it fades up; under reduced motion a fade only. Web Animations,
 * so it runs whatever the global reduced-motion CSS rule does, and ends visible either way.
 */
export function slideInRoom(el: Element | null | undefined): void {
  if (!el || typeof (el as HTMLElement).animate !== "function") return;
  const reduce = prefersReducedMotion();
  (el as HTMLElement).animate(
    reduce
      ? [{ opacity: 0 }, { opacity: 1 }]
      : [
          { opacity: 0, transform: `translateX(${ROOM_SLIDE_PX}px)` },
          { opacity: 1, transform: "translateX(0)" },
        ],
    { duration: ROOM_SLIDE_MS, easing: "cubic-bezier(0.2, 0.8, 0.2, 1)", fill: "none" },
  );
}

/** Runs `slideInRoom` on the element `find` returns, before paint, each time `arrived` turns true. */
export function useRoomArrival(arrived: boolean, find: () => Element | null | undefined): void {
  const finder = useRef(find);
  finder.current = find;
  const iso = typeof window === "undefined" ? useEffect : useLayoutEffect;
  iso(() => {
    if (arrived) slideInRoom(finder.current());
  }, [arrived]);
}
