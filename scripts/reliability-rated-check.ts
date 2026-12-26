/**
 * reliability-rated-check (server reliability, 24 Dec 2026; docs/audit-dec24/server-and-data.md findings 1, 2 and 7):
 * rated play when the database fails. The real server code and W3a's real ratings engine on a local PostgreSQL 16 with
 * every migration applied; chosen requests answer supabase-js's usual `{ data: null, error }` and nothing throws
 * (scripts/fixtures/dbFaults.ts). No browser.
 *
 * What it proves:
 * - a failed read of the players, the results or the private puzzles settles nothing: no rating moves, the match stays
 *   as it was, and the next call settles it on the stored scores, exactly as a match that never failed;
 * - a failed store of the settled result is not answered as settled; the next call stores it and no rating moves twice;
 *   the same when only the reply was lost;
 * - a match whose settler stopped, before or after the ratings, is settled by a later caller once the claim runs out,
 *   and never by two callers inside it;
 * - queue and match making: a failed read never reads as "no search", a searcher claimed for a match that couldn't be
 *   made goes back to searching, and a failed read of who is here forfeits nobody;
 * - Joules and season notes that failed are kept and paid later, once, under the same key.
 *
 *   bun scripts/reliability-rated-check.ts
 */
import { clearFaults, fault } from "./fixtures/dbFaults";
import { runReliability, uid } from "./fixtures/reliabilityHarness";

