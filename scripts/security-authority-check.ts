/**
 * The server decides (security fixes, 26 Dec 2026; audit finding 7). Crafted calls a modified phone could make, on a
 * throwaway PostgreSQL with the real handlers and made-up players and deals:
 *  1. A player who left a running game can't put themselves back, hurry it, or read the rounds played without them.
 *  2. Word Thief's best words are held until the caller's own answer is in, or no answer is taken any more.
 *  3. A live check answers only what the round allows (tries, keys, the bomb's one mistake), however many lists are
 *     sent, and the grade reads what was really asked: a clean list sent afterwards changes nothing.
 *  4. A practice run with no server time behind it never counts on King of the Hill.
 *  5. Only a seated player's Leave touches a match, and a ban holds for a rated rematch.
 * An honest player's round is played beside each: same answers, same score.
 *
 * Run: bun scripts/security-authority-check.ts
 */

import { existsSync, readFileSync } from "node:fs";

import type { PuzzleData } from "../src/lib/duel/types";
import { lobby, phaseOf, roomCheck, uid, withRoomHarness } from "./room-checks-lib";

const t = roomCheck("security-authority-check", "left players stay out, live checks give away no more than the round does, and only the server's own clock and seats count.");
const { check, section, finish } = t;

const [HOST, GUEST, LEFT, OUT, R1, R2] = [1, 2, 3, 4, 5, 6].map(uid) as [string, string, string, string, string, string];

type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any

