/**
 * rated-game-ratings-check (2 Jan 2027; docs/rated/README.md "A rating for every game"): each ranked game's own rating
 * and the Ranked roster screen. Pure, then on a local PostgreSQL with every migration applied
 * (scripts/server-fn-harness.ts), through the real ratings engine and the real server function.
 *
 *  1. The engine: each game is one full Glicko-2 result for its own game; a new one starts from the player's pool
 *     rating before the match; the same game twice in a match is one update of two results; draws; a match of 4 or 8
 *     moves none; a forfeit counts only the games both have a score in, never the leaver's loss.
 *  2. The freezes are the match's own: the 4th match against the same opponent in a day, a flagged run, a recorded
 *     run past its limits; a recorded run moves its owner at half, adds nothing to their record and never starts one.
 *  3. The database: a match counts once (again, racing, or retried), two matches at once both count, a failure leaves
 *     the match as it was and is counted by the standings job later, and nothing stored before counting began counts.
 *  4. Nothing else moves: the match's ratings, profiles, outcome and standings are byte for byte the same.
 *  5. The phone: only the signed-in player's own games, strongest first, hidden in placement with an order that gives
 *     nothing away, only games Ranked deals today, no account id; no phone can read or write a table or function.
 *  6. The screen: the rows in the server's order, each with its rating, tier and record; the quiet first day.
 *
 *   bun scripts/rated-game-ratings-check.tsx
 */
import { readFileSync } from "node:fs";

import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { accountToken, ANON_KEY, callServerFn, installServerFnPlugin, postgresBin, SERVICE_KEY, startLocalDb, startRestServer, userToken, type LocalDb, type RestServer } from "./server-fn-harness";

let passes = 0;
const failures: string[] = [];
const quietLog = console.log;
function check(ok: boolean, label: string): void {
  if (ok) passes++;
  else {
    failures.push(label);
    quietLog(`  FAIL ${label}`);
  }
}
console.warn = () => {};
console.error = () => {};

const cfg = await import("../src/lib/rated/glicko.config");
const gl = await import("../src/lib/rated/glicko2");
const mt = await import("../src/lib/rated/match");
const gr = await import("../src/lib/rated/gameRatings");
const { dealtSignature } = await import("../src/lib/duel/dealSignature");
const { RANKED_ROSTER } = await import("../src/lib/duel/rankedRoster");
const { isRanked, isLiveType } = await import("../src/lib/duel/catalogue");
type Result = import("../src/lib/data/ratings").RatedMatchResult;
type Change = import("../src/lib/data/ratings").RatedPlayerChange;
type Outcome = import("../src/lib/data/ratings").RatedMatchOutcome;
type Answer = import("../src/lib/rated/gameRatings").RosterAnswer;
type Pre = import("../src/lib/rated/gameRatings").GamePre;

const roster = RANKED_ROSTER.filter(isRanked) as readonly string[];
const P = roster.filter((t) => mt.gamePool(t) === "puzzles");
const R = roster.filter((t) => mt.gamePool(t) === "arcade");
const uid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
let seq = 0;
const mid = () => `30000000-0000-4000-8000-${String(++seq).padStart(12, "0")}`;
type G = [type: string, a: number, b: number];
function duel(a: string, b: string, games: G[], more: Partial<Result> = {}): Result {
  return {
    matchId: mid(), format: { kind: "duel", bestOf: 3 }, choice: "mixed",
    players: [{ playerId: a, side: "live" }, { playerId: b, side: "live" }],
    games: games.map(([type, x, y]) => ({ type, pool: mt.gamePool(type)!, category: mt.gameCategory(type)!, version: "classic", signature: dealtSignature(type), scores: { [a]: x, [b]: y } })),
    ...more,
  };
}
const close = (x: number | undefined, y: number) => x !== undefined && Math.abs(x - y) < 1e-6;

