import { surge } from "@/design/motifs";
import { addGoEdgeFlash } from "./goEdgeFlash";

/**
 * GO! (lane B, 29 Nov 2026, Joe: "3-2-1 and GO"; display only). One fixed layer on the body, made at GO and gone in under
 * half a second, over the round's first moment: the bolt bursts where the countdown's bolt was, "GO!" takes the
 * number's place below the bolt (each laid from the anchor `noteGoAnchor` kept, so the hand-over from the countdown to
 * GO is one picture) and one green flash runs in a full rectangle round the whole window (goEdgeFlash.ts; the timer's
 * first colour, --jz-timer-1; edges only, so the middle of the game stays fully visible). The countdown's number is hidden
 * the moment GO! appears. It outlives the intro that starts it (the round takes over exactly
 * on the shared clock; nothing waits for this) and never takes a tap (`pointer-events: none`). Plain DOM like `surge()`:
 * no React, no frame loop.
 *
 * No full-screen flash on a normal round (Joe, 29 Nov 2026: the game stays visible throughout). The motifs' gold surge
 * is the final round's alone (`releaseGo({ surge: true })`, PR 4), so that moment is bigger. Flash safety (WCAG 2.3.1):
 * RoundIntro's `goStrike` (lane C, a soft brightening) fires at the same instant, and the surge refuses a second flash
 * within a second, so a round has at most one flash.
 */
export const GO_IN_MS = 110;
export const GO_HOLD_MS = 280;
export const GO_OUT_MS = 170;
/** The word and the bolt burst are gone by GO_HOLD_MS + GO_OUT_MS: under half a second. */
export const GO_WORD_MS = GO_HOLD_MS + GO_OUT_MS;
/** The green edge flash fades gently after the hold (Joe, 29 Nov 2026: about 1.2 s in all, like lane C's edge effects). */
export const GO_EDGE_FADE_MS = 900;
/** The layer is removed here: the hold, the edge's long fade and a frame or two of slack (about 1.2 s). */
export const GO_TOTAL_MS = GO_HOLD_MS + GO_EDGE_FADE_MS + 30;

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

const BOLT = '<svg class="go-release-bolt" viewBox="0 0 24 34" aria-hidden="true"><path d="M14 1 L3 19 H11 L8 33 L21 13 H13 Z"/></svg>';

let layer: HTMLDivElement | null = null;
let timers: ReturnType<typeof setTimeout>[] = [];

function clear() {
  for (const t of timers) clearTimeout(t);
  timers = [];
  layer?.remove();
  layer = null;
}

export interface GoOptions {
  /** The motifs' full-screen gold surge: the final round's alone (default: none, the game stays visible). */
  surge?: boolean;
  /** The clock `surge()` reads (tests). */
  now?: number;
}

/** Releases GO: the bolt's burst, the word and the green edge flash. Safe to call more than once (a second call restarts it). */
export function releaseGo({ surge: withSurge = false, now = Date.now() }: GoOptions = {}): boolean {
  if (typeof document === "undefined") return false;
  clear();
  const a = anchor ?? fallbackAnchor();
  anchor = null;
  const el = document.createElement("div");
  el.className = "go-release";
  el.setAttribute("aria-hidden", "true");
  el.setAttribute("data-go-release", "");
  el.setAttribute("data-phase", "0");
  el.style.setProperty("--go-stage", `${a.stage.size}px`);
  const at = (cx: number, cy: number) => `left:${cx}px;top:${cy}px`;
  el.innerHTML =
    BOLT.replace("<svg ", `<svg style="${at(a.stage.cx, a.stage.cy)}" `) +
    `<p class="go-release-word" style="${at(a.digit.cx, a.digit.cy)}">GO!</p>`;
  addGoEdgeFlash(el);
  // The number goes the moment GO! appears (it is the word's place): nothing of it shows behind.
  document.querySelectorAll(".countdown-digit").forEach((digit) => digit.setAttribute("data-go-hidden", ""));
  document.body.appendChild(el);
  layer = el;
  void el.offsetWidth; // the first state is painted before the in-transition starts
  el.setAttribute("data-phase", "1");
  timers.push(
    setTimeout(() => el.setAttribute("data-phase", "2"), GO_HOLD_MS),
    setTimeout(clear, GO_TOTAL_MS),
  );
  if (withSurge) surge(now);
  return true;
}

/** Test hook: take the layer away at once. */
export function resetGoForTest(): void {
  clear();
  anchor = null;
}
