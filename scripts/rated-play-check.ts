/**
 * rated-play-check (24 Dec 2026; docs/audit-dec24/rated.md): rated matches played from the queue to the result screen,
 * through the server functions a phone calls, W3a's real ratings engine and the rated screens' own binding
 * (w3Binding.ts), on a local PostgreSQL 16 with every migration applied (scripts/server-fn-harness.ts). No browser.
 *
 * The players are scripted: they search, press Ready, send real answers (a stored run from replay-runs.json, or the
 * fairness kits' perfect play) and tap Continue. Only the clock is hurried, by moving a phase's stored start back.
 *
 * What it proves:
 * - a win, a loss, a drawn match, a no-show, a forfeit: both ratings move the right way or not at all, and the match
 *   found, result and rank change screens show the numbers the server stored;
 * - a match won 2–0 ends there and is rated, whether its result screen's timer ran out or both players tapped Continue;
 * - nobody can end a rated room from their phone (disband, Finish now) to change what it is worth;
 * - a player who leaves a recorded match loses it, is rated once and can search again;
 * - every game rated play can deal is played and graded in a rated room at least once, and no retired game is ever dealt;
 * - a search with no recorded run to offer says so.
 */
import {
  ANON_KEY,
  callServerFn as call,
  installServerFnPlugin,
  postgresBin,
  SERVICE_KEY,
  startLocalDb,
  startRestServer,
  userToken,
  type LocalDb,
  type RestServer,
} from "./server-fn-harness";
import type { DuelPlayerRow, PuzzleType, RoundResultRow } from "../src/lib/duel/types";
import { phoneToken, ratedPhones } from "./rated-phones";

const NAME = "rated-play-check";
/** `--part=k/n`: part 1 also plays the results, leaving and recorded runs; the games' sweep is shared by all n. */
const PART = (() => {
  const m = /^--part=(\d+)\/(\d+)$/.exec(process.argv.find((a) => a.startsWith("--part=")) ?? "");
  return m ? { k: Number(m[1]), of: Number(m[2]) } : { k: 1, of: 1 };
})();
/** Room seeds dealt for each choice when looking for a retired game. */
const DEAL_SEEDS = 4000;

let passes = 0;
const failures: string[] = [];
const say = console.log;
function check(ok: boolean, label: string): boolean {
  if (ok) passes++;
  else {
    failures.push(label);
    say(`  FAIL ${label}`);
  }
  return ok;
}
async function section(name: string, body: () => Promise<void>, shared = false): Promise<void> {
  if (PART.k > 1 && !shared) return;
  const t0 = Date.now();
  try {
    await body();
    if (process.env["RATED_PLAY_TIMES"]) say(`  ${name}: ${Date.now() - t0} ms`);
  } catch (err) {
    check(false, `${name}: threw ${err instanceof Error ? (err.stack ?? err.message).split("\n").slice(0, 5).join(" | ") : String(err)}`);
  }
}
console.log = console.warn = console.error = () => {};

function finish(): never {
  say(`${NAME}: ${passes} passed, ${failures.length} failed`);
  if (failures.length) {
    say("FAIL");
    process.exit(1);
  }
  say("PASS: rated matches played by scripted players settle on the right ratings, whatever a phone sends or leaves.");
  process.exit(0);
}

if (!postgresBin()) {
  if (process.env["CI"]) {
    check(false, "no PostgreSQL binaries on the CI runner");
    finish();
  }
  say("  NOTE no PostgreSQL binaries found: not run (CI runs it)");
  say(`${NAME}: skipped locally`);
  process.exit(0);
}

