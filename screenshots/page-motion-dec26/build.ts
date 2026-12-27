/**
 * Writes index.html beside this file: the clips of 26 Dec 2026 in phone frames, with the route table read from the kit's own
 * (src/design/motion/routeMoves.ts). `bun screenshots/page-motion-dec26/build.ts`. The clips: scripts/shots/page-motion-clips.ts.
 */
import { readFileSync, writeFileSync } from "node:fs";

import { ROUTE_MOVES } from "../../src/design/motion/routeMoves";

const WHAT: Record<string, string> = {
  "/": "Home", "/practice": "Games", "/tournaments": "Compete", "/shop": "Shop", "/profile": "You", "/play": "Old address of Home", "/more": "Old address of You",
  "/settings": "Settings", "/card": "Your card", "/account": "Account", "/badges": "Badges", "/c/$code": "A friend’s challenge link", "/career": "Career, a player’s profile",
  "/challenge": "Challenge a friend", "/challenges": "Your challenges", "/customise": "Customise your card", "/daily": "The Daily", "/daily-archive": "Daily archive",
  "/daily-board": "Daily leaderboard", "/duel/$code": "A room", "/friends": "Friends", "/happening": "What’s happening", "/leaderboards": "Leaderboards",
  "/match-report": "Match report", "/rated": "Rated play", "/rooms": "Create or join a room", "/terms": "Terms", "/tiers": "Tiers", "/tournament": "A tournament",
  "/tournament-rules": "Tournament rules", "/tv": "Show a room on a TV", "/dev-crash": "Developers only", "/dev-design": "Developers only", "/replay-lab": "Developers only",
};
const INSIDE: Record<string, string> = {
  page: "a game’s page", player: "a player’s profile", add: "add a friend", report: "a match report", game: "a round’s intro", first: "the welcome",
};
const rows = Object.entries(ROUTE_MOVES).map(([route, row]) => {
  if (!WHAT[route]) throw new Error(`${route} has no plain name here`);
  const list = (keys?: readonly string[]) => (keys ?? []).map((k) => INSIDE[k] ?? k).join(", ");
  return { route, what: WHAT[route], kind: row.kind, deeper: list(row.deeper), moment: list(row.moment) };
});
const at = (file: string) => new URL(file, import.meta.url).pathname;
writeFileSync(at("index.html"), readFileSync(at("page.html"), "utf8").replace("/*ROWS*/[]", JSON.stringify(rows)));
console.log(`index.html: ${rows.length} routes`);
