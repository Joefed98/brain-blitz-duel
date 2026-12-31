/**
 * retired-mid-play-check (31 Dec 2026, Joe): what was dealt before Rummy Rush retired plays on. A room, friend challenges
 * (one part played, one not opened yet, one of a single game), the day's Daily, a Score Attack, an Arena duel and a cup
 * match are dealt with Rummy Rush live and started; the game is then retired (RETIRED_TYPES, the one switch) and each is
 * played to its end through the app's own server functions on a local PostgreSQL with every migration. The Rummy Rush
 * rounds are the stored runs of scripts/fixtures/replay-runs.json (rummyRev 1 and 2; the tournaments take a fresh rummyRev 2
 * round for the first), so each score is known. The same plays with the game never retired must store the same rounds, scores and details.
 *
 *   bun scripts/retired-mid-play-check.ts [--verbose]
 */
import { readFileSync } from "node:fs";

import { postgresBin } from "./server-fn-harness";
import { at, installClock, skip, startStage, type Player } from "./daily-tournaments-play-lib";
import type { PuzzleData } from "../src/lib/duel/types";

const NAME = "retired-mid-play-check";
const VERBOSE = process.argv.includes("--verbose");
const say = console.log;
let passes = 0;
const failures: string[] = [];
function check(ok: boolean, label: string): boolean {
  if (ok) {
    passes++;
    if (VERBOSE) say(`  ok   ${label}`);
  } else {
    failures.push(label);
    say(`  FAIL ${label}`);
  }
  return ok;
}
function finish(): never {
  say(`${NAME}: ${passes} passed, ${failures.length} failed`);
  say(failures.length ? "FAIL" : "PASS");
  process.exit(failures.length ? 1 : 0);
}
if (!postgresBin()) {
  if (process.env["CI"]) check(false, "no PostgreSQL binaries on the CI runner");
  else say("  NOTE no PostgreSQL binaries found: not run (CI runs it)");
  finish();
}
console.log = console.warn = console.error = () => {};
installClock();

type Any = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
const S = 1000, MIN = 60_000, HOUR = 60 * MIN, DAY = 24 * HOUR;
const GAME = "rummy" as const;
const stage = await startStage(NAME);
const { q, player } = stage;
const asyncFns = await import("../src/lib/duel/asyncRoom.functions");
const dailyFns = await import("../src/lib/duel/daily.functions");
const challengeFns = await import("../src/lib/duel/challenge.functions");
const duelFns = await import("../src/lib/duel/duel.functions");
const cupFns = await import("../src/lib/tournaments/tournaments.functions");
const cups = await import("../src/lib/tournaments/tournaments.server");
const { scheduleBetween } = await import("../src/lib/tournaments/rules");
const { createChallengeFromRoom } = await import("../src/lib/duel/challenge.server");
const { createDealtMatchRoom } = await import("../src/lib/rated/rated.server");
const { adminDb } = await import("../src/lib/data/db.server");
const { RETIRED_TYPES, isPlayable, puzzleTimeLimitMs } = await import("../src/lib/duel/catalogue");
const { dealRounds, generatePuzzle } = await import("../src/lib/duel/generate.server");
const { gradeSubmission } = await import("../src/lib/duel/grade");
const { withSeededRandom } = await import("../src/lib/duel/random");
const { playRummyKit } = await import("./rummy-kits");
const { mergePuzzle, splitPuzzle } = await import("../src/lib/duel/secrets");
const { perfectAnswer } = await import("./daily-tournaments-play-answers");

const json = (sql: string) => JSON.parse(q(sql) || "null") as any; // eslint-disable-line @typescript-eslint/no-explicit-any
const lit = (x: unknown) => `'${JSON.stringify(x).replaceAll("'", "''")}'::jsonb`;
const live = () => void RETIRED_TYPES.delete(GAME);
const retire = () => void RETIRED_TYPES.add(GAME);

/* ------------------------------------------------------------------ the rounds: Sudoku, then the two stored runs */

