/**
 * rival-line-check (stage 10 PR 10.7, 5 Dec 2026): Home's rival line (src/lib/home/rival.ts, rival.server.ts,
 * rival.functions.ts; supabase/migrations/20261205130000_rival_line.sql) under Joe's rules of 5 Dec 2026.
 *
 *   1. The rules: the row just above you that the line may name, the gap (the board's "to pass"), the words.
 *   2. Home: the reserved slot (playCards.ts and its boot script, app-shell.css), the line's place under the hero, the
 *      screen harness's stand-in.
 *   3. On a local PostgreSQL with every migration applied, through the real server function: a friend above you on
 *      today's Daily first (an under-18 friend included), else the player just above you on the Daily top 100, skipping
 *      a blocked player, an under-18 who isn't your friend, an adult who opted out and an account waiting for deletion;
 *      before you've played, a nudge naming your friend with their finished total (Joe's one exception to the Daily's
 *      rule, 5 Dec 2026: never a stranger's, an unfinished run's, another day's, a blocked friend's or a hidden
 *      under-18's total, and never a place or the board); no line for a guest or with nobody to name; the
 *      Joulz Rating once rated play is open to everyone; never an id in the answer; the new functions for the server only.
 *
 *   bun scripts/rival-line-check.tsx
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";

import { applyTokens, PLAY_CARDS_BOOT, playCardTokens } from "../src/lib/playCards";
import { eligible, pointsToPass, rivalSentence, rivalWords, rowAbove, type RivalAnswer, type RivalLine, type RivalRow } from "../src/lib/home/rival";
import { ukDayKey } from "../src/lib/duel/daily";
import {
  accountToken,
  ANON_KEY,
  callServerFn,
  installServerFnPlugin,
  postgresBin,
  SERVICE_KEY,
  startLocalDb,
  startRestServer,
  userToken,
  type LocalDb,
  type RestServer,
} from "./server-fn-harness";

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

/* ------------------------------------------------------------------ 1. the rules */
const row = (rank: number, value: number, extra: Partial<RivalRow> = {}): RivalRow => ({
  rank,
  value,
  isMe: false,
  isFriend: false,
  hidden: false,
  deleted: false,
  name: `P${rank}`,
  colour: 1,
  playerNumber: rank,
  pid: `id-${rank}`,
  ...extra,
});

await section("rules", () => {
  const me = row(6, 700, { isMe: true, name: "Me", pid: "me" });
  const rows = [row(1, 900), row(2, 880, { hidden: true, pid: null, name: null }), row(3, 850), row(4, 820, { deleted: true, pid: null, name: null }), row(5, 760, { hidden: true, pid: null, name: null }), me, row(7, 650)];
  check(rowAbove(rows, me, new Set())?.rank === 3, "the nearest row above that may be named (hidden and deleted rows skipped)");
  check(rowAbove(rows, me, new Set(["id-3"]))?.rank === 1, "a blocked player skipped too");
  check(rowAbove(rows, me, new Set(["id-3", "id-1"])) === null, "nobody left to name: no line");
  check(rowAbove(rows, null, new Set()) === null, "no row of your own: no line");
  check(rowAbove([row(1, 900, { isMe: true, pid: "me" }), row(2, 800)], row(1, 900, { isMe: true }), new Set()) === null, "first place: no line");
  check(rowAbove([row(3, 700), row(3, 700, { isMe: true, pid: "me" })], row(3, 700, { isMe: true }), new Set()) === null, "a shared place isn't above you");
  check(!eligible(row(1, 1, { pid: undefined }), new Set()) && !eligible(row(1, 1, { name: null }), new Set()), "a row with no id or no name is never named");
  check(pointsToPass({ value: 714 }, { value: 700 }) === 15 && pointsToPass({ value: 700 }, { value: 700 }) === 1, "the gap: their value less yours, plus one (at least 1), as the board's \"to pass\"");

  const friend: RivalLine = { kind: "friend", source: "daily", daily: "puzzle", name: "Sam", colour: 1, card: null, points: 15 };
  check(rivalSentence(friend) === "15 to pass Sam on today’s Daily Puzzle", "a friend on a Daily reads \"15 to pass Sam on today’s Daily Puzzle\"");
  const fw = rivalWords(friend);
  check(fw.strong === "15 to pass" && fw.rest === " Sam" && fw.sub === "Today’s Daily Puzzle", "…drawn as \"15 to pass Sam\" (the gap bold) over \"Today’s Daily Puzzle\"");
  check(rivalSentence({ ...friend, kind: "near", daily: "arcade", points: 1284 }) === "1,284 to pass Sam on today’s Daily Arcade", "a near player on the Daily Arcade, the number grouped");
  check(rivalSentence({ ...friend, source: "rating", daily: undefined as never }) === "15 to pass Sam on the Joulz Rating" && rivalWords({ ...friend, source: "rating" }).sub === "Joulz Rating", "the Joulz Rating");
  const nudge: RivalLine = { kind: "nudge", source: "daily", daily: "puzzle", name: "Sam", colour: 1, card: null, score: 1642 };
  const nw = rivalWords(nudge);
  check(rivalSentence(nudge) === "Sam scored 1,642: beat them in today’s Daily Puzzle" && nw.lead === "Sam scored " && nw.strong === "1,642" && nw.sub === "Beat them in today’s Daily Puzzle", "the nudge: \"Sam scored 1,642\" (the score bold) over \"Beat them in today’s Daily Puzzle\" (Joe, 5 Dec 2026)");
  check(![friend, nudge].some((l) => /…|\.\.\./.test(rivalSentence(l) + Object.values(rivalWords(l)).join(""))), "no \"…\" in any line");
});

