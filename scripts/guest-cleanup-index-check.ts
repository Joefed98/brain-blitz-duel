/**
 * guest-cleanup-index-check (L4 of the load and safety audit, Dec 2026): the nightly account clean-up
 * (accounts.run_daily_cleanup → accounts.guests_due) must look up each guest's latest seat, attempt and presence by
 * index, never scan duel_players, async_attempts or duel_presence once per user. The audit measured 79 s at 20,000
 * users without the indexes; 20261211120100_guest_cleanup_indexes.sql adds them.
 *
 * What it proves, on a local PostgreSQL 16 with every migration applied (scripts/server-fn-harness.ts) and a seeded
 * copy (5,000 guests, 10,000 seats, 20,000 attempts, 5,000 presence rows; foreign keys off while seeding only):
 * - the three indexes exist and lead with user_id;
 * - the plan of guests_due's own body (read from pg_proc) has no sequential scan of those three tables;
 * - guests_due still answers the right guests: exactly the seeded guests idle 13 months, never a guest seen since,
 *   never an account;
 * - a NOTE with the time with the indexes and with them dropped (the before / after figure; not judged).
 *
 * Needs the PostgreSQL 16 binaries. Without them it fails on CI and prints a NOTE locally. No browser.
 */
import { postgresBin, startLocalDb } from "./server-fn-harness";

let passes = 0;
const failures: string[] = [];
function check(ok: boolean, label: string): void {
  if (ok) passes++;
  else failures.push(label);
  console.log(`${ok ? "PASS" : "FAIL"} ${label}`);
}

if (!postgresBin()) {
  if (process.env.CI) {
    console.log("FAIL guest-cleanup-index-check: no PostgreSQL binaries on CI");
    process.exit(1);
  }
  console.log("NOTE guest-cleanup-index-check: no PostgreSQL binaries here; skipped");
  process.exit(0);
}

const db = startLocalDb("guest-cleanup-");
try {
  check(db.failed === null, `every migration applies (${JSON.stringify(db.failed)})`);
  const q = (sql: string): string => {
    const out = db.psql(sql);
    if (!out.ok) throw new Error(`psql: ${out.err}`);
    return out.out;
  };

  for (const [table, index] of [
    ["duel_players", "duel_players_user_idx"],
    ["async_attempts", "async_attempts_user_idx"],
    ["duel_presence", "duel_presence_user_idx"],
  ] as const) {
    const def = q(`SELECT indexdef FROM pg_indexes WHERE schemaname = 'public' AND tablename = '${table}' AND indexname = '${index}'`);
    check(/\(user_id\)/.test(def), `${table} has an index leading with user_id (${def || "none"})`);
  }

  // The seed: 5,000 guests, half idle 14 months; 400 of the idle ones played (a seat, attempt or presence) since.
  q(`
    SET session_replication_role = replica;
    INSERT INTO auth.users (id, created_at, last_sign_in_at)
      SELECT ('00000000-0000-4000-8000-' || lpad(g::text, 12, '0'))::uuid,
             CASE WHEN g <= 2500 THEN now() - interval '14 months' ELSE now() - interval '1 day' END,
             CASE WHEN g <= 2500 THEN now() - interval '14 months' ELSE now() - interval '1 day' END
        FROM generate_series(1, 5000) g;
    INSERT INTO public.duel_players (duel_id, player_slot, display_name, user_id, joined_at, last_seen_at)
      SELECT gen_random_uuid(), 1, 'P', ('00000000-0000-4000-8000-' || lpad(((g % 5000) + 1)::text, 12, '0'))::uuid,
             CASE WHEN (g % 5000) + 1 BETWEEN 1 AND 200 THEN now() ELSE now() - interval '15 months' END,
             CASE WHEN (g % 5000) + 1 BETWEEN 1 AND 200 THEN now() ELSE now() - interval '15 months' END
        FROM generate_series(1, 10000) g;
    INSERT INTO public.async_attempts (room_id, user_id, display_name, started_at)
      SELECT gen_random_uuid(), ('00000000-0000-4000-8000-' || lpad(((g % 5000) + 1)::text, 12, '0'))::uuid, 'P',
             CASE WHEN (g % 5000) + 1 BETWEEN 201 AND 300 THEN now() ELSE now() - interval '15 months' END
        FROM generate_series(1, 20000) g;
    INSERT INTO public.duel_presence (duel_id, user_id, last_seen_at)
      SELECT gen_random_uuid(), ('00000000-0000-4000-8000-' || lpad(g::text, 12, '0'))::uuid,
             CASE WHEN g BETWEEN 301 AND 400 THEN now() ELSE now() - interval '15 months' END
        FROM generate_series(1, 5000) g;
    SET session_replication_role = origin;
    ANALYZE auth.users; ANALYZE public.duel_players; ANALYZE public.async_attempts; ANALYZE public.duel_presence;
  `);

  const due = Number(q(`SELECT count(*) FROM accounts.guests_due(100000)`));
  check(due === 2100, `guests_due answers the 2,100 idle guests, none seen since (${due})`);
  const fresh = Number(
    q(`SELECT count(*) FROM accounts.guests_due(100000) id WHERE id IN (SELECT ('00000000-0000-4000-8000-' || lpad(g::text, 12, '0'))::uuid FROM generate_series(1, 400) g)`),
  );
  check(fresh === 0, `a guest with a recent seat, attempt or presence is never due (${fresh})`);

  // guests_due is SECURITY DEFINER, so its body is not inlined into a caller's plan: explain the body itself.
  const body = q(`SELECT prosrc FROM pg_proc WHERE oid = 'accounts.guests_due(integer)'::regprocedure`).replace(/p_limit/g, "100000");
  const plan = q(`SET search_path = public; EXPLAIN (ANALYZE, FORMAT TEXT) ${body}`);
  for (const table of ["duel_players", "async_attempts", "duel_presence"]) {
    check(!new RegExp(`Seq Scan on ${table}\\b`).test(plan), `guests_due never scans the whole of ${table}`);
  }

  const timed = (): number => {
    const t0 = performance.now();
    q(`SELECT count(*) FROM accounts.guests_due(100000)`);
    return performance.now() - t0;
  };
  timed();
  const withIdx = timed();
  q(`DROP INDEX public.duel_players_user_idx; DROP INDEX public.async_attempts_user_idx; DROP INDEX public.duel_presence_user_idx;`);
  const without = timed();
  console.log(`NOTE guests_due at 5,000 guests: ${without.toFixed(0)} ms without the indexes, ${withIdx.toFixed(0)} ms with them`);
} catch (err) {
  check(false, `threw ${err instanceof Error ? err.message : String(err)}`);
} finally {
  db.stop();
}

console.log(`guest-cleanup-index-check: ${passes} passed, ${failures.length} failed`);
if (failures.length) {
  console.log("FAIL");
  process.exit(1);
}
console.log("PASS: the account clean-up finds idle guests by index, and still only the idle ones.");
