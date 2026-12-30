/**
 * ranked-story-check (30 Dec 2026; docs/rated/story.md): rivals, mastery, seasons and best moments, from stored rated
 * matches. On a local PostgreSQL 16 with every migration, matches go through the real ratings engine and room results,
 * then the real server functions answer:
 *
 * - the pure words and rules (src/lib/rated/story.ts);
 * - a rival at three Ranked meetings and not before, by season and by game; never through a block;
 * - Proven and Master, the average of the last ten (from five), a new version starting it again and stars staying;
 *   friends' averages without their single scores; the day's places once a UK day;
 * - a season's figures kept as it closes, before the reset, and its story shown once;
 * - one moment a match, for the first reason that is true, and the clip's round only for its own player;
 * - a shared link: testers only make one, anyone opens it, and it carries nothing of either account but what is drawn;
 * - nothing stored about a match changes, no account id leaves, and only the server runs any of it.
 *
 *   bun scripts/ranked-story-check.ts
 */
import { accountToken, ANON_KEY, callServerFn, installServerFnPlugin, postgresBin, SERVICE_KEY, startLocalDb, startRestServer, type LocalDb, type RestServer } from "./server-fn-harness";

const say = console.log.bind(console);
let passes = 0;
const failures: string[] = [];
function check(ok: boolean, label: string): void {
  if (ok) passes++;
  else {
    failures.push(label);
    say(`  FAIL ${label}`);
  }
}
if (!postgresBin()) {
  if (process.env["CI"]) {
    console.log("ranked-story-check: 0 passed, 1 failed\n  FAIL no PostgreSQL binaries on the CI runner\nFAIL");
    process.exit(1);
  }
  console.log("  NOTE no PostgreSQL binaries found: not run (CI runs it)");
  process.exit(0);
}
console.log = () => {};
console.warn = () => {};
const serverErrors: string[] = [];
console.error = (...a: unknown[]) => void serverErrors.push(a.map(String).join(" "));

const mt = await import("../src/lib/rated/match");
const catalogue = await import("../src/lib/duel/catalogue");
const st = await import("../src/lib/rated/story");
const { dealtSignature } = await import("../src/lib/duel/dealSignature");
const { CLIP_TYPES } = await import("../src/lib/rated/clipTypes.data");
const { REPLAY_TYPES } = await import("../src/lib/replay/steppers");
type Result = import("../src/lib/data/ratings").RatedMatchResult;
type MyStory = import("../src/lib/rated/story").MyStory;
type StoryAnswer = import("../src/lib/rated/story").StoryAnswer;
type MatchStory = import("../src/lib/rated/story").MatchStory;
type MomentDetail = import("../src/lib/rated/story").MomentDetail;
type SharedMoment = import("../src/lib/rated/story").SharedMoment;

