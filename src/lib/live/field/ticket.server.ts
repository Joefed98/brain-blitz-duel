/**
 * Giving out a live match's tickets (docs/live/server-plan.md 2.2). Each player asks for their own once the round's play
 * starts; both must come out with the same terms, so everything here is read from what is stored, never from the asker.
 * Two-player rooms only for now: a bigger room needs a rule for who meets whom.
 */
import type { Db } from "@/lib/data/db.server";
import { readPlayers } from "@/lib/data/players.server";
import { readRoomResults } from "@/lib/data/results.server";
import { readPrivatePuzzles, readRoom } from "@/lib/data/rooms.server";
import { readMatchByRoom } from "@/lib/data/tournamentEvents.server";
import { gameIndexOf } from "@/lib/duel/betaRecord.server";
import { puzzleDurationMs } from "@/lib/duel/catalogue";
import { roomKnockout } from "@/lib/duel/roomFormats/knockout";
import { placeFactOf } from "@/lib/duel/placeRule";
import { liveSide, roundAhead, survivalRank } from "@/lib/duel/roundRank";
import { roomScoringMode } from "@/lib/duel/scoringMode";
import { mergePuzzle } from "@/lib/duel/secrets";
import type { PuzzleData, RoundResultRow } from "@/lib/duel/types";
import { puzzleLevel } from "@/lib/levels/levels";
import { lookingOnDark } from "../lastRound";
import { signLiveTicket } from "../match/ticket";
import { fieldGameFor, type FieldGameLookup } from "./games";
import { liveDecider, liveFieldOf } from "./round";

export type LiveTicketAnswer = { ok: true; ticket: string } | { ok: false; message: string };

/**
 * How far the first slot leads the second: games won where games count (ranked, Placings), each as the room places it
 * (roundRank.ts roundAhead: a race's order, the earlier 200), else points in total.
 */
function leadOf(rows: readonly RoundResultRow[], [a, b]: readonly number[], round: number, byGames: boolean): number {
  let lead = 0;
  for (let r = 1; r < round; r++) {
    const [x, y] = [a, b].map((slot) => rows.find((row) => row.player_slot === slot && row.round_number === r));
    const margin = (x?.score ?? 0) - (y?.score ?? 0);
    const side = liveSide(x?.extra, y?.extra);
    if (!byGames) lead += margin;
    else if (side) lead += { a: 1, b: -1, draw: 0 }[side];
    else {
      const [p, q] = [x, y].map((row) => ({ score: row?.score ?? 0, survived: survivalRank(row), place: placeFactOf(row?.extra) }));
      lead += Math.sign(roundAhead([p!, q!])(p!, q!));
    }
  }
  return lead;
}

/** `ranked`: a rated match. `tournament`: any tournament's room (tournaments.server.ts isTournamentRoom), Arena duels included. */
export async function liveTicketFor(client: Db, userId: string, roomId: string, round: number, { secret, ranked, tournament, now, games = fieldGameFor }: { secret: string; ranked: boolean; tournament: boolean; now: number; games?: FieldGameLookup }): Promise<LiveTicketAnswer> {
  const no = (message: string): LiveTicketAnswer => ({ ok: false, message });
  const [{ data: room, error }, { data: players }, { data: results }, { data: secrets }] = await Promise.all([
    readRoom(client, roomId), readPlayers(client, roomId), readRoomResults(client, roomId), readPrivatePuzzles(client, roomId),
  ]);
  if (error || !room || !players || !results) return no("Something went wrong. Try again.");
  const me = players.find((p) => p.user_id === userId);
  if (!me || me.status === "left") return no("You are not part of this room.");
  const pub = room.puzzles_public[round - 1];
  const start = Date.parse(room.phase_started_at ?? "");
  if (!pub || room.status !== "in_progress" || room.current_round !== round || room.phase !== "puzzle" || !Number.isFinite(start)) return no("That round is over.");
  const puzzle = mergePuzzle(pub, secrets[round - 1]);
  const stamp = liveFieldOf(puzzle);
  const game = stamp && games(stamp.id, stamp.rev);
  if (!stamp || !game) return no("This round isn’t played live.");
  // Everyone who has a place in the room, gone or not: a player who left is a no-show, and the seats never move.
  const slots = players.map((p) => p.player_slot).sort((a, b) => a - b);
  if (slots.length !== game.seats) return no("This round is for two players.");
  const roundCount = room.round_count ?? 0;
  const lead = leadOf(results, slots, round, ranked || roomScoringMode(room) === "placings");
  // A match that needs a winner: ranked, a knockout room, or a Championship match (its bracket and third place). A Category
  // Cup match and an Arena duel score a draw by their own rules, so there a level match stays one.
  const { data: match, error: noMatch } = await readMatchByRoom(client, room.id);
  if (noMatch) return no("Something went wrong. Try again.");
  const mustWin = ranked || !!roomKnockout(room) || (!!match && match.stage !== "swiss");
  const ticket = await signLiveTicket(
    {
      room: room.id, gi: gameIndexOf(room), round, seat: slots.indexOf(me.player_slot) + 1, role: "player",
      type: stamp.id, rev: stamp.rev, seed: (puzzle as unknown as { seed: number }).seed, level: puzzleLevel(puzzle),
      t0: start, dark: lookingOnDark(room, round, roundCount, ranked || tournament), quiet: 1000, exp: Math.max(now, start) + puzzleDurationMs(puzzle),
      field: { decider: liveDecider(round, roundCount, lead), ranked, slots, ...(mustWin ? { mustWin } : {}) },
    },
    secret,
  );
  return { ok: true, ticket };
}
