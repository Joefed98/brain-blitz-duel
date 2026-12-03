/**
 * leaderboards-around-check (Stage 7, PR 1, 1 Dec 2026; docs/leaderboards.md "Opening on you"): a rating board opened on
 * the viewer, through the real server function (aroundBoardFn), the real server rules and every migration on a local
 * PostgreSQL 16 with the server-function harness's PostgREST / GoTrue stand-in (scripts/server-fn-harness.ts).
 *
 * The snapshot (public.leaderboard_rating_rows) is written directly, as public.leaderboard_refresh would write it, so
 * every place, tie and country is known. What it proves:
 * - the window: your row with 5 above and 5 below (11 rows) in board order, shifted at the top and the end so it stays
 *   full, never cut at the top 500, and the board's first 11 rows with me = null when you have no row (a guest, not
 *   rated);
 * - the gap: the rating points to pass the nearest place above (its value less yours, plus one) and that place's rank;
 *   a tie above you is skipped to the next place; null at 1st;
 * - the top 3 of the same scope;
 * - scopes: country (your country only, country ranks), friends (you and your friends ranked among themselves, a
 *   viewer with no rating sees their friends' first rows, a viewer with no friends just themselves), no country set;
 * - privacy exactly as the board's: an under-18 in the window is "Hidden player" with rank and value unchanged and no
 *   name, colour, number or card; friends see each other; no player id ever leaves the server;
 * - refusals: a guest's friends board, a bad board; not ready before the first refresh;
 * - only the service role may call it (anon and authenticated may not), and leaderboard_viewed is recorded once per
 *   board opened with fixed words;
 * - the same rows, places and values as public.leaderboard_page's top pages, row for row, where they overlap.
 *
 * Needs the PostgreSQL 16 binaries. Without them it fails on CI and prints a NOTE locally. No browser.
 *
 *   bun scripts/leaderboards-around-check.ts
 */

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
  else {
    failures.push(label);
    console.log(`  FAIL ${label}`);
  }
}
async function section(name: string, body: () => Promise<void>): Promise<void> {
  try {
    await body();
  } catch (err) {
    check(false, `${name}: threw ${err instanceof Error ? (err.stack ?? err.message).split("\n").slice(0, 4).join(" | ") : String(err)}`);
  }
}

const quietLog = console.log;
const quietWarn = console.warn;
const quietError = console.error;
console.log = (...args: unknown[]) => {
  const line = args.map(String).join(" ");
  if (/^\s*(FAIL|NOTE)|^leaderboards-around-check|^PASS/.test(line)) quietLog(...args);
};
console.warn = () => {};
console.error = () => {};
const restore = () => {
  console.log = quietLog;
  console.warn = quietWarn;
  console.error = quietError;
};

const uid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
/** 600 accounts on the Joulz board this season, values 3000, 2998, … in steps of 2, so every place is known. */
const N = 600;
const P = (i: number) => uid(1000 + i); // i = 0 … N-1, board position i + 1
const GUEST = uid(5); // a guest (no profile)
const LONER = uid(6); // an account with no rating and no friends
const NOCOUNTRY = uid(7); // an account with a rating and no country
const value = (i: number) => 3000 - 2 * i;
// Ties: positions 300 and 301 (i = 299 and 300) share 2402; i = 300's place above them is 299th.
const TIE_A = 299;
const TIE_B = 300;
const valueOf = (i: number) => (i === TIE_B ? value(TIE_A) : value(i));
// Under-18s (hidden from strangers by default): i = 297 (two above the middle viewer) and i = 2 (3rd place).
const TEENS = new Set([2, 297]);
const country = (i: number) => (i % 2 === 0 ? "GB" : "FR");

let db: LocalDb | null = null;
let rest: RestServer | null = null;

await pureChecks();

if (!postgresBin()) {
  restore();
  if (process.env["CI"]) {
    console.log(`leaderboards-around-check: ${passes} passed, 1 failed\n  FAIL no PostgreSQL binaries on the CI runner\nFAIL`);
    process.exit(1);
  }
  console.log("  NOTE no PostgreSQL binaries found: the database part not run (CI runs it)");
  console.log(`leaderboards-around-check: ${passes} passed, ${failures.length} failed`);
  process.exit(failures.length ? 1 : 0);
}

