/**
 * career-check (25 Dec 2026; docs/rated/career.md): what the career page is told, from stored rated matches. On a local
 * PostgreSQL with every migration applied (scripts/server-fn-harness.ts), through the real ratings engine and the real
 * server function:
 *
 *  1. No matches, and placement: a page with no rating, peak, line or categories, and the matches played so far.
 *  2. A history: the line is the Joulz Rating the engine stored after each match, from the first one stored; peak, win
 *     rate, changes, best scores and rivals are the stored ones; a match that didn't count is listed and not counted.
 *  3. A partial history: a match with no stored rating leaves a gap. Nothing is filled in.
 *  4. A season: its matches only, best scores and rivals over every season.
 *  5. Another player: only what is already public, by public id; a block either way, a hidden player, a guest and an
 *     unknown id answer alike.
 *  6. Reading changes nothing stored, no account id leaves the server, and phones can't run rated_career.
 *
 *   bun scripts/career-check.ts
 */
import { accountToken, ANON_KEY, callServerFn, installServerFnPlugin, postgresBin, SERVICE_KEY, startLocalDb, startRestServer, type LocalDb, type RestServer } from "./server-fn-harness";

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
if (!postgresBin()) {
  if (process.env["CI"]) {
    console.log("career-check: 0 passed, 1 failed\n  FAIL no PostgreSQL binaries on the CI runner\nFAIL");
    process.exit(1);
  }
  console.log("  NOTE no PostgreSQL binaries found: not run (CI runs it)");
  process.exit(0);
}
console.log = () => {};
console.warn = () => {};
console.error = () => {};

const mt = await import("../src/lib/rated/match");
const catalogue = await import("../src/lib/duel/catalogue");
const { dealtSignature } = await import("../src/lib/duel/dealSignature");
type Result = import("../src/lib/data/ratings").RatedMatchResult;
type Outcome = import("../src/lib/data/ratings").RatedMatchOutcome;
type Answer = import("../src/lib/rated/career").CareerAnswer;
type Mine = import("../src/lib/rated/career").MyCareer;
type Theirs = import("../src/lib/rated/career").TheirCareer;

const PUZZLES = catalogue.ACTIVE_PUZZLE_TYPES.filter((t) => mt.gamePool(t) === "puzzles" && mt.gameCategory(t) === "logic");
const [ONE, TWO] = [PUZZLES[0]!, PUZZLES[1]!];
const uid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const [A, B, C, NEW, FEW, TEEN, GUEST] = [100, 101, 102, 103, 104, 105, 106].map(uid) as [string, string, string, string, string, string, string];
let seq = 0;
const mid = () => `20000000-0000-4000-8000-${String(++seq).padStart(12, "0")}`;
const DAY = 86_400_000;
function duel(a: string, b: string, scores: [number, number][]): Result {
  return {
    matchId: mid(), format: { kind: "duel", bestOf: 3 }, choice: "puzzles",
    players: [{ playerId: a, side: "live" }, { playerId: b, side: "live" }],
    games: scores.map(([x, y], i) => {
      const type = i ? TWO : ONE;
      return { type, pool: mt.gamePool(type)!, category: mt.gameCategory(type)!, version: "classic", signature: dealtSignature(type), scores: { [a]: x, [b]: y } };
    }),
  };
}
const WIN: [number, number][] = [[150, 100], [152, 90]];
const LOSS: [number, number][] = [[100, 150], [90, 152]];
const SPLIT: [number, number][] = [[161, 100], [100, 150], [170, 120]];