/* ------------------------------------------------------------------ 1 and 2: the engine */
{
  const NOW = Date.UTC(2027, 0, 5, 12);
  const change = (playerId: string, more: Partial<Change> = {}): Change => ({
    playerId, side: "live", moved: true, frozen: null, changes: [], joulz: { before: null, after: null },
    placement: { played: 5, of: 5, done: true, label: null, results: [], justFinished: false }, tier: { before: null, after: null },
    result: "win", place: null, joules: 0, flagged: false, badges: [], ...more,
  });
  const none: Pre = { games: {}, pools: {} };
  const [a, b] = [uid(1), uid(2)];
  const rate = (m: Result, o: Change[] = [change(a), change(b)], pre: Pre = none) => gr.rateGames(m, o, NOW, pre);
  const of = (rows: ReturnType<typeof rate>, who: string, game: string) => rows.find((r) => r.playerId === who && r.game === game)?.after;

  const mixed = rate(duel(a, b, [[P[0]!, 160, 120], [R[0]!, 90, 140], [P[1]!, 150, 150]]));
  check(mixed.length === 6, "each of a match's games rates both players, and nothing else");
  const one = gl.glickoUpdate(gl.newGlickoState(), [{ opponentRating: cfg.START_RATING, opponentRd: cfg.START_RD, score: 1, weight: 1 }], NOW);
  check(close(of(mixed, a, P[0]!)?.rating, one.rating) && close(of(mixed, a, P[0]!)?.rd, one.rd), "a game won is exactly one full Glicko-2 win, in a Mixed match too");
  const rec = (who: string, g: string) => { const s = of(mixed, who, g)!; return `${s.wins}-${s.losses}-${s.draws}/${s.matches}`; };
  check(rec(a, P[0]!) === "1-0-0/1" && rec(b, P[0]!) === "0-1-0/1" && rec(a, R[0]!) === "0-1-0/1" && rec(a, P[1]!) === "0-0-1/1", "won, lost and drawn are counted game by game");
  check(of(mixed, b, R[0]!)!.rating > 1000 && of(mixed, a, R[0]!)!.rating < 1000 && close(of(mixed, a, P[1]!)?.rating, 1000), "the game's own result moves it, whoever won the match");

  const pools: Change[] = [change(a, { changes: [{ key: "puzzles", before: 1500, after: 1510, delta: 10, rdBefore: 60, rdAfter: 60 }] }), change(b)];
  const from = rate(duel(a, b, [[P[0]!, 160, 120], [P[1]!, 160, 120]]), pools, { games: {}, pools: { [a]: { puzzles: 1510 }, [b]: { puzzles: 1490 } } });
  const start = gl.glickoUpdate({ ...gl.newGlickoState(), rating: 1500 }, [{ opponentRating: 1490, opponentRd: cfg.START_RD, score: 1, weight: 1 }], NOW);
  check(close(of(from, a, P[0]!)?.rating, start.rating), "a new game starts from the pool rating before the match, and meets the opponent's");

  const twice = rate(duel(a, b, [[P[0]!, 160, 120], [P[0]!, 100, 120], [P[0]!, 160, 120]]));
  check(twice.length === 2 && of(twice, a, P[0]!)!.matches === 1 && of(twice, a, P[0]!)!.wins === 2 && of(twice, a, P[0]!)!.losses === 1, "one game dealt three times in a match is one update with all three results");

  const held = { rating: 1400, rd: 80, volatility: 0.06, matches: 9, lastAt: NOW - 86_400_000, wins: 6, losses: 3, draws: 0 };
  const own = rate(duel(a, b, [[P[0]!, 100, 120]]), undefined, { games: { [a]: { [P[0]!]: held } }, pools: { [a]: { puzzles: 1000 } } });
  check(of(own, a, P[0]!)!.rating < 1400 && of(own, a, P[0]!)!.rating > 1200 && of(own, a, P[0]!)!.losses === 4, "a game already rated carries on from its own rating and record");

  const gone = (games: G[]) => rate(duel(a, b, games, { forfeit: { leavers: [a] } }));
  const forfeit = gone([[P[0]!, 160, 120], [P[1]!, 0, 120]]);
  check(of(forfeit, a, P[0]!)!.wins === 1 && of(forfeit, b, P[0]!)!.losses === 1, "a forfeit: a game played is the result it had, even for the player who left");
  check(!of(forfeit, a, P[1]!) && !of(forfeit, b, P[1]!), "a forfeit: a game without both players' scores rates nobody");
  check(gone([[P[0]!, 0, 0]]).length === 0, "a forfeit before any game was played rates nothing");

  const four = { ...duel(a, b, [[P[0]!, 160, 120]]), format: { kind: "placings", players: 4 } } as unknown as Result;
  check(rate(four).length === 0, "a match of 4 or 8 rates no single game");

  const m = duel(a, b, [[P[0]!, 160, 120]]);
  for (const why of ["same_opponent_today", "flagged_run"] as const)
    check(rate(m, [change(a, { moved: false, frozen: why }), change(b, { moved: false, frozen: why })]).length === 0, `frozen (${why}): no rating and no record moves`);
  const owner = (more: Partial<Change>, pre: Pre) => rate(m, [change(a), change(b, { side: "recorded", ...more })], pre);
  const has: Pre = { games: { [b]: { [P[0]!]: held } }, pools: {} };
  check(owner({}, none).length === 1, "a recorded run never starts a game rating for its owner");
  const full = gl.glickoUpdate(held, [{ opponentRating: cfg.START_RATING, opponentRd: cfg.START_RD, score: 0, weight: 1 }], NOW).rating - held.rating;
  const half = of(owner({}, has), b, P[0]!)!;
  check(close(half.rating - held.rating, full * cfg.RECORDED_OWNER_FACTOR) && half.wins === 6 && half.losses === 3, "a recorded run moves its owner at half and adds nothing to their record");
  for (const why of ["recorded_unrated_source", "recorded_daily_limit"] as const) {
    const r = owner({ moved: false, frozen: why }, has);
    check(!of(r, b, P[0]!) && Boolean(of(r, a, P[0]!)), `a recorded run frozen (${why}) leaves its owner, and the live player still counts`);
  }
  const row = (type: string, rating: number, wins = 1) => ({ type, rating, wins, losses: 0, draws: 0 });
  check(gr.strongestFirst([row(P[0]!, 1200), row(P[1]!, 1500), row(P[3]!, 1200), row(P[2]!, 1200, 4)], P).map((g) => g.type).join() === [P[1], P[2], P[0], P[3]].join(), "strongest first; level ratings by games won, then the roster's order");
}

