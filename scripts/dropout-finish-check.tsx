// Item 7 (12 Oct 2026): when everyone else leaves or drops out of a game, the
// player still here gets no dead end: the rounds carry on on their timers
// (absent players score 0 a round) and "Finish now" ends the game as their win.
// Stored rounds and scores are never written.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";

import { DropoutBanner } from "../src/components/duel/DropoutBanner";
import {
  absentRivals,
  canFinishNow,
  endedByForfeit,
  forfeitOutcome,
  standingsSeats,
} from "../src/lib/duel/roomFlow";
import {
  FINISH_NOW_MATCH_MESSAGE,
  finishGame,
  finishNowRefusal,
  forfeitRecord,
  recordForfeitInHistory,
} from "../src/lib/duel/roomPhase.server";
import { duelOutcome, standings, totalScore, totalScoreThrough } from "../src/lib/duel/scoring";
import { DISCONNECT_MS, FINISH_NOW_AWAY_MS, type DuelPlayerRow, type RoundResultRow } from "../src/lib/duel/types";
import { memoryDb } from "./fixtures/memoryDb";

const NOW = Date.parse("2026-10-12T12:00:00Z");
const seen = (msAgo: number) => new Date(NOW - msAgo).toISOString();
function player(slot: number, extra: Partial<DuelPlayerRow> = {}): DuelPlayerRow {
  return {
    id: `p${slot}`,
    duel_id: "room",
    player_slot: slot,
    display_name: slot === 1 ? "Ana" : "Ben",
    user_id: `u${slot}`,
    ready_round: 0,
    intro_ready_round: 0,
    muted_by_host: false,
    last_reaction_at: null,
    last_seen_at: seen(1_000),
    status: "active",
    joined_at: seen(60_000),
    ...extra,
  };
}
const gone = seen(DISCONNECT_MS + 1);

// Who may finish.
assert.equal(canFinishNow([player(1), player(2)], "u1", NOW), false, "both here");
assert.equal(
  // Changed with Joe's approval, 13 Nov 2026: Finish now waits for a rival unseen for FINISH_NOW_AWAY_MS (45 s) in ordinary rooms, no longer DISCONNECT_MS (15 s).
  canFinishNow([player(1), player(2, { last_seen_at: seen(FINISH_NOW_AWAY_MS + 1) })], "u1", NOW),
  true,
  "rival dropped out",
);
assert.equal(
  canFinishNow([player(1), player(2, { last_seen_at: gone })], "u1", NOW),
  false,
  "a rival unseen past DISCONNECT_MS but under 45 s: no Finish now yet",
);
assert.equal(
  canFinishNow([player(1), player(2, { status: "left" })], "u1", NOW),
  true,
  "rival tapped Leave",
);
assert.equal(canFinishNow([player(1, { status: "left" }), player(2)], "u1", NOW), false, "I left");
// The standings between rounds keep a two-player room's rival after they leave, as the banner over them does
// (docs/audit-dec24/room-playthrough.md finding 2b); bigger rooms list whoever is still in.
{
  const left = [player(1), player(2, { status: "left" })];
  const won = [{ player_slot: 1, round_number: 1, score: 200, is_correct: true, ms_remaining: 1000, answer: "x", extra: null }] as unknown as RoundResultRow[];
  const table = standings(standingsSeats(left, 1), won, 1, new Map(), undefined, "placings");
  assert.deepEqual(table.map((r) => [r.name, r.points, r.position]), [["Ana", 1, 1], ["Ben", 0, 2]], "the rival who left is still in the head to head");
  assert.deepEqual(standingsSeats([player(1), player(2)], 1).length, 2, "both here: both listed");
  assert.deepEqual(standingsSeats([player(1), player(2, { status: "left" }), player(3)], 1).map((p) => p.player_slot), [1, 3], "a bigger room lists whoever is still in");
  assert.deepEqual(standingsSeats([player(1), player(2, { status: "left" }), player(3, { status: "left" })], 1).map((p) => p.player_slot), [1], "and still does with one left");
}
assert.equal(canFinishNow([player(1)], "u1", NOW), false, "never had a rival");
assert.equal(
  canFinishNow([player(1), player(2, { last_seen_at: gone }), player(3)], "u1", NOW),
  false,
  "a third player is still here",
);
assert.deepEqual(
  absentRivals([player(1), player(2, { last_seen_at: gone })], "u1", NOW).map(
    (p) => p.display_name,
  ),
  ["Ben"],
);

