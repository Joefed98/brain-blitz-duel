/**
 * The room TV's server side (stage 3, 4 Dec 2026; tv.ts). A seated player makes the room's one TV code; the TV reads a
 * view of the room built here with the service role under the room's own rules:
 *  - never an answer, an extra, an account id or a public id: names, colours and icons as the room shows them;
 *  - the current round's game only once its round has begun (its intro, as the phones receive it);
 *  - who has finished from `submitted_round` (no score);
 *  - a round's scores and the standings only through rounds every player may read (replayRoundClosed, so the final
 *    round's results wait for the winner reveal: finalRoundHeld). A party room that shows its last round shows that round's
 *    scores on its results screen too, never the standings after it (lib/live/lastRound.ts).
 */
import type { Db } from "@/lib/data/db.server";
import { deleteTvCodeForRoom, insertTvCode, noteTvSeen, readTvCode, readTvCodeForRoom, updateTvCode, type TvCodeRow } from "@/lib/data/tv.server";
import { readRoom } from "@/lib/data/rooms.server";
import { readPlayers } from "@/lib/data/players.server";
import { readRoomResults } from "@/lib/data/results.server";
import { CHALLENGE_CODE_ALPHABET } from "@/lib/duel/challenge";
import { puzzleInfo, puzzleName, puzzlePauseMs, puzzleTimeLimitMs } from "@/lib/duel/catalogue";
import { roomPuzzleCloseMs } from "@/lib/duel/roomClose";
import { elapsedMs, roundResultOrder } from "@/lib/duel/resultPresentation";
import { roundClockMs } from "@/lib/duel/buzzer";
import { placeFactOf, roomUsesPlaceRev } from "@/lib/duel/placeRule";
import { survivalRank } from "@/lib/duel/roundRank";
import { roundPlaces, tieMarks } from "@/lib/duel/tieDisplay";
import type { Standing } from "@/lib/duel/scoring";
import { FINAL_SCORES_IN_MS, goneAtEnd } from "@/lib/duel/roomFlow";
import { dbError, isMissingRelation, orThrow } from "@/lib/duel/dbError";
import { withPresence } from "@/lib/duel/presence.server";
import { countingToMs, leadChange, type LeadChange, paceShiftMs, prepareMs, revealPhaseMs, standingsPhaseMs, titleMs } from "@/lib/duel/momentTimings";
import { INTRO_MS, NEXT_ROUND_AUTO_MS } from "@/lib/duel/types";
import { draftRevealMs, draftStateOf, draftTurnMs } from "@/lib/duel/roomFormats/draft";
import { GROUP_CLOSE_AFTER_MS, groupDraftOf, groupLineupMs, groupOutMs, groupWindowMs } from "@/lib/duel/roomFormats/groupDraft";
import { winnerRevealMsFor } from "@/lib/duel/winnerScene";
import { standings } from "@/lib/duel/scoring";
import { scoringModeFor } from "@/lib/duel/roomScoring.server";
import { roomScoringMode, type ScoringMode } from "@/lib/duel/scoringMode";
import { roomTieRounds } from "@/lib/duel/tieBreak";
import type { DuelPlayerRow, DuelRow, PuzzleData, RoundResultRow } from "@/lib/duel/types";
import { finalRoundHeld, replayRoundClosed } from "@/lib/replay/access";
import { TV_CODE_LENGTH, TV_CODE_TTL_MS, type TvAnswer, type TvCards, type TvView } from "./tv";
import { TV_ATTACHED_MS, TV_ATTACHED_PUSHED_MS, tvSeenDue, tvSounding } from "./tvShow";
import { photoFinishRows, cleanSweepSlot } from "@/lib/fx/roomVoices";
import { picksLine, readRoomSettings } from "@/lib/duel/roomSettings";
import { LIVE_SCORE_GAMES } from "@/lib/gameFrame/scoreBug";
import { TV_SHOW_ENABLED } from "@/config/tvShowConfig";
import { roomHasShow, roomOnChannel } from "./show/door.server";
import { tvShowPart } from "./show/facts.server";
import { crowdFieldOf } from "@/lib/live/crowd/round";
import { raceMarks } from "@/lib/live/crowd/scores";
import { liveFieldOf } from "@/lib/live/field/round";
import type { LiveTicketAnswer } from "@/lib/live/field/ticket.server";
import { lastRoundShown, lookingOnDark } from "@/lib/live/lastRound";
import { liveScoreMax } from "@/lib/live/packet";
import { TV_ROOMS } from "@/lib/live/match/tvGames";
import { liveTopic } from "@/lib/live/topics";
import { isPartyType, type PartyType } from "@/lib/party/catalogue";

