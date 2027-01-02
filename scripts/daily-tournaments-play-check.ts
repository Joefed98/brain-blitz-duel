/**
 * daily-tournaments-play-check (Dec 2026; docs/audit-dec24/daily-tournaments.md): scripted players play the Daily, friend
 * challenges and the tournaments from start to final standings, through the app's own server functions on a local
 * PostgreSQL 16 with every migration, on a clock that can be moved (scripts/daily-tournaments-play-lib.ts).
 *
 *   bun scripts/daily-tournaments-play-check.ts [--part=<k>/4 | --part=daily|challenge|score-attack|arena|cup|championship]
 */
import { postgresBin } from "./server-fn-harness";
import { answerFor, at, installClock, skip, startStage, type Player, type Stage } from "./daily-tournaments-play-lib";
import type { PuzzleData } from "../src/lib/duel/types";

const NAME = "daily-tournaments-play-check";
const PART = process.argv.find((a) => a.startsWith("--part="))?.slice(7) ?? "";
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
/** `--part=k/4` plays the sections of part k (about 35 s each); anything not listed is in part 1. */
const SHARED: Record<string, number> = { "daily: whole": 1, challenge: 2, "score-attack": 2, arena: 2, "daily: retired": 3, "daily: across": 3, "daily: live": 3, cup: 3, championship: 4 };
const [K, N] = /^\d+\/\d+$/.test(PART) ? PART.split("/").map(Number) : [0, 0];
if (N && (N !== 4 || K! < 1 || K! > 4)) throw new Error(`${NAME}: parts are 1/4 to 4/4`);
const partOf = (name: string): number => Object.entries(SHARED).find(([start]) => name.startsWith(start))?.[1] ?? 1;
async function section(name: string, body: () => Promise<void>): Promise<void> {
  if (K ? partOf(name) !== K : PART && !name.startsWith(PART)) return;
  try {
    await body();
  } catch (err) {
    check(false, `${name}: threw ${err instanceof Error ? (err.stack ?? err.message).split("\n").slice(0, 5).join(" | ") : String(err)}`);
  }
}
function finish(): never {
  say(`${NAME}: ${passes} passed, ${failures.length} failed`);
  say(failures.length ? "FAIL" : "PASS");
  process.exit(failures.length ? 1 : 0);
}
if (!postgresBin()) {
  if (process.env["CI"]) check(false, "no PostgreSQL binaries on the CI runner");
  else say(`  NOTE no PostgreSQL binaries found: not run (CI runs it)`);
  finish();
}
console.log = console.warn = console.error = () => {};
installClock();

type Any = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
const S = 1000, MIN = 60_000, HOUR = 60 * MIN, DAY = 24 * HOUR;
const stage: Stage = await startStage(NAME);
const { q, player } = stage;
const asyncFns = await import("../src/lib/duel/asyncRoom.functions");
const dailyFns = await import("../src/lib/duel/daily.functions");
const challengeFns = await import("../src/lib/duel/challenge.functions");
const duelFns = await import("../src/lib/duel/duel.functions");
const cupFns = await import("../src/lib/tournaments/tournaments.functions");
const passFns = await import("../src/lib/pass/pass.functions");
const badgeFns = await import("../src/lib/badges/badges.functions");
const { ukDayKey, ukDayWindow } = await import("../src/lib/duel/daily");
const { isDealt, isPlayable, PUZZLE_TYPES, puzzleTimeLimitMs } = await import("../src/lib/duel/catalogue");
const { puzzleDef } = await import("../src/lib/duel/registry");
const { gradeSubmission } = await import("../src/lib/duel/grade");
const { perfectAnswer } = await import("./daily-tournaments-play-answers");
const { mergePuzzle } = await import("../src/lib/duel/secrets");
// The testers' season, open for every day played here, so Joules are earned as they will be.
stage.q(`UPDATE pass_seasons SET starts_at = '2026-12-01', ends_at = '2036-06-01' WHERE id = 'test'`);
/**
 * The tournaments' days (2 Jan 2027). The database reads its own, real clock when it takes an entry (tournament_enter_before,
 * 26 Dec 2026) and refuses a day that has passed. The December 2026 days these sections used ran out, and the January ones
 * were about to. The same kinds of day, as far apart as they were, at the start of 2036: a Word day, two lunchtime Arenas,
 * an arcade day, a cup and a final. (As far apart: a tick calls off the Arenas of the days just before it.)
 */
const CUP_DAYS = { word: "2036-01-01", arena: "2035-12-31", leave: "2036-01-07", arcadeFrom: Date.UTC(2036, 0, 12), month: "2036-01-01T12:00:00Z" };

const num = (sql: string) => Number(q(sql));
const json = (sql: string) => JSON.parse(q(sql) || "null") as any; // eslint-disable-line @typescript-eslint/no-explicit-any
const whole = async (roomId: string, round: number): Promise<PuzzleData> => {
  const row = json(`SELECT json_build_object('pub', r.puzzles_public->${round - 1}, 'priv', s.puzzles_private->${round - 1}) FROM async_rooms r JOIN async_room_secrets s ON s.room_id = r.id WHERE r.id = '${roomId}'`);
  return mergePuzzle(row.pub, row.priv) as PuzzleData;
};
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

type Play = "good" | "none" | "late";
/** One async round as a phone plays it: start, answer after `usedMs`, the score it is shown on the reveal. */
async function playRound(p: Player, roomId: string, round: number, how: Play, usedMs: number, pick = 0): Promise<{ dealt: Any | null; score: number | null; message?: string }> {
  const started = await p.call(asyncFns.asyncRoundStartFn, { roomId, roundNumber: round });
  if (!started.ok) return { dealt: null, score: null, message: started.message };
  const puzzle = await whole(roomId, round);
  const limit = puzzleTimeLimitMs(puzzle);
  skip(Math.min(usedMs, limit - 1500));
  const answer = how === "good" ? await answerFor(puzzle, pick) : "";
  const sent = await p.call(asyncFns.asyncSubmitFn, { roomId, roundNumber: round, answer, msRemaining: Math.max(0, limit - Math.min(usedMs, limit - 1500)) });
  if (!sent.ok) return { dealt: started.puzzle, score: null, message: sent.message };
  const again = await p.call(asyncFns.asyncSubmitFn, { roomId, roundNumber: round, answer: await answerFor(puzzle, pick + 1), msRemaining: 0 });
  check(again.ok === true && again.alreadySubmitted === true, `${p.name} round ${round} (${puzzle.type}): a second answer changes nothing`);
  const reveal = await p.call(asyncFns.asyncRevealFn, { roomId, roundNumber: round });
  const shown = reveal.ok ? (JSON.parse(reveal.json) as Any) : null;
  const stored = json(`SELECT row_to_json(x) FROM async_results x JOIN async_attempts a ON a.id = x.attempt_id WHERE a.room_id = '${roomId}' AND a.user_id = '${p.id}' AND x.round_number = ${round}`);
  check(shown?.["result"]?.score === stored.score && sent.score === stored.score, `${p.name} round ${round} (${puzzle.type}): the score shown is the stored one (${shown?.["result"]?.score}, ${stored.score})`);
  return { dealt: started.puzzle, score: stored.score };
}
const attemptRow = (roomId: string, p: Player) => json(`SELECT row_to_json(a) FROM async_attempts a WHERE room_id = '${roomId}' AND user_id = '${p.id}'`);
const joules = (p: Player) => num(`SELECT coalesce(sum(amount), 0) FROM pass_joules WHERE user_id = '${p.id}'`);

/* ================================================================== the Daily */

await section("daily: retired games", async () => {
  const { dailyRoundOrder } = await import("../src/lib/duel/daily.server");
  const seen = { puzzle: new Set<string>(), arcade: new Set<string>() };
  let bad = 0;
  for (const kind of ["puzzle", "arcade"] as const) {
    let last: string[] = [];
    for (let i = 0; i < 4000; i++) {
      const order = dailyRoundOrder(kind, (i * 7919 + 17) & 0x7fffffff, last.length ? [last] : []);
      for (const t of order) {
        seen[kind].add(t);
        if (!isPlayable(t)) bad++;
      }
      last = order;
    }
  }
  const live = PUZZLE_TYPES.filter((t: string) => isDealt(t as never)).length;
  check(bad === 0, `4,000 days of each Daily: no retired game (${bad})`);
  check(seen.puzzle.size + seen.arcade.size === live, `every dealt game can come up (${seen.puzzle.size} puzzles and ${seen.arcade.size} arcade of ${live})`);
});