/* ------------------------------------------------------------------ 6: the screen */
{
  const { rosterFixture } = await import("./ranked-roster-fixture");
  const { RankedRoster } = await import("../src/components/career/RankedRoster");
  const draw = (answer: Answer) => renderToStaticMarkup(createElement(RankedRoster, { answer, onYou: () => {}, onRetry: () => {} }));
  const filled = rosterFixture("filled");
  const html = draw(filled);
  const drawn = [...html.matchAll(/data-roster-game="([^"]+)" data-rating="(\d+)"/g)].map((x) => [x[1], Number(x[2])] as const);
  check(filled.ok && drawn.map((d) => d[0]).join() === filled.roster.puzzles.played.map((g) => g.type).join() && drawn.every((d, i) => !i || drawn[i - 1]![1] >= d[1]), "the rows are the server's, strongest first");
  check(html.includes("1,402") && html.includes("Volt I<") && html.includes("· 9–3") && html.includes("104 to Volt I"), "a row has its rating, tier and record; the side's card its next division");
  const empty = draw(rosterFixture("empty"));
  check(!empty.includes("data-roster-game=") && /from 4\u00a0January\u00a02027/.test(empty) && empty.includes("Earlier matches don’t count"), "the first day says when ratings began to count, and lists no rating");
  const placing = draw(rosterFixture("placing"));
  check(placing.includes("Placement 3 of 5") && !/\d,\d{3}/.test(placing) && !placing.includes("data-rating") && placing.includes("9–3"), "placement: the record shows, no rating or tier does");
}