const msOf = (iso: string | null | undefined): number | null => {
  const ms = iso ? Date.parse(iso) : Number.NaN;
  return Number.isFinite(ms) ? ms : null;
};

function newCode(): string {
  const bytes = new Uint8Array(TV_CODE_LENGTH);
  crypto.getRandomValues(bytes);
  return [...bytes].map((b) => CHALLENGE_CODE_ALPHABET[b % CHALLENGE_CODE_ALPHABET.length]).join("");
}

const live = (room: Pick<DuelRow, "disbanded_at">) => !room.disbanded_at;

/** Whether the room has a TV attached with its sound on (the heartbeat's `tv`): the phones then leave the room's sounds to it. */
export async function tvAttachedFor(client: Db, roomId: string, nowMs: number, pushed?: boolean): Promise<boolean> {
  const { data, error } = await readTvCodeForRoom(client, roomId);
  if (error || !tvSounding(data, nowMs, TV_ATTACHED_PUSHED_MS)) return false;
  return tvSounding(data, nowMs, TV_ATTACHED_MS) || (pushed ?? (await roomOnChannel(client, roomId, nowMs)));
}

/** Whether a TV is showing the room now, heard or not: a party round's field is on it and nowhere else (party/deal.server.ts). */
export async function tvShowing(client: Db, roomId: string, nowMs: number, pushed?: boolean): Promise<boolean> {
  const { data, error } = await readTvCodeForRoom(client, roomId);
  const seen = data && { last_seen_at: data.last_seen_at ?? null, sound_on: true };
  if (error || !tvSounding(seen, nowMs, TV_ATTACHED_PUSHED_MS)) return false;
  return tvSounding(seen, nowMs, TV_ATTACHED_MS) || (pushed ?? (await roomOnChannel(client, roomId, nowMs)));
}

/** The room's TV code for a seated player (made once; the same code again after). Null when refused. */
export async function tvCodeFor(client: Db, roomId: string, userId: string, nowMs: number): Promise<{ code: string } | null> {
  const room = orThrow(await readRoom(client, roomId), "tv room");
  if (!room || !live(room)) return null;
  const players = orThrow(await readPlayers(client, roomId), "tv players");
  const me = (players ?? []).find((p) => p.user_id === userId);
  if (!me || me.status === "left") return null;
  const existing = orThrow(await readTvCodeForRoom(client, roomId), "tv code");
  if (existing) {
    const made = msOf(existing.created_at);
    if (made !== null && nowMs - made < TV_CODE_TTL_MS && !existing.only_watcher) {
      const given = existing.given_to ?? [];
      if (!given.includes(userId)) orThrow(await updateTvCode(client, existing.code, { given_to: [...given, userId] }), "tv code");
      return { code: existing.code };
    }
    // An old code, or one kept to the TV already on: replaced with a new one.
    orThrow(await deleteTvCodeForRoom(client, roomId), "tv code");
  }
  for (let attempt = 0; attempt < 5; attempt++) {
    const { data } = await insertTvCode(client, { code: newCode(), duel_id: roomId, created_by: userId, given_to: [userId] });
    if (data) return { code: data.code };
    const { data: raced } = await readTvCodeForRoom(client, roomId);
    if (raced) {
      orThrow(await updateTvCode(client, raced.code, { given_to: [...new Set([...(raced.given_to ?? []), userId])] }), "tv code");
      return { code: raced.code };
    }
  }
  return null;
}

/**
 * The stored row of a code, null when there is none (or no TV table yet). A failed read throws: the TV counts it as a
 * dropped poll and asks again, where "no such code" or "that room has closed" would send it back to its entry screen.
 */
