/**
 * Room flow rules shared by the server (which decides) and the phones (which
 * show the same counts). Presentation pacing only: nothing here touches
 * grading, scoring or what a round contains.
 */
import { hostKey, isSeat, seatKey } from "./seatKey";
import {
  DISCONNECT_MS,
  FINISH_NOW_AWAY_MS,
  NEXT_ROUND_AUTO_MS,
  STANDINGS_MS,
  type DuelPhase,
  type DuelPlayerRow,
} from "./types";

/** The between-round screens every player can tap Continue on. */
export type ContinuePhase = "result" | "standings";

export function isContinuePhase(
  phase: DuelPhase | string | null | undefined,
): phase is ContinuePhase {
  return phase === "result" || phase === "standings";
}

/**
 * A player's Continue tap is stored in `duel_players.ready_round` (otherwise
 * unused) as one rising mark per screen: round r's results are 2r, its
 * standings 2r + 1. A mark at or past the screen's own means "continued".
 * The rematch reset puts it back to 0.
 */
export function continueMark(round: number, phase: ContinuePhase): number {
  return round * 2 + (phase === "standings" ? 1 : 0);
}

export function hasContinued(player: DuelPlayerRow, round: number, phase: ContinuePhase): boolean {
  return player.ready_round >= continueMark(round, phase);
}

/**
 * "I'm ready" in the lobby of a room whose TV has the game show (docs/live/tv-show.md), in the same column: below every mark a
 * game makes, so once the room has started it says nothing. Shown, never waited for: the host starts when they like.
 */
export const LOBBY_READY = 1;
export const lobbyReady = (player: Pick<DuelPlayerRow, "ready_round">): boolean => player.ready_round >= LOBBY_READY;

/** Seen by the server within the disconnect window. */
export function isConnected(player: DuelPlayerRow, now: number): boolean {
  const seen = Date.parse(player.last_seen_at);
  return Number.isFinite(seen) && now - seen <= DISCONNECT_MS;
}

/**
 * Rooms and TV fixes (Dec 2026, the rooms audit's F1): a player unseen this long is away for the room's lead and the
 * intro. Two and a half missed heartbeats (every 4 s, useDuel.ts), so one slow reply never counts anyone out.
 */
export const AWAY_MS = 10_000;

/** Seen by the server within AWAY_MS (the lead and the intro's wait; DISCONNECT_MS is the banner's). */
export function isHere(player: DuelPlayerRow, now: number): boolean {
  const seen = Date.parse(player.last_seen_at);
  return player.status !== "left" && Number.isFinite(seen) && now - seen <= AWAY_MS;
}

/**
 * A player marked "Left" on the final screens (podium, final table, the TV's): one who missed rounds in a row
 * ("inactive") or whose phone has gone quiet (unseen for AWAY_MS). Display only: the ranking never changes (the rooms
 * audit's F10, Joe's option (b), 11 Dec 2026). Checked live, so a player who comes back loses the tag.
 */
export function goneAtEnd(player: DuelPlayerRow, now: number): boolean {
  return player.status === "inactive" || !isHere(player, now);
}

/**
 * Whether the room's host is gone: their row has left, or they have been unseen for AWAY_MS. A room whose host row
 * can't be found (removed) counts as gone.
 */
export function hostAway(
  room: Parameters<typeof hostKey>[0],
  players: readonly DuelPlayerRow[],
  now: number,
): boolean {
  const key = hostKey(room);
  const host = players.find((p) => isSeat(p, key));
  return !host || !isHere(host, now);
}

/**
 * Who leads the room's timed hand-overs (and may press Play again): the host while they are here; once the host is
 * away (AWAY_MS), the player in the lowest seat who is still here. Every phone works it out from the same rows, and
 * the server's advancePhase is idempotent, so two phones that briefly disagree can never skip a screen. Null when
 * nobody is here.
 */
export function roomLeadKey(
  room: Parameters<typeof hostKey>[0],
  players: readonly DuelPlayerRow[],
  now: number,
): string | null {
  if (!hostAway(room, players, now)) return hostKey(room);
  const here = players.filter((p) => isHere(p, now)).sort((a, b) => a.player_slot - b.player_slot);
  return seatKey(here[0]) ?? null;
}

/**
 * Who a Ready or Continue screen waits for: active players who are still
 * connected. Someone who has dropped out never holds the room; the screen's
 * own timer is always the maximum wait.
 */