await runReliability("reliability-rated-check", "rated play settles on what was stored or not at all, once, whatever the database refuses.", async ({ check, section, q, throws }) => {
  const rated = await import("../src/lib/rated/rated.server");
  const { bindW3aRatings, setRatingsBackend } = await import("../src/lib/rated/ratingsAdapter.server");
  const { getMyRatings } = await import("../src/lib/rated/ratings.server");
  const { finishRatedMatch } = await import("../src/lib/rated/rewards.server");
  const { adminDb } = await import("../src/lib/data/db.server");
  const client = await adminDb();

  const PLAYERS = Array.from({ length: 60 }, (_, i) => uid(i + 1));
  q(`INSERT INTO auth.users (id) VALUES ${PLAYERS.map((u) => `('${u}')`).join(", ")}`);
  q(`SET session_replication_role = replica; INSERT INTO public.profiles (user_id, username, username_key, colour, date_of_birth, player_number) VALUES
    ${PLAYERS.map((u, i) => `('${u}', 'Rely${i}', 'rely${i}', ${i % 32}, DATE '1990-01-01', ${i + 40})`).join(", ")}`);
  q(`INSERT INTO shop.testers (user_id, note) SELECT u, 'reliability-rated-check' FROM unnest(ARRAY[${PLAYERS.map((u) => `'${u}'`).join(",")}]::uuid[]) AS u ON CONFLICT DO NOTHING`);

  // W3a's real engine; the queue's rating is a stand-in so every fresh pair meets at once.
  const real = bindW3aRatings({ getMyRatings, recordRatedMatch: finishRatedMatch }, adminDb, 1500);
  const sent: { matchId: string; scores: (player: string) => string }[] = [];
  setRatingsBackend({
    matchRating: async () => ({ rating: 1500, placement: false }),
    recordRatedMatch: async (result) => {
      sent.push({ matchId: result.matchId, scores: (player) => result.games.map((g) => g.scores[player]).join("/") });
      return real.recordRatedMatch(result);
    },
    startingRating: 1500,
    beginnerMax: 1500,
  });

  let next = 0;
  /** A live best of 3 between two fresh players, played out 150–60, 70–140, 130–80 (slot 1 wins 2–1). */
  async function finishedMatch(): Promise<{ id: string; room: string; a: string; b: string }> {
    const [a, b] = [PLAYERS[next++]!, PLAYERS[next++]!];
    const t = Date.now();
    for (const u of [a, b]) {
      const joined = await rated.joinQueue(client, u, { format: "bo3", choice: "mixed" }, t);
      if (!joined.ok) throw new Error(`join: ${joined.message}`);
    }
    const found = await rated.pollQueue(client, a, t + 100);
    if (found.state !== "found") throw new Error("no match");
    const room = found.match.roomId!;
    q(`INSERT INTO public.round_results (duel_id, player_slot, round_number, score, ms_remaining, is_correct, answer) VALUES
      ${[[150, 60], [70, 140], [130, 80]].flatMap((s, r) => s.map((score, i) => `('${room}', ${i + 1}, ${r + 1}, ${score}, 1000, true, 'x')`)).join(", ")}`);
    q(`UPDATE public.duels SET status = 'finished', phase = 'finished', current_round = round_count, phase_started_at = now() WHERE id = '${room}'`);
    return { id: found.match.matchId, room, a, b };
  }
  const status = (id: string) => q(`SELECT status FROM public.mm_matches WHERE id = '${id}'`);
  const matchesOf = (u: string) => q(`SELECT coalesce((SELECT matches FROM public.rated_profiles WHERE player_id = '${u}'), 0)`);
  /** What moved for both players of a match, in slot order. */
  const movedIn = (m: { a: string; b: string }) =>
    q(`SELECT string_agg(key || ':' || rating || ':' || rd || ':' || matches, ',' ORDER BY (player_id = '${m.a}') DESC, key) FROM public.rated_ratings WHERE player_id IN ('${m.a}', '${m.b}')`);
  const settle = (id: string) => rated.settleMatch(client, id, Date.now());
  const scoresOf = (out: Awaited<ReturnType<typeof settle>>) => (out.state === "settled" ? out.result.players.map((p) => p.scores.join("/")).join(" ") : out.state);
  const PLAYED = "150/70/130 60/140/80";

  /** The game scores the ratings engine was sent for a match, once. */
  const engineSaw = (m: { id: string; a: string; b: string }) => {
    const calls = sent.filter((c) => c.matchId === m.id);
    return calls.length === 1 && calls[0]!.scores(m.a) === "150/70/130" && calls[0]!.scores(m.b) === "60/140/80";
  };

  await section("a clean settlement", async () => {
    const m = await finishedMatch();
    const out = await settle(m.id);
    check(scoresOf(out) === PLAYED && status(m.id) === "settled", `a match with nothing failing settles on its scores (${scoresOf(out)})`);
    check(out.state === "settled" && out.result.winner === "a" && engineSaw(m) && movedIn(m) !== "" && matchesOf(m.a) === "1", "its scores reach the ratings, which are stored");
  });

  // Finding 1: a failed read is not a game nobody scored in.
  for (const [on, containing] of [["round_results"], ["mm_match_players", "match_id=eq."], ["duel_secrets"]] as const)
    await section(`a failed read of ${on}`, async () => {
      const m = await finishedMatch();
      const before = sent.length;
      const f = fault({ on, method: "GET", ...(containing ? { containing } : {}) });
      const out = await settle(m.id).catch(() => ({ state: "threw" as const }));
      check(f.hits > 0 && out.state !== "settled", `${on} unreadable: the match is not settled (${out.state})`);
      check(sent.length === before && movedIn(m) === "" && matchesOf(m.a) === "0", `${on} unreadable: nothing reaches the ratings`);
      check(q(`SELECT (result IS NULL)::text || ',' || status FROM public.mm_matches WHERE id = '${m.id}'`) === "true,playing", `${on} unreadable: the match is left as it was`);
      clearFaults();
      const again = await settle(m.id);
      check(scoresOf(again) === PLAYED && status(m.id) === "settled", `${on} back: the next call settles on the stored scores (${scoresOf(again)})`);
      check(again.state === "settled" && again.result.winner === "a" && engineSaw(m) && matchesOf(m.a) === "1" && matchesOf(m.b) === "1", "and the ratings get what a clean settlement gives them, once");
    });

  // Finding 2, one side: the ratings are stored, the match's own result is not.
  for (const mode of ["refused", "lost"] as const)
    await section(`the settled result's store ${mode}`, async () => {
      const m = await finishedMatch();
      const f = fault({ on: "mm_matches", method: "PATCH", containing: '"settled"', mode, times: 1 });
      const first = await settle(m.id);
      const after = movedIn(m);
      check(f.hits === 1 && first.state === "playing", `store ${mode}: not answered as settled (${first.state})`);
      check(after !== "" && matchesOf(m.a) === "1", `store ${mode}: the ratings had been recorded`);
      clearFaults();
      const again = await settle(m.id);
      const third = await settle(m.id);
      check(scoresOf(again) === PLAYED && scoresOf(third) === PLAYED && status(m.id) === "settled", `store ${mode}: the next poll settles it, and it stays settled (${again.state}, ${third.state})`);
      check(movedIn(m) === after && matchesOf(m.a) === "1" && matchesOf(m.b) === "1", `store ${mode}: no rating moves twice`);
      check(again.state === "settled" && again.result.ratings?.ok === true && again.result.ratings.players.length === 2, `store ${mode}: the settled result carries both players' changes`);
    });

  // Finding 2, the other side: the worker that claimed the match stopped.
  for (const where of ["before the ratings", "after the ratings"] as const)
    await section(`a settler that stopped ${where}`, async () => {
      const m = await finishedMatch();
      if (where === "after the ratings") {
        fault({ on: "mm_matches", method: "PATCH", containing: '"settled"', times: 1 });
        await settle(m.id);
        clearFaults();
      }
      const after = movedIn(m);
      q(`UPDATE public.mm_matches SET status = 'settling', settling_at = now() WHERE id = '${m.id}'`);
      const held = await settle(m.id);
      check(held.state === "playing" && status(m.id) === "settling", `stopped ${where}: inside the claim nobody else settles it`);
      q(`UPDATE public.mm_matches SET settling_at = now() - interval '2 minutes' WHERE id = '${m.id}'`);
      const all = await Promise.all([1, 2, 3, 4].map(() => settle(m.id)));
      check(all.filter((x) => x.state === "settled").length >= 1 && status(m.id) === "settled", `stopped ${where}: the match settles once the claim has run out`);
      check(matchesOf(m.a) === "1" && matchesOf(m.b) === "1" && (after === "" || movedIn(m) === after), `stopped ${where}: every rating moved exactly once`);
      const back = await rated.joinQueue(client, m.a, { format: "bo3", choice: "mixed" }, Date.now());
      check(back.ok, "and the player can search again");
      await rated.leaveQueue(client, m.a);
    });

  await section("a match left settling by an older version", async () => {
    const m = await finishedMatch();
    q(`UPDATE public.mm_matches SET status = 'settling', settling_at = NULL WHERE id = '${m.id}'`);
    check((await settle(m.id)).state === "settled", "a match stuck in settlement with no claim time is settled by the next call");
  });

  await section("the recorded-run pool failing", async () => {
    const m = await finishedMatch();
    const f = fault({ on: "mm_runs", method: "POST" });
    const out = await settle(m.id);
    check(f.hits > 0 && out.state === "settled" && status(m.id) === "settled", "a match whose runs couldn't join the pool is still settled");
  });

  // The queue and match making.
  await section("queue reads", async () => {
    const u = PLAYERS[next++]!;
    const t = Date.now();
    await rated.joinQueue(client, u, { format: "bo3", choice: "mixed" }, t);
    fault({ on: "mm_queue", method: "GET" });
    check(await throws(() => rated.pollQueue(client, u, t + 500)), "a search that couldn't be read is not answered as no search");
    check(await throws(() => rated.ratedStatus(client, u)), "nor in the status");
    clearFaults();
    check((await rated.pollQueue(client, u, t + 600)).state === "searching", "and it carries on once it can be");
    await rated.leaveQueue(client, u);
  });

  await section("a match that couldn't be made", async () => {
    const [a, b] = [PLAYERS[next++]!, PLAYERS[next++]!];
    const t = Date.now();
    for (const u of [a, b]) await rated.joinQueue(client, u, { format: "bo3", choice: "mixed" }, t);
    fault({ on: "mm_match_players", method: "POST" });
    check(await throws(() => rated.pollQueue(client, a, t + 100)), "a match whose players couldn't be stored is not answered as found");
    clearFaults();
    check(q(`SELECT count(*) FROM public.mm_queue WHERE user_id IN ('${a}', '${b}') AND match_id IS NULL`) === "2", "both players go back to searching");
    const found = await rated.pollQueue(client, a, t + 1_000);
    const other = await rated.pollQueue(client, b, t + 1_100);
    check(found.state === "found" && other.state === "found" && found.match.matchId === other.match.matchId, "and the next poll makes their match");
  });

  await section("a claim whose maker stopped", async () => {
    const u = PLAYERS[next++]!;
    const t = Date.now();
    await rated.joinQueue(client, u, { format: "bo3", choice: "mixed" }, t);
    q(`UPDATE public.mm_queue SET match_id = gen_random_uuid(), claimed_at = now() WHERE user_id = '${u}'`);
    await rated.pollQueue(client, u, Date.now());
    check(q(`SELECT (match_id IS NOT NULL)::text FROM public.mm_queue WHERE user_id = '${u}'`) === "true", "a claim still being made is left alone");
    q(`UPDATE public.mm_queue SET claimed_at = now() - interval '1 minute' WHERE user_id = '${u}'`);
    const again = await rated.joinQueue(client, u, { format: "bo3", choice: "mixed" }, Date.now()).catch(() => ({ ok: false }));
    check(again.ok && q(`SELECT (match_id IS NULL)::text FROM public.mm_queue WHERE user_id = '${u}'`) === "true", "a player claimed for a match that never came can search again");
    await rated.leaveQueue(client, u);
  });

  await section("who is here", async () => {
    const [a, b] = [PLAYERS[next++]!, PLAYERS[next++]!];
    const t = Date.now();
    for (const u of [a, b]) await rated.joinQueue(client, u, { format: "bo3", choice: "mixed" }, t);
    const found = await rated.pollQueue(client, a, t + 100);
    if (found.state !== "found") throw new Error("no match");
    const id = found.match.matchId;
    const room = found.match.roomId!;
    // Two minutes in, both phones beating (duel_presence); the player rows are as old as their joins.
    q(`UPDATE public.mm_matches SET intro_at = now() - interval '2 minutes' WHERE id = '${id}'`);
    q(`UPDATE public.duels SET phase = 'puzzle', phase_started_at = now() WHERE id = '${room}'`);
    q(`UPDATE public.duel_players SET joined_at = now() - interval '3 minutes', last_seen_at = now() - interval '3 minutes' WHERE duel_id = '${room}'`);
    q(`INSERT INTO public.duel_presence (duel_id, user_id, last_seen_at) SELECT duel_id, user_id, now() FROM public.duel_players WHERE duel_id = '${room}'
       ON CONFLICT (duel_id, user_id) DO UPDATE SET last_seen_at = now()`);
    for (const on of ["duel_presence", "duel_players"]) {
      const f = fault({ on, method: "GET" });
      await rated.reviewDepartures(client, id, Date.now()).catch(() => null);
      check(f.hits > 0 && q(`SELECT coalesce(ended, 'no') FROM public.mm_matches WHERE id = '${id}'`) === "no", `${on} unreadable: nobody is forfeited`);
      clearFaults();
    }
    check((await rated.reviewDepartures(client, id, Date.now())).state === "none", "and both are still here once it can be read");

    // A forfeit whose room couldn't be ended is finished by the next review, and settles for the one who stayed.
    q(`UPDATE public.duel_presence SET last_seen_at = now() - interval '1 minute' WHERE duel_id = '${room}' AND user_id = '${b}'`);
    fault({ on: "duels", method: "PATCH", times: 1 });
    await rated.reviewDepartures(client, id, Date.now()).catch(() => null);
    clearFaults();
    check(q(`SELECT ended FROM public.mm_matches WHERE id = '${id}'`) === "forfeit", "a player away for a minute forfeits");
    await rated.reviewDepartures(client, id, Date.now());
    check(q(`SELECT status FROM public.duels WHERE id = '${room}'`) === "finished", "a forfeited match's room is ended by the next review when the first couldn't");
  });

  await section("Play again and the early win", async () => {
    const m = await finishedMatch();
    fault({ on: "mm_matches", method: "GET" });
    check(await throws(() => rated.isRatedRoom(client, m.room)), "a rated room that couldn't be looked up is not taken for an ordinary one");
    check(await throws(() => rated.leaveRatedRoom(client, m.room, m.a, Date.now())), "nor when a player leaves it");
    clearFaults();
    fault({ on: "round_results", method: "GET" });
    const room = JSON.parse(q(`SELECT row_to_json(d) FROM public.duels d WHERE id = '${m.room}'`));
    check((await rated.ratedMatchClinched(client, room, 2)) === false, "a match is never stopped early on results that couldn't be read");
  });

  /* ---------------------------------------------------------------- finding 7: what a settled match earns */

  const pass = await import("../src/lib/pass/pass.server");
  const seasons = await import("../src/lib/seasons/seasons.server");
  const { runStandingsAndBadges } = await import("../src/lib/rated/rewards.server");
  q(`SELECT pass.start_test_season('reliability-rated-check')`);
  q(`UPDATE public.pass_seasons SET starts_at = now() - interval '1 day' WHERE id = 'test'`);
  const joules = (m: { id: string }, u: string) => q(`SELECT coalesce(string_agg(amount::text, ','), '-') FROM public.pass_joules WHERE user_id = '${u}' AND source_key LIKE '%${m.id}%'`);
  const noted = (m: { id: string }, u: string) => q(`SELECT count(*) FROM public.season_rated_matches WHERE user_id = '${u}' AND match_id = '${m.id}'`);
  const has = q(`SELECT to_regclass('public.owed_rewards') IS NOT NULL`) === "t";
  const owed = (u: string) => (has ? q(`SELECT coalesce(string_agg(kind, ',' ORDER BY kind), '-') FROM public.owed_rewards WHERE user_id = '${u}'`) : "no list");

  await section("what a clean match earns", async () => {
    const m = await finishedMatch();
    await settle(m.id);
    check(joules(m, m.a) === "150" && joules(m, m.b) === "100" && noted(m, m.a) === "1" && owed(m.a) === "-", `a clean match credits 150 and 100 Joules and notes the season, nothing owed (${joules(m, m.a)}, ${joules(m, m.b)}, ${owed(m.a)})`);
  });

  for (const mode of ["refused", "lost"] as const)
    await section(`a Joules credit ${mode}`, async () => {
      const m = await finishedMatch();
      const f = fault({ on: "rpc/pass_credit_joules", containing: m.a, mode });
      const out = await settle(m.id);
      clearFaults();
      check(f.hits > 0 && out.state === "settled" && joules(m, m.b) === "100" && owed(m.a) === "joules" && owed(m.b) === "-", `credit ${mode}: the match settles, the other player is paid, and this one's credit is kept as owed (${owed(m.a)})`);
      const again = await settle(m.id);
      check(again.state === "settled" && joules(m, m.a) === (mode === "lost" ? "150" : "-"), `credit ${mode}: asking for the settled match again pays nothing by itself`);
      const view = await pass.passViewFor(client, m.a, Date.now());
      check(view.open && view.joules === 150 && joules(m, m.a) === "150" && owed(m.a) === "-", `credit ${mode}: the pass pays it before it is shown, once (${view.open ? view.joules : "closed"}, ${owed(m.a)})`);
      const twice = await pass.passViewFor(client, m.a, Date.now());
      check(twice.open && twice.joules === 150, `credit ${mode}: and never again`);
    });

  await section("a season note refused", async () => {
    const m = await finishedMatch();
    const f = fault({ on: "rpc/season_note_rated_match" });
    const out = await settle(m.id);
    clearFaults();
    check(f.hits === 2 && out.state === "settled" && noted(m, m.a) === "0" && owed(m.a) === "season_match" && joules(m, m.a) === "150", `season note: kept as owed, the match and its Joules unaffected (${owed(m.a)})`);
    await seasons.mySeasons(client, m.a);
    check(noted(m, m.a) === "1" && owed(m.a) === "-", "season note: made before the player's seasons are read");
    await runStandingsAndBadges(client);
    check(noted(m, m.b) === "1" && owed(m.b) === "-", "season note: the standings job makes everyone else's");
  });

  await section("nowhere to keep it", async () => {
    const m = await finishedMatch();
    fault({ on: "rpc/pass_credit_joules" });
    fault({ on: "rpc/owe_reward" });
    const out = await settle(m.id).catch(() => ({ state: "threw" as const }));
    clearFaults();
    check(out.state !== "settled" && status(m.id) !== "settled", `neither paid nor kept: the match is not answered as settled (${out.state})`);
    const again = await settle(m.id);
    check(again.state === "settled" && joules(m, m.a) === "150" && joules(m, m.b) === "100" && matchesOf(m.a) === "1", "and the next call settles it, pays both and moves no rating twice");
  });

  await section("a tournament's Joules", async () => {
    const u = PLAYERS[next++]!;
    fault({ on: "rpc/pass_credit_joules" });
    const said = await pass.creditTournamentJoules(client, { userId: u, eventId: "arena:check:1", kind: "arena_duel", atMs: Date.now() }).catch(() => "threw");
    clearFaults();
    check(said === null && owed(u) === "joules", `tournament: a failed credit is said as owed, not as 0 (${said})`);
    const view = await pass.passViewFor(client, u, Date.now());
    check(view.open && view.joules === 100, "tournament: and paid with the next look at the pass");
  });
});
