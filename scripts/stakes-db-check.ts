/**
 * stakes-db-check (stage 3 PR 3, 30 Nov 2026): the room kinds behind the stakes line's one rule, on a local PostgreSQL with
 * every migration applied (scripts/server-fn-harness.ts).
 *
 *   1. roomKindFor (src/lib/live/roomFormat.server.ts) names an ordinary room, a rated match of each format (bo3, bo5, bo7,
 *      ffa4, ffa8), an Arena duel, a Category Cup (Swiss) match and a Championship (knockout) match, and answers null to a
 *      player not seated in the room.
 *   2. With stakes.ts: the line shows for ordinary rooms (total and placings) and rated 4- and 8-player matches (placing
 *      points), and never for a rated best of N or any tournament match (games won).
 *   3. roomKindFn through the real server function: a seated caller gets the kind; a bad id and an outsider get null.
 */
import {
  ANON_KEY,
  callServerFn,
  installServerFnPlugin,
  postgresBin,
  SERVICE_KEY,
  startLocalDb,
  startRestServer,
  userToken,
  type LocalDb,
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

const uid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const room = (n: number) => `10000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const ME = uid(1);
const RIVAL = uid(2);
const OUT = uid(3);

async function run(db: LocalDb): Promise<void> {
  const q = (sql: string) => {
    const out = db.psql(sql);
    if (!out.ok) throw new Error(`psql: ${out.err}`);
    return out.out.trim();
  };
  q(`INSERT INTO auth.users (id) VALUES ('${ME}'), ('${RIVAL}'), ('${OUT}')`);
  const rooms: [number, string][] = [
    [1, "room"],
    [2, "rated_bo3"],
    [3, "rated_bo5"],
    [4, "rated_bo7"],
    [5, "rated_ffa4"],
    [6, "rated_ffa8"],
    [7, "arena"],
    [8, "category_cup"],
    [9, "championship"],
  ];
  const sql: string[] = ["SET session_replication_role = replica;"];
  for (const [n] of rooms) {
    sql.push(`INSERT INTO public.duels (id, room_code, round_order, round_count, current_round, status) VALUES ('${room(n)}', 'K${String(n).padStart(3, "0")}', '[]'::jsonb, 3, 3, 'in_progress');`);
    sql.push(`INSERT INTO public.duel_players (duel_id, player_slot, display_name, user_id, status) VALUES ('${room(n)}', 1, 'Me', '${ME}', 'active'), ('${room(n)}', 2, 'Rival', '${RIVAL}', 'active');`);
  }
  ["bo3", "bo5", "bo7", "ffa4", "ffa8"].forEach((format, i) =>
    sql.push(`INSERT INTO public.mm_matches (id, format, choice, kind, duel_id) VALUES (gen_random_uuid(), '${format}', 'mixed', 'live', '${room(i + 2)}');`),
  );
  sql.push(`INSERT INTO public.tournament_arena_duels (id, event_id, a_user, b_user, duel_id) VALUES (gen_random_uuid(), 'arena:test', '${ME}', '${RIVAL}', '${room(7)}');`);
  sql.push(`INSERT INTO public.tournament_matches (event_id, stage, round, slot, duel_id) VALUES ('category_cup:test', 'swiss', 1, 0, '${room(8)}'), ('championship:test', 'knockout', 1, 0, '${room(9)}');`);
  q(sql.join("\n"));

  const { adminDb } = await import("../src/lib/data/db.server");
  const { roomKindFor } = await import("../src/lib/live/roomFormat.server");
  const { liveRoomFormat, stakesShown } = await import("../src/lib/live/stakes");
  const client = await adminDb();

  /* 1 and 2 */
  const shown: Record<string, boolean> = { room: true, rated_bo3: false, rated_bo5: false, rated_bo7: false, rated_ffa4: true, rated_ffa8: true, arena: false, category_cup: false, championship: false };
  for (const [n, want] of rooms) {
    const kind = await roomKindFor(client, room(n), ME);
    check(kind === want, `room ${n}: the server names it ${want} (${kind})`);
    check(stakesShown(liveRoomFormat(kind, "total")) === shown[want], `${want}: the line is ${shown[want] ? "shown" : "hidden"} (${shown[want] ? "decided by points" : "decided by games won"})`);
  }
  check(stakesShown(liveRoomFormat(await roomKindFor(client, room(1), ME), "placings")) && liveRoomFormat("room", "placings") === "room_placings", "an ordinary Placings room shows it, counted in placings points");
  check((await roomKindFor(client, room(1), OUT)) === null && (await roomKindFor(client, room(7), OUT)) === null, "a player not seated in the room gets nothing");

  /* 3 */
  await installServerFnPlugin();
  const { roomKindFn } = await import("../src/lib/live/roomFormat.functions");
  check((await callServerFn(roomKindFn, { roomId: room(8) }, userToken(RIVAL))) === "category_cup", "roomKindFn answers a seated caller");
  check((await callServerFn(roomKindFn, { roomId: room(8) }, userToken(OUT))) === null, "roomKindFn answers an outsider with null");
  check((await callServerFn(roomKindFn, { roomId: "not-a-room" }, userToken(ME))) === null, "roomKindFn answers a bad id with null");
  let refused = false;
  try {
    await callServerFn(roomKindFn, { roomId: "x".repeat(100_000) }, userToken(ME));
  } catch {
    refused = true;
  }
  check(refused, "roomKindFn refuses an oversized id before its handler runs (validate.ts)");
}

if (!postgresBin()) {
  if (process.env["CI"]) check(false, "no PostgreSQL binaries on the CI runner");
  else console.log("  NOTE no PostgreSQL binaries found: the database part didn't run (CI runs it)");
} else {
  const db = startLocalDb("stakes-db-check-");
  const rest = await startRestServer(db.socketDir);
  process.env["SUPABASE_URL"] = rest.url;
  process.env["SUPABASE_PUBLISHABLE_KEY"] = ANON_KEY;
  process.env["SUPABASE_SERVICE_ROLE_KEY"] = SERVICE_KEY;
  try {
    check(db.failed === null, `all migrations apply in order${db.failed ? ` (${db.failed.file}: ${db.failed.error})` : ""}`);
    if (!db.failed) await run(db);
  } catch (err) {
    check(false, `threw: ${err instanceof Error ? err.message : String(err)}`);
  } finally {
    await rest.close?.();
    db.stop();
  }
}

console.log(`stakes-db-check: ${passes} passed, ${failures.length} failed`);
if (failures.length) {
  console.log("FAIL");
  process.exit(1);
}
console.log("PASS");
process.exit(0);
