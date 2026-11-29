/**
 * Route transitions (Lane D, stage 11, 29 Nov 2026; docs/sound-cues is for sound, this is motion: look in
 * src/components/transitions/transitions.css). A light crossfade between two screens through the browser's View
 * Transitions API, which the router runs around its own DOM update.
 *
 * Which navigations:
 *  - only between two of the app's own browsing screens (TRANSITION_SCREENS: the tabs, More and what it opens, Profile,
 *    Friends, the leaderboards, a game's page…), never into or out of a room, a round, a daily or challenge run, a rated
 *    match or a tournament, where timing matters and the screen must never be held;
 *  - a move to another path, or (on the same path) a game's page opening or closing (`?page=`); a filter, a chip, a
 *    search word or a hash changes nothing visible enough to fade;
 *  - never the first screen, never in a hidden tab, never where `document.startViewTransition` is missing (the router
 *    then just navigates), and never under automation (the checks' browsers) unless a page sets
 *    `window.__DUELZ_ALLOW_TRANSITIONS__` (ignored in a production build).
 * Calm (a reduced-motion player or Battery saver): the same fade, shorter, nothing else moves.
 *
 * The decision is made on the router's `onBeforeLoad` (before the router asks for a transition), by setting the router's
 * `defaultViewTransition` to true or false for that one navigation: the router's own per-navigation `types` callback is
 * only consulted by browsers that know view-transition types, and the older ones that have `startViewTransition` but not
 * types (Safari 18.0–18.1) would then animate every navigation, rooms included.
 */
import type { AnyRouter } from "@tanstack/react-router";

import { batterySaverOn } from "@/lib/battery";
import { prefersReducedMotion } from "@/lib/motion";

import "./transitions.css";

export type TransitionMode = "fade" | "calm";

/** The screens a transition may start from or end on (their pathnames). */
export const TRANSITION_SCREENS: readonly string[] = [
  "/",
  "/play",
  "/practice",
  "/tournaments",
  "/shop",
  "/more",
  "/profile",
  "/friends",
  "/leaderboards",
  "/challenges",
  "/customise",
  "/account",
  "/settings",
  "/badges",
  "/card",
  "/tiers",
  "/daily-archive",
  "/daily-board",
  "/tournament-rules",
];

/** How long html[data-vt] outlives the router's commit: past the transition's end (the longest is --jz-dur-page, 220 ms). */
export const TRANSITION_HOLD_MS = 600;

export interface Loc {
  pathname: string;
  search?: unknown;
}

const clean = (pathname: string) => (pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname) || "/";
const param = (loc: Loc, name: string): string | undefined => {
  const v = (loc.search as Record<string, unknown> | undefined)?.[name];
  return typeof v === "string" && v ? v : undefined;
};

/** True for a screen a transition may touch: one of TRANSITION_SCREENS, and not a practice round (`?game=`). */
export function isTransitionScreen(loc: Loc): boolean {
  const path = clean(loc.pathname);
  if (!TRANSITION_SCREENS.includes(path)) return false;
  if (path === "/practice" && param(loc, "game")) return false;
  return true;
}

/** The transition for a navigation, or null for none. Pure. */
export function transitionMode(from: Loc | undefined, to: Loc, calm: boolean): TransitionMode | null {
  if (!from) return null;
  if (!isTransitionScreen(from) || !isTransitionScreen(to)) return null;
  const samePath = clean(from.pathname) === clean(to.pathname);
  if (samePath && param(from, "page") === param(to, "page")) return null;
  return calm ? "calm" : "fade";
}

/** A browser under automation, unless the page allows transitions (never readable in a production build). */
function automated(): boolean {
  try {
    if (typeof navigator === "undefined" || navigator.webdriver !== true) return false;
    if (import.meta.env.PROD) return true;
    return !(window as unknown as Record<string, unknown>)["__DUELZ_ALLOW_TRANSITIONS__"];
  } catch {
    return false;
  }
}

/** Whether this browser, right now, may run a transition at all. */
export function transitionsAvailable(): boolean {
  return (
    typeof document !== "undefined" &&
    typeof document.startViewTransition === "function" &&
    document.visibilityState !== "hidden" &&
    !automated()
  );
}

/** Calm: reduced motion or Battery saver. */
export function transitionCalm(): boolean {
  return prefersReducedMotion() || batterySaverOn();
}

/**
 * Listens to the router and decides each navigation. Returns the unsubscribe. A no-op on the server.
 */
export function installRouteTransitions(router: AnyRouter): () => void {
  if (typeof document === "undefined") return () => {};
  const root = document.documentElement;
  let hold: number | undefined;
  const clear = () => {
    if (hold !== undefined) window.clearTimeout(hold);
    hold = undefined;
    root.removeAttribute("data-vt");
  };
  const offBefore = router.subscribe("onBeforeLoad", (event) => {
    clear();
    const mode = transitionsAvailable() ? transitionMode(event.fromLocation, event.toLocation, transitionCalm()) : null;
    (router.options as { defaultViewTransition?: boolean }).defaultViewTransition = mode !== null;
    if (mode) root.setAttribute("data-vt", mode);
  });
  // The screen has changed: keep the attribute until the animation is over, then drop it.
  const offResolved = router.subscribe("onResolved", () => {
    if (!root.hasAttribute("data-vt")) return;
    if (hold !== undefined) window.clearTimeout(hold);
    hold = window.setTimeout(clear, TRANSITION_HOLD_MS);
  });
  return () => {
    offBefore();
    offResolved();
    clear();
  };
}
