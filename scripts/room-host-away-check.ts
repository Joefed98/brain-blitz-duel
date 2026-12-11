/**
 * room-host-away-check (rooms and TV fixes, Dec 2026; the rooms audit's F1, docs/audit-dec-2026/rooms-and-tv.md on the
 * audit's branch): when the host's phone goes, the room carries on.
 *
 * 1. The rules (roomFlow.ts): the host leads while seen within AWAY_MS (10 s); once away (unseen, left or removed) the
 *    player in the lowest seat still here leads; every phone works the same lead out from the same rows; the intro
 *    stops waiting for a player unseen AWAY_MS, never for one seen within it; Continue screens keep DISCONNECT_MS.
 * 2. The server (rematchFn, on a local PostgreSQL through the server-fn harness): a finished room whose host is here
 *    refuses Play again from anyone else; once the host is away, a player who isn't leading is refused, the leading
 *    player plays again, becomes the host (host_user_id, and the phones' host_public_id through its trigger), and the
 *    room is back in its lobby with everyone still seated; a second tap can't move it again.
 *
 * Needs the PostgreSQL 16 binaries for part 2 (a NOTE locally without them, a failure on CI). No browser.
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
  type RestServer,
} from "./server-fn-harness";
import {
  AWAY_MS,
  allContinued,
  allIntroReady,
  hostAway,
  isHere,
  roomLeadKey,
} from "../src/lib/duel/roomFlow";
import { DISCONNECT_MS, type DuelPlayerRow } from "../src/lib/duel/types";

let passes = 0;
const failures: string[] = [];
function check(ok: boolean, label: string): void {
  if (ok) passes++;
  else {
    failures.push(label);
    console.log(`  FAIL ${label}`);
  }
}

/* ------------------------------------------------------------------ 1. the rules */
const NOW = Date.parse("2026-12-11T20:00:00Z");
const ago = (ms: number) => new Date(NOW - ms).toISOString();
const row = (slot: number, seenAgo: number, extra: Partial<DuelPlayerRow> = {}): DuelPlayerRow =>
  ({
    id: `row-${slot}`,
    duel_id: "room",
    user_id: `user-${slot}`,
    public_id: `pub-${slot}`,
    player_slot: slot,
    display_name: `P${slot}`,
    status: "active",
    last_seen_at: ago(seenAgo),
    intro_ready_round: 0,
    ready_round: 0,
    ...extra,
  }) as unknown as DuelPlayerRow;
const room = { host_public_id: "pub-1", host_user_id: "user-1" };