export function waitedOn(players: readonly DuelPlayerRow[], now: number): DuelPlayerRow[] {
  return players.filter((p) => p.status === "active" && isConnected(p, now));
}

/**
 * True once every player the intro waits for has tapped Ready. The intro waits only for players seen within AWAY_MS
 * (the rooms audit's F1: a phone that has gone no longer holds the intro to its full 33 s).
 */
export function allIntroReady(
  players: readonly DuelPlayerRow[],
  round: number,
  now: number,
): boolean {
  const waiting = players.filter((p) => p.status === "active" && isHere(p, now));
  return waiting.length > 0 && waiting.every((p) => p.intro_ready_round >= round);
}

/** True once every player the screen waits for has tapped Continue. */
export function allContinued(
  players: readonly DuelPlayerRow[],
  round: number,
  phase: ContinuePhase,
  now: number,
): boolean {
  const waiting = waitedOn(players, now);
  return waiting.length > 0 && waiting.every((p) => hasContinued(p, round, phase));
}

/**
 * The last round's results ("Scores are in", stage 8 PR 3): a fixed 3.5 s with no Continue and no host Next, so every
 * phone leaves for the winner reveal together.
 */
export const FINAL_SCORES_IN_MS = 3_500;

/** How long a between-round screen waits at most (the last round's results: exactly FINAL_SCORES_IN_MS). */
export function betweenScreenTimerMs(phase: ContinuePhase, finalRound = false): number {
  if (phase === "result" && finalRound) return FINAL_SCORES_IN_MS;
  return phase === "result" ? NEXT_ROUND_AUTO_MS : STANDINGS_MS;
}

/**
 * Whether a results or standings screen should move on now: its timer has run
 * out, everyone it waits for has tapped Continue, or (older clients) the host
 * pressed Next.
 */
export function betweenScreenDue(
  phase: ContinuePhase,
  elapsedMs: number,
  players: readonly DuelPlayerRow[],
  round: number,
  now: number,
  hostNext = false,
  finalRound = false,
): boolean {
  // The last round's results wait their fixed time: Continue and the host's Next don't end them early.
  if (phase === "result" && finalRound) return elapsedMs >= FINAL_SCORES_IN_MS;
  return (
    hostNext || elapsedMs >= betweenScreenTimerMs(phase) || allContinued(players, round, phase, now)
  );
}

/** Unseen by the server for more than `awayMs`. */
function awayFor(player: DuelPlayerRow, now: number, awayMs: number): boolean {
  const seen = Date.parse(player.last_seen_at);
  return !(Number.isFinite(seen) && now - seen <= awayMs);
}

/**
 * The players other than `userId` who are gone: tapped Leave, or stopped
 * sending heartbeats (unseen for more than `awayMs`, DISCONNECT_MS unless a
 * rated room asks for its earlier banner).
 */
export function absentRivals(
  players: readonly DuelPlayerRow[],
  userId: string | null,
  now: number,
  awayMs: number = DISCONNECT_MS,
): DuelPlayerRow[] {
  return players.filter(
    (p) => !isSeat(p, userId) && (p.status === "left" || awayFor(p, now, awayMs)),
  );
}

/**
 * Whether the dropout banner shows: the caller is still here and every other
 * player has left or been unseen for more than `awayMs` (DISCONNECT_MS in an
 * ordinary room, RATED_AWAY_MS in a rated one).
 */
export function everyoneElseAway(
  players: readonly DuelPlayerRow[],
  userId: string | null,
  now: number,
  awayMs: number = DISCONNECT_MS,
): boolean {
  const me = players.find((p) => isSeat(p, userId));
  if (!me || me.status === "left") return false;
  const others = players.filter((p) => !isSeat(p, userId));
  return others.length > 0 && others.every((p) => p.status === "left" || awayFor(p, now, awayMs));
}

/** What a phone says over a game somebody has gone quiet in: nothing, its own connection, or the rivals who are away. */
export type AwayNotice =
  | { who: "nobody" }
  | { who: "me" }
  /** `dropped`: not all of them tapped Leave, so as far as this phone knows it may only be their connection. */
  | { who: "rivals"; absent: DuelPlayerRow[]; dropped: boolean };