const DAYS = ["2026-12-24", "2026-12-25", "2026-12-27", "2027-03-28"];
await section("daily: whole days", async () => {
  const ann = player("Ann_A"), bob = player("Bob_B"), gus = player("Gus", { guest: true });
  for (const [i, day] of DAYS.entries()) {
    const { opensAt } = ukDayWindow(day);
    for (const kind of ["puzzle", "arcade"] as const) {
      at(opensAt + 9 * HOUR + (kind === "arcade" ? HOUR : 0));
      const starts = [];
      for (const p of [ann, bob, gus]) starts.push(await p.call(dailyFns.dailyStartFn, { kind, displayName: p.name }));
      if (!check(starts.every((s) => s.ok && s.roomId === starts[0].roomId), `${day} ${kind}: everyone gets the same Daily`)) continue;
      const roomId = starts[0].roomId as string;
      const order = json(`SELECT round_order FROM async_rooms WHERE id = '${roomId}'`) as string[];
      check(order.every((t) => isPlayable(t)), `${day} ${kind}: every game is live (${order.join(", ")})`);
      const totals = new Map<Player, number>();
      const dealt: Any[][] = [[], [], []];
      for (const [k, p] of [ann, bob, gus].entries())
        for (let r = 1; r <= order.length; r++) {
          const out = await playRound(p, roomId, r, k === 1 && r === 2 ? "none" : "good", 9 * S + k * 700, k);
          if (!check(out.score !== null, `${day} ${kind} round ${r}: ${p.name} plays (${out.message ?? "ok"})`)) continue;
          dealt[k]!.push(out.dealt!);
          totals.set(p, (totals.get(p) ?? 0) + out.score!);
        }
      check(same(dealt[0], dealt[1]) && same(dealt[0], dealt[2]), `${day} ${kind}: the same deal on all three phones, round for round`);
      for (const p of [ann, bob, gus]) {
        const status = await p.call(dailyFns.dailyStatusFn, {});
        const view = await p.call(asyncFns.asyncAttemptFn, { roomId });
        check(status[kind].state === "done" && status[kind].total === totals.get(p) && view.view.total === totals.get(p) && view.view.finished, `${day} ${kind}: ${p.name}'s card and results say the stored total (${status[kind].total}, ${view.view.total}, ${totals.get(p)})`);
        const again = await p.call(dailyFns.dailyStartFn, { kind, displayName: p.name });
        check(again.ok && again.created === false && again.roomId === roomId, `${day} ${kind}: ${p.name} has one go`);
      }
      const ranks = [];
      for (const p of [ann, bob, gus]) ranks.push((await p.call(dailyFns.dailyBoardFn, { kind, day: "today" })).me);
      check(ranks.every((m, k) => m.total === totals.get([ann, bob, gus][k]!)), `${day} ${kind}: each own board line has the stored total`);
    }
    // The streak: one a day however often it is read, and whichever Daily was played.
    const rec = await ann.call(badgeFns.getMyDailyRecord, {});
    const want = i === 1 ? 2 : 1; // 24, 25 Dec; then 27 Dec after a missed day; then March
    check(rec.streak === want && rec.playedToday === true, `${day}: the streak is ${want} (${rec.streak})`);
    const best = json(`SELECT json_object_agg(kind, m) FROM (SELECT r.kind, max(a.total_score) m FROM async_attempts a JOIN async_rooms r ON r.id = a.room_id WHERE a.user_id = '${ann.id}' GROUP BY 1) x`);
    check(rec.best.puzzle === best.daily_puzzle && rec.best.arcade === best.daily_arcade, `${day}: the bests are the stored ones (${JSON.stringify(rec.best)})`);
  }
  // Joules and badges, once however often they are read.
  await ann.call(passFns.getPassFn, {});
  await ann.call(badgeFns.syncMyBadges, {});
  const paid = joules(ann);
  const badges = num(`SELECT count(*) FROM player_badges WHERE user_id = '${ann.id}'`);
  const coins = num(`SELECT coalesce(max(balance), 0) FROM coin_wallets WHERE user_id = '${ann.id}'`);
  await Promise.all([1, 2, 3].map(() => ann.call(passFns.getPassFn, {})));
  await Promise.all([1, 2, 3].map(() => ann.call(badgeFns.syncMyBadges, {})));
  check(joules(ann) === paid && num(`SELECT count(*) FROM player_badges WHERE user_id = '${ann.id}'`) === badges && num(`SELECT coalesce(max(balance), 0) FROM coin_wallets WHERE user_id = '${ann.id}'`) === coins, `asking again pays nothing more (${paid} Joules, ${badges} badges, ${coins} coins)`);
  if (VERBOSE) say(`  NOTE Ann: ${paid} Joules, ${badges} badges; per kind ${q(`SELECT string_agg(kind || ' ' || n || ' x' || c, ', ') FROM (SELECT kind, sum(amount) n, count(*) c FROM pass_joules WHERE user_id = '${ann.id}' GROUP BY 1) x`)}`);
});

await section("daily: across midnight", async () => {
  const [eve, noel, mia] = [player("Eve_E"), player("Noel_N"), player("Mia_M")];
  const { closesAt } = ukDayWindow("2026-12-30");
  const day = "2026-12-30", next = ukDayKey(closesAt + HOUR);
  at(closesAt - 4 * MIN);
  const start = await eve.call(dailyFns.dailyStartFn, { kind: "arcade", displayName: "Eve_E" });
  const roomId = start.roomId as string;
  const one = await playRound(eve, roomId, 1, "good", 8 * S);
  // Noel plays the whole day in time; Mia never comes: neither is touched by Eve's midnight.
  await noel.call(dailyFns.dailyStartFn, { kind: "arcade", displayName: "Noel_N" });
  for (let r = 1; r <= 3; r++) await playRound(noel, roomId, r, "good", 5 * S, 1);
  at(closesAt - 10 * S);
  const two = await eve.call(asyncFns.asyncRoundStartFn, { roomId, roundNumber: 2 });
  check(two.ok === true, "a round can start ten seconds before midnight");
  at(closesAt + 25 * S);
  const answer = await answerFor(await whole(roomId, 2));
  const sent = await eve.call(asyncFns.asyncSubmitFn, { roomId, roundNumber: 2, answer, msRemaining: 20 * S });
  check(sent.ok === true && typeof sent.score === "number", `an answer to it is taken after midnight (${JSON.stringify(sent)})`);
  const three = await eve.call(asyncFns.asyncRoundStartFn, { roomId, roundNumber: 3 });
  check(three.ok === false && /closed/.test(three.message), `the next round can't start (${three.message})`);
  const mineRow = attemptRow(roomId, eve);
  check(mineRow.total_score === one.score! + sent.score && mineRow.finished_at === null, "her total is the two rounds she played");
  const status = await eve.call(dailyFns.dailyStatusFn, {});
  check(status.day === next && status.arcade.state === "play", `the new day is open to her (${status.day}, ${status.arcade.state})`);
  const rec = await eve.call(badgeFns.getMyDailyRecord, {});
  check(rec.streak === 1 && rec.playedToday === false && rec.days.join() === day, `the streak counts the day she started on, not the new one (${rec.streak}, ${rec.days})`);
  const line = (await eve.call(dailyFns.dailyBoardFn, { kind: "arcade", day: "yesterday" })).me;
  check(line?.total === mineRow.total_score, `yesterday's line is her stored total (${line?.total})`);
  // Your results after midnight: the finished Daily names its room, and reading that room starts nothing new.
  at(closesAt - MIN);
  const played = (await noel.call(dailyFns.dailyStatusFn, {})).arcade;
  check(played.state === "done" && played.roomId === roomId, `a finished Daily says which room it was played in (${played.state})`);
  at(closesAt + MIN);
  const reread = await noel.call(asyncFns.asyncAttemptFn, { roomId: played.roomId });
  check(reread.ok === true && reread.view.finished && reread.view.total === played.total, `its results open after midnight on the stored total (${reread.view?.total} of ${played.total})`);
  check(num(`SELECT count(*) FROM async_attempts WHERE user_id = '${noel.id}'`) === 1, "and opening them starts no new Daily");
  const fresh = await eve.call(dailyFns.dailyStartFn, { kind: "arcade", displayName: "Eve_E" });
  check(fresh.ok && fresh.roomId !== roomId && json(`SELECT day::text d FROM (SELECT to_json(day::text) AS day FROM async_rooms WHERE id = '${fresh.roomId}') x`) === next, "Play after midnight deals the new day");
  const games = (id: string) => json(`SELECT round_order FROM async_rooms WHERE id = '${id}'`) as string[];
  check(games(fresh.roomId).every((t) => !games(roomId).includes(t)), `none of yesterday's games again (${games(roomId)} then ${games(fresh.roomId)})`);
  const rec2 = await eve.call(badgeFns.getMyDailyRecord, {});
  check(rec2.streak === 2, `and the streak goes to 2 (${rec2.streak})`);
  void mia;
  // The last round finished after midnight still finishes yesterday's Daily, once.
  at(ukDayWindow(next).closesAt - 3 * MIN);
  const last = await noel.call(dailyFns.dailyStartFn, { kind: "arcade", displayName: "Noel_N" });
  await playRound(noel, last.roomId, 1, "good", 5 * S);
  await playRound(noel, last.roomId, 2, "good", 5 * S);
  at(ukDayWindow(next).closesAt - 5 * S);
  await playRound(noel, last.roomId, 3, "good", 20 * S);
  const doneRow = attemptRow(last.roomId, noel);
  check(!!doneRow.finished_at && Date.now() > ukDayWindow(next).closesAt, "a last round answered after midnight finishes the Daily");
  const rec3 = await noel.call(badgeFns.getMyDailyRecord, {});
  check(rec3.streak === 2 && rec3.totals[next]?.arcade === doneRow.total_score, `his streak and that day's total stand (${rec3.streak}, ${rec3.totals[next]?.arcade})`);
});

