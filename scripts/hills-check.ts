/**
 * hills-check (Stage 7, PR 6, 4 Dec 2026; docs/leaderboards.md "King of the Hill"): King of the Hill through the real
 * server functions (src/lib/duel/practice.functions.ts, src/lib/leaderboards/hills.functions.ts) and the real
 * migrations on a local PostgreSQL 16, with the server-function harness's PostgREST / GoTrue stand-in.
 *
 * What it proves:
 *  1. The rules (hills.ts): the UK week (Monday 00:00 to Monday 00:00, in GMT and BST, the same in the SQL), which
 *     games have a hill (a playable game with an Expert level; never a retired one), each game's rule (arcade: best of
 *     unlimited tries; puzzles and the card games: the first try), the sealed mark, the seed.
 *  2. The deal: every player gets the same hill deal for a game this week, dealt at Expert and stored once; the seal
 *     carries the hill mark; an ordinary Expert deal carries none, and a hill deal's public half can't be graded on
 *     another deal's seal.
 *  3. Recording, from the stored play only: the order (higher score, then faster finish, then earlier), the crown
 *     passing on a better run, unlimited tries for arcade, only the first try for puzzles and cards, a play recorded
 *     once, and never counted: a guest (answered with whether the run would have taken the hill, stored nowhere), an
 *     account waiting for deletion, the intro example, a flagged run, another game or level, a run after its week.
 *  4. End to end: a Box Six hill deal graded through practiceGradeFn counts for an account (first try), the second try
 *     is answered "not_first", a guest's is answered "guest", an ordinary Expert deal is no hill run, and a hill mark
 *     written into the public half (a forged mark) is refused.
 *  5. The reads: the top 5 and your place, every row without an id, a visible row with its card, a hidden player
 *     (an under-18 by default) "Hidden player" to others with no card, shown to themselves; each game's king, one each.
 *  6. Nobody but the database's functions writes a hill: anon and authenticated can't read, write or call any of it,
 *     the service role can't write the tables directly; a removed account takes its hill rows with it; the purge.
 *
 * Needs the PostgreSQL 16 binaries (preinstalled on GitHub's runners). Without them it fails on CI and prints a NOTE
 * locally. No browser.
 *
 *   bun scripts/hills-check.ts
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
  if (/^\s*(FAIL|NOTE)|^hills-check|^PASS/.test(line)) quietLog(...args);
};
console.warn = () => {};
console.error = () => {};
const restore = () => {
  console.log = quietLog;
  console.warn = quietWarn;
  console.error = quietError;
};

const uid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const ANN = uid(61); // an adult account
const BEN = uid(62); // an adult account
const CAL = uid(63); // an adult account
const YOU = uid(64); // an under-18 account (hidden on global boards by default)
const GUEST = uid(65); // a guest
const GONE = uid(66); // an account waiting for deletion

await pureChecks();

if (!postgresBin()) {
  restore();
  if (process.env["CI"]) {
    console.log(`hills-check: ${passes} passed, 1 failed\n  FAIL no PostgreSQL binaries on the CI runner\nFAIL`);
    process.exit(1);
  }
  console.log("  NOTE no PostgreSQL binaries found: the database part not run (CI runs it)");
  console.log(`hills-check: ${passes} passed, ${failures.length} failed`);
  process.exit(failures.length ? 1 : 0);
}

let db: LocalDb | null = null;
let rest: RestServer | null = null;
try {
  db = startLocalDb("hills-check-");
  check(db.failed === null, `all migrations apply in order${db.failed ? ` (${db.failed.file}: ${db.failed.error})` : ""}`);
  rest = await startRestServer(db.socketDir);
  process.env["SUPABASE_URL"] = rest.url;
  process.env["SUPABASE_PUBLISHABLE_KEY"] = ANON_KEY;
  process.env["SUPABASE_SERVICE_ROLE_KEY"] = SERVICE_KEY;
  db.psql(`INSERT INTO auth.users (id, is_anonymous, email) VALUES
    ('${ANN}', false, 'ann@example.com'), ('${BEN}', false, 'ben@example.com'), ('${CAL}', false, 'cal@example.com'),
    ('${YOU}', false, 'you@example.com'), ('${GUEST}', true, NULL), ('${GONE}', false, 'gone@example.com')`);
  db.psql(`INSERT INTO public.profiles (user_id, username, username_key, colour, date_of_birth) VALUES
    ('${ANN}', 'Ann_Hill', 'ann_hill', 3, DATE '1990-01-01'), ('${BEN}', 'Ben_Hill', 'ben_hill', 5, DATE '1991-01-01'),
    ('${CAL}', 'Cal_Hill', 'cal_hill', 7, DATE '1992-01-01'),
    ('${YOU}', 'Young_Hill', 'young_hill', 9, (now() AT TIME ZONE 'Europe/London')::date - interval '15 years'),
    ('${GONE}', 'Gone_Hill', 'gone_hill', 11, DATE '1985-01-01')`);
  db.psql(`UPDATE public.profiles SET deletion_requested_at = now() WHERE user_id = '${GONE}'`);
  await installServerFnPlugin();
  await databaseChecks(db);
} catch (err) {
  check(false, `harness: ${err instanceof Error ? err.message : String(err)}`);
} finally {
  await rest?.stop();
  db?.stop();
}

restore();
console.log(`hills-check: ${passes} passed, ${failures.length} failed`);
if (failures.length) {
  console.log("FAIL");
  process.exit(1);
}
console.log("PASS: one shared hill deal a game each week; runs counted from the stored play only, accounts only, in Joe's order.");
process.exit(0);

/* =================================================================== 1. the rules */

