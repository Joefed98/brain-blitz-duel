/**
 * The live games Ranked may deal, as `<id>@<rev>`. **This is the one list**: a live game joins Ranked by being added here,
 * at the end, once it has its screens (`LIVE_STAGES`, `LIVE_SCREENS`), its deal (deal.server.ts `LIVE_DEALS`) and a line in
 * docs/rated/live-ranked.md's table. It also has to be on Ranked's own roster (src/lib/duel/rankedRoster.ts) to be drawn at all.
 */
import { LIVE_RANKED_ENABLED } from "@/config/liveRankedConfig";
import { checkOverride } from "@/lib/checkOverride";
import { liveDealing, type LiveDealing } from "./dealing";

export const RANKED_LIVE_GAMES: readonly string[] = [
  "rallylive@1",
];

/** What Ranked may deal live in this build, or null: nothing (always, while either switch is off). */
export function rankedDealing(games: readonly string[] = RANKED_LIVE_GAMES): LiveDealing | null {
  if (!LIVE_RANKED_ENABLED && checkOverride<boolean>("__DUELZ_LIVE_RANKED__") !== true) return null;
  const dealing = liveDealing();
  const stages = dealing?.stages.filter((game) => games.includes(game)) ?? [];
  return dealing && stages.length ? { ...dealing, stages, door: true } : null;
}
