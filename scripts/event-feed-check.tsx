/**
 * event-feed-check (25 Dec 2026): the event feed ("Happening now"; docs/event-feed.md): what appears, for whom, in what
 * order, and what a blocked, new, under-18, guest or not-yet-ranked player sees.
 *
 *   1. The rules (src/lib/feed/feed.ts, feedRules.ts): the order, Home's line, the words, "passed you" only while it can't
 *      be wrong, a tier only while they stand there, the match score, the limits.
 *   2. The wiring: Home's reserved slot, one shared answer fetched after the first paint, no timer, no name on the device.
 *   3. On a local PostgreSQL with every migration applied, through the real server function: every kind of row, friends,
 *      blocks either way, under-18s, players who don't show when they're about, a player with no friends, a guest, ranked
 *      play and tournaments for testers only, the off switch, no account id in any answer, server only.
 *
 *   bun scripts/event-feed-check.tsx
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";

import type { FeedMatch, StoredFeed } from "../src/lib/data/feed.server";
import { agoWords, feedEnd, feedSentence, feedWords, FEED_MAX, inFilter, orderFeed, wireRow, type Feed, type FeedAnswer, type FeedRow, type FeedWho } from "../src/lib/feed/feed";
import { buildFeed, LIMITS, matchScore, passedYou, stillThere } from "../src/lib/feed/feedRules";
import { puzzleName } from "../src/lib/duel/catalogue";
import { ukDayKey } from "../src/lib/duel/daily";
import type { PuzzleType } from "../src/lib/duel/types";
import { ukWeekKey } from "../src/lib/leaderboards/hills";
import { PLAY_CARDS_BOOT, playCardTokens } from "../src/lib/playCards";
import { entryOpen, scheduleBetween } from "../src/lib/tournaments/rules";
import { accountToken, ANON_KEY, callServerFn, installServerFnPlugin, postgresBin, SERVICE_KEY, startLocalDb, startRestServer, userToken, type LocalDb, type RestServer } from "./server-fn-harness";

let passes = 0;
const failures: string[] = [];
function check(ok: boolean, label: string): void {
  if (ok) passes++;
  else failures.push(label);
}
async function section(name: string, body: () => void | Promise<void>): Promise<void> {
  try {
    await body();
  } catch (err) {
    check(false, `${name}: ${err instanceof Error ? err.message : String(err)}`);
  }
}
const ROOT = join(import.meta.dir, "..");
const read = (p: string) => readFileSync(join(ROOT, p), "utf8");
const j = (v: unknown) => JSON.stringify(v);
const gameName = (t: string) => puzzleName(t as PuzzleType);

/* ------------------------------------------------------------------ 1. the rules */
const NOW = Date.parse("2026-12-25T18:00:00Z");
const ago = (min: number) => new Date(NOW - min * 60_000).toISOString();
const sam: FeedWho = { name: "Sam", colour: 1, card: null, friend: "pub" };
const challenge = (at: string, id = "c"): FeedRow => ({ id, kind: "challenge", at, timed: true, who: sam, code: "ABCDEF", one: true, game: "apex", score: 171, rounds: 1 });
const live = (at: string): FeedRow => ({ id: "l", kind: "live", at, timed: true, who: sam });
const badge = (at: string): FeedRow => ({ id: "b", kind: "badge", at, timed: true, who: { name: "You", colour: null, card: null, me: true }, badge: "x", name: "Hot Streak", rule: "Win five." });

await section("order", () => {
  const rows = orderFeed([badge(ago(1)), live(ago(5)), challenge(ago(5)), challenge(ago(2), "c2")]);
  check(j(rows.map((r) => r.id)) === j(["b", "c2", "c", "l"]), `newest first; level times: a challenge before a live game (got ${rows.map((r) => r.id)})`);
  check(wireRow(rows)?.id === "c2", "Home's line: the newest that isn't about you");
  check(wireRow([badge(ago(1))])?.id === "b" && wireRow([]) === null, "…your own if there is nothing else; none with no rows");
  check(inFilter(challenge(ago(1)), "friends") && !inFilter(challenge(ago(1)), "ranked") && !inFilter(challenge(ago(1)), "events") && !inFilter(badge(ago(1)), "friends"), "the filters");
});

