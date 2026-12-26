/**
 * Storing a room's match (docs/live/server-plan.md section 12): the main app's end of the live Worker's signed call. It
 * keeps the rules of a two-seat match's (../field/settle.server.ts): the record is replayed on the setup this app dealt and
 * the app's own grades are stored, all in one insert; then the room moves on. A void match stores nothing. 2xx is final;
 * anything else is tried again.
 *
 * The scores are handed out in finishing order (scores.ts); each row keeps what its player ran for themselves.
 *
 * A seat that never came has no row, like anybody who doesn't answer. One that left keeps what it had done.
 */
import { adminDb, asJson, UNIQUE_VIOLATION, type Db } from "@/lib/data/db.server";
import { recordEvents } from "@/lib/data/events.server";
import { readPlayers } from "@/lib/data/players.server";
import { insertRoundResults } from "@/lib/data/results.server";
import { readPrivatePuzzles, readRoom } from "@/lib/data/rooms.server";
import { acceptsAnswers } from "@/lib/duel/answerWindow";
import { gameIndexOf, recordRoomEvent } from "@/lib/duel/betaRecord.server";
import { puzzleTimeLimitMs } from "@/lib/duel/catalogue";
import type { Graded } from "@/lib/duel/resultShape";
import { setPhase } from "@/lib/duel/roomPhase.server";
import { mergePuzzle } from "@/lib/duel/secrets";
import { puzzleLevel } from "@/lib/levels/levels";
import { resultColumns } from "@/lib/round/result";
import { bodySigned, LIVE_SIGNATURE_HEADER } from "../match/sign";
import { replayCrowdRecord } from "./game";
import { crowdAppGameFor, type CrowdAppLookup } from "./games.server";
import { crowdFieldOf, ownPuzzle } from "./round";
import { scoresInOrder } from "./scores";
import { CROWD_SETTLE_FRESH_MS, CROWD_SETTLE_MAX_CHARS, readCrowdSettleBody, type CrowdSettleBody } from "./settle";

export type StoredCrowd = { stored: true; again?: true } | { stored: false; why: string };

/** `extra.crowd` on each stored result: which match it was and where the seat came in it (level seats share a place). */
export interface CrowdExtra {
  id: string;
  rev: number;
  place: number;
  /** The score of their own play, before the scores were handed out in finishing order. */
  own: number;
  points: number;
  seats: number;
  endTick: number;
}

