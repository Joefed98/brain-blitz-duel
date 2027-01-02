/**
 * retired-mid-play-check (31 Dec 2026, Joe): what was dealt before the ten games of 31 Dec 2026 retired plays on. An eleven-round
 * room and two friend challenges holding all ten (each part played by one player, not opened yet by another), each game
 * sent as a one-game challenge, the day's Daily, replays of a past Daily from the archive (one started, one not), a Score Attack, an Arena duel, a cup match and a ranked match are dealt with the
 * games live and started; all ten are then retired (RETIRED_TYPES, the one switch) and each is played to its end through the
 * app's own server functions on a local PostgreSQL with every migration. The rounds are the stored runs of
 * scripts/fixtures/replay-runs.json, so each score is known. The same plays with the games never retired must store the same
 * rounds, scores, details, standings and ratings.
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
const GAMES = ["rummy", "touchdown", "swallow", "bintoss", "freekick", "homerun", "alleyroll", "stampede", "bringdown", "reactor"] as const;
/** Which of them were practice only until then (a friend could still be sent one). */
const WERE_PRACTICE_ONLY = ["swallow", "alleyroll", "stampede", "bringdown"] as const;
const stage = await startStage(NAME);
const { q, player } = stage;
const plusFns = await import("../src/lib/plus/plus.functions");
const asyncFns = await import("../src/lib/duel/asyncRoom.functions");
const dailyFns = await import("../src/lib/duel/daily.functions");
const challengeFns = await import("../src/lib/duel/challenge.functions");
const duelFns = await import("../src/lib/duel/duel.functions");
const cupFns = await import("../src/lib/tournaments/tournaments.functions");
const cups = await import("../src/lib/tournaments/tournaments.server");
const { scheduleBetween } = await import("../src/lib/tournaments/rules");
const { createChallengeFromRoom } = await import("../src/lib/duel/challenge.server");
const { createDealtMatchRoom, createLiveMatch, settleMatch } = await import("../src/lib/rated/rated.server");
const { adminDb } = await import("../src/lib/data/db.server");
const { PRACTICE_ONLY_TYPES, RETIRED_TYPES, isDealt, isPlayable, puzzleTimeLimitMs } = await import("../src/lib/duel/catalogue");
const { dealRounds, generatePuzzle } = await import("../src/lib/duel/generate.server");
const { gradeSubmission } = await import("../src/lib/duel/grade");
const { withSeededRandom } = await import("../src/lib/duel/random");
const { playRummyKit } = await import("./rummy-kits");
const { mergePuzzle, splitPuzzle } = await import("../src/lib/duel/secrets");
const { perfectAnswer } = await import("./daily-tournaments-play-answers");

const json = (sql: string) => JSON.parse(q(sql) || "null") as any; // eslint-disable-line @typescript-eslint/no-explicit-any
const lit = (x: unknown) => `'${JSON.stringify(x).replaceAll("'", "''")}'::jsonb`;
const live = () => {
  for (const g of GAMES) RETIRED_TYPES.delete(g);
  for (const g of WERE_PRACTICE_ONLY) PRACTICE_ONLY_TYPES.add(g);
};
const retire = () => {
  for (const g of GAMES) RETIRED_TYPES.add(g);
  for (const g of WERE_PRACTICE_ONLY) PRACTICE_ONLY_TYPES.delete(g);
};

/* ------------------------------------------------------------------ the rounds: Sudoku, then the stored runs */

