/**
 * Who can read and write each table (security fixes, 26 Dec 2026; audit finding 2). Two halves on a throwaway PostgreSQL
 * with every migration applied and made-up players:
 *  1. The access list: every privilege the phones' two roles hold on every table, column, sequence and function is
 *     written out below, operation by operation. Anything more or less fails, a new table included, and a table,
 *     sequence or function made later starts closed to phones.
 *  2. The same rooms read as each kind of caller, with the real roles: signed out, a guest and an account seated in the
 *     room, an unrelated guest and account, a removed player and a player who left. Nobody reads another player's answer
 *     before the round closes, the solutions or later rounds at all, or anything of a room they aren't in.
 *
 * Run: bun scripts/security-table-access-check.ts
 */

import { lobby, roomCheck, uid, withRoomHarness } from "./room-checks-lib";

const t = roomCheck("security-table-access-check", "every table's access is the written list, and each kind of caller reads only what that list means for them.");
const { check, section, finish } = t;

/* ---------------------------------------------------------------- the access list */

/** Tables anyone may read, signed in or not: catalogues and saved intro demos. Nothing about a player. */
const PUBLIC_READS = ["avatar_options", "badges", "catalogue_items", "catalogue_renamed", "catalogue_shop", "consumable_kinds", "intro_demos", "titles"];
/** Tables a signed-in phone (guests included) may read, under the policies tested below: SELECT and nothing else. */
const SIGNED_IN_READS = [
  "card_badges", "card_titles", "coin_ledger", "coin_wallets", "consumable_balances", "consumable_ledger", "daily_streak_freezes",
  "duel_round_briefs", "duel_round_puzzles", "friend_invite_links", "friend_settings", "gem_unlocks", "inventory_items", "loadout_slots", "loadouts",
  "notification_settings", "player_badges", "practice_challenge_progress", "profiles", "push_subscriptions", "round_results",
  "shop_wishlist", "tournament_entries", "tournament_events", "tournament_prizes", "tournament_reminders", "tournament_results",
  "tournament_trophies",
];
/** Whole-table writes a phone may make itself (each limited to its own row by a policy). */
const SIGNED_IN_WRITES = ["push_subscriptions DELETE"];
/** Tables a signed-in phone reads by named columns only: the PHONE_*_COLUMNS lists hold the room ones to the app's reads. */
const COLUMN_READS = ["async_attempts", "async_rooms", "duel_players", "duels", "room_messages"];
const COLUMN_WRITES = ["notification_settings INSERT", "notification_settings UPDATE", "profiles UPDATE"];
/** Functions a signed-in phone may call: the ones the policies ask, and the caller's own public id. None signed out. */
const SIGNED_IN_FUNCTIONS = [
  "async_board_open", "can_read_room_chat", "can_read_room_message", "duel_round_ended", "has_duel_seat", "is_duel_participant", "my_duel_slot", "my_public_id",
  "room_game_index", "room_topic_allowed", "round_play_open",
];

const TABLE_OPS = "ARRAY['SELECT','INSERT','UPDATE','DELETE','TRUNCATE','REFERENCES','TRIGGER']";
const COLUMN_OPS = "ARRAY['SELECT','INSERT','UPDATE','REFERENCES']";

const HOST = uid(1);
const GUEST = uid(2);
const LEFT = uid(3);
const REMOVED = uid(4);
const OUTSIDER = uid(5);
const STRAY_GUEST = uid(6);

