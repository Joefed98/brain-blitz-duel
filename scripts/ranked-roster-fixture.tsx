/**
 * The Ranked roster's fixtures for the screen harness (2 Jan 2027; docs/rated/README.md "A rating for every game"): the
 * signed picture's ratings and records on games Ranked deals today, drawn by the app's own component in the route's
 * shell, for theme-check and no-wrap-check (scripts/screens/ranked-roster.ts) and rated-game-ratings-check.
 */
import type { JSX } from "react";

import { RankedRoster } from "@/components/career/RankedRoster";
import { PhoneShell } from "@/components/duel/PhoneShell";
import { RANKED_ROSTER } from "@/lib/duel/rankedRoster";
import type { RankedRoster as Roster, RosterAnswer, RosterGame, RosterSide } from "@/lib/rated/gameRatings";
import { strongestFirst } from "@/lib/rated/gameRatings";
import { gamePool } from "@/lib/rated/match";

type G = [type: string, rating: number, wins: number, losses: number];
const PUZZLES: G[] = [["strikeout", 1402, 9, 3], ["numline", 1341, 7, 5], ["target", 1318, 6, 5], ["queens", 1287, 5, 5], ["pipes", 1260, 4, 5], ["sudoku", 1233, 3, 5], ["shikaku", 1190, 2, 4]];
const ARCADE: G[] = [["racing", 1611, 12, 4], ["downhill", 1540, 9, 5], ["slipstream", 1475, 7, 6], ["matchup", 1433, 8, 7], ["pinball", 1342, 5, 6], ["breaker", 1278, 4, 6], ["curling", 1096, 2, 7]];

const side = (pool: "puzzles" | "arcade", rating: number | null, games: readonly G[], placed = true): RosterSide => {
  const order = RANKED_ROSTER as readonly string[];
  const played = games.map(([type, r, wins, losses]): RosterGame => ({ type, rating: placed ? r : null, wins, losses, draws: 0 }));
  return { rating, played: placed ? strongestFirst(played, order) : played, rest: order.filter((t) => gamePool(t) === pool && !games.some((g) => g[0] === t)) };
};
/** Every game of a side rated, from the strongest tier to the weakest, with the longest records. */
const every = (pool: "puzzles" | "arcade"): G[] => (RANKED_ROSTER as readonly string[]).filter((t) => gamePool(t) === pool).map((t, i) => [t, 2760 - i * 105, 128 - i, 104 + i]);

const SINCE = Date.parse("2027-01-04T09:00:00Z");
export function rosterFixture(screen: string): RosterAnswer {
  if (screen === "error" || screen === "busy") return { ok: false, reason: screen };
  const base: Roster = { season: "Season 1", placement: null, sinceMs: SINCE, puzzles: side("puzzles", 1296, PUZZLES), arcade: side("arcade", 1452, ARCADE) };
  if (screen === "empty") return { ok: true, roster: { ...base, puzzles: side("puzzles", 1296, []), arcade: side("arcade", null, []) } };
  if (screen === "placing")
    return { ok: true, roster: { ...base, season: null, placement: "Placement 3 of 5", puzzles: side("puzzles", null, PUZZLES.slice(0, 3), false), arcade: side("arcade", null, [], false) } };
  if (screen === "every") return { ok: true, roster: { ...base, puzzles: side("puzzles", 2760, every("puzzles")), arcade: side("arcade", 128, every("arcade")) } };
  return { ok: true, roster: base };
}

const nothing = () => {};
/** `window.__harnessRankedRoster`: which fixture to draw (default: the signed one). */
export function RankedRosterHarness(): JSX.Element {
  const screen = (window as unknown as { __harnessRankedRoster?: string }).__harnessRankedRoster ?? "filled";
  return (
    <PhoneShell tabs="profile" onTabHome={nothing}>
      <RankedRoster answer={rosterFixture(screen)} onYou={nothing} onRetry={nothing} />
    </PhoneShell>
  );
}