type Run = { type: string; puzzle: PuzzleData; answer: string; score: number };
const runs = (JSON.parse(readFileSync("scripts/fixtures/replay-runs.json", "utf8")) as { runs: Run[] }).runs;
check(GAMES.every((g) => RETIRED_TYPES.has(g) && !isPlayable(g) && !isDealt(g)), "all ten are retired");
/** A game's newest stored run the server doesn't flag (the oldest scripted ones carry no phone's checkpoint). */
const clean = (g: string): Run => runs.filter((r) => r.type === g && gradeSubmission(r.puzzle, r.answer, 2 * S).extra?.["flagged"] !== true).at(-1)!;
// Each game's newest clean run, and its lowest-scoring one (often an older stamp), so the scores differ.
const newest = GAMES.map(clean);
const lowest = GAMES.map((g) => runs.filter((r) => r.type === g).reduce((a, r) => (r.score < a.score ? r : a)));
check([...newest, ...lowest].every((r) => r && r.score > 0), `two sets of stored runs (${newest.map((r) => r.score)}; ${lowest.map((r) => r.score)})`);
/** The rounds, their answers and the retired games' known scores (null: Sudoku's own). */
interface Deal { rounds: PuzzleData[]; answers: string[]; want: (number | null)[] }
const sudoku = dealRounds(["sudoku"] as never, { seed: 7, unblockRow: null })[0]!;
const dealt = (list: readonly { puzzle: PuzzleData; answer: string; score: number }[]): Deal => ({
  rounds: [sudoku, ...list.map((r) => r.puzzle)],
  answers: [perfectAnswer(sudoku) ?? "", ...list.map((r) => r.answer)],
  want: [null, ...list.map((r) => r.score)],
});
const NEWEST = dealt(newest);
/** A challenge holds at most ten rounds, so its ten games go in two. */
const LOWEST = [dealt(lowest.slice(0, 5)), dealt(lowest.slice(5))];
// The oldest scripted runs carry no phone's checkpoint, so their grade is flagged (on main too) and a tournament or a ranked
// match gives a flagged run nothing. Theirs are each game's newest run that isn't, and a fresh Rummy Rush round, part done.
const fresh = withSeededRandom(31, () => generatePuzzle("rummy")) as PuzzleData;
const kit = playRummyKit("average", (fresh as Any)["seed"], null, 31, (fresh as Any)["rummyRev"]);
const kitGrade = gradeSubmission(fresh, kit.answer, 2 * S);
check(kitGrade.score > 0 && kitGrade.score < 200 && kitGrade.extra?.["flagged"] !== true, `a fresh rummyRev ${(fresh as Any)["rummyRev"]} round, part done and not flagged (${kitGrade.score})`);
const DAILY = dealt([clean("touchdown"), lowest[GAMES.indexOf("reactor")]!]);
const SCORE_ATTACK = dealt([clean("bintoss"), clean("homerun")]);
const ARENA = dealt([clean("freekick"), { puzzle: fresh, answer: kit.answer, score: kitGrade.score }]);
const CUP = dealt([clean("reactor"), clean("touchdown")]);
const RANKED = dealt([clean("bintoss"), clean("freekick")]);
let deal = NEWEST;
const halves = (which: "pub" | "priv") => lit(deal.rounds.map((p) => splitPuzzle(p)[which]));
const types = () => lit(deal.rounds.map((p) => p.type));

/** A stored room given these rounds before anyone has seen it, on the throwaway database. */
const swapAsync = (id: string) => {
  q(`UPDATE async_rooms SET puzzles_public = ${halves("pub")}, round_order = ${types()}, round_count = ${deal.rounds.length} WHERE id = '${id}'`);
  q(`UPDATE async_room_secrets SET puzzles_private = ${halves("priv")} WHERE room_id = '${id}'`);
};
const swapDuel = (id: string) => {
  q(`UPDATE duel_secrets SET puzzles_public = ${halves("pub")}, puzzles_private = ${halves("priv")} WHERE duel_id = '${id}'`);
  q(`UPDATE duels SET round_order = ${types()}, round_count = ${deal.rounds.length} WHERE id = '${id}'`);
};
const dealOf = (table: string, id: string) => q(`SELECT md5(puzzles_public::text) FROM ${table} WHERE ${table === "async_rooms" ? "id" : "duel_id"} = '${id}'`);

/** Rounds 2 to the last. */
const rest = () => deal.rounds.slice(1).map((_, i) => i + 2);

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

