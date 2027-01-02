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
import { adminDb, type Db } from "@/lib/data/db.server";
import { recordEvents } from "@/lib/data/events.server";
import { readLiveAttempt } from "@/lib/data/live.server";
import { readPlayers } from "@/lib/data/players.server";
import { readPrivatePuzzles, readRoom } from "@/lib/data/rooms.server";
import { acceptsAnswers } from "@/lib/duel/answerWindow";
import { gameIndexOf } from "@/lib/duel/betaRecord.server";
import { puzzleTimeLimitMs } from "@/lib/duel/catalogue";
import type { Graded } from "@/lib/duel/resultShape";
import { mergePuzzle } from "@/lib/duel/secrets";
import { puzzleLevel } from "@/lib/levels/levels";
import { resultColumns } from "@/lib/round/result";
import { decide, noShowsLeft, sameTerms, settledAnswer, stands, termsFor, type Settled } from "../attempt/attempt.server";
import { attemptDeadlines, type CrowdManifest } from "../attempt/round";
import { SecretDraw } from "../match/draw";
import { recordSum } from "../match/receipt";
import { bodySigned, LIVE_SIGNATURE_HEADER } from "../match/sign";
import { liveRulesOf } from "../match/rules";
import { crowdNoResult, replayCrowdRecord } from "./game";
import { crowdAppGameFor, type CrowdAppLookup } from "./games.server";
import { crowdFieldOf, ownPuzzle } from "./round";
import { scoresInOrder } from "./scores";
import { CROWD_SETTLE_FRESH_MS, CROWD_SETTLE_MAX_CHARS, readCrowdSettleBody, type CrowdSettleBody } from "./settle";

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

const held = (why: string, final = false): Settled & { final: boolean } => ({ stored: false, state: "held", why, final });