type Run = { type: string; puzzle: PuzzleData; answer: string; score: number };
const runs = (JSON.parse(readFileSync("scripts/fixtures/replay-runs.json", "utf8")) as { runs: Run[] }).runs.filter((r) => r.type === GAME);
check(RETIRED_TYPES.has(GAME) && !isPlayable(GAME), "Rummy Rush is retired");
check(runs.length === 2 && runs.every((r) => r.score > 0), `two stored Rummy Rush runs, rummyRev ${runs.map((r) => (r.puzzle as Any)["rummyRev"])} (${runs.map((r) => r.score)})`);
/** Three rounds, their answers and Rummy Rush's known scores (null: Sudoku's own). */
interface Deal { rounds: PuzzleData[]; answers: string[]; want: (number | null)[] }
const sudoku = dealRounds(["sudoku"] as never, { seed: 7, unblockRow: null })[0]!;
const STORED: Deal = { rounds: [sudoku, runs[1]!.puzzle, runs[0]!.puzzle], answers: [perfectAnswer(sudoku) ?? "", runs[1]!.answer, runs[0]!.answer], want: [null, runs[1]!.score, runs[0]!.score] };
// The scripted rummyRev 1 run carries no phone's checkpoint, so its grade is flagged (on main too) and a tournament gives a
// flagged run no place. Tournaments began after rummyRev 2, so theirs is a freshly dealt round played by the rummy kit.
const fresh = withSeededRandom(31, () => generatePuzzle(GAME)) as PuzzleData;
const kit = playRummyKit("average", (fresh as Any)["seed"], null, 31, (fresh as Any)["rummyRev"]);
const kitGrade = gradeSubmission(fresh, kit.answer, 2 * S);
check(kitGrade.score > 0 && kitGrade.score < 200 && kitGrade.extra?.["flagged"] !== true, `a fresh rummyRev ${(fresh as Any)["rummyRev"]} round, part done and not flagged (${kitGrade.score})`);
const TOURNAMENT: Deal = { rounds: [sudoku, runs[1]!.puzzle, fresh], answers: [STORED.answers[0]!, runs[1]!.answer, kit.answer], want: [null, runs[1]!.score, kitGrade.score] };
let deal = STORED;
const halves = (which: "pub" | "priv") => lit(deal.rounds.map((p) => splitPuzzle(p)[which]));
const types = () => lit(deal.rounds.map((p) => p.type));

/** A stored room given these rounds before anyone has seen it, on the throwaway database. */
const swapAsync = (id: string) => {
  q(`UPDATE async_rooms SET puzzles_public = ${halves("pub")}, round_order = ${types()}, round_count = 3 WHERE id = '${id}'`);
  q(`UPDATE async_room_secrets SET puzzles_private = ${halves("priv")} WHERE room_id = '${id}'`);
};
const swapDuel = (id: string) => {
  q(`UPDATE duel_secrets SET puzzles_public = ${halves("pub")}, puzzles_private = ${halves("priv")} WHERE duel_id = '${id}'`);
  q(`UPDATE duels SET round_order = ${types()} WHERE id = '${id}'`);
};
const dealOf = (table: string, id: string) => q(`SELECT md5(puzzles_public::text) FROM ${table} WHERE ${table === "async_rooms" ? "id" : "duel_id"} = '${id}'`);

/** What is compared: every stored round's score, verdict and details (the replay's own wall clock left out). */
const tidy = (rows: Any[] | null) =>
  (rows ?? []).map((r) => {
    return { round: r["round_number"], slot: r["player_slot"] ?? 0, score: r["score"], correct: r["is_correct"], answer: r["answer"], extra: JSON.stringify(r["extra"] ?? {}, (k, v) => (k === "replayMs" ? undefined : v)) };
  });