await section("words", () => {
  check(agoWords(ago(0), NOW) === "Just now" && agoWords(ago(2), NOW) === "2 min ago" && agoWords(ago(130), NOW) === "2 h ago" && agoWords(ago(60 * 24), NOW) === "Yesterday" && agoWords(ago(60 * 24 * 3), NOW) === "3 days ago", "the times");
  check(agoWords(ago(-5), NOW) === "Just now", "a time a little ahead of the phone's clock reads \"Just now\"");
  const w = feedWords(challenge(ago(2)), NOW, gameName);
  check(feedSentence(w) === `Sam. ${gameName("apex")} challenge, 171. 2 min`, `a challenge's words (got ${feedSentence(w)})`);
  const near: FeedRow = { id: "n", kind: "near", at: ago(0), timed: false, who: sam, ahead: 30, next: true, country: "GB", tier: "surge" };
  check(feedSentence(feedWords(near, NOW, gameName)) === "Sam. UK board, 30 ahead", "the next above you");
  check(feedWords({ ...near, next: false } as FeedRow, NOW, gameName).line === "UK board, 30 ahead", "…never \"next\" when somebody unnamed is between");
  const king: FeedRow = { id: "k", kind: "king", at: ago(400), timed: false, who: { ...sam, friend: undefined as never }, game: "apex", score: 194, mine: null };
  check(!/ago|now|day/i.test(feedWords(king, NOW, gameName).sub), "an untimed row never says when");
  check(feedWords(king, NOW, gameName).when === null && !/ago|now|day|min/i.test(feedSentence(feedWords(king, NOW, gameName))), "…in its words or under its figure");
  check(feedEnd([challenge(ago(2))], NOW).includes("today") && feedEnd([challenge(ago(60 * 48))], NOW).includes("week"), "the last line says how far back it goes");
});

const match = (over: Partial<FeedMatch> = {}): FeedMatch => ({
  id: "m1", who: "f1", name: "Bea", colour: 2, result: "win", at: ago(12), format: { kind: "duel", bestOf: 3 } as never,
  joulz: { before: 1480, after: 1503, gain: 23 } as never, tierBefore: { tier: "volt", division: "I", label: "Volt I" } as never, tierAfter: { tier: "volt", division: "I", label: "Volt I" } as never,
  now: { joulz: 1503, tier: "volt" }, forfeit: false,
  other: { me: false, live: true, name: "Priya", games: [{ a: 150, b: 100 }, { a: 90, b: 100 }, { a: 170, b: 160 }] } as never, ...over,
});
const meRated = { joulz: 1482, tier: "volt", lastAt: ago(60), lastJoulz: 1482 } as StoredFeed["me"];
await section("passed you", () => {
  check(passedYou(match(), meRated, null), "a friend's match from below your rating to above it, after your own last match");
  check(!passedYou(match(), { ...meRated!, lastJoulz: 1470 }, null), "your rating has moved since your last match: left out");
  check(!passedYou(match(), { ...meRated!, lastAt: ago(5) }, null), "you played after them: left out");
  check(!passedYou(match(), meRated, ago(30)), "a season reset since: left out");
  check(!passedYou(match({ now: { joulz: 1475, tier: "volt" } }), meRated, null), "they have dropped back: left out");
  check(!passedYou(match({ joulz: { before: 1490, after: 1503 } as never }), meRated, null), "they were already above you: left out");
  check(!passedYou(match({ joulz: { before: null, after: 1503 } as never }), meRated, null) && !passedYou(match(), { ...meRated!, joulz: null }, null), "either of you unplaced: left out");
});
await section("tiers and scores", () => {
  const surge = { tier: "surge", division: "III" } as const;
  check(stillThere(surge, { joulz: 3000, tier: "storm" }) && !stillThere(surge, { joulz: 1000, tier: "volt" }) && !stillThere(surge, { joulz: null, tier: null }), "a tier reached shows only while they stand at least there");
  check(matchScore(match()) === "2–1", `the match score by the match's own rule (got ${matchScore(match())})`);
  check(matchScore(match({ forfeit: true })) === null && matchScore(match({ other: { me: false, live: true, name: null, games: [{ a: 1, b: null }] } as never })) === null, "a forfeit or a missing game: no score");
});
const base: StoredFeed = { on: true, account: true, kings: [], daily: [], friends: 1, rated: true, me: meRated, resetAt: null } as never;
await section("one row a match", () => {
  const kinds = (s: Partial<StoredFeed>) => buildFeed("me", { ...base, ...s } as StoredFeed, [], NOW).map((r) => r.kind);
  check(j(kinds({ matches: [match()] })) === j(["passed"]), "a match that passed you is that row, not a win as well");
  const up = match({ joulz: { before: 1400, after: 1420 } as never, now: { joulz: 1600, tier: "surge" }, tierAfter: { tier: "surge", division: "III", label: "Surge III" } as never });
  check(j(kinds({ matches: [up] })) === j(["tier"]), "a match that reached a tier is that row");
  const wins = [0, 1, 2, 3].map((i) => match({ id: `w${i}`, at: ago(20 + i), joulz: { before: 1300, after: 1310 } as never, now: { joulz: 1310, tier: "volt" } }));
  check(kinds({ matches: wins }).length === LIMITS.wins, "one friend's wins are capped");
  check(kinds({ matches: [match({ result: "loss", joulz: { before: 1510, after: 1503 } as never })] }).length === 0, "a friend's loss is never a row");
  const rec = buildFeed("me", { ...base, matches: [match({ joulz: { before: 1300, after: 1310 } as never, now: { joulz: 1310, tier: "volt" }, other: { me: true, live: false, name: "Me", games: [] } as never })] } as StoredFeed, [], NOW)[0]!;
  check(rec.kind === "result" && rec.foe === null && rec.foeMe === false, "a recorded run's owner isn't said to be beaten");
  const many = Array.from({ length: 40 }, (_, i) => ({ from: `f${i}`, name: `P${i}`, colour: 1, code: `C${i}`, at: ago(i), one: false, score: null, rounds: 5, game: null }));
  check(buildFeed("me", { ...base, challenges: many } as StoredFeed, [], NOW).length === FEED_MAX, "never more than the most rows");
});

