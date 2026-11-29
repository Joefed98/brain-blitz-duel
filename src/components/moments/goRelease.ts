import { surge } from "@/design/motifs";

/**
 * GO! (lane B, 29 Nov 2026, Joe: "3-2-1 and GO"; display only). One fixed layer on the body, made at GO and gone in under
 * half a second, over the round's first moment: the word, a ring leaving outward and the motifs' gold surge. It outlives
 * the intro that starts it (the round takes over exactly on the shared clock; nothing waits for this) and never takes a
 * tap (`pointer-events: none`). Plain DOM like `surge()`: no React, no frame loop.
 *
 * Flash safety (WCAG 2.3.1): one flash a round. The surge is the only full-screen flash here (and it refuses a second
 * within a second); RoundIntro's `goStrike` (lane C) fires at the same instant, so the two read as one flash, and the
 * countdown's own last strike, on 1, is the small one with no screen brightening, a full second before.
 */
export const GO_IN_MS = 110;
export const GO_HOLD_MS = 280;
export const GO_OUT_MS = 170;
/** The layer is removed here: in + hold + out with a frame of slack. Under half a second. */
export const GO_TOTAL_MS = GO_HOLD_MS + GO_OUT_MS + 30;

let layer: HTMLDivElement | null = null;
let timers: ReturnType<typeof setTimeout>[] = [];

function clear() {
  for (const t of timers) clearTimeout(t);
  timers = [];
  layer?.remove();
  layer = null;
}

/** Releases GO: the word, the leaving ring and the surge. Safe to call more than once (a second call restarts it). */
export function releaseGo(now: number = Date.now()): boolean {
  if (typeof document === "undefined") return false;
  clear();
  const el = document.createElement("div");
  el.className = "go-release";
  el.setAttribute("aria-hidden", "true");
  el.setAttribute("data-go-release", "");
  el.setAttribute("data-phase", "0");
  el.innerHTML = '<span class="go-release-ring"></span><p class="go-release-word">GO!</p>';
  document.body.appendChild(el);
  layer = el;
  void el.offsetWidth; // the first state is painted before the in-transition starts
  el.setAttribute("data-phase", "1");
  timers.push(
    setTimeout(() => el.setAttribute("data-phase", "2"), GO_HOLD_MS),
    setTimeout(clear, GO_TOTAL_MS),
  );
  surge(now);
  return true;
}

/** Test hook: take the layer away at once. */
export function resetGoForTest(): void {
  clear();
}