/** One async round as a phone plays it: the puzzle sent, the answer in time, the score on its reveal. */
async function playAsync(p: Player, roomId: string, round: number, label: string): Promise<void> {
  const started = await p.call(asyncFns.asyncRoundStartFn, { roomId, roundNumber: round });
  if (!check(started.ok === true, `${label}: round ${round} starts (${started.message ?? started.puzzle?.type})`)) return;
  check(started.puzzle.type === deal.rounds[round - 1]!.type && started.puzzle.seed === (deal.rounds[round - 1] as Any)["seed"], `${label}: round ${round} is the round that was dealt`);
  skip(puzzleTimeLimitMs(deal.rounds[round - 1]!) - 3 * S);
  const sent = await p.call(asyncFns.asyncSubmitFn, { roomId, roundNumber: round, answer: deal.answers[round - 1]!, msRemaining: 2 * S });
  const want = deal.want[round - 1];
  check(sent.ok === true && (want === null || sent.score === want), `${label}: round ${round} scores ${want ?? "its own"} (${sent.message ?? sent.score})`);
  const reveal = await p.call(asyncFns.asyncRevealFn, { roomId, roundNumber: round });
  check(reveal.ok === true && JSON.parse(reveal.json).result.score === sent.score, `${label}: its reveal shows that score`);
}
const asyncRows = (roomId: string, p: Player) =>
  tidy(json(`SELECT json_agg(x ORDER BY round_number) FROM async_results x WHERE room_id = '${roomId}' AND user_id = '${p.id}'`));

/** Plays a live room to its end, both players sending the same answers; `midway` runs once, as round 2's Rummy Rush is on screen. */
async function playRoom(room: string, players: readonly Player[], label: string, midway: () => void): Promise<void> {
  const done = new Set<number>();
  const phase = () => q(`SELECT status || ',' || phase || ',' || current_round FROM duels WHERE id = '${room}'`).split(",");
  for (let step = 0; step < 80; step++) {
    const [status, name, at] = phase();
    const round = Number(at);
    if (status !== "in_progress") return;
    for (const p of players) await p.call(duelFns.heartbeatFn, { roomId: room });
    if (name === "intro") for (const p of players) await p.call(duelFns.readyUpFn, { roomId: room, roundNumber: round });
    if (name === "puzzle" && !done.has(round)) {
      done.add(round);
      if (round === 2) midway();
      skip(puzzleTimeLimitMs(deal.rounds[round - 1]!) - 3 * S);
      for (const p of players) {
        const sent = await p.call(duelFns.submitAnswerFn, { roomId: room, roundNumber: round, answer: deal.answers[round - 1]!, msRemaining: 2 * S });
        check(sent.ok === true, `${label}: ${p.name}'s round ${round} is taken (${sent.message ?? "yes"})`);
      }
      continue;
    }
    skip(10 * S);
    const before = phase().join();
    await players[0]!.call(duelFns.advancePhaseFn, { roomId: room });
    if (phase().join() === before) skip(60 * S);
  }
  check(false, `${label}: the room never ended (${phase()})`);
}
const duelRows = (room: string, label: string) => {
  const rows = tidy(json(`SELECT json_agg(r ORDER BY round_number, player_slot) FROM round_results r WHERE duel_id = '${room}'`));
  check(rows.length === 6 && rows.every((r) => deal.want[r.round - 1] === null || r.score === deal.want[r.round - 1]), `${label}: all three rounds are stored for both, Rummy Rush at ${deal.want.slice(1).join(" and ")} (${rows.map((r) => r.score)})`);
  return rows;
};

/* ------------------------------------------------------------------ every kind of play, once with `leave` */

const ON = { forEveryone: true, kinds: { arena: true, score_attack: true, category_cup: true, championship: true } } as never;
const client = await adminDb();