/** The games whose board asks the server mid-round: what it answers in a room of the Daily's kind, a challenge and Score Attack. */
await section("daily: live server calls", async () => {
  const { createAsyncRoom, startAttempt } = await import("../src/lib/duel/asyncRoom.server");
  const { dealRounds } = await import("../src/lib/duel/generate.server");
  const { adminDb } = await import("../src/lib/data/db.server");
  const client = await adminDb();
  const p = player("Liv_L");
  at(Date.parse("2026-12-26T12:00:00Z"));
  // The boards that ask as they are played (duel.functions.ts checkMovesFn and practice.functions.ts allow the same ones).
  for (const [i, type] of (["strikeout", "swapword", "wordthief", "codebreaker", "safe"] as const).entries()) {
    const now = Date.now();
    const puzzles = dealRounds([type], { seed: 4242, unblockRow: null });
    const answer = await answerFor(puzzles[0]!);
    const room = await createAsyncRoom(client, { kind: "challenge", key: `challenge:T${i}`, day: null, seed: 4242, puzzles, opensAt: now - 1000, closesAt: now + DAY, createdBy: p.id });
    await startAttempt(client, room, p.id, { name: p.name, colour: null, icon: null }, now);
    await p.call(asyncFns.asyncRoundStartFn, { roomId: room.id, roundNumber: 1 });
    skip(9 * S);
    const live = await p.call(asyncFns.asyncCheckMovesFn, { roomId: room.id, roundNumber: 1, moves: answer });
    check(live !== null, `${type}: the server answers its board mid-round, as in a room`);
  }
});

/* ================================================================== friend challenges */

const podium = (board: Any) => {
  const total = (slot: number) => board["results"].filter((r: Any) => r["player_slot"] === slot).reduce((n: number, r: Any) => n + r["score"], 0);
  return (board["players"] as Any[]).map((x) => ({ name: x["name"] as string, total: total(x["slot"]) }));
};

await section("challenge: sent, opened, played, compared", async () => {
  const [sam, tia, uma] = [player("Sam_S"), player("Tia", { guest: true }), player("Uma_U")];
  at(Date.parse("2026-12-26T18:00:00Z"));
  for (const [n, rounds] of [[1, 3], [2, 6], [3, 10]] as const) {
    const made = await sam.call(challengeFns.createChallengeFn, { categories: n === 1 ? ["word"] : n === 2 ? ["arcade"] : ["word", "number", "speed", "attention", "pattern", "logic", "arcade"], rounds, displayName: "Sam_S" });
    if (!check(made.ok === true, `challenge ${n}: made (${made.message ?? made.code})`)) continue;
    const roomId = made.roomId as string;
    const order = json(`SELECT round_order FROM async_rooms WHERE id = '${roomId}'`) as string[];
    check(order.length === rounds && order.every((t) => isPlayable(t)) && new Set(order).size === rounds, `challenge ${n}: ${rounds} live games, none twice (${order.join(", ")})`);
    const dealt: Any[][] = [[], []];
    let samTotal = 0;
    for (let r = 1; r <= rounds; r++) {
      const out = await playRound(sam, roomId, r, "good", 8 * S);
      dealt[0]!.push(out.dealt!);
      samTotal += out.score ?? 0;
    }
    const mine = await sam.call(challengeFns.challengeFinalFn, { roomId });
    check(mine.ok === true && podium(JSON.parse(mine.json))[0]!.total === samTotal, `challenge ${n}: the sender's own final (${samTotal})`);
    const info = await tia.call(challengeFns.challengeInfoFn, { code: made.code, opened: true });
    check(info.found && info.state === "play" && info.creatorName === "Sam_S" && info.roundCount === rounds, `challenge ${n}: the link opens on Sam's challenge (${info.state}, ${info.creatorName})`);
    const start = await tia.call(challengeFns.startChallengeFn, { code: made.code, displayName: "Tia" });
    check(start.ok && start.roomId === roomId, `challenge ${n}: the friend starts it`);
    let tiaTotal = 0;
    for (let r = 1; r <= rounds; r++) {
      const early = await tia.call(challengeFns.challengeRoundBoardFn, { roomId, roundNumber: r });
      check(early.ok === false, `challenge ${n} round ${r}: Sam's score stays hidden until Tia's is stored`);
      const out = await playRound(tia, roomId, r, r === 1 ? "none" : "good", 11 * S, 1);
      dealt[1]!.push(out.dealt!);
      tiaTotal += out.score ?? 0;
      const board = await tia.call(challengeFns.challengeRoundBoardFn, { roomId, roundNumber: r });
      const rows = board.ok ? (JSON.parse(board.json).results as Any[]).filter((x) => x["round_number"] === r) : [];
      const stored = json(`SELECT json_agg(x.score ORDER BY a.started_at) FROM async_results x JOIN async_attempts a ON a.id = x.attempt_id WHERE a.room_id = '${roomId}' AND x.round_number = ${r}`) as number[];
      check(same(rows.sort((a, b) => a["player_slot"] - b["player_slot"]).map((x) => x["score"]), stored), `challenge ${n} round ${r}: both scores on the round's board are the stored ones (${stored})`);
    }
    check(same(dealt[0], dealt[1]), `challenge ${n}: both phones were dealt the same rounds`);
    for (const [who, p] of [["the sender", sam], ["the friend", tia]] as const) {
      const final = await p.call(challengeFns.challengeFinalFn, { roomId });
      const rows = final.ok ? podium(JSON.parse(final.json)) : [];
      check(rows.length === 2 && rows[0]!.total === samTotal && rows[1]!.total === tiaTotal, `challenge ${n}: ${who}'s comparison is the stored totals (${JSON.stringify(rows)}, ${samTotal} v ${tiaTotal})`);
    }
    const list = await sam.call(challengeFns.myChallengesFn, { codes: [] });
    const entry = (list as Any[]).find((x) => x["code"] === made.code);
    check(!!entry, `challenge ${n}: listed on the sender's Profile`);
  }
  // A third player after the link has closed.
  const code = q(`SELECT code FROM challenges ORDER BY created_at LIMIT 1`);
  skip(7 * DAY + MIN);
  const info = await uma.call(challengeFns.challengeInfoFn, { code });
  const late = await uma.call(challengeFns.startChallengeFn, { code, displayName: "Uma_U" });
  check(info.state === "closed" && late.ok === false, `after seven days: closed, politely (${info.state}, ${late.message})`);
});

