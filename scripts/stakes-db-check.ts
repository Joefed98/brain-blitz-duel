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
 *   4. Fail closed: a failing or throwing read (rated, Arena, event, seat) answers null and the line stays hidden; only a
 *      genuinely missing table (42P01, PGRST205: an older database) reads as "not this kind"; an unknown format or stage
 *      answers null.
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

  /* 4. Fail closed (Joe, 30 Nov 2026): only a genuinely missing table reads as "not this kind"; any other read error, or
     a throw, answers null, so a rated or tournament room never shows the line because its read failed. */
  {
    type Answer = { data: unknown; error: { code?: string; message?: string } | null };
    const stub = (answer: () => Promise<Answer>) => {
      const builder: Record<string, unknown> = {};
      builder["select"] = () => builder;
      builder["eq"] = () => builder;
      builder["order"] = () => builder;
      builder["maybeSingle"] = answer;
      return builder;
    };
    const failing = (tables: Record<string, () => Promise<Answer>>) =>
      new Proxy(client, {
        get(target, prop, receiver) {
          if (prop === "from") return (table: string) => (tables[table] ? stub(tables[table]!) : (target as unknown as { from: (t: string) => unknown }).from(table));
          return Reflect.get(target, prop, receiver);
        },
      }) as typeof client;
    const fail = async (): Promise<Answer> => ({ data: null, error: { code: "57014", message: "canceling statement due to statement timeout" } });
    const thrown = async (): Promise<Answer> => {
      throw new Error("network down");
    };
    const missing = (code: string) => async (): Promise<Answer> => ({ data: null, error: { code, message: code === "42P01" ? 'relation "public.mm_matches" does not exist' : "Could not find the table in the schema cache" } });
    const hidden = async (c: typeof client, n: number) => {
      const kind = await roomKindFor(c, room(n), ME);
      return { kind, shown: stakesShown(liveRoomFormat(kind, "total")) };
    };
    const ratedFail = await hidden(failing({ mm_matches: fail }), 2);
    check(ratedFail.kind === null && !ratedFail.shown, `a rated room whose rated read fails: no kind, the line hidden (${ratedFail.kind})`);
    const ratedThrow = await hidden(failing({ mm_matches: thrown }), 2);
    check(ratedThrow.kind === null && !ratedThrow.shown, "a rated room whose rated read throws: no kind, the line hidden");
    const ordinaryFail = await hidden(failing({ mm_matches: fail }), 1);
    check(ordinaryFail.kind === null && !ordinaryFail.shown, "even an ordinary room hides the line when a read fails (never guessed)");
    const arenaFail = await hidden(failing({ tournament_arena_duels: fail }), 7);
    check(arenaFail.kind === null && !arenaFail.shown, "an Arena room whose Arena read fails: the line hidden");
    const eventFail = await hidden(failing({ tournament_matches: fail }), 9);
    check(eventFail.kind === null && !eventFail.shown, "a Championship room whose event read fails: the line hidden");
    const seatFail = await hidden(failing({ duel_players: fail }), 1);
    check(seatFail.kind === null, "a failed seat read answers nothing");
    check((await roomKindFor(failing({ mm_matches: missing("42P01") }), room(1), ME)) === "room", "an older database without the rated table (42P01): an ordinary room is still a room");
    check((await roomKindFor(failing({ tournament_arena_duels: missing("PGRST205"), tournament_matches: missing("PGRST205") }), room(1), ME)) === "room", "an older database without the tournament tables (PGRST205): still a room");
    check((await roomKindFor(failing({ mm_matches: missing("42P01") }), room(7), ME)) === "arena", "the rated table missing doesn't hide an Arena duel's kind");
    check((await roomKindFor(failing({ mm_matches: async () => ({ data: { format: "bo9" }, error: null }) }), room(2), ME)) === null, "an unknown rated format answers nothing (the line hidden)");
    check((await roomKindFor(failing({ tournament_matches: async () => ({ data: { stage: "groups" }, error: null }) }), room(9), ME)) === null, "an unknown event stage answers nothing");
  }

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