{
  const all = [row(1, 1_000), row(2, 2_000), row(3, 500)];
  check(AWAY_MS === 10_000, `AWAY_MS is 10 s (${AWAY_MS})`);
  check(roomLeadKey(room, all, NOW) === "pub-1" && !hostAway(room, all, NOW), "rules: a host seen 1 s ago leads");
  const edge = [row(1, AWAY_MS), row(2, 0)];
  check(roomLeadKey(room, edge, NOW) === "pub-1", "rules: a host seen exactly AWAY_MS ago still leads");
  const gone = [row(1, AWAY_MS + 1), row(2, 2_000), row(3, 500)];
  check(hostAway(room, gone, NOW) && roomLeadKey(room, gone, NOW) === "pub-2", "rules: a host unseen past AWAY_MS hands the lead to the lowest seat here");
  const twoGone = [row(1, 60_000), row(2, 30_000), row(3, 500), row(4, 900)];
  check(roomLeadKey(room, twoGone, NOW) === "pub-3", "rules: the lead skips a seat that is away too");
  const left = [row(1, 0, { status: "left" }), row(2, 0), row(3, 0)];
  check(hostAway(room, left, NOW) && roomLeadKey(room, left, NOW) === "pub-2", "rules: a host who left hands the lead on at once");
  const removed = [row(2, 0), row(3, 0)];
  check(hostAway(room, removed, NOW) && roomLeadKey(room, removed, NOW) === "pub-2", "rules: a host with no row hands the lead on");
  const leftSeat = [row(1, 60_000), row(2, 0, { status: "left" }), row(3, 0)];
  check(roomLeadKey(room, leftSeat, NOW) === "pub-3", "rules: a player who left never leads");
  check(roomLeadKey(room, [row(1, 60_000), row(2, 60_000)], NOW) === null, "rules: nobody here, nobody leads");
  // Phones list rows in any order: the lead is the same.
  check(roomLeadKey(room, [...twoGone].reverse(), NOW) === "pub-3", "rules: the lead doesn't depend on row order");
  // Stand-in rows with no public ids (a check's stand-ins): the account ids compare the same way.
  const plain = twoGone.map((p) => ({ ...p, public_id: null }) as unknown as DuelPlayerRow);
  check(roomLeadKey({ host_user_id: "user-1" }, plain, NOW) === "user-3", "rules: rows with no public ids lead by account id");
  check(isHere(row(1, AWAY_MS), NOW) && !isHere(row(1, AWAY_MS + 1), NOW), "rules: isHere's edge is AWAY_MS");

  // The intro: an away player never holds it; a player seen within AWAY_MS always does.
  const r = 3;
  const ready = (slot: number, seenAgo: number) => row(slot, seenAgo, { intro_ready_round: r });
  check(
    allIntroReady([row(1, AWAY_MS + 1), ready(2, 0), ready(3, 3_000)], r, NOW),
    "intro: a player unseen past AWAY_MS (the host who has gone) doesn't hold the intro",
  );
  check(
    !allIntroReady([row(1, 4_000), ready(2, 0), ready(3, 3_000)], r, NOW),
    "intro: a player seen 4 s ago who hasn't tapped Ready still holds it",
  );
  check(!allIntroReady([row(1, 60_000), row(2, 60_000)], r, NOW), "intro: nobody here is never 'all ready'");
  // The between-round screens are unchanged (DISCONNECT_MS).
  const mark = r * 2;
  check(
    !allContinued([row(1, AWAY_MS + 1), row(2, 0, { ready_round: mark }), row(3, 0, { ready_round: mark })], r, "result", NOW) &&
      allContinued([row(1, DISCONNECT_MS + 1), row(2, 0, { ready_round: mark }), row(3, 0, { ready_round: mark })], r, "result", NOW),
    "continue: results still wait DISCONNECT_MS (15 s) for a player (unchanged)",
  );
}

/* ------------------------------------------------------------------ 2. the server */
const quietLog = console.log;
console.log = (...args: unknown[]) => {
  const line = args.map(String).join(" ");
  if (/^\s*(FAIL|NOTE)|^room-host-away-check|^PASS/.test(line)) quietLog(...args);
};
console.warn = () => {};
console.error = () => {};

const uid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const ALI = uid(1);
const BO = uid(2);
const CY = uid(3);
let db: LocalDb | null = null;
let rest: RestServer | null = null;