/** Stores one finished match, or says why not. Throws only on a database failure, which is worth another try. */
export async function storeCrowdMatch(client: Db, body: CrowdSettleBody, games: CrowdAppLookup = crowdAppGameFor, now = Date.now(), secret = ""): Promise<Settled & { final?: boolean }> {
  const must = <T>({ data, error }: { data: T; error: unknown }): T => {
    if (error) throw new Error("crowd settle: the database did not answer", { cause: error });
    return data;
  };
  const room = must(await readRoom(client, body.room));
  if (!room) return held("no such room");
  const attempt = must(await readLiveAttempt(client, { duel_id: body.room, game_index: body.gi, round_number: body.round }));
  if (attempt && attempt.state !== "open") {
    if (attempt.record_sum !== (body.record === null ? null : await recordSum(body.record))) return held("another result stands");
    // The first call may have stopped between the two.
    if (attempt.state === "stored") await noShowsLeft(client, body, (body.noShow ?? []).map((seat) => seat + 1), now);
    return stands(attempt);
  }
  if (gameIndexOf(room) !== body.gi || !acceptsAnswers(room, body.round)) return held("the round is over");
  const pub = room.puzzles_public[body.round - 1];
  if (!pub) return held("no such round");
  const puzzle = mergePuzzle(pub, must(await readPrivatePuzzles(client, room.id))[body.round - 1]);
  const stamp = crowdFieldOf(puzzle);
  if (!stamp || stamp.id !== body.game || stamp.rev !== body.rev) return held("not that live game's round");
  const app = games(stamp.id, stamp.rev);
  const dealt = app?.deal(puzzle);
  if (!app || !dealt) return held("not a live game here");
  const setup = { level: puzzleLevel(puzzle), deal: dealt.deal, ...liveRulesOf(stamp) };
  if (dealt.seed !== body.seed || body.setup.level !== setup.level || body.setup.deal.join() !== setup.deal.join() || body.setup.rules !== setup.rules) return held("another deal");
  const players = must(await readPlayers(client, room.id)) ?? [];
  const start = Date.parse(room.phase_started_at ?? "") || now;
  const said = { kind: "crowd", game: stamp.id, rev: stamp.rev, seed: dealt.seed, setup } as const;
  if (attempt && !sameTerms(attempt.manifest, said)) return held("other terms than the round's");
  const terms = termsFor(attempt, { ...body, manifest: { ...said, slots: players.map((p) => p.player_slot).sort((a, b) => a - b), ranked: false, dark: false, t0: start }, start, deadlines: attemptDeadlines(puzzle, start) });

  if (body.record === null) return decide(client, terms, null, [], body.why ?? "nobody came to play against", now);
  const replay = replayCrowdRecord(app.game, dealt.seed, setup, body.record);
  if (replay.flagged) return held(`the record does not replay: ${replay.reason ?? "changed"}`, true);
  if (replay.revealed.length && !new SecretDraw(secret, body).drew(replay.revealed)) return held("other secrets than the key draws", true);
  // Only those the round was opened for: anybody else in it is a fault to look at, never dropped in silence.
  const { slots } = terms.manifest as CrowdManifest;
  if (replay.result.seats.some((seat) => !slots.includes(seat + 1))) return held("a runner who isn't in the round", true);
  const noShow = body.noShow ?? [];
  const { rated = false } = terms.manifest as CrowdManifest;
  if (noShow.length && (!rated || !setup.rules || noShow.some((seat) => !slots.includes(seat + 1) || replay.result.seats.includes(seat)))) return held("a no-show who came", true);
  const none = crowdNoResult(app.game, setup, rated, replay.state, replay.record.stopped, replay.result, replay.record.moves, replay.record.logs);
  if (none) return held(`a result for a match without one: ${none}`, true);
  // Everybody who ran is graded and has their place, so the scores handed out in finishing order are the race's own whoever
  // has left the room since. A player who has gone from it altogether has no row to add; the others keep theirs.
  const ran = replay.result.seats.map((seat) => ({ player: players.find((p) => p.player_slot === seat + 1), seat, g: app.grade(puzzle, replay, seat) }));
  if (!ran.some(({ player }) => player)) return held("nobody in it is in the room", true);
  // The time left on the round's clock, which also holds the wait for everybody: so the time used reads as the game's own.
  const waitMs = puzzleTimeLimitMs(puzzle) - puzzleTimeLimitMs(ownPuzzle(puzzle));
  const scores = scoresInOrder(ran.map(({ g }) => g.score), ran.map(({ seat }) => replay.result.places[seat]!));
  const graded = ran.flatMap(({ player, seat, g }, i) => (player ? [{ player, seat, own: g.score, g: inOrder({ ...g, storedMs: g.storedMs + waitMs }, scores[i]!) }] : []));
  const crowdOf = (seat: number, own: number): CrowdExtra => ({ ...{ id: stamp.id, rev: stamp.rev }, own, place: replay.result.places[seat]!, points: replay.result.points[seat]!, seats: replay.result.seats.length, endTick: replay.result.endTick });
  const rows = graded.map(({ g, seat, own }) => ({ player_slot: seat + 1, ...resultColumns(g), extra: { ...((g.extra ?? {}) as object), crowd: crowdOf(seat, own) } as unknown as Graded["extra"] }));
  const out = await decide(client, terms, body.record, rows, null, now);
  if (out.stored && !out.again)
    recordEvents(
      graded.map(({ player, seat, g }) => ({
        event: "game_finished" as const, playerId: player.user_id, game: puzzle.type, mode: "room" as const, score: g.score, completed: g.isCorrect,
        durationMs: Math.round((replay.result.endTick * 1000) / 60), roomId: room.id, props: { round: body.round, level: setup.level, live: `${stamp.id}@${stamp.rev}`, ...(body.late ? { late: body.late[seat] ?? 0 } : {}) },
      })),
    );
  if (out.stored) await noShowsLeft(client, body, noShow.map((seat) => seat + 1), now);
  return out;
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
    return await settledAnswer(client ?? (await adminDb()), body, secret, (db) => storeCrowdMatch(db, body, games, Date.now(), secret));
  } catch (error) {
    console.error("[crowd] settle failed", error);
    return answer(500, { stored: false, why: "try again" });
  }
}
