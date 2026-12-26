/**
 * reliability-ranked-check (ranked and economy audit, 26 Dec 2026; docs/audit-dec26/ranked-economy-fixes.md R1 to R4 and
 * R7 to R9): what happens to ranked play when phones vanish. The real server code and the real ratings engine on a local
 * PostgreSQL 16 with every migration applied (scripts/fixtures/reliabilityHarness.ts). No browser.
 *
 * What it proves:
 * - R1: a finished match is settled with nobody asking, on its scores, and 25 hours late as well as on time, whether the
 *   outage began before or after the ratings were stored, and across a season change; a finish time the server never
 *   stored is still refused;
 * - R2: a searcher whose phone has stopped asking is paired with nobody, neither listed nor claimed, and a long queue of
 *   others never hides the right opponent;
 * - R5: from the 4th match of the same two players in a UK day neither earns Joules, as neither's rating moves;
 * - R6: both phones gone from an undecided match is no result, whoever dropped out last or comes back first, and nobody is
 *   queued by it; one already decided stands on its games; the sweep ends matches everyone has left;
 * - R3: a rematch needs the match settled, both players on the same side of placement, neither banned nor gone on to
 *   another search, and seats both at once;
 * - R4: a rematch that couldn't be made is made on the next ask, or let go, never "waiting" for ever;
 * - R7: a settler whose claim was taken over stores nothing, and a report shows the scores the match was rated on;
 * - R8: a long career hides neither the match a player is in nor their record against an opponent;
 * - R9: a match level on games is a draw in the report too, with the tiebreak kept beside it;
 * - R10: another player's page has the record against them however many others were met more;
 * - R11: the placement reveal shows the match's own moment, and leaves out what it can't know of it;
 * - E6: the result's Joules are the ones the pass credited, or said to be on their way;
 * - E11: after an account is deleted, every answer about its matches names the same stranger.
 *
 *   bun scripts/reliability-ranked-check.ts
 */
import { readFileSync } from "node:fs";

import { capRows, clearFaults, fault } from "./fixtures/dbFaults";
import { runReliability, uid } from "./fixtures/reliabilityHarness";
import { accountToken, callServerFn } from "./server-fn-harness";