/* ------------------------------------------------------------------ the migration adds only */
{
  const sql = readFileSync("supabase/migrations/20270102130000_rated_game_ratings.sql", "utf8").replace(/--.*$/gm, "");
  const made = new Set([...sql.matchAll(/CREATE TABLE IF NOT EXISTS public\.(\w+)/g)].map((x) => x[1]!));
  const touched = [...sql.matchAll(/(?:INSERT INTO|UPDATE|DELETE FROM|ALTER TABLE|DROP\s+\w+(?: IF EXISTS)?|TRUNCATE)\s+(?:public\.)?([\w%]+)/g)].map((x) => x[1]!).filter((t) => t !== "%I");
  check(made.size === 3 && touched.length > 0 && touched.every((t) => made.has(t)), `the migration writes only its own tables (${[...new Set(touched)].join(", ")})`);
}

/* ------------------------------------------------------------------ 3, 4 and 5: the database */
let db: LocalDb | null = null;
let rest: RestServer | null = null;
if (!postgresBin()) {
  if (process.env["CI"]) check(false, "no PostgreSQL binaries on the CI runner");
  else console.log("  NOTE no PostgreSQL binaries found: the database part is not run (CI runs it)");
} else
  try {
    db = startLocalDb("rated-game-ratings-");
    check(db.failed === null, `all migrations apply in order${db.failed ? ` (${db.failed.file}: ${db.failed.error})` : ""}`);
    rest = await startRestServer(db.socketDir);
    process.env["SUPABASE_URL"] = rest.url;
    process.env["SUPABASE_PUBLISHABLE_KEY"] = ANON_KEY;
    process.env["SUPABASE_SERVICE_ROLE_KEY"] = SERVICE_KEY;
    await installServerFnPlugin();
    const q = (sql: string) => {
      const out = db!.psql(sql);
      if (!out.ok) throw new Error(`psql: ${out.err}`);
      return out.out.trim();
    };
    const { createClient } = await import("@supabase/supabase-js");
    const client = (key: string, token?: string) =>
      createClient<import("../src/integrations/supabase/types").Database>(rest!.url, key, {
        global: token ? { headers: { Authorization: `Bearer ${token}` } } : {},
        auth: { persistSession: false, autoRefreshToken: false, storage: undefined },
      });
    const admin = client(SERVICE_KEY);
    const rs = await import("../src/lib/rated/ratings.server");
    const gs = await import("../src/lib/rated/gameRatings.server");
    const rewards = await import("../src/lib/rated/rewards.server");
    const { myRankedRosterFn } = await import("../src/lib/rated/gameRatings.functions");
    q(`INSERT INTO auth.users (id, is_anonymous, email) SELECT ('00000000-0000-4000-8000-' || lpad(n::text, 12, '0'))::uuid, false, 'g' || n || '@example.com' FROM generate_series(100, 130) n`);
    for (let n = 100; n <= 130; n++) q(`SELECT public.create_profile('${uid(n)}', 'Roster_${n}', 3::smallint, DATE '1990-01-01', NULL)`);
    const [A, B, C, D] = [100, 101, 102, 103].map(uid) as [string, string, string, string];
    const games = (who: string) => q(`SELECT coalesce(string_agg(game || ' ' || wins || '-' || losses || '-' || draws || ' v' || version, ', ' ORDER BY game), 'none') FROM rated_game_ratings WHERE player_id = '${who}'`);
    /** Every table a match is recorded in, as one fingerprint. */
    const match = () =>
      ["rated_profiles", "rated_ratings", "rated_matches", "rated_match_players", "rated_games", "rated_pair_days", "rated_run_uses", "rated_standings", "rated_standings_meta"]
        .map((t) => q(`SELECT md5(coalesce(string_agg(r::text, '|' ORDER BY r::text), '')) FROM public.${t} r`)).join(" ");
    const okd = (o: Outcome) => {
      if (!o.ok) throw new Error(`refused: ${o.reason} ${o.message}`);
      return o;
    };

    // Before counting began: a match stored earlier than the migration never counts.
    const old = duel(C, D, [[P[0]!, 160, 120], [P[1]!, 160, 120]], { choice: "puzzles" });
    okd(await rs.recordRatedMatch(admin, old));
    q(`UPDATE rated_matches SET created_at = (SELECT started_at FROM rated_game_start) - interval '1 second' WHERE match_id = '${old.matchId}'`);
    check((await gs.rateMatchGames(admin, old.matchId)) === "not_counted" && games(C) === "none", "a match stored before counting began never counts");
    check((await gs.rateOwedGames(admin)) === 0 && q("SELECT count(*) FROM rated_game_ratings") === "0", "and the standings job never takes it up (no backfill)");

    // The match is recorded first; its games after, and nothing of the match moves.
    const first = duel(A, B, [[P[0]!, 160, 120], [R[0]!, 90, 140], [P[1]!, 160, 120]]);
    okd(await rs.recordRatedMatch(admin, first));
    const before = match();
    check((await gs.rateMatchGames(admin, first.matchId)) === "recorded", "a match's games are counted");
    check(match() === before, "the match's own ratings, profiles, outcome, games and standings are untouched");
    const key = (...gs: [string, string][]) => gs.sort(([x], [y]) => (x < y ? -1 : 1)).map(([g, r]) => `${g} ${r} v1`).join(", ");
    check(games(A).split(", ").sort().join() === key([P[0]!, "1-0-0"], [R[0]!, "0-1-0"], [P[1]!, "1-0-0"]).split(", ").sort().join(), `each game has its own row (${games(A)})`);
    const once = q("SELECT md5(string_agg(r::text, '|' ORDER BY r::text)) FROM rated_game_ratings r");
    check((await gs.rateMatchGames(admin, first.matchId)) === "duplicate" && okd(await rewards.finishRatedMatch(admin, first)).status === "duplicate", "asked again it is a duplicate, through the settlement too");
    check(q("SELECT md5(string_agg(r::text, '|' ORDER BY r::text)) FROM rated_game_ratings r") === once, "and changes nothing");

    // The settlement counts it, once, however many ask at once; and two matches at once both count.
    const raced = duel(A, B, [[P[0]!, 120, 160], [P[2]!, 120, 160]], { choice: "puzzles" });
    await Promise.all(Array.from({ length: 5 }, () => rewards.finishRatedMatch(admin, raced)));
    check(games(A).includes(`${P[0]} 1-1-0 v2`) && games(A).includes(`${P[2]} 0-1-0 v1`), `five settlements at once count once (${games(A)})`);
    const [x, y] = [duel(A, C, [[P[3]!, 160, 120], [P[4]!, 160, 120]], { choice: "puzzles" }), duel(A, D, [[P[3]!, 160, 120], [P[4]!, 160, 120]], { choice: "puzzles" })];
    for (const m of [x, y]) okd(await rs.recordRatedMatch(admin, m));
    const both = await Promise.all([gs.rateMatchGames(admin, x.matchId), gs.rateMatchGames(admin, y.matchId)]);
    check(both.every((r) => r === "recorded") && games(A).includes(`${P[3]} 2-0-0 v2`), "two matches of one player at once both count");

    // The stale guard itself: a row that changed since it was read stores nothing, not even the match's mark.
    const late = duel(A, C, [[P[3]!, 160, 120], [P[4]!, 160, 120]], { choice: "puzzles" });
    okd(await rs.recordRatedMatch(admin, late));
    const staleRow = { player_id: A, game: P[3], expect: 1, rating: 1500, rd: 90, volatility: 0.06, matches: 3, wins: 3, losses: 0, draws: 0 };
    const stale = q(`SELECT public.rated_game_apply('${JSON.stringify({ match_id: late.matchId, at: new Date().toISOString(), rows: [{ ...staleRow, game: P[5], expect: 0 }, staleRow] })}'::jsonb) ->> 'status'`);
    check(stale === "stale" && !games(A).includes(P[5]!) && q(`SELECT count(*) FROM rated_game_matches WHERE match_id = '${late.matchId}'`) === "0", "a row changed since it was read: nothing is stored, and the match is still to count");

    // A failure: the match stands exactly as it would, its games counted by the standings job's next run.
    q("REVOKE EXECUTE ON FUNCTION public.rated_game_apply(jsonb) FROM service_role");
    const owed = duel(B, D, [[P[0]!, 160, 120], [P[1]!, 160, 120]], { choice: "puzzles" });
    const out = okd(await rewards.finishRatedMatch(admin, owed));
    check(out.status === "recorded" && out.players.every((p) => p.moved) && !games(D).includes(P[0]!), "a failure never fails the match or moves its result");
    let threw = false;
    await rewards.runStandingsAndBadges(admin).catch(() => void (threw = true));
    check(threw, "the standings job says so while it can't count them");
    q("GRANT EXECUTE ON FUNCTION public.rated_game_apply(jsonb) TO service_role");
    await rewards.runStandingsAndBadges(admin);
    check(games(D).includes(`${P[0]} 0-1-0 v1`) && games(A).includes(`${P[3]} 3-0-0 v3`), "the standings job counts what was owed");
    check(q("SELECT public.rated_game_owed(500)::text") === "[]" && (await gs.rateOwedGames(admin)) === 0, "then nothing is owed, and a later run counts nothing twice");

    // The 4th match against one opponent in a day (A has met B twice).
    for (let i = 0; i < 2; i++) okd(await rewards.finishRatedMatch(admin, duel(A, B, [[P[6]!, 160, 120], [P[7]!, 160, 120]], { choice: "puzzles" })));
    const frozen = okd(await rewards.finishRatedMatch(admin, duel(A, B, [[P[6]!, 160, 120], [P[7]!, 160, 120]], { choice: "puzzles" })));
    check(frozen.players.every((p) => p.frozen === "same_opponent_today") && games(A).includes(`${P[6]} 1-0-0 v1`) && games(B).includes(`${P[6]} 0-1-0 v1`), `the 4th match against one opponent in a day counts for neither (${games(A)})`);

    // The phone's own answer.
    const answers: string[] = [];
    const ask = async (who: string) => {
      const a = await callServerFn<Answer>(myRankedRosterFn, undefined, accountToken(who));
      answers.push(JSON.stringify(a));
      if (!a.ok) throw new Error(`roster: ${a.reason}`);
      return a.roster;
    };
    const all = (r: Awaited<ReturnType<typeof ask>>) => [...r.puzzles.played, ...r.arcade.played];
    const nobody = await ask(uid(130));
    check(all(nobody).length === 0 && nobody.placement === "Placement 1 of 5" && nobody.puzzles.rest.length === P.length && nobody.arcade.rest.length === R.length, "someone who never played: nothing rated, every ranked game listed");
    check(nobody.sinceMs === Number(q("SELECT public.rated_ms(started_at) FROM rated_game_start")), "the day counting began is the database's");
    const E = uid(104);
    for (let i = 0; i < 3; i++) okd(await rewards.finishRatedMatch(admin, duel(E, uid(110 + i), [[P[1]!, 120, 160], [P[0]!, 160, 120], [P[1]!, 120, 160]], { choice: "puzzles" })));
    const placing = await ask(E);
    check(all(placing).length === 2 && all(placing).every((g) => g.rating === null) && placing.puzzles.rating === null && placing.placement !== null, "in placement: the games and records, every rating hidden");
    check(all(placing).map((g) => g.type).join() === P.slice(0, 2).join() && !answers.at(-1)!.match(/\d{3,4}\.\d/), "and the order is the roster's, which gives nothing away");
    for (let i = 3; i < 6; i++) okd(await rewards.finishRatedMatch(admin, duel(E, uid(110 + i), [[P[1]!, 120, 160], [P[2]!, 160, 120], [R[0]!, 160, 120]])));
    const placed = await ask(E);
    const strongest = placed.puzzles.played;
    check(placed.placement === null && strongest.length === 3 && strongest.every((g, i) => g.rating !== null && (!i || strongest[i - 1]!.rating! >= g.rating)) && strongest.at(-1)!.type === P[1], "placed: strongest first, each with its rating");
    const st = strongest.find((g) => g.type === P[1])!;
    check(st.wins === 0 && st.losses === 9 && placed.puzzles.rating !== null && placed.arcade.played.length === 1 && !placed.puzzles.rest.includes(P[1]!), "its record and its side are right");

    // A game that has left Ranked keeps its stored rating and isn't listed.
    const outType = (await import("../src/lib/duel/catalogue")).PUZZLE_TYPES.find((t) => isLiveType(t) && !isRanked(t) && mt.gamePool(t) === "puzzles")!;
    q(`INSERT INTO rated_game_ratings (player_id, game, rating, rd, volatility, matches, wins, last_at) VALUES ('${E}', '${outType}', 2000, 80, 0.06, 5, 5, now())`);
    const left = await ask(E);
    check(!all(left).some((g) => g.type === outType) && !left.puzzles.rest.includes(outType) && q(`SELECT rating FROM rated_game_ratings WHERE game = '${outType}'`) === "2000", "a game that left Ranked isn't listed, and its rating stays stored");

    check(answers.every((a) => !/00000000-0000-4000-8000-/.test(a)), "no account id leaves the server");
    await callServerFn(myRankedRosterFn, undefined, null as never).then(() => check(false, "signed out: refused"), () => check(true, "signed out: refused"));
    for (const [name, c] of [["anon", client(ANON_KEY)], ["a signed-in phone", client(ANON_KEY, userToken(E))]] as const) {
      for (const t of ["rated_game_ratings", "rated_game_matches", "rated_game_start"]) {
        const r = await (c.from as unknown as (t: string) => { select: (c: string) => Promise<{ data: unknown[] | null; error: unknown }> }).call(c, t).select("*");
        check(Boolean(r.error), `${name} can't read ${t}`);
      }
      for (const [fn, args] of [["rated_game_state", { p_match_id: first.matchId }], ["rated_game_apply", { p: {} }], ["rated_game_owed", { p_limit: 1 }], ["rated_game_list", { p_user_id: E }]] as const) {
        const r = await (c.rpc as unknown as (f: string, a: unknown) => Promise<{ error: unknown }>).call(c, fn, args);
        check(Boolean(r.error), `${name} can't run ${fn}`);
      }
    }
    q(`DELETE FROM auth.users WHERE id = '${E}'`);
    check(games(E) === "none", "a removed player's game ratings go with them");
  } catch (err) {
    check(false, `database: threw ${err instanceof Error ? (err.stack ?? err.message).split("\n").slice(0, 5).join(" | ") : String(err)}`);
  } finally {
    await rest?.stop();
    db?.stop();
  }

console.log(`rated-game-ratings-check: ${passes} passed, ${failures.length} failed`);
console.log(failures.length ? "FAIL" : "PASS");
process.exit(failures.length ? 1 : 0);