/** Plays a live room to its end, both players sending the same answers (`loser` leaves round 1 wrong); `midway` runs once, as round 2 is on screen. */
async function playRoom(room: string, players: readonly Player[], label: string, midway: () => void, loser?: Player): Promise<void> {
  const done = new Set<number>();
  /** Time passing; in a ranked match both phones beat every few seconds, as they do, or the match reads as abandoned. */
  const pass = async (ms: number) => {
    if (!loser) return skip(ms);
    for (let left = ms; left > 0; left -= 5 * S) {
      skip(Math.min(left, 5 * S));
      for (const p of players) await p.call(duelFns.heartbeatFn, { roomId: room });
    }
  };
  const phase = () => q(`SELECT status || ',' || phase || ',' || current_round FROM duels WHERE id = '${room}'`).split(",");
  for (let step = 0; step < 30 * deal.rounds.length; step++) {
    const [status, name, at] = phase();
    const round = Number(at);
    if (status !== "in_progress") return;
    for (const p of players) await p.call(duelFns.heartbeatFn, { roomId: room });
    if (name === "intro") for (const p of players) await p.call(duelFns.readyUpFn, { roomId: room, roundNumber: round });
    if (name === "puzzle" && !done.has(round)) {
      done.add(round);
      if (round === 2) midway();
      await pass(puzzleTimeLimitMs(deal.rounds[round - 1]!) - 3 * S);
      for (const p of players) {
        const sent = await p.call(duelFns.submitAnswerFn, { roomId: room, roundNumber: round, answer: p === loser && round === 1 ? "" : deal.answers[round - 1]!, msRemaining: 2 * S });
        check(sent.ok === true, `${label}: ${p.name}'s round ${round} is taken (${sent.message ?? "yes"})`);
      }
      continue;
    }
    await pass(10 * S);
    const before = phase().join();
    await players[0]!.call(duelFns.advancePhaseFn, { roomId: room });
    if (phase().join() === before) await pass(loser ? 5 * S : 60 * S);
  }
  check(false, `${label}: the room never ended (${phase()})`);
}
const duelRows = (room: string, label: string) => {
  const rows = tidy(json(`SELECT json_agg(r ORDER BY round_number, player_slot) FROM round_results r WHERE duel_id = '${room}'`));
  check(rows.length === 2 * deal.rounds.length && rows.every((r) => deal.want[r.round - 1] === null || r.score === deal.want[r.round - 1]), `${label}: all ${deal.rounds.length} rounds are stored for both, the retired games at ${deal.want.slice(1).join(", ")} (${rows.map((r) => r.score)})`);
  return rows;
};

/* ------------------------------------------------------------------ every kind of play, once with `leave` */

const ON = { forEveryone: true, kinds: { arena: true, score_attack: true, category_cup: true, championship: true } } as never;
const client = await adminDb();

