/**
 * The recorded run as the room's opponent between games (rated audit F5, 24 Dec 2026). A match against a recorded run is
 * a room with one seat, so its result and standings screens had nobody to show: every game read as won, against
 * "Opponent" on 0. The server gives the run's score for each game whose result is out (rated.server.ts recordedResults,
 * never the final game's before the winner reveal); this puts them on the screens as a second player's rows. Display
 * only: nothing here is stored, graded or rated.
 */
import { useEffect, useMemo, useState } from "react";

import type { DuelPhase, DuelPlayerRow, RoundResultRow } from "@/lib/duel/types";

import { TITLE_BY_ID } from "@/lib/badges/catalogue";
import type { RoomCardsAnswer, RoomSeatCard } from "@/lib/identity/roomCards";

import type { RatedPlayer, RecordedGameResult } from "./backend";
import { backendNow } from "./ratedApi";

export interface RecordedRival {
  name: string;
  /** The run's owner's card; null for a guest or a deleted account (drawn on a plain disc, as any guest). */
  card: RoomSeatCard | null;
  games: readonly RecordedGameResult[];
}

const RESULT_PHASES: readonly DuelPhase[] = ["reveal", "result", "standings"];
const RETRY_MS = 1_500;

/** The games whose result is out by now, but never the last game's (held until the winner reveal). */
export function resultsDue(round: number, roundCount: number, phase: DuelPhase | null): number {
  return RESULT_PHASES.includes(phase as DuelPhase) && round < roundCount ? round : round - 1;
}

/**
 * The run's player and its results so far; null for a live match and every ordinary room. Asked only while the player is
 * `alone` in a rated room (`matchId`), which a match against a recorded run is from the start. `waiting`: a result the
 * screen needs has not arrived yet.
 */
export function useRecordedRival(matchId: string | null, alone: boolean, round: number, roundCount: number, phase: DuelPhase | null): { rival: RecordedRival | null; waiting: boolean } {
  const [found, setFound] = useState<{ matchId: string; rival: RecordedRival | null } | null>(null);
  const known = found && found.matchId === matchId ? found : null;
  const due = resultsDue(round, roundCount, phase);
  const live = known !== null && known.rival === null;
  const enough = !matchId || !alone || live || (known?.rival?.games.length ?? -1) >= due;
  useEffect(() => {
    if (!matchId || enough) return;
    let on = true;
    const ask = async () => {
      const b = await backendNow();
      const m = b ? await b.match(matchId).catch(() => null) : null;
      if (on && m) setFound({ matchId, rival: m.source.kind === "recorded" ? { name: m.them.username, card: ownerCard(m.them), games: m.recordedGames ?? [] } : null });
    };
    void ask();
    const id = setInterval(() => void ask(), RETRY_MS);
    return () => {
      on = false;
      clearInterval(id);
    };
  }, [matchId, enough, due]);
  return { rival: known?.rival ?? null, waiting: !enough };
}

/** The owner's card as a room draws its players', from the match's own answer. */
function ownerCard(p: RatedPlayer): RoomSeatCard | null {
  const { look } = p;
  if (p.guest || p.deleted || !look?.avatar) return null;
  const title = [...TITLE_BY_ID.values()].find((t) => t.name === p.title)?.id ?? null;
  return {
    card: { avatarId: look.avatar.id, colour: look.avatar.colour, gem: look.avatar.gem, cardArt: look.cardArt, frame: look.frame, nameColour: look.nameColour, badges: [...(p.badges ?? [])], title },
    playerNumber: p.playerNumber ?? null,
    tier: p.rank?.tier ?? null,
  };
}

/** The room's cards with the run's owner's beside them (the room's own answer when there is no run). */
export function useRivalCards(cards: RoomCardsAnswer, rival: RecordedRival | null, roomId: string | undefined): RoomCardsAnswer {
  const card = rival?.card ?? null;
  return useMemo(() => (card && roomId ? { ...cards, cards: { ...cards.cards, [rivalSeatId(roomId)]: card } } : cards), [cards, card, roomId]);
}

const rivalSeatId = (roomId: string) => `recorded:${roomId}`;

/** The run as a seated player, for the between-games tables only. */
export function rivalSeat(rival: RecordedRival, roomId: string, slot: number): DuelPlayerRow {
  return {
    id: rivalSeatId(roomId), duel_id: roomId, player_slot: slot, display_name: rival.name, user_id: "", ready_round: 0,
    intro_ready_round: 0, muted_by_host: false, last_reaction_at: null, last_seen_at: "", status: "active", joined_at: "",
  };
}

/**
 * The run's results as stored rows. A finish is 150 or more on the scoring standard, which every game of a playable run
 * is dealt under (docs/scoring-standard.md).
 */
export function rivalRows(rival: RecordedRival, roomId: string, slot: number): RoundResultRow[] {
  return rival.games.map((g, i) => ({
    id: `recorded:${roomId}:${i + 1}`, duel_id: roomId, player_slot: slot, round_number: i + 1, answer: null,
    is_correct: g.score >= 150, ms_remaining: g.msRemaining, reaction_avg_ms: null, correct_count: null, errors: null,
    extra: g.placeFact ? { placeFact: g.placeFact } : null, score: g.score, submitted_at: "",
  }));
}
