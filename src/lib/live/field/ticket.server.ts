/**
 * A live match's terms, and its tickets (docs/live/server-plan.md 2.2). The terms are worked out once, when the round's play
 * opens (../attempt/), from what is stored; each player's ticket is made from them, so both always say the same.
 * Two players only for now: a bigger room needs a rule for who meets whom.
 */
import type { Db } from "@/lib/data/db.server";
import { readLiveAttempt } from "@/lib/data/live.server";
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
import type { DuelPlayerRow, DuelRow, PuzzleData, RoundResultRow } from "@/lib/duel/types";
import { puzzleLevel } from "@/lib/levels/levels";
import type { FieldManifest } from "../attempt/round";
import { lookingOnDark } from "../lastRound";
import { liveRulesOf } from "../match/rules";
import { TICKET_AGAIN } from "../match/line";
import { signLiveTicket, type LiveTicket } from "../match/ticket";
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

/**
 * Who plays a round's match, seat by seat. A knocked-out player isn't in it. A player who left still is when the match is
 * short without them: they are its no-show, as ever; when it isn't, the players who are left are the match.
 */
function seatsOf(room: Pick<DuelRow, "format_state">, players: readonly DuelPlayerRow[], seats: number): number[] | null {
  const out = roomKnockout(room);
  const inIt = players.filter((p) => !out?.has(p.player_slot));
  const chosen = inIt.length > seats ? inIt.filter((p) => p.status !== "left") : inIt;
  return chosen.length === seats ? chosen.map((p) => p.player_slot).sort((a, b) => a - b) : null;
}

/**
 * The terms of a room's live match in `round`, or why there can't be one. `ranked`: a rated match. `tournament`: any
 * tournament's room (tournaments.server.ts isTournamentRoom), Arena duels included. Throws when the database doesn't answer.
 */
export async function fieldManifest(
  client: Db, room: DuelRow, players: readonly DuelPlayerRow[], results: readonly RoundResultRow[], puzzle: PuzzleData, round: number, start: number,
  { ranked, tournament }: { ranked: boolean; tournament: boolean }, games: FieldGameLookup = fieldGameFor,
): Promise<FieldManifest | string> {
  const stamp = liveFieldOf(puzzle);
  const game = stamp && games(stamp.id, stamp.rev);
  if (!stamp || !game) return "This round isn’t played live.";
  const slots = seatsOf(room, players, game.seats);
  if (!slots) return "This round is for two players.";
  const roundCount = room.round_count ?? 0;
  const lead = leadOf(results, slots, round, ranked || roomScoringMode(room) === "placings");
  // A match that needs a winner: ranked, a knockout room, or a Championship match (its bracket and third place). A Category
  // Cup match and an Arena duel score a draw by their own rules, so there a level match stays one.
  const { data: match, error } = await readMatchByRoom(client, room.id);
  if (error) throw new Error("live terms: the database did not answer", { cause: error });
  // And in ranked every live game is played to a winner (docs/rated/live-ranked.md): level at time, the next point wins.
  const mustWin = ranked || !!roomKnockout(room) || (!!match && match.stage !== "swiss");
  return {
    kind: "field", game: stamp.id, rev: stamp.rev, seed: (puzzle as unknown as { seed: number }).seed, slots, ranked, dark: lookingOnDark(room, round, roundCount, ranked || tournament), t0: start,
    setup: { level: puzzleLevel(puzzle), decider: liveDecider(round, roundCount, lead) || (ranked && !!stamp.rules), ...(mustWin ? { mustWin } : {}), ...liveRulesOf(stamp) },
  };
}

/** What a ticket says of a match's terms: the same for everybody in it, whoever they are. `until`: the attempt's own deadlines. */
function ticketOf(terms: FieldManifest, match: Pick<LiveTicket, "room" | "gi" | "round">, who: Pick<LiveTicket, "seat" | "role">, until: { joinBy: number; playBy: number } | null, close: number): LiveTicket {
  const { decider, mustWin, level, rules } = terms.setup;
  return {
    ...match, ...who, type: terms.game, rev: terms.rev, seed: terms.seed, level, t0: terms.t0, dark: terms.dark, quiet: 1000, exp: until ? until.playBy : close,
    field: { decider, ranked: terms.ranked, slots: terms.slots, ...(mustWin ? { mustWin } : {}), ...(rules ? { rules } : {}), ...(until ?? {}) },
  };
}

