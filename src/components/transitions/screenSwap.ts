/**
 * The game page's swap under a view transition (Lane D, stage 11, PR 5b; docs/transitions.md): the game tile's art flying
 * into its page and back, and nothing else. Every other screen change in the app stays instant.
 *
 * The Games screen changes its own state the instant a tile or Back is tapped (`openPage` / `closePage`,
 * src/routes/practice.tsx), so a transition started afterwards would find the new screen already on show. `swapScreen`
 * runs that state change INSIDE `document.startViewTransition`: the browser captures the old screen (and the tapped
 * tile's art, named `game-art`, sharedElement.ts), calls `update` (flushed synchronously, so the new screen is in the DOM
 * when the browser captures it), and animates between the two.
 *
 *  - Normal: the page fades in over the catalogue (--jz-dur-page) while the tile's art flies to its place in the page's
 *    header (--jz-dur-sheet-in), and back on Back.
 *  - Calm (reduced motion, Battery saver): the plain short crossfade (--jz-dur-reduced); nothing is named, nothing flies.
 *  - Where transitions can't run (availability.ts) `update` just runs, as before. `update` runs exactly once whatever
 *    happens, and a swap that never reports being over is dropped after SWAP_MAX_MS so nothing stays named or marked.
 *  - A keyboard activation takes the same path (the app's handler calls this either way). The browser's own Back (a popstate)
 *    isn't a tap: the page closes instantly, as every other screen change does.
 */
import { flushSync } from "react-dom";

import { transitionCalm, transitionsAvailable } from "./availability";
import { clearShared, prepareShared, type SharedPlan } from "./sharedElement";
import "./transitions.css";

export const SWAP_MAX_MS = 2500;

let active = false;

/** True from the swap's start until its transition is over. */
export function swapActive(): boolean {
  return active;
}

/** The event being handled right now (the tap that called us), if the browser tells. */
function currentTarget(): EventTarget | null {
  try {
    return (window as unknown as { event?: Event }).event?.target ?? null;
  } catch {
    return null;
  }
}

/**
 * While a swap runs the browser hit-tests the layer it draws over the page (the old and new screens' snapshots), so a tap
 * on the new page lands on the root and reaches nothing (motion audit M19, Dec 2026; `pointer-events: none` on the
 * view-transition pseudo-elements is not honoured by Chromium). `tapThrough` names a control of the new page that must
 * not lose such a tap (the game page's Back): a click that lands on the root inside that control's box clicks it.
 */
export function swapScreen(update: () => void, plan: SharedPlan, tapThrough?: string): void {
  if (!transitionsAvailable() || active) {
    update();
    return;
  }
  const root = document.documentElement;
  const calm = transitionCalm();
  const tap = currentTarget();
  active = true;
  root.setAttribute("data-vt", calm ? "calm" : "fade");
  let timer: number | undefined;
  const passTap = (event: Event) => {
    if (!tapThrough || event.target !== root || !(event instanceof MouseEvent)) return;
    const control = document.querySelector<HTMLElement>(tapThrough);
    if (!control) return;
    const box = control.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) return;
    event.preventDefault();
    event.stopPropagation();
    control.click();
  };
  if (tapThrough) document.addEventListener("click", passTap, true);
  const done = () => {
    if (!active) return;
    active = false;
    if (tapThrough) document.removeEventListener("click", passTap, true);
    if (timer !== undefined) window.clearTimeout(timer);
    root.removeAttribute("data-vt");
    clearShared();
  };
  if (!calm) prepareShared(plan, tap);
  let ran = false;
  const run = () => {
    if (ran) return;
    ran = true;
    flushSync(update);
  };
  try {
    const transition = document.startViewTransition(async () => {
      run();
      // The destination is named by a MutationObserver (a microtask after the DOM changes): let it run before the browser captures.
      await Promise.resolve();
    });
    transition.finished.then(done, done);
    timer = window.setTimeout(done, SWAP_MAX_MS);
  } catch {
    run();
    done();
  }
  // If the browser skipped the callback entirely, the update still has to happen.
  window.setTimeout(() => {
    if (!ran) run();
  }, 0);
}