/** The best answer the scripts know for a dealt puzzle ("" when none does): the solver's, else the answer the Daily's part sends. */
async function goodAnswer(puzzle: PuzzleData): Promise<string> {
  try {
    const best = perfectAnswer(puzzle);
    if (best) return best;
  } catch {
    /* a level the kits don't read */
  }
  return answerFor(puzzle);
}

/** Ordinary rooms played to their end by scripted phones: each player answers what `plays` says, the timers do the rest. */
async function playDuelRoom(room: string, plays: readonly { p: Player; plays: readonly Play[]; away?: boolean }[], untilRound = 99): Promise<void> {
  const here = plays.filter((x) => !x.away);
  const phase = () => {
    const [status, name, round] = q(`SELECT status || ',' || phase || ',' || current_round FROM duels WHERE id = '${room}'`).split(",");
    return { status: status!, name: name!, round: Number(round) };
  };
  const done = new Set<number>();
  for (let step = 0; step < 80; step++) {
    const now = phase();
    if (now.status !== "in_progress" || (now.round >= untilRound && now.name === "puzzle")) return;
    for (const { p } of here) await p.call(duelFns.heartbeatFn, { roomId: room });
    if (now.name === "intro") for (const { p } of here) await p.call(duelFns.readyUpFn, { roomId: room, roundNumber: now.round });
    if (now.name === "puzzle" && !done.has(now.round)) {
      done.add(now.round);
      const row = json(`SELECT json_build_object('pub', s.puzzles_public->${now.round - 1}, 'priv', s.puzzles_private->${now.round - 1}) FROM duels d JOIN duel_secrets s ON s.duel_id = d.id WHERE d.id = '${room}'`);
      const puzzle = mergePuzzle(row.pub, row.priv) as PuzzleData;
      const limit = puzzleTimeLimitMs(puzzle);
      skip(Math.max(1000, limit - 3 * S));
      for (const { p, plays: how } of here) {
        const play = how[now.round - 1] ?? "none";
        // An arcade game is left unanswered: no recorded log fits a room's own seed, and the replay flags one that doesn't.
        if (play === "late" || puzzleDef(puzzle.type).category === "arcade" || gradeSubmission(puzzle, "", 0).extra?.["flagged"]) continue;
        const sent = await p.call(duelFns.submitAnswerFn, { roomId: room, roundNumber: now.round, answer: play === "good" ? await goodAnswer(puzzle) : "", msRemaining: 2 * S });
        if (!sent.ok) check(false, `${p.name}: game ${now.round} refused (${sent.message})`);
      }
      continue;
    }
    skip(10 * S);
    const before = phase();
    await here[0]!.p.call(duelFns.advancePhaseFn, { roomId: room });
    const after = phase();
    if (before.name === after.name && before.round === after.round) skip(60 * S);
  }
  check(false, `room ${room} never ended (${JSON.stringify(phase())})`);
}

/** A started two-player room of exactly these games: a dealt match room, its deal swapped before anyone has seen it. */
async function roomOf(players: readonly Player[], puzzles: readonly PuzzleData[]): Promise<string> {
  const { createDealtMatchRoom } = await import("../src/lib/rated/rated.server");
  const { splitPuzzle } = await import("../src/lib/duel/secrets");
  const { adminDb } = await import("../src/lib/data/db.server");
  const room = await createDealtMatchRoom(await adminDb(), { format: "bo3", choice: "mixed", userIds: players.map((p) => p.id), displayNames: players.map((p) => p.name) }, Date.now());
  const lit = (x: unknown) => `'${JSON.stringify(x).replaceAll("'", "''")}'::jsonb`;
  const split = puzzles.map(splitPuzzle);
  q(`UPDATE duel_secrets SET puzzles_public = ${lit(split.map((x) => x.pub))}, puzzles_private = ${lit(split.map((x) => x.priv))} WHERE duel_id = '${room.id}'`);
  q(`UPDATE duels SET round_order = ${lit(puzzles.map((x) => x.type))} WHERE id = '${room.id}'`);
  return room.id;
}

/** A live room's rounds sent on as a challenge: the room's own results, placing facts included, against a later player's. */
await section("challenge: made from a room", async () => {
  const { dealRounds } = await import("../src/lib/duel/generate.server");
  const { stampPlaceRev } = await import("../src/lib/duel/placeRule");
  const { standings } = await import("../src/lib/duel/scoring");
  const [kit, lou, may] = [player("Kit_K"), player("Lou_L2"), player("May_M")];
  at(Date.parse("2026-12-26T19:00:00Z"));
  const room = await roomOf([kit, lou], dealRounds(["wordhunt", "hover", "sudoku"] as never, { seed: 99, unblockRow: null }).map(stampPlaceRev));
  await playDuelRoom(room, [{ p: kit, plays: ["good", "none", "good"] }, { p: lou, plays: ["none", "none", "good"] }]);
  // Kit's race is won at 20 s, Lou's never finishes: put on this throwaway room's rows, as the grader stores them.
  q(`INSERT INTO round_results (duel_id, player_slot, round_number, answer, is_correct, ms_remaining, score, extra) VALUES ('${room}', 1, 2, 'x', true, 40000, 180, '{"placeFact": {"by": "race", "at": 20000}}') ON CONFLICT (duel_id, player_slot, round_number) DO UPDATE SET score = 180, extra = excluded.extra`);
  const made = await kit.call(challengeFns.challengeFromRoomFn, { duelId: room });
  if (!check(made.ok === true, `Kit makes the room's challenge (${made.message ?? made.code})`)) return;
  const start = await may.call(challengeFns.startChallengeFn, { code: made.code, displayName: "May_M" });
  const id = start.roomId as string;
  await playRound(may, id, 1, "none", 8 * S);
  await playRound(may, id, 2, "none", 8 * S);
  // May finishes the same race at 45 s: slower than Kit, on a higher score than the race gave him.
  q(`UPDATE async_results SET score = 190, extra = '{"placeFact": {"by": "race", "at": 45000}}' WHERE round_number = 2 AND attempt_id = (SELECT id FROM async_attempts WHERE room_id = '${id}' AND user_id = '${may.id}')`);
  const board = await may.call(challengeFns.challengeRoundBoardFn, { roomId: id, roundNumber: 2 });
  const parsed = JSON.parse(board.json) as Any;
  const kitSlot = (parsed["players"] as Any[]).find((x) => x["name"] === "Kit_K")!["slot"];
  const fact = (parsed["results"] as Any[]).find((r) => r["player_slot"] === kitSlot && r["round_number"] === 2)?.["extra"]?.["placeFact"];
  check(same(fact, { by: "race", at: 20000 }), `Kit's own finish time reaches the later player's board (${JSON.stringify(fact)})`);
  const { rivalRows } = await import("../src/components/async/rivals");
  const table = standings(rivalRows(parsed["players"]), parsed["results"], 2, new Map(), parsed["tie"]) as unknown as Any[];
  const { roundTopSlots } = await import("../src/lib/duel/roundRank");
  const top = [...(roundTopSlots(table as never) ?? [])];
  check(same(top, [kitSlot]), `the race's winner on May's board is Kit, who finished first (slots ${top}, Kit ${kitSlot})`);
});