async function storedCode(client: Db, code: string) {
  const { data, error } = await readTvCode(client, code);
  if (error && !isMissingRelation(error)) throw dbError(error, "tv code");
  return error ? null : data;
}

/** A room nobody has opened for this long has nobody left for its TV to show. */
const TV_QUIET_MS = 60 * 60 * 1000;

/**
 * The room a code opens for this screen, with its seated players, or why it opens nothing. One rule for the view, the
 * cards and the replay (26 Dec 2026): the code is under 12 hours old, the room is open, someone seated in it has been
 * there in the last hour, and once a player who had the code has left it answers only the TV already on (tvCodeAfterLeave).
 */
async function openedBy(client: Db, code: string, nowMs: number, watcher: string | undefined): Promise<{ row: TvCodeRow; room: DuelRow; seated: DuelPlayerRow[] } | "code" | "ended"> {
  const row = await storedCode(client, code);
  if (!row) return "code";
  const made = msOf(row.created_at);
  if (made === null || nowMs - made >= TV_CODE_TTL_MS) return "ended";
  if (row.only_watcher && row.only_watcher !== watcher) return "ended";
  const room = orThrow(await readRoom(client, row.duel_id), "tv room");
  if (!room || !live(room)) return "ended";
  const seated = (orThrow(await readPlayers(client, room.id), "tv players") ?? []).filter((p) => p.status !== "left");
  // The heartbeat's own times are read only when the player rows alone look quiet (they lag behind it).
  const here = (rows: readonly DuelPlayerRow[]) => rows.some((p) => nowMs - (msOf(p.last_seen_at) ?? 0) < TV_QUIET_MS);
  if (!here(seated) && (!seated.length || !here(await withPresence(client, room.id, seated)))) return "ended";
  return { row, room, seated };
}

/**
 * A player who was given the TV code leaves: it goes on answering the TV that is on in the room, and nothing else. No TV
 * on, or it is their own screen: the code ends. Someone who never had it changes nothing.
 */
export async function tvCodeAfterLeave(client: Db, roomId: string, userId: string, nowMs: number): Promise<void> {
  const { data: row, error } = await readTvCodeForRoom(client, roomId);
  if (error) {
    if (isMissingRelation(error)) return;
    throw dbError(error, "tv code");
  }
  if (!row || (row.created_by !== userId && !row.given_to?.includes(userId) && row.watcher_user_id !== userId)) return;
  const seen = msOf(row.last_seen_at);
  const watcher = row.only_watcher ?? row.watcher_user_id;
  if (watcher && watcher !== userId && seen !== null && nowMs - seen < TV_LEFT_ON_MS) orThrow(await updateTvCode(client, row.code, { only_watcher: watcher }), "tv code");
  else orThrow(await deleteTvCodeForRoom(client, roomId), "tv code");
}
/** A TV polls every 2 s; one quiet for longer than this isn't on. */
const TV_LEFT_ON_MS = 30_000;

/**
 * The TV's view of the room a code opens, or a refusal. Each poll is noted with the TV's sound (at most every
 * TV_SEEN_EVERY_MS), which is how the room's phones learn a TV is attached (tvAttachedFor).
 */
export async function tvViewFor(client: Db, code: string, nowMs: number, sound = false, watcher?: string): Promise<TvAnswer> {
  return (await tvReadFor(client, code, nowMs, sound, watcher)).answer;
}

