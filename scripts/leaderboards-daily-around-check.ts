/**
 * leaderboards-daily-around-check (Stage 7, PR 2, 3 Dec 2026; docs/leaderboards.md "The Daily board, opened on you"): a
 * Daily board opened on the viewer and yesterday's winner, through the real server functions (dailyAroundBoardFn,
 * dailyTopBoardFn), the real server rules and every migration on a local PostgreSQL 16 with the server-function
 * harness's PostgREST / GoTrue stand-in (scripts/server-fn-harness.ts). The boards are made by the real
 * public.leaderboard_refresh_daily from stored attempts. What it proves:
 * - the window: your row with 5 above and 5 below on the whole board, in board order, every row's time used, shifted
 *   at the top and the end so it stays full; the board's first three; the same rows as the top 100 where they overlap;
 * - the gap: the points to pass the nearest place above (a level score with a faster time is passed by one point; a
 *   place you share isn't one to pass); null at 1st;
 * - the board's own rules: nothing shows before you've finished that day's Daily (or the day has closed), and with no
 *   counted row (a guest, a new account) the rows are empty with the reason;
 * - privacy exactly as the board's: an under-18 is "Hidden player" with place, score and time kept; no player id leaves
 *   the server;
 * - yesterday's winner: the same Daily's previous day's 1st, shown from the moment that board froze (30 minutes after
 *   its day closed) for exactly 24 hours, never before it's final, never a hidden player's name, a tie on score and
 *   time naming every winner in board order, a tie on score alone only the faster; on today's top 100 and on the board
 *   opened on you through the server functions;
 * - refusals (a bad kind or day), the functions callable by the service role only and writing nothing (STABLE), and
 *   daily_board_viewed recorded with fixed words.
 *
 * Needs the PostgreSQL 16 binaries. Without them it fails on CI and prints a NOTE locally. No browser.
 *
 *   bun scripts/leaderboards-daily-around-check.ts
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
  if (/^\s*(FAIL|NOTE)|^leaderboards-daily-around-check|^PASS/.test(line)) quietLog(...args);
};
console.warn = () => {};
console.error = () => {};
const restore = () => {
  console.log = quietLog;
  console.warn = quietWarn;
  console.error = quietError;
};

const uid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
/** 300 accounts on the big board: totals 2000, 1997, … in steps of 3, so every place is known. */
const N = 300;
const P = (i: number) => uid(1000 + i);
const GUEST = uid(5); // a guest (no profile)
const NEWBIE = uid(6); // an account made just before its attempt: not counted
const TEEN_I = 118; // an under-18, two above the middle viewer: hidden from strangers
const TIE_A = 150; // i = 150 and 151 share a total and a time: one place
const TIE_B = 151;
const LEVEL_A = 200; // i = 200 and 201 share a total; 201 is faster, so above
const LEVEL_B = 201;
const total = (i: number) => (i === TIE_B ? 2000 - 3 * TIE_A : i === LEVEL_A ? 2000 - 3 * LEVEL_B : 2000 - 3 * i);
const tieMs = (i: number) => (i === LEVEL_A ? 320_000 : i === LEVEL_B ? 290_000 : 300_000);

let db: LocalDb | null = null;
let rest: RestServer | null = null;

await pureChecks();

if (!postgresBin()) {
  restore();
  if (process.env["CI"]) {
    console.log(`leaderboards-daily-around-check: ${passes} passed, 1 failed\n  FAIL no PostgreSQL binaries on the CI runner\nFAIL`);
    process.exit(1);
  }
  console.log("  NOTE no PostgreSQL binaries found: the database part not run (CI runs it)");
  console.log(`leaderboards-daily-around-check: ${passes} passed, ${failures.length} failed`);
  process.exit(failures.length ? 1 : 0);
}