async function pureChecks(): Promise<void> {
  await section("rules", async () => {
    const h = await import("../src/lib/leaderboards/hills");
    const { PUZZLE_TYPES, isRetired } = await import("../src/lib/duel/catalogue");
    const { offersLevel } = await import("../src/lib/levels/gameLevels");
    // The UK week: GMT in December, BST in July.
    check(h.ukWeekKey(Date.parse("2026-12-06T23:59:59Z")) === "2026-11-30" && h.ukWeekKey(Date.parse("2026-12-07T00:00:00Z")) === "2026-12-07", "GMT: Sunday 23:59:59 is last week, Monday 00:00 the new one");
    check(h.ukWeekKey(Date.parse("2026-07-05T22:59:59Z")) === "2026-06-29" && h.ukWeekKey(Date.parse("2026-07-05T23:00:00Z")) === "2026-07-06", "BST: the week turns at Monday 00:00 UK (23:00 UTC)");
    const win = h.hillWeekWindow("2026-07-06");
    check(win.opensAt === Date.parse("2026-07-05T23:00:00Z") && win.closesAt === Date.parse("2026-07-12T23:00:00Z"), "a week's window is Monday 00:00 UK to the next");
    check(h.isWeekKey("2026-11-30") && !h.isWeekKey("2026-12-01") && !h.isWeekKey("2026-11-31") && !h.isWeekKey("x"), "a week key is a real Monday");
    // Which games have a hill, and their rule.
    const hills = PUZZLE_TYPES.filter(h.hasHill);
    check(hills.length > 60 && hills.every((t) => !isRetired(t) && offersLevel(t, "expert")), `${hills.length} hills, every one a playable game with an Expert level`);
    check(PUZZLE_TYPES.filter((t) => isRetired(t)).every((t) => !h.hasHill(t)), "no retired game has a hill");
    check(!h.hasHill("nonsense") && !h.hasHill(null), "nothing else has one");
    check(h.hillRule("snake") === "best" && h.hillRule("racing") === "best" && h.hillRule("orbit") === "best", "arcade games: the best of unlimited tries");
    check(h.hillRule("freecell") === "first" && h.hillRule("mahjong") === "first" && h.hillRule("fivehands") === "first", "card games: the first try");
    check(h.hillRule("sudoku") === "first" && h.hillRule("wordsmith") === "first" && h.hillRule("reaction") === "first", "puzzles: the first try");
    // The mark and the seed.
    check(h.hillMark("snake", "2026-11-30") === "snake@2026-11-30" && JSON.stringify(h.parseHillMark("snake@2026-11-30")) === JSON.stringify({ game: "snake", week: "2026-11-30" }), "the mark names the game and week");
    check(h.parseHillMark("snake@2026-12-01") === null && h.parseHillMark("snake") === null && h.parseHillMark(4) === null, "anything else is no mark");
    check(h.hillSeed("snake", "2026-11-30") === h.hillSeed("snake", "2026-11-30") && h.hillSeed("snake", "2026-11-30") !== h.hillSeed("snake", "2026-12-07") && h.hillSeed("snake", "2026-11-30") !== h.hillSeed("tilt", "2026-11-30"), "one seed per game and week");
    check(h.hillEndsIn(Date.parse("2026-12-07T00:00:00Z"), Date.parse("2026-12-03T20:00:00Z")) === "3 d 4 h" && h.hillEndsIn(1_000_000_000, 1_000_000_000 - 30 * 60_000) === "30 min", "the time left reads plainly");
    check(h.hillTime(48_000) === "0:48" && h.hillTime(62_400) === "1:02", "finish times read m:ss");
  });
}

