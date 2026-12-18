/** Run with bun scripts/score-attack-rotation.ts. Uses disposable local PostgreSQL. */
import assert from "node:assert/strict";
import { ANON_KEY, installServerFnPlugin, SERVICE_KEY, startLocalDb, startRestServer } from "./server-fn-harness";
import { ROOM_PICKS, pickTypes } from "../src/lib/duel/roomSettings";
import { roundMaxFor } from "../src/lib/duel/roundMax";
import { shiftDayKey } from "../src/lib/duel/daily";
import { featuredPick, scheduledEvent, scoreAttackRounds, scoreAttackMaximum, TOURNAMENT_SWITCHES } from "../src/lib/tournaments/rules";
import { monthStandings } from "../src/lib/tournaments/eventRules";

const db = startLocalDb("score-attack-rotation-");
let rest: Awaited<ReturnType<typeof startRestServer>> | undefined;
try {
  assert.equal(db.failed, null);
  rest = await startRestServer(db.socketDir);
  process.env["SUPABASE_URL"] = rest.url;
  process.env["SUPABASE_PUBLISHABLE_KEY"] = ANON_KEY;
  process.env["SUPABASE_SERVICE_ROLE_KEY"] = SERVICE_KEY;
  await installServerFnPlugin();
  const server = await import("../src/lib/tournaments/tournaments.server");
  const { adminDb } = await import("../src/lib/data/db.server");
  const { howItWorks } = await import("../src/components/tournaments/TournamentEvent");
  const { rulesFor } = await import("../src/components/tournaments/TournamentRules");
  const client = await adminDb();
  const switches = { ...TOURNAMENT_SWITCHES, forEveryone: true };
  const user = "00000000-0000-4000-8000-0000000000b1";
  const seedUser = db.psql(`INSERT INTO auth.users (id, is_anonymous) VALUES ('${user}', true)`);
  assert(seedUser.ok, seedUser.err);
  const seen = new Set<string>();
  for (let i = 0; i < ROOM_PICKS.length; i++) {
    const date = shiftDayKey("2026-12-01", i);
    const id = "score_attack:" + date;
    const pick = featuredPick(date);
    const want = ["attention","cards","strategy"].includes(pick) ? 4 : 5;
    const max = want === 4 ? "800" : "1,000";
    seen.add(pick);
    assert.equal(scoreAttackRounds(pick), want);
    assert.equal(scoreAttackMaximum(want), max);
    const start = scheduledEvent(id, switches)!.startsAt;
    const before = await server.eventFor(client, user, id, start - 1000, switches);
    assert(before && before.rounds === want);
    const intro = howItWorks(before).join(" ");
    assert(intro.includes(String(want)) && intro.includes(max));
    const row = await server.ensureEvent(client, id, switches);
    assert(row);
    const room = await server.scoreAttackRoom(client, row);
    assert.equal(room.round_count, want);
    assert.equal(new Set(room.round_order).size, want);
    assert.equal(room.round_order.length, want);
    assert(room.round_order.every(t => pickTypes(pick).includes(t) && roundMaxFor(t) === 200));
    const event = await server.eventFor(client, user, id, start + 1000, switches);
    assert.equal(event?.rounds, want);
    const board = await server.scoreAttackBoard(client, user, id, start + 1000);
    assert.equal(board?.rounds, want);
    assert.equal((await server.scoreAttackRoom(client, row)).id, room.id);
    console.log(date, pick, want, max, room.round_order.join(","));
  }
  assert.equal(seen.size, 11);
  const rules = rulesFor("score_attack").flatMap(s => s.lines).join(" ");
  for (const text of ["Attention", "Strategy", "Cards & Board", "4 games", "5 games", "800", "1,000"]) assert(rules.includes(text), text);
  console.log("Monthly raw ranking", monthStandings([{user_id:"perfect-four",total:800,place:1},{user_id:"five",total:801,place:2}]));
  console.log("PASS Score Attack schedule, distinct deals, room reuse, board and rules");
} finally {
  await rest?.stop();
  db.stop();
}