/* ------------------------------------------------------------------ the pure rules */
{
  check(REPLAY_TYPES.length === CLIP_TYPES.size && REPLAY_TYPES.every((t) => CLIP_TYPES.has(t)), "the clip list is the games a run can be drawn again for");
  const r = (outcome: "won" | "lost" | "drawn", games: [number, number][], ending: unknown = null) => ({
    outcome, ending: ending as never, match: { bestOf: 3 }, games: games.map(([myScore, theirScore]) => ({ type: "freekick", myScore, theirScore })),
    myGames: games.filter(([a, b]) => a > b).length, theirGames: games.filter(([a, b]) => a < b).length,
  });
  check(st.swingOf(r("won", [[164, 151], [131, 158], [200, 188]])) === 2, "a match that went to its last game swung on it");
  check(st.swingLine(r("won", [[164, 151], [131, 158], [200, 188]])) === "Level at 1–1, then you won the last game 200–188.", "and says so");
  check(st.swingOf(r("won", [[170, 100], [180, 170]])) === 0 && st.swingOf(r("lost", [[100, 110], [90, 170]])) === 1, "else it swung on the widest win of the player who won");
  check(st.swingOf(r("won", [[170, 100]], { kind: "forfeit" })) === null && st.swingOf(r("drawn", [[1, 2], [2, 1]])) === null, "never on a forfeit or a draw");
  const g = (earned: string[], open: string[], masterWins = 0) => st.nextStar({ type: "freekick", earned: earned as never, open: open as never, masterWins });
  const all = ["easy", "normal", "hard", "proven", "master"];
  check(g(["easy", "normal"], all)!.title === "1 star to finish Practice" && g(["easy", "normal"], all)!.how === "Score 175 on Hard in Practice", "the next goal is the first star still to earn");
  check(g(["easy", "normal", "hard"], all)!.title === "1 score to Proven", "then Proven");
  check(g(["easy", "normal", "hard", "proven"], all, 1)!.title === "2 wins to Master" && g(all, all) === null, "then Master's wins, then nothing");
  check(st.topText({ place: 5, players: 99 }) === null && st.topText({ place: 5, players: 100 }) === "Top 5%", "a Top N% from 100 players");
  check(st.leadText({ wins: 13, losses: 9 }) === "You lead 13–9" && st.gapText({ wins: 12, losses: 9 }) === "You lead by three", "your number first");
}