/** Stores one finished match. Throws only on a database failure, which is worth another try. */
export async function storeCrowdMatch(client: Db, body: CrowdSettleBody, games: CrowdAppLookup = crowdAppGameFor): Promise<StoredCrowd> {
  const no = (why: string): StoredCrowd => ({ stored: false, why });
  const must = <T>({ data, error }: { data: T; error: unknown }): T => {
    if (error) throw new Error("crowd settle: the database did not answer", { cause: error });
    return data;
  };
  const room = must(await readRoom(client, body.room));
  if (!room) return no("no such room");
  if (gameIndexOf(room) !== body.gi || !acceptsAnswers(room, body.round)) return no("the round is over");
  const pub = room.puzzles_public[body.round - 1];
  if (!pub) return no("no such round");
  const puzzle = mergePuzzle(pub, must(await readPrivatePuzzles(client, room.id))[body.round - 1]);
  const stamp = crowdFieldOf(puzzle);
  if (!stamp || stamp.id !== body.game || stamp.rev !== body.rev) return no("not that live game's round");
  const app = games(stamp.id, stamp.rev);
  const dealt = app?.deal(puzzle);
  if (!app || !dealt) return no("not a live game here");
  const setup = { level: puzzleLevel(puzzle), deal: dealt.deal };
  if (dealt.seed !== body.seed || body.setup.level !== setup.level || body.setup.deal.join() !== setup.deal.join()) return no("another deal");

  if (body.record === null) {
    await moveOn("timer");
    return no("void: nobody came to play against");
  }
  const replay = replayCrowdRecord(app.game, dealt.seed, setup, body.record);
  if (replay.flagged) return no(`the record does not replay: ${replay.reason ?? "changed"}`);
  const players = must(await readPlayers(client, room.id)) ?? [];
  // A player who left the room during the match has no seat in it now, and no row to add; the others keep theirs.
  const own = replay.result.seats.flatMap((seat) => {
    const player = players.find((p) => p.player_slot === seat + 1);
    return player ? [{ player, seat, g: app.grade(puzzle, replay, seat) }] : [];
  });
  if (!own.length) return no("nobody in it is in the room");
  // The time left on the round's clock, which also holds the wait for everybody: so the time used reads as the game's own.
  const waitMs = puzzleTimeLimitMs(puzzle) - puzzleTimeLimitMs(ownPuzzle(puzzle));
  const scores = scoresInOrder(own.map(({ g }) => g.score), own.map(({ seat }) => replay.result.places[seat]!));
  const graded = own.map(({ player, seat, g }, i) => ({ player, seat, own: g.score, g: inOrder({ ...g, storedMs: g.storedMs + waitMs }, scores[i]!) }));
  const crowdOf = (seat: number, own: number): CrowdExtra => ({ ...{ id: stamp.id, rev: stamp.rev }, own, place: replay.result.places[seat]!, points: replay.result.points[seat]!, seats: replay.result.seats.length, endTick: replay.result.endTick });
  const { error } = await insertRoundResults(
    client,
    graded.map(({ g, seat, own }) => ({ duel_id: room.id, player_slot: seat + 1, round_number: body.round, ...resultColumns(g), extra: asJson({ ...((g.extra ?? {}) as object), crowd: crowdOf(seat, own) }) })),
  );
  if (error && error.code !== UNIQUE_VIOLATION) throw new Error("crowd settle: the result was not stored", { cause: error });
  if (!error)
    recordEvents(
      graded.map(({ player, g }) => ({
        event: "game_finished" as const, playerId: player.user_id, game: puzzle.type, mode: "room" as const, score: g.score, completed: g.isCorrect,
        durationMs: Math.round((replay.result.endTick * 1000) / 60), roomId: room.id, props: { round: body.round, level: setup.level, live: `${stamp.id}@${stamp.rev}` },
      })),
    );
  await moveOn("all_answered");
  return error ? { stored: true, again: true } : { stored: true };

  async function moveOn(reason: "all_answered" | "timer"): Promise<void> {
    const at = await setPhase(client, body.room, body.round, "puzzle", "reveal");
    if (at) await recordRoomEvent(client, { duel_id: body.room, game_index: body.gi, round_number: body.round, event: "round_ended", reason, at });
  }
}

/** A grade with the score its place brought. The parts it was made of stay, with what the place added or took. */
function inOrder(g: Graded, score: number): Graded {
  const parts = g.extra?.["parts"] as object | undefined;
  return score === g.score ? g : { ...g, score, ...(parts ? { extra: { ...g.extra, parts: { ...parts, order: score - g.score } } } : {}) };
}

const answer = (status: number, body: unknown): Response => Response.json(body, { status, headers: { "cache-control": "no-store" } });

/** POST /api/live/crowd. */
export async function handleCrowdSettle(request: Request, { client, secret = process.env["LIVE_HMAC_KEY"] ?? "", now = Date.now(), games }: { client?: Db; secret?: string; now?: number; games?: CrowdAppLookup } = {}): Promise<Response> {
  if (request.method !== "POST") return answer(405, { stored: false, why: "POST only" });
  if (secret.length < 32) return answer(503, { stored: false, why: "not set up" });
  if (Number(request.headers.get("content-length") ?? 0) > CROWD_SETTLE_MAX_CHARS) return answer(413, { stored: false, why: "too long" });
  const raw = await request.text();
  if (raw.length > CROWD_SETTLE_MAX_CHARS) return answer(413, { stored: false, why: "too long" });
  if (!(await bodySigned(raw, request.headers.get(LIVE_SIGNATURE_HEADER) ?? "", secret))) return answer(401, { stored: false, why: "not signed" });
  const body = readCrowdSettleBody(raw);
  if (!body) return answer(400, { stored: false, why: "not a live match" });
  if (Math.abs(now - body.at) > CROWD_SETTLE_FRESH_MS) return answer(401, { stored: false, why: "an old call" });
  try {
    const out = await storeCrowdMatch(client ?? (await adminDb()), body, games);
    if (!out.stored) console.warn(`[crowd] not stored: ${out.why} (room ${body.room}, game ${body.gi}, round ${body.round})`);
    return answer(200, out);
  } catch (error) {
    console.error("[crowd] settle failed", error);
    return answer(500, { stored: false, why: "try again" });
  }
}