/** Plays everything from its deal; `leave` is called where the game goes (nothing at all in the control). */
async function playThrough(tag: string, base: number, leave: () => void): Promise<Record<string, unknown>> {
  const out: Record<string, unknown> = {};
  const who = (n: string, coins = 400) => player(`${n}_${tag}`, { coins });

  /* a room of all ten, retired while its first one is on screen */
  deal = NEWEST;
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
  for (const [i, half] of LOWEST.entries()) {
    deal = half;
    live();
    at(base + (i ? 8 * DAY + 2 * HOUR : 0) + 2 * HOUR);
    const [cat, dan] = [who(`Cat${i}`), who(`Dan${i}`)];
    const made = await cat.call(challengeFns.createChallengeFn, { categories: ["word", "logic"], rounds: 3, displayName: cat.name });
    check(made.ok === true, `${tag} challenge: made (${made.message ?? made.code})`);
    swapAsync(made.roomId);
    const dealt = dealOf("async_rooms", made.roomId);
    await playAsync(cat, made.roomId, 1, `${tag} challenge, part played`);
    // Round 2 is started and on screen when the games go.
    const open = await cat.call(asyncFns.asyncRoundStartFn, { roomId: made.roomId, roundNumber: 2 });
    check(open.ok === true, `${tag} challenge: round 2 on screen`);
    leave();
    const mid = await cat.call(challengeFns.challengeInfoFn, { code: made.code });
    check(mid.state === "continue", `${tag} challenge: its link says Continue to who is part way through (${mid.state})`);
    for (const r of rest()) await playAsync(cat, made.roomId, r, `${tag} challenge, part played`);
    skip(DAY);
    const link = await dan.call(challengeFns.challengeInfoFn, { code: made.code });
    check(link.state === "play", `${tag} challenge: a friend can still open it (${link.state})`);
    const started = await dan.call(challengeFns.startChallengeFn, { code: made.code, displayName: dan.name });
    check(started.ok === true && started.roomId === made.roomId, `${tag} challenge: and start it (${started.message ?? "yes"})`);
    for (const r of [1, ...rest()]) await playAsync(dan, made.roomId, r, `${tag} challenge, opened after`);
    const final = await dan.call(challengeFns.challengeFinalFn, { roomId: made.roomId });
    const board = final.ok ? (JSON.parse(final.json) as Any) : null;
    check(board !== null && !board["closed"], `${tag} challenge: the final board opens, not as closed (${final.message ?? "yes"})`);
    check(dealOf("async_rooms", made.roomId) === dealt, `${tag} challenge: its deal is untouched`);
    out[`challenge ${i + 1}`] = [asyncRows(made.roomId, cat), asyncRows(made.roomId, dan)];
    skip(7 * DAY);
    const over = await who(`Late${i}`).call(challengeFns.challengeInfoFn, { code: made.code });
    check(over.state === "closed", `${tag} challenge: it still ends with its week (${over.state})`);
  }

  /* each of the ten sent on its own from a room's round, opened after it retired */
  deal = NEWEST;
  live();
  at(base + 20 * DAY);
  {
    const [eve, fin] = [who("Eve"), who("Fin")];
    const room = await createDealtMatchRoom(client, { format: "bo3", choice: "mixed", userIds: [eve.id, who("Gil").id], displayNames: [eve.name, "Gil"] }, Date.now());
    swapDuel(room.id);
    await playRoom(room.id, [eve], `${tag} one game's room`, () => {});
    const sentOn: { round: number; code: string }[] = [];
    for (const round of rest()) {
      const one = await eve.call(challengeFns.challengeFromResultFn, { kind: "room", ref: `${room.id}:0:${round}`, displayName: eve.name });
      if (check(one.ok === true, `${tag} one game, ${GAMES[round - 2]}: sent (${one.message ?? one.code})`)) sentOn.push({ round, code: one.code });
      q(`DELETE FROM rate_limit_hits`); // ten in a row: this limit runs on the database's own clock
      if (round === 7) skip(DAY); // and only ten a day
    }
    leave();
    const stored: unknown[] = [];
    for (const { round, code } of sentOn) {
      const [name, want] = [GAMES[round - 2], deal.want[round - 1]];
      const info = await fin.call(challengeFns.oneGameInfoFn, { code });
      check(info.found === true && info.state === "play" && info.score === want, `${tag} one game, ${name}: its link still plays, against ${want} (${info.state}, ${info.score})`);
      const s = await fin.call(challengeFns.startChallengeFn, { code, displayName: fin.name });
      const started = await fin.call(asyncFns.asyncRoundStartFn, { roomId: s.roomId, roundNumber: 1 });
      skip(puzzleTimeLimitMs(deal.rounds[round - 1]!) - 3 * S);
      const sent = await fin.call(asyncFns.asyncSubmitFn, { roomId: s.roomId, roundNumber: 1, answer: deal.answers[round - 1]!, msRemaining: 2 * S });
      check(started.ok === true && sent.score === want, `${tag} one game, ${name}: it scores ${want} (${sent.message ?? sent.score})`);
      stored.push(asyncRows(s.roomId, fin));
      skip(MIN);
    }
    check(stored.length === GAMES.length, `${tag} one game: all ten played (${stored.length})`);
    out["one game"] = stored;
  }

  /* the day's Arcade Daily */
  deal = DAILY;
  live();
  at(base + 24 * DAY);
  {
    const gus = who("Gus");
    const start = await gus.call(dailyFns.dailyStartFn, { kind: "arcade", displayName: gus.name });
    check(start.ok === true, `${tag} Daily: starts (${start.message ?? "yes"})`);
    swapAsync(start.roomId);
    await playAsync(gus, start.roomId, 1, `${tag} Daily`);
    leave();
    for (const r of [2, 3]) await playAsync(gus, start.roomId, r, `${tag} Daily`);
    out["daily"] = asyncRows(start.roomId, gus);

    // The same day from the archive, days later: one member's replay is part played when the games retire, one opens it after.
    const day = q(`SELECT day FROM async_rooms WHERE id = '${start.roomId}'`);
    live();
    skip(2 * DAY);
    const [pia, ivy] = [who("Pia"), who("Ivy")];
    for (const p of [pia, ivy]) check((await p.call(plusFns.plusTestPurchaseFn, { plan: "monthly" })).ok === true, `${tag} archive: ${p.name} is a member`);
    const replay = async (p: Player) => p.call(plusFns.dailyArchiveStartFn, { kind: "arcade", day });
    const first = await replay(pia);
    check(first.ok === true, `${tag} archive: a replay starts (${first.message ?? "yes"})`);
    await playAsync(pia, first.roomId, 1, `${tag} archive, started before`);
    leave();
    for (const p of [pia, ivy]) {
      const list = await p.call(plusFns.dailyArchiveFn, {});
      check(list.ok === true && list.days.some((d: Any) => d.day === day && d.kind === "arcade" && d.available), `${tag} archive: ${p.name} still sees the day`);
    }
    const back = await replay(pia);
    check(back.ok === true && back.roomId === first.roomId, `${tag} archive: the started replay opens again (${back.message ?? "yes"})`);
    for (const r of [2, 3]) await playAsync(pia, first.roomId, r, `${tag} archive, started before`);
    const after = await replay(ivy);
    check(after.ok === true, `${tag} archive: a replay starts after the games retired (${after.message ?? "yes"})`);
    for (const r of [1, 2, 3]) await playAsync(ivy, after.roomId, r, `${tag} archive, started after`);
    out["archive"] = [asyncRows(first.roomId, pia), asyncRows(after.roomId, ivy)];
  }

  /* the tournaments, on the schedule's own next events */
  const events = scheduleBetween(base + 25 * DAY, base + 85 * DAY, ON) as Any[];
  /** The next event of a kind after everything played so far (the clock never goes back over a finished one). */
  const next = (kind: string): Any => events.find((e) => e["kind"] === kind && e["startsAt"] > Date.now() + DAY)!;
  const tick = () => cups.runTournamentTick(client, Date.now(), ON);
  const enter = async (p: Player, id: string, entry: string) => {
    const e = (await cups.enterEvent(client, p.id, { eventId: id, entry }, Date.now(), ON)) as Any;
    check(e["ok"] === true, `${tag}: ${p.name} enters ${id.split(":")[0]} (${e["message"] ?? "in"})`);
  };

  deal = SCORE_ATTACK;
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

  deal = ARENA;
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

  deal = CUP;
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

  /* a ranked match (best of 3), retired while its second game is on screen: it is still rated */
  deal = RANKED;
  live();
  skip(DAY);
  {
    const [ned, oz] = [who("Ned"), who("Oz")];
    const matchId = crypto.randomUUID();
    const entry = (p: Player) => ({ userId: p.id, format: "bo3" as const, choice: "mixed" as const, rating: 1000, joinedAtMs: Date.now(), placement: false });
    await createLiveMatch(client, { matchId, format: "bo3", choice: "mixed", players: [entry(ned), entry(oz)], rematchOf: null }, Date.now());
    const room = q(`SELECT duel_id FROM mm_matches WHERE id = '${matchId}'`);
    swapDuel(room);
    // The seats are stamped by the database's own clock: put them on the check's.
    q(`UPDATE duel_players SET joined_at = '${new Date().toISOString()}', last_seen_at = '${new Date().toISOString()}' WHERE duel_id = '${room}'`);
    await playRoom(room, [ned, oz], `${tag} ranked`, leave, oz);
    const settled = (await settleMatch(client, matchId, Date.now())) as Any;
    const ratings = settled["result"]?.["ratings"] as Any | undefined;
    check(settled["state"] === "settled" && settled["result"]["winner"] === "a", `${tag} ranked: it settles for the player ahead (${settled["state"]}, ${settled["result"]?.["winner"]})`);
    check(ratings?.["ok"] === true && ratings["status"] === "recorded", `${tag} ranked: and it is rated (${ratings?.["ok"] ? ratings["status"] : ratings?.["reason"]})`);
    const moved = ((ratings?.["players"] ?? []) as Any[]).map((p) => JSON.stringify(p, (k, v) => (/id$/i.test(k) || /at(Ms)?$/i.test(k) || /day|date/i.test(k) ? undefined : v)));
    out["ranked"] = [tidy(json(`SELECT json_agg(r ORDER BY round_number, player_slot) FROM round_results r WHERE duel_id = '${room}'`)), moved];
  }
  return out;
}

