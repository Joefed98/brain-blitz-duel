/**
 * Apex's steering schemes on a phone (the Sports redesign, Dec 2026; input mapping only, no stamp). Every scheme sends
 * exactly the joystick's event (RACING_INPUT_STICK with a = steer and b = throttle / brake, each −100 … 100 in steps of
 * 5), so the sim, the input log, the server's replay and the score are the same whichever is chosen:
 *
 *  - "stick" (the default): today's one-thumb joystick, unchanged (racing.tsx's pointer mapping).
 *  - "tilt": lean the phone to steer (full lock at TILT_FULL_DEG), the throttle automatic (b = 100), holding anywhere
 *    brakes (b = −100).
 *  - "thumbs": two-thumb hold zones: holding the left half steers left and the right half right (gently near the middle,
 *    full lock at the edge) with the throttle on; both together brake; lifting both coasts (b = 0).
 *
 * The choice is kept on this device (`duelz-apex-steer:v1`), set in the game menu (GameMenu.tsx). Each non-default
 * scheme shows a one-time hint low on the screen on its first race (`duelz-apex-steer-hint:v1`). The pure mappings
 * here are what three-racing-check proves stay inside RACING_INPUT_RANGES.
 */
import { useSyncExternalStore } from "react";
import { RACING_INPUT_STICK, RACING_STICK_MAX } from "./racing";

export type RacingSteerScheme = "stick" | "tilt" | "thumbs";
export const RACING_STEER_SCHEMES: readonly RacingSteerScheme[] = ["stick", "tilt", "thumbs"];
export const RACING_STEER_LABEL: Record<RacingSteerScheme, string> = { stick: "Stick", tilt: "Tilt", thumbs: "Thumbs" };
export const RACING_STEER_KEY = "duelz-apex-steer:v1";
export const RACING_STEER_HINT_KEY = "duelz-apex-steer-hint:v1";
/** The lean (degrees) that gives full lock. */
export const TILT_FULL_DEG = 35;
/** The steer a hold at the middle of the screen gives on the two-thumb zones (full lock at the screen's edge). */
export const THUMBS_MIN_STEER = 40;

export interface RacingStickPayload {
  k: number;
  a: number;
  b: number;
  c: number;
}

const step5 = (v: number) => Math.round(Math.max(-RACING_STICK_MAX, Math.min(RACING_STICK_MAX, v)) / 5) * 5;

/** Tilt's steer for a lean (degrees, + right; the device's gamma in portrait). */
export function tiltSteer(gammaDeg: number): number {
  if (!Number.isFinite(gammaDeg)) return 0;
  return step5((gammaDeg / TILT_FULL_DEG) * RACING_STICK_MAX) || 0;
}

/** Tilt's event: the lean steers, the throttle is automatic, a hold brakes. */
export function tiltPayload(gammaDeg: number, braking: boolean): RacingStickPayload {
  return { k: RACING_INPUT_STICK, a: tiltSteer(gammaDeg), b: braking ? -RACING_STICK_MAX : RACING_STICK_MAX, c: 0 };
}

/**
 * The two-thumb zones' event for the fingers held now (x in CSS px across a box `width` wide): left half, right half,
 * both (brake) or neither (coast). Further from the middle steers harder.
 */
export function thumbsPayload(held: readonly number[], width: number): RacingStickPayload {
  const w = Math.max(1, width);
  let left: number | null = null;
  let right: number | null = null;
  for (const x of held) {
    if (!Number.isFinite(x)) continue;
    if (x < w / 2) left = left === null ? x : Math.min(left, x);
    else right = right === null ? x : Math.max(right, x);
  }
  if (left !== null && right !== null) return { k: RACING_INPUT_STICK, a: 0, b: -RACING_STICK_MAX, c: 0 };
  if (left === null && right === null) return { k: RACING_INPUT_STICK, a: 0, b: 0, c: 0 };
  const x = (left ?? right)!;
  const dist = Math.min(1, Math.abs(x - w / 2) / (w * 0.4));
  const amount = step5(THUMBS_MIN_STEER + (RACING_STICK_MAX - THUMBS_MIN_STEER) * dist);
  return { k: RACING_INPUT_STICK, a: left !== null ? -amount : amount, b: RACING_STICK_MAX, c: 0 };
}

