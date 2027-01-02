/**
 * Storing a live match (docs/live/server-plan.md 2.7): the main app's end of the live Worker's signed call (settle.ts).
 *
 * The main app stays the arbiter. It checks the match against the terms fixed when the round opened (../attempt/), replays
 * the record on the seed it dealt and stores its own result, once for every seat: the same record, each with its seat's
 * score, in `round_results` beside every other round's. The same transaction moves the room on as it does when everybody
 * has answered. A void match stores no result: nobody answered.
 *
 * What it answers tells the Worker what became of it, in a signed receipt (../match/receipt.ts): stored, void, or held,
 * which is kept to be looked at and changes nothing. Anything without one is tried again.
 */
import { adminDb, type Db } from "@/lib/data/db.server";
import { recordEvents } from "@/lib/data/events.server";
import { readLiveAttempt } from "@/lib/data/live.server";
import { readPlayers } from "@/lib/data/players.server";
import { readPrivatePuzzles, readRoom } from "@/lib/data/rooms.server";
import { acceptsAnswers } from "@/lib/duel/answerWindow";
import { gameIndexOf } from "@/lib/duel/betaRecord.server";
import { mergePuzzle } from "@/lib/duel/secrets";
import { puzzleLevel } from "@/lib/levels/levels";
import { resultColumns } from "@/lib/round/result";
import { decide, noShowsLeft, settledAnswer, sameTerms, stands, termsFor, type Settled } from "../attempt/attempt.server";
import { attemptDeadlines } from "../attempt/round";
import { SecretDraw } from "../match/draw";
import { recordSum } from "../match/receipt";
import { bodySigned, LIVE_SIGNATURE_HEADER } from "../match/sign";
import { fieldNoResult } from "./game";
import { fieldGameFor, type FieldGameLookup } from "./games";
import { replayFieldRecord } from "./record";
import { liveFieldOf, liveGraded, liveScores } from "./round";
import { LIVE_SETTLE_FRESH_MS, LIVE_SETTLE_MAX_CHARS, readSettleBody, type FieldSettleBody } from "./settle";

/** Why a match that isn't stored isn't. `final`: it was about this very round's match, so no better one is coming. */
const held = (why: string, final = false): Settled & { final: boolean } => ({ stored: false, state: "held", why, final });

/** Stores one settled match, or says why not. Throws only on a database failure, which is worth another try. */
export async function storeLiveMatch(client: Db, body: FieldSettleBody, games: FieldGameLookup = fieldGameFor, now = Date.now(), secret = ""): Promise<Settled & { final?: boolean }> {
  const must = <T>({ data, error }: { data: T; error: unknown }): T => {
    if (error) throw new Error("live settle: the database did not answer", { cause: error });
    return data;
  };
  const room = must(await readRoom(client, body.room));
  if (!room) return held("no such room");
  const attempt = must(await readLiveAttempt(client, { duel_id: body.room, game_index: body.gi, round_number: body.round }));
  // Told before: a second call for the match that stands, a rematch since or not, is answered as the first was.
  if (attempt && attempt.state !== "open") {
    if (attempt.record_sum !== (body.record === null ? null : await recordSum(body.record))) return held("another result stands");
    // The first call may have stopped between the two.
    if (attempt.state === "stored") await noShowsLeft(client, body, (body.noShow ?? []).map((seat) => body.slots[seat]!), now);
    return stands(attempt);
  }
  if (gameIndexOf(room) !== body.gi || !acceptsAnswers(room, body.round)) return held("the round is over");
  const pub = room.puzzles_public[body.round - 1];
  if (!pub) return held("no such round");
  const puzzle = mergePuzzle(pub, must(await readPrivatePuzzles(client, room.id))[body.round - 1]);
  const stamp = liveFieldOf(puzzle);
  if (!stamp || stamp.id !== body.game || stamp.rev !== body.rev) return held("not that live game's round");
  const game = games(stamp.id, stamp.rev);
  if (!game || game.seats !== body.slots.length) return held("not a live game here");
  const { seed } = puzzle as { seed?: number };
  if (seed !== body.seed || body.setup.level !== puzzleLevel(puzzle) || body.setup.rules !== stamp.rules) return held("another deal");
  const players = must(await readPlayers(client, room.id)) ?? [];
  const { record, setup, slots } = body;
  // The seats, their order and the terms are the ones fixed when the round opened.
  const said = { kind: "field", game: stamp.id, rev: stamp.rev, seed, slots, ranked: body.ranked, setup } as const;
  if (attempt ? !sameTerms(attempt.manifest, said) : slots.some((slot) => !players.some((p) => p.player_slot === slot))) return held(attempt ? "other terms than the round's" : "a player who isn't in the room");
  const start = Date.parse(room.phase_started_at ?? "") || now;
  const terms = termsFor(attempt, { ...body, manifest: { ...said, dark: false, t0: start }, start, deadlines: attemptDeadlines(puzzle, start) });
  if (record === null) return decide(client, terms, null, [], body.why ?? "somebody never came", now);

  const { result, state, logs, revealed, flagged, reason } = replayFieldRecord(game, seed, setup, record);
  if (flagged) return held(`the record does not replay: ${reason ?? "changed"}`, true);
  if (revealed.length && !new SecretDraw(secret, body).drew(revealed)) return held("other secrets than the key draws", true);
  // A no-show lost before the first tick, and nobody else went.
  const noShow = body.noShow ?? [];
  if (noShow.length && (!body.ranked || !setup.rules || result.endTick !== 0 || result.left.join() !== noShow.join())) return held("a no-show who came", true);
  const none = fieldNoResult(game, setup, body.ranked, state, result, logs, noShow);
  if (none) return held(`a result for a match without one: ${none}`, true);
  const scores = liveScores(game, result);
  const graded = slots.map((_, seat) => liveGraded(stamp, setup, slots, record, result, seat, scores[seat]!));
  const out = await decide(client, terms, record, graded.map((g, seat) => ({ player_slot: slots[seat]!, ...resultColumns(g) })), null, now);
  if (out.stored && !out.again)
    recordEvents(
      graded.map((g, seat) => ({
        event: "game_finished" as const,
        playerId: players.find((p) => p.player_slot === slots[seat])?.user_id ?? null,
        game: puzzle.type,
        mode: "room" as const,
        score: g.score,
        completed: g.isCorrect,
        durationMs: Math.round((result.endTick * 1000) / 60),
        roomId: room.id,
        props: { round: body.round, level: puzzleLevel(puzzle), live: `${stamp.id}@${stamp.rev}`, ...(body.late ? { late: body.late[seat] ?? 0 } : {}) },
      })),
    );
  if (out.stored) await noShowsLeft(client, body, noShow.map((seat) => slots[seat]!), now);
  return out;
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
    return await settledAnswer(client ?? (await adminDb()), body, secret, (db) => storeLiveMatch(db, body, games, Date.now(), secret));
  } catch (error) {
    console.error("[live] settle failed", error);
    return answer(500, { stored: false, why: "try again" });
  }
}