let db: LocalDb | null = null;
let rest: RestServer | null = null;
try {
  db = startLocalDb(`${NAME}-`);
  check(db.failed === null, `all migrations apply in order${db.failed ? ` (${db.failed.file}: ${db.failed.error})` : ""}`);
  rest = await startRestServer(db.socketDir);
  // The phone's own client too: never the project in .env.
  process.env["SUPABASE_URL"] = process.env["VITE_SUPABASE_URL"] = rest.url;
  process.env["SUPABASE_PUBLISHABLE_KEY"] = process.env["VITE_SUPABASE_PUBLISHABLE_KEY"] = ANON_KEY;
  process.env["SUPABASE_SERVICE_ROLE_KEY"] = SERVICE_KEY;
  await installServerFnPlugin({ phoneToken });
  await runAll(db);
} catch (err) {
  check(false, `harness: ${err instanceof Error ? (err.stack ?? err.message) : String(err)}`);
} finally {
  await rest?.stop();
  db?.stop();
}
finish();

async function runAll(db: LocalDb): Promise<void> {
  const q = (sql: string): string => {
    const out = db.psql(sql);
    if (!out.ok) throw new Error(`psql: ${out.err}`);
    return out.out.trim();
  };
  const { standings } = await import("../src/lib/duel/scoring");
  const { gamesWonInRoom, ratedSceneRows } = await import("../src/lib/rated/roomGames");
  const { rivalRows } = await import("../src/lib/rated/recordedRival");
  const { dealRoomRounds } = await import("../src/lib/duel/roomDeal");
  const { matchSettings, typeFitsChoice } = await import("../src/lib/rated/matchmaking");
  const { PUZZLE_TYPES, isPlayable, isRetired } = await import("../src/lib/duel/catalogue");

  const { fns, duel, START, TRIO, age, answer, beat, dealOf, deltasOf, free, good, hurry, idle, matchesOf, on, pair, phaseOf, playGame, player, ratedOnce, ratingsOf, resultOf, scoreOf, screens, setGames, shown, stored, toPuzzle, until } = await ratedPhones(NAME, q, check);

  /* ================================================================ the results */

  await section("a win and a loss", async () => {
    const [a, b] = [player(), player()];
    const m = await pair(a, b);
    const found = await on(a, () => screens.match(m.id));
    check(found?.me.username === "Player_1" && found.them.username === "Player_2" && found.bestOf === 3 && found.source.kind === "live" && found.placement === 1,
      `match found: both names, best of 3, live, placement match 1 (${found?.me.username} v ${found?.them.username}, ${found?.placement})`);
    check(q(`SELECT scoring_mode FROM public.duels WHERE id = '${m.room}'`) === "total", "a rated room is on Total score though rooms default to placings");
    setGames(m.room, TRIO);
    await playGame(m.room, 1, [[a, good(TRIO[0]!)], [b, idle(TRIO[0]!)]]);
    await playGame(m.room, 2, [[a, idle(TRIO[1]!)], [b, good(TRIO[1]!)]]);
    await playGame(m.room, 3, [[a, good(TRIO[2]!)], [b, idle(TRIO[2]!)]]);
    const end = await until(m.room, [a, b], () => false);
    check(end.status === "finished" && end.round === 3, "2–1: the room finishes after game 3");
    await shown("2–1", m, a, b, { a: "won", games: [2, 1] });
    ratedOnce("2–1", m.id, a, b, "a");
    const before = JSON.stringify([ratingsOf(a), ratingsOf(b)]);
    await Promise.all([a, b, a, b].map((u) => call(fns.ratedSettleFn, { matchId: m.id }, userToken(u))));
    check(JSON.stringify([ratingsOf(a), ratingsOf(b)]) === before, "2–1: asking for the result again moves nothing");
    await free("2–1", a);
  });

  await section("2–0 by the timers", async () => {
    const [a, b] = [player(), player()];
    const m = await pair(a, b);
    setGames(m.room, TRIO);
    await playGame(m.room, 1, [[a, idle(TRIO[0]!)], [b, good(TRIO[0]!)]]);
    await playGame(m.room, 2, [[a, idle(TRIO[1]!)], [b, good(TRIO[1]!)]]);
    const end = await until(m.room, [a, b], () => false);
    check(end.status === "finished" && end.round === 2, `0–2: the room finishes after game 2 (${JSON.stringify(end)})`);
    await shown("0–2 by the timers", m, a, b, { a: "lost", games: [0, 2] });
    ratedOnce("0–2 by the timers", m.id, a, b, "b");
  });

  await section("2–0, both tapping Continue", async () => {
    const [a, b] = [player(), player()];
    const m = await pair(a, b);
    setGames(m.room, TRIO);
    await playGame(m.room, 1, [[a, good(TRIO[0]!)], [b, idle(TRIO[0]!)]]);
    await playGame(m.room, 2, [[a, good(TRIO[1]!)], [b, idle(TRIO[1]!)]]);
    await beat(m.room, [a, b]);
    for (const u of [a, b]) await call(duel.continueFn, { roomId: m.room, roundNumber: 2, phase: "result" }, userToken(u));
    const p = phaseOf(m.room);
    check(p.phase === "winner_reveal" && p.round === 2, `2–0 with both tapping Continue: the winner reveal, not a third game (${JSON.stringify(p)})`);
    if (p.phase !== "winner_reveal") {
      // What follows without the rule: game 3 is played, and the ratings engine refuses a match that went on.
      await playGame(m.room, 3, [[a, idle(TRIO[2]!)], [b, good(TRIO[2]!)]]);
    }
    await until(m.room, [a, b], () => false);
    await shown("2–0 by Continue", m, a, b, { a: "won", games: [2, 0] });
    ratedOnce("2–0 by Continue", m.id, a, b, "a");
  });

  await section("a drawn match", async () => {
    const [a, b] = [player(), player()];
    const m = await pair(a, b);
    setGames(m.room, TRIO);
    // One game each, then the same run from both: level on games.
    await playGame(m.room, 1, [[a, good(TRIO[0]!)], [b, idle(TRIO[0]!)]]);
    await playGame(m.room, 2, [[a, idle(TRIO[1]!)], [b, good(TRIO[1]!)]]);
    await playGame(m.room, 3, [[a, good(TRIO[2]!)], [b, good(TRIO[2]!)]]);
    await until(m.room, [a, b], () => false);
    await shown("1–1 and a drawn game", m, a, b, { a: "drawn", games: [1, 1] });
    ratedOnce("1–1 and a drawn game", m.id, a, b, "draw");
    const h = await call(fns.ratedHeadToHeadFn, { opponentId: q(`SELECT public.public_id_of('${b}')`) }, userToken(a));
    check(h.draws === 1 && h.wins === 0 && h.losses === 0, `1–1 and a drawn game: a draw in their record against each other (${JSON.stringify(h)})`);
  });

  await section("level on games, not on points", async () => {
    const [a, b] = [player(), player()];
    const m = await pair(a, b);
    // The highest and lowest scoring stored runs, one won each, then a drawn game: level on games, A ahead on points.
    const runs = PUZZLE_TYPES.filter((t) => {
      const d = isPlayable(t) && typeFitsChoice(t, "mixed") && !TRIO.includes(t) && stored.some((r) => r.type === t) ? dealOf(t) : null;
      return !!d && d.score !== null;
    }).sort((x, y) => dealOf(y)!.score! - dealOf(x)!.score!);
    const games = [runs[0]!, runs.at(-1)!, TRIO[2]!];
    setGames(m.room, games);
    await playGame(m.room, 1, [[a, good(games[0]!)], [b, idle(games[0]!)]]);
    await playGame(m.room, 2, [[a, idle(games[1]!)], [b, good(games[1]!)]]);
    await playGame(m.room, 3, [[a, good(games[2]!)], [b, good(games[2]!)]]);
    await until(m.room, [a, b], () => false);
    if (scoreOf(m.room, 1, 1) <= scoreOf(m.room, 2, 2)) throw new Error("the two games score the same");
    await shown("level on games, ahead on points", m, a, b, { a: "drawn", games: [1, 1] });
    ratedOnce("level on games, ahead on points", m.id, a, b, "draw");
    // The winner reveal's rows, from the room's stored results as a phone works them out.
    const [seats, stored3] = [
      JSON.parse(q(`SELECT jsonb_agg(to_jsonb(p) ORDER BY player_slot) FROM public.duel_players p WHERE duel_id = '${m.room}'`)) as DuelPlayerRow[],
      JSON.parse(q(`SELECT jsonb_agg(to_jsonb(r)) FROM public.round_results r WHERE duel_id = '${m.room}'`)) as RoundResultRow[],
    ];
    const reveal = ratedSceneRows(standings(seats, stored3, 3), stored3, 3);
    check(reveal.every((r) => r.position === 1 && r.points === 1), `level on games, ahead on points: the winner reveal says a draw, one game each (${JSON.stringify(reveal.map((r) => [r.name, r.position, r.points]))})`);
    const third = stored3.map((r) => (r.round_number === 3 && r.player_slot === 1 ? { ...r, score: 0, extra: null } : r));
    const behind = ratedSceneRows(standings(seats, third, 3), third, 3);
    check(behind[0]!.slot === 2 && behind[0]!.points === 2 && behind[1]!.position === 2, `the winner reveal goes by games won, 2–1 (${JSON.stringify(behind.map((r) => [r.name, r.position, r.points]))})`);
    const h = await call(fns.ratedHeadToHeadFn, { opponentId: q(`SELECT public.public_id_of('${b}')`) }, userToken(a));
    check(h.draws === 1 && h.wins === 0, `level on games, ahead on points: a draw in their record against each other (${JSON.stringify(h)})`);
  });

  /* ================================================================ leaving */

  await section("a no-show and a leave", async () => {
    {
      const [a, b] = [player(), player()];
      const m = await pair(a, b);
      // B never opens the room: silent since before the first game.
      q(`UPDATE public.duel_players SET joined_at = now() - interval '2 minutes', last_seen_at = now() - interval '2 minutes' WHERE duel_id = '${m.room}' AND user_id = '${b}';
         DELETE FROM public.duel_presence WHERE duel_id = '${m.room}'`);
      q(`UPDATE public.mm_matches SET intro_at = now() - interval '30 seconds' WHERE id = '${m.id}'`);
      await beat(m.room, [a]);
      const r = await on(a, () => screens.result(m.id));
      check(!!r && "aborted" in r && !r.youLeft && r.leaverNames.length === 1, "a no-show: the match is called off and the other player told who left");
      check(Object.keys(ratingsOf(a)).length === 0 && Object.keys(ratingsOf(b)).length === 0, "a no-show: nobody's rating moves");
      check(q(`SELECT count(*) FROM public.mm_queue WHERE user_id = '${a}'`) === "1", "a no-show: the player who came is searching again");
      await call(fns.ratedQueueLeaveFn, {}, userToken(a));
    }
    for (const how of ["pressing Leave", "closing the app"] as const) {
      const [a, b] = [player(), player()];
      const m = await pair(a, b);
      setGames(m.room, TRIO);
      // The leaver won the first game: leaving is still a loss.
      await playGame(m.room, 1, [[a, idle(TRIO[0]!)], [b, good(TRIO[0]!)]]);
      await toPuzzle(m.room, 2, [a, b]);
      if (how === "pressing Leave") await call(duel.leaveRoomFn, { roomId: m.room }, userToken(b));
      check(phaseOf(m.room).status === "in_progress", `${how} mid-match: 20 s to come back before it counts`);
      q(`UPDATE public.duel_players SET last_seen_at = now() - interval '25 seconds', joined_at = now() - interval '2 minutes' WHERE duel_id = '${m.room}' AND user_id = '${b}';
         UPDATE public.duel_presence SET last_seen_at = now() - interval '25 seconds' WHERE duel_id = '${m.room}' AND user_id = '${b}';
         UPDATE public.mm_match_players SET left_at = left_at - interval '25 seconds' WHERE match_id = '${m.id}' AND user_id = '${b}'`);
      await beat(m.room, [a]);
      const [ra, rb] = [await resultOf(a, m.id), await resultOf(b, m.id)];
      check(ra?.outcome === "won" && ra.ending?.youLeft === false && rb?.outcome === "lost" && rb.ending?.youLeft === true, `${how} mid-match: a forfeit, won by the player who stayed`);
      ratedOnce(`${how} mid-match`, m.id, a, b, "a");
      await free(`${how} mid-match`, a);
      await free(`${how} mid-match (the leaver)`, b);
    }
  });

  await section("ending the room from a phone", async () => {
    for (const [label, hostAhead] of [["the host behind", false], ["the host ahead", true]] as const) {
      const [a, b] = [player(), player()];
      const m = await pair(a, b);
      setGames(m.room, TRIO);
      const host = q(`SELECT host_user_id FROM public.duels WHERE id = '${m.room}'`);
      const guest = host === a ? b : a;
      await playGame(m.room, 1, [[host, hostAhead ? good(TRIO[0]!) : idle(TRIO[0]!)], [guest, hostAhead ? idle(TRIO[0]!) : good(TRIO[0]!)]]);
      await toPuzzle(m.room, 2, [a, b]);
      if (hostAhead) await answer(m.room, 2, host, good(TRIO[1]!));
      const ended = await call(duel.disbandRoomFn, { roomId: m.room }, userToken(host));
      const now = await call(duel.finishNowFn, { roomId: m.room }, userToken(host));
      check(ended.ok === false && now.ok === false && phaseOf(m.room).status === "in_progress", `${label}: disbanding a rated room is refused and the match plays on (${JSON.stringify(ended)})`);
      if (phaseOf(m.room).status !== "in_progress") {
        await call(fns.ratedSettleFn, { matchId: m.id }, userToken(host));
        check(Object.keys(ratingsOf(host)).length === 0, `${label}: disbanding moved the host's rating to ${JSON.stringify(ratingsOf(host))} (stored outcome: ${JSON.stringify(deltasOf(m.id, host)?.result ?? null)})`);
      }
    }
  });

  await section("what a phone may write itself", async () => {
    const tables = q(`SELECT string_agg(format('%I.%I', schemaname, tablename), ',') FROM pg_tables WHERE schemaname = 'public' AND (tablename LIKE 'mm\\_%' OR tablename LIKE 'rated\\_%' OR tablename IN ('duels', 'duel_players', 'duel_secrets', 'round_results', 'duel_presence'))`).split(",");
    const open = tables.filter((t) => q(`SELECT bool_or(has_any_column_privilege(r, '${t}', p)) OR bool_or(has_table_privilege(r, '${t}', 'DELETE')) FROM unnest(ARRAY['anon', 'authenticated']) r, unnest(ARRAY['INSERT', 'UPDATE']) p`) === "t");
    check(tables.length >= 15 && open.length === 0, `a phone can't write any of the ${tables.length} room, match and rating tables (${open.join(", ") || "none open"})`);
    const fnsOpen = q(`SELECT coalesce(string_agg(p.proname, ','), '') FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace WHERE n.nspname = 'public' AND (p.proname LIKE 'mm\\_%' OR p.proname LIKE 'rated\\_%') AND p.prorettype <> 'trigger'::regtype AND (has_function_privilege('anon', p.oid, 'EXECUTE') OR has_function_privilege('authenticated', p.oid, 'EXECUTE'))`);
    check(fnsOpen === "", `a phone can't call any matchmaking or rating database function (${fnsOpen || "none open"})`);
  });

  /* ================================================================ recorded runs */

  await section("recorded runs", async () => {
    // Games an idle player still answers (an empty answer the server grades 0), so both players' runs are whole.
    const RUN: PuzzleType[] = ["racing", "sudoku", "flood"];
    /** A finished rated match's run by a new player, on these games, for others to play against. */
    const leaveRun = async (types: PuzzleType[]) => {
      const [a, b] = [player(), player()];
      const m = await pair(a, b);
      setGames(m.room, types);
      await playGame(m.room, 1, [[a, good(types[0]!)], [b, idle(types[0]!)]]);
      await playGame(m.room, 2, [[a, idle(types[1]!)], [b, good(types[1]!)]]);
      await playGame(m.room, 3, [[a, good(types[2]!)], [b, idle(types[2]!)]]);
      await until(m.room, [a, b], () => false);
      await call(fns.ratedSettleFn, { matchId: m.id }, userToken(a));
      return { ...m, a, b };
    };
    /** The games won a phone's between-games screens count, from the player's stored rows and the run's shown results. */
    const roomCount = async (who: string, matchId: string, room: string, through: number) => {
      const mine = JSON.parse(q(`SELECT coalesce(jsonb_agg(to_jsonb(r)), '[]'::jsonb) FROM public.round_results r WHERE duel_id = '${room}'`)) as RoundResultRow[];
      const games = (await on(who, () => screens.match(matchId)))?.recordedGames ?? [];
      const won = gamesWonInRoom([...mine, ...rivalRows({ name: "Run", card: null, games }, room, 2)], 1, 2, through);
      return `${won.a}–${won.b}`;
    };
    /** A player alone in the queue for 8 s. */
    const alone = async (who: string) => {
      await call(fns.ratedQueueJoinFn, { format: "bo3", choice: "mixed" }, userToken(who));
      q(`UPDATE public.mm_queue SET joined_at = joined_at - interval '9 seconds' WHERE user_id = '${who}'`);
      return call(fns.ratedQueuePollFn, {}, userToken(who));
    };
    const nobody = player();
    q(`UPDATE public.mm_runs SET recorded_at = recorded_at - interval '30 days'`);
    const empty = await alone(nobody);
    check(empty.state === "searching" && empty.recorded === "none", `nobody searching and no recorded run on today's games: the search says there is none (${JSON.stringify(empty)})`);
    await call(fns.ratedQueueLeaveFn, {}, userToken(nobody));

    const src = await leaveRun(RUN);
    // The same games on an older stamp are never played against.
    const old = player();
    q(`UPDATE public.mm_runs SET games = jsonb_set(games, '{0,signature}', to_jsonb(replace(games->0->>'signature', 'racingRev=', 'racingRev=1'))), recorded_at = now() WHERE match_id = '${src.id}'`);
    const stale = await alone(old);
    check(stale.state === "searching", `a run on an older stamp is never played against (${stale.state})`);
    await call(fns.ratedQueueLeaveFn, {}, userToken(old));
    q(`DELETE FROM public.mm_runs WHERE match_id = '${src.id}'`);

    // Played out: rated for the live player, and the run's owner by the owner's rule.
    const won = await leaveRun(RUN);
    const me = player();
    const met = await alone(me);
    if (!check(met.state === "found" && met.match.kind === "recorded", `a recorded run on today's stamps is met at 8 s (${met.state})`)) return;
    age(met.match.matchId);
    const ownerBefore = JSON.stringify([ratingsOf(won.a), ratingsOf(won.b)]);
    const card = await on(me, () => screens.match(met.match.matchId));
    check(card?.source.kind === "recorded" && /^Recorded run · /.test(card.source.label) && card.them.username.startsWith("Player_"), `match found: the run is labelled as recorded (${card?.source.kind === "recorded" ? card.source.label : "live"})`);
    const recRoom = met.match.roomId as string;
    const run = JSON.parse(q(`SELECT recorded_games FROM public.mm_matches WHERE id = '${met.match.matchId}'`)) as { games: { score: number }[] };
    for (let g = 1; g <= 2; g++) {
      if (phaseOf(recRoom).status !== "in_progress") break;
      await playGame(recRoom, g, [[me, good(RUN[g - 1]!)]]);
      if (run.games[g - 1]!.score > scoreOf(recRoom, 1, g)) throw new Error("the run beat the perfect answer");
      const between = await on(me, () => screens.match(met.match.matchId));
      check(JSON.stringify(between?.recordedGames?.map((x) => x.score)) === JSON.stringify(run.games.slice(0, g).map((x) => x.score)),
        `between games the run shows its stored scores (game ${g}: ${JSON.stringify(between?.recordedGames)})`);
    }
    let p = await until(recRoom, [me], (x) => x.phase === "puzzle" && x.round === 3);
    if (p.status === "in_progress") {
      await playGame(recRoom, 3, [[me, good(RUN[2]!)]]);
      p = await until(recRoom, [me], () => false);
    }
    const mine = await resultOf(me, met.match.matchId);
    const expectGames = [0, 1, 2].slice(0, mine?.games.length ?? 0).map((i) => run.games[i]!.score);
    check(!!mine && JSON.stringify(mine.games.map((g) => g.theirScore)) === JSON.stringify(expectGames), `the run's scores shown are the stored ones (${JSON.stringify(mine?.games.map((g) => [g.myScore, g.theirScore]))})`);
    const counted = await roomCount(me, met.match.matchId, recRoom, mine?.games.length ?? 0);
    check(counted === `${mine?.myGames}–${mine?.theirGames}`, `against a recorded run the room counts the games won as the result does (${counted})`);
    check(mine?.outcome === "won" && Object.values(ratingsOf(me)).length > 0 && Object.values(ratingsOf(me)).every((x) => x > START), `beating a recorded run moves the live player up (${mine?.outcome}, ${JSON.stringify(ratingsOf(me))})`);
    check(JSON.stringify([ratingsOf(won.a), ratingsOf(won.b)]) !== ownerBefore, "a rated run's owner moves by the owner's rule");

    const meetRun = async () => {
      q(`DELETE FROM public.mm_run_uses`);
      const who = player();
      const r = await alone(who);
      if (r.state !== "found" || r.match.kind !== "recorded") throw new Error(`no recorded run to leave (${r.state})`);
      age(r.match.matchId);
      return { who, id: r.match.matchId as string, room: r.match.roomId as string };
    };
    const goneFor = (room: string, who: string) =>
      q(`UPDATE public.duel_players SET last_seen_at = now() - interval '25 seconds', joined_at = now() - interval '2 minutes' WHERE duel_id = '${room}' AND user_id = '${who}';
         UPDATE public.duel_presence SET last_seen_at = now() - interval '25 seconds' WHERE duel_id = '${room}' AND user_id = '${who}'`);

    // Leave ("You can't rejoin this game"): the games left run out unplayed, a loss, and rated play is open again.
    {
      const { who, id, room } = await meetRun();
      await toPuzzle(room, 1, [who]);
      await call(duel.leaveRoomFn, { roomId: room }, userToken(who));
      goneFor(room, who);
      await free("pressing Leave in a recorded match", who);
      const res = await resultOf(who, id);
      check(res?.outcome === "lost" && res.myGames === 0 && res.theirGames === 2, `pressing Leave in a recorded match: lost, the games left unplayed (${res?.outcome}, ${res?.myGames}–${res?.theirGames})`);
      const r = ratingsOf(who);
      check(Object.values(r).length > 0 && Object.values(r).every((x) => x < START) && matchesOf(who) === 1, `pressing Leave in a recorded match: the leaver's rating falls, once (${JSON.stringify(r)})`);
      const after = JSON.stringify(r);
      await call(duel.leaveRoomFn, { roomId: room }, userToken(who));
      await call(fns.ratedSettleFn, { matchId: id }, userToken(who));
      check(JSON.stringify(ratingsOf(who)) === after, "pressing Leave in a recorded match twice moves nothing more");
    }
    // The app closed: the next search goes back to the match, which plays on to its end.
    {
      const { who, id, room } = await meetRun();
      await toPuzzle(room, 1, [who]);
      goneFor(room, who);
      const again = await call(fns.ratedQueueJoinFn, { format: "bo3", choice: "mixed" }, userToken(who));
      const status = await call(fns.ratedStatusFn, {}, userToken(who));
      check(again.ok === false && again.reason === "in_match" && status.activeMatchId === id && phaseOf(room).status === "in_progress", "closing the app in a recorded match: the next search goes back to it");
      await until(room, [who], () => false);
      const res = await resultOf(who, id);
      const count = await roomCount(who, id, room, res?.games.length ?? 0);
      check(count === `0–${res?.theirGames}` && res?.theirGames === 2, `losing to a recorded run: the room counts the run's games, not the player's (${count})`);
      check(res?.outcome === "lost" && matchesOf(who) === 1, `closing the app in a recorded match: it plays on and settles (${res?.outcome})`);
      await free("closing the app in a recorded match", who);
    }
  });

  /* ================================================================ what is dealt */

  await section("no retired game is dealt", async () => {
    for (const choice of ["mixed", "puzzles", "arcade"] as const) {
      const seen = new Set<PuzzleType>();
      for (let seed = 1; seed <= DEAL_SEEDS; seed++) for (const t of dealRoomRounds(matchSettings("bo3", choice), { seed: (seed * 2_654_435_761) >>> 0 }).types) seen.add(t as PuzzleType);
      const retired = [...seen].filter((t) => isRetired(t) || !isPlayable(t));
      const missing = PUZZLE_TYPES.filter((t) => isPlayable(t) && typeFitsChoice(t, choice) && !seen.has(t));
      check(retired.length === 0, `${choice}: no retired game in ${DEAL_SEEDS} matches (${retired.join(", ") || "none"})`);
      check(missing.length === 0, `${choice}: every live game it offers is dealt (never: ${missing.join(", ") || "none"})`);
    }
  });

  await section("every game, played and graded in a rated room", async () => {
    const unplayed: string[] = [];
    let graded = 0;
    for (const choice of ["puzzles", "arcade"] as const) {
      const games = PUZZLE_TYPES.filter((t) => isPlayable(t) && typeFitsChoice(t, choice));
      const ready = games.filter((t) => dealOf(t) !== null || !unplayed.push(t));
      for (let i = 0; i < ready.length; i += 3) {
        if ((i / 3) % PART.of !== PART.k - 1) continue;
        const types = [ready[i]!, ready[i + 1] ?? ready[0]!, ready[i + 2] ?? ready[1]!];
        const [a, b] = [player(), player()];
        const m = await pair(a, b, choice);
        setGames(m.room, types);
        await playGame(m.room, 1, [[a, good(types[0]!)], [b, idle(types[0]!)]]);
        await playGame(m.room, 2, [[a, idle(types[1]!)], [b, good(types[1]!)]]);
        await playGame(m.room, 3, [[a, good(types[2]!)], [b, idle(types[2]!)]]);
        await until(m.room, [a, b], () => false);
        types.forEach((t, k) => {
          const [win, lose] = k === 1 ? [scoreOf(m.room, 2, 2), scoreOf(m.room, 1, 2)] : [scoreOf(m.room, 1, k + 1), scoreOf(m.room, 2, k + 1)];
          const want = dealOf(t)!.score;
          if (check(want === null ? win > lose : win === want, `${t}: played in a rated room it scores ${want ?? "more than no answer"} (${win} v ${lose})`)) graded++;
        });
        const res = await resultOf(a, m.id);
        const [da, db] = [deltasOf(m.id, a), deltasOf(m.id, b)];
        const flags = q(`SELECT coalesce(string_agg(round_number || ':' || player_slot, ','), '') FROM public.round_results WHERE duel_id = '${m.room}' AND extra->>'flagged' = 'true'`);
        check(flags === "" && res?.outcome === "won" && da?.result === "win" && da.moved && db?.result === "loss" && db.moved,
          `${types.join(", ")}: the match is rated for both and no answer is flagged (${res?.outcome}, ${da?.result} ${da?.moved}, ${db?.result} ${db?.moved}, flagged ${flags || "none"})`);
      }
    }
    check(unplayed.length === 0, `every live game has a real answer here (${graded} graded; none for ${unplayed.join(", ") || "none"})`);
  }, true);
}
