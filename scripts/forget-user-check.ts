/**
 * forget-user-check (load and safety audit L18, Dec 2026): after accounts.forget_user removes an account, its real id is
 * in no column of any table. The audit found it left in tournament_matches, tournament_arena_duels, room_choices and
 * room_tv_codes; 20261211130300_forget_user_more.sql re-keys those (and deletes the account's ban network notes).
 *
 * What it proves, on a local PostgreSQL 16 with every migration applied (scripts/server-fn-harness.ts): an account V
 * with a profile hosts and plays a room, chats, reports and is reported, vetoes a game, makes and watches a TV code,
 * plays a tournament match it wins and an Arena duel, and has a ban network note; a second account R shares the match,
 * duel and room. After accounts.forget_user(V):
 * - V's id appears in no uuid column of any table in any schema but the database's own (a scan of every uuid and uuid[]
 *   column, so a table added later that keeps the id fails here);
 * - the bracket still reads: the match's winner is the same stranger id as its player_a, R's side untouched;
 * - the Arena duel and veto keep their rows, the TV code its room, its watcher cleared;
 * - R's own rows are unchanged.
 *
 * Needs the PostgreSQL 16 binaries. Without them it fails on CI and prints a NOTE locally. No browser.
 */
import { postgresBin, startLocalDb } from "./server-fn-harness";

let passes = 0;
const failures: string[] = [];
function check(ok: boolean, label: string): void {
  if (ok) passes++;
  else failures.push(label);
  if (!ok) console.log(`FAIL ${label}`);
}

if (!postgresBin()) {
  if (process.env.CI) {
    console.log("FAIL forget-user-check: no PostgreSQL binaries on CI");
    process.exit(1);
  }
  console.log("NOTE forget-user-check: no PostgreSQL binaries here; skipped");
  process.exit(0);
}

const V = "00000000-0000-4000-8000-0000000a0001";
const R = "00000000-0000-4000-8000-0000000a0002";
const ROOM = "00000000-0000-4000-8000-0000000b0001";