try {
  db = startLocalDb("leaderboards-around-check-");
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

restore();
console.log(`leaderboards-around-check: ${passes} passed, ${failures.length} failed`);
if (failures.length) {
  console.log("FAIL");
  process.exit(1);
}
console.log("PASS: boards open on you: the window, the gap, the top 3, scopes, privacy and refusals hold.");
process.exit(0);

/* =================================================================== pure rules */

async function pureChecks(): Promise<void> {
  await section("words", async () => {
    const b = await import("../src/lib/leaderboards/boards");
    check(b.SCOPE_ORDER.join() === "friends,country,global", "scopes in the order Friends, Country, Global");
    check(b.AROUND_SPAN === 5, "5 above and 5 below");
    check(b.gapLine({ points: 13, rank: 8 }) === "13 to pass 8th" && b.gapLine({ points: 1234, rank: 1283 }) === "1,234 to pass 1,283rd", "the gap line reads “13 to pass 8th”");
    check(b.gapLine(null) === null && b.gapLine({ points: 0, rank: 3 }) === null, "no gap line at 1st or without a gap");
  });
}

/* =================================================================== the database */

async function databaseChecks(db: LocalDb): Promise<void> {
  const fns = await import("../src/lib/leaderboards/leaderboards.functions");
  const { flushAnalytics } = await import("../src/lib/data/events.server");
  const q = (sql: string) => {
    const out = db.psql(sql);
    if (!out.ok) throw new Error(`psql: ${out.err}`);
    return out.out.trim();
  };
  type Row = { rank: number; value: number; isMe: boolean; isFriend: boolean; hidden: boolean; deleted: boolean; name: string | null; colour: number | null; playerNumber: number | null; card?: unknown; tier?: unknown };
  type Page = { ready: boolean; reason?: string; rows: Row[]; top: Row[]; me: Row | null; gap: { points: number; rank: number } | null; total: number; country?: string | null };
  const around = async (token: string, input: Record<string, unknown>) =>
    (await callServerFn(fns.aroundBoardFn, input, token)) as { ok: true; page: Page } | { ok: false; reason: string };
  const page = async (token: string, input: Record<string, unknown>): Promise<Page> => {
    const a = await around(token, input);
    if (!a.ok) throw new Error(`refused: ${a.reason}`);
    return a.page;
  };
  const JOULZ = { board: "joulz", scope: "global", period: "season" };

  /* ---------------------------------------------------------------- accounts */
  const yearsAgo = (y: number) => `${new Date().getUTCFullYear() - y}-01-01`;
  q(`INSERT INTO auth.users (id, is_anonymous, email)
     SELECT ('00000000-0000-4000-8000-' || lpad((1000 + i)::text, 12, '0'))::uuid, false, 'p' || i || '@example.com'
       FROM generate_series(0, ${N - 1}) i`);
  q(`INSERT INTO auth.users (id, is_anonymous, email) VALUES ('${GUEST}', true, NULL), ('${LONER}', false, 'loner@example.com'), ('${NOCOUNTRY}', false, 'nocountry@example.com')`);
  q(`DO $$ BEGIN FOR i IN 0..${N - 1} LOOP
       PERFORM public.create_profile(('00000000-0000-4000-8000-' || lpad((1000 + i)::text, 12, '0'))::uuid,
         CASE WHEN i = 599 THEN 'Quintessential_1' ELSE 'Player_' || i END, (i % 32)::smallint,
         CASE WHEN i IN (${[...TEENS].join(", ")}) THEN DATE '${yearsAgo(15)}' ELSE DATE '${yearsAgo(30)}' END,
         CASE WHEN i % 2 = 0 THEN 'GB' ELSE 'FR' END);
     END LOOP; END $$`);
  q(`SELECT public.create_profile('${LONER}', 'Loner', 1::smallint, DATE '${yearsAgo(30)}', 'GB')`);
  q(`SELECT public.create_profile('${NOCOUNTRY}', 'No_Country', 1::smallint, DATE '${yearsAgo(30)}', NULL)`);
  // Friends: the middle viewer (i = 299) with i = 10 (a stranger to everyone else) and i = 297 (an under-18).
  const friend = (a: string, b: string) =>
    q(`INSERT INTO friendships (user_low, user_high) VALUES (least('${a}'::uuid, '${b}'::uuid), greatest('${a}'::uuid, '${b}'::uuid))`);
  friend(P(TIE_A), P(10));
  friend(P(TIE_A), P(297));
  friend(LONER, P(5));

  await section("not ready before the first refresh", async () => {
    const p = await page(accountToken(P(0)), JOULZ);
    check(p.ready === false && p.reason === "not_ready" && p.rows.length === 0 && p.me === null, "before any snapshot the board says not ready");
  });

  /* ---------------------------------------------------------------- the snapshot, as leaderboard_refresh writes it */
  const gen = Number(q(`INSERT INTO leaderboard_generations (complete, row_count) VALUES (true, ${N + 1}) RETURNING id`).split("\n")[0]);
  q(`WITH v AS (
       SELECT ('00000000-0000-4000-8000-' || lpad((1000 + i)::text, 12, '0'))::uuid AS player_id,
              CASE WHEN i = ${TIE_B} THEN ${value(TIE_A)} ELSE 3000 - 2 * i END AS value
         FROM generate_series(0, ${N - 1}) i
       UNION ALL SELECT '${NOCOUNTRY}'::uuid, 1
     )
     INSERT INTO leaderboard_rating_rows (generation, board, period, player_id, value, global_rank, position, country, country_rank, tier)
     SELECT ${gen}, 'joulz', 'season', v.player_id, v.value,
            rank() OVER (ORDER BY v.value DESC),
            row_number() OVER (ORDER BY v.value DESC, p.player_number ASC),
            p.country,
            CASE WHEN p.country IS NOT NULL THEN rank() OVER (PARTITION BY p.country ORDER BY v.value DESC) END,
            NULL
       FROM v JOIN profiles p ON p.user_id = v.player_id`);
  const TOTAL = N + 1;
  const posOf = (id: string) => Number(q(`SELECT position FROM leaderboard_rating_rows WHERE generation = ${gen} AND board = 'joulz' AND period = 'season' AND player_id = '${id}'`));

  /* ---------------------------------------------------------------- the window */
  await section("the window: 5 above, 5 below", async () => {
    const viewer = P(250);
    const p = await page(accountToken(viewer), JOULZ);
    check(p.ready && p.rows.length === 11 && p.total === TOTAL, `11 rows round you (${p.rows.length}, of ${p.total})`);
    check(p.rows[5]?.isMe === true && p.me?.isMe === true && p.me.rank === 251 && p.me.value === valueOf(250), "you in the middle, at your place, with your rating");
    check(p.rows.map((r) => r.value).join() === Array.from({ length: 11 }, (_, k) => valueOf(245 + k)).join(), "the rows just above and below, in board order");
    check(p.rows.map((r) => r.rank).join() === Array.from({ length: 11 }, (_, k) => 246 + k).join(), "each row's global place");
    check(p.gap?.points === 3 && p.gap.rank === 250, `the gap: 2 points behind 250th, so 3 to pass (${JSON.stringify(p.gap)})`);
    check(p.top.length === 3 && p.top.map((r) => r.rank).join() === "1,2,3" && p.top[0]?.value === 3000, "the top 3 of the board");
  });

  await section("the window at the top and the end of the board", async () => {
    const first = await page(accountToken(P(0)), JOULZ);
    check(first.rows.length === 11 && first.rows[0]?.isMe === true && first.rows.map((r) => r.rank).join() === "1,2,3,4,5,6,7,8,9,10,11", "1st: the first 11 rows, you at the top");
    check(first.gap === null, "no gap at 1st");
    const second = await page(accountToken(P(1)), JOULZ);
    check(second.rows[1]?.isMe === true && second.rows[0]?.rank === 1 && second.gap?.points === 3 && second.gap.rank === 1, "2nd: the window starts at 1st; 3 to pass 1st");
    const lastId = P(N - 1);
    const last = await page(accountToken(lastId), JOULZ);
    check(posOf(lastId) === N && last.rows.length === 11 && last.rows[9]?.isMe === true && last.rows[10]?.rank === TOTAL, "near the end: the last 11 rows, the window full");
    check(last.me?.name === "Quintessential_1" && last.rows[9]?.name === "Quintessential_1", "a 16-character name comes back whole (the screen ellipsises it)");
    const beyond = await page(accountToken(P(549)), JOULZ);
    check(beyond.me?.rank === 550 && beyond.rows.length === 11 && beyond.rows[5]?.isMe === true, "past the top 500: the window isn't cut at 500");
  });

  await section("ties", async () => {
    const a = await page(accountToken(P(TIE_A)), JOULZ);
    const b = await page(accountToken(P(TIE_B)), JOULZ);
    check(a.me?.rank === 300 && b.me?.rank === 300, "level ratings share a place (300th and 300th)");
    const tied = a.rows.filter((r) => r.rank === 300);
    check(tied.length === 2 && a.rows.some((r) => r.rank === 302) && !a.rows.some((r) => r.rank === 301), "the next place after a shared 300th is 302nd");
    check(b.gap?.rank === 299 && b.gap.points === value(298) - value(TIE_A) + 1, `a tie above you is skipped: the gap is to 299th (${JSON.stringify(b.gap)})`);
  });

  /* ---------------------------------------------------------------- privacy */
  await section("privacy", async () => {
    const stranger = await page(accountToken(P(TIE_A)), JOULZ);
    // i = 297 is 298th, two above the viewer at 300th; a friend of the viewer, so shown.
    const pal = stranger.rows.find((r) => r.rank === 298);
    check(!!pal && pal.hidden === false && pal.name === "Player_297" && pal.isFriend === true, "a friend under 18 is shown to their friend");
    const other = await page(accountToken(P(296)), JOULZ);
    const teen = other.rows.find((r) => r.rank === 298);
    check(!!teen && teen.hidden === true && teen.name === null && teen.colour === null && teen.playerNumber === null && teen.value === value(297) && teen.card === undefined && teen.tier === undefined, "an under-18 is Hidden player to a stranger: rank and value kept, no name, colour, number or card");
    const top = await page(accountToken(P(296)), JOULZ);
    check(top.top[2]?.hidden === true && top.top[2]?.rank === 3, "privacy holds in the top 3 too");
    const self = await page(accountToken(P(297)), JOULZ);
    check(self.me?.name === "Player_297" && self.me.hidden === false, "an under-18 sees their own row by name");
    const all = JSON.stringify([stranger, other, top, self]);
    check(!/"pid"/.test(all) && !/0000-4000-8000/.test(all), "no player id leaves the server");
  });

  /* ---------------------------------------------------------------- scopes */
  await section("country", async () => {
    const p = await page(accountToken(P(250)), { ...JOULZ, scope: "country" });
    const gbCount = Array.from({ length: N }, (_, i) => i).filter((i) => country(i) === "GB").length;
    check(p.total === gbCount && p.country === "GB" && p.rows.length === 11, `your country only (${p.total} of ${gbCount} in GB)`);
    check(p.me?.rank === 126 && p.rows[5]?.isMe === true, `your country place (${p.me?.rank})`);
    check(p.rows.every((r, k) => k === 0 || r.rank === p.rows[k - 1]!.rank + 1 || r.rank === p.rows[k - 1]!.rank), "country places in order");
    check(p.gap?.rank === 125 && p.gap.points === 5, `the gap within the country (${JSON.stringify(p.gap)})`);
    const none = await page(accountToken(NOCOUNTRY), { ...JOULZ, scope: "country" });
    check(none.ready === true && none.reason === "no_country" && none.rows.length === 0, "no country set: the board says so");
  });

  await section("friends", async () => {
    const p = await page(accountToken(P(TIE_A)), { ...JOULZ, scope: "friends" });
    check(p.total === 3 && p.rows.length === 3 && p.rows.map((r) => r.rank).join() === "1,2,3", "you and your friends, ranked among yourselves");
    check(p.me?.rank === 3 && p.gap?.rank === 2 && p.gap.points === value(297) - value(TIE_A) + 1, "your place among friends and the gap to the friend above");
    check(p.rows.every((r) => !r.hidden), "friends always see each other");
    const loner = await page(accountToken(LONER), { ...JOULZ, scope: "friends" });
    check(loner.me === null && loner.rows.length === 1 && loner.rows[0]?.name === "Player_5" && loner.gap === null, "no rating of your own: your friends' rows, me null");
    q(`DELETE FROM friendships WHERE user_low = least('${LONER}'::uuid, '${P(5)}'::uuid) AND user_high = greatest('${LONER}'::uuid, '${P(5)}'::uuid)`);
    const alone = await page(accountToken(LONER), { ...JOULZ, scope: "friends" });
    check(alone.rows.length === 0 && alone.total === 0 && alone.me === null, "no friends and no rating: an empty friends board");
    const solo = await page(accountToken(P(400)), { ...JOULZ, scope: "friends" });
    check(solo.total === 1 && solo.rows.length === 1 && solo.me?.rank === 1 && solo.gap === null, "a rated player with no friends: just themselves");
  });

  await section("no row of your own", async () => {
    const p = await page(userToken(GUEST), JOULZ);
    check(p.me === null && p.rows.length === 11 && p.rows[0]?.rank === 1 && p.gap === null, "a guest: the first 11 rows, me null");
    const l = await page(accountToken(LONER), JOULZ);
    check(l.me === null && l.rows[0]?.rank === 1, "an unrated account likewise");
  });

  /* ---------------------------------------------------------------- the top pages agree */
  await section("the same rows as the top of the board", async () => {
    const viewer = accountToken(P(20));
    const a = await page(viewer, JOULZ);
    const top = (await callServerFn(fns.ratingBoardFn, JOULZ, viewer)) as { ok: boolean; page: { rows: Row[] } };
    const byRank = new Map(top.page.rows.map((r) => [`${r.rank}:${r.value}:${r.name}`, r]));
    check(top.ok && a.rows.every((r) => byRank.has(`${r.rank}:${r.value}:${r.name}`)), "every row matches the top page's row for that place, value and name");
  });

  /* ---------------------------------------------------------------- refusals and rights */
  await section("refusals", async () => {
    const g = await around(userToken(GUEST), { ...JOULZ, scope: "friends" });
    check(!g.ok && g.reason === "account", "a guest's friends board is refused");
    const bad = await around(accountToken(P(0)), { ...JOULZ, board: "rated" });
    check(!bad.ok && bad.reason === "bad_board", "a board that doesn't exist is refused");
    const badScope = await around(accountToken(P(0)), { ...JOULZ, scope: "everyone" });
    check(!badScope.ok && badScope.reason === "bad_board", "a scope that doesn't exist is refused");
    for (const role of ["anon", "authenticated"])
      check(
        q(`SELECT has_function_privilege('${role}', 'public.leaderboard_around(uuid, text, text, text, integer)', 'EXECUTE') OR has_function_privilege('${role}', 'leaderboards.scope_rows(bigint, text, text, text, uuid, text, integer, integer)', 'EXECUTE')`) === "f",
        `${role} can't call the new functions`,
      );
    check(q(`SELECT provolatile FROM pg_proc WHERE proname = 'leaderboard_around'`) === "s", "the read writes nothing (a STABLE function)");
  });

  await section("events", async () => {
    await flushAnalytics();
    const props = q(`SELECT string_agg(DISTINCT props::text, ' | ') FROM analytics.events WHERE event = 'leaderboard_viewed' AND player_id = '${P(250)}'`);
    check(/"board": "joulz"/.test(props) && /"scope": "country"/.test(props) && /"period": "season"/.test(props), `leaderboard_viewed carries board, scope and period (${props.slice(0, 120)})`);
    check(q(`SELECT count(*) FROM analytics.events WHERE event = 'leaderboard_viewed' AND props::text ILIKE '%player_%'`) === "0", "no name in an event");
  });
}
