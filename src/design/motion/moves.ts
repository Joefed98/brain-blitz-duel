/**
 * Which way a page arrives (the page motion kit, 24 Dec 2026). Pure, so page-motion-check reads it without a browser.
 *
 *  - tab to tab: `fade` (they are side by side);
 *  - from a tab into a page: `forward`; from a page to a tab: `back`, whichever button did it;
 *  - page to page: `back` to an earlier entry of the app's history, else `forward`;
 *  - the same page (a filter, a hash, a room's next phase): nothing.
 */
export type PageMove = "fade" | "forward" | "back";

/** A place in the app: its path, the Games screen's open game page, and its index in the app's history. */
export interface MotionPlace {
  path: string;
  page: string | null;
  index: number;
}

/** The five tab screens (components/app/AppTabBar.tsx TAB_PATHS); "/more" is the You tab's older address. */
const TABS = new Set(["/", "/practice", "/tournaments", "/shop", "/profile", "/more"]);

export function placeOf(location: {
  pathname: string;
  search?: string;
  state?: unknown;
}): MotionPlace {
  const path = location.pathname.replace(/\/+$/, "") || "/";
  const index = (location.state as { __TSR_index?: unknown } | null | undefined)?.__TSR_index;
  return {
    path,
    page: path === "/practice" ? new URLSearchParams(location.search ?? "").get("page") : null,
    index: typeof index === "number" ? index : 0,
  };
}

const isTab = (place: MotionPlace) => TABS.has(place.path) && !place.page;

export function pageMove(from: MotionPlace, to: MotionPlace): PageMove | null {
  if (from.path === to.path && from.page === to.page) return null;
  if (isTab(to)) return isTab(from) ? "fade" : "back";
  if (isTab(from)) return "forward";
  return to.index < from.index ? "back" : "forward";
}