await withRoomHarness(t, "security-table-access-check", [HOST, GUEST, LEFT, REMOVED, OUTSIDER, STRAY_GUEST], async (h) => {
  const { q } = h;
  const list = (sql: string) => q(sql).split("\n").map((s) => s.trim()).filter(Boolean).sort();
  const same = (name: string, actual: string[], expected: string[]) => {
    const want = [...expected].sort();
    const more = actual.filter((x) => !want.includes(x));
    const less = want.filter((x) => !actual.includes(x));
    check(more.length === 0 && less.length === 0, `${name}${more.length ? `; not on the list: ${more.join(", ")}` : ""}${less.length ? `; missing: ${less.join(", ")}` : ""}`);
  };
  const tablePrivs = (role: string) =>
    list(`SELECT c.relname || ' ' || p FROM pg_class c CROSS JOIN unnest(${TABLE_OPS}) p
            WHERE c.relnamespace = 'public'::regnamespace AND c.relkind IN ('r','p','v','m','f') AND has_table_privilege('${role}', c.oid, p)`);
  const columnPrivs = (role: string) =>
    list(`SELECT DISTINCT c.relname || ' ' || p FROM pg_class c JOIN pg_attribute a ON a.attrelid = c.oid AND a.attnum > 0 AND NOT a.attisdropped
            CROSS JOIN unnest(${COLUMN_OPS}) p
            WHERE c.relnamespace = 'public'::regnamespace AND c.relkind IN ('r','p','v','m','f')
              AND has_column_privilege('${role}', c.oid, a.attnum, p) AND NOT has_table_privilege('${role}', c.oid, p)`);

  await section("the access list", async () => {
    same("signed out: whole-table access is the written list", tablePrivs("anon"), PUBLIC_READS.map((x) => `${x} SELECT`));
    same("signed out: no column access at all", columnPrivs("anon"), []);
    same("signed in: whole-table access is the written list", tablePrivs("authenticated"), [...[...PUBLIC_READS, ...SIGNED_IN_READS].map((x) => `${x} SELECT`), ...SIGNED_IN_WRITES]);
    same("signed in: access by named columns is the written list", columnPrivs("authenticated"), [...COLUMN_READS.map((x) => `${x} SELECT`), ...COLUMN_WRITES]);
    for (const role of ["anon", "authenticated"]) {
      same(`${role}: no sequence can be read or moved`, list(`SELECT c.relname FROM pg_class c WHERE c.relnamespace = 'public'::regnamespace AND c.relkind = 'S'
        AND (has_sequence_privilege('${role}', c.oid, 'USAGE') OR has_sequence_privilege('${role}', c.oid, 'SELECT') OR has_sequence_privilege('${role}', c.oid, 'UPDATE'))`), []);
      same(`${role}: only the listed functions can be called`, list(`SELECT DISTINCT p.proname FROM pg_proc p WHERE p.pronamespace = 'public'::regnamespace AND has_function_privilege('${role}', p.oid, 'EXECUTE')`), role === "anon" ? [] : SIGNED_IN_FUNCTIONS);
      same(`${role}: no other schema of the app is open`, list(`SELECT nspname FROM pg_namespace WHERE nspname !~ '^pg_' AND nspname NOT IN ('information_schema','public','auth','realtime','storage','extensions','graphql','graphql_public') AND has_schema_privilege('${role}', oid, 'USAGE')`), []);
    }
    same("every table in the public schema has row security on", list(`SELECT relname FROM pg_class WHERE relnamespace = 'public'::regnamespace AND relkind IN ('r','p') AND NOT relrowsecurity`), []);
    same(
      "a table a phone can read says who by a policy (a view reads as its caller)",
      list(`SELECT DISTINCT c.relname FROM pg_class c WHERE c.relnamespace = 'public'::regnamespace AND c.relkind IN ('r','p')
              AND (has_any_column_privilege('authenticated', c.oid, 'SELECT') OR has_any_column_privilege('anon', c.oid, 'SELECT'))
              AND NOT EXISTS (SELECT 1 FROM pg_policies p WHERE p.schemaname = 'public' AND p.tablename = c.relname AND p.permissive = 'PERMISSIVE' AND p.cmd = 'SELECT')`),
      [],
    );
    same("no policy grants every operation at once", list(`SELECT tablename || ': ' || policyname FROM pg_policies WHERE schemaname = 'public' AND permissive = 'PERMISSIVE' AND cmd = 'ALL'`), []);
    // The audit read these as OR'd with the write refusals; they are RESTRICTIVE, which PostgreSQL ANDs.
    check(q(`SELECT count(*) FROM pg_policies WHERE schemaname = 'public' AND cmd = 'ALL' AND permissive = 'RESTRICTIVE' AND with_check = 'false'`) === "4", "the four 'No client writes' policies are restrictive: they narrow, they never open");
    same("every function that runs as its owner pins its search path", list(`SELECT p.proname FROM pg_proc p WHERE p.pronamespace = 'public'::regnamespace AND p.prosecdef AND NOT EXISTS (SELECT 1 FROM unnest(coalesce(p.proconfig, '{}')) c WHERE c LIKE 'search_path=%')`), []);
  });

  await section("later tables start closed", async () => {
    q(`CREATE TABLE public.made_later (id bigserial PRIMARY KEY, note text); CREATE FUNCTION public.made_later_fn() RETURNS integer LANGUAGE sql AS 'SELECT 1'`);
    for (const role of ["anon", "authenticated"]) {
      same(`${role}: a table made after this gives phones nothing`, tablePrivs(role).filter((x) => x.startsWith("made_later")), []);
      check(q(`SELECT has_sequence_privilege('${role}', 'public.made_later_id_seq', 'USAGE') OR has_sequence_privilege('${role}', 'public.made_later_id_seq', 'UPDATE')`) === "f", `${role}: nor its sequence`);
      check(q(`SELECT has_function_privilege('${role}', 'public.made_later_fn()', 'EXECUTE')`) === "f", `${role}: nor a function made after this`);
    }
    check(q(`SELECT has_table_privilege('service_role', 'public.made_later', 'SELECT,INSERT,UPDATE,DELETE') AND has_sequence_privilege('service_role', 'public.made_later_id_seq', 'USAGE') AND has_function_privilege('service_role', 'public.made_later_fn()', 'EXECUTE')`) === "t", "the app's own server still has them");
    q(`DROP TABLE public.made_later; DROP FUNCTION public.made_later_fn()`);
  });

  /* ------------------------------------------------------------ the same room as each caller */

  /** One statement as a role (null: signed out). The last number printed, or "refused" (the role may not; any other error stands out). */
  const as = (user: string | null, sql: string): string => {
    const claims = user ? `{"sub":"${user}","role":"authenticated"}` : `{"role":"anon"}`;
    const out = h.db.psql(`BEGIN; SELECT set_config('request.jwt.claims', '${claims}', true); SET LOCAL ROLE ${user ? "authenticated" : "anon"}; ${sql}; ROLLBACK;`);
    if (!out.ok) return /permission denied|row-level security/.test(out.err) ? "refused" : `error: ${out.err}`;
    return out.out.split("\n").filter((l) => /^\d+$/.test(l.trim())).pop()?.trim() ?? "none";
  };
  const rows = (user: string | null, table: string, where: string, column = "id") => as(user, `SELECT count(${column}) FROM public.${table} WHERE ${where}`);
  const nothing = (v: string) => v === "0" || v === "refused";
  const callers: [string, string | null][] = [["signed out", null], ["an unrelated account", OUTSIDER], ["an unrelated guest", STRAY_GUEST], ["a removed player", REMOVED]];

  await section("one running room", async () => {
    // Accounts and guests: the host and the outsider have accounts, the rest are guests.
    for (const [u, name] of [[HOST, "Hosty"], [OUTSIDER, "Outsidey"]] as const) {
      q(`UPDATE auth.users SET is_anonymous = false, email = '${name}@example.test' WHERE id = '${u}'`);
      q(`SELECT public.create_profile('${u}', '${name}', 3::smallint, DATE '1990-01-01', NULL)`);
    }
    const { roomId, roomCode } = await lobby(h, HOST, [GUEST, LEFT, REMOVED]);
    const slot = (u: string) => q(`SELECT player_slot FROM public.duel_players WHERE duel_id = '${roomId}' AND user_id = '${u}'`);
    const removed = (await h.call(h.duel.removePlayerFn, { roomId, slot: Number(slot(REMOVED)) }, h.token(HOST))) as { ok: boolean };
    const started = (await h.call(h.duel.startRoomFn, { roomId }, h.token(HOST))) as { ok: boolean };
    check(removed.ok && started.ok, "the room starts with one player removed");
    q(`INSERT INTO public.room_messages (duel_id, sender_user_id, sender_name, text) VALUES ('${roomId}', '${HOST}', 'Host', 'made up')`);
    q(`UPDATE public.duels SET phase = 'puzzle', phase_started_at = now(), round_started_at = now() WHERE id = '${roomId}'`);
    q(`INSERT INTO public.round_results (duel_id, player_slot, round_number, answer, is_correct, ms_remaining, score) VALUES ('${roomId}', ${slot(HOST)}, 1, 'the host answer', true, 1000, 170)`);
    await h.call(h.duel.leaveRoomFn, { roomId }, h.token(LEFT));

    // While round 1 is being played.
    check(rows(HOST, "round_results", `duel_id = '${roomId}'`) === "1", "round open: a player reads their own answer");
    check(nothing(rows(GUEST, "round_results", `duel_id = '${roomId}'`)), "round open: another player in the room can't read it");
    check(rows(GUEST, "duel_round_puzzles", `duel_id = '${roomId}'`, "*") === "1", "round open: a player holds round 1's puzzle and no later one");
    const later = q(`SELECT count(*) FROM public.duels d, jsonb_array_elements(d.puzzles_public) WITH ORDINALITY p(puzzle, n) WHERE d.id = '${roomId}' AND n > 1 AND jsonb_typeof(puzzle) = 'object' AND puzzle <> '{}'::jsonb AND (puzzle - 'type' - 'timeLimitMs') <> '{}'::jsonb`);
    check(later === "0", `round open: the room row carries no later round's puzzle (${later})`);
    for (const secret of ["duel_secrets", "duel_removed_players", "room_events", "room_reports", "room_joins", "unblock_bank", "room_tv_codes"])
      for (const [who, u] of [["a player", GUEST], ["signed out", null]] as const)
        check(as(u, `SELECT count(*) FROM public.${secret}`) === "refused", `${secret}: ${who} is refused the table itself`);

    const tables: [string, string, string][] = [["duels", `id = '${roomId}'`, "id"], ["duel_players", `duel_id = '${roomId}'`, "id"], ["round_results", `duel_id = '${roomId}'`, "id"], ["duel_round_puzzles", `duel_id = '${roomId}'`, "*"], ["room_messages", `duel_id = '${roomId}'`, "id"]];
    for (const [who, u] of callers)
      for (const [table, where, col] of tables) check(nothing(rows(u, table, where, col)), `${who} reads nothing of the room's ${table} (${rows(u, table, where, col)})`);

    // A player who left a game that is still being played: their own seat and the room (the page says "You left this
    // game"), nothing the others are playing.
    check(rows(LEFT, "duels", `id = '${roomId}'`) === "1" && rows(LEFT, "duel_players", `duel_id = '${roomId}'`) === "1", "a player who left still sees the room and their own seat, and no one else's");
    check(nothing(rows(LEFT, "duel_round_puzzles", `duel_id = '${roomId}'`, "*")), "a player who left reads no round of the game that goes on");
    check(nothing(rows(LEFT, "room_messages", `duel_id = '${roomId}'`)), "a player who left reads no chat");
    q(`UPDATE public.duels SET phase = 'result', phase_started_at = now() WHERE id = '${roomId}'`);
    check(rows(GUEST, "round_results", `duel_id = '${roomId}'`) === "1", "round closed: the room's players read its results, as before");
    check(nothing(rows(LEFT, "round_results", `duel_id = '${roomId}'`)), "round closed: a player who left reads none of the others' answers");
    for (const [who, u] of callers) check(nothing(rows(u, "round_results", `duel_id = '${roomId}'`)), `round closed: ${who} still reads no answer`);

    // The game over: a player the room timed out still opens its results.
    q(`UPDATE public.duels SET status = 'finished', phase = 'winner_reveal' WHERE id = '${roomId}'`);
    check(rows(LEFT, "round_results", `duel_id = '${roomId}'`) === "1" && Number(rows(LEFT, "duel_players", `duel_id = '${roomId}'`)) === 3, "game over: a player stored as left opens the final results, as before");
    for (const [who, u] of callers) check(nothing(rows(u, "round_results", `duel_id = '${roomId}'`)) && nothing(rows(u, "duels", `id = '${roomId}'`)), `game over: ${who} reads nothing`);

    // The same reads through a phone's own client, as the app makes them.
    for (const [who, u] of callers) {
      if (!u) continue;
      const { data } = await h.device(u).from("duels").select("id").eq("room_code", roomCode);
      check((data ?? []).length === 0, `${who}'s own client finds no room by its code`);
    }

    // Writes: every operation, every caller, on the room's tables and the two tables that were wide open.
    const writes: [string, string][] = [
      ["round_results", "score = 200"], ["duels", "status = 'finished'"], ["duel_players", "status = 'active'"], ["room_messages", "text = 'x'"],
      ["duel_round_puzzles", "round_number = 9"], ["intro_demos", "seed = 1"], ["unblock_bank", "layout = 'x'"], ["profiles", "status = 'active'"], ["coin_wallets", "balance = 9999"],
    ];
    for (const [who, u] of [["signed out", null], ["a player", GUEST], ["the host", HOST], ["an unrelated account", OUTSIDER]] as [string, string | null][])
      for (const [table, set] of writes) {
        const open = [
          as(u, `UPDATE public.${table} SET ${set}`) === "refused" ? "" : "UPDATE",
          as(u, `DELETE FROM public.${table}`) === "refused" ? "" : "DELETE",
          as(u, `TRUNCATE public.${table} CASCADE`) === "refused" ? "" : "TRUNCATE",
          as(u, `INSERT INTO public.${table} DEFAULT VALUES`) === "refused" ? "" : "INSERT",
        ].filter(Boolean);
        check(open.length === 0, `${table}: ${who} is refused every write${open.length ? ` (allowed: ${open.join(", ")})` : ""}`);
      }
  });

  await section("one account's rows", async () => {
    for (const table of ["profiles", "coin_ledger", "coin_wallets", "friend_settings", "notification_settings", "push_subscriptions", "inventory_items", "tournament_entries"])
      for (const [who, u] of [["another player", GUEST], ["an unrelated account", OUTSIDER], ["signed out", null]] as [string, string | null][])
        check(nothing(as(u, `SELECT count(*) FROM public.${table} WHERE user_id = '${HOST}'`)), `${table}: ${who} reads none of the host's`);
    check(as(HOST, `SELECT count(*) FROM public.profiles WHERE user_id = '${HOST}'`) === "1", "profiles: an account reads its own");
  });
});

finish();