/** The same, with the room it read, for the show channel (src/lib/live/show/app.server.ts), which has more to say about it. */
export async function tvReadFor(client: Db, code: string, nowMs: number, sound = false, watcher?: string): Promise<{ answer: TvAnswer; room: DuelRow | null }> {
  const open = await openedBy(client, code, nowMs, watcher);
  if (typeof open === "string") return { answer: { ok: false, reason: open }, room: null };
  const { row, room, seated: inRoom } = open;
  if (tvSeenDue(row, sound, nowMs, watcher)) await noteTvSeen(client, code, sound, new Date(nowMs).toISOString(), watcher).catch(() => undefined);
  // The final screens mark players who have gone (F10): only then is the heartbeat read.
  const players = room.status === "finished" || room.phase === "winner_reveal" ? await withPresence(client, room.id, inRoom) : inRoom;
  const resultRows = orThrow(await readRoomResults(client, room.id), "tv results");
  // A rated or tournament room keeps its rivals' live scores and its last round off the TV (its hidden finish); asked only when it matters.
  const match = (tvLiveRound(room) !== null || tvVersus(room, false) !== null || tvRace(room, false) !== null || tvTable(room, false) !== null || tvParty(room, false) !== null || lastScoresShown(room, false)) && (await isMatchRoom(client, room.id));
  const mode = await scoringModeFor(client, room);
  const view = buildTvView(room, players, resultRows ?? [], nowMs, match, mode);
  if (!(await roomHasShow(client, room.id, nowMs, room.host_user_id))) return { answer: view, room };
  return { answer: { ...view, show: tvShowPart(room, players, resultRows ?? [], view, await isMatchRoom(client, room.id), mode) }, room };
}

/** The results screen of a last round that a party room shows: its scores are up there as in any other round. */
function lastScoresShown(room: DuelRow, match: boolean): boolean {
  return room.status === "in_progress" && room.phase === "result" && finalRoundHeld(room, room.current_round) && lastRoundShown(room, match);
}

/** A rated or tournament room. Unknown (the read failed): counted as one, so nothing is shown that might not be. */
export async function isMatchRoom(client: Db, roomId: string): Promise<boolean> {
  const { isRatedRoom } = await import("@/lib/rated/rated.server");
  const { isTournamentRoom } = await import("@/lib/tournaments/tournaments.server");
  try {
    return (await isRatedRoom(client, roomId)) || (await isTournamentRoom(client, roomId));
  } catch {
    return true;
  }
}

/**
 * The round whose rivals' live scores the room's race strip shows (duel.$code.tsx's raceInput): the puzzle phase of an
 * arcade game that publishes its live score, in any round but the last (the final round is dark, unless a party room chose to
 * show it: lastRound.ts). Null otherwise. The caller keeps rated and tournament rooms out.
 */
export function tvLiveRound(room: Pick<DuelRow, "id" | "status" | "phase" | "current_round" | "round_count" | "puzzles_public" | "phase_started_at" | "selected_categories">): {
  topic: string;
  scoreMax: number;
  startMs: number;
  endMs: number;
} | null {
  if (room.status !== "in_progress" || room.phase !== "puzzle") return null;
  const round = room.current_round;
  const pubs = Array.isArray(room.puzzles_public) ? (room.puzzles_public as unknown as PuzzleData[]) : [];
  const puzzle = pubs[round - 1];
  const start = msOf(room.phase_started_at);
  if (!puzzle || start === null || !LIVE_SCORE_GAMES.has(puzzle.type)) return null;
  const topic = liveTopic(room.id, round, lookingOnDark(room, round, room.round_count, false));
  return topic ? { topic, scoreMax: liveScoreMax(puzzle.type), startMs: start, endMs: start + puzzleTimeLimitMs(puzzle) + puzzlePauseMs(puzzle) } : null;
}

/** The live match of two this round is, while it is played and at its results, when the TV may show it; else null (tv.ts `versus`). */
export function tvVersus(room: Pick<DuelRow, "status" | "phase" | "current_round" | "round_count" | "puzzles_public" | "selected_categories">, match: boolean): { game: string; rev: number } | null {
  if (match || room.status !== "in_progress" || !["puzzle", "result"].includes(room.phase)) return null;
  const pubs = Array.isArray(room.puzzles_public) ? (room.puzzles_public as unknown as PuzzleData[]) : [];
  const stamp = liveFieldOf(pubs[room.current_round - 1]);
  return stamp && !lookingOnDark(room, room.current_round, room.round_count, match) ? { game: stamp.id, rev: stamp.rev } : null;
}

