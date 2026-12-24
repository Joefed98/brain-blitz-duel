/**
 * Storing a live match (docs/live/server-plan.md 2.7): the main app's end of the live Worker's signed call (settle.ts).
 *
 * The main app stays the arbiter. It replays the record on the seed it dealt and stores its own result, once for every
 * seat in one insert: the same record, each with its seat's score, in `round_results` beside every other round's. Then the
 * room moves on as it does when everybody has answered. A void match stores nothing: nobody answered.
 *
 * What it answers tells the Worker whether to call again: 2xx is final (stored, stored before, or never storable), anything
 * else is tried again in 30 seconds.
 */
import { adminDb, asJson, UNIQUE_VIOLATION, type Db } from "@/lib/data/db.server";
import { recordEvents } from "@/lib/data/events.server";
import { readPlayers } from "@/lib/data/players.server";
import { insertRoundResults } from "@/lib/data/results.server";
import { readPrivatePuzzles, readRoom } from "@/lib/data/rooms.server";
import { acceptsAnswers } from "@/lib/duel/answerWindow";
import { gameIndexOf, recordRoomEvent } from "@/lib/duel/betaRecord.server";
import { setPhase } from "@/lib/duel/roomPhase.server";
import { mergePuzzle } from "@/lib/duel/secrets";
import { puzzleLevel } from "@/lib/levels/levels";
import { resultColumns } from "@/lib/round/result";
import { bodySigned, LIVE_SIGNATURE_HEADER } from "../match/sign";
import { fieldGameFor, type FieldGameLookup } from "./games";
import { replayFieldRecord } from "./record";
import { liveFieldOf, liveGraded, liveScores } from "./round";
import { LIVE_SETTLE_FRESH_MS, LIVE_SETTLE_MAX_CHARS, readSettleBody, type FieldSettleBody } from "./settle";

export type StoredMatch = { stored: true; again?: true } | { stored: false; why: string };

/** Stores one settled match. Throws only on a database failure, which is worth another try. */
export async function storeLiveMatch(client: Db, body: FieldSettleBody, games: FieldGameLookup = fieldGameFor): Promise<StoredMatch> {
  const no = (why: string): StoredMatch => ({ stored: false, why });
  const must = <T>({ data, error }: { data: T; error: unknown }): T => {
    if (error) throw new Error("live settle: the database did not answer", { cause: error });
    return data;
  };
  const room = must(await readRoom(client, body.room));
  if (!room) return no("no such room");
  if (gameIndexOf(room) !== body.gi || !acceptsAnswers(room, body.round)) return no("the round is over");
  const pub = room.puzzles_public[body.round - 1];
  if (!pub) return no("no such round");
  const puzzle = mergePuzzle(pub, must(await readPrivatePuzzles(client, room.id))[body.round - 1]);
  const stamp = liveFieldOf(puzzle);
  if (!stamp || stamp.id !== body.game || stamp.rev !== body.rev) return no("not that live game's round");
  const game = games(stamp.id, stamp.rev);
  if (!game || game.seats !== body.slots.length) return no("not a live game here");
  const { seed } = puzzle as { seed?: number };
  if (seed !== body.seed || body.setup.level !== puzzleLevel(puzzle)) return no("another deal");
  const players = must(await readPlayers(client, room.id)) ?? [];
  const seated = body.slots.map((slot) => players.find((p) => p.player_slot === slot));
  if (seated.some((p) => !p)) return no("a player who isn't in the room");

  const { record, setup } = body;
  if (record !== null) {
    const { result, flagged, reason } = replayFieldRecord(game, seed, setup, record);
    if (flagged) return no(`the record does not replay: ${reason ?? "changed"}`);
    const scores = liveScores(game, result);
    const graded = body.slots.map((_, seat) => liveGraded(stamp, setup, body.slots, record, result, seat, scores[seat]!));
    const { error } = await insertRoundResults(
      client,
      graded.map((g, seat) => ({ duel_id: room.id, player_slot: body.slots[seat]!, round_number: body.round, ...resultColumns(g), extra: asJson(g.extra) })),
    );
    if (error && error.code !== UNIQUE_VIOLATION) throw new Error("live settle: the result was not stored", { cause: error });
    if (!error)
      recordEvents(
        graded.map((g, seat) => ({
          event: "game_finished" as const,
          playerId: seated[seat]!.user_id,
          game: puzzle.type,
          mode: "room" as const,
          score: g.score,
          completed: g.isCorrect,
          durationMs: Math.round((result.endTick * 1000) / 60),
          roomId: room.id,
          props: { round: body.round, level: puzzleLevel(puzzle), live: `${stamp.id}@${stamp.rev}` },
        })),
      );
    await moveOn("all_answered");
    return error ? { stored: true, again: true } : { stored: true };
  }
  await moveOn("timer");
  return no("void: somebody never came");

  async function moveOn(reason: "all_answered" | "timer"): Promise<void> {
    const at = await setPhase(client, body.room, body.round, "puzzle", "reveal");
    if (at) await recordRoomEvent(client, { duel_id: body.room, game_index: body.gi, round_number: body.round, event: "round_ended", reason, at });
  }
}

const answer = (status: number, body: unknown): Response => Response.json(body, { status, headers: { "cache-control": "no-store" } });

/** POST /api/live/settle. */
export async function handleLiveSettle(request: Request, { client, secret = process.env["LIVE_HMAC_KEY"] ?? "", now = Date.now(), games }: { client?: Db; secret?: string; now?: number; games?: FieldGameLookup } = {}): Promise<Response> {
  if (request.method !== "POST") return answer(405, { stored: false, why: "POST only" });
  if (secret.length < 32) return answer(503, { stored: false, why: "not set up" });
  if (Number(request.headers.get("content-length") ?? 0) > LIVE_SETTLE_MAX_CHARS) return answer(413, { stored: false, why: "too long" });
  const raw = await request.text();
  if (raw.length > LIVE_SETTLE_MAX_CHARS) return answer(413, { stored: false, why: "too long" });
  if (!(await bodySigned(raw, request.headers.get(LIVE_SIGNATURE_HEADER) ?? "", secret))) return answer(401, { stored: false, why: "not signed" });
  const body = readSettleBody(raw);
  if (!body) return answer(400, { stored: false, why: "not a live match" });
  if (Math.abs(now - body.at) > LIVE_SETTLE_FRESH_MS) return answer(401, { stored: false, why: "an old call" });
  try {
    const out = await storeLiveMatch(client ?? (await adminDb()), body, games);
    if (!out.stored) console.warn(`[live] not stored: ${out.why} (room ${body.room}, game ${body.gi}, round ${body.round})`);
    return answer(200, out);
  } catch (error) {
    console.error("[live] settle failed", error);
    return answer(500, { stored: false, why: "try again" });
  }
}
