/**
 * What the TV game show is told beside the TV's usual view (docs/live/tv-show.md), from the rows the view was built from and
 * under its rules: who hosts, how the room's own clock divides the answer reveal and the standings, and, once a round has
 * ended, its stored scores for the race lanes, which the phones are told at the same moment (duel/reveal.server.ts). Never
 * in a last round, nor in a rated or tournament match.
 */
import { handMs, leadChange, PACE_ANSWER_MS, PACE_ROOM_VIEW_MS, pacedRoom, momentsOf, settleMs } from "@/lib/duel/momentTimings";
import { placingTable, type ScoringMode } from "@/lib/duel/scoringMode";
import { roomRevealMs } from "@/lib/duel/catalogue";
import type { DuelPlayerRow, DuelRow, PuzzleData, RoundResultRow } from "@/lib/duel/types";
import { lookingOnDark } from "@/lib/live/lastRound";
import { tvRoundScores } from "../tv.server";
import type { TvShowPart, TvView } from "../tv";

export function tvShowPart(room: DuelRow, players: readonly DuelPlayerRow[], results: readonly RoundResultRow[], view: TvView, match: boolean, mode: ScoringMode): TvShowPart {
  const pubs = Array.isArray(room.puzzles_public) ? (room.puzzles_public as unknown as PuzzleData[]) : [];
  const puzzle = pubs[room.current_round - 1];
  const playing = view.status === "in_progress";
  const dark = playing && room.current_round >= 1 && lookingOnDark(room, room.current_round, room.round_count, match);
  const lanes = playing && !dark && pacedRoom(room) && room.current_round < room.round_count;
  const lead = view.phase === "standings" ? leadChange(room, [...players], [...results]) : null;
  return {
    host: players.find((p) => p.user_id && p.user_id === room.host_user_id)?.display_name?.trim() || null,
    again: momentsOf(room.selected_categories) === "again",
    dark,
    holdMs: handMs(room) + (pacedRoom(room) ? settleMs(room, puzzle) + PACE_ANSWER_MS : roomRevealMs(puzzle)),
    lanesMs: lanes ? PACE_ROOM_VIEW_MS : 0,
    lead: lead ? { ms: lead.ms, slots: lead.to.map((s) => s.slot), level: lead.to.length > 1 ? (lead.to.find((t) => !lead.from.some((f) => f.slot === t.slot))?.slot ?? null) : null } : null,
    lanes:
      lanes && view.phase === "reveal"
        ? tvRoundScores(results, room.current_round, new Map(view.players.map((p) => [p.slot, p.name])), puzzle)
        : null,
    firstPoints: mode === "placings" ? (placingTable(players.length)[0] ?? 0) : null,
  };
}