const db = startLocalDb("forget-user-");
try {
  check(db.failed === null, `every migration applies (${JSON.stringify(db.failed)})`);
  const q = (sql: string): string => {
    const out = db.psql(sql);
    if (!out.ok) throw new Error(`psql: ${out.err}`);
    return out.out;
  };
  q(`INSERT INTO auth.users (id) VALUES ('${V}'), ('${R}');
     INSERT INTO public.profiles (user_id, username, username_key, colour, date_of_birth, player_number)
       VALUES ('${V}', 'Vanishing', 'vanishing', 3, '1990-01-01', 90001), ('${R}', 'Remaining', 'remaining', 4, '1990-01-01', 90002);
     INSERT INTO public.duels (id, room_code, host_user_id, status, round_order) VALUES ('${ROOM}', 'FGTU', '${V}', 'waiting', '[]');
     INSERT INTO public.duel_players (duel_id, user_id, player_slot, display_name) VALUES ('${ROOM}', '${V}', 1, 'Vanishing'), ('${ROOM}', '${R}', 2, 'Remaining');
     INSERT INTO public.room_messages (duel_id, sender_user_id, sender_name, text) VALUES ('${ROOM}', '${V}', 'Vanishing', 'hello'), ('${ROOM}', '${R}', 'Remaining', 'hi');
     INSERT INTO public.room_reports (duel_id, reporter_user_id, reported_user_id, reason) VALUES ('${ROOM}', '${V}', '${R}', 'abusive_chat'), ('${ROOM}', '${R}', '${V}', 'abusive_chat');
     INSERT INTO public.room_choices (duel_id, game_index, kind, user_id, choice) VALUES ('${ROOM}', 0, 'veto', '${V}', 'sudoku'), ('${ROOM}', 0, 'veto', '${R}', 'tiles');
     INSERT INTO public.room_tv_codes (code, duel_id, created_by, watcher_user_id) VALUES ('ABCDEF', '${ROOM}', '${V}', '${V}');
     INSERT INTO public.tournament_events (id, kind, title, pick, starts_at, ends_at, status)
       VALUES ('category_cup:2026-12-12:1900', 'category_cup', 'Cup', 'logic', now(), now() + interval '2 hours', 'finished'),
              ('arena:2026-12-12:1300', 'arena', 'Arena', 'mixed', now(), now() + interval '45 minutes', 'finished');
     INSERT INTO public.tournament_matches (event_id, stage, round, slot, player_a, player_b, winner, status)
       VALUES ('category_cup:2026-12-12:1900', 'swiss', 1, 0, '${V}', '${R}', '${V}', 'settled');
     INSERT INTO public.tournament_arena_duels (id, event_id, a_user, b_user, status, winner)
       VALUES (gen_random_uuid(), 'arena:2026-12-12:1300', '${R}', '${V}', 'settled', 'b');
     INSERT INTO moderation.banned_networks (network_key, user_id, until) VALUES (public.network_key('203.0.113.9'), '${V}', now() + interval '1 day')`);

  /** Every (schema.table.column) of type uuid or uuid[] holding `id`, outside the database's own schemas. */
  const holders = (id: string): string[] => {
    const cols = q(`SELECT string_agg(format('%I.%I.%I.%s', n.nspname, c.relname, a.attname, t.typname), chr(10))
                      FROM pg_attribute a JOIN pg_class c ON c.oid = a.attrelid JOIN pg_namespace n ON n.oid = c.relnamespace
                      JOIN pg_type t ON t.oid = a.atttypid
                     WHERE c.relkind IN ('r', 'p') AND a.attnum > 0 AND NOT a.attisdropped AND t.typname IN ('uuid', '_uuid')
                       AND n.nspname NOT IN ('pg_catalog', 'information_schema', 'pg_toast') AND n.nspname NOT LIKE 'pg_temp%'`)
      .split("\n")
      .filter(Boolean);
    const found: string[] = [];
    for (const col of cols) {
      const [schema, table, column, type] = col.split(".");
      const test = type === "_uuid" ? `'${id}'::uuid = ANY(${column})` : `${column} = '${id}'`;
      if (q(`SELECT EXISTS (SELECT 1 FROM ${schema}.${table} WHERE ${test})`) === "t") found.push(`${schema}.${table}.${column}`);
    }
    return found;
  };
  const before = holders(V);
  for (const table of ["public.tournament_matches", "public.tournament_arena_duels", "public.room_choices", "public.room_tv_codes", "moderation.banned_networks"])
    check(before.some((h) => h.startsWith(`${table}.`)), `the seed puts V's id in ${table} (${before.filter((h) => h.startsWith(table)).join(", ")})`);
  const rBefore = q(`SELECT md5(string_agg(x, '|' ORDER BY x)) FROM (
                       SELECT 'c' || choice AS x FROM public.room_choices WHERE user_id = '${R}'
                       UNION ALL SELECT 'm' || player_b FROM public.tournament_matches WHERE player_b = '${R}'
                       UNION ALL SELECT 'a' || a_user FROM public.tournament_arena_duels WHERE a_user = '${R}') s`);

  check(q(`SELECT accounts.forget_user('${V}')`) === "t", "accounts.forget_user removes V");
  const after = holders(V);
  check(after.length === 0, `V's id is in no uuid column of any table (${after.join(", ") || "none"})`);
  check(
    q(`SELECT player_a = winner AND player_a <> '${V}' AND player_b = '${R}' FROM public.tournament_matches`) === "t",
    "the bracket still reads: V's side and the winner are the same stranger id, R's side untouched",
  );
  check(q(`SELECT count(*) FROM public.tournament_arena_duels WHERE a_user = '${R}' AND b_user <> a_user AND winner = 'b'`) === "1", "the Arena duel keeps its row and result");
  check(q(`SELECT count(*) FROM public.room_choices WHERE duel_id = '${ROOM}'`) === "2", "both vetoes stay");
  check(q(`SELECT watcher_user_id IS NULL AND created_by IS NOT NULL FROM public.room_tv_codes WHERE code = 'ABCDEF'`) === "t", "the TV code keeps its room, its watcher cleared");
  check(q(`SELECT count(*) FROM moderation.banned_networks`) === "0", "V's ban network notes go");
  const rAfter = q(`SELECT md5(string_agg(x, '|' ORDER BY x)) FROM (
                      SELECT 'c' || choice AS x FROM public.room_choices WHERE user_id = '${R}'
                      UNION ALL SELECT 'm' || player_b FROM public.tournament_matches WHERE player_b = '${R}'
                      UNION ALL SELECT 'a' || a_user FROM public.tournament_arena_duels WHERE a_user = '${R}') s`);
  check(rBefore === rAfter && holders(R).length > 0, "R's own rows are unchanged");
} catch (err) {
  check(false, `forget-user-check ran (${err instanceof Error ? err.message : String(err)})`);
} finally {
  db.stop();
}

console.log(`forget-user-check: ${passes} passed, ${failures.length} failed`);
if (failures.length) {
  console.log("FAIL");
  process.exit(1);
}