/* ------------------------------------------------------------------ 2. the wiring */
await section("wiring", () => {
  const store = (cards: unknown) => ({ getItem: (k: string) => (k === "duelz-play-cards:v1" ? j(cards) : null) });
  const boot = (cards: unknown) => {
    const attrs: Record<string, string> = {};
    const win = { localStorage: store(cards), sessionStorage: { getItem: () => null }, navigator: { userAgent: "" }, matchMedia: () => ({ matches: false }) };
    const doc = { documentElement: { setAttribute: (k: string, v: string) => (attrs[k] = v), style: { setProperty: () => {} } } };
    new Function("window", "document", "location", PLAY_CARDS_BOOT)(win, doc, { search: "" });
    return (attrs["data-play-cards"] ?? "").split(" ");
  };
  for (const [cards, on] of [[{ feed: true }, true], [{ feed: false }, false], [{}, false]] as const)
    check(playCardTokens(store(cards), "").includes("feed") === on && boot(cards).includes("feed") === on, `Home's space reserved before the first paint only after an answer with a line (${j(cards)})`);
  check(read("src/polish-layout/app-shell.css").includes('html:not([data-play-cards~="feed"]) [data-play-slot="feed"]'), "unreserved, the slot is hidden from the first frame");
  const home = read("src/routes/index.tsx");
  const at = (s: string) => home.indexOf(s);
  check(at("<PlayerBanner") > 0 && at("<PlayerBanner") < at('<PlaySlot id="feed"') && at('<PlaySlot id="feed"') < at("<PlayFriends"), "Home: the hero, the line, then Rooms");
  const comp = read("src/routes/tournaments.tsx");
  check(comp.indexOf("<StandingPanel") > 0 && comp.indexOf("<StandingPanel") < comp.indexOf("<FeedPanel"), "Compete: under the standing");
  const hook = read("src/lib/feed/useFeed.ts");
  check(hook.includes("requestIdleCallback") && !hook.includes("setInterval") && hook.includes('import("./feed.functions")'), "asked for when idle, its code loaded then, and never on a repeating timer");
  check(/writePlayCards\(\{ feed: has \}\)/.test(hook) && !/localStorage/.test(hook), "the device keeps only whether there was a line");
  check(!/ensureSession|signInAnonymously/.test(hook) && hook.includes("getSession"), "a guest with no session is never given one for this");
  const server = read("src/lib/feed/feed.server.ts");
  check(server.includes("FEED_READ_LIMIT") && !/\.from\(|\.rpc\(|recordEvents/.test(server), "the server: rate limited, reads only through the data layer, records nothing");
  check(read("src/lib/feed/feed.functions.ts").includes("requireSupabaseAuth"), "the read needs a session");
});

/* ------------------------------------------------------------------ 3. the database */
const uid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const VIEW = uid(1); // the viewer, a tester
const KEZ = uid(2); // adult friend
const TEEN = uid(3); // under-18 friend (doesn't show when they're about)
const KING = uid(4); // adult stranger, shown
const TEEN_KING = uid(5); // under-18 stranger
const OPTOUT = uid(6); // adult stranger who opted out of the boards
const BLOCKED = uid(7); // a stranger the viewer blocked
const BLOCKER = uid(8); // a friend row with a block the other way
const SOLO = uid(9); // a new player: no friends, never ranked, not a tester
const LEAVING = uid(10); // a friend waiting for deletion
const QUIET = uid(11); // adult friend who turned "show when I'm online" off
const GUEST = uid(12);
const PRIYA = uid(13); // adult stranger, shown
const NAMES: [string, string, number][] = [
  [VIEW, "The_Viewer", 30], [KEZ, "Kez", 30], [TEEN, "Young_Pal", 15], [KING, "Marlowe", 30], [TEEN_KING, "Young_Stranger", 15], [OPTOUT, "Opted_Out", 30],
  [BLOCKED, "Blocked_One", 30], [BLOCKER, "Blocker_Pal", 30], [SOLO, "New_Player", 30], [LEAVING, "Leaving_Soon", 30], [QUIET, "Quiet_Pal", 30], [PRIYA, "Priya_P", 30],
];

async function databaseChecks(db: LocalDb) {
  const q = (sql: string) => {
    const out = db.psql(sql);
    if (!out.ok) throw new Error(`psql: ${out.err}\n${sql.slice(0, 200)}`);
    return out.out.trim();
  };
  const raw = (sql: string) => q(`SET session_replication_role = replica; ${sql}; SET session_replication_role = origin;`);
  const now = Date.now();
  const back = (min: number) => `TIMESTAMPTZ '${new Date(now - min * 60_000).toISOString()}'`;
  const day = ukDayKey(now);
  const week = ukWeekKey(now);
  const fns = await import("../src/lib/feed/feed.functions");
  const { adminDb } = await import("../src/lib/data/db.server");
  const { eventFeed } = await import("../src/lib/feed/feed.server");
  const { hasHill } = await import("../src/lib/leaderboards/hills");
  const { GAME_DISPLAY_NAMES } = await import("../src/lib/duel/gameNames");
  const { isPlayable } = await import("../src/lib/duel/catalogue");
  const [G1, G2, G3, G4, G5, G6] = Object.keys(GAME_DISPLAY_NAMES).filter((g) => hasHill(g) && isPlayable(g as PuzzleType)) as [string, string, string, string, string, string];
  const viaPhone = async (token: string) => (await callServerFn(fns.eventFeedFn, {}, token)) as FeedAnswer;
  /** The answer once ranked play and tournaments are as given (the phone's own path is `viaPhone`). */
  const feedOf = async (id: string, open = false): Promise<Feed> => {
    const a = await eventFeed(await adminDb(), id, { ratedForEveryone: open, tournamentsForEveryone: open });
    if ("busy" in a || !a.feed) throw new Error(`no feed: ${j(a)}`);
    return a.feed;
  };
  const about = (f: Feed, name: string) => f.rows.filter((r) => "who" in r && r.who.name === name).map((r) => r.kind);
  const named = (f: Feed, name: string) => j(f).includes(name);

  const yearsAgo = (y: number) => `${new Date().getUTCFullYear() - y}-01-01`;
  q(`INSERT INTO auth.users (id, is_anonymous, email) VALUES ${NAMES.map(([id], i) => `('${id}', false, 'r${i}@example.com')`).join(", ")}, ('${GUEST}', true, NULL)`);
  for (const [id, name, age] of NAMES) q(`SELECT public.create_profile('${id}', '${name}', 3::smallint, DATE '${yearsAgo(age)}', 'GB')`);
  raw(`UPDATE profiles SET created_at = now() - interval '20 days'`);

  await section("a new player on an empty app", async () => {
    const f = await feedOf(SOLO);
    check(f.noFriends && !f.ranked && f.rows.length === 0, `nothing has happened: no rows, nothing made up (got ${j(f)})`);
  });

  const pals = (a: string, b: string) => q(`INSERT INTO friendships (user_low, user_high) VALUES (least('${a}'::uuid, '${b}'::uuid), greatest('${a}'::uuid, '${b}'::uuid))`);
  for (const f of [KEZ, TEEN, BLOCKER, LEAVING, QUIET]) pals(VIEW, f);
  q(`INSERT INTO friend_settings (user_id, show_online) VALUES ('${QUIET}', false)`);
  q(`INSERT INTO leaderboard_settings (user_id, show_on_boards) VALUES ('${OPTOUT}', false)`);
  q(`INSERT INTO player_blocks (blocker_id, blocked_id) VALUES ('${VIEW}', '${BLOCKED}'), ('${BLOCKER}', '${VIEW}')`);
  q(`UPDATE profiles SET deletion_requested_at = now() WHERE user_id = '${LEAVING}'`);
  q(`INSERT INTO shop.testers (user_id, note) VALUES ('${VIEW}', 'check')`);

  // This week's hills: a king each, and on G1 a friend under the king.
  let play = 100;
  const run = (game: string, user: string, score: number, min: number, best = true) => {
    play++;
    raw(`INSERT INTO hill_runs (play_id, week, game_id, user_id, score, duration_ms, counted, ran_at) VALUES (${play}, '${week}', '${game}', '${user}', ${score}, 60000, true, ${back(min)})`);
    if (best) raw(`INSERT INTO hill_bests (week, game_id, user_id, score, duration_ms, reached_at, play_id) VALUES ('${week}', '${game}', '${user}', ${score}, 60000, ${back(min)}, ${play})`);
  };
  raw(`INSERT INTO hill_deals (game_id, week, pub, priv) VALUES ${[G1, G2, G3, G4, G5, G6].map((g) => `('${g}', '${week}', '{}', '{}')`).join(", ")}`);
  run(G1, KING, 194, 60);
  run(G1, KEZ, 150, 40, false);
  run(G1, KEZ, 188, 26);
  run(G1, VIEW, 171, 90);
  run(G1, QUIET, 180, 15);
  run(G2, TEEN_KING, 190, 10);
  run(G3, OPTOUT, 190, 10);
  run(G4, BLOCKED, 190, 10);
  run(G5, BLOCKER, 190, 10);
  run(G6, QUIET, 190, 10);

  await section("the hills", async () => {
    const f = await feedOf(VIEW);
    const king = f.rows.find((r) => r.kind === "king" && r.who.name === "Marlowe");
    check(king?.kind === "king" && king.score === 194 && king.mine === 171 && !king.timed && !king.who.friend, `a stranger the hill page shows: named, with no time and no link (got ${j(king)})`);
    const best = f.rows.find((r) => r.kind === "best");
    check(best?.kind === "best" && best.who.name === "Kez" && best.score === 188 && best.mine === 171 && best.again && best.timed && !!best.who.friend, `a friend's new best on the hill, with yours (got ${j(best)})`);
    check(!named(f, "Young_Stranger") && !named(f, "Opted_Out"), "an under-18 stranger and a player who opted out of the boards: never named");
    check(!named(f, "Blocked_One") && !named(f, "Blocker_Pal"), "a block either way: never named, a friendship left over or not");
    const quiet = f.rows.filter((r) => "who" in r && r.who.name === "Quiet_Pal");
    check(quiet.length === 1 && quiet[0]!.kind === "king" && !quiet[0]!.timed, `a friend who doesn't show when they're about: only the crown the hill page shows, without a time (got ${j(quiet)})`);
  });

  // Yesterday's Daily.
  const yesterday = ukDayKey(now - 86_400_000);
  const room0 = q(`INSERT INTO async_rooms (kind, room_key, day, seed, round_count, opens_at, closes_at) VALUES ('daily_puzzle', 'daily_puzzle:${yesterday}', DATE '${yesterday}', 6, 6, ${back(2880)}, ${back(1441)}) RETURNING id`).split("\n")[0]!;
  const daily = (user: string, total: number) => {
    const id = q(`INSERT INTO async_attempts (room_id, user_id, display_name, started_at, finished_at, rounds_done, total_score, tie_ms) VALUES ('${room0}', '${user}', 'P', ${back(2000)}, ${back(1990)}, 6, ${total}, 300000) RETURNING id`).split("\n")[0]!;
    q(`INSERT INTO async_results (room_id, attempt_id, user_id, round_number, started_at, answered, score, extra) VALUES ('${room0}', '${id}', '${user}', 1, ${back(2000)}, true, ${total}, '{}'::jsonb)`);
  };
  daily(PRIYA, 1100);
  daily(KEZ, 900);
  q(`SELECT public.leaderboard_refresh()`);
  await section("the Daily's winner", async () => {
    const final = q(`SELECT final FROM daily_boards WHERE room_id = '${room0}'`);
    if (final !== "t") raw(`UPDATE daily_boards SET final = true WHERE room_id = '${room0}'`);
    const page = q(`SELECT public.daily_board_yesterday('${VIEW}', 'daily_puzzle', DATE '${day}', now()) IS NOT NULL`);
    const f = await feedOf(VIEW);
    check(page === "t" && j(about(f, "Priya_P")) === j(["daily"]), `yesterday's winner, as the Daily's result shows them (page ${page}, got ${j(about(f, "Priya_P"))})`);
    q(`INSERT INTO player_blocks (blocker_id, blocked_id) VALUES ('${PRIYA}', '${VIEW}')`);
    check(!named(await feedOf(VIEW), "Priya_P"), "…never one with a block between you");
    q(`DELETE FROM player_blocks WHERE blocker_id = '${PRIYA}'`);
  });

  // Challenges.
  let c = 0;
  const challengeFrom = (from: string, min: number, opts: { played?: boolean; expired?: boolean; many?: boolean } = {}) => {
    c++;
    const code = `ABCDE${"FGHJKM"[c]}`;
    const room = q(`INSERT INTO async_rooms (kind, room_key, seed, round_count, opens_at, closes_at, puzzles_public) VALUES ('challenge', 'challenge:${code}', 6, ${opts.many ? 5 : 1}, ${back(600)}, ${back(-6000)}, '[{"type":"${G1}"}]') RETURNING id`).split("\n")[0]!;
    raw(`INSERT INTO challenges (room_id, code, created_by, source, round_count, created_at, expires_at, result_kind, result_ref, challenger_score) VALUES ('${room}', '${code}', '${from}', '${opts.many ? "play" : "result"}', ${opts.many ? 5 : 1}, ${back(600)}, ${opts.expired ? back(1) : back(-6000)}, ${opts.many ? "NULL, NULL, NULL" : `'practice', 'x${c}', 171`})`);
    raw(`INSERT INTO friend_events (recipient_id, actor_id, kind, payload, created_at) VALUES ('${VIEW}', '${from}', 'friend_challenge_received', '{"code":"${code}"}', ${back(min)})`);
    if (opts.played) q(`INSERT INTO async_attempts (room_id, user_id, display_name, started_at, rounds_done, total_score, tie_ms) VALUES ('${room}', '${VIEW}', 'P', now(), 0, 0, 0)`);
  };
  challengeFrom(KEZ, 2);
  challengeFrom(BLOCKER, 1);
  challengeFrom(KEZ, 1, { played: true });
  challengeFrom(KEZ, 1, { expired: true });
  challengeFrom(TEEN, 3, { many: true });
  await section("challenges", async () => {
    const f = await feedOf(VIEW);
    const rows = f.rows.filter((r) => r.kind === "challenge") as Extract<FeedRow, { kind: "challenge" }>[];
    check(rows.length === 2 && rows[0]!.who.name === "Kez" && rows[0]!.score === 171 && rows[0]!.game === G1 && rows[0]!.one, `your open challenges only: not one you've played, one that has ended or one from behind a block (got ${j(rows)})`);
    check(rows[1]?.who.name === "Young_Pal" && !rows[1].one && rows[1].score === null && rows[1].rounds === 5, "a whole-set one names no game or score; an under-18 friend's reaches their friend");
    check(f.rows[0]?.kind === "challenge" && wireRow(f.rows)?.id === f.rows[0]!.id, "the newest leads the page and Home's line");
  });

  // In a game now.
  const duel = uid(900);
  raw(`INSERT INTO duels (id, room_code, round_order, status, max_players, host_user_id) VALUES ('${duel}', 'FEED', '[]', 'playing', 16, '${KEZ}')`);
  [KEZ, TEEN, QUIET, BLOCKER, PRIYA].forEach((u, i) => {
    raw(`INSERT INTO duel_players (duel_id, player_slot, display_name, user_id, last_seen_at) VALUES ('${duel}', ${i + 1}, 'P', '${u}', now()); INSERT INTO duel_presence (duel_id, user_id, last_seen_at) VALUES ('${duel}', '${u}', now())`);
  });
  await section("in a game", async () => {
    const lives = (await feedOf(VIEW)).rows.filter((r) => r.kind === "live").map((r) => ("who" in r ? r.who.name : ""));
    check(j(lives) === j(["Kez"]), `a friend who shows when they're about: not an under-18, a hidden, a blocked or an unknown player (got ${j(lives)})`);
    raw(`UPDATE duels SET status = 'finished' WHERE id = '${duel}'`);
    check(!(await feedOf(VIEW)).rows.some((r) => r.kind === "live"), "gone once the game is over");
  });

  // Ranked play.
  const tier = (t: string, division: string | null, label: string) => ({ tier: t, division, label });
  let m = 0;
  const ranked = (a: string, b: string, min: number, joulz: [number, number], tiers: [unknown, unknown], result: "win" | "loss" = "win") => {
    const id = uid(5000 + ++m);
    const side = (p: string, r: string) => `('${id}', '${p}', 'live', '${r}', true, true, ${back(min)})`;
    const res = { games: [[150, 100], [90, 100], [170, 160]].map(([x, y]) => ({ scores: { [a]: x, [b]: y } })) };
    const out = [{ playerId: a, joulz: { before: joulz[0], after: joulz[1] }, tier: { before: tiers[0], after: tiers[1] } }, { playerId: b, joulz: { before: 1482, after: 1482 }, tier: { before: null, after: null } }];
    raw(`INSERT INTO rated_matches (match_id, format, choice, uk_day, finished_at, result, outcome) VALUES ('${id}', '{"kind":"duel","bestOf":3}', 'mixed', '${day}', ${back(min)}, '${j(res)}', '${j(out)}'); INSERT INTO rated_match_players (match_id, player_id, side, result, counted, moved, finished_at) VALUES ${side(a, result)}, ${side(b, result === "win" ? "loss" : "win")}`);
  };
  const rating = (id: string, v: number, t: string, min: number) => raw(`INSERT INTO rated_profiles (player_id, placement_played, matches, joulz, shown_tier, last_match_at) VALUES ('${id}', 5, 9, ${v}, '${t}', ${back(min)}) ON CONFLICT (player_id) DO UPDATE SET joulz = ${v}, shown_tier = '${t}', last_match_at = ${back(min)}`);
  const V1 = tier("volt", "I", "Volt I");
  ranked(VIEW, KING, 300, [1470, 1482], [V1, V1]);
  ranked(KEZ, PRIYA, 41, [1440, 1460], [V1, V1]);
  ranked(KEZ, PRIYA, 12, [1460, 1503], [V1, V1]);
  ranked(QUIET, PRIYA, 9, [1300, 1310], [V1, V1]);
  ranked(BLOCKER, PRIYA, 8, [1300, 1310], [V1, V1]);
  ranked(KEZ, BLOCKED, 50, [1430, 1440], [V1, V1]);
  rating(VIEW, 1482, "volt", 300);
  rating(KEZ, 1503, "volt", 12);
  rating(QUIET, 1310, "volt", 9);
  rating(BLOCKER, 1310, "volt", 8);
  const gen = Number(q(`INSERT INTO leaderboard_generations (complete, row_count) VALUES (true, 4) RETURNING id`).split("\n")[0]);
  const board: [string, number][] = [[PRIYA, 1530], [KING, 1512], [OPTOUT, 1500], [VIEW, 1482]];
  q(`INSERT INTO leaderboard_rating_rows (generation, board, period, player_id, value, global_rank, position, country, country_rank, tier) VALUES ${board.map(([id, v], i) => `(${gen}, 'joulz', 'season', '${id}', ${v}, ${i + 1}, ${i + 1}, 'GB', ${i + 1}, 'volt')`).join(", ")}`);
  await section("ranked play", async () => {
    const f = await feedOf(VIEW);
    const passed = f.rows.find((r) => r.kind === "passed");
    check(passed?.kind === "passed" && passed.who.name === "Kez" && passed.ahead === 21 && passed.rating === 1503, `Kez passed you: 21 ahead (got ${j(passed)})`);
    const wins = f.rows.filter((r) => r.kind === "result") as Extract<FeedRow, { kind: "result" }>[];
    check(wins.length === 2 && wins[0]!.who.name === "Kez" && wins[0]!.foe === "Priya_P" && wins[0]!.score === "2–1", `a friend's win over a player the boards show, 2–1 (got ${j(wins)})`);
    check(wins[1]?.foe === null && !named(f, "Blocked_One"), "a friend's win over somebody you blocked: a win, nobody named");
    check(!wins.some((w) => w.who.name === "Quiet_Pal" || w.who.name === "Blocker_Pal"), "never a hidden friend's or a blocked friend's match");
    const near = f.rows.find((r) => r.kind === "near");
    check(near?.kind === "near" && near.who.name === "Marlowe" && near.ahead === 30 && !near.next && near.country === "GB", `the nearest above you who may be named, not called "next" with a hidden player between (got ${j(near)})`);
    raw(`INSERT INTO season_closes (season_id, season_start, players_rewarded, reset_status, reset_at) VALUES ('t', ${back(9000)}, 0, 'done', ${back(100)})`);
    check(!(await feedOf(VIEW)).rows.some((r) => r.kind === "passed"), "a season reset since your last match: \"passed you\" is left out");
    raw(`DELETE FROM season_closes WHERE season_id = 't'`);
    ranked(KEZ, PRIYA, 3, [1503, 1610], [V1, tier("surge", "III", "Surge III")]);
    rating(KEZ, 1610, "surge", 3);
    const t = (await feedOf(VIEW)).rows.filter((r) => r.kind === "tier");
    check(t.length === 1 && t[0]!.kind === "tier" && t[0]!.who.name === "Kez" && t[0]!.label === "Surge III", `a friend reached a tier (got ${j(t)})`);
    rating(KEZ, 1400, "volt", 3);
    check(!(await feedOf(VIEW)).rows.some((r) => r.kind === "tier"), "…gone once they no longer stand there");
    rating(KEZ, 1610, "surge", 3);
  });

  await section("a player with no friends", async () => {
    const f = await feedOf(SOLO);
    check(f.noFriends && !f.ranked && f.rows.length > 0 && f.rows.some((r) => r.kind === "king") && f.rows.some((r) => r.kind === "daily"), `the hills' kings and the Daily's winner (got ${j(f.rows.map((r) => r.kind))})`);
    check(!f.rows.some((r) => ["passed", "tier", "result", "near", "event", "live", "best", "challenge"].includes(r.kind)), "not a tester: no ranked or tournament row; no friend's row");
    raw(`INSERT INTO practice_progress (user_id, game_id, level, best_score, best_at) VALUES ('${SOLO}', '${G2}', 'classic', 162, ${back(5)}); INSERT INTO player_badges (user_id, badge, earned_at) SELECT '${SOLO}', 'hot-streak', ${back(7)}`);
    const own = await feedOf(SOLO, true);
    const mine = own.rows.find((r) => r.kind === "mine");
    check(mine?.kind === "mine" && mine.score === 162 && !!mine.who.me, `their own Practice best (got ${j(mine)})`);
    const open = scheduleBetween(now - 172_800_000, now + 86_400_001).filter((e) => entryOpen(e, now));
    const events = own.rows.filter((r) => r.kind === "event");
    check(own.ranked && events.length === Math.min(LIMITS.events, open.length), `once open to everyone: the tournaments open for entries now (${open.length} on the schedule, ${events.length} shown)`);
    if (open[0]) {
      const first = [...open].sort((a, b) => a.startsAt - b.startsAt || a.id.localeCompare(b.id))[0]!;
      raw(`INSERT INTO tournament_events (id, kind, title, pick, starts_at, ends_at, status) VALUES ('${first.id}', '${first.kind}', 'T', 'mixed', now(), now() + interval '1 hour', 'cancelled')`);
      check(!j(await feedOf(SOLO, true)).includes(`"${first.id}"`), "a cancelled tournament is never offered");
    }
    raw(`INSERT INTO practice_progress (user_id, game_id, level, best_score, best_at) VALUES ('${KEZ}', '${G2}', 'classic', 177, ${back(5)})`);
    check((await feedOf(KEZ)).rows.some((r) => r.kind === "mine" && r.score === 177) && !(await feedOf(VIEW)).rows.some((r) => "score" in r && r.score === 177), "a Practice best is its player's own row: a friend never sees it");
  });

  await section("through the phone's own path", async () => {
    const answers = [await viaPhone(accountToken(VIEW)), await viaPhone(accountToken(SOLO)), await viaPhone(userToken(GUEST))];
    for (const [i, a] of answers.entries()) {
      const text = j(a);
      check(NAMES.every(([id]) => !text.includes(id)) && !text.includes(GUEST), `no account id in the answer (${["the viewer", "a new player", "a guest"][i]})`);
    }
    const guest = answers[2]!;
    check("feed" in guest && !!guest.feed && !guest.feed.noFriends && !guest.feed.ranked && guest.feed.rows.length > 0 && guest.feed.rows.every((r) => r.kind === "king" || r.kind === "daily"), `a guest: the public rows only (got ${j(guest).slice(0, 300)})`);
    const f = await feedOf(VIEW);
    const times = f.rows.map((r) => Date.parse(r.at));
    check(times.every((t, i) => i === 0 || t <= times[i - 1]!) && new Set(f.rows.map((r) => r.id)).size === f.rows.length, "newest first, every row once");
    for (const r of f.rows) {
      const w = feedSentence(feedWords(r, now, gameName));
      if (/…|undefined|null|NaN/.test(w)) check(false, `words: ${w}`);
    }
    check(true, "every row's words are whole");
  });

  await section("the switch", async () => {
    q(`UPDATE public.app_switches SET is_on = false, updated_at = now() WHERE name = 'event_feed'`);
    check(j(await viaPhone(accountToken(VIEW))) === j({ feed: null }), "off: no feed, at once");
    q(`DELETE FROM public.app_switches WHERE name = 'event_feed'`);
    check(j(await viaPhone(accountToken(VIEW))) === j({ feed: null }), "a missing switch reads as off");
    q(`INSERT INTO public.app_switches (name, is_on) VALUES ('event_feed', true)`);
    check(j(await viaPhone(accountToken(VIEW))) !== j({ feed: null }), "on again, at once");
  });

  await section("server only", () => {
    for (const role of ["anon", "authenticated"])
      for (const sql of [`SELECT public.event_feed('${VIEW}', now(), now(), '${day}', '${week}', '{}', true, true)`, `SELECT * FROM public.app_switches`, `UPDATE public.app_switches SET is_on = false`]) {
        const out = db.psql(`SET ROLE ${role}; ${sql};`);
        check(!out.ok && /permission denied/.test(out.err), `${role} can't run: ${sql.slice(0, 45)}`);
      }
  });
}

if (!postgresBin()) {
  if (process.env["CI"]) {
    console.log(`event-feed-check: ${passes} passed, 1 failed\n  FAIL no PostgreSQL binaries on the CI runner\nFAIL`);
    process.exit(1);
  }
  console.log("  NOTE no PostgreSQL binaries found: the database part not run (CI runs it)");
} else {
  let db: LocalDb | null = null;
  let rest: RestServer | null = null;
  try {
    db = startLocalDb("event-feed-check-");
    check(db.failed === null, `all migrations apply in order${db.failed ? ` (${db.failed.file}: ${db.failed.error})` : ""}`);
    rest = await startRestServer(db.socketDir);
    process.env["SUPABASE_URL"] = rest.url;
    process.env["SUPABASE_PUBLISHABLE_KEY"] = ANON_KEY;
    process.env["SUPABASE_SERVICE_ROLE_KEY"] = SERVICE_KEY;
    await installServerFnPlugin();
    await databaseChecks(db);
  } catch (err) {
    check(false, `harness: ${err instanceof Error ? err.message : String(err)}`);
  } finally {
    await rest?.stop();
    db?.stop();
  }
}

console.log(`event-feed-check: ${passes} passed, ${failures.length} failed`);
for (const f of failures) console.log(`  FAIL ${f}`);
if (failures.length) {
  console.log("FAIL");
  process.exit(1);
}
console.log("PASS event-feed-check: the order, words and derived rows; the wiring; who sees what on PostgreSQL through the real server function (friends, blocks, under-18s, hidden friends, a new player, a guest); the off switch; server only");
process.exit(0);