// How a finished room reads.
const finished = { status: "finished", disbanded_at: null };
assert.equal(endedByForfeit({ ...finished, phase: "winner_reveal" }), false, "normal finish");
assert.equal(endedByForfeit({ ...finished, phase: "standings" }), false, "older rooms' finish");
assert.equal(
  endedByForfeit({ ...finished, phase: "puzzle", disbanded_at: seen(0) }),
  false,
  "disbanded",
);
for (const phase of ["intro", "puzzle", "reveal", "result"])
  assert.equal(endedByForfeit({ ...finished, phase }), true, phase);
assert.equal(endedByForfeit({ status: "in_progress", phase: "result", disbanded_at: null }), false);

// Absent players score 0 a round; stored scores and the outcome rule are unchanged.
const result = (slot: number, round: number, score: number): RoundResultRow =>
  ({
    id: `${slot}-${round}`,
    duel_id: "room",
    player_slot: slot,
    round_number: round,
    answer: "x",
    is_correct: score >= 100,
    ms_remaining: 1000,
    reaction_avg_ms: null,
    correct_count: null,
    score,
    created_at: seen(0),
  }) as unknown as RoundResultRow;
const results = [result(1, 1, 60), result(2, 1, 140), result(1, 2, 90), result(1, 3, 70)];
assert.equal(totalScoreThrough(results, 2, 3), 140, "rounds 2 and 3 add 0 for the absent player");
assert.equal(totalScore(results, 1), 220);
assert.equal(duelOutcome(results, 1, 2), "win");

// The server finish: refused while a rival is here; once alone, exactly one
// finish, absent players stored as left, round_results never written.
function store(phase: string, players: DuelPlayerRow[]) {
  return memoryDb({
    duels: [{ id: "room", status: "in_progress", current_round: 3, phase, disbanded_at: null }],
    duel_players: players.map((p) => ({ ...p })),
    round_results: results.map((r) => ({ ...r })),
  });
}
const roomRow = {
  id: "room",
  status: "in_progress",
  current_round: 3,
  disbanded_at: null,
} as const;
{
  const players = [player(1), player(2)];
  const db = store("result", players);
  const refused = await finishGame(db.client, { ...roomRow, phase: "result" }, players, "u1", NOW);
  assert.equal(refused.ok, false);
  assert.equal(db.writes.length, 0);
}
{
  const db = store("winner_reveal", [player(1), player(2, { last_seen_at: gone })]);
  const refused = await finishGame(
    db.client,
    { ...roomRow, phase: "winner_reveal" },
    [player(1), player(2, { last_seen_at: gone })],
    "u1",
    NOW,
  );
  assert.equal(refused.ok, false, "the winner reveal is already ending the game");
  assert.equal(db.writes.length, 0);
}
{
  // Changed with Joe's approval, 13 Nov 2026: "everyone else has gone" is now a rival unseen for FINISH_NOW_AWAY_MS (45 s), Finish now's new threshold in ordinary rooms.
  const players = [player(1), player(2, { last_seen_at: seen(FINISH_NOW_AWAY_MS + 1) })];
  const db = store("puzzle", players);
  const before = JSON.stringify(db.tables["round_results"]);
  const outcomes = await Promise.all(
    [0, 1, 2].map(() => finishGame(db.client, { ...roomRow, phase: "puzzle" }, players, "u1", NOW)),
  );
  assert.equal(outcomes.filter((o) => o.ok && o.finished).length, 1, "finished exactly once");
  const room = db.tables["duels"]![0]!;
  assert.equal(room["status"], "finished");
  assert.equal(room["phase"], "puzzle", "the phase is left as it was");
  assert.equal(endedByForfeit(room as never), true);
  assert.deepEqual(
    db.tables["duel_players"]!.map((p) => p["status"]),
    ["active", "left"],
  );
  assert.equal(JSON.stringify(db.tables["round_results"]), before, "round results untouched");
  assert(db.writes.every((w) => w.table !== "round_results"));
}

