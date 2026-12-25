/**
 * Which badges a player is shown (Joe, 25 Dec 2026, the words sweep: "Hide badges that cannot be earned"): every badge
 * they have, and every badge they could earn today. A badge comes back by itself when the switch it hangs on does, so
 * nothing here needs editing when ranked play, a match format or a tournament opens. Display only: the server still
 * decides what is earned (src/lib/badges/rules.server.ts), and the catalogue keeps all 54.
 */
import { useEffect, useMemo, useState } from "react";

import { tournamentsRemembered } from "@/components/nav/navigation";
import { FOUNDING_CUTOFF_ISO } from "@/config/accountConfig";
import { RATED_FORMATS_ON } from "@/config/matchmakingConfig";
import { TOURNAMENT_KINDS_ON, TOURNAMENTS_FOR_EVERYONE } from "@/config/tournamentConfig";
import { BADGES, type BadgeDef } from "@/lib/badges/catalogue";
import { useRatedPlayOpen } from "@/lib/rated/ratedApi";

export interface BadgeWays {
  /** Ranked play is open to this player. */
  ranked: boolean;
  /** Tournaments are open to this player. */
  tournaments: boolean;
  nowMs: number;
}

/** What each badge outside plain play needs open: ranked play, tournaments, and the format or kind it names. */
const NEEDS: Readonly<Record<string, (w: BadgeWays) => boolean>> = {
  ...Object.fromEntries(
    ["first-win", "placed", "hot-streak", "comeback-kid", "unstoppable", "giant-slayer", "storm-chaser", "lightning-strikes", "top-500", "revenge", "photo-finish"].map(
      (slug) => [slug, (w: BadgeWays) => w.ranked],
    ),
  ),
  "clean-sweep": (w) => w.ranked && RATED_FORMATS_ON.bo5,
  "podium-regular": (w) => w.ranked && (RATED_FORMATS_ON.ffa4 || RATED_FORMATS_ON.ffa8),
  ...Object.fromEntries(["entrant", "trophy-hunter", "champion", "serial-winner"].map((slug) => [slug, (w: BadgeWays) => w.tournaments])),
  "arena-ace": (w) => w.tournaments && TOURNAMENT_KINDS_ON.arena,
  "arena-champion": (w) => w.tournaments && TOURNAMENT_KINDS_ON.arena,
  "score-attack-champion": (w) => w.tournaments && TOURNAMENT_KINDS_ON.score_attack,
  "swiss-champion": (w) => w.tournaments && TOURNAMENT_KINDS_ON.category_cup,
  "knockout-champion": (w) => w.tournaments && TOURNAMENT_KINDS_ON.championship,
  "founding-player": (w) => w.nowMs < Date.parse(FOUNDING_CUTOFF_ISO),
};

/** Whether a player with these ways open could earn the badge today. */
export function badgeCanBeEarned(badge: BadgeDef, ways: BadgeWays): boolean {
  return badge.status === "earnable" && (NEEDS[badge.slug]?.(ways) ?? true);
}

/** The badges to show, in the catalogue's order: the ones they have and the ones they could earn. */
export function badgesFor(earned: readonly { slug: string }[], ways: BadgeWays): BadgeDef[] {
  const have = new Set(earned.map((b) => b.slug));
  return BADGES.filter((b) => have.has(b.slug) || badgeCanBeEarned(b, ways));
}

/** `badgesFor` with what is open to this player now. */
export function useShownBadges(earned: readonly { slug: string }[]): BadgeDef[] {
  const ranked = useRatedPlayOpen();
  const [tournaments, setTournaments] = useState(TOURNAMENTS_FOR_EVERYONE as boolean);
  useEffect(() => setTournaments(TOURNAMENTS_FOR_EVERYONE || tournamentsRemembered()), []);
  return useMemo(() => badgesFor(earned, { ranked, tournaments, nowMs: Date.now() }), [earned, ranked, tournaments]);
}