/** One game sent as a challenge from a room's round: opened by its code, played, compared; and one whose game has since retired. */
await section("challenge: one game, and a retired one", async () => {
  const { dealRounds } = await import("../src/lib/duel/generate.server");
  const [ned, oz] = [player("Ned_N"), player("Ozz_O", { guest: true })];
  at(Date.parse("2026-12-26T20:00:00Z"));
  const room = await roomOf([ned, player("Pam_P")], dealRounds(["wordhunt", "sudoku", "wordsmith"] as never, { seed: 7, unblockRow: null }));
  await playDuelRoom(room, [{ p: ned, plays: ["good", "good", "good"] }]);
  const mine = num(`SELECT score FROM round_results WHERE duel_id = '${room}' AND player_slot = 1 AND round_number = 1`);
  const one = await ned.call(challengeFns.challengeFromResultFn, { kind: "room", ref: `${room}:0:1`, displayName: "Ned_N" });
  if (check(one.ok === true, `Ned sends one game (${one.message ?? one.code})`)) {
    const again = await ned.call(challengeFns.challengeFromResultFn, { kind: "room", ref: `${room}:0:1`, displayName: "Ned_N" });
    check(again.code === one.code, "sending it again gives the same link, not a second challenge");
    const info = await oz.call(challengeFns.oneGameInfoFn, { code: one.code });
    check(info.found && info.score === mine && info.state === "play", `the link shows Ned's stored score (${info.score}, ${mine})`);
    const s = await oz.call(challengeFns.startChallengeFn, { code: one.code, displayName: "Ozz_O" });
    const out = await playRound(oz, s.roomId, 1, "good", 9 * S);
    const done = await oz.call(challengeFns.oneGameInfoFn, { code: one.code });
    check(done.state === "done" && done.myScore === out.score && done.score === mine, `the comparison is the stored scores (${done.myScore} v ${done.score})`);
  }
  // A challenge with a game that has been retired since: closed to everyone, with a plain line.
  const { RETIRED_TYPES } = await import("../src/lib/duel/catalogue");
  const made = await ned.call(challengeFns.createChallengeFn, { categories: ["word"], rounds: 3, displayName: "Ned_N" });
  const retired = [...RETIRED_TYPES][0]!;
  await playRound(ned, made.roomId, 1, "good", 8 * S);
  q(`UPDATE async_rooms SET puzzles_public = jsonb_set(puzzles_public, '{2,type}', '"${retired}"') WHERE id = '${made.roomId}'`);
  const next = await ned.call(asyncFns.asyncRoundStartFn, { roomId: made.roomId, roundNumber: 2 });
  check(next.ok === false, `a retired game is never dealt from an older challenge (${next.message})`);
  const link = await oz.call(challengeFns.challengeInfoFn, { code: made.code });
  check(link.state === "closed", `its link says it is closed (${link.state})`);
  const final = await ned.call(challengeFns.challengeFinalFn, { roomId: made.roomId });
  check(final.ok === true, `its sender, part way through, gets their result (${final.ok ? "yes" : final.message})`);
  check((typeof final.json === "string" ? JSON.parse(final.json) : final.board)?.closed === true, "and it says the challenge is over, so its link isn't offered again");
});

/* ================================================================== Score Attack */

await section("score-attack: entry to final standings", async () => {
  const names = ["Ada_A", "Ben_B", "Cat_C", "Dan_D", "Eli_E", "Fay_F"];
  const [ada, ben, cat, dan, eli, fay] = names.map((n) => player(n, { coins: 200 })) as [Player, Player, Player, Player, Player, Player];
  // A puzzle category's day: a recorded arcade log on another deal is flagged by the replay, and a flagged run has no place.
  const day = CUP_DAYS.word, id = `score_attack:${day}`;
  const { opensAt, closesAt } = ukDayWindow(day);
  const balance = (p: Player) => num(`SELECT balance FROM coin_wallets WHERE user_id = '${p.id}'`);
  at(opensAt + 2 * HOUR);
  for (const p of [ada, ben, cat, dan, eli]) {
    const e = await p.call(cupFns.tournamentEnterFn, { eventId: id, entry: "coins" });
    check(e.ok === true && balance(p) === 150, `${p.name} enters for 50 coins (${JSON.stringify(e).slice(0, 80)})`);
  }
  const no = await fay.call(cupFns.scoreAttackStartFn, { eventId: id });
  check(no.ok === false, `not entered: can't play (${no.message})`);
  // Ada and Ben: the same answers in the same time, a tie down to the clock. Cat plays, Dan never does (the no-show).
  const start = await ada.call(cupFns.scoreAttackStartFn, { eventId: id });
  const roomId = start.roomId as string;
  const order = json(`SELECT round_order FROM async_rooms WHERE id = '${roomId}'`) as string[];
  check(order.every((t) => isPlayable(t)), `every game is live (${order.join(", ")})`);
  const dealt = new Map<string, Any[]>();
  for (const p of [ada, ben, cat]) {
    const s = await p.call(cupFns.scoreAttackStartFn, { eventId: id });
    check(s.ok && s.roomId === roomId, `${p.name}: the same room`);
    for (let r = 1; r <= order.length; r++) {
      const out = await playRound(p, roomId, r, p === cat && r > 2 ? "none" : "good", 9 * S);
      dealt.set(p.id, [...(dealt.get(p.id) ?? []), out.dealt!]);
    }
  }
  check(same(dealt.get(ada.id), dealt.get(ben.id)) && same(dealt.get(ada.id), dealt.get(cat.id)), "the same deal for all three");
  const [a, b] = [attemptRow(roomId, ada), attemptRow(roomId, ben)];
  // Eli enters in time and starts late: his fourth game is running when the day ends.
  at(closesAt - 9 * MIN);
  await eli.call(cupFns.scoreAttackStartFn, { eventId: id });
  for (let r = 1; r < order.length; r++) await playRound(eli, roomId, r, "good", 6 * S);
  const late = await fay.call(cupFns.tournamentEnterFn, { eventId: id, entry: "coins" });
  check(late.ok === false && balance(fay) === 200, `a late entry (${Math.round((closesAt - Date.now()) / S)} s before the end): ${late.ok ? "taken" : late.message}`);
  at(closesAt - 10 * S);
  const last = await eli.call(asyncFns.asyncRoundStartFn, { roomId, roundNumber: order.length });
  check(last.ok === true, "Eli's last game starts ten seconds before midnight");
  // Midnight: somebody looks at the board (or the 5-minute tick runs), so the event settles while he is still playing.
  at(closesAt + 5 * S);
  const { runTournamentTick } = await import("../src/lib/tournaments/tournaments.server");
  const { adminDb } = await import("../src/lib/data/db.server");
  await runTournamentTick(await adminDb(), Date.now());
  const atTick = q(`SELECT status FROM tournament_events WHERE id = '${id}'`);
  skip(10 * S);
  const sent = await eli.call(asyncFns.asyncSubmitFn, { roomId, roundNumber: order.length, answer: await answerFor(await whole(roomId, order.length)), msRemaining: 30 * S });
  check(sent.ok === true, `his answer is taken (${JSON.stringify(sent)})`);
  skip(5 * MIN);
  await runTournamentTick(await adminDb(), Date.now());
  check(q(`SELECT status FROM tournament_events WHERE id = '${id}'`) === "finished", `the event finishes (at the first tick: ${atTick})`);
  const results = json(`SELECT json_agg(json_build_object('u', user_id, 'place', place, 'total', total) ORDER BY place) FROM tournament_results WHERE event_id = '${id}'`) as Any[];
  const stored = (p: Player) => attemptRow(roomId, p);
  for (const p of [ada, ben, cat, eli]) {
    const row = results.find((r) => r["u"] === p.id);
    check(row?.["total"] === stored(p).total_score, `${p.name}: the final standings have the stored total (${row?.["total"]}, ${stored(p).total_score})`);
    const board = await p.call(cupFns.scoreAttackBoardFn, { eventId: id });
    check(board.me?.total === row?.["total"] && board.me?.place === row?.["place"], `${p.name}: the board's own line is the final standing (${JSON.stringify(board.me)}, place ${row?.["place"]} on ${row?.["total"]})`);
  }
  check(!results.some((r) => r["u"] === dan.id), "the no-show has no place");
  const danBoard = await dan.call(cupFns.scoreAttackBoardFn, { eventId: id });
  check(danBoard.me === null && danBoard.open === true, "and sees the final board");
  if (a.total_score === b.total_score && Number(a.tie_ms) === Number(b.tie_ms)) {
    const [pa, pb] = [ada, ben].map((p) => results.find((r) => r["u"] === p.id)!["place"]);
    check(pa < pb, `a full tie: the one who finished first is ahead (${pa}, ${pb})`);
  } else check(a.total_score === b.total_score, `Ada and Ben are level on points, split by the clock (${a.tie_ms}, ${b.tie_ms})`);
  const wallets = [ada, ben, cat, dan, eli].map(balance);
  const paidJoules = [ada, ben, cat, dan, eli].map(joules);
  check(num(`SELECT count(*) FROM coin_ledger WHERE reason = 'tournament_prize'`) === 1 && Math.max(...wallets) === 450, `one prize for five entrants: 300 to the winner (${wallets})`);
  for (let i = 0; i < 3; i++) await runTournamentTick(await adminDb(), Date.now() + i * 5 * MIN);
  await Promise.all([ada, ben, eli].map((p) => p.call(cupFns.scoreAttackBoardFn, { eventId: id })));
  check(same([ada, ben, cat, dan, eli].map(balance), wallets) && same([ada, ben, cat, dan, eli].map(joules), paidJoules), "more ticks and looks pay nothing more");
  check(paidJoules[4] === paidJoules[0], `finishing pays Eli what it paid Ada (${paidJoules})`);
});

