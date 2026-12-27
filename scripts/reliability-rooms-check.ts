/**
 * reliability-rooms-check (server reliability, 24 Dec 2026; docs/audit-dec24/server-and-data.md finding 6 and the same
 * pattern beside it): live rooms, Play again, the friendly best of 3 and tournaments when the database fails. The real
 * server functions on a local PostgreSQL 16 with every migration applied; chosen requests answer supabase-js's usual
 * `{ data: null, error }` and nothing throws (scripts/fixtures/dbFaults.ts). No browser.
 *
 * What it proves:
 * - a best of 3 never records a game, and Play again never clears one, on results that couldn't be read;
 * - Play again's reset and the winner it saves happen together or not at all;
 * - an answer is never graded, and a round never called over, on puzzles that couldn't be read; nobody is marked as gone
 *   quiet, let back in, told a room doesn't exist or moved on because a read or write failed;
 * - an Arena duel is never voided or settled, an event never called off, finished or paired, on a failed read; a match or
 *   an event a failure cut short is finished (and paid, once) by the next tick.
 *
 *   bun scripts/reliability-rooms-check.ts
 */
import { clearFaults, fault } from "./fixtures/dbFaults";
import { runReliability, uid } from "./fixtures/reliabilityHarness";
import { accountToken, callServerFn } from "./server-fn-harness";