if (!postgresBin()) {
  if (process.env["CI"]) check(false, "no PostgreSQL binaries on the CI runner");
  else console.log("  NOTE no PostgreSQL binaries found: the server half not run (CI runs it)");
} else {
  try {
    db = startLocalDb("room-host-away-");
    check(db.failed === null, `migrations apply${db.failed ? ` (${db.failed.file}: ${db.failed.error})` : ""}`);
    rest = await startRestServer(db.socketDir);
    process.env["SUPABASE_URL"] = rest.url;
    process.env["SUPABASE_PUBLISHABLE_KEY"] = ANON_KEY;
    process.env["SUPABASE_SERVICE_ROLE_KEY"] = SERVICE_KEY;
    db.psql(`INSERT INTO auth.users (id) VALUES ('${ALI}'), ('${BO}'), ('${CY}')`);
    await installServerFnPlugin();
    const duel = await import("../src/lib/duel/duel.functions");
    const tok = { ali: userToken(ALI), bo: userToken(BO), cy: userToken(CY) };
    const q = (sql: string) => {
      const out = db!.psql(sql);
      if (!out.ok) throw new Error(`psql: ${out.err}`);
      return out.out;
    };
    const made = await callServerFn(duel.createRoomFn, { displayName: "Ali" }, tok.ali);
    const roomId = made.roomId as string;
    await callServerFn(duel.joinRoomFn, { roomCode: made.roomCode, displayName: "Bo" }, tok.bo);
    await callServerFn(duel.joinRoomFn, { roomCode: made.roomCode, displayName: "Cy" }, tok.cy);
    // A finished room (the game itself is server-functions-check's; here only who may play it again).
    q(`UPDATE public.duels SET status = 'finished', phase = 'winner_reveal', current_round = 3 WHERE id = '${roomId}'`);
    const seenAll = () => {
      q(`UPDATE public.duel_players SET last_seen_at = now() WHERE duel_id = '${roomId}'`);
      q(`UPDATE public.duel_presence SET last_seen_at = now() WHERE duel_id = '${roomId}'`);
    };
    seenAll();
    const hostOf = () => q(`SELECT host_user_id FROM public.duels WHERE id = '${roomId}'`);
    const hostPublicOf = () => q(`SELECT host_public_id FROM public.duels WHERE id = '${roomId}'`);
    const publicOf = (u: string) => q(`SELECT public_id FROM public.duel_players WHERE duel_id = '${roomId}' AND user_id = '${u}'`);

    const early = await callServerFn(duel.rematchFn, { roomId }, tok.bo);
    check(early.ok === false && hostOf() === ALI, "server: with the host here, another player's Play again is refused");

    // The host's phone goes: unseen for 30 s (the player row and the heartbeat table alike).
    const hostGone = () => {
      q(`UPDATE public.duel_players SET last_seen_at = now() - interval '30 seconds' WHERE duel_id = '${roomId}' AND user_id = '${ALI}'`);
      q(`UPDATE public.duel_presence SET last_seen_at = now() - interval '30 seconds' WHERE duel_id = '${roomId}' AND user_id = '${ALI}'`);
    };
    hostGone();
    const notLead = await callServerFn(duel.rematchFn, { roomId }, tok.cy);
    check(notLead.ok === false && hostOf() === ALI, "server: with the host away, a player who isn't leading is refused");

    const again = await callServerFn(duel.rematchFn, { roomId }, tok.bo);
    check(again.ok === true, `server: with the host away, the leading player plays again (${JSON.stringify(again)})`);
    check(hostOf() === BO, "server: the leading player is now the host");
    check(hostPublicOf() === publicOf(BO) && hostPublicOf() !== "", "server: the phones' host_public_id follows the host");
    check(
      q(`SELECT status || ':' || current_round FROM public.duels WHERE id = '${roomId}'`) === "waiting:0",
      "server: the room is back in its lobby",
    );
    check(
      q(`SELECT string_agg(player_slot::text || status, ',' ORDER BY player_slot) FROM public.duel_players WHERE duel_id = '${roomId}'`) ===
        "1active,2active,3active",
      "server: everyone stays seated, the old host included",
    );
    check(
      Number(q(`SELECT jsonb_array_length(coalesce(tournament_history, '[]'::jsonb)) FROM public.duels WHERE id = '${roomId}'`)) === 1,
      "server: the finished game is archived as for any Play again",
    );

    // A second finish: the old host tries to take it back while away (refused), then the new host plays again.
    q(`UPDATE public.duels SET status = 'finished', phase = 'winner_reveal', current_round = 3 WHERE id = '${roomId}'`);
    seenAll();
    hostGone();
    const oldHost = await callServerFn(duel.rematchFn, { roomId }, tok.ali);
    check(oldHost.ok === false && hostOf() === BO, "server: the old host is just a player now (refused while Bo is here)");
    const host = await callServerFn(duel.rematchFn, { roomId }, tok.bo);
    check(host.ok === true && hostOf() === BO, "server: the new host plays again as host");

    check(
      rest.log.filter((e) => /server-fn harness: unsupported/.test(e.error ?? "")).length === 0,
      "every query is one the stand-in serves",
    );
  } catch (err) {
    check(false, `server: threw ${err instanceof Error ? (err.stack ?? err.message).split("\n").slice(0, 3).join(" | ") : String(err)}`);
  } finally {
    await rest?.stop();
    db?.stop();
  }
}

console.log = quietLog;
console.log(`room-host-away-check: ${passes} passed, ${failures.length} failed`);
if (failures.length) {
  console.log("FAIL");
  process.exit(1);
}
console.log("PASS: the room carries on when the host's phone goes: a stand-in leads, the intro doesn't wait, Play again works.");