await withRoomHarness(t, "security-authority-check", [HOST, GUEST, LEFT, OUT, R1, R2], async (h) => {
  const { q, call, token, duel } = h;
  const { adminDb } = await import("../src/lib/data/db.server");
  const client = await adminDb();
  const { dealOne } = await import("../src/lib/duel/generate.server");
  const { splitPuzzle } = await import("../src/lib/duel/secrets");
  const json = (v: unknown) => `'${JSON.stringify(v).replace(/'/g, "''")}'::jsonb`;

  /** Puts a made-up deal in as the room's current round, the round being played. */
  const play = (roomId: string, puzzle: PuzzleData, startedMsAgo = 0) => {
    const { pub, priv } = splitPuzzle(puzzle);
    const round = Number(q(`SELECT current_round FROM public.duels WHERE id = '${roomId}'`)) - 1;
    q(`UPDATE public.duels SET phase = 'puzzle', phase_started_at = now() - interval '${startedMsAgo} milliseconds', round_started_at = now() - interval '${startedMsAgo} milliseconds', puzzles_public = jsonb_set(puzzles_public, '{${round}}', ${json(pub)}, true) WHERE id = '${roomId}'`);
    q(`UPDATE public.duel_secrets SET puzzles_private = jsonb_set(puzzles_private, '{${round}}', ${json(priv)}, true) WHERE duel_id = '${roomId}'`);
    q(`DELETE FROM public.round_results WHERE duel_id = '${roomId}'`);
  };
  const started = async (guests: string[]) => {
    const room = await lobby(h, HOST, guests);
    const s = (await call(duel.startRoomFn, { roomId: room.roomId }, token(HOST))) as Any;
    if (!s.ok) throw new Error(`start: ${s.message}`);
    q(`UPDATE public.duel_players SET last_seen_at = now() WHERE duel_id = '${room.roomId}'`);
    q(`UPDATE public.duels SET current_round = 1 WHERE id = '${room.roomId}'`);
    return room.roomId;
  };
  const statusOf = (roomId: string, u: string) => q(`SELECT status FROM public.duel_players WHERE duel_id = '${roomId}' AND user_id = '${u}'`);
  const scoreOf = (roomId: string, u: string) =>
    Number(q(`SELECT coalesce(max(r.score), -1) FROM public.round_results r JOIN public.duel_players p ON p.duel_id = r.duel_id AND p.player_slot = r.player_slot WHERE r.duel_id = '${roomId}' AND p.user_id = '${u}'`));
  const thrown = (p: Promise<unknown>) => p.then((r) => r as Any, (e: Error) => ({ ok: false, message: e.message }) as Any);

  /* ------------------------------------------------------------ 1. a player who left */
  await section("a player who left", async () => {
    const roomId = await started([GUEST, LEFT]);
    q(`UPDATE public.duels SET phase = 'puzzle', phase_started_at = now() WHERE id = '${roomId}'`);
    await call(duel.leaveRoomFn, { roomId }, token(LEFT));
    q(`UPDATE public.duels SET phase = 'result', phase_started_at = now() WHERE id = '${roomId}'`);
    await thrown(call(duel.continueFn, { roomId, roundNumber: 1, phase: "result" }, token(LEFT)));
    check(statusOf(roomId, LEFT) === "left", `Continue doesn't put a player who left back in the game (${statusOf(roomId, LEFT)})`);
    const { markContinued, markIntroReady } = await import("../src/lib/data/players.server");
    const seat = q(`SELECT id FROM public.duel_players WHERE duel_id = '${roomId}' AND user_id = '${LEFT}'`);
    q(`UPDATE public.duel_players SET status = 'left', ready_round = 0, intro_ready_round = 0 WHERE id = '${seat}'`);
    await markContinued(client, seat, 99, new Date().toISOString());
    await markIntroReady(client, seat, 9);
    check(statusOf(roomId, LEFT) === "left", "nor do the two writes under Continue and READY, a tap already on its way included");
    const reveal = await thrown(call(duel.revealAnswerFn, { roomId, roundNumber: 1 }, token(LEFT)));
    check(!reveal?.puzzle && !reveal?.results, `a player who left gets no answers of the game that goes on (${JSON.stringify(reveal).slice(0, 90)})`);
    const replay = (await import("../src/lib/replay/replay.functions")) as Any;
    const seen = await thrown(call(replay.roundReplayFn, { roomId, roundNumber: 1 }, token(LEFT)));
    check(seen.ok === false, `nor its replays (${JSON.stringify(seen).slice(0, 90)})`);
    const { roomCardsFor } = await import("../src/lib/identity/roomCards.server");
    check((await roomCardsFor(client, roomId, LEFT, Date.now())) === null, "nor the players' cards");
    const beat = (await call(duel.heartbeatFn, { roomId }, token(LEFT))) as Any;
    check(beat.seen === undefined, "nor who is still here");

    // The others, exactly as before.
    q(`UPDATE public.duel_players SET status = 'inactive', ready_round = 0 WHERE duel_id = '${roomId}' AND user_id = '${GUEST}'`);
    await call(duel.continueFn, { roomId, roundNumber: 1, phase: "result" }, token(GUEST));
    check(statusOf(roomId, GUEST) === "active", "a player who only went quiet still comes back with Continue");
    const mine = await thrown(call(duel.revealAnswerFn, { roomId, roundNumber: 1 }, token(GUEST)));
    check(!!mine && mine.ok !== false, "a player in the room still gets the round's answers");
    // The game over: a player the room timed out opens the results, as before.
    q(`UPDATE public.duels SET status = 'finished', phase = 'winner_reveal' WHERE id = '${roomId}'`);
    const after = await thrown(call(duel.revealAnswerFn, { roomId, roundNumber: 1 }, token(LEFT)));
    check(!!after && after.ok !== false, "once the game is over a player stored as left still opens its answers");
  });

  await section("the host's Next", async () => {
    const roomId = await started([GUEST]);
    q(`UPDATE public.duels SET phase = 'result', phase_started_at = now() WHERE id = '${roomId}'`);
    q(`UPDATE public.duel_players SET status = 'left' WHERE duel_id = '${roomId}' AND user_id = '${HOST}'`);
    await call(duel.advancePhaseFn, { roomId, hostNext: true }, token(HOST));
    check(phaseOf(h, roomId).endsWith(":result"), `a host who left can't cut the others' results short (${phaseOf(h, roomId)})`);
    q(`UPDATE public.duel_players SET status = 'active' WHERE duel_id = '${roomId}' AND user_id = '${HOST}'`);
    const matchId = crypto.randomUUID();
    q(`INSERT INTO public.mm_matches (id, format, choice, kind, status, duel_id) VALUES ('${matchId}', 'bo3', 'mixed', 'live', 'playing', '${roomId}')`);
    await call(duel.advancePhaseFn, { roomId, hostNext: true }, token(HOST));
    check(phaseOf(h, roomId).endsWith(":result"), `nobody is the host of a rated match: slot 1 can't cut its results short (${phaseOf(h, roomId)})`);
    q(`DELETE FROM public.mm_matches WHERE id = '${matchId}'`);
    await call(duel.advancePhaseFn, { roomId, hostNext: true }, token(HOST));
    check(!phaseOf(h, roomId).endsWith(":result"), "an ordinary room's host still moves it on");
  });

  /* ------------------------------------------------------------ 2. Word Thief */
  await section("Word Thief's best words", async () => {
    const thief = dealOne("wordthief", { bankSeed: 11 } as Any) as PuzzleData & { timeLimitMs: number };
    const roomId = await started([GUEST]);
    play(roomId, thief, thief.timeLimitMs + 200);
    const timeUp = await thrown(call(duel.checkMovesFn, { roomId, roundNumber: 1, moves: "" }, token(GUEST)));
    check(!timeUp?.couldHave, "time up but the answer not in: no best words");
    q(`UPDATE public.duels SET phase = 'reveal', phase_started_at = now() WHERE id = '${roomId}'`);
    const early = await thrown(call(duel.checkMovesFn, { roomId, roundNumber: 1, moves: "" }, token(GUEST)));
    check(!early?.couldHave, `the reveal still takes a late answer, so a player who hasn't answered gets no best words (${JSON.stringify(early?.couldHave ?? null)})`);
    const sent = (await call(duel.submitAnswerFn, { roomId, roundNumber: 1, answer: "", msRemaining: 0 }, token(GUEST))) as Any;
    const late = await thrown(call(duel.checkMovesFn, { roomId, roundNumber: 1, moves: "" }, token(GUEST)));
    check(sent.ok === true && Array.isArray(late?.couldHave) && late.couldHave.length > 0, "once their answer is in, the board shows them as before");
    q(`UPDATE public.duels SET phase = 'result', phase_started_at = now() WHERE id = '${roomId}'`);
    const closed = await thrown(call(duel.checkMovesFn, { roomId, roundNumber: 1, moves: "" }, token(HOST)));
    check(Array.isArray(closed?.couldHave), "and once no answer is taken any more, everyone gets them");
  });

  /* ------------------------------------------------------------ 3. live checks */
  await section("Codebreaker", async () => {
    const { encodeCodebreakerLog, eachCodebreakerCode } = await import("../src/lib/duel/codebreaker");
    const deal = dealOne("codebreaker", { bankSeed: 5 } as Any) as Any;
    const codes: number[][] = [];
    eachCodebreakerCode(deal.pegs, deal.colours, deal.repeats, (c) => {
      const same = (x: readonly number[]) => x.join("") === c.join("");
      if (codes.length < deal.tries + 6 && !same(deal.code) && !(deal.probe && same(deal.probe.pegs))) codes.push([...c]);
    });
    const log = (list: number[][]) => encodeCodebreakerLog(list.map((pegs, i) => ({ pegs, t: 1000 * (i + 1) })));
    const roomId = await started([GUEST]);
    play(roomId, deal, 20_000);
    // The honest player: a list that grows, then the crack.
    for (const n of [1, 2]) {
      const view = (await call(duel.checkMovesFn, { roomId, roundNumber: 1, moves: log(codes.slice(0, n)) }, token(HOST))) as Any;
      check(view?.marks?.length === n, `an honest list of ${n} gets its marks`);
    }
    // The probe: every try on its own list.
    let marked = 0;
    for (const c of codes) {
      const view = (await thrown(call(duel.checkMovesFn, { roomId, roundNumber: 1, moves: log([c]) }, token(GUEST)))) as Any;
      if (view?.marks?.length) marked++;
    }
    check(marked <= deal.tries, `a player gets marks for no more tries than the board has (${marked} of ${codes.length} asked, ${deal.tries} rows)`);
    await call(duel.submitAnswerFn, { roomId, roundNumber: 1, answer: log([deal.code]), msRemaining: 60_000 }, token(GUEST));
    await call(duel.submitAnswerFn, { roomId, roundNumber: 1, answer: log([...codes.slice(0, 2), deal.code]), msRemaining: 60_000 }, token(HOST));
    check(scoreOf(roomId, GUEST) < 150, `after using every row, a clean one-try answer is no crack (${scoreOf(roomId, GUEST)})`);
    const { gradeAnswer } = await import("../src/lib/duel/gradeAnswer.server");
    const plain = gradeAnswer(deal, log([...codes.slice(0, 2), deal.code]), deal.timeLimitMs - 20_000);
    check(scoreOf(roomId, HOST) >= 150 && Math.abs(scoreOf(roomId, HOST) - plain.score) <= 1, `the honest crack scores what it always did (${scoreOf(roomId, HOST)}, ${plain.score})`);
    // A page refreshed mid-round starts its list again: the tries already made still count, the rest still work.
    play(roomId, deal, 20_000);
    q(`UPDATE public.duels SET current_round = 1 WHERE id = '${roomId}'`);
    if (existsSync("src/lib/duel/askedMoves.server.ts")) q(`DELETE FROM public.asked_moves`);
    await call(duel.checkMovesFn, { roomId, roundNumber: 1, moves: log(codes.slice(0, 2)) }, token(HOST));
    const again = (await call(duel.checkMovesFn, { roomId, roundNumber: 1, moves: log([codes[2]!, deal.code]) }, token(HOST))) as Any;
    check(again?.cracked === true && again.marks.length === 2, "a page refreshed mid-round goes on with the rows left");
    await call(duel.submitAnswerFn, { roomId, roundNumber: 1, answer: log([codes[2]!, deal.code]), msRemaining: 60_000 }, token(HOST));
    const four = gradeAnswer(deal, log([...codes.slice(0, 3), deal.code]), deal.timeLimitMs - 20_000);
    check(Math.abs(scoreOf(roomId, HOST) - four.score) <= 1, `and is scored on all four tries it made (${scoreOf(roomId, HOST)}, ${four.score})`);
  });

  await section("Safe Cracker's slips", async () => {
    const deal = dealOne("safe", { bankSeed: 7 } as Any) as Any;
    if (!deal.safeRev) return check(false, "Safe Cracker deals slips");
    const { slipsOpened, encodeSlipLog, codesLeft } = await import("../src/lib/duel/logicDec22/safeRules");
    const letters = (deal.slips as unknown[]).map((_, i) => String.fromCharCode(97 + i));
    const roomId = await started([GUEST]);
    play(roomId, deal, 20_000);
    const values = new Set<number>();
    for (const l of letters) {
      const view = (await thrown(call(duel.checkMovesFn, { roomId, roundNumber: 1, moves: l }, token(GUEST)))) as Any;
      (view?.values ?? []).forEach((v: unknown, i: number) => typeof v === "number" && values.add(i));
    }
    const all = (await thrown(call(duel.checkMovesFn, { roomId, roundNumber: 1, moves: letters.join("") }, token(GUEST)))) as Any;
    (all?.values ?? []).forEach((v: unknown, i: number) => typeof v === "number" && values.add(i));
    // Extra keys cost points, never refused: what was opened is what is charged.
    let need: number[] = [];
    const pick = (from: number, so: number[]): boolean => {
      if (codesLeft(deal, so, deal.slipValues, 2) === 1) return (need = so), true;
      if (so.length >= deal.keys) return false;
      for (let i = from; i < letters.length; i++) if (pick(i + 1, [...so, i])) return true;
      return false;
    };
    pick(0, []);
    const clean = encodeSlipLog([...need.map((open) => ({ open })), { code: deal.combination }], deal.combination);
    await call(duel.submitAnswerFn, { roomId, roundNumber: 1, answer: clean, msRemaining: 60_000 }, token(GUEST));
    for (let n = 1; n <= need.length; n++) await call(duel.checkMovesFn, { roomId, roundNumber: 1, moves: need.slice(0, n).map((i) => letters[i]).join("") }, token(HOST));
    await call(duel.submitAnswerFn, { roomId, roundNumber: 1, answer: clean, msRemaining: 60_000 }, token(HOST));
    check(slipsOpened(deal, clean).length === need.length && scoreOf(roomId, HOST) >= 150, `the honest crack scores as before (${scoreOf(roomId, HOST)})`);
    check(values.size === letters.length ? scoreOf(roomId, GUEST) < scoreOf(roomId, HOST) : true, `every slip opened (${values.size} of ${letters.length}) is charged for, whatever list comes last (${scoreOf(roomId, GUEST)} against ${scoreOf(roomId, HOST)})`);
  });

  await section("the bomb's one mistake", async () => {
    // An older Expert deal (bombInstant: rooms dealt before the cards), as a stored round still has it.
    const bomb = { type: "bomb", bombInstant: true, required: "bA,w2,w6", constraints: "first:bA;last:w6" } as Any;
    if (!existsSync("src/lib/duel/askedMoves.server.ts")) return check(false, "a wrong step is remembered");
    const { askMoves, gradedMoves } = await import("../src/lib/duel/askedMoves.server");
    const fine = askMoves(bomb, "", "bA,w2");
    check(fine.log === "" && gradedMoves(bomb, fine.log, "bA,w2,w6") === "bA,w2,w6", "an honest list leaves nothing behind and is graded as sent");
    const boom = askMoves(bomb, "", "w2");
    const probe = askMoves(bomb, boom.log, "bA");
    check(boom.log === "w2" && probe.answer === "w2", "once a wrong step sets it off, every later list gets that answer");
    check(gradedMoves(bomb, boom.log, "bA,w2,w6") === "w2", "and the blast is what is graded, not the clean list sent after it");
  });

  /* ------------------------------------------------------------ 4. practice */
  await section("practice", async () => {
    const practice = (await import("../src/lib/duel/practice.functions")) as Any;
    const { encodeCodebreakerLog, eachCodebreakerCode } = await import("../src/lib/duel/codebreaker");
    const dealt = (await call(practice.practiceGenerateFn, { type: "codebreaker" }, token(GUEST))) as Any;
    const p = dealt.puzzle;
    const codes: number[][] = [];
    eachCodebreakerCode(p.pegs, p.colours, p.repeats, (c) => {
      if (codes.length < p.tries && !(p.probe && p.probe.pegs.join("") === c.join(""))) codes.push([...c]);
    });
    const log = (list: number[][]) => encodeCodebreakerLog(list.map((pegs, i) => ({ pegs, t: 100 * (i + 1) })));
    const lost = (await call(practice.practiceCheckMovesFn, { puzzle: p, sealed: dealt.sealed, moves: log(codes) }, token(GUEST))) as Any;
    if (lost.cracked) return; // One deal in thousands: the made-up list held the code.
    check(Array.isArray(lost.code), "practice still opens the lid once every row is used");
    const graded = (await thrown(call(practice.practiceGradeFn, { puzzle: p, sealed: dealt.sealed, answer: log([lost.code]), msRemaining: 60_000 }, token(GUEST)))) as Any;
    check(!(graded.score >= 150), `and the code it showed is no crack afterwards (${graded.score ?? graded.message})`);
    const fresh = (await call(practice.practiceGenerateFn, { type: "codebreaker" }, token(GUEST))) as Any;
    const one = (await call(practice.practiceCheckMovesFn, { puzzle: fresh.puzzle, sealed: fresh.sealed, moves: log(codes.slice(0, 1)) }, token(GUEST))) as Any;
    check(one?.marks?.length === 1, "a new deal starts with every row");
  });

  await section("King of the Hill", async () => {
    q(`UPDATE auth.users SET is_anonymous = false, email = 'hill@example.test' WHERE id = '${OUT}'`);
    q(`SELECT public.create_profile('${OUT}', 'Hilly', 3::smallint, DATE '1990-01-01', NULL)`);
    const practice = (await import("../src/lib/duel/practice.functions")) as Any;
    const { mergePuzzle } = await import("../src/lib/duel/secrets");
    const type = "sudoku";
    const deal = (await call(practice.practiceGenerateFn, { type, hill: true }, token(OUT))) as Any;
    const { openDeal } = (await import("../src/lib/duel/practiceSeal.server")) as Any;
    const full = mergePuzzle(deal.puzzle, (await openDeal(deal.sealed, deal.puzzle)).priv) as Any;
    const answer = String(full.solution ?? "");
    // A minute after the clock ran out: only the phone says this took a second.
    const realNow = Date.now;
    Date.now = () => realNow() + (full.timeLimitMs ?? 120_000) + 90_000;
    let queued: Any;
    try {
      queued = await thrown(call(practice.practiceGradeQueuedFn, { puzzle: deal.puzzle, sealed: deal.sealed, answer, msRemaining: (full.timeLimitMs ?? 120_000) - 1_000 }, token(OUT)));
    } finally {
      Date.now = realNow;
    }
    check(queued.status === "graded" && q(`SELECT count(*) FROM public.hill_runs WHERE user_id = '${OUT}'`) === "0", `a run the server never timed is graded for the player alone, never on the hill (${JSON.stringify(queued).slice(0, 60)})`);
  });

  /* ------------------------------------------------------------ 4b. Leave in the middle of a round */
  await section("leave during a round", async () => {
    const roomId = await started([GUEST]);
    q(`UPDATE public.duels SET phase = 'puzzle', phase_started_at = now(), round_started_at = now() WHERE id = '${roomId}'`);
    const room = () => q(`SELECT status || ',' || (disbanded_at IS NULL) FROM public.duels WHERE id = '${roomId}'`);
    await call(duel.leaveRoomFn, { roomId, playOn: true }, token(HOST));
    check(statusOf(roomId, HOST) === "left" && room() === "in_progress,true", `a host who leaves during a round is out, and the others play on (${statusOf(roomId, HOST)}, ${room()})`);
    check(scoreOf(roomId, HOST) <= 0, `and has nothing scored for that round (${scoreOf(roomId, HOST)})`);
    await call(duel.leaveRoomFn, { roomId, playOn: true }, token(GUEST));
    check(room().endsWith(",false"), `the last one out closes the room (${room()})`);
  });

  /* ------------------------------------------------------------ 5. rated */
  await section("rated", async () => {
    const rated = await import("../src/lib/rated/rated.server");
    for (const [u, name] of [[R1, "Ratedone"], [R2, "Ratedtwo"]] as const) {
      q(`UPDATE auth.users SET is_anonymous = false, email = '${name}@example.test' WHERE id = '${u}'`);
      q(`SELECT public.create_profile('${u}', '${name}', 3::smallint, DATE '1990-01-01', NULL)`);
    }
    const matchId = crypto.randomUUID();
    const t0 = Date.now() - 300_000;
    await rated.createLiveMatch(client, { matchId, format: "bo3", choice: "mixed", rematchOf: null, players: [R1, R2].map((userId) => ({ userId, format: "bo3" as const, choice: "mixed" as const, rating: 1000, joinedAtMs: t0, placement: true })) } as Any, t0);
    const room = q(`SELECT duel_id FROM public.mm_matches WHERE id = '${matchId}'`);
    q(`UPDATE public.duel_players SET joined_at = now() - interval '5 minutes', last_seen_at = now() - interval '2 minutes' WHERE duel_id = '${room}'`);
    q(`UPDATE public.duels SET current_round = 1, phase = 'puzzle', phase_started_at = now() WHERE id = '${room}'`);
    const ended = () => q(`SELECT coalesce(ended, '-') || status FROM public.mm_matches WHERE id = '${matchId}'`);
    const before = ended();
    await thrown(call(duel.leaveRoomFn, { roomId: room }, token(OUT)));
    await thrown(call(duel.heartbeatFn, { roomId: room }, token(OUT)));
    check(ended() === before, `someone outside the match moves nothing in it (${before} → ${ended()})`);

    // The match over: Leave on its results never closes the room or moves its finish.
    q(`UPDATE public.duels SET status = 'finished', phase = 'finished', phase_started_at = now() - interval '5 seconds' WHERE id = '${room}'`);
    const host = q(`SELECT host_user_id FROM public.duels WHERE id = '${room}'`);
    await call(duel.leaveRoomFn, { roomId: room }, token(host));
    check(q(`SELECT disbanded_at IS NULL FROM public.duels WHERE id = '${room}'`) === "t", "Leave on a finished rated match doesn't close its room");
    q(`UPDATE public.duels SET disbanded_at = NULL WHERE id = '${room}'`);
    q(`UPDATE public.mm_matches SET ended = NULL WHERE id = '${matchId}'`);
    q(`SELECT moderation.ban('${R1}', 7)`);
    // Both ask, as they would: the ban holds when the rematch is made (#999's rule), and closes it for both.
    await rated.requestRematch(client, R1, matchId, Date.now());
    const again = await rated.requestRematch(client, R2, matchId, Date.now());
    check(again.state === "closed" && q(`SELECT count(*) FROM public.mm_matches WHERE rematch_of = '${matchId}'`) === "0", `a banned player gets no rematch, and their opponent isn't left waiting (${again.state})`);
  });

  await section("async rounds", async () => {
    const src = readFileSync("src/lib/duel/asyncRoom.functions.ts", "utf8");
    for (const name of ["asyncCheckWordFn", "asyncCheckMovesFn"]) {
      const body = src.slice(src.indexOf(`export const ${name}`), src.indexOf("});", src.indexOf(".handler", src.indexOf(`export const ${name}`))) + 3);
      check(/ROOM_CHECK_LIMIT/.test(body), `${name} has the room checks' limit`);
    }
  });
});

finish();