/** Plays everything from its deal; `leave` is called where the game goes (nothing at all in the control). */
async function playThrough(tag: string, base: number, leave: () => void): Promise<Record<string, unknown>> {
  const out: Record<string, unknown> = {};
  const who = (n: string, coins = 400) => player(`${n}_${tag}`, { coins });

  /* a room, retired while its Rummy Rush round is on screen */
  deal = STORED;
  live();
  at(base);
  {
    const [a, b] = [who("Ann"), who("Bob")];
    const room = await createDealtMatchRoom(client, { format: "bo3", choice: "mixed", userIds: [a.id, b.id], displayNames: [a.name, b.name] }, Date.now());
    swapDuel(room.id);
    const dealt = dealOf("duel_secrets", room.id);
    await playRoom(room.id, [a, b], `${tag} room`, leave);
    check(dealOf("duel_secrets", room.id) === dealt, `${tag} room: its deal is untouched`);
    out["room"] = duelRows(room.id, `${tag} room`);
    out["room places"] = json(`SELECT json_agg(json_build_array(status, round_count, current_round)) FROM duels WHERE id = '${room.id}'`);
  }

  /* friend challenges: Cat's is part played, Dan has its link and hasn't opened it */
  live();
  at(base + 2 * HOUR);
  {
    const [cat, dan] = [who("Cat"), who("Dan")];
    const made = await cat.call(challengeFns.createChallengeFn, { categories: ["word", "logic"], rounds: 3, displayName: cat.name });
    check(made.ok === true, `${tag} challenge: made (${made.message ?? made.code})`);
    swapAsync(made.roomId);
    const dealt = dealOf("async_rooms", made.roomId);
    await playAsync(cat, made.roomId, 1, `${tag} challenge, part played`);
    // Round 2's Rummy Rush is started and on screen when the game goes.
    const open = await cat.call(asyncFns.asyncRoundStartFn, { roomId: made.roomId, roundNumber: 2 });
    check(open.ok === true, `${tag} challenge: round 2 on screen`);
    leave();
    const mid = await cat.call(challengeFns.challengeInfoFn, { code: made.code });
    check(mid.state === "continue", `${tag} challenge: its link says Continue to who is part way through (${mid.state})`);
    for (const r of [2, 3]) await playAsync(cat, made.roomId, r, `${tag} challenge, part played`);
    skip(DAY);
    const link = await dan.call(challengeFns.challengeInfoFn, { code: made.code });
    check(link.state === "play", `${tag} challenge: a friend can still open it (${link.state})`);
    const started = await dan.call(challengeFns.startChallengeFn, { code: made.code, displayName: dan.name });
    check(started.ok === true && started.roomId === made.roomId, `${tag} challenge: and start it (${started.message ?? "yes"})`);
    for (const r of [1, 2, 3]) await playAsync(dan, made.roomId, r, `${tag} challenge, opened after`);
    const final = await dan.call(challengeFns.challengeFinalFn, { roomId: made.roomId });
    const board = final.ok ? (JSON.parse(final.json) as Any) : null;
    check(board !== null && !board["closed"], `${tag} challenge: the final board opens, not as closed (${final.message ?? "yes"})`);
    check(dealOf("async_rooms", made.roomId) === dealt, `${tag} challenge: its deal is untouched`);
    out["challenge"] = [asyncRows(made.roomId, cat), asyncRows(made.roomId, dan)];
    skip(7 * DAY);
    const over = await who("Late").call(challengeFns.challengeInfoFn, { code: made.code });
    check(over.state === "closed", `${tag} challenge: it still ends with its week (${over.state})`);
  }

  /* one game of Rummy Rush sent as a challenge from a room's round */
  live();
  at(base + 12 * DAY);
  {
    const [eve, fin] = [who("Eve"), who("Fin")];
    const room = await createDealtMatchRoom(client, { format: "bo3", choice: "mixed", userIds: [eve.id, who("Gil").id], displayNames: [eve.name, "Gil"] }, Date.now());
    swapDuel(room.id);
    await playRoom(room.id, [eve], `${tag} one game's room`, () => {});
    const one = await eve.call(challengeFns.challengeFromResultFn, { kind: "room", ref: `${room.id}:0:2`, displayName: eve.name });
    if (check(one.ok === true, `${tag} one game: sent (${one.message ?? one.code})`)) {
      leave();
      const info = await fin.call(challengeFns.oneGameInfoFn, { code: one.code });
      check(info.found === true && info.state === "play" && info.score === deal.want[1], `${tag} one game: its link still plays, against ${deal.want[1]} (${info.state}, ${info.score})`);
      const s = await fin.call(challengeFns.startChallengeFn, { code: one.code, displayName: fin.name });
      const started = await fin.call(asyncFns.asyncRoundStartFn, { roomId: s.roomId, roundNumber: 1 });
      skip(puzzleTimeLimitMs(deal.rounds[1]!) - 3 * S);
      const sent = await fin.call(asyncFns.asyncSubmitFn, { roomId: s.roomId, roundNumber: 1, answer: deal.answers[1]!, msRemaining: 2 * S });
      check(started.ok === true && sent.score === deal.want[1], `${tag} one game: it scores ${deal.want[1]} (${sent.message ?? sent.score})`);
      out["one game"] = asyncRows(s.roomId, fin);
    }
  }

  /* the day's Arcade Daily */
  live();
  at(base + 13 * DAY);
  {
    const gus = who("Gus");
    const start = await gus.call(dailyFns.dailyStartFn, { kind: "arcade", displayName: gus.name });
    check(start.ok === true, `${tag} Daily: starts (${start.message ?? "yes"})`);
    swapAsync(start.roomId);
    await playAsync(gus, start.roomId, 1, `${tag} Daily`);
    leave();
    for (const r of [2, 3]) await playAsync(gus, start.roomId, r, `${tag} Daily`);
    out["daily"] = asyncRows(start.roomId, gus);
  }

  deal = TOURNAMENT;
  /* the tournaments, on the schedule's own next events */
  const events = scheduleBetween(base + 14 * DAY, base + 85 * DAY, ON) as Any[];
  /** The next event of a kind after everything played so far (the clock never goes back over a finished one). */
  const next = (kind: string): Any => events.find((e) => e["kind"] === kind && e["startsAt"] > Date.now() + DAY)!;
  const tick = () => cups.runTournamentTick(client, Date.now(), ON);
  const enter = async (p: Player, id: string, entry: string) => {
    const e = (await cups.enterEvent(client, p.id, { eventId: id, entry }, Date.now(), ON)) as Any;
    check(e["ok"] === true, `${tag}: ${p.name} enters ${id.split(":")[0]} (${e["message"] ?? "in"})`);
  };

  live();
  {
    const ev = next("score_attack");
    at(ev["startsAt"] + 2 * HOUR);
    const [hal, ida] = [who("Hal"), who("Ida")];
    for (const p of [hal, ida]) await enter(p, ev["id"], "coins");
    const first = (await cups.scoreAttackStart(client, hal.id, ev["id"], Date.now(), ON)) as Any;
    check(first["ok"] === true, `${tag} Score Attack: starts (${first["message"] ?? "yes"})`);
    const roomId = first["roomId"] as string;
    swapAsync(roomId);
    await playAsync(hal, roomId, 1, `${tag} Score Attack`);
    leave();
    for (const r of [2, 3]) await playAsync(hal, roomId, r, `${tag} Score Attack`);
    const second = (await cups.scoreAttackStart(client, ida.id, ev["id"], Date.now(), ON)) as Any;
    check(second["ok"] === true && second["roomId"] === roomId, `${tag} Score Attack: a player who entered can still start the same games (${second["message"] ?? "yes"})`);
    for (const r of [1, 2, 3]) await playAsync(ida, roomId, r, `${tag} Score Attack, started after`);
    at(ev["endsAt"] + 30 * MIN);
    for (let i = 0; i < 3; i++) await tick();
    const results = json(`SELECT json_agg(json_build_array(place, total) ORDER BY user_id) FROM tournament_results WHERE event_id = '${ev["id"]}'`) as number[][] | null;
    const totals = [hal, ida].map((p) => asyncRows(roomId, p).reduce((sum, r) => sum + r.score, 0));
    check(JSON.stringify(results?.map((r) => r[1])) === JSON.stringify(totals), `${tag} Score Attack: it settles on all three rounds (${JSON.stringify(results)}, ${totals})`);
    out["score attack"] = [asyncRows(roomId, hal), asyncRows(roomId, ida), totals];
  }

  live();
  {
    const ev = next("arena");
    at(ev["startsAt"] - 2 * HOUR);
    const [jo, kay] = [who("Jo"), who("Kay")];
    // An Arena needs four entries to run: the other two never press Ready.
    for (const p of [jo, kay, who("Lee"), who("Mia")]) await enter(p, ev["id"], "free");
    at(ev["startsAt"] + 5 * S);
    await tick();
    await cups.arenaReady(client, jo.id, ev["id"], Date.now(), ON);
    q(`UPDATE tournament_arena_queue SET joined_at = '${new Date().toISOString()}'`);
    let got = (await cups.arenaReady(client, kay.id, ev["id"], Date.now(), ON)) as Any;
    for (let i = 0; i < 6 && got["state"] !== "duel"; i++) {
      skip(6 * S);
      got = (await cups.arenaPoll(client, kay.id, ev["id"], Date.now(), ON)) as Any;
    }
    if (check(got["state"] === "duel", `${tag} Arena: paired (${got["state"]})`)) {
      const room = q(`SELECT duel_id FROM tournament_arena_duels WHERE id = '${got["duel"]["duelId"]}'`);
      swapDuel(room);
      await playRoom(room, [jo, kay], `${tag} Arena`, leave);
      for (const p of [jo, kay]) await cups.arenaPoll(client, p.id, ev["id"], Date.now(), ON);
      const row = json(`SELECT row_to_json(x) FROM tournament_arena_duels x WHERE duel_id = '${room}'`) as Any;
      const games = (row["games"] as Any[]).map((g) => [g["a"], g["b"]]);
      check(row["status"] === "settled" && games.length === 3 && games[1]!.every((n: number) => n === deal.want[1]) && games[2]!.every((n: number) => n === deal.want[2]), `${tag} Arena: the duel settles on all three games (${row["status"]}, ${JSON.stringify(games)})`);
      out["arena"] = [duelRows(room, `${tag} Arena`), games, row["winner"]];
    }
  }

  live();
  {
    const ev = next("category_cup");
    at(ev["startsAt"] - 2 * HOUR);
    const field = Array.from({ length: 16 }, (_, i) => who(`Cup${String.fromCharCode(97 + i)}`));
    for (const p of field) await enter(p, ev["id"], "coins");
    at(ev["startsAt"] + 2 * S);
    let match: Any | null = null;
    for (let i = 0; i < 12 && !match; i++) {
      await tick();
      match = json(`SELECT row_to_json(m) FROM tournament_matches m WHERE event_id = '${ev["id"]}' AND status = 'playing' AND duel_id IS NOT NULL ORDER BY round, slot LIMIT 1`) as Any | null;
      if (!match) skip(2 * MIN);
    }
    if (check(match !== null, `${tag} cup: a match is dealt`)) {
      const pair = [match!["player_a"], match!["player_b"]].map((u) => field.find((p) => p.id === u)!);
      const room = match!["duel_id"] as string;
      swapDuel(room);
      await playRoom(room, pair, `${tag} cup`, leave);
      await tick();
      const row = json(`SELECT row_to_json(m) FROM tournament_matches m WHERE id = '${match!["id"]}'`) as Any;
      const rows = duelRows(room, `${tag} cup`);
      const sum = (slot: number) => rows.filter((r) => r.slot === slot).reduce((n, r) => n + r.score, 0);
      check(row["status"] === "settled" && row["total_a"] === sum(1) && row["total_b"] === sum(2), `${tag} cup: the match settles on all three games (${row["status"]}, ${row["total_a"]}-${row["total_b"]})`);
      out["cup"] = rows;
    }
  }
  return out;
}