try {
  const control = await playThrough("on", Date.parse("2026-12-26T09:00:00Z"), () => {});
  // The control's players and events stay on this database; the second run takes the weeks after them.
  const gone = await playThrough("off", Date.parse("2027-03-26T09:00:00Z"), retire);
  check(Object.keys(gone).length === 11, `eleven stories of play compared (${Object.keys(gone).join(", ")})`);
  for (const key of Object.keys(control)) check(JSON.stringify(gone[key]) === JSON.stringify(control[key]), `${key}: retired part way, the stored rounds are the same as if it never had been`);
  // And nothing new can be started with one.
  retire();
  const rooms = q(`SELECT id FROM duels WHERE status = 'finished' AND round_count = ${NEWEST.rounds.length} ORDER BY created_at DESC LIMIT 1`);
  const host = q(`SELECT user_id FROM duel_players WHERE duel_id = '${rooms}' ORDER BY player_slot LIMIT 1`);
  const again = await createChallengeFromRoom(client, host, rooms, Date.now());
  check(again.ok === false, `a new challenge can't be made from a room that held them (${again.ok ? "made" : again.message})`);
} catch (err) {
  check(false, `threw ${err instanceof Error ? (err.stack ?? err.message).split("\n").slice(0, 6).join(" | ") : String(err)}`);
} finally {
  await stage.stop();
}
finish();
