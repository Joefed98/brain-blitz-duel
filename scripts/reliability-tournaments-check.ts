/**
 * reliability-tournaments-check (ranked and economy fixes, 26 Dec 2026; docs/audit-dec26/ranked-economy-fixes.md): the
 * tournament findings of the Dec 26 audit, each on the real server code over a local PostgreSQL with every migration
 * applied. Failures and Supabase's row limit are switched on by scripts/fixtures/dbFaults.ts. No browser.
 *
 * What it proves:
 * - T12: an event has one final table: a second, different finish stores nothing, a cancelled event none at all, and
 *   the finished boards show the stored places;
 * - T1: finishing a Score Attack pays its 150 Joules once and is never a friend challenge;
 * - T2: an entry that waits past the close, or past the field being taken, is refused and not charged; the fourth Arena
 *   entry arriving as the Arena would be called off keeps it on;
 * - T3: a player banned while searching is put into no duel; one banned by the time an event finishes has no place, prize
 *   or Joules for it and everyone below moves up; a banned player starts no Score Attack run;
 * - T4: only the first three duels between the same two players in an Arena score or pay, and its prizes need four who
 *   each played a duel;
 * - T10: a Score Attack too small for any prize gives every entry back once, coins or ticket, places kept;
 * - T5, T6: a duel's Joules are owed by the write that settles it, its run of games follows the duel's own winners, and
 *   an event is paid only when every badge is in, however late;
 * - T7: a Cup's two paid marks agree in the end, and its Joules are for the day it finished;
 * - T8: fields past Supabase's 1,000 rows are read whole.
 *
 *   bun scripts/reliability-tournaments-check.ts
 */
import { spawn } from "node:child_process";
import { join } from "node:path";

import * as faults from "./fixtures/dbFaults";
import { runReliability, uid } from "./fixtures/reliabilityHarness";
import { postgresBin } from "./server-fn-harness";

const { clearFaults, fault } = faults;

