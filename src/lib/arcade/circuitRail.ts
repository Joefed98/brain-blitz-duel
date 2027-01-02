/**
 * Which side of the board Circuit Duel's Overdrive rail stands on (circuitRev 3, 1 Jan 2027; display only, no stamp): the
 * right, or the left for a left thumb. The rail's own button changes it while the first pulse is counting down. Every tap
 * and hold sends the same events either way. Kept on this device.
 */
import { useSyncExternalStore } from "react";

export type RailSide = "left" | "right";
export const CIRCUIT_RAIL_KEY = "duelz-circuit-rail:v1";

let cached: RailSide | null = null;
const listeners = new Set<() => void>();

export function circuitRail(): RailSide {
  if (cached !== null) return cached;
  try {
    cached = typeof window !== "undefined" && window.localStorage.getItem(CIRCUIT_RAIL_KEY) === "left" ? "left" : "right";
  } catch {
    cached = "right";
  }
  return cached;
}

export function setCircuitRail(side: RailSide): void {
  cached = side;
  try {
    window.localStorage.setItem(CIRCUIT_RAIL_KEY, side);
  } catch {
    /* device storage unavailable: kept for this visit */
  }
  for (const l of listeners) l();
}

export function useCircuitRail(): RailSide {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    circuitRail,
    () => "right",
  );
}
