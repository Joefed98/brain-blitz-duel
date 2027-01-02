/**
 * THE TABLE: how every page of the app moves (26 Dec 2026, Joe). One row a route, and nothing else decides: moves.ts reads
 * it, the root route plays it, and a screen never picks its own move. The rows are typed by the router's own list, so a new
 * route without a row does not compile, and page-motion-check fails too.
 *
 *  - `tab`: a main tab. Tab to tab slides across in the tab bar's order (`place`): to a tab on the right the page comes in
 *    from the right, to one on the left from the left, and the page left goes out the other way.
 *  - `page`: one step deeper. It comes in from the right over the page before, and Back takes it out to the right.
 *  - `over`: something that sits on top of the page. It rises from the bottom, and sinks back.
 *
 *  - `deeper`: the search parameters that open a page of their own inside the route (a game's page, a player's profile).
 *    Any other change of search (a filter, a sub-tab, a day) is a change inside one page: it switches plainly.
 *  - `moment`: the search parameters whose arrival is a signed moment of its own (a round's intro, the welcome).
 */
import type { FileRouteTypes } from "@/routeTree.gen";

export interface RouteMove {
  kind: "tab" | "page" | "over";
  /** A tab's place in the tab bar, from the left (TabBar.tsx TABS; page-motion-check compares the two). */
  place?: number;
  deeper?: readonly string[];
  moment?: readonly string[];
}

export const ROUTE_MOVES: Record<FileRouteTypes["fullPaths"], RouteMove> = {
  // The five tabs, in the bar's order.
  "/": { kind: "tab", place: 0 },
  "/practice": { kind: "tab", place: 1, deeper: ["page"], moment: ["game", "first"] },
  "/tournaments": { kind: "tab", place: 2 },
  "/shop": { kind: "tab", place: 3 },
  "/profile": { kind: "tab", place: 4 },
  // Their older addresses, which send the player on.
  "/play": { kind: "tab", place: 0 },
  "/more": { kind: "tab", place: 4 },

  // On top of a page.
  "/settings": { kind: "over" },
  "/card": { kind: "over" },

  // One step deeper.
  "/account": { kind: "page" },
  "/badges": { kind: "page" },
  "/c/$code": { kind: "page" },
  "/career": { kind: "page", deeper: ["player", "season", "game", "moments", "moment"] },
  "/ranked-roster": { kind: "page" },
  "/challenge": { kind: "page" },
  "/challenges": { kind: "page" },
  "/customise": { kind: "page" },
  "/daily": { kind: "page" },
  "/daily-archive": { kind: "page" },
  "/daily-board": { kind: "page" },
  "/duel/$code": { kind: "page" },
  "/friends": { kind: "page", deeper: ["player", "add"] },
  "/happening": { kind: "page" },
  "/leaderboards": { kind: "page" },
  "/match-report": { kind: "page", deeper: ["record"] },
  "/m/$code": { kind: "page" },
  "/rated": { kind: "page", deeper: ["record", "report"] },
  "/rooms": { kind: "page" },
  "/squad": { kind: "page" },
  "/terms": { kind: "page" },
  "/privacy": { kind: "page" },
  "/tiers": { kind: "page" },
  "/tournament": { kind: "page" },
  "/tournament-rules": { kind: "page" },
  "/tv": { kind: "page" },
  // Developers' own pages.
  "/dev-crash": { kind: "page" },
  "/dev-design": { kind: "page" },
  "/replay-lab": { kind: "page" },
};

/**
 * The hand-overs between a match and what comes before or after it: match found, Prepare to Duel and the result are signed
 * moments with their own way in, so the kit makes no move there.
 */
export const MOMENTS: readonly (readonly [
  FileRouteTypes["fullPaths"],
  FileRouteTypes["fullPaths"],
])[] = [
  ["/rated", "/duel/$code"],
  ["/duel/$code", "/rated"],
  ["/tournament", "/duel/$code"],
  ["/duel/$code", "/tournament"],
];
