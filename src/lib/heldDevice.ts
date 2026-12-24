/**
 * Whether this device is held and touched (a phone or tablet), never a computer with a mouse or trackpad. It lives
 * outside lib/arcade because nothing there may read the device or the layout (desktop-fairness-check); Vertigo's steering
 * (lib/arcade/vertigoSteer.ts) asks it which controls to offer. Moved from there unchanged, 24 Dec 2026.
 */
import { useSyncExternalStore } from "react";
import { KEYS_QUERY } from "@/lib/desktop";

function onPhone(): boolean {
  return typeof window !== "undefined" && (navigator.maxTouchPoints ?? 0) > 0 && !window.matchMedia(KEYS_QUERY).matches;
}
function subscribePhone(fn: () => void): () => void {
  const list = window.matchMedia(KEYS_QUERY);
  list.addEventListener?.("change", fn);
  return () => list.removeEventListener?.("change", fn);
}
export function useSteersByHand(): boolean {
  return useSyncExternalStore(subscribePhone, onPhone, () => false);
}