try {
  const control = await playThrough("on", Date.parse("2026-12-26T09:00:00Z"), () => {});
  // The control's players and events stay on this database; the second run takes the weeks after them.
  const gone = await playThrough("off", Date.parse("2027-03-26T09:00:00Z"), retire);
  check(Object.keys(gone).length === 8, `eight kinds of play compared (${Object.keys(gone).join(", ")})`);
  for (const key of Object.keys(control)) check(JSON.stringify(gone[key]) === JSON.stringify(control[key]), `${key}: retired part way, the stored rounds are the same as if it never had been`);
  // And nothing new can be started with it.
  retire();
  const rooms = q(`SELECT id FROM duels WHERE status = 'finished' ORDER BY created_at DESC LIMIT 1`);
  const host = q(`SELECT user_id FROM duel_players WHERE duel_id = '${rooms}' ORDER BY player_slot LIMIT 1`);
  const again = await createChallengeFromRoom(client, host, rooms, Date.now());
  check(again.ok === false, `a new challenge can't be made from a room that held it (${again.ok ? "made" : again.message})`);
} catch (err) {
  check(false, `threw ${err instanceof Error ? (err.stack ?? err.message).split("\n").slice(0, 6).join(" | ") : String(err)}`);
} finally {
  await stage.stop();
}
finish();