/* ------------------------------------------------------------------ the server */
const LOGIC = catalogue.ACTIVE_PUZZLE_TYPES.filter((t) => mt.gamePool(t) === "puzzles" && mt.gameCategory(t) === "logic" && catalogue.isDealt(t));
const [ONE, TWO, THREE] = [LOGIC[0]!, LOGIC[1]!, "freekick"] as const;
const uid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const [A, B, C, D, STRANGER] = [100, 101, 102, 103, 104].map(uid) as [string, string, string, string, string];
const NAME = (id: string) => `Story_${Number(id.slice(-3))}`;
let seq = 0;
const mid = (n: number) => `20000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const DAY = 86_400_000;
type Played = [type: string, a: number, b: number];
function duel(a: string, b: string, games: Played[], signature = dealtSignature): Result {
  return {
    matchId: mid(++seq), format: { kind: "duel", bestOf: 3 }, choice: "mixed",
    players: [{ playerId: a, side: "live" }, { playerId: b, side: "live" }],
    games: games.map(([type, x, y]) => ({ type, pool: mt.gamePool(type)!, category: mt.gameCategory(type)!, version: "classic", signature: signature(type), scores: { [a]: x, [b]: y } })),
  };
}

let db: LocalDb | null = null;
let rest: RestServer | null = null;
try {
  db = startLocalDb("ranked-story-check-");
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
  const admin = createClient<import("../src/integrations/supabase/types").Database>(rest.url, SERVICE_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
  const rs = await import("../src/lib/rated/ratings.server");
  const { noteRatedMatchInSeason } = await import("../src/lib/seasons/seasons.server");
  const fns = await import("../src/lib/rated/story.functions");
  const story = await import("../src/lib/data/story.server");
  const { GAME_VERSIONS } = await import("../src/lib/rated/gameVersions");

  q(`INSERT INTO auth.users (id, is_anonymous, email) SELECT ('00000000-0000-4000-8000-' || lpad(n::text, 12, '0'))::uuid, false, 's' || n || '@example.com' FROM generate_series(100, 104) n`);
  for (const id of [A, B, C, D, STRANGER]) q(`SELECT public.create_profile('${id}', '${NAME(id)}', ${Number(id.slice(-3)) - 98}::smallint, DATE '1990-01-01', NULL)`);
  for (const id of [A, B, C, D]) q(`SELECT shop.add_tester('${NAME(id)}', 'story check')`);
  q(`SELECT pass.set_season_dates('s1', now() - interval '40 days', NULL, 'Season 1')`);

  const SEASON = q(`SELECT name FROM pass_seasons WHERE id = 's1'`);
  const answers: unknown[] = [];
  const ask = async <T,>(fn: unknown, data: Record<string, unknown>, who: string | null): Promise<T> => {
    const a = await callServerFn<T>(fn as never, data as never, who ? accountToken(who) : undefined);
    answers.push(a);
    return a;
  };
  const mine = async (who: string): Promise<MyStory> => {
    const a = await ask<StoryAnswer>(fns.storyFn, {}, who);
    if (!a.ok) throw new Error(`story of ${who}: ${JSON.stringify(a)}`);
    return a.story;
  };
  /** One match: its room and results as the room stores them, then the ratings engine, then its season. */
  const play = async (r: Result, at: number): Promise<string> => {
    const [a, b] = r.players.map((p) => p.playerId) as [string, string];
    const room = r.matchId.replace(/^2/, "3");
    const iso = new Date(at).toISOString();
    const games = r.games.map((g) => ({ type: g.type, winner: g.scores[a]! === g.scores[b]! ? "draw" : g.scores[a]! > g.scores[b]! ? "a" : "b" }));
    const pub = JSON.stringify(r.games.map((g) => ({ type: g.type, timeLimitMs: 90_000 })));
    q(`INSERT INTO duels (id, room_code, host_user_id, status, phase, current_round, round_order, puzzles_public) VALUES ('${room}', 'S${String(seq).padStart(3, "0")}', '${a}', 'finished', 'winner_reveal', ${games.length}, '${JSON.stringify(r.games.map((g) => g.type))}', '${pub}')`);
    q(`INSERT INTO duel_secrets (duel_id, puzzles_private, puzzles_public) VALUES ('${room}', '${JSON.stringify(r.games.map(() => ({})))}', '${pub}')`);
    [a, b].forEach((id, i) => {
      q(`INSERT INTO duel_players (duel_id, player_slot, display_name, user_id) VALUES ('${room}', ${i + 1}, '${NAME(id)}', '${id}')`);
      r.games.forEach((g, k) => q(`INSERT INTO round_results (duel_id, player_slot, round_number, answer, is_correct, ms_remaining, score) VALUES ('${room}', ${i + 1}, ${k + 1}, 'run-of-${i + 1}-game-${k + 1}', true, 30000, ${g.scores[id]})`));
    });
    const result = JSON.stringify({ games, players: [a, b].map((id) => ({ userId: id, timesMs: r.games.map((g) => 100_000 - g.scores[id]! * 300) })) });
    q(`INSERT INTO mm_matches (id, format, choice, kind, status, duel_id, result) VALUES ('${r.matchId}', 'bo3', 'mixed', 'live', 'settled', '${room}', '${result}')`);
    [a, b].forEach((id, i) => q(`INSERT INTO mm_match_players (match_id, user_id, slot, rating_before) VALUES ('${r.matchId}', '${id}', ${i + 1}, 1000)`));
    const o = await rs.recordRatedMatch(admin, r, at);
    if (!o.ok) throw new Error(`match ${r.matchId}: ${JSON.stringify(o)}`);
    for (const p of o.players) await noteRatedMatchInSeason(admin, { userId: p.playerId, matchId: r.matchId, finishedAt: iso, tier: p.tier.after?.tier ?? null, tierLabel: p.tier.after?.label ?? null, placementDone: p.placement.done });
    return r.matchId;
  };
  const t0 = Date.now() - 30 * DAY;
  const day = (n: number) => t0 + n * DAY;

  /* 1. who may ask */
  check(!(await ask<StoryAnswer>(fns.storyFn, {}, STRANGER)).ok, "a player who isn't a tester has no story");
  const blank = await mine(A);
  check(blank.rival === null && !blank.games.length && !blank.moments.length && !blank.finishes.length && blank.season?.rating === null, "nothing played: nothing made up");

  /* 2. rivals */
  const m1 = await play(duel(A, B, [[ONE, 160, 120], [TWO, 170, 150]]), day(0));
  await play(duel(A, B, [[ONE, 110, 150], [TWO, 120, 155]]), day(1));
  check((await mine(A)).rival === null && (await ask<MatchStory>(fns.matchStoryFn, { matchId: m1 }, A)).rival === null, "two meetings: not a rival yet");
  const m3 = await play(duel(B, A, [[ONE, 100, 176], [THREE, 190, 150], [TWO, 188, 200]]), day(2));
  const one = await mine(A);
  check(one.rival?.wins === 2 && one.rival.losses === 1 && one.rival.latest.join() === "win,loss,win", `three meetings: a rival, 2–1 (${JSON.stringify(one.rival && [one.rival.wins, one.rival.losses, one.rival.latest])})`);
  check(one.rival?.seasons.length === 1 && one.rival.seasons[0]!.name === SEASON && one.rival.seasons[0]!.wins === 2, `their record by season (${JSON.stringify(one.rival?.seasons)})`);
  check(one.rival?.mine.some((g) => g.type === ONE && g.wins === 2 && g.losses === 1) === true && one.rival.theirs.map((g) => g.type).join() === THREE, "and by game, each way");
  const back = await mine(B);
  check(back.rival?.wins === 1 && back.rival.losses === 2 && back.rival.mine.map((g) => g.type).join() === THREE, "the other side sees it the other way round");
  check((await ask<MatchStory>(fns.matchStoryFn, { matchId: m3 }, A)).rival?.wins === 2, "a match of theirs names the same rival");
  const others = await ask<MatchStory>(fns.matchStoryFn, { matchId: m3 }, C);
  check(others.rival === null && others.moment === null, "somebody else's match says nothing");
  q(`SELECT public.friends_block('${A}', '${B}')`);
  check((await mine(A)).rival === null && (await mine(B)).rival === null, "a block takes a rival out, both ways");
  q(`SELECT public.friends_unblock('${A}', '${B}')`);
  check((await mine(A)).rival?.wins === 2, "and unblocking brings them back");

  /* 3. mastery */
  const game = (s: MyStory, type: string) => s.games.find((g) => g.type === type);
  check(game(one, TWO)?.earned.join() === "proven" && game(one, TWO)?.masterWins === 1, "a Ranked 175 is Proven, and one of Master's wins");
  check(game(one, TWO)?.count === 3 && game(one, TWO)?.average === null, "three scores: no average yet");
  await play(duel(A, C, [[TWO, 180, 100], [ONE, 150, 90]]), day(3));
  const third = await play(duel(A, C, [[TWO, 176, 100], [ONE, 150, 90]]), day(4));
  const starsIn = async (id: string) => JSON.stringify(Object.entries((await ask<MatchStory>(fns.matchStoryFn, { matchId: id }, A)).stars).sort());
  check((await starsIn(m1)) === "[]" && (await starsIn(m3)) === JSON.stringify([[ONE, "proven"], [TWO, "proven"]].sort()), `a match says the stars it brought: a first 175 (${await starsIn(m3)})`);
  check((await starsIn(third)) === JSON.stringify([[TWO, "master"]]), `and a third win at 175 (${await starsIn(third)})`);
  const five = await mine(A);
  check(game(five, TWO)?.average === 169.2 && game(five, TWO)?.scores.join() === "170,120,200,180,176", `five scores: their average, the oldest first (${game(five, TWO)?.average}, ${game(five, TWO)?.scores.join()})`);
  check(game(five, TWO)?.earned.join() === "proven,master", "three Ranked wins at 175 make a Master");
  check(game(five, TWO)?.friends.length === 0, "alone: no friends' table");
  for (const [x, y] of [[A, C], [A, D]]) q(`INSERT INTO friendships (user_low, user_high) VALUES (least('${x}'::uuid, '${y}'), greatest('${x}'::uuid, '${y}'))`);
  for (let i = 0; i < 4; i++) await play(duel(C, D, [[TWO, 190, 100], [ONE, 185, 90]]), day(5 + i));
  const withFriend = await mine(A);
  const table = game(withFriend, TWO)!.friends;
  check(table.length === 2 && table[0]!.me && table[0]!.average === 169.2 && table[1]!.average === 160, `friends' averages beside yours (${JSON.stringify(table.map((f) => [f.me, f.average]))})`);
  check(!JSON.stringify(table).includes("scores"), "never a friend's single scores");
  check(st.friendPlace(game(withFriend, TWO)!) === 1, "your place among them");
  const older = (type: string) => `old=${type}`;
  await play(duel(A, D, [[THREE, 199, 100], [ONE, 199, 90]], older), day(9));
  const kept = await mine(A);
  check(game(kept, THREE)?.count === 1 && game(kept, THREE)?.earned.includes("proven") === true, "a score in another version earns its star and is in no average");
  const now = Date.now();
  const rows = (await story.refreshGameStandings(admin, GAME_VERSIONS, now)).data;
  check(rows !== null && rows > 0 && (await story.refreshGameStandings(admin, GAME_VERSIONS, now)).data === null, `the day's places are worked out once a day (${rows} rows)`);
  check(game(await mine(A), TWO)?.top?.players === 2, "and a game has its place and how many were counted");
  check(st.topText(game(await mine(A), TWO)!.top) === null, "with no Top N% under 100 players");

  /* 4. moments */
  const moments = (await mine(A)).moments;
  const of = (id: string) => moments.find((m) => m.matchId === id);
  check(of(m3)?.kind === "first200" && of(m3)?.type === TWO && of(m3)?.game === 3, `the first 200 is the match's moment (${of(m3)?.kind})`);
  check(new Set(moments.map((m) => m.matchId)).size === moments.length, "one moment a match at most");
  check(of(m1)?.kind === "swing", `a plain win's is the game that swung it (${of(m1)?.kind})`);
  for (let i = 0; i < 3; i++) await play(duel(A, D, [[THREE, 100, 160], [ONE, 100, 160]]), day(10 + i));
  const ended = await play(duel(A, D, [[THREE, 101, 160], [ONE, 150, 120], [TWO, 150, 120]]), day(13));
  const after = await mine(A);
  const run = after.moments.find((m) => m.matchId === ended);
  check(run?.kind === "ended_run" && run.run === 3 && st.momentTitle(run) === "Ended a run of three losses", `a losing run ended (${run?.kind}, ${run?.run})`);
  const down = await play(duel(D, A, [[THREE, 160, 101], [ONE, 120, 150], [TWO, 120, 150]]), day(14));
  const cb = (await mine(A)).moments.find((m) => m.matchId === down);
  check(cb?.kind === "comeback" && st.momentTitle(cb) === "Won it from 0–1 down", `a match won from behind (${cb?.kind}, ${cb && st.momentTitle(cb)})`);
  const before = q(`SELECT md5(string_agg(m::text, '|' ORDER BY id)) FROM rated_moments m`);
  await mine(A);
  check(q(`SELECT md5(string_agg(m::text, '|' ORDER BY id)) FROM rated_moments m`) === before, "a kept moment never changes by being read");
  const kick = await play(duel(A, C, [[THREE, 200, 120], [ONE, 150, 90]]), day(15));
  const shown = (await mine(A)).moments.find((m) => m.matchId === kick)!;
  check(shown.kind === "first200" && shown.type === THREE && shown.clip, "an arcade first is a clip");
  const detail = await ask<MomentDetail | null>(fns.momentFn, { id: shown.id }, A);
  check(detail?.run?.answer === "run-of-1-game-1" && detail.run.puzzle.type === THREE, "its own player gets their own run to draw");
  check(detail?.them?.kind === "card" && detail.standing.join() === "0,0", "with the opponent to name and the match so far");
  check((await ask<MomentDetail | null>(fns.momentFn, { id: shown.id }, C)) === null && (await ask<MomentDetail | null>(fns.momentFn, { id: shown.id }, STRANGER)) === null, "nobody else gets it");
  check((await ask<{ ok: boolean }>(fns.pinMomentFn, { id: shown.id, pinned: true }, C)).ok === false && (await ask<{ ok: boolean }>(fns.pinMomentFn, { id: shown.id, pinned: true }, A)).ok, "only its own player saves it");
  check((await mine(A)).moments.find((m) => m.id === shown.id)?.pinned === true, "and it stays saved");

  /* 5. the shared link */
  type Made = { ok: true; code: string } | { ok: false; message: string };
  check(!(await ask<Made>(fns.shareMomentFn, { id: shown.id, showName: false, pick: 0 }, C)).ok && !(await ask<Made>(fns.shareMomentFn, { id: shown.id, showName: false, pick: 0 }, STRANGER)).ok, "nobody else makes a link to it, nor anyone who isn't a tester");
  const made = await ask<Made>(fns.shareMomentFn, { id: shown.id, showName: false, pick: 1 }, A);
  check(made.ok && /^[a-z0-9]{12}$/.test(made.code), "a tester makes a link");
  const again = await ask<Made>(fns.shareMomentFn, { id: shown.id, showName: false, pick: 1 }, A);
  check(made.ok && again.ok && made.code === again.code, "the same choice is the same link");
  const openLink = (code: string) => ask<{ found: SharedMoment | null }>(fns.sharedMomentFn, { code }, null);
  const page = made.ok ? (await openLink(made.code)).found : null;
  check(page?.name === NAME(A) && page.run?.answer === "run-of-1-game-1" && page.pick === 1, "anyone with the link opens it, signed in or not");
  check(page?.opponent === null && !JSON.stringify(page).includes(NAME(C)), "the opponent is hidden");
  check(Object.keys(page ?? {}).sort().join() === "avatar,challenge,colour,moment,name,opponent,pick,run,standing", `and nothing else of either account is in it (${Object.keys(page ?? {}).sort().join()})`);
  check(!/matchId|playerNumber|rating|atMs|"id"/.test(JSON.stringify(page)), "no id, number, rating or date");
  const named = await ask<Made>(fns.shareMomentFn, { id: shown.id, showName: true, pick: 1 }, A);
  check(named.ok && made.ok && named.code !== made.code && (await openLink(named.code)).found?.opponent === NAME(C), "their name shows only where the player chose it");
  q(`SET accounts.admin_date_of_birth = 'on'; UPDATE profiles SET date_of_birth = (now() - interval '15 years')::date WHERE user_id = '${C}'`);
  check(named.ok && (await openLink(named.code)).found?.opponent === null, "and never a player hidden outside their rooms");
  q(`SET accounts.admin_date_of_birth = 'on'; UPDATE profiles SET date_of_birth = DATE '1990-01-01' WHERE user_id = '${C}'`);
  check((await openLink("aaaaaaaaaaaa")).found === null && (await openLink("x'; drop")).found === null, "a wrong code opens nothing");
  await ask(fns.unshareMomentFn, { id: shown.id }, C);
  check(made.ok && (await openLink(made.code)).found !== null, "only its own player turns a link off");
  await ask(fns.unshareMomentFn, { id: shown.id }, A);
  check(made.ok && named.ok && (await openLink(made.code)).found === null && (await openLink(named.code)).found === null, "and then it opens nothing");

  /* 6. seasons */
  const season = (await mine(A)).season!;
  check(season.name === SEASON && season.rating !== null && season.points.length >= 5 && season.won + season.lost <= season.played, `the season so far (${season.won}–${season.lost} of ${season.played}, ${season.points.length} ratings)`);
  const goals = st.seasonGoals(season, () => "x");
  check(goals.length >= 2 && goals.every((g) => g.points >= 1), "what is still to play for, each with its points");
  const matchesBefore = q(`SELECT md5(string_agg(m::text, '|' ORDER BY match_id)) FROM rated_matches m`);
  const playersBefore = q(`SELECT md5(string_agg(p::text, '|' ORDER BY match_id, player_id)) FROM rated_match_players p`);
  const rating = Number(q(`SELECT joulz FROM rated_profiles WHERE player_id = '${A}'`));
  check(q(`SELECT count(*) FROM season_finishes`) === "0", "no closing figures before the close");
  q(`SELECT pass.end_season('s1', 'story check')`);
  q(`SELECT pass.close_season('s1', 'story check')`);
  const finish = (await mine(A)).finishes[0];
  check(!!finish && Math.abs(finish.rating - rating) < 1 && finish.played === season.played && finish.won === season.won, `the close keeps the figures as they stood (${finish?.rating} of ${rating})`);
  check(finish?.rival?.wins !== undefined && finish.moment?.kind === "first200", "with the rival and the moment of that season");
  check(finish?.above === null, "with no share of players under 100 finishers");
  check(Number(q(`SELECT sum(finishers) FROM (SELECT DISTINCT finishers FROM season_finishes) f`)) === Number(q(`SELECT count(*) FROM season_finishes`)), "everyone counted against the same finishers");
  check(finish?.seen === false, "its story hasn't been shown");
  await ask(fns.seasonStorySeenFn, { season: finish!.id, startMs: finish!.startMs }, A);
  check((await mine(A)).finishes[0]?.seen === true && (await mine(C)).finishes[0]?.seen === false, "and is shown once, each player's own");
  check(q(`SELECT md5(string_agg(m::text, '|' ORDER BY match_id)) FROM rated_matches m`) === matchesBefore && q(`SELECT md5(string_agg(p::text, '|' ORDER BY match_id, player_id)) FROM rated_match_players p`) === playersBefore, "no stored match was changed");
  check(st.finishShareLines(finish!).join(" ").includes(NAME(B)) === false, "a shared finish never names the rival");

  /* 7. what leaves, and who may run it */
  check(!/00000000-0000-4000-8000-0000000001/.test(JSON.stringify(answers)), "no account id leaves the server");
  check(!JSON.stringify(answers).includes("@example.com"), "no email leaves the server");
  const names = ["rated_story_games", "rated_rival_record", "rated_mastery", "rated_match_stars", "rated_game_standings_refresh", "rated_season_figures", "season_story_seen", "rated_moments_keep", "rated_moment_pin", "rated_moment_link", "rated_moment_links_off"];
  const priv = q(`SELECT string_agg(r || coalesce(n::text, ''), ',') FROM unnest(ARRAY['anon', 'authenticated']) r, LATERAL (SELECT p.proname AS n FROM pg_proc p WHERE p.proname = ANY (ARRAY[${names.map((n) => `'${n}'`).join()}]) AND has_function_privilege(r, p.oid, 'EXECUTE')) x`);
  const have = q(`SELECT count(*) FROM pg_proc p WHERE p.proname = ANY (ARRAY[${names.map((n) => `'${n}'`).join()}]) AND has_function_privilege('service_role', p.oid, 'EXECUTE')`);
  check(priv === "" && have === String(names.length), `only the server runs any of it (${priv || have})`);
  const tables = ["rated_game_standings", "rated_game_standings_days", "season_finishes", "rated_moments", "rated_moment_links"];
  const reach = q(`SELECT count(*) FROM unnest(ARRAY['anon', 'authenticated']) r, unnest(ARRAY[${tables.map((t) => `'public.${t}'`).join()}]) t WHERE has_table_privilege(r, t, 'SELECT') OR has_table_privilege(r, t, 'INSERT')`);
  check(reach === "0", "and no phone reads or writes its tables");
} catch (err) {
  check(false, `harness: ${err instanceof Error ? (err.stack ?? err.message).split("\n").slice(0, 5).join(" | ") : String(err)}`);
  for (const e of serverErrors.slice(-3)) say(`  server: ${e.slice(0, 400)}`);
} finally {
  await rest?.stop();
  db?.stop();
}

console.log = say;
console.log(`ranked-story-check: ${passes} passed, ${failures.length} failed`);
if (failures.length) {
  console.log("FAIL");
  process.exit(1);
}
console.log("PASS");
process.exit(0);