// Joe, 25 Dec 2026 (noRun.ts): an arcade round sent with no run is a plain 0, never under review; a false claim still is.
await section("score-attack: an arcade round with no run in it", async () => {
  const { scheduledEvent } = await import("../src/lib/tournaments/rules");
  const { pickTypes } = await import("../src/lib/duel/roomSettings");
  const { usesArcadeClock } = await import("../src/lib/duel/catalogue");
  const day = Array.from({ length: 14 }, (_, i) => new Date(CUP_DAYS.arcadeFrom + i * DAY).toISOString().slice(0, 10)).find((d) => {
    const pick = scheduledEvent(`score_attack:${d}`)?.pick;
    return pick && pickTypes(pick).every(usesArcadeClock);
  })!;
  const id = `score_attack:${day}`;
  const { opensAt, closesAt } = ukDayWindow(day);
  const [gil, hal, ivy] = ["Gil_G", "Hal_H", "Ivy_I"].map((n) => player(n, { coins: 200 })) as [Player, Player, Player];
  at(opensAt + 2 * HOUR);
  let roomId = "", rounds = 0;
  for (const p of [gil, hal, ivy]) {
    await p.call(cupFns.tournamentEnterFn, { eventId: id, entry: "coins" });
    const start = await p.call(cupFns.scoreAttackStartFn, { eventId: id });
    roomId = start.roomId as string;
    rounds = (json(`SELECT round_order FROM async_rooms WHERE id = '${roomId}'`) as string[]).length;
    for (let r = 1; r <= rounds; r++) {
      await p.call(asyncFns.asyncRoundStartFn, { roomId, roundNumber: r });
      const puzzle = await whole(roomId, r);
      skip(20 * S);
      // Gil's phone sent nothing, Hal's a draft from before the first tick, Ivy's claims points it has no run for.
      const answer = p === gil ? "" : `${(puzzle as unknown as Any)["seed"]}|${p === ivy ? 200 : 0}||0|`;
      const sent = await p.call(asyncFns.asyncSubmitFn, { roomId, roundNumber: r, answer, msRemaining: 30 * S });
      check(sent.ok === true && sent.score === 0, `${p.name} round ${r} (${puzzle.type}): 0 (${sent.score})`);
      skip(20 * S);
    }
  }
  const flags = (p: Player) => num(`SELECT count(*) FROM async_results x JOIN async_attempts a ON a.id = x.attempt_id WHERE a.room_id = '${roomId}' AND a.user_id = '${p.id}' AND x.extra->>'flagged' = 'true'`);
  check(flags(gil) === 0 && flags(hal) === 0, `no run sent: nothing is flagged (${flags(gil)}, ${flags(hal)})`);
  check(flags(ivy) === rounds, `a claim with no run is flagged every time (${flags(ivy)} of ${rounds})`);
  const { runTournamentTick } = await import("../src/lib/tournaments/tournaments.server");
  const { adminDb } = await import("../src/lib/data/db.server");
  at(closesAt + MIN);
  await runTournamentTick(await adminDb(), Date.now());
  const place = (p: Player) => num(`SELECT coalesce(max(place), 0) FROM tournament_results WHERE event_id = '${id}' AND user_id = '${p.id}'`);
  check(place(gil) > 0 && place(hal) > 0 && place(ivy) === 0, `both keep their places on 0, the claim has none (${[gil, hal, ivy].map(place)})`);
  const review = async (p: Player) => (await p.call(cupFns.tournamentEventFn, { eventId: id }))?.underReview;
  check((await review(gil)) === false && (await review(hal)) === false && (await review(ivy)) === true, "only the claim is under review");
});

/* ================================================================== the Arena */

const tick = async () => {
  const { runTournamentTick } = await import("../src/lib/tournaments/tournaments.server");
  const { adminDb } = await import("../src/lib/data/db.server");
  await runTournamentTick(await adminDb(), Date.now());
};
const roomGames = (room: string) => json(`SELECT round_order FROM duels WHERE id = '${room}'`) as string[];
/** What each phone was sent of a room: the released rounds, read as that player. */
async function roomDealSame(room: string, players: readonly Player[]): Promise<boolean> {
  const seen = players.map((p) => q(`SELECT coalesce(jsonb_agg(x.puzzle ORDER BY x.round_number), '[]') FROM duel_round_puzzles x WHERE x.duel_id = '${room}' AND EXISTS (SELECT 1 FROM duel_players d WHERE d.duel_id = x.duel_id AND d.user_id = '${p.id}')`));
  return seen[0] !== "[]" && seen.every((x) => x === seen[0]);
}