/**
 * The dropout banner's one decision (the whole-app audit's finding 2, 26 Dec 2026). `seenAt` is when this phone's last-seen
 * times are from (useDuel.ts): rivals are judged as of then. While this phone's own heartbeats go `unanswered` it can say
 * nothing about anyone else, so it speaks of its own connection. Two phones on one slow network used to say each that the
 * other had left.
 */
export function awayNotice(
  players: readonly DuelPlayerRow[],
  userId: string | null,
  { seenAt, unanswered, awayMs = DISCONNECT_MS }: { seenAt: number; unanswered: boolean; awayMs?: number },
): AwayNotice {
  const me = players.find((p) => isSeat(p, userId));
  if (!me || me.status === "left") return { who: "nobody" };
  const absent = absentRivals(players, userId, seenAt, awayMs);
  // Everyone tapped Leave: that is stored in the room, whatever this phone's own connection does.
  const dropped = absent.some((p) => p.status !== "left");
  const everyone = absent.length > 0 && absent.length === players.length - 1;
  if (unanswered && !(everyone && !dropped)) return { who: "me" };
  return everyone ? { who: "rivals", absent, dropped } : { who: "nobody" };
}

/**
 * "Finish now": allowed once the caller is the only player still here. The
 * caller must not have left, and everyone else must have left or been unseen
 * for FINISH_NOW_AWAY_MS (45 s). The server also refuses it in rated and
 * tournament rooms (finishGame's `matchRoom`).
 */
export function canFinishNow(
  players: readonly DuelPlayerRow[],
  userId: string | null,
  now: number,
): boolean {
  return everyoneElseAway(players, userId, now, FINISH_NOW_AWAY_MS);
}

/**
 * The players the standings between rounds are drawn from. A two-player room keeps the other player after they leave, as the
 * dropout banner and the final screen do; without them the head to head read "All square" and named one player twice (the
 * room playthrough, 24 Dec 2026). Bigger rooms list whoever is still in, as ever.
 */
export function standingsSeats(players: readonly DuelPlayerRow[], mySlot: number): DuelPlayerRow[] {
  const here = players.filter((p) => p.status !== "left");
  if (players.length !== 2 || here.length !== 1 || here[0]!.player_slot !== mySlot) return here;
  return players.map((p) => (p.status === "left" ? { ...p, status: "inactive" as const } : p));
}

/**
 * Whole seconds until Finish now is offered (0 once it is): the latest-seen
 * absent player's last sign of life plus FINISH_NOW_AWAY_MS. Players who
 * tapped Leave don't hold it back.
 */
export function finishNowInSeconds(
  players: readonly DuelPlayerRow[],
  userId: string | null,
  now: number,
): number {
  if (canFinishNow(players, userId, now)) return 0;
  const seen = players
    .filter((p) => !isSeat(p, userId) && p.status !== "left")
    .map((p) => Date.parse(p.last_seen_at))
    .filter(Number.isFinite);
  if (seen.length === 0) return 0;
  return Math.max(0, Math.ceil((Math.max(...seen) + FINISH_NOW_AWAY_MS - now) / 1000));
}

/**
 * The recorded outcome of a room that ended through "Finish now": the one
 * player still in the room wins, and everyone stored as left forfeited. The
 * final screen and the "previous games" history both read this, so they always
 * agree. Null for any other finish. Stored round scores are not involved.
 */
export function forfeitOutcome(
  room: { status: string; phase: DuelPhase | string | null; disbanded_at: string | null },
  players: readonly DuelPlayerRow[],
): { winner: DuelPlayerRow; forfeited: DuelPlayerRow[] } | null {
  if (!endedByForfeit(room)) return null;
  const remaining = players.filter((p) => p.status !== "left");
  if (remaining.length !== 1) return null;
  return { winner: remaining[0]!, forfeited: players.filter((p) => p.status === "left") };
}

/**
 * A room that ended through "Finish now" (rather than the timed winner reveal
 * or the old final standings, or a disband). The players who were gone at that
 * moment are stored as left; the one who stayed is shown the win.
 */
export function endedByForfeit(room: {
  status: string;
  phase: DuelPhase | string | null;
  disbanded_at: string | null;
}): boolean {
  return (
    room.status === "finished" &&
    !room.disbanded_at &&
    room.phase !== "winner_reveal" &&
    room.phase !== "standings"
  );
}
