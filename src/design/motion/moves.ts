/**
 * Which way a page arrives (the page motion kit, 24 Dec 2026; by the table since 26 Dec 2026). Pure, so page-motion-check
 * reads it without a browser. The rule for each route is its row in routeMoves.ts; this only reads two rows and says the
 * move between them:
 *
 *  - tab to tab: `right` or `left`, by their places in the tab bar;
 *  - one step deeper: `forward`, or `up` for a page that sits on top of the one before;
 *  - back out of it: `back`, or `down` if the page being left sat on top. To a tab is always out, whichever button did it;
 *    between two pages, an earlier entry of the app's history is out;
 *  - inside one page (a filter, a sub-tab, a hash, a room's next phase), and into or out of a signed moment: nothing.
 */
import { MOMENTS, ROUTE_MOVES, type RouteMove } from "./routeMoves";

export type PageMove = "right" | "left" | "forward" | "back" | "up" | "down";

/** A place in the app: its path, the route it is, the page opened inside the route, and its index in the app's history. */
export interface MotionPlace {
  path: string;
  route: string;
  page: string | null;
  /** Its arrival is a moment of its own. */
  moment: boolean;
  index: number;
}

/** A route with no row (it cannot happen in the app's own list): one step deeper, as most are. */
const OTHER: RouteMove = { kind: "page" };
const rows = ROUTE_MOVES as Record<string, RouteMove | undefined>;
const CODES = Object.keys(ROUTE_MOVES).filter((route) => route.includes("$"));

function routeOf(path: string): string {
  if (rows[path]) return path;
  const parts = path.split("/");
  const hit = CODES.find((route) => {
    const want = route.split("/");
    return (
      want.length === parts.length && want.every((w, i) => w.startsWith("$") || w === parts[i])
    );
  });
  return hit ?? path;
}

export function placeOf(location: {
  pathname: string;
  search?: string;
  state?: unknown;
}): MotionPlace {
  const path = location.pathname.replace(/\/+$/, "") || "/";
  const route = routeOf(path);
  const row = rows[route] ?? OTHER;
  const search = new URLSearchParams(location.search ?? "");
  const deeper = (row.deeper ?? [])
    .filter((name) => search.has(name))
    .map((name) => `${name}=${search.get(name)}`);
  const index = (location.state as { __TSR_index?: unknown } | null | undefined)?.__TSR_index;
  return {
    path,
    route,
    page: deeper.length ? deeper.join("&") : null,
    moment: (row.moment ?? []).some((name) => search.has(name)),
    index: typeof index === "number" ? index : 0,
  };
}

/** A tab with a page open inside it is that page, not the tab. */
const rowOf = (place: MotionPlace): RouteMove =>
  place.page ? OTHER : (rows[place.route] ?? OTHER);

export function pageMove(from: MotionPlace, to: MotionPlace): PageMove | null {
  if (from.path === to.path && from.page === to.page) return null;
  if (from.moment || to.moment || MOMENTS.some(([a, b]) => a === from.route && b === to.route))
    return null;
  const a = rowOf(from);
  const b = rowOf(to);
  if (a.kind === "tab" && b.kind === "tab") {
    const step = (b.place ?? 0) - (a.place ?? 0);
    return step === 0 ? null : step > 0 ? "right" : "left";
  }
  const out = b.kind === "tab" || (a.kind !== "tab" && to.index < from.index);
  if (out) return a.kind === "over" ? "down" : "back";
  return b.kind === "over" ? "up" : "forward";
}
