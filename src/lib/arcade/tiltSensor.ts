/**
 * Reading the phone's tilt (phone only, never a sim): what Downhill's tilt (downhillTilt.ts) and Vertigo's
 * (vertigoSteer.ts) share. Moved here from downhillTilt.ts unchanged (22 Dec 2026).
 *
 * iPhone Safari gives no motion readings until the page asks (`DeviceOrientationEvent.requestPermission()`, which must
 * run inside a tap); Android gives them straight away.
 */

/** The side-to-side tilt of a reading as the screen is turned (degrees, right positive), or null without one. */
export function screenTiltDeg(e: { beta: number | null; gamma: number | null }, screenAngle: number): number | null {
  const beta = e.beta;
  const gamma = e.gamma;
  if (beta === null || gamma === null) return null;
  const turn = ((screenAngle % 360) + 360) % 360;
  if (turn === 90) return beta;
  if (turn === 270) return -beta;
  if (turn === 180) return -gamma;
  return gamma;
}

/** How far the screen is turned from upright (degrees). */
export function screenAngleNow(): number {
  if (typeof window === "undefined") return 0;
  const so = window.screen?.orientation?.angle;
  if (typeof so === "number") return so;
  const legacy = (window as unknown as { orientation?: number }).orientation;
  return typeof legacy === "number" ? legacy : 0;
}

/** Whether this browser has motion readings at all. */
export function tiltSupported(): boolean {
  return typeof window !== "undefined" && "DeviceOrientationEvent" in window;
}

type AskingEvent = { requestPermission?: () => Promise<string> };

/** Whether this browser gives readings only after asking inside a tap (iPhone). */
export function tiltNeedsAsking(): boolean {
  return tiltSupported() && typeof (window as unknown as { DeviceOrientationEvent: AskingEvent }).DeviceOrientationEvent.requestPermission === "function";
}

/** Asks for motion readings (call it inside a tap: iPhone refuses otherwise). */
export async function askTilt(): Promise<"granted" | "denied" | "unsupported"> {
  if (!tiltSupported()) return "unsupported";
  const DOE = (window as unknown as { DeviceOrientationEvent: AskingEvent }).DeviceOrientationEvent;
  if (typeof DOE.requestPermission !== "function") return "granted";
  try {
    return (await DOE.requestPermission()) === "granted" ? "granted" : "denied";
  } catch {
    return "denied";
  }
}