await runReliability("reliability-tournaments-check", "one final table, one payment, no entry charged without a seat, nothing owed forgotten and no field cut short.", async ({ check, section, q, db }) => {
  const server = await import("../src/lib/tournaments/tournaments.server");
  const flow = await import("../src/lib/tournaments/eventsFlow.server");
  const platform = await import("../src/lib/tournaments/platform.server");
  const rules = await import("../src/lib/tournaments/rules");
  const data = await import("../src/lib/data/tournaments.server");
  const events = await import("../src/lib/data/tournamentEvents.server");
  const async_ = await import("../src/lib/data/async.server");
  const pass = await import("../src/lib/pass/pass.server");
  const { payOwedRewards } = await import("../src/lib/economy/owedRewards.server");
  const { setRatingsBackend } = await import("../src/lib/rated/ratingsAdapter.server");
  const { adminDb } = await import("../src/lib/data/db.server");
  const client = await adminDb();
  const { BANNED_MESSAGE } = await import("../src/lib/safety/reports");
  /** A UK day's key, so many days from today (inside the pass season set below). */
  const dayKey = (days: number) => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/London" }).format(new Date(Date.now() + days * 86_400_000));
  const ON = { ...rules.TOURNAMENT_SWITCHES, kinds: { ...rules.TOURNAMENT_SWITCHES.kinds, category_cup: true } };

  const USERS = Array.from({ length: 90 }, (_, i) => uid(i + 1));
  const list = (us: readonly string[]) => `ARRAY[${us.map((u) => `'${u}'`).join(",")}]::uuid[]`;
  q(`INSERT INTO auth.users (id, is_anonymous, email) SELECT u, false, u || '@example.test' FROM unnest(${list(USERS)}) u`);
  q(`SET session_replication_role = replica; INSERT INTO public.profiles (user_id, username, username_key, colour, date_of_birth, player_number)
     SELECT u, 'Tour_' || n, 'tour_' || n, 1, DATE '1990-01-01', n + 20 FROM unnest(${list(USERS)}) WITH ORDINALITY AS t(u, n)`);
  q(`INSERT INTO shop.testers (user_id, note) SELECT u, 'reliability-tournaments-check' FROM unnest(${list(USERS)}) u ON CONFLICT DO NOTHING`);
  q(`SELECT pass.set_season_dates('s1', now() - interval '3 days', NULL, 'reliability-tournaments-check')`);
  setRatingsBackend({
    matchRating: async () => ({ rating: 1500, placement: false }),
    recordRatedMatch: async () => {
      throw new Error("tournaments must never record a rated match");
    },
    startingRating: 1500,
    beginnerMax: 1500,
  });
  let next = 0;
  const fresh = (n: number) => USERS.slice(next, (next += n));
  const one = () => fresh(1)[0]!;
  const row = async (id: string) => (await data.readEvent(client, id)).data!;
  const status = (id: string) => q(`SELECT status FROM public.tournament_events WHERE id = '${id}'`);
  const joules = (u: string) => q(`SELECT coalesce(string_agg(kind || ':' || base, ',' ORDER BY kind, base), '-') FROM public.pass_joules WHERE user_id = '${u}' AND kind <> 'weekly'`);
  const badges = (u: string) => q(`SELECT coalesce(string_agg(badge, ',' ORDER BY badge), '-') FROM public.player_badges WHERE user_id = '${u}'`);
  const balance = (u: string) => Number(q(`SELECT coalesce((SELECT balance FROM public.coin_wallets WHERE user_id = '${u}'), 0)`));
  /** An event stored and live with these free entries. */
  const liveWith = async (id: string, users: readonly string[]) => {
    const ev = rules.scheduledEvent(id, ON)!;
    await data.ensureEventRow(client, ev);
    q(`INSERT INTO public.tournament_entries (event_id, user_id, entry) SELECT '${id}', u, 'free' FROM unnest(${list(users)}) u`);
    q(`UPDATE public.tournament_events SET status = 'live', entrants = ${users.length} WHERE id = '${id}'`);
    return ev;
  };
  const place = (user_id: string, n: number, total = 100) => ({ user_id, place: n, points: 2, total, tie_ms: 1 });
  const placesOf = (id: string) => q(`SELECT coalesce(string_agg(place || ':' || right(user_id::text, 3), ',' ORDER BY place, user_id), '-') FROM public.tournament_results WHERE event_id = '${id}'`);
  /** Holds an event's row for `ms` from another connection, as a tick part way through its own write does. */
  const holdRow = async (id: string, ms: number) => {
    const child = spawn(join(postgresBin()!, "psql"), ["-h", db.socketDir, "-U", "postgres", "-d", "postgres", "-X", "-q", "-tA", "-c",
      `DO $h$ BEGIN PERFORM 1 FROM public.tournament_events WHERE id = '${id}' FOR UPDATE; PERFORM pg_advisory_lock_shared(4242); PERFORM pg_sleep(${ms / 1000}); END $h$`]);
    const done = new Promise<void>((resolve) => child.on("close", () => resolve()));
    while (q(`SELECT count(*) FROM pg_locks WHERE locktype = 'advisory' AND objid = 4242`) === "0") await new Promise((r) => setTimeout(r, 15));
    return { done };
  };

  /* ---------------------------------------------------------------- T12 */

  await section("T12: one final table", async () => {
    const [a, b, c] = fresh(3) as [string, string, string];
    const id = "arena:2026-12-03:1300";
    await liveWith(id, [a, b, c]);
    const first = await data.finishRpc(client, id, [place(a, 1), place(b, 2)]);
    const kept = placesOf(id);
    const second = await data.finishRpc(client, id, [place(c, 1), place(a, 2)]);
    check(first.data === true && second.data === false && placesOf(id) === kept, `a second finisher with another table stores nothing (${placesOf(id)})`);
    const again = await data.finishRpc(client, id, [place(a, 1), place(b, 2)]);
    check(again.data === false && placesOf(id) === kept, "the same table sent again changes nothing");
    const cancelled = await data.cancelEventRpc(client, id, "late");
    check(cancelled.data?.status === "not_cancellable" && status(id) === "finished", "a finished event can't be called off");
    const id2 = "arena:2026-12-03:2000";
    await liveWith(id2, [a, b]);
    q(`UPDATE public.tournament_events SET status = 'scheduled' WHERE id = '${id2}'`);
    await data.cancelEventRpc(client, id2, "too_few");
    const late = await data.finishRpc(client, id2, [place(a, 1)]);
    check(late.data === false && placesOf(id2) === "-" && status(id2) === "cancelled", `a called-off event takes no results (${placesOf(id2)})`);
    const id3 = "arena:2026-12-04:1300";
    await liveWith(id3, [a, b]);
    const tied = await data.finishRpc(client, id3, [place(a, 1), place(b, 1)]);
    check(tied.error !== null && placesOf(id3) === "-" && status(id3) === "live", "two players on one place are refused, and the event stays open to finish properly");
  });

  await section("T12: finished boards show the stored places", async () => {
    const [a, b] = fresh(2) as [string, string];
    const id = "arena:2026-12-04:2000";
    const ev = await liveWith(id, [a, b]);
    q(`INSERT INTO public.tournament_arena_players (event_id, user_id, points, wins, played, score_total) VALUES ('${id}', '${a}', 4, 2, 2, 300), ('${id}', '${b}', 0, 0, 2, 100)`);
    await data.finishRpc(client, id, [{ ...place(a, 1), points: 4 }, { ...place(b, 2), points: 0 }]);
    q(`UPDATE public.tournament_arena_players SET points = 10, wins = 5 WHERE event_id = '${id}' AND user_id = '${b}'`);
    const board = await server.arenaBoard(client, a, id, ev.endsAt + 60_000);
    check(board?.me?.place === 1 && board.rows.map((r) => `${r.place}:${r.points}`).join() === "1:4,2:0", `Arena: ${board?.rows.map((r) => `${r.place}:${r.points}`).join()}`);

    const sid = "score_attack:2026-12-04";
    const sev = await liveWith(sid, [a, b]);
    const room = await server.scoreAttackRoom(client, await row(sid));
    const attempt = (u: string, total: number) =>
      q(`INSERT INTO public.async_attempts (room_id, user_id, display_name, started_at, finished_at, rounds_done, total_score, tie_ms) VALUES ('${room.id}', '${u}', 'P', '${new Date(sev.startsAt).toISOString()}', '${new Date(sev.startsAt + 1000).toISOString()}', 0, ${total}, 10)`);
    attempt(a, 500);
    attempt(b, 400);
    await data.finishRpc(client, sid, [place(a, 1, 500), place(b, 2, 400)]);
    q(`UPDATE public.async_attempts SET total_score = 900 WHERE room_id = '${room.id}' AND user_id = '${b}'`);
    const sb = await server.scoreAttackBoard(client, b, sid, sev.endsAt + 60_000);
    check(sb?.me?.place === 2 && sb.me.total === 400 && sb.rows.map((r) => `${r.place}:${r.total}`).join() === "1:500,2:400", `Score Attack: ${sb?.rows.map((r) => `${r.place}:${r.total}`).join()}, me ${sb?.me?.place}`);
  });

  /* ---------------------------------------------------------------- T1 */

  await section("T1: a Score Attack is paid once", async () => {
    const u = one();
    const finishedAt = Date.now() - 3_600_000;
    const roomOf = (kind: string, key: string) =>
      q(`INSERT INTO public.async_rooms (kind, room_key, day, seed, round_count, round_order, opens_at, closes_at) VALUES ('${kind}', '${key}', ${kind === "challenge" ? "NULL" : "CURRENT_DATE"}, 1, 2, '["sudoku","flow"]', now() - interval '1 day', now() + interval '1 day') RETURNING id`);
    const play = (roomId: string) => {
      const id = q(`INSERT INTO public.async_attempts (room_id, user_id, display_name, started_at, finished_at, rounds_done, total_score) VALUES ('${roomId}', '${u}', 'P', '${new Date(finishedAt - 60_000).toISOString()}', '${new Date(finishedAt).toISOString()}', 2, 300) RETURNING id`);
      for (const n of [1, 2])
        q(`INSERT INTO public.async_results (attempt_id, room_id, user_id, round_number, score, started_at, answered, answered_at) VALUES ('${id}', '${roomId}', '${u}', ${n}, 150, '${new Date(finishedAt - 50_000).toISOString()}', true, '${new Date(finishedAt).toISOString()}')`);
    };
    play(roomOf("score_attack", "score_attack:check"));
    await pass.creditTournamentJoules(client, { userId: u, eventId: "score_attack:check", kind: "finished", atMs: finishedAt });
    for (let i = 0; i < 2; i++) await pass.passViewFor(client, u, Date.now(), true);
    check(joules(u) === "tournament:150", `one finish, two looks at the pass: ${joules(u)}`);
    const activity = JSON.parse(q(`SELECT public.pass_activity('${u}', now() - interval '2 days', now())`)) as { kind: string; game: string | null }[];
    const rounds = pass.playedGames(pass.countableActivity(activity as never)).filter((g) => (g.mode as string) === "score_attack");
    check(rounds.length === 2, `its games still count for the weekly challenges (${activity.map((x) => x.kind).join()})`);
    play(roomOf("challenge", "check-challenge"));
    await pass.passViewFor(client, u, Date.now(), true);
    check(joules(u) === "challenge:100,tournament:150", `a friend challenge is still paid its own 100 (${joules(u)})`);
  });

  /* ---------------------------------------------------------------- T2 */

  const CUP = "category_cup:2027-03-06:1900";
  await section("T2: an entry that waits past the close", async () => {
    const [u, v] = fresh(2) as [string, string];
    for (const x of [u, v]) q(`SELECT public.economy_credit('${x}', 1000, 'admin_adjustment', NULL, NULL, 'seed:${x}')`);
    const ev = rules.scheduledEvent(CUP, ON)!;
    const ok = await server.enterEvent(client, v, { eventId: CUP, entry: "coins" }, ev.startsAt - 60_000, ON);
    check(ok.ok && balance(v) === 850, "a minute before the close: entered and charged");
    const hold = await holdRow(CUP, 1_500);
    const held = await server.enterEvent(client, u, { eventId: CUP, entry: "coins" }, ev.entryClosesAt - 700, ON);
    await hold.done;
    check(!held.ok && held.reason === "closed" && balance(u) === 1000, `an entry that got its turn after the close is refused and not charged (${held.ok ? "entered" : held.reason}, ${balance(u)})`);
  });

  await section("T2: the field taken and entry closed in one write", async () => {
    const users = fresh(17);
    for (const x of users) q(`SELECT public.economy_credit('${x}', 1000, 'admin_adjustment', NULL, NULL, 'seed:${x}')`);
    const id = "category_cup:2027-03-13:1900";
    const ev = rules.scheduledEvent(id, ON)!;
    for (const x of users.slice(0, 16)) await server.enterEvent(client, x, { eventId: id, entry: "coins" }, ev.startsAt - 60_000, ON);
    // The field is taken while a last entry is on its way: the start reads who is in, then the entry gets its turn.
    const f = fault({ on: "tournament_seeds", method: "POST", times: 1 });
    await flow.advanceBigEvent(client, await row(id), ev.startsAt + 1_000).catch(() => {});
    const { data: late } = await data.enterRpc(client, { eventId: id, userId: users[16]!, entry: "coins", coins: 150 });
    clearFaults();
    check(f.hits === 1 && late?.status === "closed" && balance(users[16]!) === 1000, `an entry after the field was taken is refused and not charged (${late?.status}, ${balance(users[16]!)})`);
    flow.setBigRoomMaker(async () => {
      throw new Error("no rooms in this check");
    });
    await flow.advanceBigEvent(client, await row(id), ev.startsAt + 2_000).catch(() => {});
    flow.setBigRoomMaker(null);
    const seats = q(`SELECT count(*) || ':' || (SELECT count(*) FROM public.tournament_entries WHERE event_id = '${id}') FROM public.tournament_seeds WHERE event_id = '${id}'`);
    check(seats === "16:16", `everyone entered has a seat (${seats})`);
  });

  await section("T2: the fourth entry as the Arena would be called off", async () => {
    const users = fresh(4);
    const id = "arena:2026-12-05:1300";
    const ev = rules.scheduledEvent(id)!;
    for (const x of users.slice(0, 3)) await server.enterEvent(client, x, { eventId: id, entry: "free" }, ev.startsAt - 60_000);
    const seen = await row(id);
    await server.enterEvent(client, users[3]!, { eventId: id, entry: "free" }, ev.startsAt - 10);
    await server.advanceEvent(client, seen, ev.startsAt + 10);
    check(status(id) === "live", `four are in: it plays (${status(id)})`);
    const short = "arena:2026-12-05:2000";
    const sev = rules.scheduledEvent(short)!;
    for (const x of users.slice(0, 3)) await server.enterEvent(client, x, { eventId: short, entry: "free" }, sev.startsAt - 60_000);
    await server.advanceEvent(client, await row(short), sev.startsAt + 10);
    check(status(short) === "cancelled", "three are in: still called off");
  });

  /* ---------------------------------------------------------------- T3, T5, T6 */

  await section("T3: banned while searching", async () => {
    const users = fresh(4);
    const [a, b, c] = users as [string, string, string, string];
    const id = "arena:2026-12-06:1300";
    const ev = await liveWith(id, users);
    const t = ev.startsAt + 5_000;
    await server.arenaReady(client, a, id, t);
    q(`SELECT moderation.ban('${a}', 7)`);
    const met = await server.arenaReady(client, b, id, t + 100);
    check(met.state === "searching" && q(`SELECT count(*) FROM public.tournament_arena_duels WHERE event_id = '${id}'`) === "0", `the next player isn't given a banned opponent (${met.state})`);
    const mine = await server.arenaPoll(client, a, id, t + 200);
    check(mine.state === "idle" || mine.state === "closed", `and the banned player is out of the search (${mine.state})`);
    const fine = await server.arenaReady(client, c, id, t + 300);
    check(fine.state === "duel", "two players in good standing still pair");
  });

  /** One duel between two entrants, its room finished with these scores and times left (a is the first to search). */
  const duel = async (id: string, a: string, b: string, at: number, games: [number, number, number, number][]) => {
    await server.arenaReady(client, a, id, at);
    const met = await server.arenaReady(client, b, id, at + 100);
    if (met.state !== "duel") throw new Error(`no duel: ${met.state}`);
    const d = (await data.readArenaDuel(client, met.duel.duelId)).data!;
    const rows = games.flatMap(([sa, sb, la, lb], i) => [`('${d.duel_id}', 1, ${i + 1}, ${sa}, ${la}, true, 'x')`, `('${d.duel_id}', 2, ${i + 1}, ${sb}, ${lb}, true, 'x')`]);
    q(`INSERT INTO public.round_results (duel_id, player_slot, round_number, score, ms_remaining, is_correct, answer) VALUES ${rows.join(", ")}`);
    q(`UPDATE public.duels SET status = 'finished', phase = 'finished', current_round = ${games.length}, phase_started_at = now() WHERE id = '${d.duel_id}'`);
    return d;
  };

  await section("T5: the run of games follows the duel", async () => {
    const users = fresh(4);
    const [a, b] = users as [string, string, string, string];
    const id = "arena:2026-12-06:2000";
    const ev = await liveWith(id, users);
    // Game 1 is level on score and b was faster: a drawn game, though not by the clock.
    const d = await duel(id, a, b, ev.startsAt + 5_000, [[100, 100, 1_000, 9_000], [150, 50, 1_000, 1_000], [150, 50, 1_000, 1_000]]);
    await server.arenaPoll(client, a, id, ev.startsAt + 60_000);
    const runs = q(`SELECT string_agg(best_game_streak::text, ',' ORDER BY best_game_streak DESC) FROM public.tournament_arena_players WHERE event_id = '${id}' AND user_id IN ('${a}', '${b}')`);
    check(runs === "2,0" && q(`SELECT winner FROM public.tournament_arena_duels WHERE id = '${d.id}'`) === "a", `a drawn game adds to nobody's run (${runs})`);
  });

  await section("T6: a duel's Joules are owed by the write that settles it", async () => {
    const users = fresh(4);
    const [a, b, c, d] = users as [string, string, string, string];
    const id = "arena:2026-12-07:1300";
    const ev = await liveWith(id, users);
    const now = Date.now();
    const first = await duel(id, a, b, ev.startsAt + 5_000, [[150, 50, 1, 1], [150, 50, 1, 1]]);
    await server.loadTimeHelper();
    // The settle went in and the server stopped before it could do anything more.
    const f1 = fault({ on: "rpc/tournament_arena_settle", mode: "lost" });
    const f2 = fault({ on: "rpc/tournament_arena_settle_owed", mode: "lost" });
    await server.settleArenaDuel(client, first, now).catch(() => {});
    clearFaults();
    check(f1.hits + f2.hits > 0 && joules(a) === "-", "the server stopped once the duel was settled: nothing paid yet");
    await server.settleArenaDuel(client, (await data.readArenaDuel(client, first.id)).data!, now + 1_000);
    await payOwedRewards(client, { kinds: ["joules", "badge"] as never });
    await payOwedRewards(client, { kinds: ["joules", "badge"] as never });
    check(joules(a) === "tournament:100" && joules(b) === "tournament:100", `the hourly job pays both, once (${joules(a)}, ${joules(b)})`);
    // Arena Ace, eight games in a row, its badge write refused: owed, then paid.
    q(`UPDATE public.tournament_arena_players SET game_streak = 6, best_game_streak = 6 WHERE event_id = '${id}' AND user_id = '${c}'`);
    q(`INSERT INTO public.tournament_arena_players (event_id, user_id, game_streak, best_game_streak) VALUES ('${id}', '${c}', 6, 6) ON CONFLICT DO NOTHING`);
    const second = await duel(id, c, d, ev.startsAt + 100_000, [[150, 50, 1, 1], [150, 50, 1, 1]]);
    const f3 = fault({ on: "rpc/badge_award" });
    await server.settleArenaDuel(client, second, now + 2_000);
    clearFaults();
    check(f3.hits > 0 && badges(c) === "-", "Arena Ace's badge refused: not in yet");
    await payOwedRewards(client, { kinds: ["joules", "badge"] as never });
    check(badges(c) === "arena-ace" && badges(d) === "-" && joules(c) === "tournament:100", `and given by the hourly job, to the player who earned it (${badges(c)})`);
    check(q(`SELECT count(*) FROM public.owed_rewards`) === "0", "nothing is left owed");
  });

  await section("T6: an event is paid when all of it is in", async () => {
    const users = fresh(5);
    const [a, b] = users as [string, string];
    const id = "arena:2026-12-07:2000";
    const ev = await liveWith(id, users);
    q(`INSERT INTO public.tournament_arena_players (event_id, user_id, points, wins, played, score_total) SELECT '${id}', u, 10 - n, 1, 2, 100 FROM unnest(${list(users)}) WITH ORDINALITY AS t(u, n)`);
    const f = fault({ on: "rpc/badge_award", containing: a });
    await server.advanceEvent(client, await row(id), ev.endsAt + 60_000).catch(() => {});
    clearFaults();
    const paidAt = () => q(`SELECT coalesce(paid_at::text, 'unpaid') FROM public.tournament_events WHERE id = '${id}'`);
    check(f.hits > 0 && status(id) === "finished" && paidAt() === "unpaid", `the winner's badges refused: finished, not marked paid (${paidAt()})`);
    check(badges(b).includes("entrant"), "and the others were not held up");
    q(`UPDATE public.tournament_events SET finished_at = now() - interval '5 days' WHERE id = '${id}'`);
    const waiting = db.psql(`SELECT public.rewards_waiting(interval '6 hours') ->> 'events'`);
    check(waiting.ok && waiting.out.trim() === "1", "the daily ops watch counts it as waiting");
    await server.runTournamentTick(client, Date.now(), { ...ON, kinds: { ...ON.kinds, arena: false, score_attack: false, category_cup: false } });
    check(paidAt() !== "unpaid" && ["arena-champion", "champion", "entrant", "trophy-hunter"].every((x) => badges(a).includes(x)), `five days on the tick still pays it (${badges(a)})`);
    check(balance(a) === 100 && q(`SELECT count(*) FROM public.coin_ledger WHERE user_id = '${a}' AND reason = 'tournament_prize'`) === "1", "its prize once");
    check(db.psql(`SELECT public.rewards_waiting(interval '6 hours') ->> 'events'`).out.trim() === "0", "and nothing is waiting any more");
  });

  /* ---------------------------------------------------------------- Joe's answers of 26 Dec 2026: T3, T4, T10 */

  await section("T3: banned by the time it finishes", async () => {
    const users = fresh(5);
    const [a, b, c] = users as [string, string, string];
    const id = "arena:2026-12-09:1300";
    const ev = await liveWith(id, users);
    q(`INSERT INTO public.tournament_arena_players (event_id, user_id, points, wins, played, score_total) SELECT '${id}', u, 20 - 2 * n, 1, 2, 100 FROM unnest(${list(users)}) WITH ORDINALITY AS t(u, n)`);
    q(`SELECT moderation.ban('${a}', 7)`);
    await server.advanceEvent(client, await row(id), ev.endsAt + 60_000);
    check(placesOf(id) === [b, c, users[3]!, users[4]!].map((u, i) => `${i + 1}:${u.slice(-3)}`).join(), `Arena: the banned leader has no place and everyone moves up (${placesOf(id)})`);
    check(balance(a) === 0 && balance(b) === 100, `the prize goes to the new first (${balance(a)}, ${balance(b)})`);

    const [x, y, z] = fresh(3) as [string, string, string];
    const sid = `score_attack:${dayKey(-1)}`;
    const sev = await liveWith(sid, [x, y, z]);
    const room = await server.scoreAttackRoom(client, await row(sid));
    for (const [u, total] of [[x, 500], [y, 400]] as const)
      q(`INSERT INTO public.async_attempts (room_id, user_id, display_name, started_at, finished_at, rounds_done, total_score, tie_ms) VALUES ('${room.id}', '${u}', 'P', '${new Date(sev.startsAt).toISOString()}', '${new Date(sev.startsAt + 1000).toISOString()}', 0, ${total}, 10)`);
    q(`SELECT moderation.ban('${x}', 7)`);
    q(`SELECT moderation.ban('${z}', 7)`);
    const start = await server.scoreAttackStart(client, z, sid, sev.startsAt + 60_000);
    check(!start.ok && start.message === BANNED_MESSAGE && q(`SELECT count(*) FROM public.async_attempts WHERE user_id = '${z}'`) === "0", `a banned entrant can't start a run (${start.ok ? "started" : start.message})`);
    await server.advanceEvent(client, await row(sid), sev.endsAt + 60_000);
    check(placesOf(sid) === `1:${y.slice(-3)}` && joules(x) === "-" && joules(y) === "tournament:150", `Score Attack: no place or Joules for them (${placesOf(sid)}, ${joules(x)}, ${joules(y)})`);
  });

  await section("T4: the same two players over and over", async () => {
    const users = fresh(4);
    const [a, b, c, d] = users as [string, string, string, string];
    const id = "arena:2026-12-10:1300";
    const ev = await liveWith(id, users);
    const now = Date.now();
    const settle = async (x: string, y: string, n: number, winner: 0 | 1) => {
      // Paired by hand: the search itself keeps the last opponent apart for a while.
      const roomId = q(`INSERT INTO public.duels (room_code, host_user_id, status, phase, phase_started_at, current_round, round_order, puzzles_public) VALUES ('T4${n}', '${x}', 'finished', 'finished', now(), 2, '[]', '[{"type":"sudoku"},{"type":"flow"}]') RETURNING id`);
      const duelId = q(`INSERT INTO public.tournament_arena_duels (id, event_id, a_user, b_user, duel_id) VALUES (gen_random_uuid(), '${id}', '${x}', '${y}', '${roomId}') RETURNING id`);
      const [sa, sb] = winner === 0 ? [150, 50] : [50, 150];
      q(`INSERT INTO public.round_results (duel_id, player_slot, round_number, score, ms_remaining, is_correct, answer) VALUES ${[1, 2].flatMap((r) => [`('${roomId}', 1, ${r}, ${sa}, 1, true, 'x')`, `('${roomId}', 2, ${r}, ${sb}, 1, true, 'x')`]).join(", ")}`);
      await server.settleArenaDuel(client, (await data.readArenaDuel(client, duelId)).data!, now + n);
      return duelId;
    };
    const table = (u: string) => q(`SELECT points || ':' || wins || ':' || losses || ':' || played || ':' || streak FROM public.tournament_arena_players WHERE event_id = '${id}' AND user_id = '${u}'`);
    for (let n = 1; n <= 2; n++) await settle(a, b, n, 0);
    await settle(b, a, 3, 1);
    check(table(a) === "8:3:0:3:3" && joules(a) === "tournament:100,tournament:100,tournament:100", `the first three count, whoever searched first (${table(a)}, ${joules(a)})`);
    const fourth = await settle(a, b, 4, 1);
    check(table(a) === "8:3:0:3:3" && table(b) === "0:0:3:3:0", `the fourth moves nobody's points, wins or streak (${table(a)}, ${table(b)})`);
    check(joules(a) === "tournament:100,tournament:100,tournament:100" && joules(b) === "tournament:100,tournament:100,tournament:100", `and pays no Joules (${joules(b)})`);
    check(q(`SELECT status || ':' || winner FROM public.tournament_arena_duels WHERE id = '${fourth}'`) === "settled:b", "it is settled with its winner all the same");
    const board = await server.arenaBoard(client, a, id, ev.startsAt + 60_000);
    check((board as { uncounted?: number } | null)?.uncounted === 1, `and the board says one didn't count (${(board as { uncounted?: number } | null)?.uncounted})`);
    await settle(a, c, 5, 0);
    check(table(a) === "12:4:0:4:4", `another opponent counts as before (${table(a)})`);
    await server.advanceEvent(client, await row(id), ev.endsAt + 60_000);
    check(status(id) === "finished" && placesOf(id).split(",").length === 3 && balance(a) === 0 && !badges(a).includes("champion"), `four entered and three played: places, no medal and no coins (${placesOf(id)}, ${balance(a)}, ${badges(a)})`);
    check(d !== a && balance(d) === 0, "nor for the entrant who never played");
  });

  await section("T10: a Score Attack too small for a prize", async () => {
    const [a, b] = fresh(2) as [string, string];
    q(`SELECT public.economy_credit('${a}', 200, 'admin_adjustment', NULL, NULL, 'seed:${a}')`);
    q(`SELECT public.economy_grant_consumable('${b}', 'ticket_score_attack', 1, 'admin_adjustment', NULL, NULL, 'seed:${b}')`);
    const tickets = (u: string) => q(`SELECT coalesce(sum(amount), 0) FROM public.consumable_ledger WHERE user_id = '${u}' AND kind = 'ticket_score_attack'`);
    const id = `score_attack:${dayKey(0)}`;
    const ev = rules.scheduledEvent(id)!;
    const e1 = await server.enterEvent(client, a, { eventId: id, entry: "coins" }, ev.startsAt + 60_000);
    const e2 = await server.enterEvent(client, b, { eventId: id, entry: "ticket_score_attack" }, ev.startsAt + 60_000);
    check(e1.ok && e2.ok && balance(a) === 150 && tickets(b) === "0", `entered for 50 coins and for a ticket (${balance(a)}, ${tickets(b)})`);
    const room = await server.scoreAttackRoom(client, await row(id));
    q(`INSERT INTO public.async_attempts (room_id, user_id, display_name, started_at, finished_at, rounds_done, total_score, tie_ms) VALUES ('${room.id}', '${a}', 'P', '${new Date(ev.startsAt).toISOString()}', '${new Date(ev.startsAt + 1000).toISOString()}', 0, 500, 10)`);
    const f = fault({ on: "rpc/tournament_refund_small", times: 1 });
    await server.advanceEvent(client, await row(id), ev.endsAt + 60_000).catch(() => {});
    clearFaults();
    check(f.hits === 1 && q(`SELECT paid_at IS NULL FROM public.tournament_events WHERE id = '${id}'`) === "t", "the refund refused: the event isn't marked paid");
    for (let i = 0; i < 2; i++) await server.payEvent(client, id, ev.endsAt + 120_000);
    const badgeCoins = Number(q(`SELECT coalesce(sum(amount), 0) FROM public.coin_ledger WHERE user_id = '${a}' AND reason NOT IN ('admin_adjustment', 'tournament_entry', 'refund')`));
    check(balance(a) - badgeCoins === 200 && tickets(b) === "1", `both have what they paid back, once (${balance(a) - badgeCoins}, ${tickets(b)})`);
    check(placesOf(id) === `1:${a.slice(-3)}` && joules(a) === "tournament:150", `the place and the Joules stay (${placesOf(id)}, ${joules(a)})`);
    const again = q(`SELECT public.economy_refund('${a}', (SELECT id FROM public.coin_ledger WHERE user_id = '${a}' AND reason = 'tournament_entry')) ->> 'status'`);
    check(again !== "refunded" && balance(a) - badgeCoins === 200, `asking for it by hand gives nothing more (${again})`);
    const mine = (await server.eventFor(client, a, id, ev.endsAt + 120_000))?.mine as { refunded?: boolean; entryBack?: boolean } | null | undefined;
    check(mine?.refunded === false && mine.entryBack === true, "the screen reads it as an entry given back, not as called off");
    const sid = `score_attack:${dayKey(1)}`;
    const five = fresh(5);
    for (const u of five) q(`SELECT public.economy_credit('${u}', 100, 'admin_adjustment', NULL, NULL, 'seed:${u}')`);
    const sev = rules.scheduledEvent(sid)!;
    for (const u of five) await server.enterEvent(client, u, { eventId: sid, entry: "coins" }, sev.startsAt + 60_000);
    await server.advanceEvent(client, await row(sid), sev.endsAt + 60_000);
    check(five.every((u) => balance(u) === 50), `five entered: the entries stay spent (${five.map(balance).join()})`);
  });

  /* ---------------------------------------------------------------- T7 */

  await section("T7: a Cup's paid marks and its Joules' day", async () => {
    const users = fresh(2);
    const [a, b] = users as [string, string];
    const finished = Date.parse("2026-12-05T23:59:00Z");
    const cup = async (id: string, awarded: boolean) => {
      await liveWith(id, users);
      await data.finishRpc(client, id, [place(a, 1), place(b, 2)]);
      q(`UPDATE public.tournament_events SET finished_at = '${new Date(finished).toISOString()}' WHERE id = '${id}'`);
      q(`INSERT INTO public.tournament_rounds (event_id, rounds_total, current_round, field, awarded_at) VALUES ('${id}', 5, 5, 2, ${awarded ? "now()" : "NULL"})`);
    };
    const id1 = "category_cup:2027-03-20:1900";
    await cup(id1, true);
    await flow.advanceBigEvent(client, await row(id1), finished + 3_600_000);
    check(q(`SELECT paid_at IS NOT NULL FROM public.tournament_events WHERE id = '${id1}'`) === "t", "awarded but its paid mark never stored: the next look closes it");
    const id2 = "category_cup:2027-03-27:1900";
    await cup(id2, false);
    const at: number[] = [];
    platform.setTournamentPlatform({ awardJoules: async (_c, input) => void at.push(input.atMs) });
    const f = fault({ on: "rpc/badge_award", times: 1 });
    await flow.advanceBigEvent(client, await row(id2), finished + 3_600_000);
    clearFaults();
    check(f.hits === 1 && q(`SELECT paid_at IS NULL FROM public.tournament_events WHERE id = '${id2}'`) === "t", "a badge refused: the Cup isn't marked paid");
    await flow.advanceBigEvent(client, await row(id2), finished + 7_200_000);
    platform.setTournamentPlatform(null);
    check(q(`SELECT paid_at IS NOT NULL FROM public.tournament_events WHERE id = '${id2}'`) === "t" && at.length === 2 && at.every((x) => x === finished), `paid by the next look, its Joules for the moment it finished (${at.map((x) => new Date(x).toISOString()).join()})`);
  });

  /* ---------------------------------------------------------------- T8 */

  await section("T8: fields past Supabase's 1,000 rows", async () => {
    const N = 1_150;
    q(`INSERT INTO auth.users (id, is_anonymous, email) SELECT ('00000000-0000-4000-9000-' || lpad(n::text, 12, '0'))::uuid, false, n || '@big.test' FROM generate_series(1, ${N}) n`);
    q(`SET session_replication_role = replica; INSERT INTO public.profiles (user_id, username, username_key, colour, date_of_birth, player_number)
       SELECT ('00000000-0000-4000-9000-' || lpad(n::text, 12, '0'))::uuid, 'Big_' || n, 'big_' || n, 1, DATE '1990-01-01', n + 1000 FROM generate_series(1, ${N}) n`);
    const big = `(SELECT user_id, row_number() OVER (ORDER BY user_id)::integer AS n FROM public.profiles WHERE username LIKE 'Big_%') b`;
    const id = "arena:2026-12-08:1300";
    const sid = "score_attack:2026-11-08";
    for (const e of [id, sid]) await data.ensureEventRow(client, rules.scheduledEvent(e)!);
    q(`INSERT INTO public.tournament_entries (event_id, user_id, entry) SELECT '${id}', user_id, 'free' FROM ${big}`);
    q(`INSERT INTO public.tournament_reminders (event_id, user_id) SELECT '${id}', user_id FROM ${big}`);
    q(`INSERT INTO public.tournament_arena_players (event_id, user_id, points, played) SELECT '${id}', user_id, 2, 1 FROM ${big}`);
    q(`INSERT INTO public.tournament_arena_duels (id, event_id, a_user, b_user) SELECT gen_random_uuid(), '${id}', user_id, '${USERS[0]}' FROM ${big}`);
    q(`INSERT INTO public.tournament_seeds (event_id, user_id, seed) SELECT '${id}', user_id, n FROM ${big}`);
    q(`INSERT INTO public.tournament_results (event_id, user_id, place, total) SELECT '${sid}', user_id, n, 100 FROM ${big}`);
    q(`UPDATE public.tournament_events SET status = 'finished' WHERE id = '${sid}'`);
    const roomId = q(`INSERT INTO public.async_rooms (kind, room_key, seed, round_count, round_order, opens_at, closes_at) VALUES ('score_attack', 'big', 1, 1, '["sudoku"]', now() - interval '1 hour', now()) RETURNING id`);
    q(`INSERT INTO public.async_attempts (room_id, user_id, display_name) SELECT '${roomId}', user_id, 'P' FROM ${big}`);
    (faults as { capRows?: (n: number) => void }).capRows?.(1_000);
    const sizes: Record<string, number | undefined> = {
      entries: (await data.readEntries(client, id)).data.length,
      reminders: (await data.readPendingReminders(client, id)).data.length,
      players: (await data.readArenaPlayers(client, id)).data.length,
      duels: (await data.readArenaDuels(client, id)).data.length,
      seeds: (await events.readSeeds(client, id)).data.length,
      results: (await data.readResults(client, sid)).data.length,
      month: (await events.readMonthScoreAttackResults(client, "2026-11")).data.length,
      attempts: (await async_.readAttempts(client, roomId)).data?.length,
    };
    for (const [what, n] of Object.entries(sizes)) check(n === N, `${what}: all ${N} read (${n})`);
    const order = (await data.readResults(client, sid)).data;
    check(order.every((r, i) => r.place === i + 1), "the results still come in order of place");
    fault({ on: "tournament_entries", method: "GET", after: 1 });
    check((await data.readEntries(client, id)).error !== null, "a second page that fails is a failed read, never half a field");
  });
});