let db: LocalDb | null = null;
let rest: RestServer | null = null;
try {
  db = startLocalDb("career-check-");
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
  const { careerFn } = await import("../src/lib/rated/career.functions");
  const { publicIdOf } = await import("../src/lib/identity/publicIds.server");

  q(`INSERT INTO auth.users (id, is_anonymous, email) SELECT ('00000000-0000-4000-8000-' || lpad(n::text, 12, '0'))::uuid, n = 106, CASE WHEN n = 106 THEN NULL ELSE 'c' || n || '@example.com' END FROM generate_series(100, 106) n`);
  const year = new Date().getUTCFullYear();
  for (let n = 100; n < 106; n++) q(`SELECT public.create_profile('${uid(n)}', 'Career_${n}', ${n - 98}::smallint, DATE '${n === 105 ? year - 15 : 1990}-01-01', NULL)`);

  const answers: Answer[] = [];
  const ask = async (who: string, player?: string): Promise<Answer> => {
    const a = await callServerFn<Answer>(careerFn, player ? { player } : {}, accountToken(who));
    answers.push(a);
    return a;
  };
  const mine = async (who: string): Promise<Mine> => {
    const a = await ask(who);
    if (!a.ok || a.career.kind !== "mine") throw new Error(`career of ${who}: ${JSON.stringify(a)}`);
    return a.career;
  };
  const start = Date.now() - 20 * DAY;
  const log: { r: Result; o: Outcome; at: number }[] = [];
  const play = async (r: Result, at: number) => {
    const o = await rs.recordRatedMatch(admin, r, at);
    if (!o.ok) throw new Error(`match ${r.matchId}: ${JSON.stringify(o)}`);
    log.push({ r, o, at });
    return r.matchId;
  };

  /* 1. nothing yet, and placement */
  const none = await mine(NEW);
  check(none.rating === null && none.peak === null && none.tier === null && none.week === null, "no matches: no rating, peak or tier");
  check(none.points.length === 0 && none.matches.length === 0 && none.best.length === 0 && none.rivals.length === 0 && none.categories.length === 0, "no matches: every list empty");
  check(none.played === 0 && none.wins === 0 && none.placement.played === 0 && none.placement.of === 5 && !none.placement.done, "no matches: 0 of 5 placement matches");
  await play(duel(FEW, C, WIN), start);
  await play(duel(FEW, C, LOSS), start + DAY);
  const few = await mine(FEW);
  check(few.rating === null && few.peak === null && few.points.length === 0 && few.categories.length === 0 && few.week === null, "placement: rating, peak, line and categories stay hidden");
  check(few.placement.played === 2 && few.played === 2 && few.wins === 1 && few.matches.length === 2, "placement: two matches played, one won, both listed");
  check(few.matches.every((m) => m.change === null) && few.matches[0]!.result === "loss" && few.matches[1]!.result === "win", "placement: newest first, no change shown");

  /* 2. a history: the engine's own answers are what the page is told */
  for (let i = 0; i < 9; i++) await play(duel(A, B, i % 3 === 2 ? LOSS : i % 3 ? SPLIT : WIN), start + i * DAY);
  const frozenDay = start + 9 * DAY;
  for (let i = 0; i < 5; i++) await play(duel(A, B, WIN), frozenDay + i * 60_000);
  await play(duel(A, C, LOSS), start + 11 * DAY);
  const own = (who: string) => log.filter((x) => x.r.players.some((p) => p.playerId === who)).map((x) => ({ ...x, c: (x.o as Extract<Outcome, { ok: true }>).players.find((p) => p.playerId === who)! }));
  const afters = (rows: ReturnType<typeof own>) => rows.flatMap((x) => (x.c.joulz.after === null ? [] : [Math.round(x.c.joulz.after)]));
  const theLine = afters(own(A));
  const a = await mine(A);
  const counted = Number(q(`SELECT count(*) FROM rated_match_players WHERE player_id = '${A}' AND side = 'live' AND counted`));
  const won = Number(q(`SELECT count(*) FROM rated_match_players WHERE player_id = '${A}' AND side = 'live' AND counted AND result = 'win'`));
  check(theLine.length > 0 && theLine.length < 15, `control: placement matches store no rating (${theLine.length} of 15 stored)`);
  check(JSON.stringify(a.points) === JSON.stringify(theLine), `the line is each stored rating, oldest first (${a.points.join()} v ${theLine.join()})`);
  check(a.peak === Math.max(...theLine, a.rating!), `the peak is the highest stored (${a.peak})`);
  check(a.rating !== null && a.tier !== null && !a.season, "placed: a rating and its tier; no season running, no season named");
  check(counted < 15 && a.played === counted && a.wins === won, `matches and wins are the counted ones (${a.wins} of ${a.played}; ${15 - counted} didn't count)`);
  check(a.matches.length === 15 && a.listed === 15, "every match is listed, those that didn't count too");
  const changes = own(A).reverse().map((x) => (x.c.joulz.before === null || x.c.joulz.after === null ? null : Math.round(x.c.joulz.after) - Math.round(x.c.joulz.before)));
  check(JSON.stringify(a.matches.map((m) => m.change)) === JSON.stringify(changes), "each match's change is its stored before and after");
  check(a.matches[0]!.them?.kind === "card" && a.matches[0]!.them.name === "Career_102" && a.matches[1]!.them?.kind === "card" && a.matches[1]!.them.name === "Career_101", "each match names its opponent, newest first");
  check(a.matches[14]!.score?.mine === 2 && a.matches[14]!.score.theirs === 0 && a.matches[13]!.score?.mine === 2 && a.matches[13]!.score.theirs === 1, "games won and lost from the stored scores");
  check(a.matches.every((m) => !m.report), "a match whose settled result isn't held offers no report");
  check(a.best.length === 2 && a.best[0]!.type === TWO && a.best[0]!.score === 170 && a.best[1]!.type === ONE && a.best[1]!.score === 161, `best scores are the highest stored in each game (${JSON.stringify(a.best)})`);
  const byB = own(A).filter((x) => x.r.players.some((p) => p.playerId === B));
  check(a.rivals.length === 2 && a.rivals[0]!.wins === byB.filter((x) => x.c.result === "win").length && a.rivals[0]!.losses === 3 && a.rivals[0]!.played === 14, `rivals: the record against each (${a.rivals.map((r) => `${r.wins}-${r.losses}`).join()})`);
  check(a.rivals[0]!.latest.slice(0, 5).every((r) => r === "win") && a.rivals[1]!.latest[0] === "loss", "rivals: the newest results first");
  check(a.categories.length === 1 && a.categories[0]!.category === "logic", "category ratings for the categories played, no others");
  const b = await mine(B);
  check(b.wins === 3 && b.points.length > 0 && JSON.stringify(b.points) === JSON.stringify(afters(own(B))), "the opponent's page is their own history");

  // A settled match the engine still holds: its own winners decide a level game, and it has a report.
  const level = await play(duel(A, C, [[150, 100], [140, 140], [150, 100]]), start + 12 * DAY);
  q(`INSERT INTO public.mm_matches (id, format, choice, kind, status, result) VALUES ('${level}', 'bo3', 'puzzles', 'live', 'settled', '{"games": [{"winner": "b"}, {"winner": "a"}, {"winner": "b"}]}')`);
  q(`INSERT INTO public.mm_match_players (match_id, user_id, slot, rating_before) VALUES ('${level}', '${C}', 1, 1000), ('${level}', '${A}', 2, 1000)`);
  const held = (await mine(A)).matches[0]!;
  check(held.id === level && held.report && held.score?.mine === 2 && held.score.theirs === 1, "a held match: its stored winners, and a report");
  const loose = await play(duel(A, C, [[150, 100], [140, 140], [150, 100]]), start + 13 * DAY);
  check((await mine(A)).matches.find((m) => m.id === loose)!.score === null, "a level game with no stored winner: no score is made up");

  /* 3. a partial history */
  const before = await mine(A);
  const gap = own(A).filter((x) => x.c.joulz.after !== null)[0]!;
  q(`BEGIN; SET LOCAL session_replication_role = replica; UPDATE public.rated_matches SET outcome = '[]' WHERE match_id = '${gap.r.matchId}'; COMMIT`);
  const part = await mine(A);
  check(part.points.length === before.points.length - 1 && JSON.stringify(part.points) === JSON.stringify(before.points.slice(1)), "a match with no stored rating: the line starts at the next stored one");
  check(part.matches.find((m) => m.id === gap.r.matchId)?.change === null && part.matches.length === before.matches.length, "it is still listed, with no change shown");

  /* 5. another player */
  const pub = async (id: string) => (await publicIdOf(admin, id))!;
  const [pubA, pubB, pubC, pubNew, pubTeen] = [await pub(A), await pub(B), await pub(C), await pub(NEW), await pub(TEEN)];
  const seen = await ask(A, pubB);
  const theirs = seen.ok && seen.career.kind === "theirs" ? (seen.career as Theirs) : null;
  check(!!theirs && theirs.them.kind === "card" && theirs.them.name === "Career_101" && theirs.rating === b.rating && theirs.tier?.label === b.tier?.label, "another player: their name, rating and tier");
  check(JSON.stringify(Object.keys(theirs ?? {}).sort()) === JSON.stringify(["arcade", "categories", "colour", "kind", "met", "playerId", "puzzles", "rating", "them", "tier"]), `another player: no history, matches, best scores or rivals (${Object.keys(theirs ?? {}).join()})`);
  check(theirs?.met?.played === 14 && theirs.met.wins === a.rivals[0]!.wins, "another player: your own record against them");
  const stranger = await ask(NEW, pubB);
  check(stranger.ok && stranger.career.kind === "theirs" && stranger.career.met === null, "a stranger sees no record between other players");
  const unplaced = await ask(A, pubNew);
  check(unplaced.ok && unplaced.career.kind === "theirs" && unplaced.career.rating === null && unplaced.career.categories.length === 0, "a player not placed yet: no rating");
  const number = (id: string) => q(`SELECT player_number FROM public.profiles WHERE user_id = '${id}'`);
  check(JSON.stringify(await ask(A, number(B))) === JSON.stringify(seen), "a player number, as a leaderboard row shows it, opens the same page");
  check(JSON.stringify(await ask(A, number(TEEN))) === JSON.stringify({ ok: false, reason: "unavailable" }) && JSON.stringify(await ask(A, "99999999")) === JSON.stringify({ ok: false, reason: "unavailable" }), "a hidden player's number and an unknown one are not available");
  const self = await ask(A, pubA);
  check(self.ok && self.career.kind === "mine", "your own public id is your own page");
  const refused = JSON.stringify({ ok: false, reason: "unavailable" });
  check(JSON.stringify(await ask(A, "nobody")) === refused && JSON.stringify(await ask(A, "00000000-0000-4000-9000-000000000001")) === refused && JSON.stringify(await ask(A, B)) === refused, "an unknown id, and an account id, are not available");
  q(`INSERT INTO public.player_public_ids (user_id) VALUES ('${GUEST}') ON CONFLICT DO NOTHING`);
  check(JSON.stringify(await ask(A, await pub(GUEST))) === refused, "a guest has no page");
  check(JSON.stringify(await ask(A, pubTeen)) === refused, "a player hidden outside their rooms is not available");
  q(`INSERT INTO public.player_blocks (blocker_id, blocked_id) VALUES ('${B}', '${A}')`);
  check(JSON.stringify(await ask(A, pubB)) === refused && JSON.stringify(await ask(B, pubA)) === refused && JSON.stringify(await ask(A, number(B))) === refused, "a block is not available, either way");
  const blocked = await mine(A);
  check(blocked.rivals.length === 1 && blocked.matches.filter((m) => m.them?.kind === "hidden").length === 14 && !JSON.stringify(blocked).includes("Career_101"), "your own page: a blocked player is Hidden player, and no rival");
  q(`DELETE FROM public.player_blocks`);

  /* 4. a season */
  const cut = start + 10 * DAY;
  q(`UPDATE public.pass_seasons SET starts_at = '${new Date(cut).toISOString()}', ends_at = now() + interval '30 days' WHERE id = (SELECT min(id) FROM public.pass_seasons WHERE kind = 'season')`);
  const name = q(`SELECT name FROM public.pass_seasons WHERE id = (SELECT min(id) FROM public.pass_seasons WHERE kind = 'season')`);
  const s = await mine(A);
  check(s.season === name && s.matches.length === 3 && s.matches.every((m) => m.atMs >= cut) && s.played <= 3, `a season: its own matches (${s.season}, ${s.matches.length})`);
  check(JSON.stringify(s.points) === JSON.stringify(afters(own(A).filter((x) => x.at >= cut))), "a season: its own line");
  check(JSON.stringify(s.best) === JSON.stringify(before.best) && s.rivals.length === 2, "a season: best scores and rivals stay over every season");
  const quiet = await mine(B);
  check(quiet.rating !== null && quiet.points.length === 0 && quiet.matches.length === 0 && quiet.peak === quiet.rating, "a season with no match yet: the rating kept, no line");

  /* a deleted opponent */
  q(`DELETE FROM auth.users WHERE id = '${C}'`);
  const gone = (await mine(A)).matches[0]!;
  check(gone.them?.kind === "hidden" && gone.them.deleted === true, "a deleted opponent is Deleted player");

  /* 6. read only, private */
  const print = () => q(`SELECT md5(coalesce((SELECT string_agg(m::text, '|' ORDER BY match_id) FROM rated_matches m), '') || coalesce((SELECT string_agg(p::text, '|' ORDER BY match_id, player_id) FROM rated_match_players p), '') || coalesce((SELECT string_agg(p::text, '|' ORDER BY player_id) FROM rated_profiles p), '') || coalesce((SELECT string_agg(r::text, '|' ORDER BY r::text) FROM rated_ratings r), ''))`);
  const stored = print();
  await mine(A);
  await ask(A, pubB);
  check(print() === stored, "reading a career changes nothing stored");
  check(!JSON.stringify(answers).includes("-0000-4000-8000-0000000001"), "no account id leaves the server");
  check(!JSON.stringify(answers).includes("@example.com"), "no email leaves the server");
  const privs = q(`SELECT string_agg(r || ':' || has_function_privilege(r, 'public.rated_career(uuid, timestamptz, integer)', 'EXECUTE'), ',') FROM unnest(ARRAY['anon', 'authenticated', 'service_role']) r`);
  check(privs === "anon:false,authenticated:false,service_role:true", `only the server runs rated_career (${privs})`);
  void pubC;
} catch (err) {
  check(false, `harness: ${err instanceof Error ? (err.stack ?? err.message).split("\n").slice(0, 4).join(" | ") : String(err)}`);
} finally {
  await rest?.stop();
  db?.stop();
}

console.log = quietLog;
console.log(`career-check: ${passes} passed, ${failures.length} failed`);
if (failures.length) {
  console.log("FAIL");
  process.exit(1);
}
console.log("PASS");
process.exit(0);