// The forfeit is the recorded outcome everywhere results are kept: the
// finished room (forfeitOutcome) and the "previous games" entry Play again
// writes. Ben leads on points, but Ana stayed, so Ana wins.
const bigLead = [result(1, 1, 60), result(2, 1, 300), result(1, 2, 90), result(1, 3, 70)];
{
  // Changed with Joe's approval, 13 Nov 2026: "everyone else has gone" is now a rival unseen for FINISH_NOW_AWAY_MS (45 s), Finish now's new threshold in ordinary rooms.
  const players = [player(1), player(2, { last_seen_at: seen(FINISH_NOW_AWAY_MS + 1) })];
  const earlier = { winner: "Cleo", date: seen(86_400_000), score: 410, round_order: [] };
  const db = memoryDb({
    duels: [
      {
        id: "room",
        status: "in_progress",
        current_round: 3,
        phase: "result",
        disbanded_at: null,
        tournament_history: [earlier],
      },
    ],
    duel_players: players.map((p) => ({ ...p })),
    round_results: bigLead.map((r) => ({ ...r })),
  });
  const done = await finishGame(db.client, { ...roomRow, phase: "result" }, players, "u1", NOW);
  assert.deepEqual(done, { ok: true, finished: true });
  const finishedRoom = db.tables["duels"]![0]! as never as {
    status: string;
    phase: string;
    disbanded_at: null;
    tournament_history: (typeof earlier)[];
  };
  const stored = db.tables["duel_players"] as unknown as DuelPlayerRow[];
  const outcome = forfeitOutcome(finishedRoom, stored);
  assert.equal(outcome?.winner.display_name, "Ana", "the player who stayed wins");
  assert.deepEqual(
    outcome?.forfeited.map((p) => p.display_name),
    ["Ben"],
  );
  assert.equal(duelOutcome(bigLead, 1, 2), "loss", "points alone would have said Ben");
  assert.equal(
    forfeitOutcome({ ...finishedRoom, phase: "winner_reveal" }, stored),
    null,
    "normal finishes are not forfeits",
  );

  // Read before the reset (it clears statuses and results)...
  const record = forfeitRecord(finishedRoom, stored, bigLead);
  assert.deepEqual(record, { historyIndex: 1, winner: "Ana", score: 220, forfeitedBy: ["Ben"] });
  // ...then restart_duel_room resets the room and appends the points leader.
  const roomState = db.tables["duels"]![0]!;
  Object.assign(roomState, {
    status: "waiting",
    tournament_history: [earlier, { winner: "Ben", date: seen(0), score: 300, round_order: [] }],
  });
  const scoresBefore = JSON.stringify(db.tables["round_results"]);
  assert.equal(await recordForfeitInHistory(db.client, "room", record!), true);
  const history = roomState["tournament_history"] as Record<string, unknown>[];
  assert.deepEqual(history[0], earlier, "earlier games untouched");
  assert.equal(history[1]!["winner"], "Ana");
  assert.equal(history[1]!["score"], 220, "the winner's own stored total");
  assert.equal(history[1]!["forfeit"], true);
  assert.deepEqual(history[1]!["forfeited_by"], ["Ben"]);
  assert.equal(JSON.stringify(db.tables["round_results"]), scoresBefore, "round scores unchanged");
  assert(db.writes.every((w) => w.table !== "round_results"));

  // Guards: only the entry the reset just appended, only once the room is back in its lobby.
  const writesSoFar = db.writes.length;
  assert.equal(
    await recordForfeitInHistory(db.client, "room", { ...record!, historyIndex: 0 }),
    false,
  );
  roomState["status"] = "in_progress";
  assert.equal(await recordForfeitInHistory(db.client, "room", record!), false);
  assert.equal(db.writes.length, writesSoFar, "refused calls write nothing");
}