/* =================================================================== the database */

async function databaseChecks(db: LocalDb): Promise<void> {
  const practice = await import("../src/lib/duel/practice.functions");
  const hillFns = await import("../src/lib/leaderboards/hills.functions");
  const { openDeal } = await import("../src/lib/duel/practiceSeal.server");
  const { ukWeekKey } = await import("../src/lib/leaderboards/hills");
  const call = callServerFn;
  const q = (sql: string) => {
    const out = db.psql(sql);
    if (!out.ok) throw new Error(`psql: ${out.err}`);
    return out.out.trim();
  };
  const week = ukWeekKey(Date.now());
  const ann = accountToken(ANN);
  const ben = accountToken(BEN);
  const young = accountToken(YOU);
  const guest = userToken(GUEST);

  /* ---------------------------------------------------- the SQL's week matches the phone's */
  await section("week in SQL", async () => {
    for (const at of ["2026-12-06T23:59:59Z", "2026-12-07T00:00:00Z", "2026-07-05T22:59:59Z", "2026-07-05T23:00:00Z", new Date().toISOString()]) {
      const sql = q(`SELECT public.hill_week_of('${at}'::timestamptz)`);
      check(sql === ukWeekKey(Date.parse(at)), `hill_week_of(${at}) = ${sql}, the phone's ${ukWeekKey(Date.parse(at))}`);
    }
  });

  /* ---------------------------------------------------- 2. the deal */
  await section("deal", async () => {
    const a = await call(practice.practiceGenerateFn, { type: "snake", hill: true }, ann);
    const b = await call(practice.practiceGenerateFn, { type: "snake", hill: true }, ben);
    const g = await call(practice.practiceGenerateFn, { type: "snake", hill: true }, guest);
    const canon = (v: unknown) => JSON.stringify(sortKeys(v));
    check(canon(a.puzzle) === canon(b.puzzle) && canon(a.puzzle) === canon(g.puzzle), "every player gets the same hill deal");
    check((a.puzzle as { level?: unknown }).level === "expert", "dealt at Expert");
    check(q(`SELECT count(*) FROM public.hill_deals WHERE game_id = 'snake' AND week = '${week}'`) === "1", "stored once");
    const opened = await openDeal(a.sealed, a.puzzle);
    check(opened?.hill === `snake@${week}` && !("__hill" in (opened?.priv ?? {})), "the seal carries the hill mark, never merged into the puzzle");
    const plain = await call(practice.practiceGenerateFn, { type: "snake", level: "expert" }, ann);
    const plainOpen = await openDeal(plain.sealed, plain.puzzle);
    check(plainOpen !== null && plainOpen.hill === undefined, "an ordinary Expert deal carries no mark");
    check((await openDeal(plain.sealed, a.puzzle)) === null, "a hill deal's board can't be graded on another deal's seal");
    let refused = "";
    try {
      await call(practice.practiceGenerateFn, { type: "pokersquares", hill: true }, ann);
    } catch (err) {
      refused = err instanceof Error ? err.message : String(err);
    }
    check(refused !== "", `a game with no hill (retired) deals none (${refused})`);
  });

  /* ---------------------------------------------------- 3. recording, from the stored play */
  const play = (user: string | null, game: string, score: number, ms: number, extra: { level?: string; example?: boolean; flagged?: boolean } = {}) =>
    q(`INSERT INTO public.practice_plays (user_id, game_id, score, duration_ms, level, example, flagged)
       VALUES (${user ? `'${user}'` : "NULL"}, '${game}', ${score}, ${ms}, '${extra.level ?? "expert"}', ${extra.example ? "true" : "false"}, ${extra.flagged ? "true" : "false"}) RETURNING id`);
  const rec = (id: string, game: string, rule: "best" | "first", now?: string) =>
    JSON.parse(q(`SELECT public.hill_record_run(${id}, '${game}', '${week}', '${rule}'${now ? `, '${now}'::timestamptz` : ""})::text`)) as Record<string, unknown>;
  const kingOf = (game: string) => q(`SELECT coalesce((SELECT user_id::text FROM public.hill_bests WHERE week = '${week}' AND game_id = '${game}' ORDER BY score DESC, duration_ms, reached_at, play_id LIMIT 1), '-')`);

  await section("order and the crown", async () => {
    let r = rec(play(ANN, "tilt", 150, 60_000), "tilt", "best");
    check(r["counted"] === true && r["crowned"] === true && r["king"] === true && r["rank"] === 1, `the first run takes an empty hill (${JSON.stringify(r)})`);
    r = rec(play(BEN, "tilt", 150, 61_000), "tilt", "best");
    check(r["counted"] === true && r["crowned"] === false && r["rank"] === 2 && kingOf("tilt") === ANN, "the same score, slower: second");
    r = rec(play(CAL, "tilt", 150, 60_000), "tilt", "best");
    check(r["rank"] === 2 && kingOf("tilt") === ANN, "the same score and time, later: behind the earlier run");
    r = rec(play(BEN, "tilt", 150, 59_000), "tilt", "best");
    check(r["crowned"] === true && r["king"] === true && kingOf("tilt") === BEN, "the same score, faster: the crown passes");
    r = rec(play(ANN, "tilt", 151, 90_000), "tilt", "best");
    check(r["crowned"] === true && kingOf("tilt") === ANN, "a higher score beats any time");
    r = rec(play(ANN, "tilt", 120, 30_000), "tilt", "best");
    check(r["counted"] === true && r["best_set"] === false && q(`SELECT score FROM public.hill_bests WHERE week = '${week}' AND game_id = 'tilt' AND user_id = '${ANN}'`) === "151", "arcade: unlimited tries, a worse one never lowers the best");
    check(q(`SELECT count(*) FROM public.hill_runs WHERE game_id = 'tilt' AND user_id = '${ANN}' AND counted`) === "3", "every arcade try is counted");
  });

  await section("first try", async () => {
    let r = rec(play(ANN, "kakuro", 120, 80_000), "kakuro", "first");
    check(r["counted"] === true && r["crowned"] === true, "puzzles: the first try counts");
    r = rec(play(ANN, "kakuro", 200, 20_000), "kakuro", "first");
    check(r["counted"] === false && r["reason"] === "not_first" && q(`SELECT score FROM public.hill_bests WHERE week = '${week}' AND game_id = 'kakuro' AND user_id = '${ANN}'`) === "120", "a second try counts for nothing (the board is known)");
    r = rec(play(BEN, "kakuro", 121, 99_000), "kakuro", "first");
    check(r["crowned"] === true && kingOf("kakuro") === BEN, "another player's first try can take it");
  });

  await section("never counted", async () => {
    const before = q(`SELECT count(*) FROM public.hill_runs`);
    let r = rec(play(GUEST, "tilt", 199, 10_000), "tilt", "best");
    check(r["counted"] === false && r["reason"] === "guest" && r["would_take"] === true, "a guest: not counted, told it would have taken the hill");
    r = rec(play(GUEST, "tilt", 20, 10_000), "tilt", "best");
    check(r["reason"] === "guest" && r["would_take"] === false, "a guest's lower run: wouldn't have");
    r = rec(play(GONE, "tilt", 199, 10_000), "tilt", "best");
    check(r["reason"] === "guest", "an account waiting for deletion counts as no account");
    check(rec(play(ANN, "tilt", 199, 1_000, { example: true }), "tilt", "best")["reason"] === "example", "the intro example");
    check(rec(play(ANN, "tilt", 199, 1_000, { flagged: true }), "tilt", "best")["reason"] === "flagged", "a run the server replay flagged");
    check(rec(play(ANN, "tilt", 199, 1_000, { level: "hard" }), "tilt", "best")["reason"] === "not_hill", "another level");
    check(rec(play(ANN, "snake", 199, 1_000), "tilt", "best")["reason"] === "not_hill", "another game");
    const nextWeek = new Date(Date.parse(`${week}T12:00:00Z`) + 7 * 86_400_000).toISOString();
    check(rec(play(ANN, "tilt", 199, 1_000), "tilt", "best", nextWeek)["reason"] === "week_over", "a run graded after its week ended");
    check(q(`SELECT count(*) FROM public.hill_runs`) === before && kingOf("tilt") === ANN, "none of them stored anything or moved the crown");
    const id = play(BEN, "tilt", 10, 1_000);
    rec(id, "tilt", "best");
    check(rec(id, "tilt", "best")["reason"] === "already", "a play is recorded once");
  });

  /* ---------------------------------------------------- 4. end to end */
  await section("end to end", async () => {
    const deal = await call(practice.practiceGenerateFn, { type: "sudoku", hill: true }, ann);
    const first = await call(practice.practiceGradeFn, { puzzle: deal.puzzle, sealed: deal.sealed, answer: "", msRemaining: 30_000 }, ann);
    check(first.hill?.counted === true && first.hill?.king === true, `an account's first try on Box Six's hill counts (${JSON.stringify(first.hill)})`);
    const second = await call(practice.practiceGradeFn, { puzzle: deal.puzzle, sealed: deal.sealed, answer: "", msRemaining: 30_000 }, ann);
    check(second.hill?.counted === false && second.hill?.reason === "not_first", "the second try is answered not_first");
    const g = await call(practice.practiceGenerateFn, { type: "sudoku", hill: true }, guest);
    const gr = await call(practice.practiceGradeFn, { puzzle: g.puzzle, sealed: g.sealed, answer: "", msRemaining: 30_000 }, guest);
    check(gr.hill?.counted === false && gr.hill?.reason === "guest", "a guest's run is answered guest");
    const plain = await call(practice.practiceGenerateFn, { type: "sudoku", level: "expert" }, ben);
    const pr = await call(practice.practiceGradeFn, { puzzle: plain.puzzle, sealed: plain.sealed, answer: "", msRemaining: 30_000 }, ben);
    check(pr.hill === null && q(`SELECT count(*) FROM public.hill_runs WHERE user_id = '${BEN}' AND game_id = 'sudoku'`) === "0", "an ordinary Expert run is no hill run");
    check(first.progress?.counted === true, "a hill run still counts as an ordinary Expert Practice run");
    // A forged mark: the mark lives only inside the seal; one written into the public half makes the deal unreadable.
    let forged = "";
    try {
      await call(practice.practiceGradeFn, { puzzle: { ...plain.puzzle, __hill: `sudoku@${week}` }, sealed: plain.sealed, answer: "", msRemaining: 30_000 }, ben);
    } catch (err) {
      forged = err instanceof Error ? err.message : String(err);
    }
    check(forged !== "" && q(`SELECT count(*) FROM public.hill_runs WHERE user_id = '${BEN}' AND game_id = 'sudoku'`) === "0", `a hill mark written into the public half is refused (${forged})`);
  });

  /* ---------------------------------------------------- 5. the reads */
  await section("reads", async () => {
    rec(play(YOU, "inkbridge", 190, 40_000), "inkbridge", "best");
    rec(play(ANN, "inkbridge", 150, 40_000), "inkbridge", "best");
    const toBen = await call(hillFns.hillBoardFn, { game: "inkbridge" }, ben);
    check(toBen.ok === true && toBen.page.top.length === 2 && toBen.page.total === 2 && toBen.page.me === null, "the top rows and no place of your own without a run");
    const king = toBen.ok ? toBen.page.top[0] : null;
    check(!!king && king.hidden === true && king.name === null && !king.card && king.value === 190 && king.timeMs === 40_000, "an under-18 king is a Hidden player to others, score and time kept, no card");
    const second = toBen.ok ? toBen.page.top[1] : null;
    check(!!second && second.name === "Ann_Hill" && second.hidden === false, "a visible row names its player");
    check(JSON.stringify(toBen).indexOf("pid") === -1 && JSON.stringify(toBen).indexOf(ANN) === -1 && JSON.stringify(toBen).indexOf(YOU) === -1, "no row carries a player id");
    const toYoung = await call(hillFns.hillBoardFn, { game: "inkbridge" }, young);
    check(toYoung.ok === true && toYoung.page.me?.isMe === true && toYoung.page.me?.name === "Young_Hill" && toYoung.page.me?.rank === 1, "the hidden player sees themselves");
    check(toBen.ok === true && toBen.page.rule === "best" && toBen.page.closesAt > Date.now() && toBen.page.week === week, "the page says the rule and when it closes");
    const toAnn = await call(hillFns.hillBoardFn, { game: "tilt" }, ann);
    check(toAnn.ok === true && toAnn.page.me?.isMe === true && toAnn.page.me?.rank === 1 && toAnn.page.top.length <= 5, "your place on a hill you hold");
    const kings = await call(hillFns.hillKingsFn, {}, ben);
    const byGame = kings.ok ? new Map(kings.kings.map((k) => [k.game, k.row])) : new Map();
    check(kings.ok === true && byGame.get("tilt")?.name === "Ann_Hill" && byGame.get("kakuro")?.name === "Ben_Hill" && byGame.get("kakuro")?.isMe === true, "each game's king, one each, you marked");
    check(byGame.get("inkbridge")?.hidden === true && !byGame.get("inkbridge")?.name, "a hidden king stays hidden on the tiles");
    check(kings.ok === true && new Set(kings.kings.map((k) => k.game)).size === kings.kings.length, "never more than one king a game");
    const bad = await call(hillFns.hillBoardFn, { game: "pokersquares" }, ben);
    check(bad.ok === false, "a game with no hill has no board");
  });

  /* ---------------------------------------------------- 6. roles, removal, purge */
  await section("roles", async () => {
    for (const role of ["anon", "authenticated"]) {
      for (const table of ["hill_deals", "hill_runs", "hill_bests"]) {
        check(!db.psql(`SET ROLE ${role}; SELECT count(*) FROM public.${table};`).ok, `${role} can't read ${table}`);
      }
      for (const fn of ["hill_record_run(1::bigint, 'tilt', CURRENT_DATE, 'best')", `hill_board('${ANN}', 'tilt', CURRENT_DATE)`, `hill_kings('${ANN}', CURRENT_DATE)`, "hill_read_deal('tilt', CURRENT_DATE)", "hill_purge()"]) {
        check(!db.psql(`SET ROLE ${role}; SELECT public.${fn};`).ok, `${role} can't call ${fn.split("(")[0]}`);
      }
    }
    const svc = db.psql(`SET ROLE service_role; UPDATE public.hill_bests SET score = 200 WHERE user_id = '${ANN}';`);
    check(!svc.ok, "the service role can't write a hill directly");
    db.psql(`DELETE FROM public.profiles WHERE user_id = '${CAL}'`);
    check(q(`SELECT count(*) FROM public.hill_bests WHERE user_id = '${CAL}'`) === "0" && q(`SELECT count(*) FROM public.hill_runs WHERE user_id = '${CAL}'`) === "0", "a removed account takes its hill rows with it");
    q(`INSERT INTO public.hill_deals (game_id, week, pub, priv) VALUES ('tilt', DATE '2026-01-05', '{}', '{}')`);
    const gone = Number(q(`SELECT public.hill_purge('2026-12-02T12:00:00Z'::timestamptz)`));
    check(gone >= 1 && q(`SELECT count(*) FROM public.hill_deals WHERE week = DATE '2026-01-05'`) === "0" && q(`SELECT count(*) FROM public.hill_bests WHERE week = '${week}'`) !== "0", "the purge removes weeks older than 8, keeps this one");
  });
}

function sortKeys(v: unknown): unknown {
  if (Array.isArray(v)) return v.map(sortKeys);
  if (v && typeof v === "object") return Object.fromEntries(Object.entries(v as Record<string, unknown>).sort(([a], [b]) => (a < b ? -1 : 1)).map(([k, x]) => [k, sortKeys(x)]));
  return v;
}