await section("arena: entry to final standings", async () => {
  const [ali, bea, cal, dee, eva] = ["Ali_A", "Bea_B", "Cal_C", "Dee_D", "Eva_E"].map((n) => player(n, { coins: 10 })) as [Player, Player, Player, Player, Player];
  const id = `arena:${CUP_DAYS.arena}:1300`;
  const start = Date.parse(`${CUP_DAYS.arena}T13:00:00Z`);
  const balance = (p: Player) => num(`SELECT balance FROM coin_wallets WHERE user_id = '${p.id}'`);
  at(start - 2 * HOUR);
  for (const p of [ali, bea, cal, dee]) check((await p.call(cupFns.tournamentEnterFn, { eventId: id, entry: "free" })).ok === true, `${p.name} enters`);
  const early = await ali.call(cupFns.arenaReadyFn, { eventId: id });
  check(early.state === "closed", `Ready before the start: ${early.message}`);
  at(start + 5 * S);
  await tick();
  /** Both press Ready; the room they are paired in. (The queue's joined_at is the database's own clock: put on this one.) */
  const pair = async (a: Player, b: Player): Promise<string> => {
    await a.call(cupFns.arenaReadyFn, { eventId: id });
    q(`UPDATE tournament_arena_queue SET joined_at = '${new Date().toISOString()}'`);
    let got = await b.call(cupFns.arenaReadyFn, { eventId: id });
    for (let i = 0; i < 5 && got.state !== "duel"; i++) {
      skip(6 * S);
      got = await b.call(cupFns.arenaPollFn, { eventId: id });
    }
    const other = await a.call(cupFns.arenaPollFn, { eventId: id });
    if (!check(got.state === "duel" && other.state === "duel" && got.duel.duelId === other.duel.duelId, `${a.name} and ${b.name} are paired (${got.state}, ${other.state})`)) throw new Error("no pair");
    return q(`SELECT duel_id FROM tournament_arena_duels WHERE id = '${got.duel.duelId}'`);
  };
  const duelRow = (room: string) => json(`SELECT row_to_json(x) FROM tournament_arena_duels x WHERE duel_id = '${room}'`) as Any;
  const boardOf = async (p: Player) => (await p.call(cupFns.arenaBoardFn, { eventId: id })) as Any;

  /** A settled duel says what its room's stored scores say. */
  const settled = async (room: string, label: string): Promise<Any> => {
    const { matchOutcome, gamePlaces } = await import("../src/lib/rated/matchmaking");
    const row = duelRow(room);
    const stored = json(`SELECT json_agg(r ORDER BY round_number, player_slot) FROM round_results r WHERE duel_id = '${room}'`) as Any[] | null;
    const at = (slot: number, r: number) => stored?.find((x) => x["player_slot"] === slot && x["round_number"] === r);
    const games = (row["games"] as Any[]).map((g, i) => ({ ...g, ...gamePlaces(at(1, i + 1)?.["extra"], at(2, i + 1)?.["extra"]) }) as Any);
    check(games.every((g, i) => g["a"] === (at(1, i + 1)?.["score"] ?? 0) && g["b"] === (at(2, i + 1)?.["score"] ?? 0)), `${label}: its games are the room's stored scores (${JSON.stringify(row["games"])})`);
    check(row["status"] === "settled" && row["winner"] === matchOutcome(games as never).winner, `${label}: settled as the games say (${row["winner"]})`);
    return row;
  };
  // A played duel.
  const one = await pair(ali, bea);
  check(roomGames(one).every((t) => isPlayable(t)), `duel 1: every game is live (${roomGames(one)})`);
  await playDuelRoom(one, [{ p: ali, plays: ["good", "good", "good"] }, { p: bea, plays: ["none", "none", "none"] }]);
  check(await roomDealSame(one, [ali, bea]), "duel 1: both phones were sent the same games");
  // The finished duel hands its players back to the Arena's page: its first board already has their points.
  const back = (await boardOf(ali))["me"] as Any | null;
  const won = q(`SELECT status || ' ' || coalesce(CASE winner WHEN 'a' THEN a_user WHEN 'b' THEN b_user END = '${ali.id}', false) FROM tournament_arena_duels WHERE duel_id = '${one}'`);
  check(back !== null && back["played"] === 1 && won === `settled ${back["points"] === 2}`, `duel 1: the board Ali comes back to counts it (${JSON.stringify(back && { played: back["played"], points: back["points"] })}, ${won})`);
  for (const p of [ali, bea]) await p.call(cupFns.arenaPollFn, { eventId: id });
  await settled(one, "duel 1");
  // A no-show: Dee is paired and never opens the room.
  const two = await pair(cal, dee);
  await playDuelRoom(two, [{ p: cal, plays: ["good", "good", "good"] }, { p: dee, plays: [], away: true }]);
  await cal.call(cupFns.arenaPollFn, { eventId: id });
  const noShow = await settled(two, "duel 2 (a no-show)");
  const present = noShow["a_user"] === cal.id ? "a" : "b";
  check(noShow["winner"] === present || noShow["winner"] === "draw", `the player who came never loses to a no-show (${noShow["winner"]}, they were ${present})`);
  // A late entry, while it runs.
  const late = await eva.call(cupFns.tournamentEnterFn, { eventId: id, entry: "free" });
  check(late.ok === true, `a late entry is taken while the Arena runs (${late.ok ? "taken" : late.message})`);
  // A tie: neither answers anything.
  const three = await pair(eva, bea);
  await playDuelRoom(three, [{ p: eva, plays: ["none", "none", "none"] }, { p: bea, plays: ["none", "none", "none"] }]);
  for (const p of [eva, bea]) await p.call(cupFns.arenaPollFn, { eventId: id });
  check((await settled(three, "duel 3 (nobody scores)"))["winner"] === "draw", "a full tie is a draw, no points");
  // Ready with a second left: no new duel starts after the window.
  at(start + 45 * MIN + S);
  const shut = await ali.call(cupFns.arenaReadyFn, { eventId: id });
  check(shut.state === "closed", `Ready after the window: ${shut.message}`);
  await tick();
  check(q(`SELECT status FROM tournament_events WHERE id = '${id}'`) === "finished", "the Arena finishes");
  const results = json(`SELECT json_agg(json_build_object('n', (SELECT username FROM profiles WHERE user_id = r.user_id), 'place', place, 'points', points) ORDER BY place) FROM tournament_results r WHERE event_id = '${id}'`) as Any[];
  if (VERBOSE) say(`  NOTE results: ${JSON.stringify(results)}; wallets ${[ali, bea, cal, dee, eva].map(balance)}; Joules ${[ali, bea, cal, dee, eva].map(joules)}`);
  const b = await boardOf(ali);
  check(same((b["rows"] as Any[]).map((r) => [r["name"], r["place"], r["points"]]), results.map((r) => [r["n"], r["place"], r["points"]])), "the board shows the stored results");
  const before = [ali, bea, cal, dee, eva].map((p) => [balance(p), joules(p)]);
  for (let i = 0; i < 3; i++) await tick();
  check((results.find((r) => r["place"] === 1)?.["points"] ?? 0) === 0 || [ali, bea, cal, dee, eva].map(balance).filter((x) => x === 110).length === 1, "one prize: 100 coins to the winner");
  check(same(before, [ali, bea, cal, dee, eva].map((p) => [balance(p), joules(p)])), "more ticks pay nothing more");
});

/** What the room's screens go by at a duel's end: its event, and the games won. */
await section("arena: the duel's last screens", async () => {
  const kept = new Map<string, string>();
  const real = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  Object.defineProperty(globalThis, "localStorage", { configurable: true, value: { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v) } });
  try {
    const { noteTournamentRoom, tournamentForRoom } = await import("../src/lib/tournaments/tournamentRoom");
    check(tournamentForRoom("ABCD") === null, "a room nobody noted is an ordinary room");
    noteTournamentRoom("abcd", "arena:2027-01-05:1300");
    check(tournamentForRoom("ABCD") === "arena:2027-01-05:1300", "a noted room knows its event, whatever the code's case");
    check(tournamentForRoom("WXYZ") === null, "every other room stays an ordinary one");
    noteTournamentRoom("WXYZ", "championship:2027-01");
    check(tournamentForRoom("WXYZ") === "championship:2027-01" && tournamentForRoom("ABCD") === null, "only the last room is kept");
  } finally {
    if (real) Object.defineProperty(globalThis, "localStorage", real);
    else Reflect.deleteProperty(globalThis, "localStorage");
  }
  const { ratedSceneRows } = await import("../src/lib/rated/roomGames");
  const scores = [[150, 140], [0, 200], [150, 140]] as const;
  const rows = scores.flatMap(([a, b], i) => [a, b].map((score, s) => ({ player_slot: s + 1, round_number: i + 1, score, extra: null })));
  // By points Bea leads 480 to 300; Ali won two of the three games.
  const byPoints = [{ slot: 2, name: "Bea", total: 480, position: 1 }, { slot: 1, name: "Ali", total: 300, position: 2 }];
  const scene = ratedSceneRows(byPoints as never, rows as never, 3);
  check(same(scene.map((r) => [r.name, r.position, r.points]), [["Ali", 1, 2], ["Bea", 2, 1]]), `the winner reveal names the winner of more games (${scene.map((r) => `${r.name} ${r.points}`)})`);
});

/** Leaving a tournament duel: the player who stays is never thrown out of it, and a leaver never wins by leaving. */
await section("arena: a player leaves mid-duel", async () => {
  const id = `arena:${CUP_DAYS.leave}:1300`;
  const start = Date.parse(`${CUP_DAYS.leave}T13:00:00Z`);
  at(start - HOUR);
  const four = ["Lee_L", "Moe_M", "Nia_N", "Oli_O"].map((n) => player(n)) as [Player, Player, Player, Player];
  for (const p of four) await p.call(cupFns.tournamentEnterFn, { eventId: id, entry: "free" });
  at(start + 5 * S);
  await tick();
  for (const [label, how] of [["Leave", "leaveRoomFn"], ["Disband", "disbandRoomFn"]] as const) {
    const [a, b] = how === "leaveRoomFn" ? [four[0], four[1]] : [four[2], four[3]];
    await a.call(cupFns.arenaReadyFn, { eventId: id });
    q(`UPDATE tournament_arena_queue SET joined_at = '${new Date().toISOString()}'`);
    let got = await b.call(cupFns.arenaReadyFn, { eventId: id });
    for (let i = 0; i < 5 && got.state !== "duel"; i++) {
      skip(6 * S);
      got = await b.call(cupFns.arenaPollFn, { eventId: id });
    }
    const room = q(`SELECT duel_id FROM tournament_arena_duels WHERE id = '${got.duel.duelId}'`);
    const host = q(`SELECT host_user_id FROM duels WHERE id = '${room}'`) === a.id ? a : b;
    const other = host === a ? b : a;
    // The host is 1-0 up, and game 2 is running: the score is put in place of a played one, on this throwaway database.
    await playDuelRoom(room, [{ p: host, plays: ["none"] }, { p: other, plays: ["none"] }], 2);
    const slot = Number(q(`SELECT player_slot FROM duel_players WHERE duel_id = '${room}' AND user_id = '${host.id}'`));
    q(`INSERT INTO round_results (duel_id, player_slot, round_number, answer, is_correct, ms_remaining, score) VALUES ('${room}', ${slot}, 1, '', true, 1000, 160) ON CONFLICT (duel_id, player_slot, round_number) DO UPDATE SET score = 160, extra = NULL`);
    const out = await host.call(duelFns[how], { roomId: room });
    const row = json(`SELECT row_to_json(d) FROM duels d WHERE id = '${room}'`) as Any;
    check(row["disbanded_at"] === null, `${label}: the room stays open for the player who stayed (${JSON.stringify(out)}, disbanded ${row["disbanded_at"] !== null})`);
    await other.call(cupFns.arenaPollFn, { eventId: id });
    const duel = json(`SELECT row_to_json(x) FROM tournament_arena_duels x WHERE duel_id = '${room}'`) as Any;
    check(duel["status"] === "playing", `${label}: a host 1-0 up doesn't bank the duel by walking out (${duel["status"]}, winner ${duel["winner"]}, points ${duel["a_points"]}-${duel["b_points"]})`);
  }
});

