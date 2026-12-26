/**
 * Downhill's tilt control (downhillRev 1; docs/arcade-standard/downhill.md): the phone's own tilt turned into the same
 * lean the drag and the keys send (kind 7, −64 … 64). Phone only, never the sim: the sim sees a lean and nothing else,
 * so a tilted run replays exactly as a dragged one.
 *
 * Tilt is an option behind one tap. iPhone Safari gives no motion readings until the page asks
 * (`DeviceOrientationEvent.requestPermission()`, which must run inside a tap); Android gives them straight away. The tap
 * also sets "straight": the angle the phone is held at when tilt starts reads as lean 0.
 *
 * The mapping: the phone's side-to-side tilt (gamma in portrait, beta turned round in landscape) less the straight
 * angle; a 2° dead zone, then full lean at 22° (`DH_TILT_DEAD_DEG`, `DH_TILT_FULL_DEG`).
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { DH_LEAN_MAX } from "./downhill";
import { askTilt, screenAngleNow, screenTiltDeg, tiltSupported } from "./tiltSensor";

// The sensor helpers are shared with Vertigo's tilt (tiltSensor.ts).
export { askTilt, screenTiltDeg, tiltSupported };

export const DH_TILT_DEAD_DEG = 2;
export const DH_TILT_FULL_DEG = 22;

export type TiltStatus = "off" | "asking" | "on" | "denied" | "unsupported";

/** The lean for a tilt of `deg` from straight (degrees, right positive). */
export function tiltLean(deg: number): number {
  if (!Number.isFinite(deg)) return 0;
  const a = Math.abs(deg);
  if (a <= DH_TILT_DEAD_DEG) return 0;
  const k = Math.min(1, (a - DH_TILT_DEAD_DEG) / (DH_TILT_FULL_DEG - DH_TILT_DEAD_DEG));
  return Math.sign(deg) * Math.round(k * DH_LEAN_MAX);
}

export interface TiltReading {
  /** The raw reading (degrees) and the tilt from straight, null before the first reading. */
  alpha: number | null;
  beta: number | null;
  gamma: number | null;
  deg: number | null;
  lean: number;
}

/**
 * The tilt control as a hook: `start()` (from a tap) asks, sets straight on the first reading and then writes every
 * reading's lean through `onLean`; `stop()` stops listening. `reading` is for a test page's readout.
 */
export function useDownhillTilt(onLean: (lean: number) => void) {
  const [status, setStatus] = useState<TiltStatus>(() => (tiltSupported() ? "off" : "unsupported"));
  const [reading, setReading] = useState<TiltReading>({ alpha: null, beta: null, gamma: null, deg: null, lean: 0 });
  const zero = useRef<number | null>(null);
  const handler = useRef<((e: DeviceOrientationEvent) => void) | null>(null);
  const leanRef = useRef(onLean);
  leanRef.current = onLean;

  const stop = useCallback(() => {
    if (handler.current) window.removeEventListener("deviceorientation", handler.current);
    handler.current = null;
    zero.current = null;
    setStatus((s) => (s === "on" || s === "asking" ? "off" : s));
  }, []);

  const start = useCallback(async () => {
    setStatus("asking");
    const answer = await askTilt();
    if (answer !== "granted") {
      setStatus(answer === "unsupported" ? "unsupported" : "denied");
      return;
    }
    zero.current = null;
    const h = (e: DeviceOrientationEvent) => {
      const raw = screenTiltDeg(e, screenAngleNow());
      if (raw === null) return;
      if (zero.current === null) zero.current = raw;
      const deg = raw - zero.current;
      const lean = tiltLean(deg);
      leanRef.current(lean);
      setReading({ alpha: e.alpha, beta: e.beta, gamma: e.gamma, deg, lean });
    };
    if (handler.current) window.removeEventListener("deviceorientation", handler.current);
    handler.current = h;
    window.addEventListener("deviceorientation", h);
    setStatus("on");
  }, []);

  /** Sets straight again at the next reading. */
  const recentre = useCallback(() => {
    zero.current = null;
  }, []);

  useEffect(() => () => {
    if (handler.current) window.removeEventListener("deviceorientation", handler.current);
  }, []);

  return { status, reading, start, stop, recentre };
}
