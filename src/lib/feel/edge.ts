/**
 * The screen edge (lane C, PR C6, Joe's change of 29 Nov 2026): one shared, fine edge glow for every edge effect: the
 * combo's charge and crackle (C2), the last ten seconds' gold flash and red beat (C4), and lane B's green GO flash.
 *
 * Where it runs (Joe's amendments, 29 Nov 2026): a full rectangle round the whole window on every device, phone, tablet
 * and computer alike, over the header, its score, the rail and the side panels. The glow is fine, about 16 px deep at
 * most, so their text stays readable through it. Its layer is fixed to the window (attached to the page's body), so
 * nothing is measured and nothing in the app's layout can cut it off.
 *
 * The API (for lane B and the kit): `edgeFlash(tone, kind?, ms?)`.
 *  - tone: "gold" | "green" | "red" | "cyan";
 *  - kind: "flash" (the default: one strong edge flash, about 0.9 s), "beat" (a subtle one-second pulse that peaks
 *    18 % in, as lane A's timer pulse does) or "go" (GO's flash, Joe 30 Nov 2026: in at once, then a gentle fade over
 *    FEEL_TIMINGS.goFlashMs, 1.2 s: lane B calls `edgeFlash("green", "go")`);
 *  - ms: a flash's own length (the 10 s mark's gold flash passes FEEL_TIMINGS.surgeFlashMs); else its kind's;
 *  - strength: a beat's step, 0 (faint) to 1 (strongest) (Joe, 2 Dec 2026: the last ten seconds' beats build a step a
 *    second; FEEL_TIMINGS.edges.surgeBeat); a beat with none keeps the plain beat;
 *  - reduced motion: a soft tint (a flash fades gently; beats hold a faint still glow while they keep coming);
 *  - nothing in an intro demo or a replay; drawn by components/fx/ScreenEdge.tsx (mounted by FxLayer on every game
 *    screen), pointer-events none, nothing in the markup until the first call.
 */
import { FEEL_TIMINGS } from "./timings";
import { demoHushed, replayOnScreen } from "@/lib/sound";

export type EdgeTone = "gold" | "green" | "red" | "cyan";
export type EdgeKind = "flash" | "beat" | "go";
export type EdgeBox = { x: number; y: number; w: number; h: number };

/** A flash's length, and a beat's (and its peak, as lane A's timer pulse). GO's is EDGE_GO_MS (FEEL_TIMINGS.goFlashMs). */
export const EDGE_FLASH_MS = 900;
export const EDGE_GO_MS = FEEL_TIMINGS.goFlashMs;
export const EDGE_BEAT_MS = 960;
export const EDGE_BEAT_PEAK = 0.18;

export interface EdgeEvent {
  tone: EdgeTone;
  kind: EdgeKind;
  n: number;
  /** A flash's own length, ms (default EDGE_FLASH_MS; the 10 s mark's is FEEL_TIMINGS.surgeFlashMs). */
  ms?: number;
  /** A beat's step, 0 (faint) to 1 (strongest); absent: the plain beat. */
  strength?: number;
}

const listeners = new Set<(e: EdgeEvent) => void>();
let count = 0;

export function onEdgeFlash(fn: (e: EdgeEvent) => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

/**
 * A held glow on the same edge (Overcharge, set 2; additive, edgeFlash is unchanged):
 *  - "build": rises over EDGE_HOLD_BUILD_MS (the 1.5 s before it starts);
 *  - "on": holds, a steady glow;
 *  - "ending": three slow bright–dim pulses over EDGE_HOLD_END_MS, then off (reduced motion: three gentle steps down);
 *  - "off": gone.
 */
export type EdgeHoldMode = "build" | "on" | "ending" | "off";
/** Overcharge's build-up and end pulses, ms (FEEL_TIMINGS.overcharge, lib/feel/timings.ts). */
export const EDGE_HOLD_BUILD_MS = FEEL_TIMINGS.overcharge.buildMs;
export const EDGE_HOLD_END_MS = FEEL_TIMINGS.overcharge.endMs;
export interface EdgeHoldEvent {
  tone: EdgeTone;
  mode: EdgeHoldMode;
}
const holdListeners = new Set<(e: EdgeHoldEvent) => void>();

export function onEdgeHold(fn: (e: EdgeHoldEvent) => void): () => void {
  holdListeners.add(fn);
  return () => holdListeners.delete(fn);
}

/** Holds (or builds, ends, clears) a glow round the screen edge in `tone`. Nothing in a demo or a replay. */
export function edgeHold(tone: EdgeTone, mode: EdgeHoldMode): void {
  if (typeof window === "undefined" || (mode !== "off" && (demoHushed() || replayOnScreen()))) return;
  for (const fn of holdListeners) fn({ tone, mode });
}

/** Flashes (or beats) the screen edge in `tone`. Safe anywhere; does nothing in a demo, a replay or with no screen. */
export function edgeFlash(tone: EdgeTone, kind: EdgeKind = "flash", ms?: number, strength?: number): void {
  if (typeof window === "undefined" || demoHushed() || replayOnScreen()) return;
  count += 1;
  const step = strength === undefined ? undefined : Math.max(0, Math.min(1, strength));
  for (const fn of listeners) fn({ tone, kind, n: count, ...(ms ? { ms } : {}), ...(step === undefined ? {} : { strength: step }) });
}

/** A value `t` (0–1) of the way from `range[0]` to `range[1]`. */
export const edgeStep = (range: readonly [number, number], t: number): number => range[0] + (range[1] - range[0]) * t;

/** The edge's box: the whole window, in the window's own pixels (the edge layer is fixed to it). */
export function edgeBox(): EdgeBox | null {
  if (typeof window === "undefined" || typeof document === "undefined") return null;
  const w = window.innerWidth;
  const h = window.innerHeight;
  return w > 20 && h > 20 ? { x: 0, y: 0, w, h } : null;
}
