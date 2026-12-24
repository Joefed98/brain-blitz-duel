/**
 * reliability-async-check (server reliability, 24 Dec 2026; docs/audit-dec24/server-and-data.md findings 3, 4 and 5):
 * the Daily, friend challenges and Score Attack when the database fails. The real server code on a local PostgreSQL 16
 * with every migration applied; chosen requests answer supabase-js's usual `{ data: null, error }` and nothing throws
 * (scripts/fixtures/dbFaults.ts). No browser.
 *
 * What it proves:
 * - an answer whose write failed is an error, never "already submitted"; the round stays open and the same answer sent
 *   again is stored and scored; an answer that was stored but whose reply was lost is acknowledged once, as stored;
 * - nothing is graded without the round's private half;
 * - a finished attempt whose board line failed to store is on the board for its own player and for everyone else, with
 *   the totals its stored rounds give and the time its last round was answered; the stored rounds are never touched;
 * - a Daily, Score Attack or archive room stored without its private half starts no attempt and no clock; it is finished
 *   on the next call, on the same rounds, by one of any number of callers at once; one somebody has started from another
 *   deal is refused, never given answers that don't match it;
 * - a challenge whose copied results stopped part way is finished by the next ask, and a failed read makes none.
 *
 *   bun scripts/reliability-async-check.ts
 */
import { clearFaults, fault } from "./fixtures/dbFaults";
import { runReliability, uid } from "./fixtures/reliabilityHarness";
import type { AsyncRoomRow } from "../src/lib/duel/asyncRoom.server";