/** The same for a round the whole room plays on one field (tv.ts `race`): the puzzle is the one every phone in the room holds. */
export function tvRace(room: Parameters<typeof tvVersus>[0], match: boolean): { game: string; rev: number; puzzle: PuzzleData } | null {
  if (match || room.status !== "in_progress" || !["puzzle", "result"].includes(room.phase)) return null;
  const puzzle = Array.isArray(room.puzzles_public) ? (room.puzzles_public as unknown as PuzzleData[])[room.current_round - 1] : undefined;
  const stamp = crowdFieldOf(puzzle);
  return puzzle && stamp && !TV_ROOMS[`${stamp.id}@${stamp.rev}`] && !isPartyType(puzzle.type) && !lookingOnDark(room, room.current_round, room.round_count, match) ? { game: stamp.id, rev: stamp.rev, puzzle } : null;
}

/** The same for a whole room at one table, while it is played (tv.ts `table`). Hundred Metres is not one: its screen is the usual. */
export function tvTable(room: Parameters<typeof tvVersus>[0], match: boolean): { game: string; rev: number } | null {
  if (match || room.status !== "in_progress" || room.phase !== "puzzle") return null;
  const pubs = Array.isArray(room.puzzles_public) ? (room.puzzles_public as unknown as PuzzleData[]) : [];
  const stamp = crowdFieldOf(pubs[room.current_round - 1]);
  return stamp && TV_ROOMS[`${stamp.id}@${stamp.rev}`] && !lookingOnDark(room, room.current_round, room.round_count, match) ? { game: stamp.id, rev: stamp.rev } : null;
}

/** The party game this round is, while the whole room plays it and at its results (tv.ts `party`); null for any other round. */
export function tvParty(room: Pick<DuelRow, "status" | "phase" | "current_round" | "round_count" | "puzzles_public" | "selected_categories">, match: boolean): { game: PartyType; rev: number } | null {
  if (match || room.status !== "in_progress" || !["puzzle", "reveal", "result"].includes(room.phase)) return null;
  const puzzle = (Array.isArray(room.puzzles_public) ? (room.puzzles_public as unknown as PuzzleData[]) : [])[room.current_round - 1];
  const stamp = crowdFieldOf(puzzle);
  const type: unknown = puzzle?.type;
  return stamp && isPartyType(type) && !lookingOnDark(room, room.current_round, room.round_count, match) ? { game: type, rev: stamp.rev } : null;
}

/** The TV's ticket to watch the round's live match (../live/field/ticket.server.ts), for the room its code opens; a party round's is the whole room's (../live/crowd/ticket.server.ts). */
export async function tvWatchFor(client: Db, code: string, round: number, nowMs: number, secret: string, watcher?: string): Promise<LiveTicketAnswer> {
  const open = await openedBy(client, code, nowMs, watcher);
  if (typeof open === "string" || open.room.current_round !== round) return { ok: false, message: "That round is over." };
  const match = await isMatchRoom(client, open.room.id);
  if (tvRace(open.room, match) || tvTable(open.room, match) || tvParty(open.room, match)) {
    const { crowdTicketFor } = await import("@/lib/live/crowd/ticket.server");
    return crowdTicketFor(client, "tv", open.room.id, round, { secret, match, now: nowMs });
  }
  const { watchTicketFor } = await import("@/lib/live/field/ticket.server");
  return watchTicketFor(client, open.room, { secret, match });
}

/**
 * A round's scores in the phones' own order and places (the rooms audit's F7, Dec 2026): the round score, then the time
 * used (resultPresentation.ts roundResultOrder on the round's clock), players level on both sharing the place, everyone on
 * 0 sharing one (tieDisplay.ts roundPlaces). The TV sorted level scores by seat before.
 *
 * `seats`, the players in the room: one with no stored answer is listed on 0, as the phones' round results list them (the
 * room playthrough, 24 Dec 2026). Left out, only stored answers are listed.
 */
