import { useSyncExternalStore } from "react";

import { useLayoutMode } from "@/lib/layoutMode";

/**
 * The answer reveal on wider screens (answer reveal redesign PR 5, 5 Dec 2026; Joe's "A with arc", the canvas's Wide
 * board). Presentation only: the same stored score, lines and boards, laid out for the screen.
 *
 * - `column`: a computer (the desktop layout) or a tablet held sideways (1024 px wide and up, landscape). A puzzle's
 *   board is square and bound by the height, so the score column (arc, tier word, verdict, parts) stands on its left
 *   and the board takes all the height; an arcade picture is wide, so its band stays across the top and the picture
 *   takes the column's full width under it.
 * - `tablet`: an upright tablet. The phone's layout with the large arc.
 * - null: a phone, exactly as before.
 *
 * Only on a computer do the parts open in place (`partsInPlace`); everywhere else they open the breakdown sheet.
 */
export type RevealWide = "column" | "tablet" | null;

/** A tablet held sideways: as wide as the desktop layout, landscape. */
export const SIDEWAYS_TABLET_QUERY = "(min-width: 1024px) and (min-height: 500px) and (orientation: landscape)";

/** The arc's size on a computer and on a tablet, px (the canvas's Wide board: 200 px beside or above the picture). */
export const WIDE_ARC = 200;

function sideways(): boolean {
  return typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia(SIDEWAYS_TABLET_QUERY).matches;
}

function subscribe(change: () => void): () => void {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return () => {};
  const list = window.matchMedia(SIDEWAYS_TABLET_QUERY);
  list.addEventListener?.("change", change);
  return () => list.removeEventListener?.("change", change);
}

/** The reveal's wide layout now and on every change (null on the server and while hydrating, as the phone). */
export function useRevealWide(): { wide: RevealWide; partsInPlace: boolean } {
  const mode = useLayoutMode();
  const turned = useSyncExternalStore(subscribe, sideways, () => false);
  const wide: RevealWide = mode === "desktop" || (mode === "tablet" && turned) ? "column" : mode === "tablet" ? "tablet" : null;
  return { wide, partsInPlace: mode === "desktop" };
}