try {
  db = startLocalDb("leaderboards-daily-around-check-");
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
console.log(`leaderboards-daily-around-check: ${passes} passed, ${failures.length} failed`);
if (failures.length) {
  console.log("FAIL");
  process.exit(1);
}
console.log("PASS: Daily boards open on you, with the time column's rows, the gap and yesterday's winner for 24 hours.");
process.exit(0);

/* =================================================================== pure rules */

async function pureChecks(): Promise<void> {
  await section("words", async () => {
    const b = await import("../src/lib/leaderboards/boards");
    check(b.DAILY_VIEWS.join() === "friends,top100,around", "the Daily's views in the order Friends, Top 100, Around you");
    check(b.DAILY_VIEW_LABEL.around === "Around you" && b.DAILY_VIEW_LABEL.top100 === "Top 100" && b.DAILY_VIEW_LABEL.friends === "Friends", "the chips' words");
    const row = (name: string | null, extra: Record<string, unknown> = {}) => ({ rank: 1, value: 900, isMe: false, isFriend: false, hidden: name === null, deleted: false, name, colour: null, playerNumber: null, ...extra });
    const one = { day: "2026-11-01", frozenAt: "", winners: [row("Juniper")] };
    const two = { day: "2026-11-01", frozenAt: "", winners: [row("Juniper"), row("Fen")] };
    const three = { day: "2026-11-01", frozenAt: "", winners: [row("Juniper"), row(null), row("Me", { isMe: true })] };
    check(b.yesterdayHeading(one) === "Yesterday’s winner" && b.yesterdayHeading(two) === "Yesterday’s joint winners", "“Yesterday’s winner”, or “joint winners” on a shared 1st");
    check(b.yesterdayNames(one) === "Juniper" && b.yesterdayNames(two) === "Juniper and Fen", "one name, or two joined by “and”");
    check(b.yesterdayNames(three) === "Juniper, Hidden player and Me (you)", `a hidden winner is “Hidden player”; you are “(you)” (${b.yesterdayNames(three)})`);
  });
}

/* =================================================================== the database */

async function databaseChecks(db: LocalDb): Promise<void> {
  const fns = await import("../src/lib/leaderboards/leaderboards.functions");
  const { flushAnalytics } = await import("../src/lib/data/events.server");
  const { ukDayKey } = await import("../src/lib/duel/daily");
  const q = (sql: string) => {
    const out = db.psql(sql);
    if (!out.ok) throw new Error(`psql: ${out.err}`);
    return out.out.trim();
  };
  type Row = { rank: number; value: number; timeMs?: number; isMe: boolean; isFriend: boolean; hidden: boolean; deleted: boolean; name: string | null; colour: number | null; playerNumber: number | null; card?: unknown; tier?: unknown };
  type Yesterday = { day: string; frozenAt: string; winners: Row[] } | null;
  type Page = { exists: boolean; open?: boolean; players?: number; final?: boolean; rows: Row[]; top: Row[]; me: Row | null; meReason?: string | null; gap: { points: number; rank: number } | null; yesterday?: Yesterday; reason?: string };
  const around = async (token: string, input: Record<string, unknown>) =>
    (await callServerFn(fns.dailyAroundBoardFn, input, token)) as { ok: true; page: Page } | { ok: false; reason: string };
  const page = async (token: string, input: Record<string, unknown>): Promise<Page> => {
    const a = await around(token, input);
    if (!a.ok) throw new Error(`refused: ${a.reason}`);
    return a.page;
  };
  const BIG = { kind: "puzzle", day: "2026-11-02" };

  /* ---------------------------------------------------------------- accounts */
  const yearsAgo = (y: number) => `${new Date().getUTCFullYear() - y}-01-01`;
  q(`INSERT INTO auth.users (id, is_anonymous, email)
     SELECT ('00000000-0000-4000-8000-' || lpad((1000 + i)::text, 12, '0'))::uuid, false, 'p' || i || '@example.com'
       FROM generate_series(0, ${N - 1}) i`);
  q(`INSERT INTO auth.users (id, is_anonymous, email) VALUES ('${GUEST}', true, NULL), ('${NEWBIE}', false, 'newbie@example.com')`);
  q(`DO $$ BEGIN FOR i IN 0..${N - 1} LOOP
       PERFORM public.create_profile(('00000000-0000-4000-8000-' || lpad((1000 + i)::text, 12, '0'))::uuid,
         CASE WHEN i = 299 THEN 'Quintessential_1' ELSE 'Player_' || i END, (i % 32)::smallint,
         CASE WHEN i = ${TEEN_I} THEN DATE '${yearsAgo(15)}' ELSE DATE '${yearsAgo(30)}' END, 'GB');
     END LOOP; END $$`);
  q(`SELECT public.create_profile('${NEWBIE}', 'Newbie', 1::smallint, DATE '${yearsAgo(30)}', 'GB')`);
  q(`SET session_replication_role = replica;
     UPDATE profiles SET created_at = TIMESTAMPTZ '2026-10-01 00:00:00+00';
     UPDATE profiles SET created_at = TIMESTAMPTZ '2026-11-02 00:00:00+00' WHERE user_id = '${NEWBIE}';
     SET session_replication_role = origin;`);
  // A friendship, to show friends see each other on the Daily as on every board.
  q(`INSERT INTO friendships (user_low, user_high) VALUES (least('${P(117)}'::uuid, '${P(TEEN_I)}'::uuid), greatest('${P(117)}'::uuid, '${P(TEEN_I)}'::uuid))`);

  /* ---------------------------------------------------------------- the stored Dailies */
  let seeds = 0;
  const makeRoom = (kind: string, day: string, opens: string, closes: string, key = `${kind}:${day}`) => {
    seeds++;
    return q(`INSERT INTO async_rooms (kind, room_key, day, seed, round_count, opens_at, closes_at) VALUES ('${kind}', '${key}', DATE '${day}', ${seeds}, 6, TIMESTAMPTZ '${opens}', TIMESTAMPTZ '${closes}') RETURNING id`).split("\n")[0]!;
  };
  type Attempt = { user: string; total: number; tie: number; finished?: string | null; started: string };
  const addAttempts = (room: string, list: Attempt[]) => {
    for (const a of list) {
      const finished = a.finished === undefined ? a.started : a.finished;
      const id = q(`INSERT INTO async_attempts (room_id, user_id, display_name, started_at, finished_at, rounds_done, total_score, tie_ms) VALUES ('${room}', '${a.user}', 'P', TIMESTAMPTZ '${a.started}', ${finished ? `TIMESTAMPTZ '${finished}' + interval '20 minutes'` : "NULL"}, 6, ${a.total}, ${a.tie}) RETURNING id`).split("\n")[0]!;
      q(`INSERT INTO async_results (room_id, attempt_id, user_id, round_number, started_at, answered, score, extra) VALUES ('${room}', '${id}', '${a.user}', 1, TIMESTAMPTZ '${a.started}', true, ${a.total}, '{}'::jsonb)`);
    }
  };
  // 1 Nov: the Daily Puzzle's 1st shared on score and time by Player_3 and Player_4 (Player_3 finished first), Player_5
  // level on score but slower; the Daily Arcade's 1st an under-18.
  const P1 = makeRoom("daily_puzzle", "2026-11-01", "2026-11-01 00:00:00+00", "2026-11-02 00:00:00+00");
  addAttempts(P1, [
    { user: P(3), total: 1192, tie: 231_000, started: "2026-11-01 09:00:00+00" },
    { user: P(4), total: 1192, tie: 231_000, started: "2026-11-01 10:00:00+00" },
    { user: P(5), total: 1192, tie: 240_000, started: "2026-11-01 08:00:00+00" },
    { user: P(6), total: 1100, tie: 100_000, started: "2026-11-01 08:00:00+00" },
  ]);
  const A1 = makeRoom("daily_arcade", "2026-11-01", "2026-11-01 00:00:00+00", "2026-11-02 00:00:00+00");
  addAttempts(A1, [
    { user: P(TEEN_I), total: 800, tie: 200_000, started: "2026-11-01 09:00:00+00" },
    { user: P(7), total: 700, tie: 200_000, started: "2026-11-01 09:00:00+00" },
  ]);
  // 2 Nov: the big Daily Puzzle board (300 accounts and a new account that doesn't count).
  const P2 = makeRoom("daily_puzzle", "2026-11-02", "2026-11-02 00:00:00+00", "2026-11-03 00:00:00+00");
  addAttempts(P2, [
    ...Array.from({ length: N }, (_, i) => ({ user: P(i), total: total(i), tie: tieMs(i), started: `2026-11-02 ${String(8 + (i % 12)).padStart(2, "0")}:00:00+00` })),
    { user: NEWBIE, total: 5000, tie: 1_000, started: "2026-11-02 12:00:00+00" },
  ]);
  // 3 Nov: a board the viewer below hasn't finished yet (the day still open).
  const P3 = makeRoom("daily_puzzle", "2026-11-03", "2026-11-03 00:00:00+00", "2026-11-04 00:00:00+00");
  addAttempts(P3, [
    { user: P(0), total: 900, tie: 100_000, started: "2026-11-03 09:00:00+00" },
    { user: P(1), total: 800, tie: 100_000, started: "2026-11-03 09:00:00+00", finished: null },
  ]);
  q(`SELECT public.leaderboard_refresh_daily(TIMESTAMPTZ '2026-11-03 00:31:00+00')`);
  q(`SELECT public.leaderboard_refresh_daily(TIMESTAMPTZ '2026-11-03 12:00:00+00')`);
  check(q(`SELECT string_agg(day || ':' || final || ':' || players, ',' ORDER BY day, kind) FROM daily_boards`) === "2026-11-01:true:2,2026-11-01:true:4,2026-11-02:true:300,2026-11-03:false:1", `the stored boards (${q(`SELECT string_agg(day || ':' || final || ':' || players, ',' ORDER BY day, kind) FROM daily_boards`)})`);
  const posOf = (i: number) => Number(q(`SELECT position FROM daily_board_entries WHERE room_id = '${P2}' AND player_id = '${P(i)}'`));

  /* ---------------------------------------------------------------- the window */
  await section("the window: 5 above, 5 below", async () => {
    const p = await page(accountToken(P(120)), BIG);
    check(p.exists && p.open === true && p.final === true && p.players === N, `a closed day's board, open and final (${p.players} players)`);
    check(p.rows.length === 11 && p.rows[5]?.isMe === true && p.me?.isMe === true && p.me.rank === 121 && p.me.value === total(120), `11 rows round you, you in the middle at 121st (${p.rows.length}, ${p.me?.rank})`);
    check(p.rows.map((r) => r.value).join() === Array.from({ length: 11 }, (_, k) => total(115 + k)).join(), "the rows just above and below, in board order");
    check(p.rows.every((r) => typeof r.timeMs === "number") && p.me?.timeMs === tieMs(120), "every row's time used (the Time column)");
    check(p.gap?.points === 4 && p.gap.rank === 120, `the gap: 3 behind 120th, so 4 to pass (${JSON.stringify(p.gap)})`);
    check(p.top.length === 3 && p.top.map((r) => `${r.rank}:${r.value}`).join() === "1:2000,2:1997,3:1994", "the board's first three");
    check(!p.rows.some((r) => r.value === 5000), "a new account's run isn't on the board");
  });

  await section("the window at the top and the end of the board", async () => {
    const first = await page(accountToken(P(0)), BIG);
    check(first.rows.length === 11 && first.rows[0]?.isMe === true && first.rows.map((r) => r.rank).join() === "1,2,3,4,5,6,7,8,9,10,11", "1st: the first 11 rows, you at the top");
    check(first.gap === null, "no gap at 1st");
    const second = await page(accountToken(P(1)), BIG);
    check(second.rows[1]?.isMe === true && second.gap?.points === 4 && second.gap.rank === 1, "2nd: 4 to pass 1st");
    const last = await page(accountToken(P(N - 1)), BIG);
    check(posOf(N - 1) === N && last.rows.length === 11 && last.rows[10]?.isMe === true && last.me?.name === "Quintessential_1", "last: the last 11 rows, the window full, a 16-character name whole");
    const beyond = await page(accountToken(P(250)), BIG);
    check(beyond.me?.rank === 251 && beyond.rows[5]?.isMe === true, "past the top 100: the window isn't cut at 100");
  });

  await section("ties", async () => {
    const a = await page(accountToken(P(TIE_A)), BIG);
    const b = await page(accountToken(P(TIE_B)), BIG);
    check(a.me?.rank === 151 && b.me?.rank === 151, "level on score and time share a place");
    check(b.gap?.rank === 150 && b.gap.points === total(149) - total(TIE_A) + 1 && a.gap?.rank === 150, `a place you share isn't one to pass: the gap is to 150th (${JSON.stringify(b.gap)})`);
    const slow = await page(accountToken(P(LEVEL_A)), BIG);
    const fast = await page(accountToken(P(LEVEL_B)), BIG);
    check(fast.me?.rank === 201 && slow.me?.rank === 202, "level on score: the faster time is above");
    check(slow.gap?.rank === 201 && slow.gap.points === 1, `a level score with a faster time is passed by one point (${JSON.stringify(slow.gap)})`);
  });

  await section("the same rows as the top 100", async () => {
    const viewer = accountToken(P(40));
    const a = await page(viewer, BIG);
    const top = (await callServerFn(fns.dailyTopBoardFn, { ...BIG, scope: "top100" }, viewer)) as { ok: boolean; page: { rows: Row[] } };
    const byPlace = new Map(top.page.rows.map((r) => [`${r.rank}:${r.value}:${r.timeMs}:${r.name}`, r]));
    check(top.ok && a.rows.every((r) => byPlace.has(`${r.rank}:${r.value}:${r.timeMs}:${r.name}`) || r.isMe), "every row matches the top 100's row for that place, score, time and name");
  });

  /* ---------------------------------------------------------------- the board's rules */
  await section("the Daily's rules", async () => {
    // (An open day's board stays shut until you finish: proved on today's board by the real clock, below.)
    const closed = await page(accountToken(P(1)), { kind: "puzzle", day: "2026-11-03" });
    check(closed.exists && closed.open === true && closed.me === null && closed.meReason === "not_finished" && closed.top.length === 1, "once its day has closed, a board opens to everyone; an unfinished attempt has no row, and says why");
    const done = await page(accountToken(P(0)), { kind: "puzzle", day: "2026-11-03" });
    check(done.open === true && done.me?.rank === 1 && done.rows.length === 1, "once you've finished, the board opens on you");
    const guest = await page(userToken(GUEST), BIG);
    check(guest.me === null && guest.rows.length === 0 && guest.meReason === "guest" && guest.top.length === 3, "a guest: no row of their own, the reason and the top 3");
    const newbie = await page(accountToken(NEWBIE), BIG);
    check(newbie.me === null && newbie.rows.length === 0 && newbie.meReason === "new_account", "a new account: not counted, and why");
    const none = await page(accountToken(P(0)), { kind: "puzzle", day: "2026-10-01" });
    check(none.exists === false && (none as unknown as { nextDay: string }).nextDay === "2026-11-01", "a day with no board says so and points to the next one");
  });

  /* ---------------------------------------------------------------- privacy */
  await section("privacy", async () => {
    const stranger = await page(accountToken(P(120)), BIG);
    const teen = stranger.rows.find((r) => r.rank === TEEN_I + 1);
    check(!!teen && teen.hidden && teen.name === null && teen.colour === null && teen.playerNumber === null && teen.value === total(TEEN_I) && teen.timeMs === tieMs(TEEN_I) && teen.card === undefined, "an under-18 is Hidden player to a stranger: place, score and time kept, nothing else");
    const friend = await page(accountToken(P(117)), BIG);
    const pal = friend.rows.find((r) => r.rank === TEEN_I + 1);
    check(!!pal && !pal.hidden && pal.name === `Player_${TEEN_I}` && pal.isFriend, "a friend under 18 is shown to their friend");
    const all = JSON.stringify([stranger, friend]);
    check(!/"pid"/.test(all) && !/0000-4000-8000/.test(all), "no player id leaves the server");
  });

  /* ---------------------------------------------------------------- yesterday's winner */
  const y = (viewer: string, kind: string, day: string, now: string) => {
    const out = q(`SELECT public.daily_board_yesterday('${viewer}', '${kind}', DATE '${day}', TIMESTAMPTZ '${now}')`);
    return out ? (JSON.parse(out) as Yesterday) : null;
  };
  await section("yesterday's winner, for 24 hours after the board froze", async () => {
    // 1 Nov's Daily Puzzle closed at 2 Nov 00:00 and froze at 00:30.
    check(y(P(9), "daily_puzzle", "2026-11-02", "2026-11-02 00:29:59+00") === null, "not before the board froze (30 minutes after its day closed)");
    const at = y(P(9), "daily_puzzle", "2026-11-02", "2026-11-02 00:30:00+00");
    check(at?.day === "2026-11-01" && new Date(at.frozenAt).toISOString() === "2026-11-02T00:30:00.000Z", `from the moment it froze (${JSON.stringify(at)?.slice(0, 80)})`);
    check(y(P(9), "daily_puzzle", "2026-11-02", "2026-11-03 00:29:59+00") !== null, "still there just under 24 hours later");
    check(y(P(9), "daily_puzzle", "2026-11-02", "2026-11-03 00:30:00+00") === null, "gone exactly 24 hours after it froze");
    check(y(P(9), "daily_puzzle", "2026-11-05", "2026-11-05 12:00:00+00") === null, "no strip after a day with no board");
    check(y(P(9), "daily_puzzle", "2026-11-04", "2026-11-04 12:00:00+00") === null, "never from a board that isn't final yet");
  });

  await section("a tie on score and time names every winner", async () => {
    const at = y(P(9), "daily_puzzle", "2026-11-02", "2026-11-02 12:00:00+00");
    check(at?.winners.map((r) => `${r.rank}:${r.name}`).join() === "1:Player_3,1:Player_4", `level on score and time: both, in board order (${at?.winners.map((r) => r.name).join()})`);
    check(!at?.winners.some((r) => r.name === "Player_5"), "level on score but slower: not a winner");
    check(at?.winners.every((r) => r.value === 1192 && r.timeMs === 231_000) === true, "each with their score and time");
  });

  await section("never a hidden player's name", async () => {
    const stranger = y(P(9), "daily_arcade", "2026-11-02", "2026-11-02 12:00:00+00");
    const w = stranger?.winners[0];
    check(stranger?.winners.length === 1 && !!w && w.hidden && w.name === null && w.colour === null && w.playerNumber === null && w.value === 800, "an under-18 winner is Hidden player to a stranger, score kept");
    const self = y(P(TEEN_I), "daily_arcade", "2026-11-02", "2026-11-02 12:00:00+00");
    check(self?.winners[0]?.isMe === true && self.winners[0].name === `Player_${TEEN_I}`, "and themselves by name");
  });

  await section("on today's boards through the server", async () => {
    // Today and yesterday by the real clock: yesterday's board closed an hour ago, so it froze 30 minutes ago.
    const now = Date.now();
    const today = ukDayKey(now);
    const yday = new Date(Date.parse(`${today}T12:00:00Z`) - 86_400_000).toISOString().slice(0, 10);
    const iso = (ms: number) => new Date(ms).toISOString();
    const Y = makeRoom("daily_puzzle", yday, iso(now - 25 * 3_600_000), iso(now - 3_600_000), `daily_puzzle:${yday}-real`);
    addAttempts(Y, [
      { user: P(8), total: 1050, tie: 200_000, started: iso(now - 20 * 3_600_000) },
      { user: P(9), total: 1000, tie: 200_000, started: iso(now - 20 * 3_600_000) },
    ]);
    const T = makeRoom("daily_puzzle", today, iso(now - 3_600_000), iso(now + 23 * 3_600_000), `daily_puzzle:${today}-real`);
    addAttempts(T, [
      { user: P(9), total: 900, tie: 100_000, started: iso(now - 2_700_000) },
      { user: P(10), total: 800, tie: 100_000, started: iso(now - 1_800_000), finished: null },
    ]);
    q(`SELECT public.leaderboard_refresh_daily(TIMESTAMPTZ '${iso(now)}')`);
    const shut = await page(accountToken(P(10)), { kind: "puzzle" });
    check(shut.exists && shut.open === false && shut.rows.length === 0 && shut.top.length === 0 && shut.me === null && shut.meReason === "not_finished", "today's board stays shut until you finish: nothing shows, and why");
    const mine = await page(accountToken(P(9)), { kind: "puzzle" });
    check(mine.open === true && mine.me?.rank === 1 && mine.rows.length === 1, "once you've finished today's Daily, it opens on you");
    const a = await page(accountToken(P(2)), { kind: "puzzle" });
    check(a.exists && a.open === false && a.yesterday?.winners.length === 1 && a.yesterday.winners[0]?.name === "Player_8" && a.yesterday.day === yday, `the board opened on you carries yesterday's winner, even before you've played (${a.yesterday?.winners[0]?.name})`);
    const w = a.yesterday?.winners[0];
    check(!!w && w.card !== undefined && !/"pid"/.test(JSON.stringify(a.yesterday)), "with their card and no id");
    const top = (await callServerFn(fns.dailyTopBoardFn, { kind: "puzzle", scope: "top100" }, accountToken(P(9)))) as { ok: boolean; page: { yesterday?: Yesterday; rows: Row[] } };
    check(top.ok && top.page.yesterday?.winners[0]?.name === "Player_8", "and so does today's top 100");
    const old = (await callServerFn(fns.dailyTopBoardFn, { ...BIG, scope: "top100" }, accountToken(P(9)))) as { ok: boolean; page: { yesterday?: Yesterday } };
    check(old.ok && (old.page.yesterday ?? null) === null, "an earlier day's board, long frozen, has none");
    const arcade = await page(accountToken(P(2)), { kind: "arcade" });
    check((arcade.yesterday ?? null) === null, "the Daily Arcade has its own (none here)");
  });

  /* ---------------------------------------------------------------- refusals and rights */
  await section("refusals", async () => {
    const bad = await around(accountToken(P(0)), { kind: "word", day: "2026-11-02" });
    check(!bad.ok && bad.reason === "bad_board", "a Daily that doesn't exist is refused");
    const badDay = await around(accountToken(P(0)), { kind: "puzzle", day: "yesterday" });
    check(!badDay.ok && badDay.reason === "bad_board", "a day that isn't a date is refused");
    for (const role of ["anon", "authenticated"])
      check(
        q(`SELECT has_function_privilege('${role}', 'public.daily_board_around(uuid, text, date, integer, timestamptz)', 'EXECUTE') OR has_function_privilege('${role}', 'public.daily_board_yesterday(uuid, text, date, timestamptz)', 'EXECUTE')`) === "f",
        `${role} can't call the new functions`,
      );
    check(q(`SELECT string_agg(provolatile::text, '' ORDER BY proname) FROM pg_proc WHERE proname IN ('daily_board_around', 'daily_board_yesterday')`) === "ss", "the reads write nothing (STABLE functions)");
  });

  await section("events", async () => {
    await flushAnalytics();
    const props = q(`SELECT string_agg(DISTINCT props::text, ' | ') FROM analytics.events WHERE event = 'daily_board_viewed' AND player_id = '${P(120)}'`);
    check(/"kind": "puzzle"/.test(props) && /"day": "2026-11-02"/.test(props), `daily_board_viewed carries kind and day (${props.slice(0, 120)})`);
    check(q(`SELECT count(*) FROM analytics.events WHERE event = 'daily_board_viewed' AND props::text ILIKE '%player_%'`) === "0", "no name in an event");
  });
}