export function tvRoundScores(
  results: readonly RoundResultRow[],
  round: number,
  nameOf: ReadonlyMap<number, string>,
  puzzle: PuzzleData | undefined,
  seats: readonly number[] = [],
): TvView["roundScores"] {
  const rows = results.filter((r) => r.round_number === round && nameOf.has(r.player_slot));
  const limit = puzzle ? puzzleTimeLimitMs(puzzle) : 0;
  const clock = roundClockMs(puzzle);
  const times = new Map(rows.map((r) => [r.player_slot, elapsedMs(r, limit, clock, puzzle?.type)]));
  const answered = new Set(rows.map((r) => r.player_slot));
  const silent = seats.filter((slot) => nameOf.has(slot) && !answered.has(slot));
  const ordered = roundResultOrder(
    [
      ...rows.map((r) => ({ slot: r.player_slot, roundScore: r.score, roundSurvived: survivalRank(r), roundFact: placeFactOf(r.extra) }) as unknown as Standing),
      ...silent.map((slot) => ({ slot, roundScore: 0 }) as unknown as Standing),
    ],
    times,
  );
  const marks = tieMarks(roundPlaces(ordered, times));
  const raced = raceMarks(rows.map((r) => r.extra));
  const markOf = new Map(rows.map((r, i) => [r.player_slot, raced[i]]));
  return ordered.map((r) => {
    const mark = marks.get(r.slot);
    const ran = markOf.get(r.slot);
    return {
      slot: r.slot,
      name: nameOf.get(r.slot)!,
      score: r.roundScore,
      place: mark ? Number(mark.label.replace("=", "")) : 0,
      shared: mark?.shared ?? false,
      ...(ran ? { mark: ran } : {}),
    };
  });
}

/** The room's bans and picks while they're on screen (roomDraftConfig.ts); null in every other phase and for the draft before them. */
function tvDraft(room: Pick<DuelRow, "phase" | "format_state">): NonNullable<TvView["draft"]> | null {
  if (room.phase !== "draft" && room.phase !== "draft_reveal") return null;
  const group = groupDraftOf(room.format_state);
  if (group) return { group };
  const duel = draftStateOf(room.format_state);
  return duel?.rev === 2 ? { duel } : null;
}

/** How long the draft's step now lasts when nobody hurries it, ms; null when there's no draft up. */
function tvDraftMs(room: Pick<DuelRow, "phase" | "format_state">): number | null {
  const draft = tvDraft(room);
  if (!draft) return null;
  if ("duel" in draft) return room.phase === "draft" ? draftTurnMs(draft.duel) + GROUP_CLOSE_AFTER_MS : draftRevealMs(draft.duel);
  const { group } = draft;
  if (group.step === "done") return groupLineupMs(group.lineup?.length ?? 0);
  return group.step === "out" ? groupOutMs(group) : groupWindowMs(group.step) + GROUP_CLOSE_AFTER_MS;
}

/**
 * When the room's current phase is due to move on by its own timer, server ms (the rooms audit's F2, Dec 2026): the TV
 * asks for the room again then, as well as every TV_POLL_MS, so a timed hand-over reaches it within one request rather than
 * up to two seconds late. The phones' own lengths (duel.$code.tsx's due checks); a screen that ends early (everyone Ready
 * or Continue) is caught by the next poll. Null outside the timed phases (the lobby, the room formats' own screens).
 */
export function tvPhaseDueAtMs(
  room: Pick<DuelRow, "status" | "phase" | "phase_started_at" | "current_round" | "round_count" | "selected_categories"> & Partial<Pick<DuelRow, "format_state">>,
  puzzle: PuzzleData | undefined,
  winnerMs: () => number,
  /** The lead change before these standings, if any (momentTimings.ts). */
  lead: () => LeadChange | null = () => null,
): number | null {
  const start = msOf(room.phase_started_at);
  if (room.status !== "in_progress" || start === null) return null;
  const final = room.current_round >= room.round_count;
  const length =
    room.phase === "starting"
      ? prepareMs(room)
      : room.phase === "round_title"
        ? titleMs(room)
        : room.phase === "intro"
          ? INTRO_MS
          : room.phase === "puzzle"
            ? puzzle
              ? roomPuzzleCloseMs(puzzle)
              : null
            : room.phase === "reveal"
              ? revealPhaseMs(room, puzzle)
              : room.phase === "result"
                ? final
                  ? FINAL_SCORES_IN_MS
                  : NEXT_ROUND_AUTO_MS
                : room.phase === "standings"
                  ? standingsPhaseMs(lead())
                  : room.phase === "winner_reveal"
                    ? winnerMs()
                    : tvDraftMs({ phase: room.phase, format_state: room.format_state });
  return length === null ? null : start + length + paceShiftMs(room, room.phase, puzzle);
}