/* ================================================================== the Category Cup and the Championship */

const ON = { forEveryone: true, kinds: { arena: true, score_attack: true, category_cup: true, championship: true } } as never;
/** The two big events' parts: 18 funded accounts, one tick, a whole event played, and its results against what is stored. */
async function bigEvents(prefix: string) {
  const server = await import("../src/lib/tournaments/tournaments.server");
  const { adminDb } = await import("../src/lib/data/db.server");
  const { scheduleBetween } = await import("../src/lib/tournaments/rules");
  const client = await adminDb();
  const from = Date.parse(CUP_DAYS.month);
  const events = scheduleBetween(from, from + 31 * DAY, ON) as Any[];
  const field = Array.from({ length: 18 }, (_, i) => player(`${prefix}_${String.fromCharCode(97 + i)}`, { coins: 400 }));
  const balance = (p: Player) => num(`SELECT balance FROM coin_wallets WHERE user_id = '${p.id}'`);
  const move = async () => server.runTournamentTick(client, Date.now(), ON);
  const status = (ev: string) => q(`SELECT status || coalesce(' ' || cancel_reason, '') FROM tournament_events WHERE id = '${ev}'`);
  /**
   * Plays the event: each round's first two matches are played, and the match of `away` (who never comes) by their
   * opponent; nobody comes to the rest, which the server settles at the match deadline.
   */
  const playEvent = async (ev: string, away: Player) => {
    for (let step = 0; step < 40; step++) {
      await move();
      if (status(ev) !== "live") return;
      const open = (json(`SELECT json_agg(m ORDER BY round, slot) FROM tournament_matches m WHERE event_id = '${ev}' AND status = 'playing' AND duel_id IS NOT NULL`) ?? []) as Any[];
      for (const [i, m] of open.entries()) {
        const [a, b] = [m["player_a"], m["player_b"]].map((u) => field.find((p) => p.id === u)!) as [Player, Player];
        const games = roomGames(m["duel_id"]);
        check(games.length === 3 && games.every((t) => isPlayable(t)), `round ${m["round"]} match ${m["slot"]}: three live games (${games})`);
        if (i > 1 && a !== away && b !== away) continue;
        // The round's matches run side by side: each is played from the same moment.
        const clock = Date.now();
        await playDuelRoom(m["duel_id"], [{ p: a, plays: ["good", "good", "good"], away: a === away }, { p: b, plays: ["none", "none", "none"], away: b === away }]);
        check(await roomDealSame(m["duel_id"], [a, b]), `round ${m["round"]} match ${m["slot"]}: both were sent the same games`);
        at(clock);
      }
      skip(open.length ? 26 * MIN : 3 * MIN);
    }
    check(false, `${ev} never ended`);
  };
  const audit = async (ev: string) => {
    const matches = (json(`SELECT json_agg(m ORDER BY round, slot) FROM tournament_matches m WHERE event_id = '${ev}'`) ?? []) as Any[];
    for (const m of matches.filter((x) => x["duel_id"])) {
      const sums = json(`SELECT json_build_object('a', coalesce(sum(score) FILTER (WHERE player_slot = 1), 0), 'b', coalesce(sum(score) FILTER (WHERE player_slot = 2), 0)) FROM round_results WHERE duel_id = '${m["duel_id"]}'`) as Any;
      check(m["status"] === "settled" && m["total_a"] === sums["a"] && m["total_b"] === sums["b"], `round ${m["round"]} match ${m["slot"]}: settled on the stored scores (${m["total_a"]}-${m["total_b"]}, stored ${sums["a"]}-${sums["b"]})`);
    }
    const results = (json(`SELECT json_agg(json_build_object('u', user_id, 'place', place, 'points', points, 'total', total) ORDER BY place) FROM tournament_results WHERE event_id = '${ev}'`) ?? []) as Any[];
    check(new Set(results.map((r) => r["u"])).size === results.length, `${results.length} places, one each (${results.map((r) => r["place"])})`);
    const given = () => JSON.stringify([field.map((p) => [balance(p), joules(p)]), q(`SELECT (SELECT count(*) FROM player_badges) || ' badges ' || (SELECT count(*) FROM tournament_trophies) || ' trophies'`)]);
    const before = given();
    for (let i = 0; i < 3; i++) await move();
    check(given() === before, `prizes, Joules, badges and trophies are given once (${before})`);
    return results;
  };
  return { server, client, events, field, balance, move, status, playEvent, audit };
}

await section("cup: entry to final standings", async () => {
  const { server, client, events, field, balance, move, status, playEvent, audit } = await bigEvents("Cup");
  const cup = events.find((e) => e["kind"] === "category_cup")!;
  const id = cup["id"] as string, startsAt = cup["startsAt"] as number;
  at(startsAt - 2 * HOUR);
  const [inTime, tooLate] = [field.slice(0, 17), field[17]!];
  for (const p of inTime) {
    const e = (await server.enterEvent(client, p.id, { eventId: id, entry: "coins" }, Date.now(), ON)) as Any;
    check(e["ok"] === true && balance(p) === 250, `${p.name} enters the cup for 150 coins (${e["message"] ?? "in"})`);
  }
  at(startsAt + 2 * S);
  await move();
  const late = (await server.enterEvent(client, tooLate.id, { eventId: id, entry: "coins" }, Date.now(), ON)) as Any;
  check(late["ok"] === false && balance(tooLate) === 400, `a late entry is refused and not charged (${late["message"]})`);
  await playEvent(id, field[3]!);
  check(status(id) === "finished", `the cup finishes (${status(id)})`);
  const results = await audit(id);
  check(results.length === 17 && same(results.map((r) => r["place"]), results.map((_, i) => i + 1)), `every entrant has a place, the no-show too (${results.length})`);
  check(num(`SELECT count(*) FROM coin_ledger WHERE reason = 'tournament_prize' AND user_id IN (SELECT user_id FROM tournament_results WHERE event_id = '${id}')`) === 8, "eight prizes in the ledger, one a place");
});

await section("championship: qualifiers to the hall of fame", async () => {
  const { events, field, move, status, playEvent, audit } = await bigEvents("Kno");
  const final = events.find((e) => e["kind"] === "championship")!;
  const id = final["id"] as string, startsAt = final["startsAt"] as number;
  const { setTournamentPlatform, tournamentPlatform } = await import("../src/lib/tournaments/platform.server");
  setTournamentPlatform({ ...tournamentPlatform(), scoreAttackTop: async () => field.map((p) => p.id) } as never);
  at(startsAt - 10 * MIN);
  await move();
  at(startsAt + 2 * S);
  await playEvent(id, field[3]!);
  setTournamentPlatform(null as never);
  check(status(id) === "finished", `the championship finishes (${status(id)})`);
  const results = await audit(id);
  check(num(`SELECT count(*) FROM tournament_hall_of_fame`) === 1 && results[0]?.["place"] === 1, "one champion, in the hall of fame");
});

await stage.stop();
finish();