await runReliability("reliability-rooms-check", "rooms, Play again, a best of 3 and tournaments stop and can be tried again when the database fails, and never act on an empty answer.", async ({ check, section, q, throws }) => {
  const duel = await import("../src/lib/duel/duel.functions");
  const server = await import("../src/lib/tournaments/tournaments.server");
  const flow = await import("../src/lib/tournaments/eventsFlow.server");
  const data = await import("../src/lib/data/tournaments.server");
  const { setTournamentPlatform } = await import("../src/lib/tournaments/platform.server");
  const { adminDb } = await import("../src/lib/data/db.server");
  const client = await adminDb();
  const ON = { forEveryone: true, kinds: { arena: true, score_attack: true, category_cup: true, championship: true } } as const;

  const USERS = Array.from({ length: 60 }, (_, i) => uid(i + 1));
  q(`INSERT INTO auth.users (id, is_anonymous, email) VALUES ${USERS.map((u, i) => `('${u}', false, 'r${i}@example.test')`).join(", ")}`);
  USERS.forEach((u, i) => q(`SELECT public.create_profile('${u}', 'Room_${String(i).padStart(2, "0")}', ${i % 32}::smallint, DATE '1990-01-01', NULL)`));
  let nextUser = 0;
  const fresh = () => USERS[nextUser++]!;
  const tokens = new Map(USERS.map((u) => [u, accountToken(u)]));
  const call = (fn: unknown, input: unknown, user: string) => callServerFn(fn, input, tokens.get(user)!);
  /** Whether the call was answered as an error the phone tries again (a throw), or not. */
  const refused = (fn: unknown, input: unknown, user: string) => throws(() => call(fn, input, user));
  /** Runs with faults set, then clears them. */
  const during = async <T>(run: () => Promise<T>): Promise<T> => {
    try {
      return await run();
    } finally {
      clearFaults();
    }
  };

  const GAME = `{"type": "gridlock", "tieRev": 1}`;
  let rooms = 0;
  /** A two-player room of three plain games, as the server's tables hold it. */
  const room = (status: string, phase: string, opts: { round?: number; held?: boolean; series?: string; history?: string } = {}) => {
    rooms += 1;
    const [host, guest] = [fresh(), fresh()];
    const puzzles = `[${[GAME, GAME, GAME].join(",")}]`;
    const id = q(`INSERT INTO duels (room_code, host_user_id, round_order, status, phase, current_round, round_count, puzzles_public, max_players, phase_started_at, series, tournament_history)
      VALUES ('RL${rooms}', '${host}', '["gridlock","gridlock","gridlock"]', '${status}', '${phase}', ${opts.round ?? 3}, 3, '${opts.held ? "[]" : puzzles}', 8, now() - interval '1 second',
      ${opts.series ? `'${opts.series}'` : "NULL"}, '${opts.history ?? "[]"}') RETURNING id`).split("\n")[0]!.trim();
    q(`INSERT INTO duel_secrets (duel_id, puzzles_private, puzzles_public) VALUES ('${id}', '[{},{},{}]', ${opts.held ? `'${puzzles}'` : "NULL"})`);
    [host, guest].forEach((u, i) => q(`INSERT INTO duel_players (duel_id, player_slot, user_id, display_name, status, last_seen_at) VALUES ('${id}', ${i + 1}, '${u}', '${i ? "Guest" : "Host"}', 'active', now())`));
    return { id, code: `RL${rooms}`, host, guest };
  };
  /** Each round's scores: [slot 1's, slot 2's]; `ms` the time each slot had left. */
  const results = (id: string, games: [number, number][], ms: [number, number] = [5000, 5000]) =>
    q(`INSERT INTO round_results (duel_id, player_slot, round_number, score, ms_remaining, is_correct, answer) VALUES
      ${games.flatMap(([a, b], i) => [`('${id}', 1, ${i + 1}, ${a}, ${ms[0]}, true, 'x')`, `('${id}', 2, ${i + 1}, ${b}, ${ms[1]}, true, 'x')`]).join(", ")}`);
  const col = (id: string, what: string) => q(`SELECT ${what} FROM duels WHERE id = '${id}'`);
  const kept = (id: string) => q(`SELECT count(*) FROM round_results WHERE duel_id = '${id}'`);
  const status = (id: string, slot: number) => q(`SELECT status FROM duel_players WHERE duel_id = '${id}' AND player_slot = ${slot}`);

  /* ---------------------------------------------------------------- finding 6: the best of 3 and Play again */

  await section("a best of 3 with unreadable results", async () => {
    const series = JSON.stringify({ v: 1, state: "active", slots: [1, 2], by: 1, to: 2, at: 0, until: 1, first: { game: 0, winner: 1 }, counts: true, games: [], winner: null });
    const r = room("finished", "finished", { series, history: `[{"winner":"Host","date":"2026-12-24T10:00:00Z","score":300,"round_order":[]}]` });
    results(r.id, [[150, 50], [150, 50], [150, 50]]);
    const before = col(r.id, "series");
    const f = fault({ on: "round_results", method: "GET" });
    check((await during(() => refused(duel.nextSeriesGameFn, { roomId: r.id }, r.host))) && f.hits > 0, "best of 3: Next game with unreadable results is an error to try again");
    check(col(r.id, "series") === before && col(r.id, "status") === "finished" && kept(r.id) === "6", "best of 3: no game recorded, nothing cleared");
    const done = await call(duel.nextSeriesGameFn, { roomId: r.id }, r.guest);
    check(done.ok === true && done.decided === true && col(r.id, "series->>'winner'") === "1", "best of 3: tried again, the game counts for its real winner and decides the series");
  });

  await section("an offer with unreadable results", async () => {
    const r = room("finished", "finished");
    results(r.id, [[150, 50], [150, 50], [150, 50]]);
    fault({ on: "round_results", method: "GET" });
    check(await during(() => refused(duel.offerSeriesFn, { roomId: r.id }, r.host)), "offer: unreadable results are an error");
    check(col(r.id, "series IS NULL") === "t", "offer: none stored with the wrong first winner");
  });

  const forfeited = () => {
    const r = room("finished", "result");
    results(r.id, [[40, 150], [40, 150]]);
    q(`UPDATE duel_players SET status = 'left' WHERE duel_id = '${r.id}' AND player_slot = 2`);
    return r;
  };
  const entry = (id: string) => q(`SELECT (tournament_history->0->>'winner') || ',' || (tournament_history->0->>'score') || ',' || coalesce(tournament_history->0->>'forfeit', '-') || ',' || coalesce(tournament_history->0->'forfeited_by'->>0, '-') FROM duels WHERE id = '${id}'`);

  await section("Play again with unreadable results", async () => {
    const r = forfeited();
    fault({ on: "round_results", method: "GET" });
    check(await during(() => refused(duel.rematchFn, { roomId: r.id }, r.host)), "Play again: unreadable results are an error");
    check(col(r.id, "status") === "finished" && kept(r.id) === "4" && col(r.id, "jsonb_array_length(tournament_history)") === "0", "Play again: the room, its results and its history stay as they were");
    const again = await call(duel.rematchFn, { roomId: r.id }, r.host);
    check(again.ok === true && entry(r.id) === "Host,80,true,Guest" && kept(r.id) === "0", `Play again: tried again, the stayer's win is saved (${entry(r.id)})`);
  });

  await section("the winner's write", async () => {
    const r = forfeited();
    // Every write to the room's row after the reset fails: the correction can't be a second step.
    fault({ on: "duels", method: "PATCH" });
    const answer = await during(() => call(duel.rematchFn, { roomId: r.id }, r.host).catch(() => null));
    check(answer?.ok ? entry(r.id) === "Host,80,true,Guest" : col(r.id, "status") === "finished" && kept(r.id) === "4", `Play again: a reset never leaves the wrong winner behind (${entry(r.id)})`);
  });

  await section("a level game's winner", async () => {
    const r = room("finished", "finished");
    results(r.id, [[100, 100], [100, 100], [100, 100]], [2000, 9000]); // level on points; slot 2 was quicker
    const f = fault({ on: "rpc/play_again_with_winner" });
    const lost = await during(() => refused(duel.rematchFn, { roomId: r.id }, r.host));
    check(lost && f.hits === 1 && col(r.id, "status") === "finished" && kept(r.id) === "6", "level game: a refused reset is an error and clears nothing");
    const again = await call(duel.rematchFn, { roomId: r.id }, r.host);
    check(again.ok === true && entry(r.id).startsWith("Guest,300,-"), `level game: the tie-break's winner is saved (${entry(r.id)})`);
  });

  /* ---------------------------------------------------------------- beside it: a round being played */

  await section("answers and unreadable puzzles", async () => {
    const r = room("in_progress", "puzzle", { round: 1, held: true });
    const send = { roomId: r.id, roundNumber: 1, answer: "", msRemaining: 1000 };
    for (const [on, containing] of [["duel_secrets", "puzzles_private"], ["duel_secrets", "duel_id,puzzles_public"]] as const) {
      const f = fault({ on, method: "GET", containing });
      const was = await during(() => refused(duel.submitAnswerFn, send, r.host));
      check(was && f.hits > 0 && kept(r.id) === "0", `answer: with ${containing} unreadable it is an error, not "that round is over" or a grade without the answers`);
    }
    const revealed = room("in_progress", "result", { round: 1 });
    results(revealed.id, [[100, 50]]);
    fault({ on: "duel_secrets", method: "GET" });
    check(await during(() => refused(duel.revealAnswerFn, { roomId: revealed.id, roundNumber: 1 }, revealed.host)), "reveal: unreadable answers are an error, not a round with none");
  });

  await section("who is still playing", async () => {
    const r = room("in_progress", "reveal", { round: 2 });
    results(r.id, [[100, 50], [100, 50]]);
    q(`UPDATE duels SET phase_started_at = now() - interval '5 minutes' WHERE id = '${r.id}'`);
    fault({ on: "round_results", method: "GET" });
    await during(() => call(duel.advancePhaseFn, { roomId: r.id }, r.host).catch(() => null));
    check(status(r.id, 1) === "active" && status(r.id, 2) === "active", "quiet players: nobody is marked as gone quiet on unreadable answers");
    const moved = room("in_progress", "round_title", { round: 1 });
    q(`UPDATE duels SET phase = 'intro', phase_started_at = now() - interval '5 minutes' WHERE id = '${moved.id}'`);
    fault({ on: "duels", method: "PATCH" });
    check(await during(() => refused(duel.advancePhaseFn, { roomId: moved.id }, moved.host)), "phase: a move the database refused is an error, not one another phone made");
    await call(duel.advancePhaseFn, { roomId: moved.id }, moved.host);
    check(col(moved.id, "phase") === "puzzle", "phase: and the next tick makes it");
  });

  await section("Finish now", async () => {
    const r = room("in_progress", "result", { round: 2 });
    results(r.id, [[40, 150], [40, 150]]);
    q(`UPDATE duel_players SET last_seen_at = now() - interval '10 minutes' WHERE duel_id = '${r.id}' AND player_slot = 2; DELETE FROM player_presence WHERE user_id = '${r.guest}'`);
    fault({ on: "duel_players", method: "PATCH", times: 1 });
    await during(() => call(duel.finishNowFn, { roomId: r.id }, r.host).catch(() => null));
    check(col(r.id, "status") === "finished" && status(r.id, 2) === "left", `Finish now: the player who had gone is stored as left though one write failed (${col(r.id, "status")}, ${status(r.id, 2)})`);
  });

  await section("codes, seats and removals", async () => {
    const r = room("waiting", "intro", { round: 0 });
    const newcomer = fresh();
    fault({ on: "duels", method: "GET" });
    check(await during(() => refused(duel.joinRoomFn, { roomCode: r.code, displayName: "New" }, newcomer)), "join: an unreadable room is an error, not \"No room with that code\"");
    fault({ on: "duels", method: "GET" });
    check(await during(() => refused(duel.roomPreviewFn, { roomCode: r.code }, newcomer)), "room link: the same");
    fault({ on: "duel_removed_players", method: "POST" });
    check(await during(() => refused(duel.removePlayerFn, { roomId: r.id, slot: 2 }, r.host)), "remove: a removal that couldn't be recorded is an error");
    check(status(r.id, 2) === "active", "remove: and the seat is still there to remove");
    check((await call(duel.removePlayerFn, { roomId: r.id, slot: 2 }, r.host)).ok === true, "remove: tried again, it goes through");
    fault({ on: "duel_removed_players", method: "GET" });
    check(await during(() => refused(duel.joinRoomFn, { roomCode: r.code, displayName: "Guest" }, r.guest)), "removed player: an unreadable removal doesn't let them back in");
    check((await call(duel.joinRoomFn, { roomCode: r.code, displayName: "Guest" }, r.guest)).ok === false, "removed player: and they stay out");
    fault({ on: "duel_players", method: "PATCH" });
    check(await during(() => refused(duel.leaveRoomFn, { roomId: r.id }, r.host)), "leave: a leave that wasn't stored is an error");
  });

  /* ---------------------------------------------------------------- tournaments */

  const balance = (u: string) => Number(q(`SELECT coalesce((SELECT balance FROM coin_wallets WHERE user_id = '${u}'), 0)`));
  const eventStatus = (id: string) => q(`SELECT status FROM tournament_events WHERE id = '${id}'`);
  const put = async (id: string, users: string[], live = true) => {
    await server.ensureEvent(client, id, ON);
    q(`SET session_replication_role = origin; INSERT INTO tournament_entries (event_id, user_id, entry) SELECT '${id}', u, 'free' FROM unnest(ARRAY[${users.map((u) => `'${u}'`).join(",")}]::uuid[]) u;
      UPDATE tournament_events SET status = '${live ? "live" : "scheduled"}', entrants = ${users.length} WHERE id = '${id}'`);
  };
  const advance = async (id: string, now: number) => server.advanceEvent(client, (await data.readEvent(client, id)).data!, now);

  await section("an Arena duel", async () => {
    const id = "arena:2027-04-07:1300";
    const r = room("finished", "finished");
    results(r.id, [[150, 50], [150, 50]]);
    const field = [r.host, r.guest, fresh(), fresh()];
    await put(id, field);
    const duelId = crypto.randomUUID();
    q(`SET session_replication_role = origin; INSERT INTO tournament_arena_duels (id, event_id, a_user, b_user, duel_id) VALUES ('${duelId}', '${id}', '${r.host}', '${r.guest}', '${r.id}')`);
    const settle = async () => server.settleArenaDuel(client, (await data.readArenaDuel(client, duelId)).data!, Date.now());
    const at = () => q(`SELECT status || ',' || coalesce(winner, '-') FROM tournament_arena_duels WHERE id = '${duelId}'`);
    await server.loadTimeHelper();
    for (const on of ["duels", "round_results", "duel_secrets"]) {
      const f = fault({ on, method: "GET" });
      const was = await during(() => throws(settle));
      check(was && f.hits > 0 && at() === "playing,-", `Arena duel: with ${on} unreadable it is neither voided nor settled (${at()})`);
      q(`UPDATE tournament_arena_duels SET status = 'playing', winner = NULL WHERE id = '${duelId}'`);
    }
    const ends = Date.parse(q(`SELECT to_char(ends_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"') FROM tournament_events WHERE id = '${id}'`));
    const over = ends + 3 * 3_600_000;
    for (const [on, method] of [["tournament_arena_duels", "GET"], ["tournament_arena_players", "GET"], ["rpc/tournament_flagged_players", "POST"]] as const) {
      const f = fault({ on, method });
      const was = await during(() => throws(() => advance(id, over)));
      check(was && f.hits > 0 && eventStatus(id) === "live", `Arena finish: with ${on} unreadable the event stays live, never finished with nobody placed (${eventStatus(id)})`);
      q(`UPDATE tournament_events SET status = 'live', finished_at = NULL WHERE id = '${id}'`);
    }
    // Prizes need four who each played a duel (Joe, 26 Dec 2026): the other two entrants played one, and lost it.
    q(`INSERT INTO tournament_arena_players (event_id, user_id, losses, played) VALUES ('${id}', '${field[2]}', 1, 1), ('${id}', '${field[3]}', 1, 1)`);
    // The event finishes and its paying fails.
    const f = fault({ on: "tournament_results", method: "GET" });
    await during(() => throws(() => advance(id, over)));
    check(f.hits > 0 && eventStatus(id) === "finished" && balance(r.host) === 0, "Arena prize: the event is finished and its prize not paid yet");
    q(`UPDATE tournament_events SET finished_at = '${new Date(over).toISOString()}' WHERE id = '${id}'`);
    await server.runTournamentTick(client, over + 300_000);
    const once = balance(r.host);
    check(once > 0 && q(`SELECT count(*) FROM tournament_trophies WHERE event_id = '${id}'`) === "1", `Arena prize: the next tick pays it (${once})`);
    await server.runTournamentTick(client, over + 600_000);
    await server.payEvent(client, id, over + 700_000);
    check(balance(r.host) === once && q(`SELECT count(*) FROM coin_ledger WHERE reason = 'tournament_prize' AND ref_id = '${id}'`) === "1", "Arena prize: once");
  });

  await section("a Category Cup", async () => {
    const joules: string[] = [];
    setTournamentPlatform({ awardJoules: async (_c, input) => void joules.push(input.userId) });
    const made: string[] = [];
    flow.setBigRoomMaker(async (_c: unknown, input: { players: string[] }) => {
      rooms += 1;
      const id = q(`INSERT INTO duels (room_code, round_order, status, phase, current_round, round_count, puzzles_public, max_players)
        VALUES ('RL${rooms}', '["gridlock","gridlock","gridlock"]', 'in_progress', 'starting', 1, 3, '[${GAME},${GAME},${GAME}]', 2) RETURNING id`).split("\n")[0]!.trim();
      input.players.forEach((u, i) => q(`INSERT INTO duel_players (duel_id, player_slot, user_id, display_name, status) VALUES ('${id}', ${i + 1}, '${u}', 'P${i + 1}', 'active')`));
      made.push(id);
      return { id, code: `RL${rooms}` };
    });
    const id = "category_cup:2027-03-13:1900";
    const start = Date.parse("2027-03-13T19:00:00Z");
    const field = Array.from({ length: 16 }, fresh);
    await put(id, field, false);
    const matches = (round: number) => q(`SELECT string_agg(status, ',' ORDER BY slot) FROM tournament_matches WHERE event_id = '${id}' AND round = ${round}`);
    const f1 = fault({ on: "rpc/tournament_close_entries" });
    check((await during(() => throws(() => advance(id, start)))) && f1.hits > 0 && eventStatus(id) === "scheduled", `Cup start: unreadable entries never call it off as too few (${eventStatus(id)})`);
    q(`UPDATE tournament_events SET status = 'scheduled', cancelled_at = NULL, cancel_reason = NULL WHERE id = '${id}'; UPDATE tournament_entries SET refunded_at = NULL WHERE event_id = '${id}'`);
    // The rounds are stored and the event's own status isn't.
    fault({ on: "rpc/tournament_set_status" });
    await during(() => throws(() => advance(id, start)));
    // The first pairings are refused, then the round goes on.
    const f2 = fault({ on: "tournament_matches", method: "POST" });
    await during(() => throws(() => advance(id, start + 1000)));
    check(f2.hits > 0 && eventStatus(id) === "live" && q(`SELECT current_round FROM tournament_rounds WHERE event_id = '${id}'`) === "0", `Cup pairings: refused, so the round isn't opened without them (${eventStatus(id)})`);
    let now = start + 2000;
    // One match's room id can't be stored, nor can the match be handed back.
    fault({ on: "tournament_matches", method: "PATCH", containing: "duel_id" });
    fault({ on: "tournament_matches", method: "PATCH", containing: '"status":"pending"' });
    await during(() => throws(() => advance(id, now)));
    now += 31_000;
    q(`UPDATE tournament_rounds SET locked_until = NULL WHERE event_id = '${id}'`);
    await advance(id, now + 90_000);
    now += 90_000;
    check(q(`SELECT count(*) FROM tournament_matches WHERE event_id = '${id}' AND round = 1 AND duel_id IS NOT NULL`) === "8", "Cup rooms: a match left without its room gets one on a later tick");
    const pairs = q(`SELECT string_agg(duel_id::text, ',' ORDER BY slot) FROM tournament_matches WHERE event_id = '${id}' AND round = 1`).split(",");
    const end = (roomId: string) => {
      results(roomId, [[150, 100], [150, 100], [150, 100]]);
      q(`UPDATE duels SET status = 'finished', phase = 'finished', phase_started_at = now() WHERE id = '${roomId}'`);
    };
    pairs.forEach(end);
    const f3 = fault({ on: "round_results", method: "GET" });
    await during(() => throws(() => advance(id, now + 1000)));
    check(f3.hits > 0 && matches(1) === Array(8).fill("playing").join(), `Cup match: unreadable results settle nothing (${matches(1)})`);
    q(`UPDATE tournament_matches SET status = 'playing', winner = NULL WHERE event_id = '${id}'`);
    // The settle's own write is refused, and one match was left "settling" by an earlier build.
    fault({ on: "tournament_matches", method: "PATCH", containing: '"status":"settled"' });
    fault({ on: "tournament_matches", method: "PATCH", containing: '"status":"playing"' });
    await during(() => throws(() => advance(id, now + 2000)));
    q(`UPDATE tournament_matches SET status = 'settling' WHERE event_id = '${id}' AND round = 1 AND slot = 0`);
    await advance(id, now + 3000);
    check(matches(1) === Array(8).fill("settled").join() && q(`SELECT count(*) FROM tournament_matches WHERE event_id = '${id}' AND round = 1 AND winner = player_a`) === "8", `Cup match: each settles on a later tick, on its real result (${matches(1)})`);
    now += 3000;
    // Play it out; the awards then fail once.
    const total = Number(q(`SELECT rounds_total FROM tournament_rounds WHERE event_id = '${id}'`));
    for (let round = 2; round <= total; round++) {
      now += 61_000;
      await advance(id, now);
      q(`SELECT string_agg(duel_id::text, ',') FROM tournament_matches WHERE event_id = '${id}' AND round = ${round} AND duel_id IS NOT NULL`).split(",").forEach(end);
      now += 1000;
      if (round === total) fault({ on: "tournament_results", method: "GET" });
      await during(() => throws(() => advance(id, now)));
    }
    check(eventStatus(id) === "finished" && q(`SELECT count(*) FROM tournament_prizes WHERE event_id = '${id}'`) === "0", `Cup prizes: finished, not paid yet (${eventStatus(id)})`);
    q(`UPDATE tournament_events SET finished_at = '${new Date(now).toISOString()}' WHERE id = '${id}'`);
    await throws(() => server.runTournamentTick(client, now + 300_000, ON));
    const paid = q(`SELECT count(*) || ',' || coalesce(sum(coins), 0) FROM tournament_prizes WHERE event_id = '${id}'`);
    check(!paid.startsWith("0,") && joules.length === 16 && q(`SELECT (awarded_at IS NOT NULL)::text FROM tournament_rounds WHERE event_id = '${id}'`) === "true", `Cup prizes: the next tick pays the places and the awards (${paid}; ${joules.length})`);
    await throws(() => server.runTournamentTick(client, now + 600_000, ON));
    check(q(`SELECT count(*) || ',' || coalesce(sum(coins), 0) FROM tournament_prizes WHERE event_id = '${id}'`) === paid && joules.length === 16, "Cup prizes: once");
    setTournamentPlatform(null);
    flow.setBigRoomMaker(null);
  });

  await section("the Championship's field", async () => {
    const id = "championship:2027-03";
    await server.ensureEvent(client, id, ON);
    const starts = Date.parse(q(`SELECT to_char(starts_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"') FROM tournament_events WHERE id = '${id}'`));
    const f = fault({ on: "tournament_events", method: "GET", containing: "score_attack" });
    check((await during(() => throws(() => advance(id, starts)))) && f.hits > 0 && eventStatus(id) === "scheduled", `Championship: unreadable standings never call the month off (${eventStatus(id)})`);
  });

  await section("a tournament's room", async () => {
    const r = room("finished", "finished");
    results(r.id, [[100, 50], [100, 50], [100, 50]]);
    const f = fault({ on: "tournament_arena_duels", method: "GET" });
    check((await during(() => refused(duel.rematchFn, { roomId: r.id }, r.host))) && f.hits > 0 && col(r.id, "status") === "finished", "tournament room: Play again never takes an unreadable lookup for an ordinary room");
  });
});