await runReliability("reliability-ranked-check", "ranked matches finish, pair and rematch properly whoever's phone goes away.", async ({ check, section, q }) => {
  const rated = await import("../src/lib/rated/rated.server");
  const { bindW3aRatings, setRatingsBackend } = await import("../src/lib/rated/ratingsAdapter.server");
  const { getMyRatings, recordRatedMatch } = await import("../src/lib/rated/ratings.server");
  const { finishRatedMatch } = await import("../src/lib/rated/rewards.server");
  const data = await import("../src/lib/data/rated.server");
  const { adminDb } = await import("../src/lib/data/db.server");
  const client = await adminDb();

  const PLAYERS = Array.from({ length: 120 }, (_, i) => uid(i + 1));
  q(`INSERT INTO auth.users (id) SELECT ('00000000-0000-4000-8000-' || lpad(n::text, 12, '0'))::uuid FROM generate_series(1, 700) n`);
  q(`SET session_replication_role = replica; INSERT INTO public.profiles (user_id, username, username_key, colour, date_of_birth, player_number) VALUES
    ${PLAYERS.map((u, i) => `('${u}', 'Rank${i}', 'rank${i}', ${i % 32}, DATE '1990-01-01', ${i + 40})`).join(", ")}`);
  q(`INSERT INTO shop.testers (user_id, note) SELECT u, 'reliability-ranked-check' FROM unnest(ARRAY[${PLAYERS.map((u) => `'${u}'`).join(",")}]::uuid[]) AS u ON CONFLICT DO NOTHING`);

  const real = bindW3aRatings({ getMyRatings, recordRatedMatch: finishRatedMatch }, adminDb, 1500);
  /** Players the queue sees as still in placement; everyone else is placed. */
  const placing = new Set<string>();
  const ratingOf = new Map<string, number>();
  let ratingFails = false;
  /** The last result sent to the ratings engine. */
  let sent: unknown = null;
  setRatingsBackend({
    matchRating: async (user) => {
      if (ratingFails) throw new Error("ratings unreadable");
      return { rating: ratingOf.get(user) ?? 1500, placement: placing.has(user) };
    },
    recordRatedMatch: (result) => {
      sent = result;
      return real.recordRatedMatch(result);
    },
    startingRating: 1500,
    beginnerMax: 1500,
  });

  let next = 0;
  const fresh = () => PLAYERS[next++]!;
  const OPTION = { format: "bo3", choice: "mixed" } as const;
  const THREE = [[150, 60], [70, 140], [130, 80]];
  /** A live best of 3 between two fresh players, played out; it finished `agoMs` ago. */
  async function finishedMatch(scores: number[][] = THREE, agoMs = 0, pair?: [string, string]) {
    const [a, b] = pair ?? [fresh(), fresh()];
    const t = Date.now();
    for (const u of [a, b]) {
      const joined = await rated.joinQueue(client, u, OPTION, t);
      if (!joined.ok) throw new Error(`join: ${joined.message}`);
    }
    const found = await rated.pollQueue(client, a, t + 100);
    if (found.state !== "found") throw new Error("no match");
    await rated.pollQueue(client, b, t + 200);
    const room = found.match.roomId!;
    q(`INSERT INTO public.round_results (duel_id, player_slot, round_number, score, ms_remaining, is_correct, answer) VALUES
      ${scores.flatMap((s, r) => s.map((score, i) => `('${room}', ${i + 1}, ${r + 1}, ${score}, 1000, true, 'x')`)).join(", ")}`);
    q(`UPDATE public.duels SET status = 'finished', phase = 'finished', current_round = ${scores.length}, phase_started_at = now() - interval '${agoMs} milliseconds' WHERE id = '${room}'`);
    const [a1, b1] = q(`SELECT string_agg(user_id::text, ',' ORDER BY slot) FROM public.mm_match_players WHERE match_id = '${found.match.matchId}'`).split(",") as [string, string];
    return { id: found.match.matchId, room, a: a1, b: b1, finishedMs: Date.now() - agoMs };
  }
  const status = (id: string) => q(`SELECT status FROM public.mm_matches WHERE id = '${id}'`);
  const matchesOf = (u: string) => q(`SELECT coalesce((SELECT matches FROM public.rated_profiles WHERE player_id = '${u}'), 0)`);
  const resultOf = (id: string) => JSON.parse(q(`SELECT coalesce(result, 'null'::jsonb) FROM public.mm_matches WHERE id = '${id}'`)) as Awaited<ReturnType<typeof settled>> | null;
  const settle = (id: string) => rated.settleMatch(client, id, Date.now());
  async function settled(id: string) {
    const out = await settle(id);
    if (out.state !== "settled") throw new Error(`not settled: ${out.state}`);
    return out.result;
  }
  const DAY = 86_400_000;

  /* ---------------------------------------------------------------- R1 */

  await section("R1: nobody comes back", async () => {
    const m = await finishedMatch(THREE, 5 * 60_000);
    const playing = await finishedMatch(THREE, 5 * 60_000);
    q(`UPDATE public.duels SET status = 'in_progress', phase = 'puzzle' WHERE id = '${playing.room}'`);
    const just = await finishedMatch(THREE, 5_000);
    const { runRatedSettleTask, RATED_SETTLE_CRON } = await import("../src/lib/rated/tasks/ratedSettle.server");
    await runRatedSettleTask();
    check(status(m.id) === "settled" && matchesOf(m.a) === "1" && matchesOf(m.b) === "1", `a finished match nobody returned to is settled and rated by the sweep (${status(m.id)}, ${matchesOf(m.a)})`);
    check(resultOf(m.id)?.players.map((p) => p.scores.join("/")).join(" ") === "150/70/130 60/140/80", "on its stored scores");
    check(status(playing.id) === "playing" && status(just.id) === "playing", "a match still being played is left alone, and one that has just ended is left to its players");
    await runRatedSettleTask();
    check(matchesOf(m.a) === "1", "a second sweep moves nothing");
    const vite = readFileSync("vite.config.ts", "utf8");
    check(vite.includes(`"${RATED_SETTLE_CRON}": ["rated:settle"]`) && vite.includes("./src/lib/rated/tasks/ratedSettle.task.ts"), "the sweep is on the Worker's 5-minute trigger");
  });

  await section("R1: a 25-hour outage before the ratings", async () => {
    const m = await finishedMatch(THREE, 25 * 3_600_000);
    const out = await settled(m.id);
    check(out.ratings?.ok === true && matchesOf(m.a) === "1" && matchesOf(m.b) === "1", `settled 25 hours late, it is still rated (${JSON.stringify(out.ratings?.ok ? "ok" : out.ratings)})`);
    check(q(`SELECT (abs(extract(epoch FROM finished_at) * 1000 - ${m.finishedMs}) < 5000)::text FROM public.rated_matches WHERE match_id = '${m.id}'`) === "true", "and is kept under the time it was played");
  });

  await section("R1: a 25-hour outage after the ratings", async () => {
    const m = await finishedMatch();
    const f = fault({ on: "mm_matches", method: "PATCH", containing: '"settled"', times: 1 });
    await settle(m.id);
    clearFaults();
    const moved = () => q(`SELECT string_agg(key || rating || ':' || matches, ',' ORDER BY player_id, key) FROM public.rated_ratings WHERE player_id IN ('${m.a}', '${m.b}')`);
    const before = moved();
    q(`UPDATE public.duels SET phase_started_at = phase_started_at - interval '25 hours' WHERE id = '${m.room}'`);
    const out = await settled(m.id);
    check(f.hits === 1 && before !== "" && out.ratings?.ok === true && out.ratings.players.length === 2, `the rating it already moved is found again, however late (${out.ratings?.ok ? out.ratings.status : JSON.stringify(out.ratings)})`);
    check(moved() === before && matchesOf(m.a) === "1", "and moves nobody twice");
  });

  await section("R1: an outage across a season change", async () => {
    q(`SELECT pass.set_season_dates('s1', now() - interval '20 days', now() - interval '2 hours', 'check'); SELECT pass.create_season('s2', 'Next', 'check')`);
    q(`SELECT pass.set_season_dates('s2', now() - interval '2 hours', NULL, 'check')`);
    const m = await finishedMatch(THREE, 25 * 3_600_000);
    const out = await settled(m.id);
    check(out.ratings?.ok === true && matchesOf(m.a) === "1", "a match from the season before is rated once");
    check(q(`SELECT string_agg(DISTINCT season_id, ',') FROM public.season_rated_matches WHERE match_id = '${m.id}'`) === "s1", "and is noted in the season it was played in");
  });

  await section("R1: a finish time nobody stored", async () => {
    const m = await finishedMatch(THREE, 25 * 3_600_000);
    await settle(m.id);
    const forged = { ...(sent as object), matchId: "00000000-0000-4000-9000-000000000001" };
    const answer = await recordRatedMatch(client, forged);
    check(!answer.ok && answer.reason === "bad_match", "an old finish time for a match the server never stored is refused as before");
    const shifted = { ...(sent as object), finishedAt: new Date(m.finishedMs - 3 * DAY).toISOString() };
    q(`DELETE FROM public.rated_matches WHERE match_id = '${m.id}'`);
    check(!(await recordRatedMatch(client, shifted)).ok, "and so is one that isn't the time stored");
  });

  await section("R1: late, after a later match", async () => {
    const late = await finishedMatch(THREE, 30 * 3_600_000);
    // The same two players' next match, played and settled first.
    q(`UPDATE public.mm_matches SET status = 'abandoned' WHERE id = '${late.id}'`);
    const now = await finishedMatch(THREE, 0, [late.a, late.b]);
    await settled(now.id);
    q(`UPDATE public.mm_matches SET status = 'playing' WHERE id = '${late.id}'`);
    const lastAt = () => q(`SELECT max(last_at) FROM public.rated_ratings WHERE player_id = '${late.a}'`);
    const before = lastAt();
    await settled(late.id);
    check(matchesOf(late.a) === "2" && lastAt() === before, "a match settled after a later one counts, without turning the rating's clock back");
  });

  /* ---------------------------------------------------------------- R2 */

  await section("R2: a searcher who has gone", async () => {
    const [gone, here] = [fresh(), fresh()];
    const t = Date.now();
    await rated.joinQueue(client, gone, OPTION, t - DAY);
    q(`UPDATE public.mm_queue SET joined_at = now() - interval '1 day', seen_at = now() - interval '1 minute' WHERE user_id = '${gone}'`);
    ratingOf.set(here, 1690);
    await rated.joinQueue(client, here, OPTION, t);
    const poll = await rated.pollQueue(client, here, t + 100);
    check(poll.state === "searching", `nobody is paired with a player whose app closed (${poll.state})`);
    check(poll.state === "searching" && poll.band === 50, "nor does that player widen anyone's range");
    const claim = await data.claimQueue(client, { users: [gone, here], matchId: crypto.randomUUID(), format: "bo3", choice: "mixed" });
    check(claim.data === false && q(`SELECT count(*) FROM public.mm_queue WHERE user_id IN ('${gone}', '${here}') AND match_id IS NULL`) === "2", "the pairing itself refuses too, and holds neither");
    // Their phone asks again: they are back.
    const back = await rated.pollQueue(client, gone, Date.now());
    check(back.state === "found", `and once their phone asks again they are paired as usual (${back.state})`);
  });

  await section("R2: the range shown", async () => {
    const [long, short] = [fresh(), fresh()];
    const t = Date.now();
    await rated.joinQueue(client, long, OPTION, t - 5_000);
    q(`UPDATE public.mm_queue SET rating = 1450 WHERE user_id = '${long}'`);
    ratingOf.set(short, 1650);
    await rated.joinQueue(client, short, OPTION, t);
    const poll = await rated.pollQueue(client, short, t);
    check(poll.state === "searching" && poll.band === 150, `the range shown is the one that pairs: a longer waiter's (${poll.state === "searching" ? poll.band : poll.state})`);
    await rated.leaveQueue(client, long);
    await rated.leaveQueue(client, short);
  });

  await section("R2: a long queue", async () => {
    q(`INSERT INTO public.mm_queue (user_id, format, choice, rating, placement, joined_at)
       SELECT ('00000000-0000-4000-8000-' || lpad(n::text, 12, '0'))::uuid, 'bo3', 'mixed', 2600, n % 2 = 0, now() - interval '1 hour' FROM generate_series(200, 649) n`);
    const [a, b] = [fresh(), fresh()];
    const t = Date.now();
    await rated.joinQueue(client, a, OPTION, t);
    await rated.joinQueue(client, b, OPTION, t);
    const poll = await rated.pollQueue(client, a, t + 100);
    check(poll.state === "found" && poll.match.kind === "live", `450 others waiting longer never hide the right opponent (${poll.state})`);
    q(`DELETE FROM public.mm_queue`);
  });

  /* ---------------------------------------------------------------- R3 */

  const accept = async (m: { id: string; a: string; b: string; finishedMs: number }, after = 1_000) => {
    const first = await rated.requestRematch(client, m.a, m.id, m.finishedMs + after);
    const second = await rated.requestRematch(client, m.b, m.id, m.finishedMs + after + 500);
    return [first.state, second.state] as const;
  };
  const rematches = (m: { id: string }) => q(`SELECT count(*) FROM public.mm_matches WHERE rematch_of = '${m.id}'`);
  const searching = (u: string) => q(`SELECT count(*) FROM public.mm_queue WHERE user_id = '${u}'`);

  await section("R3: a clean rematch", async () => {
    const m = await finishedMatch();
    const [first, second] = await accept(m);
    check(first === "waiting" && second === "agreed" && rematches(m) === "1" && status(m.id) === "settled", `both accept: one rematch, after the match is settled (${first}, ${second})`);
    check(searching(m.a) === "0" && searching(m.b) === "0", "and no seat is left behind in the queue");
  });

  await section("R3: the match isn't settled yet", async () => {
    const m = await finishedMatch();
    fault({ on: "round_results", method: "GET" });
    const [, second] = await accept(m).catch(() => ["threw", "threw"] as const);
    check(second !== "agreed" && rematches(m) === "0", `no rematch while the match can't be settled (${second})`);
    clearFaults();
    const later = await rated.requestRematch(client, m.a, m.id, m.finishedMs + 12_000);
    check(later.state === "agreed" && status(m.id) === "settled", `it is made once it is, though the 8 seconds to accept have passed (${later.state})`);
  });

  await section("R3: one has finished placement", async () => {
    const [a, b] = [fresh(), fresh()];
    placing.add(a).add(b);
    const m = await finishedMatch(THREE, 0, [a, b]);
    placing.delete(b);
    const [, second] = await accept(m);
    check(second === "closed" && rematches(m) === "0", `a placed player never meets one in placement (${second})`);
    placing.delete(a);
  });

  await section("R3: one is banned", async () => {
    const m = await finishedMatch();
    q(`SELECT moderation.ban('${m.a}', 7)`);
    const second = (await rated.requestRematch(client, m.a, m.id, m.finishedMs + 500), await rated.requestRematch(client, m.b, m.id, m.finishedMs + 1_000));
    check(second.state === "closed" && rematches(m) === "0", `a banned player gets no rematch (${second.state})`);
  });

  await section("R3: one has moved on", async () => {
    const m = await finishedMatch();
    await rated.requestRematch(client, m.a, m.id, m.finishedMs + 500);
    const joined = await rated.joinQueue(client, m.a, OPTION, m.finishedMs + 1_000);
    const second = await rated.requestRematch(client, m.b, m.id, m.finishedMs + 1_500);
    check(joined.ok && second.state === "waiting" && rematches(m) === "0", `a new search takes the accept back (${second.state})`);
    await rated.leaveQueue(client, m.a);

    const n = await finishedMatch();
    await rated.requestRematch(client, n.a, n.id, n.finishedMs + 500);
    q(`INSERT INTO public.mm_queue (user_id, format, choice, rating, match_id, claimed_at) VALUES ('${n.a}', 'bo3', 'mixed', 1500, gen_random_uuid(), now())`);
    const taken = await rated.requestRematch(client, n.b, n.id, n.finishedMs + 1_500);
    check(taken.state === "closed" && rematches(n) === "0" && searching(n.b) === "0", `a player already seated elsewhere can't be seated twice, and the other isn't held (${taken.state})`);
    q(`DELETE FROM public.mm_queue`);
  });

  await section("R3: four asks at once", async () => {
    const m = await finishedMatch();
    await rated.requestRematch(client, m.a, m.id, m.finishedMs + 500);
    await settle(m.id);
    const all = await Promise.all([m.b, m.a, m.b, m.a].map((u) => rated.requestRematch(client, u, m.id, m.finishedMs + 1_000)));
    check(rematches(m) === "1" && all.some((x) => x.state === "agreed") && all.every((x) => x.state !== "closed"), `four asks at once make one rematch (${all.map((x) => x.state).join()})`);
  });

  /* ---------------------------------------------------------------- R4 */

  await section("R4: a rating that can't be read", async () => {
    const m = await finishedMatch();
    await rated.requestRematch(client, m.a, m.id, m.finishedMs + 500);
    ratingFails = true;
    const failed = await rated.requestRematch(client, m.b, m.id, m.finishedMs + 1_000).then((x) => x.state, () => "threw");
    ratingFails = false;
    check(failed !== "agreed" && q(`SELECT (rematch_match_id IS NULL)::text FROM public.mm_matches WHERE id = '${m.id}'`) === "true", `a rating that can't be read reserves nothing (${failed})`);
    const again = await rated.requestRematch(client, m.a, m.id, m.finishedMs + 2_000);
    check(again.state === "agreed", `the next ask makes it (${again.state})`);
  });

  await section("R4: the maker stopped", async () => {
    const m = await finishedMatch();
    await rated.requestRematch(client, m.a, m.id, m.finishedMs + 500);
    await rated.requestRematch(client, m.b, m.id, m.finishedMs + 700).catch(() => null);
    const made = q(`SELECT rematch_match_id FROM public.mm_matches WHERE id = '${m.id}'`);
    // As a caller that stopped after reserving leaves it: an id, no match.
    q(`DELETE FROM public.mm_matches WHERE id = '${made}'`);
    q(`UPDATE public.mm_matches SET rematch_claimed_at = now() WHERE id = '${m.id}'`);
    const soon = await rated.requestRematch(client, m.a, m.id, m.finishedMs + 3_000);
    check(soon.state === "waiting", "a rematch still being made is waited for");
    q(`UPDATE public.mm_matches SET rematch_claimed_at = now() - interval '1 minute' WHERE id = '${m.id}'`);
    const later = await rated.requestRematch(client, m.a, m.id, m.finishedMs + 30_000);
    check(later.state === "agreed", `one whose maker stopped is made again (${later.state})`);
  });
  await section("R4: the maker stopped, too late", async () => {
    const m = await finishedMatch();
    q(`UPDATE public.mm_matches SET rematch_match_id = gen_random_uuid() WHERE id = '${m.id}'`);
    const late = await rated.requestRematch(client, m.b, m.id, m.finishedMs + 120_000);
    check(late.state === "closed", `and long after the match it is off, never waiting for ever (${late.state})`);
  });

  await section("a match a player was never told about", async () => {
    const [a, b] = [fresh(), fresh()];
    const t = Date.now();
    for (const u of [a, b]) await rated.joinQueue(client, u, OPTION, t);
    const found = await rated.pollQueue(client, a, t + 100);
    if (found.state !== "found") throw new Error("no match");
    // b's app closed before it heard; the match has since been called off.
    q(`UPDATE public.mm_matches SET status = 'abandoned', ended = 'abort', ended_at = now() WHERE id = '${found.match.matchId}'`);
    const joined = await rated.joinQueue(client, b, OPTION, Date.now()).catch((e: Error) => ({ ok: false, message: e.message }));
    check(joined.ok && searching(b) === "1", `they can search again (${JSON.stringify(joined)})`);
    await rated.leaveQueue(client, b);
  });

  /* ---------------------------------------------------------------- R7 */

  /* ---------------------------------------------------------------- Joe's answers of 26 Dec 2026: R5, R6 */

  await section("R5: the same two players all evening", async () => {
    const pair: [string, string] = [fresh(), fresh()];
    const paid: string[] = [];
    for (let i = 0; i < 4; i++) {
      const m = await finishedMatch([[150, 60], [140, 70]], 1_000, pair);
      await settled(m.id);
      paid.push(q(`SELECT string_agg(joules::text, '/' ORDER BY joules DESC) FROM public.rated_match_players WHERE match_id = '${m.id}'`));
      if (i === 3) check(matchesOf(pair[0]) === "3", `the fourth counts for nothing (${matchesOf(pair[0])} matches)`);
    }
    check(paid.join() === "150/100,150/100,150/100,0/0", `three paid matches, then none (${paid.join()})`);
    const other = await finishedMatch([[150, 60], [140, 70]], 1_000, [pair[0], fresh()]);
    await settled(other.id);
    check(q(`SELECT joules FROM public.rated_match_players WHERE match_id = '${other.id}' AND player_id = '${pair[0]}'`) !== "0", "someone else still pays");
    const lines = (await import("../src/lib/rated/rules")) as { REPEAT_NO_JOULES?: string };
    check(/no Joules/.test(lines.REPEAT_NO_JOULES ?? "") && readFileSync("src/components/rated/RatedMatchScreens.tsx", "utf8").includes("{REPEAT_NO_JOULES}"), "and the result says so");
  });

  /** A live match three minutes old, part way: these games played, now in this phase, each player last seen so long ago. */
  async function liveMatch(scores: number[][], round: number, phase: string, seenAgo: [number, number]) {
    const m = await finishedMatch(scores.length ? scores : [[0, 0]]);
    if (!scores.length) q(`DELETE FROM public.round_results WHERE duel_id = '${m.room}'`);
    q(`UPDATE public.duels SET status = 'in_progress', phase = '${phase}', current_round = ${round}, phase_started_at = now() - interval '90 seconds' WHERE id = '${m.room}'`);
    q(`UPDATE public.mm_matches SET created_at = now() - interval '4 minutes', intro_at = now() - interval '3 minutes' WHERE id = '${m.id}'`);
    [m.a, m.b].forEach((u, i) => seen(m.room, u, seenAgo[i]!));
    return m;
  }
  const seen = (room: string, u: string, agoS: number) =>
    q(`UPDATE public.duel_players SET joined_at = least(joined_at, now() - interval '4 minutes'), last_seen_at = now() - interval '${agoS} seconds' WHERE duel_id = '${room}' AND user_id = '${u}';
       DELETE FROM public.duel_presence WHERE duel_id = '${room}' AND user_id = '${u}'`);
  const queued = (...us: string[]) => q(`SELECT count(*) FROM public.mm_queue WHERE user_id IN (${us.map((u) => `'${u}'`).join()}) AND match_id IS NULL`);
  const unmoved = (m: { id: string; a: string; b: string }) =>
    matchesOf(m.a) === "0" && matchesOf(m.b) === "0" && q(`SELECT count(*) FROM public.pass_joules WHERE user_id IN ('${m.a}', '${m.b}')`) === "0";

  await section("R6: both phones gone", async () => {
    const m = await liveMatch([[150, 60]], 2, "puzzle", [40, 70]);
    const out = await rated.reviewDepartures(client, m.id, Date.now());
    const s = await settle(m.id);
    check(out.state === "aborted" && s.state === "aborted" && unmoved(m), `no result, though one dropped out later and one was ahead (${out.state}, ${s.state})`);
    check(queued(m.a, m.b) === "0" && q(`SELECT status FROM public.duels WHERE id = '${m.room}'`) === "finished", "the room is closed and nobody is put in the queue");
    const { readRecentAborts } = await import("../src/lib/data/rated.server");
    const waits = await Promise.all([m.a, m.b].map(async (u) => (await readRecentAborts(client, u, new Date(Date.now() - DAY).toISOString())).data.length));
    check(waits.join() === "0,0", `and neither waits longer for their next search (${waits.join()})`);
    const pub = await rated.publicSettleOutcome(client, s, m.a);
    const { abortLine } = await import("../src/lib/rated/rules");
    check(pub.state === "aborted" && /both lost connection/.test(abortLine(pub.leavers.map(() => "Sam"), false)), "each is told they both lost connection");
  });

  await section("R6: the first one back", async () => {
    const { heartbeatFn } = await import("../src/lib/duel/duel.functions");
    const m = await liveMatch([[150, 60]], 2, "puzzle", [35, 45]);
    await callServerFn(heartbeatFn, { roomId: m.room }, accountToken(m.b));
    check((await settle(m.id)).state === "aborted" && unmoved(m), `coming back first doesn't win it (${status(m.id)})`);
    const one = await liveMatch([[150, 60]], 2, "puzzle", [2, 45]);
    await callServerFn(heartbeatFn, { roomId: one.room }, accountToken(one.a));
    const s = await settle(one.id);
    check(s.state === "settled" && s.result.ending?.leavers.join() === one.b, "a player who stayed still wins against one who went");
  });

  await section("R6: already decided", async () => {
    const m = await liveMatch([[150, 60], [140, 70]], 2, "reveal", [40, 70]);
    const { runRatedSettleTask } = await import("../src/lib/rated/tasks/ratedSettle.server");
    seen(m.room, m.a, 100);
    seen(m.room, m.b, 130);
    const undecided = await liveMatch([[150, 60]], 2, "puzzle", [100, 130]);
    const here = await liveMatch([[150, 60]], 2, "puzzle", [5, 6]);
    await runRatedSettleTask();
    const r = resultOf(m.id);
    check(status(m.id) === "settled" && r?.winner === "a" && !r.ending && matchesOf(m.a) === "1", `2–0 up when both went: the win stands and is rated, by the sweep (${status(m.id)}, ${r?.winner})`);
    check(status(undecided.id) === "abandoned" && unmoved(undecided), `an undecided one everyone left is closed by the sweep (${status(undecided.id)})`);
    check(status(here.id) === "playing", "a match still being played is left alone");
    // Each had sent in the deciding game, and nobody was there to reveal it.
    const sent2 = await liveMatch([[150, 60], [140, 70]], 2, "puzzle", [100, 130]);
    await settle(sent2.id);
    check(status(sent2.id) === "settled" && matchesOf(sent2.a) === "1", `a deciding game both had sent in counts (${status(sent2.id)})`);
    const level = await liveMatch([[150, 60], [60, 150], [100, 100]], 3, "reveal", [100, 130]);
    await settle(level.id);
    check(status(level.id) === "settled", `every game played and level: it ends on its games (${status(level.id)})`);
  });

  await section("R6: one pressed Leave, then the other's phone went quiet", async () => {
    // b dropped out first and a pressed Leave after: a is the one seen last, and the one who chose to go.
    const m = await liveMatch([[150, 60]], 2, "puzzle", [40, 70]);
    q(`UPDATE public.mm_match_players SET left_at = now() - interval '40 seconds' WHERE match_id = '${m.id}' AND user_id = '${m.a}'`);
    const s = await settle(m.id);
    check(s.state === "settled" && s.result.ending?.leavers.join() === m.a, `the one who pressed Leave loses, though the other went quiet first (${s.state === "settled" ? s.result.ending?.leavers.join() === m.a : s.state})`);
    const both = await liveMatch([[150, 60]], 2, "puzzle", [40, 70]);
    q(`UPDATE public.mm_match_players SET left_at = now() - interval '40 seconds' WHERE match_id = '${both.id}'`);
    check((await settle(both.id)).state === "aborted" && unmoved(both), "both pressed Leave: no result");
  });

  await section("R6: a result that can't be read", async () => {
    const m = await liveMatch([[150, 60], [140, 70]], 2, "reveal", [40, 70]);
    const f = fault({ on: "round_results", method: "GET", times: 1 });
    await rated.reviewDepartures(client, m.id, Date.now()).catch(() => {});
    clearFaults();
    check(f.hits === 1 && status(m.id) === "playing", `a failed read never cancels a match that was won (${status(m.id)})`);
  });

  await section("R6: both gone before it began", async () => {
    const m = await liveMatch([], 1, "starting", [100, 130]);
    q(`UPDATE public.mm_matches SET intro_at = now() - interval '30 seconds' WHERE id = '${m.id}'`);
    await rated.reviewDepartures(client, m.id, Date.now());
    check(status(m.id) === "abandoned" && queued(m.a, m.b) === "0", `cancelled, and nobody absent is searching (${status(m.id)}, ${queued(m.a, m.b)} queued)`);
  });

  await section("R7: a claim taken over", async () => {
    const m = await finishedMatch();
    const first = (await data.claimSettle(client, m.id, new Date().toISOString())).data!;
    q(`UPDATE public.mm_matches SET settling_at = settling_at - interval '1 minute' WHERE id = '${m.id}'`);
    const second = (await data.claimSettle(client, m.id, new Date().toISOString())).data!;
    const mark = data.markSettled as unknown as (...a: unknown[]) => Promise<{ data: boolean }>;
    const stale = await mark(client, m.id, first, { stale: true }, new Date().toISOString());
    check(!!second && second !== first && stale.data === false && status(m.id) === "settling", "a settler whose claim was taken over stores nothing");
    q(`UPDATE public.mm_matches SET status = 'playing', settling_at = NULL, result = NULL WHERE id = '${m.id}'`);
    check((await settled(m.id)).players.length === 2, "and the match settles as usual");
  });

  await section("R7: the report and the rating", async () => {
    const m = await finishedMatch();
    fault({ on: "mm_matches", method: "PATCH", containing: '"settled"', times: 1 });
    await settle(m.id);
    clearFaults();
    // What the room holds has changed since the match was rated.
    q(`UPDATE public.round_results SET score = 0 WHERE duel_id = '${m.room}' AND player_slot = 1`);
    const out = await settled(m.id);
    check(out.players[0]!.scores.join("/") === "150/70/130" && out.players[0]!.gamesWon === 2 && out.winner === "a", `the report shows the scores the match was rated on (${out.players[0]!.scores.join("/")}, ${out.winner})`);
  });

  /* ---------------------------------------------------------------- R8 */

  await section("R8: a long career", async () => {
    const [a, b] = [fresh(), fresh()];
    // 60 old matches each, 40 of them against each other, with the REST layer answering at most 20 rows a read.
    q(`WITH m AS (INSERT INTO public.mm_matches (id, format, choice, kind, status, created_at, result)
         SELECT ('00000000-0000-4000-a000-' || lpad(n::text, 12, '0'))::uuid, 'bo3', 'mixed', 'live', 'settled', now() - interval '30 days' + n * interval '1 minute', '{"winner": "a"}'::jsonb
           FROM generate_series(1, 40) n RETURNING id)
       INSERT INTO public.mm_match_players (match_id, user_id, slot, rating_before) SELECT id, '${a}'::uuid, 1, 1500 FROM m UNION ALL SELECT id, '${b}'::uuid, 2, 1500 FROM m`);
    const t = Date.now();
    for (const u of [a, b]) await rated.joinQueue(client, u, OPTION, t);
    const found = await rated.pollQueue(client, a, t + 100);
    if (found.state !== "found") throw new Error("no match");
    capRows(20);
    const open = await data.readOpenMatchIds(client, a);
    const record = await rated.headToHead(client, a, b);
    capRows(null);
    check(open.data.join() === found.match.matchId, `the match being played is found behind 40 older ones (${open.data.length})`);
    check(record.played === 40 && record.wins === 40, `and every match against an opponent is counted (${record.played})`);
    q(`UPDATE public.mm_matches SET status = 'abandoned' WHERE id = '${found.match.matchId}'`);
  });

  /* ---------------------------------------------------------------- R9 */

  await section("R9: level on games", async () => {
    // One game each and one shared; slot 1 is ahead on points.
    const m = await finishedMatch([[150, 60], [70, 140], [100, 100]]);
    const out = await settled(m.id);
    const rows = out.ratings?.ok ? out.ratings.players.map((p) => p.result).join() : "unrated";
    check(rows === "draw,draw" && out.winner === "draw", `rated a draw, and the report says a draw (${rows}, ${out.winner})`);
    check((out as { tiebreak?: string }).tiebreak === "a", "who was ahead on points is kept beside it");
    const won = await finishedMatch([[150, 60], [70, 140], [101, 100]]);
    const outright = await settled(won.id);
    check(outright.winner === "a" && !("tiebreak" in outright), "a match won outright has a winner and no tiebreak");
  });

  /* ---------------------------------------------------------------- R10 */

  await section("R10: a rival outside the twenty met most", async () => {
    const { theirCareer } = await import("../src/lib/rated/career.server");
    const { publicIdOf } = await import("../src/lib/identity/publicIds.server");
    const [me, them] = [fresh(), fresh()];
    const others = Array.from({ length: 21 }, (_, i) => uid(600 + i));
    const match = (n: number, rival: string, result: string) => {
      const id = `00000000-0000-4000-b000-${String(n).padStart(12, "0")}`;
      return `INSERT INTO public.rated_matches (match_id, finished_at, uk_day, format, choice, result, outcome) VALUES ('${id}', now() - interval '${n} hours', current_date, '{"kind":"duel","bestOf":3}', 'mixed', '{}', '[]');
        INSERT INTO public.rated_match_players (match_id, player_id, side, result, counted, moved, finished_at) VALUES ('${id}', '${me}', 'live', '${result}', true, true, now() - interval '${n} hours'), ('${id}', '${rival}', 'live', 'loss', true, true, now() - interval '${n} hours');`;
    };
    q(`SET session_replication_role = replica; ${others.flatMap((o, i) => [match(i * 2 + 1, o, "win"), match(i * 2 + 2, o, "win")]).join("")}${match(500, them, "win")}`);
    const page = await theirCareer(client, me, (await publicIdOf(client, them))!, Date.now());
    const met = page.ok && page.career.kind === "theirs" ? page.career.met : null;
    check(met?.played === 1 && met.wins === 1, `one match against them is on their page (${met ? `${met.wins} of ${met.played}` : "none"})`);
  });

  /* ---------------------------------------------------------------- R11 */

  await section("R11: the placement reveal", async () => {
    const { revealOf } = await import("../src/lib/rated/w3Binding");
    const tier = { tier: "gold", label: "Gold II", division: 2 };
    const change = { tier: { before: null, after: tier }, joulz: { before: null, after: 1612.4 }, changes: [{ key: "puzzles", before: 1580, after: 1601, delta: 21 }], placement: { of: 3 } } as never;
    const pools = { puzzles: { status: "rated", rating: 1700, matches: 9 }, arcade: { status: "rated", rating: 1300, matches: 4 } };
    const rungs = [{ tier: "bronze", share: 0.5 }, { tier: "gold", share: 0.5 }] as never;
    const score = { won: 2, lost: 1 };
    const then = revealOf(change, { joulz: 1612, pools } as never, rungs, score);
    check(then?.puzzles?.rating === 1700 && then.arcade?.matches === 4 && then.betterThan !== null, "while the rating is still the one the match left, today's sides and share are its own");
    const later = revealOf(change, { joulz: 1650, pools } as never, rungs, score);
    check(later?.puzzles?.rating === 1601 && later.puzzles.matches === null && later.arcade === null && later.betterThan === null && later.won === 2, `after another match: the stored side, and nothing from today (${JSON.stringify(later?.puzzles)}, ${JSON.stringify(later?.arcade)})`);
    check(/known\.length === change\.placement\.of/.test(readFileSync("src/lib/rated/w3Binding.ts", "utf8")), "and the wins and losses show for a season's three placement matches as for the first five");
  });

  /* ---------------------------------------------------------------- E6 */

  await section("E6: the Joules really credited", async () => {
    q(`SELECT pass.start_test_season('reliability-ranked-check'); UPDATE public.pass_seasons SET starts_at = now() - interval '2 days' WHERE id = 'test'`);
    const joules = async (id: string, u: string) => {
      const out = await rated.publicSettleOutcome(client, await settle(id), u);
      if (out.state !== "settled" || !out.result.ratings?.ok) throw new Error("not settled and rated");
      const { publicIdOf } = await import("../src/lib/identity/publicIds.server");
      const [mine, theirs] = [await publicIdOf(client, u), out.result.ratings.players];
      const p = theirs.find((x) => x.playerId === mine)!;
      return { amount: p.joules, owed: p.joulesOwed === true };
    };
    const ledger = (m: { id: string }, u: string) => q(`SELECT coalesce((SELECT amount::text FROM public.pass_joules WHERE user_id = '${u}' AND source_key = 'rated_match:${m.id}:${u}'), 'none')`);
    const m = await finishedMatch();
    const paid = await joules(m.id, m.a);
    check(paid.amount === 150 && ledger(m, m.a) === "150" && !paid.owed, `under the day's cap: the match's own amount (${paid.amount}, ${ledger(m, m.a)})`);
    const capped = await finishedMatch();
    const epoch = q(`SELECT floor(extract(epoch FROM starts_at) * 1000)::bigint FROM public.pass_seasons WHERE id = 'test'`);
    q(`INSERT INTO public.pass_joules (season_id, epoch, user_id, source_key, kind, uk_day, at, base, amount) VALUES ('test', ${epoch}, '${capped.a}', 'check:cap', 'rated', (now() AT TIME ZONE 'Europe/London')::date, now(), 50000, 50000)`);
    const half = await joules(capped.id, capped.a);
    check(half.amount === 75 && ledger(capped, capped.a) === "75", `past the day's cap: the 75 credited, not the match's 150 (${half.amount}, ${ledger(capped, capped.a)})`);
    const late = await finishedMatch();
    fault({ on: "rpc/pass_credit_joules" });
    const owed = await joules(late.id, late.a);
    clearFaults();
    check(owed.amount === 0 && owed.owed, `a credit that failed: nothing yet, and on its way (${JSON.stringify(owed)})`);
    const { payOwedRewards } = await import("../src/lib/economy/owedRewards.server");
    await payOwedRewards(client, { userId: late.a, kinds: ["joules"] });
    const then = await joules(late.id, late.a);
    check(then.amount === 150 && !then.owed, `and once it is paid, the result says so (${JSON.stringify(then)})`);
    const shut = await finishedMatch();
    q(`DELETE FROM shop.testers WHERE user_id = '${shut.a}'`);
    const none = await joules(shut.id, shut.a);
    check(none.amount === 0 && !none.owed, `no pass open to them: no Joules said (${JSON.stringify(none)})`);
  });

  /* ---------------------------------------------------------------- E11 */

  await section("E11: a deleted opponent", async () => {
    const m = await finishedMatch();
    await settle(m.id);
    q(`UPDATE public.mm_matches SET result = jsonb_set(result, '{ending}', jsonb_build_object('kind', 'forfeit', 'leavers', jsonb_build_array('${m.b}'))) WHERE id = '${m.id}'`);
    const stored = q(`SELECT md5(result::text) FROM public.mm_matches WHERE id = '${m.id}'`);
    q(`DELETE FROM auth.users WHERE id = '${m.b}'`);
    const look = async () => {
      const [view, out] = [await rated.matchView(client, m.id, m.a, Date.now()), await rated.publicSettleOutcome(client, await settle(m.id), m.a)];
      if (!view || out.state !== "settled") throw new Error("no report");
      const r = out.result;
      return [view.players[1]!.playerId, r.players[1]!.playerId, r.ending?.leavers[0], r.ratings?.ok ? r.ratings.players.find((p) => p.result === "loss")?.playerId : "unrated"];
    };
    const ids = [...(await look()), ...(await look())];
    check(ids.every((id) => !!id && id === ids[0]) && ids[0] !== m.b, `the match, its result, its leaver and its rating name one stranger, every time (${new Set(ids).size} name${new Set(ids).size === 1 ? "" : "s"})`);
    check(q(`SELECT md5(result::text) FROM public.mm_matches WHERE id = '${m.id}'`) === stored, "and the stored result isn't touched");
  });
});