await runReliability("reliability-async-check", "an async answer, a finished attempt and a dealt room are stored whole or answered as an error, whatever the database refuses.", async ({ check, section, q, throws }) => {
  const rooms = await import("../src/lib/duel/asyncRoom.server");
  const daily = await import("../src/lib/duel/daily.server");
  const challenges = await import("../src/lib/duel/challenge.server");
  const { dailyRoomKey, ukDayKey } = await import("../src/lib/duel/daily");
  const { dealRounds } = await import("../src/lib/round/deal.server");
  const { adminDb } = await import("../src/lib/data/db.server");
  const client = await adminDb();

  const USERS = Array.from({ length: 40 }, (_, i) => uid(i + 1));
  q(`INSERT INTO auth.users (id) VALUES ${USERS.map((u) => `('${u}')`).join(", ")}`);
  q(`SET session_replication_role = replica; INSERT INTO public.profiles (user_id, username, username_key, colour, date_of_birth, player_number) VALUES
    ${USERS.map((u, i) => `('${u}', 'Async${i}', 'async${i}', ${i % 32}, DATE '1990-01-01', ${i + 40})`).join(", ")}`);
  let nextUser = 0;
  const fresh = () => USERS[nextUser++]!;
  const who = (name: string) => ({ name, colour: null, icon: null });

  const NOW = Date.now();
  let made = 0;
  /** A room of `rounds` quick-to-deal puzzles, open for an hour. */
  const room = async (rounds = 2): Promise<AsyncRoomRow> => {
    made += 1;
    const types = (["target", "flow", "tubes"] as const).slice(0, rounds);
    return rooms.createAsyncRoom(client, {
      kind: "challenge", key: `rely:${made}`, day: null, seed: made, puzzles: dealRounds([...types], { seed: made }),
      opensAt: NOW - 60_000, closesAt: NOW + 86_400_000, createdBy: null,
    });
  };
  const attempt = async (r: AsyncRoomRow, user: string, name: string) => {
    const s = await rooms.startAttempt(client, r, user, who(name), NOW);
    if (!s.ok) throw new Error(s.message);
    return s.attempt;
  };
  /** Starts a round 10 s ago, so any answer now is in time. */
  const start = async (r: AsyncRoomRow, user: string, round: number) => {
    const a = (await rooms.attemptFor(client, r.id, user))!;
    const s = await rooms.startAsyncRound(client, r, a, round, NOW - 10_000);
    if (!s.ok) throw new Error(s.message);
  };
  const send = async (r: AsyncRoomRow, user: string, round: number, nowMs = NOW) =>
    rooms.submitAsyncAnswer(client, r, (await rooms.attemptFor(client, r.id, user))!, { round, answer: "", msRemaining: 20_000 }, nowMs);
  const play = async (r: AsyncRoomRow, user: string, round: number, nowMs = NOW) => {
    await start(r, user, round);
    return send(r, user, round, nowMs);
  };
  const line = (r: { id: string }, user: string) =>
    q(`SELECT rounds_done || ',' || (finished_at IS NOT NULL)::text FROM public.async_attempts WHERE room_id = '${r.id}' AND user_id = '${user}'`);
  const stored = (r: { id: string }, user: string) =>
    q(`SELECT coalesce(string_agg(round_number || ':' || answered || ':' || missed || ':' || score || ':' || coalesce(answer, '-') || ':' || coalesce(answered_at::text, '-'), ' ' ORDER BY round_number), '') FROM public.async_results WHERE room_id = '${r.id}' AND user_id = '${user}'`);

  /* ---------------------------------------------------------------- finding 3 */

  await section("an answer whose write was refused", async () => {
    const r = await room(2);
    const u = fresh();
    await attempt(r, u, "Refused");
    await start(r, u, 1);
    const before = stored(r, u);
    const f = fault({ on: "async_results", method: "PATCH" });
    check(await throws(() => send(r, u, 1)), "answer refused: the send is an error the phone tries again, never 'already submitted'");
    check(f.hits > 0 && stored(r, u) === before && line(r, u) === "0,false", "answer refused: the round is still open and nothing else is written");
    clearFaults();
    const again = await send(r, u, 1);
    check(again.ok && !again.alreadySubmitted && typeof again.score === "number", "answer refused: the same answer sent again is stored and scored");
    check(line(r, u) === "1,false" && stored(r, u).startsWith("1:true:false"), "answer refused: and counted");
  });

  await section("an answer whose reply was lost", async () => {
    const r = await room(1);
    const u = fresh();
    await attempt(r, u, "Lost");
    await start(r, u, 1);
    fault({ on: "async_results", method: "PATCH", mode: "lost" });
    check(await throws(() => send(r, u, 1)), "reply lost: the send is an error");
    clearFaults();
    const kept = stored(r, u);
    check(kept.startsWith("1:true:false") && line(r, u) === "0,false", "reply lost: the answer was stored, its board line not yet");
    const again = await send(r, u, 1);
    check(again.ok && again.alreadySubmitted === true && stored(r, u) === kept, "reply lost: sent again, it is acknowledged and not stored twice");
    check(line(r, u) === "1,true", "reply lost: and the attempt is finished");
  });

  await section("grading without the private half", async () => {
    const r = await room(1);
    const u = fresh();
    await attempt(r, u, "NoHalf");
    await start(r, u, 1);
    const f = fault({ on: "async_room_secrets", method: "GET" });
    check((await throws(() => send(r, u, 1))) && f.hits > 0, "private half unreadable: the answer is not graded without it");
    check(stored(r, u).startsWith("1:false:false"), "private half unreadable: the round stays open");
    clearFaults();
    check((await send(r, u, 1)).ok, "private half back: the answer is graded");
  });

  await section("closing a missed round", async () => {
    const r = await room(1);
    const u = fresh();
    await attempt(r, u, "Missed");
    await start(r, u, 1);
    const late = NOW + 3_600_000;
    fault({ on: "async_results", method: "PATCH" });
    const a = (await rooms.attemptFor(client, r.id, u))!;
    check(await throws(() => rooms.attemptView(client, r, a, late)), "a missed round that couldn't be closed is an error, not an open round");
    clearFaults();
    const v = await rooms.attemptView(client, r, a, late);
    check(v.view.finished && v.view.rounds[0]!.missed && line(r, u) === "1,true", "and closes on the next look");
  });

  /* ---------------------------------------------------------------- finding 4 */

  for (const mode of ["refused", "lost"] as const)
    await section(`a board line ${mode}`, async () => {
      const r = await room(2);
      const [me, friend] = [fresh(), fresh()];
      await attempt(r, me, "Me");
      await attempt(r, friend, "Friend");
      await play(r, me, 1, NOW - 2_000);
      await start(r, me, 2);
      const answeredAt = NOW - 1_000;
      fault({ on: "async_attempts", method: "PATCH", mode });
      check(await throws(() => send(r, me, 2, answeredAt)), `board line ${mode}: the send is an error, not a finish`);
      clearFaults();
      const rows = stored(r, me);
      check(rows.includes("2:true:false"), `board line ${mode}: the answer itself is stored`);
      if (mode === "refused") check(line(r, me) === "1,false", "board line refused: the line is behind");
      // Somebody else looks first.
      const board = await rooms.boardAttemptsIn(client, r);
      const mine = board.find((x) => x.user_id === me)!;
      check(!!mine.finished_at && mine.rounds_done === 2 && Date.parse(mine.finished_at) === answeredAt, `board line ${mode}: anyone's look at the board finds the attempt finished, when its last answer arrived`);
      check(q(`SELECT (total_score = (SELECT sum(score) FROM public.async_results x WHERE x.attempt_id = a.id))::text FROM public.async_attempts a WHERE room_id = '${r.id}' AND user_id = '${me}'`) === "true", `board line ${mode}: with the total its stored rounds give`);
      check(stored(r, me) === rows && line(r, friend) === "0,false", `board line ${mode}: no stored round changes, nor anyone else's line`);
      const again = await send(r, me, 2);
      check(again.ok && again.alreadySubmitted === true && line(r, me) === "2,true", `board line ${mode}: the player's own retry is answered as stored`);
      check(q(`SELECT count(*) FROM public.async_events WHERE room_id = '${r.id}' AND user_id = '${me}' AND event = 'attempt_finished'`) === (mode === "refused" ? "1" : "0"), `board line ${mode}: the finish is recorded at most once`);
    });

  await section("the board line matches one that never failed", async () => {
    const r = await room(2);
    const [a, b] = [fresh(), fresh()];
    for (const u of [a, b]) await attempt(r, u, "Twin");
    for (const u of [a, b]) await play(r, u, 1);
    await play(r, a, 2);
    await start(r, b, 2);
    fault({ on: "async_attempts", method: "PATCH" });
    await throws(() => send(r, b, 2));
    clearFaults();
    await rooms.attemptView(client, r, (await rooms.attemptFor(client, r.id, b))!, NOW + 5_000);
    check(q(`SELECT count(DISTINCT (rounds_done, total_score, tie_ms, round_scores, finished_at)) FROM public.async_attempts WHERE room_id = '${r.id}'`) === "1", "a line brought up to date is the line a clean finish stores, tie-break and time included");
  });

  await section("many looks at once", async () => {
    const r = await room(1);
    const u = fresh();
    await attempt(r, u, "Many");
    await start(r, u, 1);
    fault({ on: "async_attempts", method: "PATCH" });
    await throws(() => send(r, u, 1));
    clearFaults();
    const boards = await Promise.all([1, 2, 3, 4, 5].map(() => rooms.boardAttemptsIn(client, r)));
    check(boards.every((b) => b[0]!.finished_at !== null && b[0]!.rounds_done === 1), "five looks at once all see it finished");
    check(q(`SELECT count(*) FROM public.async_events WHERE room_id = '${r.id}' AND event = 'attempt_finished'`) === "1", "and it finishes once");
    fault({ on: "rpc/async_attempts_behind" });
    await attempt(r, fresh(), "Open");
    check(await throws(() => rooms.boardAttemptsIn(client, r)), "a board that can't be checked is an error, not a board with someone missing");
  });

  await section("the Daily and challenge boards", async () => {
    const day = ukDayKey(NOW);
    const r = await daily.ensureDailyRoom(client, "puzzle", NOW, null);
    const [me, other] = [fresh(), fresh()];
    await attempt(r, me, "DailyMe");
    await attempt(r, other, "DailyYou");
    for (const u of [me, other]) for (let n = 1; n < r.round_count; n++) await play(r, u, n);
    await play(r, other, r.round_count);
    await start(r, me, r.round_count);
    fault({ on: "async_attempts", method: "PATCH" });
    await throws(() => send(r, me, r.round_count));
    clearFaults();
    const theirs = await daily.dailyBoard(client, "puzzle", day, other, NOW);
    check(theirs.rows.length === 2 || line(r, me) === `${r.round_count},true`, `the Daily: somebody else's look at the board brings the missing finish in (${theirs.rows.length} rows)`);
    const mine = await daily.dailyBoard(client, "puzzle", day, me, NOW);
    check(mine.open && !!mine.me?.finished && mine.me.rank !== null, "the Daily: the player has their place");
  });

  /* ---------------------------------------------------------------- finding 5 */

  const halfMade = (key: string) =>
    q(`SELECT (NOT EXISTS (SELECT 1 FROM public.async_room_secrets s WHERE s.room_id = r.id))::text FROM public.async_rooms r WHERE room_key = '${key}'`);
  for (const kind of ["puzzle", "arcade"] as const)
    await section(`a half-made ${kind} Daily`, async () => {
      const at = NOW + (kind === "puzzle" ? 1 : 2) * 86_400_000;
      const key = dailyRoomKey(kind, ukDayKey(at));
      fault({ on: "async_room_secrets", method: "POST" });
      fault({ on: "rpc/async_room_repair" });
      check(await throws(() => daily.ensureDailyRoom(client, kind, at, null)), `${kind}: a room whose private half couldn't be stored is an error, not a room`);
      check(halfMade(key) === "true", `${kind}: only its public half is there`);
      check(await throws(() => daily.ensureDailyRoom(client, kind, at, null)), `${kind}: still an error while the database refuses it`);
      clearFaults();
      const found = (await rooms.roomByKey(client, key))!;
      const early = fresh();
      const s = await rooms.startAttempt(client, found, early, who("Early"), at);
      if (s.ok) check(await throws(() => rooms.startAsyncRound(client, found, s.attempt, 1, at)), `${kind}: no round's clock starts on it`);
      check(q(`SELECT count(*) FROM public.async_results WHERE room_id = '${found.id}'`) === "0", `${kind}: and none is stored`);
      q(`DELETE FROM public.async_attempts WHERE room_id = '${found.id}'`);
      const opened = fresh();
      await rooms.startAttempt(client, found, opened, who("Opened"), at);
      const all = await Promise.all([1, 2, 3, 4].map(() => daily.ensureDailyRoom(client, kind, at, null)));
      check(new Set(all.map((x) => JSON.stringify(x.puzzles_public))).size === 1 && all.every((x) => x.id === found.id), `${kind}: four callers at once get one room, the same rounds`);
      check(halfMade(key) === "false", `${kind}: and it is whole`);
      // Someone who opened the unfinished room, holding a copy of its first rounds, plays the room as it is stored.
      const stored = (await rooms.roomByKey(client, key))!.puzzles_public[0];
      const theirs = await rooms.startAsyncRound(client, found, (await rooms.attemptFor(client, found.id, opened))!, 1, at);
      check(theirs.ok && JSON.stringify(theirs.puzzle) === JSON.stringify(stored), `${kind}: a player with an older copy of it is sent the stored round`);
      const r = all[0]!;
      const u = fresh();
      await rooms.startAttempt(client, r, u, who("After"), at);
      const a = (await rooms.attemptFor(client, r.id, u))!;
      const started = await rooms.startAsyncRound(client, r, a, 1, at);
      const sent = await rooms.submitAsyncAnswer(client, r, a, { round: 1, answer: "", msRemaining: 0 }, at + 5_000);
      check(started.ok && sent.ok && !sent.alreadySubmitted, `${kind}: its rounds start and grade`);
    });

  await section("a half-made room somebody has started", async () => {
    const same = await room(2);
    const priv = q(`SELECT puzzles_private::text FROM public.async_room_secrets WHERE room_id = '${same.id}'`);
    const starter = fresh();
    await attempt(same, starter, "Started");
    await rooms.startAsyncRound(client, same, (await rooms.attemptFor(client, same.id, starter))!, 1, NOW);
    q(`DELETE FROM public.async_room_secrets WHERE room_id = '${same.id}'`);
    const seed = Number(same.seed);
    const fixed = await rooms.completeAsyncRoom(client, same, async () => dealRounds(["target", "flow"], { seed }));
    check(fixed.id === same.id && q(`SELECT puzzles_private::text FROM public.async_room_secrets WHERE room_id = '${same.id}'`) === priv, "the same deal gives back exactly the private half it lost");
    q(`DELETE FROM public.async_room_secrets WHERE room_id = '${same.id}'`);
    const pub = q(`SELECT md5(puzzles_public::text) FROM public.async_rooms WHERE id = '${same.id}'`);
    check(await throws(() => rooms.completeAsyncRoom(client, same, async () => dealRounds(["target", "flow"], { seed: seed + 1000 }))), "another deal's answers are refused for a room somebody has started");
    check(q(`SELECT md5(puzzles_public::text) FROM public.async_rooms WHERE id = '${same.id}'`) === pub && q(`SELECT count(*) FROM public.async_room_secrets WHERE room_id = '${same.id}'`) === "0", "and nothing stored changes");
    const empty = await room(2);
    await attempt(empty, fresh(), "Opened only");
    q(`DELETE FROM public.async_room_secrets WHERE room_id = '${empty.id}'`);
    const redealt = await rooms.completeAsyncRoom(client, empty, async () => dealRounds(["target", "flow"], { seed: seed + 2000 }));
    check(JSON.stringify(redealt.puzzles_public) !== JSON.stringify(empty.puzzles_public) && halfMade(empty.room_key) === "false", "a room where nobody has started a round takes the whole of the new deal, both halves");
    const late = await rooms.completeAsyncRoom(client, empty, async () => { throw new Error("a whole room is never dealt again"); });
    check(JSON.stringify(late.puzzles_public) === JSON.stringify(redealt.puzzles_public), "a caller that read it before it was finished gets it as finished");
    const whole = q(`SELECT md5(r.puzzles_public::text || s.puzzles_private::text) FROM public.async_rooms r JOIN public.async_room_secrets s ON s.room_id = r.id WHERE r.id = '${empty.id}'`);
    await rooms.completeAsyncRoom(client, redealt, async () => { throw new Error("a whole room is never dealt again"); });
    check(q(`SELECT md5(r.puzzles_public::text || s.puzzles_private::text) FROM public.async_rooms r JOIN public.async_room_secrets s ON s.room_id = r.id WHERE r.id = '${empty.id}'`) === whole, "a whole room is left alone");
    fault({ on: "async_room_secrets", method: "GET" });
    check(await throws(() => rooms.completeAsyncRoom(client, redealt, async () => dealRounds(["target", "flow"], { seed: 1 }))), "a room whose private half can't be looked for is an error, never dealt again");
  });

  await section("two callers making one room", async () => {
    const { withSeededRandom } = await import("../src/lib/duel/random");
    const input = { kind: "daily_puzzle", key: "race:one", day: null, seed: 5, opensAt: NOW - 1, closesAt: NOW + 86_400_000, createdBy: null };
    const deal = (seed: number) => withSeededRandom(seed, () => dealRounds(["target", "flow"], { seed }));
    // The winner's private half never arrives: the loser is never given the room.
    fault({ on: "async_room_secrets", method: "POST" });
    const both = await Promise.allSettled([1, 2].map((n) => rooms.createAsyncRoom(client, { ...input, puzzles: deal(n) })));
    clearFaults();
    check(both.every((r) => r.status === "rejected") && halfMade(input.key) === "true", "neither is answered with a room that has no private half");
    const three = await Promise.all([3, 4, 5].map((n) => rooms.createAsyncRoom(client, { ...input, key: "race:two", puzzles: deal(n) })));
    check(new Set(three.map((r) => r.id)).size === 1 && halfMade("race:two") === "false", "and callers that race get the one room, whole");
  });

  await section("only the server may repair", async () => {
    check(q(`SELECT bool_or(has_function_privilege(r, f, 'EXECUTE'))::text FROM unnest(ARRAY['anon','authenticated']) r, unnest(ARRAY['public.async_room_repair(uuid,jsonb,jsonb,jsonb)','public.async_attempts_behind(uuid)','public.mm_claim_settle(uuid,timestamptz,integer)']) f`) === "false", "phones can't call the repair functions");
  });

  /* ------------------------------------------------------------- neighbours: challenges from stored results */

  await section("a challenge from a finished room", async () => {
    const [a, b] = [fresh(), fresh()];
    const duel = crypto.randomUUID();
    const puzzles = dealRounds(["target", "flow"], { seed: 77 });
    const { splitPuzzle } = await import("../src/lib/duel/secrets");
    const split = puzzles.map(splitPuzzle);
    const lit = (v: unknown) => `'${JSON.stringify(v).replace(/'/g, "''")}'::jsonb`;
    q(`SET session_replication_role = replica;
       INSERT INTO public.duels (id, room_code, status, phase, round_count, current_round, round_order, puzzles_public)
       VALUES ('${duel}', 'RELY77', 'finished', 'finished', 2, 2, ${lit(["target", "flow"])}, ${lit(split.map((s) => s.pub))});
       INSERT INTO public.duel_secrets (duel_id, puzzles_private) VALUES ('${duel}', ${lit(split.map((s) => s.priv))});
       INSERT INTO public.duel_players (duel_id, user_id, player_slot, display_name) VALUES ('${duel}', '${a}', 1, 'Ann'), ('${duel}', '${b}', 2, 'Bob');
       INSERT INTO public.round_results (duel_id, player_slot, round_number, score, ms_remaining, is_correct, answer) VALUES
         ('${duel}', 1, 1, 170, 9000, true, 'x'), ('${duel}', 1, 2, 160, 9000, true, 'x'), ('${duel}', 2, 1, 60, 0, false, 'x'), ('${duel}', 2, 2, 50, 0, false, 'x');`);
    const count = () => q(`SELECT count(*) FROM public.challenges WHERE source_duel_id = '${duel}'`);
    for (const [on, method] of [["duels", "GET"], ["duel_players", "GET"], ["duel_secrets", "GET"], ["round_results", "GET"], ["challenges", "GET"]] as const) {
      const f = fault({ on, method });
      check((await throws(() => challenges.createChallengeFromRoom(client, a, duel, NOW))) && f.hits > 0 && count() === "0", `${on} unreadable: no challenge is made from the room`);
      clearFaults();
    }
    // The second player's copied rounds fail: the challenge is made, one player short.
    fault({ on: "async_results", method: "POST", after: 1 });
    check(await throws(() => challenges.createChallengeFromRoom(client, a, duel, NOW)), "a copy that stopped part way is an error");
    clearFaults();
    const again = await challenges.createChallengeFromRoom(client, a, duel, NOW + 1_000);
    const id = again.ok ? again.roomId : "";
    const copied = () => q(`SELECT string_agg(display_name || ':' || total_score || ':' || rounds_done || ':' || (finished_at IS NOT NULL), ' ' ORDER BY display_name) FROM public.async_attempts WHERE room_id = '${id}'`);
    check(again.ok && count() === "1" && copied() === "Ann:330:2:true Bob:110:2:true", `the next ask finishes the same challenge, both players' stored results in it (${copied()})`);
    const third = await challenges.createChallengeFromRoom(client, b, duel, NOW + 2_000);
    check(third.ok && !third.created && copied() === "Ann:330:2:true Bob:110:2:true" && q(`SELECT count(*) FROM public.async_results WHERE room_id = '${id}'`) === "4", "and a later one changes nothing");
  });

  await section("challenge lookups", async () => {
    const code = q(`SELECT code FROM public.challenges LIMIT 1`);
    fault({ on: "challenges", method: "GET" });
    check(await throws(() => challenges.challengeInfo(client, code, null, NOW)), "a challenge that couldn't be read is an error, not 'no longer exists'");
    check(await throws(() => challenges.myChallenges(client, USERS[0]!, [], NOW)), "nor an empty list");
    clearFaults();
    const u = fresh();
    const r = await room(1);
    await attempt(r, u, "Board");
    await play(r, u, 1);
    const a = (await rooms.attemptFor(client, r.id, u))!;
    for (const on of ["async_results", "async_room_secrets"]) {
      fault({ on, method: "GET" });
      check(await throws(() => challenges.challengeRoundBoard(client, r, a, 1, NOW)), `${on} unreadable: the round's board is an error, not a board without results or its solution lock`);
      clearFaults();
    }
  });
});