// Wiring: Play again reads the forfeit before the reset and records it after;
// a host who left can't restart (the reset would remove their own row).
{
  const server = readFileSync("src/lib/duel/duel.functions.ts", "utf8");
  const rematch = server.slice(
    server.indexOf("export const rematchFn"),
    server.indexOf("export const checkWordFn"),
  );
  assert.match(rematch, /if \(me\.status === "left"\) return \{ ok: false/);
  assert.match(
    rematch,
    /forfeitRecord\([\s\S]*restartRoom\(client, room\.id, context\.userId\)[\s\S]*recordForfeitInHistory\(client, room\.id, forfeit\)/,
  );
  // The data layer's restartRoom is the restart_duel_room RPC (src/lib/data/rooms.server.ts).
  assert.match(
    readFileSync("src/lib/data/rooms.server.ts", "utf8"),
    /export async function restartRoom\([\s\S]*?client\.rpc\("restart_duel_room"/,
  );
  const lobby = readFileSync("src/components/duel/RoomLobby.tsx", "utf8");
  assert.match(lobby, /entry\.forfeit \? " \(others left\)"/);
}

// The banner: who left, the scores, and Finish now.
const banner = renderToStaticMarkup(
  <DropoutBanner absentNames={["Ben"]} myTotal={220} absentTotal={140} onFinish={async () => {}} />,
);
assert.match(banner, /Ben left the game/);
assert.match(banner, /You 220, Ben 140/);
assert.match(banner, /they score 0/);
assert.match(banner, /Finish now/);

// Wiring: no dead-end screen; the banner sits on the between-round screens.
const route = readFileSync("src/routes/duel.$code.tsx", "utf8");
assert.doesNotMatch(route, /Opponent disconnected|dropped out of the duel/);
// Changed with Joe's approval, 13 Nov 2026: the room screen passes its own key (seatKey.ts, Security C1b: phones read no account ids).
assert.match(route, /canFinishNow\(players, myKey, now\)/);
// Changed with Joe's approval, 6 Dec 2026 (batch: stage 9's veto, draft, wheel and knocked-out screens carry the banner too).
assert.equal(
  (route.match(/\{dropout\}/g) ?? []).length,
  9, // Changed with Joe's approval, 2 Jan 2027: 8 to 9, the room's new bans and picks screen (PR 1102).
  "intro, two result layouts, standings, veto, draft, wheel and knocked-out screens",
);
assert.match(route, /const forfeit = forfeitOutcome\(duel, players\)/);
assert.match(route, /const canPlayAgain = \(isHost \|\| \(leads && hostAway\(duel, players, now\)\)\) && me\.status !== "left"/);
assert.match(route, /left the game\. You win\./);
const server = readFileSync("src/lib/duel/duel.functions.ts", "utf8");
const finishFn = server.slice(server.indexOf("export const finishNowFn"));
assert.match(finishFn, /finishGame\(client, room, players, context\.userId, Date\.now\(\)\)/);
assert.doesNotMatch(finishFn.slice(0, finishFn.indexOf("});")), /round_results/);

// Added with Joe's approval, 13 Nov 2026: in an ordinary room the server refuses Finish now at DISCONNECT_MS + 1 and
// allows it at FINISH_NOW_AWAY_MS + 1.
{
  const early = [player(1), player(2, { last_seen_at: seen(DISCONNECT_MS + 1) })];
  const db1 = store("result", early);
  const refused = await finishGame(db1.client, { ...roomRow, phase: "result" }, early, "u1", NOW);
  assert.equal(refused.ok, false, "a rival unseen for DISCONNECT_MS + 1: the server refuses Finish now");
  assert.equal(db1.writes.length, 0, "and writes nothing");
  const late = [player(1), player(2, { last_seen_at: seen(FINISH_NOW_AWAY_MS + 1) })];
  const db2 = store("result", late);
  const allowed = await finishGame(db2.client, { ...roomRow, phase: "result" }, late, "u1", NOW);
  assert.deepEqual(allowed, { ok: true, finished: true }, "a rival unseen for FINISH_NOW_AWAY_MS + 1: the server finishes the game");
}

// Added with Joe's approval, 13 Nov 2026: Finish now is refused in rated and tournament rooms (Arena duels included),
// which play on to their own end; ordinary rooms are not refused. The server asks before finishGame.
{
  const yes = async () => true;
  const no = async () => false;
  assert.equal(await finishNowRefusal("room", { rated: yes, tournament: no }), FINISH_NOW_MATCH_MESSAGE, "refused in a rated room");
  assert.equal(await finishNowRefusal("room", { rated: no, tournament: yes }), FINISH_NOW_MATCH_MESSAGE, "refused in a tournament room (an Arena duel included)");
  assert.equal(await finishNowRefusal("room", { rated: no, tournament: no }), null, "an ordinary room: no refusal");
  assert.match(
    finishFn.slice(0, finishFn.indexOf("export const heartbeatFn")),
    /finishNowRefusal\(room\.id, \{[\s\S]*?isRatedRoom\(client, id\)[\s\S]*?isTournamentRoom\(client, id\)[\s\S]*?if \(refusal\) return \{ ok: false as const, message: refusal \};[\s\S]*?finishGame\(/,
    "finishNowFn refuses rated and tournament rooms before finishGame",
  );
}

console.log(
  "PASS: Finish now only for the last player here, finishes once, marks absent players left, never writes round results; absent rounds score 0; the player who stayed is the recorded winner on the final screen and in the previous-games history (even when behind on points), earlier entries and round scores untouched; banner shows names, scores and Finish now; no dead-end screen. No device test.",
);