/* ================================ The device's choice ================================ */

let cached: RacingSteerScheme | null = null;
let version = 0;
const listeners = new Set<() => void>();

export function racingSteerScheme(): RacingSteerScheme {
  if (cached) return cached;
  let v: string | null = null;
  try {
    v = typeof window === "undefined" ? null : window.localStorage.getItem(RACING_STEER_KEY);
  } catch {
    v = null;
  }
  cached = v === "tilt" || v === "thumbs" ? v : "stick";
  return cached;
}

export function setRacingSteerScheme(scheme: RacingSteerScheme): void {
  cached = scheme;
  version += 1;
  try {
    window.localStorage.setItem(RACING_STEER_KEY, scheme);
  } catch {
    /* kept for this visit */
  }
  for (const fn of [...listeners]) fn();
}

function subscribe(fn: () => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function useRacingSteerScheme(): RacingSteerScheme {
  useSyncExternalStore(subscribe, () => version, () => 0);
  return racingSteerScheme();
}

/** Whether this device can steer by leaning (a phone or tablet with motion sensors). */
export function tiltAvailable(): boolean {
  return typeof window !== "undefined" && "DeviceOrientationEvent" in window && (navigator.maxTouchPoints ?? 0) > 0;
}

/** iPhone asks before a page may read the motion sensors: ask (from a tap). Resolves whether it may. */
export async function askTiltPermission(): Promise<boolean> {
  const D = (typeof window !== "undefined" ? (window as unknown as { DeviceOrientationEvent?: { requestPermission?: () => Promise<string> } }).DeviceOrientationEvent : undefined) ?? undefined;
  if (!D) return false;
  if (typeof D.requestPermission !== "function") return true;
  try {
    return (await D.requestPermission()) === "granted";
  } catch {
    return false;
  }
}

/** Whether a scheme's one-time hint has been shown on this device. */
export function racingSteerHintSeen(scheme: RacingSteerScheme): boolean {
  if (scheme === "stick") return true;
  try {
    const raw = window.localStorage.getItem(RACING_STEER_HINT_KEY);
    return raw ? Boolean((JSON.parse(raw) as Record<string, boolean>)[scheme]) : false;
  } catch {
    return true;
  }
}

export function markRacingSteerHintSeen(scheme: RacingSteerScheme): void {
  try {
    const raw = window.localStorage.getItem(RACING_STEER_HINT_KEY);
    const o = raw ? (JSON.parse(raw) as Record<string, boolean>) : {};
    o[scheme] = true;
    window.localStorage.setItem(RACING_STEER_HINT_KEY, JSON.stringify(o));
  } catch {
    /* shown again next time */
  }
}

/* ================================ What the controls show (read by the 3D view's overlay) ================================ */

export interface RacingSteerLive {
  scheme: RacingSteerScheme;
  /** Tilt: the lean now (degrees). */
  tiltDeg: number;
  /** Tilt or thumbs: a hold is braking. Thumbs: which zones are held. */
  braking: boolean;
  left: boolean;
  right: boolean;
  /** The one-time hint shows on this race. */
  hint: boolean;
  /** The 3D view is drawing (it draws the schemes' marks and the hint; the 2D fallback shows the hint in the page). */
  view3d: boolean;
}

let live: RacingSteerLive = { scheme: "stick", tiltDeg: 0, braking: false, left: false, right: false, hint: false, view3d: false };
export function racingSteerLive(): RacingSteerLive {
  return live;
}
export function setRacingSteerLive(next: Partial<RacingSteerLive>): void {
  live = { ...live, ...next };
}
export function resetRacingSteerLive(): void {
  live = { scheme: "stick", tiltDeg: 0, braking: false, left: false, right: false, hint: false, view3d: false };
}

/** The hint's words, low on the screen. */
export const RACING_STEER_HINT: Record<Exclude<RacingSteerScheme, "stick">, string> = {
  tilt: "Lean the phone to steer · hold anywhere to brake",
  thumbs: "Hold left or right to steer · both to brake",
};