/** The view itself, from rows the server read (pure; tv-check proves it never carries what the room keeps back). */
export function buildTvView(
  stored: DuelRow,
  players: readonly DuelPlayerRow[],
  results: readonly RoundResultRow[],
  nowMs: number,
  /** A rated or tournament room: no live scores on the TV, and its last round held. */
  match = false,
  /** The scoring the room is read with (roomScoring.server.ts: a rated room is always Total score). */
  mode: ScoringMode = roomScoringMode(stored),
): TvView {
  // A round moved on during its 3-2-1 (momentTimings.ts PACE_GO_EARLY_MS) is still counting here too, until it starts.
  const goAt = countingToMs(stored, nowMs);
  const room: DuelRow = goAt === null ? stored : { ...stored, phase: "intro", phase_started_at: new Date(goAt - INTRO_MS).toISOString() };
  const status = room.status as TvView["status"];
  const playing = status === "in_progress";
  const round = playing || status === "finished" ? room.current_round : 0;
  const roundCount = room.round_count;
  // The current round's game once its round has begun (its intro on, as the phones receive it).
  const begun = playing && !["starting", "round_title"].includes(room.phase);
  const pubs = Array.isArray(room.puzzles_public) ? (room.puzzles_public as unknown as PuzzleData[]) : [];
  const puzzle = round >= 1 && (begun || status === "finished") ? pubs[round - 1] : undefined;
  const order = Array.isArray(room.round_order) ? room.round_order : [];
  const titled = playing && round >= 1 && room.phase !== "starting" ? (puzzle?.type ?? order[round - 1] ?? pubs[round - 1]?.type) : undefined;
  // Every round's results every player may read: standings through the last of them, scores for the current one.
  let through = 0;
  for (let r = 1; r <= Math.max(round, 0); r++) if (replayRoundClosed(room, r)) through = r;
  const tableThrough = (n: number) =>
    n >= 1 ? standings([...players], results.filter((r) => r.round_number <= n), n, new Map(), roomTieRounds(pubs), mode) : [];
  const table = tableThrough(through);
  // The table before the last open round, for the TV's count-up and slide (the show, 5 Dec 2026).
  const before = tableThrough(through - 1);
  const finalOpen = through >= 1 && through >= roundCount;
  const finalShown = room.status === "finished" || room.phase === "winner_reveal";
  const nameOf = new Map(players.map((p) => [p.player_slot, p.display_name?.trim() || "Player"]));
  const lastShown = lastScoresShown(room, match);
  const versus = tvVersus(room, match);
  const race = tvRace(room, match);
  const atTable = tvTable(room, match);
  const party = tvParty(room, match);
  const draft = playing ? tvDraft(room) : null;
  const roundOpen = round >= 1 && (lastShown || replayRoundClosed(room, round));
  return {
    ok: true,
    roomCode: room.room_code,
    status,
    phase: room.phase,
    round,
    roundCount,
    game: puzzle ? { type: puzzle.type, name: puzzleName(puzzle.type) } : null,
    // The round's category from its round title on (the phones' title names it; the game itself waits for the intro).
    category: titled ? puzzleInfo(titled).category : null,
    phaseStartedAtMs: msOf(room.phase_started_at),
    phaseDueAtMs: tvPhaseDueAtMs(room, pubs[round - 1], () =>
      winnerRevealMsFor([...players].filter((p) => p.status !== "left"), [...results], roundCount, mode, roomTieRounds(pubs)),
      () => leadChange(room, [...players], [...results]),
    ),
    timeLimitMs: puzzle && playing ? puzzleTimeLimitMs(puzzle) : null,
    serverNowMs: nowMs,
    players: players
      .slice()
      .sort((a, b) => a.player_slot - b.player_slot)
      .map((p) => ({
        slot: p.player_slot,
        name: nameOf.get(p.player_slot) ?? "Player",
        colour: typeof p.colour === "number" ? p.colour : null,
        icon: typeof p.icon === "string" ? p.icon : null,
        finished: playing && p.submitted_round === round,
        away: p.status === "inactive",
      })),
    standings: table.map((s) => {
      const row = { slot: s.slot, name: s.name, total: s.points ?? s.total, position: s.position };
      const p = finalShown ? players.find((x) => x.player_slot === s.slot) : undefined;
      return p && goneAtEnd(p, nowMs) ? { ...row, left: true } : row;
    }),
    standingsThrough: through,
    ...(mode === "placings" ? { placings: true as const } : {}),
    previousStandings: before.map((s) => ({ slot: s.slot, total: s.points ?? s.total, position: s.position })),
    picks: picksLine(readRoomSettings(room.selected_categories).settings.picks),
    ending: finalOpen
      ? {
          photoFinish: photoFinishRows(table),
          cleanSweep: cleanSweepSlot(results.filter((r) => r.round_number <= through), roundCount) !== null,
          sharedFirst: table.filter((s) => s.position === 1).length > 1,
        }
      : null,
    roundScores: roundOpen
      ? tvRoundScores(
          results,
          round,
          nameOf,
          pubs[round - 1],
          // Rooms from before the placing rule read exactly as they did (place-rule-check).
          roomUsesPlaceRev(pubs) ? players.filter((p) => p.status !== "left").map((p) => p.player_slot) : [],
        )
      : null,
    finalHeld: playing && round >= 1 && !lastShown && finalRoundHeld(room, round) && ["result", "standings"].includes(room.phase),
    live: match ? null : tvLiveRound(room),
    ...(versus ? { versus } : {}),
    ...(race ? { race } : {}),
    ...(atTable ? { table: atTable } : {}),
    ...(party ? { party } : {}),
    ...(draft ? { draft } : {}),
  };
}

