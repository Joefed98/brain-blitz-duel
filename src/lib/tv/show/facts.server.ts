/**
 * What the TV game show is told beside the TV's usual view (docs/live/tv-show.md), from the rows the view was built from and
 * under its rules: who hosts, how the room's own clock divides the answer reveal and the standings, and, once a round has
 * ended, its stored scores for the race lanes, which the phones are told at the same moment (duel/reveal.server.ts). Never
 * in a last round, nor in a rated or tournament match.
 */
import { handMs, intervalMs, leadChange, PACE_ANSWER_MS, PACE_OVERALL_MS, PACE_ROOM_VIEW_MS, pacedRoom, momentsOf, settleMs } from "@/lib/duel/momentTimings";
import { placingTable, type ScoringMode } from "@/lib/duel/scoringMode";
import { lobbyReady } from "@/lib/duel/roomFlow";
import { roomTieRounds } from "@/lib/duel/tieBreak";
import { roomRevealMs } from "@/lib/duel/catalogue";
import type { DuelPlayerRow, DuelRow, PuzzleData, RoundResultRow } from "@/lib/duel/types";
import { duelMoment, podiumMoment } from "@/lib/sound/commentary";
import type { CommentaryMoment } from "@/lib/sound/commentaryLines";
import { lookingOnDark } from "@/lib/live/lastRound";
import { standings } from "@/lib/duel/scoring";
import { awardsOf } from "./awards.server";
import { pictureKind } from "@/lib/live/show/pictured";
import { tvRoundScores } from "../tv.server";
import type { TvShowPart, TvView } from "../tv";

export function tvShowPart(room: DuelRow, players: readonly DuelPlayerRow[], results: readonly RoundResultRow[], view: TvView, match: boolean, mode: ScoringMode): TvShowPart {
  const pubs = Array.isArray(room.puzzles_public) ? (room.puzzles_public as unknown as PuzzleData[]) : [];
  const puzzle = pubs[room.current_round - 1];
  const playing = view.status === "in_progress";
  const dark = playing && room.current_round >= 1 && lookingOnDark(room, room.current_round, room.round_count, match);
  const lanes = playing && !dark && pacedRoom(room) && room.current_round < room.round_count;
  const lead = view.phase === "standings" ? leadChange(room, [...players], [...results]) : null;
  const pics = playing && view.phase === "puzzle" && !dark && !match ? pictureKind(puzzle) : null;
  const awards = playing && view.phase === "standings" && !match && intervalMs(room) ? intervalOf(room, players, results, pubs, mode) : [];
  const over = !view.finalHeld && (view.status === "finished" || view.phase === "winner_reveal");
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
    ...(view.status === "waiting" ? { ready: players.filter((p) => lobbyReady(p) || (p.user_id && p.user_id === room.host_user_id)).map((p) => p.player_slot) } : {}),
    games: (room.tournament_history ?? []).length,
    ...(over ? { story: storyOf(view, results) } : {}),
    ...(awards.length ? { interval: { at: (lead?.ms ?? 0) + PACE_OVERALL_MS, awards } } : {}),
    ...(pics && puzzle ? { pics: { by: pics, deal: puzzle } } : {}),
    firstPoints: mode === "placings" ? (placingTable(players.length)[0] ?? 0) : null,
  };
}

/** From the rounds played so far, and the places as the standings had them after each. */
function intervalOf(room: DuelRow, players: readonly DuelPlayerRow[], results: readonly RoundResultRow[], pubs: readonly PuzzleData[], mode: ScoringMode): ReturnType<typeof awardsOf> {
  const played = pubs.slice(0, room.current_round);
  const tie = roomTieRounds(played) ?? undefined;
  const places = played.map((_, i) => new Map(standings([...players], [...results], i + 1, undefined, tie, mode).map((s) => [s.slot, s.position])));
  return awardsOf(played.map((p) => p.type), players, results, places);
}

/** As the phones' own commentary picks it, from the same stored rounds. */
function storyOf(view: TvView, results: readonly RoundResultRow[]): CommentaryMoment | null {
  const rows = view.standings.map((s) => ({ slot: s.slot, position: s.position, previousPosition: null, total: s.total, ...(view.placings ? { points: s.total } : {}) }));
  const [a, b] = rows;
  if (rows.length > 2) return podiumMoment(rows, results, view.roundCount);
  if (!a || !b || view.placings) return null;
  const score = (slot: number, round: number) => results.find((r) => r.player_slot === slot && r.round_number === round)?.score ?? 0;
  return duelMoment(Array.from({ length: view.roundCount }, (_, i) => ({ mine: score(a.slot, i + 1), theirs: score(b.slot, i + 1) })), a.total, b.total);
}