/**
 * The room TV's ticket to watch the round's match (docs/live/server-plan.md section 21). Only for a match that is open and may
 * be looked on: never a rated or a tournament room's, and never a last round that is kept dark. The live server refuses a
 * dark one too, and gives whoever watches no seat and nothing to say.
 */
export async function watchTicketFor(client: Db, room: DuelRow, { secret, match }: { secret: string; /** A rated or tournament room. */ match: boolean }): Promise<LiveTicketAnswer> {
  const no = (message: string): LiveTicketAnswer => ({ ok: false, message });
  const [gi, round] = [gameIndexOf(room), room.current_round];
  if (match || room.status !== "in_progress" || room.phase !== "puzzle" || lookingOnDark(room, round, room.round_count ?? 0, match)) return no("This round isn’t shown.");
  const { data: attempt, error } = await readLiveAttempt(client, { duel_id: room.id, game_index: gi, round_number: round });
  if (error) return no(TICKET_AGAIN);
  const terms = attempt?.manifest;
  if (!attempt || attempt.state !== "open" || terms?.kind !== "field" || terms.dark || terms.ranked) return no("This round isn’t shown.");
  const until = { joinBy: Date.parse(attempt.join_by), playBy: Date.parse(attempt.play_by) };
  return { ok: true, ticket: await signLiveTicket(ticketOf(terms, { room: room.id, gi, round }, { seat: 1, role: "watch" }, until, until.playBy), secret) };
}

/** A player's ticket: from the round's attempt, or, for a room that has none, from the same terms worked out now. */
export async function liveTicketFor(client: Db, userId: string, roomId: string, round: number, { secret, ranked, tournament, now, games = fieldGameFor }: { secret: string; ranked: boolean; tournament: boolean; now: number; games?: FieldGameLookup }): Promise<LiveTicketAnswer> {
  const no = (message: string): LiveTicketAnswer => ({ ok: false, message });
  const [{ data: room, error }, { data: players }, { data: results }, { data: secrets }] = await Promise.all([
    readRoom(client, roomId), readPlayers(client, roomId), readRoomResults(client, roomId), readPrivatePuzzles(client, roomId),
  ]);
  if (error || !room || !players || !results) return no(TICKET_AGAIN);
  const me = players.find((p) => p.user_id === userId);
  if (!me || me.status === "left") return no("You are not part of this room.");
  const pub = room.puzzles_public[round - 1];
  const start = Date.parse(room.phase_started_at ?? "");
  if (!pub || room.status !== "in_progress" || room.current_round !== round || room.phase !== "puzzle" || !Number.isFinite(start)) return no("That round is over.");
  const puzzle = mergePuzzle(pub, secrets[round - 1]);
  const gi = gameIndexOf(room);
  try {
    const { data: attempt, error: unread } = await readLiveAttempt(client, { duel_id: room.id, game_index: gi, round_number: round });
    if (unread) return no(TICKET_AGAIN);
    if (attempt && attempt.state !== "open") return no("That round is over.");
    const terms = attempt ? attempt.manifest : await fieldManifest(client, room, players, results, puzzle, round, start, { ranked, tournament }, games);
    if (typeof terms === "string") return no(terms);
    if (terms.kind !== "field") return no("This round isn’t played live.");
    const seat = terms.slots.indexOf(me.player_slot) + 1;
    if (!seat) return no("You are not in this match.");
    const until = attempt && { joinBy: Date.parse(attempt.join_by), playBy: Date.parse(attempt.play_by) };
    return { ok: true, ticket: await signLiveTicket(ticketOf(terms, { room: room.id, gi, round }, { seat, role: "player" }, until, Math.max(now, start) + puzzleDurationMs(puzzle)), secret) };
  } catch (error) {
    console.error("[live] no ticket", error);
    return no(TICKET_AGAIN);
  }
}