/**
 * The cards of the room a code opens (the look pass, 5 Dec 2026), keyed by seat slot: the room's own card read
 * (roomCardsFor, one batched read, read as a player still seated there, the code's maker first), so the TV shows each
 * player as their room-mates see them. Seats the room keeps hidden outside it (an under-18 by default, an adult who opted
 * out, an account waiting for deletion) get no card here: the TV is a screen anyone in the room can see, so they are
 * drawn on their colour and initial. Never an account or public id. Empty for a refused code or a failed read.
 */
export async function tvCardsFor(client: Db, code: string, nowMs: number, watcher?: string): Promise<TvCards> {
  const open = await openedBy(client, code, nowMs, watcher);
  if (typeof open === "string") return {};
  const { row, room } = open;
  const seated = open.seated.filter((p) => p.user_id);
  const reader = seated.find((p) => p.user_id === row.created_by) ?? seated[0];
  if (!reader?.user_id) return {};
  const { roomCardsFor } = await import("@/lib/identity/roomCards.server");
  const answer = await roomCardsFor(client, room.id, reader.user_id, nowMs).catch(() => null);
  if (!answer) return {};
  const hidden = new Set(answer.hiddenOutside);
  const out: TvCards = {};
  for (const p of seated) {
    const card = answer.cards[p.id];
    if (card && !hidden.has(p.id)) out[String(p.player_slot)] = card;
  }
  return out;
}

/**
 * The round winner's replay for the TV's results moment (Joe, 5 Dec 2026: finished players' replays only at the round's
 * results, never while anyone is still playing): the results screen's own replay under its own rule (replayRoundClosed),
 * for the room's current round only. Null for a refused code, another round or a round still open.
 */
export async function tvReplayFor(client: Db, code: string, round: number, nowMs: number, watcher?: string, slot?: number) {
  const open = await openedBy(client, code, nowMs, watcher);
  const room = typeof open === "string" ? null : open.room;
  if (!room) return null;
  if (TV_SHOW_ENABLED && (await roomHasShow(client, room.id, nowMs, room.host_user_id))) return (await import("@/lib/replay/replay.server")).loadShowRun(client, room, round, slot);
  if (room.current_round !== round) return null;
  const { loadRoundReplayForTv } = await import("@/lib/replay/replay.server");
  const answer = await loadRoundReplayForTv(client, room, round);
  return answer.ok ? answer.data : null;
}
