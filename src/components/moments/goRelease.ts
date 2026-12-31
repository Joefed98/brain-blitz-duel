import { CHARGE_BOLT } from "@/components/brand/logoGeometry";

import { goEdgeFlash } from "./goEdgeFlash";

/**
 * GO! (lane B, 29 Nov 2026, Joe: "3-2-1 and GO"; display only). One fixed layer on the body, made at GO and gone in under
 * half a second, over the round's first moment: the bolt bursts where the countdown's bolt was, "GO!" takes the
 * number's place below the bolt (each laid from the anchor `noteGoAnchor` kept, so the hand-over from the countdown to
 * GO is one picture) and one green flash runs round the whole window's edge (goEdgeFlash.ts: lane C's shared `edgeFlash("green")`, whose length is
 * tuned in lib/feel/edge.ts; edges only, so the middle of the game stays fully visible). The countdown's number is hidden
 * the moment GO! appears. It outlives the intro that starts it (the round takes over exactly
 * on the shared clock; nothing waits for this) and never takes a tap (`pointer-events: none`). Plain DOM like `surge()`:
 * no React, no frame loop.
 *
 * No full-screen flash on ANY round (Joe, 29 Nov 2026: the game stays visible throughout; 30 Nov 2026: the final round's GO is
 * the same green edge flash, no surge). The final round's GO differs in one thing only: a bigger bolt burst (`final`, PR 4;
 * the intensity of the final round builds through the round instead, see lastRoundSignal.ts). Flash safety (WCAG 2.3.1):
 * RoundIntro's `goStrike` (lane C, a soft brightening) fires at the same instant, so a round has one soft flash.
 */
export const GO_IN_MS = 110;
export const GO_HOLD_MS = 280;
export const GO_OUT_MS = 170;
/** The word and the bolt burst are gone by GO_HOLD_MS + GO_OUT_MS: under half a second. */
export const GO_WORD_MS = GO_HOLD_MS + GO_OUT_MS;
/** The layer is removed here: in + hold + out with a frame of slack. Under half a second. The green edge flash is lane C's
 *  shared layer's (its own length, EDGE_FLASH_MS in lib/feel/edge.ts), not this layer's. */
export const GO_TOTAL_MS = GO_WORD_MS + 30;

/** Where the countdown's bolt stage and number are on screen (centres and the stage's side, in CSS px). */
export interface GoAnchor {
  stage: { cx: number; cy: number; size: number };
  digit: { cx: number; cy: number };
}
let anchor: GoAnchor | null = null;

/** Notes where the stage and the number are (CountdownCharge, each second and on a resize). */
export function noteGoAnchor(stage: Element | null, digit: Element | null): void {
  if (!stage || !digit) return;
  const s = stage.getBoundingClientRect();
  const d = digit.getBoundingClientRect();
  if (!s.width) return;
  anchor = {
    stage: { cx: s.left + s.width / 2, cy: s.top + s.height / 2, size: s.width },
    digit: { cx: d.left + d.width / 2, cy: d.top + d.height / 2 },
  };
}

/** Where GO goes with no anchor (the intro never drew its stage): the screen's middle, the stage's own size rule. */
function fallbackAnchor(): GoAnchor {
  const w = typeof window === "undefined" ? 375 : window.innerWidth;
  const h = typeof window === "undefined" ? 667 : window.innerHeight;
  const size = Math.min(w * 0.86, h * 0.5, 384);
  const cy = h / 2 - 40;
  return { stage: { cx: w / 2, cy, size }, digit: { cx: w / 2, cy: cy + size / 2 + 40 } };
}

const BOLT = `<svg class="go-release-bolt" viewBox="0 0 24 34" aria-hidden="true"><defs><linearGradient id="go-gold" x1="0.2" y1="0" x2="0.8" y2="1"><stop offset="0" class="countdown-gold-1"/><stop offset="0.3" class="countdown-gold-2"/><stop offset="0.52" class="countdown-gold-1"/><stop offset="0.76" class="countdown-gold-3"/><stop offset="1" class="countdown-gold-2"/></linearGradient></defs><path d="${CHARGE_BOLT}"/></svg>`;

let layer: HTMLDivElement | null = null;
let timers: ReturnType<typeof setTimeout>[] = [];

function clear() {
  for (const t of timers) clearTimeout(t);
  timers = [];
  layer?.remove();
  layer = null;
}

export interface GoOptions {
  /** The room's final round: the same GO with a bigger bolt burst (no surge, the same green edge flash). */
  final?: boolean;
}

/** Releases GO: the bolt's burst, the word and the green edge flash. Safe to call more than once (a second call restarts it). */
export function releaseGo({ final = false }: GoOptions = {}): boolean {
  if (typeof document === "undefined") return false;
  clear();
  const a = anchor ?? fallbackAnchor();
  anchor = null;
  const el = document.createElement("div");
  el.className = "go-release";
  el.setAttribute("aria-hidden", "true");
  el.setAttribute("data-go-release", "");
  el.setAttribute("data-phase", "0");
  if (final) el.setAttribute("data-final", "");
  el.style.setProperty("--go-stage", `${a.stage.size}px`);
  const at = (cx: number, cy: number) => `left:${cx}px;top:${cy}px`;
  el.innerHTML =
    BOLT.replace("<svg ", `<svg style="${at(a.stage.cx, a.stage.cy)}" `) +
    `<p class="go-release-word" style="${at(a.digit.cx, a.digit.cy)}">GO!</p>`;
  goEdgeFlash();
  // The number goes the moment GO! appears (it is the word's place): nothing of it shows behind.
  document.querySelectorAll(".countdown-digit").forEach((digit) => digit.setAttribute("data-go-hidden", ""));
  document.body.appendChild(el);
  layer = el;
  // @starting-style supplies the first state when this layer joins the page.
  // Older browsers need a layout read between the two states to start the transition.
  if (typeof window === "undefined" || !("CSSStartingStyleRule" in window)) void el.offsetWidth;
  el.setAttribute("data-phase", "1");
  timers.push(
    setTimeout(() => el.setAttribute("data-phase", "2"), GO_HOLD_MS),
    setTimeout(clear, GO_TOTAL_MS),
  );
  return true;
}

/** Test hook: take the layer away at once. */
export function resetGoForTest(): void {
  clear();
  anchor = null;
}
