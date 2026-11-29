/**
 * The screen edge (lane C, PR C6, Joe's change of 29 Nov 2026): one shared, fine edge glow for every edge effect: the
 * combo's charge and crackle (C2), the last ten seconds' gold flash and red beat (C4), and lane B's green GO flash.
 *
 * Where it runs:
 *  - a phone or tablet: the screen's own edges, left, right and bottom, and across the top just below the game header
 *    (`[data-game-frame-header]`), so the header and its score stay clear;
 *  - a computer (`[data-layout="desktop"]`): the game column (the live round's `[data-game-stage]`), below the header
 *    where there is one: the side panels and the rail are their own UI, and a glow round the whole window would sit on
 *    them, far from the play.
 *
 * The API (for lane B and the kit): `edgeFlash(tone, kind)`.
 *  - tone: "gold" | "green" | "red" | "cyan";
 *  - kind: "flash" (the default: one strong edge flash, about 0.9 s) or "beat" (a subtle one-second pulse that peaks
 *    18 % in, as lane A's timer pulse does);
 *  - reduced motion: a soft tint (a flash fades gently; beats hold a faint still glow while they keep coming);
 *  - nothing in an intro demo or a replay; drawn by components/fx/ScreenEdge.tsx (mounted by FxLayer on every game
 *    screen), pointer-events none, nothing in the markup until the first call.
 */
import { demoHushed, replayOnScreen } from "@/lib/sound";

export type EdgeTone = "gold" | "green" | "red" | "cyan";
export type EdgeKind = "flash" | "beat";
export type EdgeBox = { x: number; y: number; w: number; h: number };
type Rect = { left: number; top: number; right: number; bottom: number; width: number; height: number };

/** A flash's length, and a beat's (and its peak, as lane A's timer pulse). */
export const EDGE_FLASH_MS = 900;
export const EDGE_BEAT_MS = 960;
export const EDGE_BEAT_PEAK = 0.18;

export interface EdgeEvent {
  tone: EdgeTone;
  kind: EdgeKind;
  n: number;
}

const listeners = new Set<(e: EdgeEvent) => void>();
let count = 0;

export function onEdgeFlash(fn: (e: EdgeEvent) => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

/** Flashes (or beats) the screen edge in `tone`. Safe anywhere; does nothing in a demo, a replay or with no screen. */
export function edgeFlash(tone: EdgeTone, kind: EdgeKind = "flash"): void {
  if (typeof window === "undefined" || demoHushed() || replayOnScreen()) return;
  count += 1;
  for (const fn of listeners) fn({ tone, kind, n: count });
}

/** The edge's box in the layer's own pixels (see the header). */
export function edgeRect(layer: Rect, header: Rect | null, stage: Rect | null, desktop: boolean): EdgeBox {
  if (desktop && stage) {
    const top = Math.max(stage.top, header?.bottom ?? stage.top);
    return { x: stage.left - layer.left, y: top - layer.top, w: stage.width, h: Math.max(0, stage.bottom - top) };
  }
  const top = Math.max(layer.top, header?.bottom ?? stage?.top ?? layer.top);
  return { x: 0, y: top - layer.top, w: layer.width, h: Math.max(0, layer.bottom - top) };
}

/** The edge's box for the page as it is, relative to `layer` (FxLayer's layer), or null with no layer. */
export function edgeBox(layer: HTMLElement | null): EdgeBox | null {
  if (!layer || typeof document === "undefined") return null;
  const header = document.querySelector("[data-game-frame-header]");
  const stage = document.querySelector("[data-game-stage]");
  const desktop = !!(layer.closest('[data-layout="desktop"]') ?? document.querySelector('[data-layout="desktop"]'));
  const b = edgeRect(layer.getBoundingClientRect(), header?.getBoundingClientRect() ?? null, stage?.getBoundingClientRect() ?? null, desktop);
  return b.w > 20 && b.h > 20 ? b : null;
}