/* ------------------------------------------------------------------ 2. Home */
await section("Home", () => {
  const store = (cards: unknown) => ({ getItem: (k: string) => (k === "duelz-play-cards:v1" ? JSON.stringify(cards) : null) });
  check(playCardTokens(store({ rival: true }), "").includes("rival"), "the last answer had a line: its space reserved before the first paint");
  check(!playCardTokens(store({ rival: false }), "").includes("rival") && !playCardTokens(store({}), "").includes("rival"), "no line last time, or a new device: nothing reserved (never a pop-in)");
  // The boot script gives the same tokens (it runs before the first paint as a fixed string).
  const boot = (cards: unknown) => {
    const attrs: Record<string, string> = {};
    const fakeWindow = {
      localStorage: store(cards),
      sessionStorage: { getItem: () => null },
      navigator: { userAgent: "" },
      matchMedia: () => ({ matches: false }),
    };
    const fakeDocument = { documentElement: { setAttribute: (k: string, v: string) => (attrs[k] = v), style: { setProperty: () => {} } } };
    new Function("window", "document", "location", PLAY_CARDS_BOOT)(fakeWindow, fakeDocument, { search: "" });
    return (attrs["data-play-cards"] ?? "").split(" ");
  };
  check(boot({ rival: true }).includes("rival") && !boot({ rival: false }).includes("rival"), "the inline boot script reserves it the same way");
  const root = { attrs: {} as Record<string, string>, setAttribute(k: string, v: string) { this.attrs[k] = v; }, style: { setProperty() {} } };
  applyTokens(root, playCardTokens(store({ rival: true }), ""));
  check((root.attrs["data-play-cards"] ?? "").split(" ").includes("rival"), "…and the tokens apply as the attribute");
  check(read("src/polish-layout/app-shell.css").includes('html:not([data-play-cards~="rival"]) [data-play-slot="rival"]'), "unreserved, the slot is hidden from the first frame (app-shell.css)");

  const home = read("src/routes/index.tsx");
  const at = (s: string) => home.indexOf(s);
  check(at('<PlaySlot id="chips"') > 0 && at('<PlaySlot id="chips"') < at('<PlaySlot id="rival"') && at('<PlaySlot id="rival"') < at('<PlaySlot id="daily"'), "Home: the hero, then the rival line, then today's three");
  check(/useRivalLine\(account\.kind === "unknown" \? undefined : accountId\)/.test(home), "asked for accounts only (a guest never asks; an unknown account waits)");
  const line = read("src/components/home/RivalLine.tsx");
  check((line.match(/<FitText/g) ?? []).length === 2 && line.includes("PlayerDisc") && line.includes('Skeleton kind="row" height={52}'), "the line: the rival's ringed avatar, two lines each fitted (never cut), a 52 px skeleton while waiting (never an old name)");
  const hook = read("src/lib/home/useRivalLine.ts");
  check(hook.includes("writePlayCards({ rival: hasLine })") && !/writePlayCards\(\{[^}]*name/.test(hook), "the device keeps only whether there was a line, never who");
  check(read("scripts/safe-area-harness.tsx").includes("rivalLineFn: async () =>"), "the screen harness stands in the line");
  const fns = read("src/lib/home/rival.functions.ts");
  check(fns.includes("requireSupabaseAuth") && fns.includes("RATED_PLAY_FOR_EVERYONE") && !/\.validator\(|inputValidator/.test(fns), "the read: signed in, no input, ratings only when rated play is open to everyone");
  const server = read("src/lib/home/rival.server.ts");
  check(server.includes("RIVAL_LINE_LIMIT") && !server.includes("recordEvents") && !server.includes(".from("), "the server: rate limited, records no board view, reads only through the data layer");
});

/* ------------------------------------------------------------------ 3. the database */
const uid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const VIEW = uid(1); // the viewer: adult, has played today's Daily Puzzle
const FRIEND = uid(2); // adult friend
const TEEN_FRIEND = uid(3); // under-18 friend
const SHOWN = uid(4); // adult stranger, shown
const TEEN = uid(5); // under-18 stranger (hidden by default)
const OPTOUT = uid(6); // adult stranger who opted out
const BLOCKED = uid(7); // adult stranger the viewer blocked
const LEAVING = uid(8); // adult stranger waiting for deletion
const FRESH = uid(9); // adult who hasn't played today: FRIEND is their friend
const LONER = uid(10); // adult who hasn't played and has no friends
const GUEST = uid(11); // a guest
const WAITER = uid(12); // adult who hasn't played: their one friend STARTER hasn't finished today (and finished yesterday)
const STARTER = uid(13);
const SHUNNER = uid(14); // adult who hasn't played: their one friend SHUNNED finished, but there's a block between them
const SHUNNED = uid(15);
const KID_PAL = uid(16); // adult who hasn't played: their one friend is the under-18 Young_Pal

async function databaseChecks(db: LocalDb) {
  const q = (sql: string) => {
    const out = db.psql(sql);
    if (!out.ok) throw new Error(`psql: ${out.err}`);
    return out.out.trim();
  };
  const fns = await import("../src/lib/home/rival.functions");
  const ask = async (token: string) => (await callServerFn(fns.rivalLineFn, {}, token)) as RivalAnswer;
  const lineOf = async (token: string) => {
    const a = await ask(token);
    if ("busy" in a) throw new Error("busy");
    return a.line;
  };

  const yearsAgo = (y: number) => `${new Date().getUTCFullYear() - y}-01-01`;
  const accounts: [string, string, number][] = [
    [VIEW, "The_Viewer", 30],
    [FRIEND, "Sam_Volt", 30],
    [TEEN_FRIEND, "Young_Pal", 15],
    [SHOWN, "Near_Nova", 30],
    [TEEN, "Young_Stranger", 15],
    [OPTOUT, "Opted_Out", 30],
    [BLOCKED, "Blocked_One", 30],
    [LEAVING, "Leaving_Soon", 30],
    [FRESH, "Fresh_Face", 30],
    [LONER, "Lone_Wolf", 30],
    [WAITER, "Still_Waiting", 30],
    [STARTER, "Slow_Starter", 30],
    [SHUNNER, "Shunner", 30],
    [SHUNNED, "Shunned_Pal", 30],
    [KID_PAL, "Kid_Pal", 30],
  ];
  q(`INSERT INTO auth.users (id, is_anonymous, email) VALUES ${accounts.map(([id], i) => `('${id}', false, 'r${i}@example.com')`).join(", ")}, ('${GUEST}', true, NULL)`);
  for (const [id, name, age] of accounts) q(`SELECT public.create_profile('${id}', '${name}', 3::smallint, DATE '${yearsAgo(age)}', 'GB')`);
  // Accounts count on a Daily board from their second day.
  // (The profile trigger holds creation time, so the update is made with triggers off, as leaderboards-check does.)
  q(`SET session_replication_role = replica; UPDATE profiles SET created_at = now() - interval '10 days'; SET session_replication_role = origin;`);
  const friends = (a: string, b: string) => q(`INSERT INTO friendships (user_low, user_high) VALUES (least('${a}'::uuid, '${b}'::uuid), greatest('${a}'::uuid, '${b}'::uuid))`);
  friends(VIEW, FRIEND);
  friends(VIEW, TEEN_FRIEND);
  friends(FRESH, FRIEND);
  friends(WAITER, STARTER);
  friends(SHUNNER, SHUNNED);
  friends(KID_PAL, TEEN_FRIEND);
  q(`INSERT INTO leaderboard_settings (user_id, show_on_boards) VALUES ('${OPTOUT}', false)`);
  q(`INSERT INTO player_blocks (blocker_id, blocked_id) VALUES ('${VIEW}', '${BLOCKED}')`);
  q(`UPDATE profiles SET deletion_requested_at = now() WHERE user_id = '${LEAVING}'`);

  // Today's Daily Puzzle, open now.
  const now = Date.now();
  const today = ukDayKey(now);
  const room = q(`INSERT INTO async_rooms (kind, room_key, day, seed, round_count, opens_at, closes_at) VALUES ('daily_puzzle', 'daily_puzzle:${today}', DATE '${today}', 7, 6, TIMESTAMPTZ '${new Date(now - 3_600_000).toISOString()}', TIMESTAMPTZ '${new Date(now + 3_600_000).toISOString()}') RETURNING id`).split("\n")[0]!;
  const started = new Date(now - 1_800_000).toISOString();
  const finished = new Date(now - 600_000).toISOString();
  const play = (user: string, total: number) => {
    const id = q(`INSERT INTO async_attempts (room_id, user_id, display_name, started_at, finished_at, rounds_done, total_score, tie_ms) VALUES ('${room}', '${user}', 'P', TIMESTAMPTZ '${started}', TIMESTAMPTZ '${finished}', 6, ${total}, 300000) RETURNING id`).split("\n")[0]!;
    q(`INSERT INTO async_results (room_id, attempt_id, user_id, round_number, started_at, answered, score, extra) VALUES ('${room}', '${id}', '${user}', 1, TIMESTAMPTZ '${started}', true, ${total}, '{}'::jsonb)`);
  };
  const setTotal = (user: string, total: number) => {
    q(`UPDATE async_attempts SET total_score = ${total} WHERE room_id = '${room}' AND user_id = '${user}'`);
    q(`SELECT public.leaderboard_refresh()`);
  };
  // The board: Near_Nova 900, Leaving_Soon 880, Opted_Out 870, Young_Stranger 860, Blocked_One 850, the viewer 840,
  // Sam_Volt 800 and Young_Pal 790 (both below the viewer at first).
  play(SHOWN, 900);
  play(LEAVING, 880);
  play(OPTOUT, 870);
  play(TEEN, 860);
  play(BLOCKED, 850);
  play(VIEW, 840);
  play(FRIEND, 800);
  play(TEEN_FRIEND, 790);
  play(SHUNNED, 777);
  // Slow_Starter started today's and hasn't finished; they finished yesterday's with 555.
  q(`INSERT INTO async_attempts (room_id, user_id, display_name, started_at, finished_at, rounds_done, total_score, tie_ms) VALUES ('${room}', '${STARTER}', 'P', TIMESTAMPTZ '${started}', NULL, 3, 444, 300000)`);
  const yesterday = ukDayKey(now - 86_400_000);
  const room0 = q(`INSERT INTO async_rooms (kind, room_key, day, seed, round_count, opens_at, closes_at) VALUES ('daily_puzzle', 'daily_puzzle:${yesterday}', DATE '${yesterday}', 6, 6, TIMESTAMPTZ '${new Date(now - 90_000_000).toISOString()}', TIMESTAMPTZ '${new Date(now - 3_700_000).toISOString()}') RETURNING id`).split("\n")[0]!;
  const old = new Date(now - 80_000_000).toISOString();
  const oldId = q(`INSERT INTO async_attempts (room_id, user_id, display_name, started_at, finished_at, rounds_done, total_score, tie_ms) VALUES ('${room0}', '${STARTER}', 'P', TIMESTAMPTZ '${old}', TIMESTAMPTZ '${old}', 6, 555, 300000) RETURNING id`).split("\n")[0]!;
  q(`INSERT INTO async_results (room_id, attempt_id, user_id, round_number, started_at, answered, score, extra) VALUES ('${room0}', '${oldId}', '${STARTER}', 1, TIMESTAMPTZ '${old}', true, 555, '{}'::jsonb)`);
  q(`SELECT public.leaderboard_refresh()`);
  // A block alongside a friendship (blocking removes it in the app; set here directly to prove the SQL's own guard).
  q(`INSERT INTO player_blocks (blocker_id, blocked_id) VALUES ('${SHUNNED}', '${SHUNNER}')`);
  const tok = (id: string) => accountToken(id);

  await section("a near player", async () => {
    const line = await lineOf(tok(VIEW));
    check(line?.kind === "near" && line.name === "Near_Nova" && line.points === 61 && line.daily === "puzzle", `no friend above: the player just above you who may be named (Near_Nova, 61 to pass; got ${JSON.stringify(line)})`);
    check(line?.card !== null && line?.card?.avatarId !== undefined, "…with their card");
  });

  await section("friends first", async () => {
    setTotal(FRIEND, 854);
    const line = await lineOf(tok(VIEW));
    check(line?.kind === "friend" && line.name === "Sam_Volt" && line.points === 15, `a friend above you comes first (Sam_Volt, 15 to pass; got ${JSON.stringify(line)})`);
    setTotal(TEEN_FRIEND, 845);
    const teen = await lineOf(tok(VIEW));
    check(teen?.kind === "friend" && teen.name === "Young_Pal" && teen.points === 6, `an under-18 friend shows to their friend (Young_Pal, 6 to pass; got ${JSON.stringify(teen)})`);
    setTotal(FRIEND, 800);
    setTotal(TEEN_FRIEND, 790);
  });

  await section("never named", async () => {
    // Remove Near_Nova from above: everyone left above the viewer is one the line may not name.
    setTotal(SHOWN, 100);
    const line = await lineOf(tok(VIEW));
    check(line === null, `above you only a player waiting for deletion, an opted-out adult, an under-18 stranger and a blocked player: no line (got ${JSON.stringify(line)})`);
    q(`DELETE FROM player_blocks WHERE '${VIEW}' IN (blocker_id, blocked_id)`);
    const unblocked = await lineOf(tok(VIEW));
    check(unblocked?.name === "Blocked_One", `the same player once unblocked (got ${JSON.stringify(unblocked)})`);
    q(`INSERT INTO player_blocks (blocker_id, blocked_id) VALUES ('${BLOCKED}', '${VIEW}')`);
    check((await lineOf(tok(VIEW))) === null, "a block either way: never named");
    setTotal(SHOWN, 900);
  });

  await section("the nudge", async () => {
    // Earned: your friend's finished total, and nothing else of theirs or of the board.
    const answer = await ask(tok(FRESH));
    const line = "line" in answer ? answer.line : null;
    check(line?.kind === "nudge" && line.name === "Sam_Volt" && line.score === 800 && line.points === undefined && line.daily === "puzzle", `before you've played: your friend who has, with their finished total (Sam_Volt, 800; got ${JSON.stringify(line)})`);
    const text = JSON.stringify(answer);
    check(!/rank|value|total|timeMs|rows|answer|extra/.test(text), "…one number: no place, time, answers, extras or board rows");
    const strangers = ["900", "880", "870", "860", "850", "840"];
    check(!strangers.some((t) => text.includes(t)), "…and no stranger's total (Near_Nova, Leaving_Soon, Opted_Out, Young_Stranger, Blocked_One, the viewer)");
    const kid = await lineOf(tok(KID_PAL));
    check(kid?.kind === "nudge" && kid.name === "Young_Pal" && kid.score === 790, `an under-18 friend's total to their friend, as the boards show them to friends (got ${JSON.stringify(kid)})`);
    // Refused: strangers, an unfinished run, another day's run, a blocked friend, a hidden under-18.
    const loner = await ask(tok(LONER));
    check("line" in loner && loner.line === null && !strangers.some((t) => JSON.stringify(loner).includes(t)), "no friend has played and you haven't: no line, and no stranger's total (an under-18 stranger's included)");
    const waiter = await ask(tok(WAITER));
    check("line" in waiter && waiter.line === null && !/444|555/.test(JSON.stringify(waiter)), "a friend who hasn't finished today (and finished yesterday): nothing sent");
    const shunner = await ask(tok(SHUNNER));
    check("line" in shunner && shunner.line === null && !JSON.stringify(shunner).includes("777"), "a friend with a block between you: nothing sent");
    const sql = (viewer: string) => q(`SET ROLE service_role; SELECT coalesce(string_agg(username || '=' || total, ','), '-') FROM public.daily_friend_nudge('${viewer}', 'daily_puzzle', DATE '${today}');`).split("\n").at(-1);
    check(sql(FRESH) === "Sam_Volt=800" && sql(LONER) === "-" && sql(WAITER) === "-" && sql(SHUNNER) === "-", "the SQL itself: a friend's finished total only (not a stranger's, an unfinished run's or a blocked friend's)");
    check(q(`SET ROLE service_role; SELECT count(*) FROM public.daily_friend_nudge('${WAITER}', 'daily_puzzle', DATE '${yesterday}');`).split("\n").at(-1) === "1", "…and a day's own board only (yesterday's finished run is yesterday's)");
    // You've played: no nudge, the board's line instead.
    check((await lineOf(tok(VIEW)))?.kind !== "nudge", "once you've played: never a nudge");
  });

  await section("guests and ids", async () => {
    check((await lineOf(userToken(GUEST))) === null, "a guest: no line");
    const answer = JSON.stringify(await ask(tok(VIEW)));
    check(!/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/.test(answer), "the answer never carries a player id");
  });

  await section("the Joulz Rating", async () => {
    const gen = Number(q(`INSERT INTO leaderboard_generations (complete, row_count) VALUES (true, 4) RETURNING id`).split("\n")[0]);
    const rated: [string, number][] = [[SHOWN, 1700], [FRIEND, 1620], [VIEW, 1600], [LONER, 1500]];
    q(`INSERT INTO leaderboard_rating_rows (generation, board, period, player_id, value, global_rank, position, country, country_rank, tier) VALUES ${rated
      .map(([id, v], i) => `(${gen}, 'joulz', 'season', '${id}', ${v}, ${i + 1}, ${i + 1}, 'GB', ${i + 1}, NULL)`)
      .join(", ")}`);
    const { adminDb } = await import("../src/lib/data/db.server");
    const { rivalLine } = await import("../src/lib/home/rival.server");
    const on = await rivalLine(await adminDb(), VIEW, { ratedForEveryone: true });
    const line = "line" in on ? on.line : null;
    check(line?.source === "rating" && line.kind === "friend" && line.name === "Sam_Volt" && line.points === 21, `rated play open to everyone: your friend just above on the Joulz Rating (21 to pass; got ${JSON.stringify(line)})`);
    const loner = await rivalLine(await adminDb(), LONER, { ratedForEveryone: true });
    check("line" in loner && loner.line?.source === "rating" && loner.line.kind === "near" && loner.line.name === "The_Viewer", "no friend above: the player just above you on it");
    const off = await rivalLine(await adminDb(), VIEW, { ratedForEveryone: false });
    check("line" in off && off.line?.source === "daily", "while rated play is for testers: today's Daily");
    const unrated = await rivalLine(await adminDb(), FRESH, { ratedForEveryone: true });
    check("line" in unrated && unrated.line?.kind === "nudge", "no rating yet: the Daily's line");
  });

  await section("server only", () => {
    for (const role of ["anon", "authenticated"])
      for (const call of [`public.rival_blocked('${VIEW}', ARRAY['${BLOCKED}']::uuid[])`, `public.daily_friend_nudge('${FRESH}', 'daily_puzzle', DATE '${today}')`]) {
        const out = db.psql(`SET ROLE ${role}; SELECT ${call};`);
        check(!out.ok && /permission denied/.test(out.err), `${role} can't call ${call.split("(")[0]}`);
      }
  });
}

if (!postgresBin()) {
  if (process.env["CI"]) {
    console.log(`rival-line-check: ${passes} passed, 1 failed\n  FAIL no PostgreSQL binaries on the CI runner\nFAIL`);
    process.exit(1);
  }
  console.log("  NOTE no PostgreSQL binaries found: the database part not run (CI runs it)");
} else {
  let db: LocalDb | null = null;
  let rest: RestServer | null = null;
  try {
    db = startLocalDb("rival-line-check-");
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

console.log(`rival-line-check: ${passes} passed, ${failures.length} failed`);
for (const f of failures) console.log(`  FAIL ${f}`);
if (failures.length) {
  console.log("FAIL");
  process.exit(1);
}
console.log("PASS rival-line-check: the rules and words; Home's reserved slot; friends first, near players, the nudge and every player never named, on PostgreSQL through the real server function; the Joulz Rating once rated play is open");
process.exit(0);
