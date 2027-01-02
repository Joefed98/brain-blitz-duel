/**
 * ranked-fairness-check (27 Dec 2026; the outside audit docs/audit-dec26/game-fairness.md, "What changes a result"): whole
 * rated matches on a local PostgreSQL 16 with every migration, played by scripted phones through the server functions a
 * phone calls (rated-phones.ts). Each section replays the audit's own case, then the honest player it must not touch.
 *
 * 1. late: a solution found in the reveal, or after the clock with the room still on the puzzle, scores nothing it hadn't
 *    already sent; a slow phone, a lost last packet and a brief disconnect grade as they did.
 * 2. early: an arcade run sent before its own length has passed isn't stored; the same run sent again on time is, whole.
 *    A crash counts at once, in every arcade game.
 * 3. tie: the same play is a draw, live or recorded, whenever it was sent; time really saved still decides a level match.
 * 4. history: a solution nobody saw being played earns no clean credit and no opening time; play seen as it went grades
 *    as it did, through a 20 s dropout and a reload.
 * 5. deal: a match's board can't be read before its 3-2-1; its intro says all it did.
 * 6. attempts: what a guess was told is kept, so a later answer can't leave the guess out.
 * 7. seen: a match deals boards none of its players has met in any mode, mirrors included, while there is another.
 * 8. The rest of a rejoin: an emptied answer (late), a wiped history (history), a restarted list (attempts); Word Thief's
 *    own list is stage-state-reload-check's.
 */
import { installServerFnPlugin, postgresBin, SERVICE_KEY, ANON_KEY, callServerFn as call, startLocalDb, startRestServer, userToken, type LocalDb, type RestServer } from "./server-fn-harness";
import { phoneToken, ratedPhones } from "./rated-phones";
import { withDealOptions } from "../src/lib/duel/dealEra";
import { puzzleTimeLimitMs } from "../src/lib/duel/catalogue";
import { roomTimeoutMs } from "../src/lib/duel/roomClose";
import type { PuzzleData, PuzzleType } from "../src/lib/duel/types";

const NAME = "ranked-fairness-check";
let passes = 0;
const failures: string[] = [];
const say = console.log;
function check(ok: boolean, label: string): boolean {
  if (ok) passes++;
  else {
    failures.push(label);
    say(`  FAIL ${label}`);
  }
  return ok;
}
/** The sections of each half (--part=k/2, one on each CI job); --only=late,tie runs those alone. */
const PARTS = [["late", "early", "history", "attempts"], ["tie", "deal", "seen"]];
const arg = process.argv.slice(2).join(" ");
const only = /--only=(\S+)/.exec(arg)?.[1]!.split(",") ?? PARTS[Number(/--part=([12])\/2/.exec(arg)?.[1] ?? 0) - 1] ?? null;
const ran = new Set<string>();
async function section(name: string, body: () => Promise<void>): Promise<void> {
  check(PARTS.flat().includes(name) && !ran.has(name), `${name}: a section belongs to one part`);
  ran.add(name);
  if (only && !only.includes(name)) return;
  try {
    await body();
  } catch (err) {
    check(false, `${name}: threw ${err instanceof Error ? (err.stack ?? err.message).split("\n").slice(0, 5).join(" | ") : String(err)}`);
  }
}
console.log = console.warn = console.error = () => {};

function finish(): never {
  say(`${NAME}: ${passes} passed, ${failures.length} failed`);
  if (failures.length) {
    say("FAIL");
    process.exit(1);
  }
  say("PASS: the clock, the play seen and the facts stored decide a rated game, not when or how its answer was sent.");
  process.exit(0);
}

let db: LocalDb | null = null;
let rest: RestServer | null = null;
if (!postgresBin()) {
  if (process.env["CI"]) check(false, "no PostgreSQL binaries on the CI runner");
  else say("  NOTE no PostgreSQL binaries found: nothing was played (CI plays it)");
  finish();
}
try {
  db = startLocalDb(`${NAME}-`);
  check(db.failed === null, `all migrations apply in order${db.failed ? ` (${db.failed.file}: ${db.failed.error})` : ""}`);
  rest = await startRestServer(db.socketDir);
  process.env["SUPABASE_URL"] = process.env["VITE_SUPABASE_URL"] = rest.url;
  process.env["SUPABASE_PUBLISHABLE_KEY"] = process.env["VITE_SUPABASE_PUBLISHABLE_KEY"] = ANON_KEY;
  process.env["SUPABASE_SERVICE_ROLE_KEY"] = SERVICE_KEY;
  await installServerFnPlugin({ phoneToken });
  await matches(db);
} catch (err) {
  check(false, `harness: ${err instanceof Error ? (err.stack ?? err.message) : String(err)}`);
} finally {
  await rest?.stop();
  db?.stop();
}
check(failures.length > 0 || ran.size === PARTS.flat().length, `every section was reached (${[...ran].join()})`);
finish();

async function matches(db: LocalDb): Promise<void> {
  const q = (sql: string): string => {
    const out = db.psql(sql);
    if (!out.ok) throw new Error(`psql: ${out.err}`);
    return out.out.trim();
  };
  const phones = await ratedPhones(NAME, q, check);
  const { duel, dealOf, good, pair, phaseOf, player, scoreOf, setGames, until, beat } = phones;
  const { gradeRoomAnswer } = await import("../src/lib/duel/roomGrade.server");
  const fair = (await import("../src/lib/duel/fairPlay.functions").catch(() => null)) as null | typeof import("../src/lib/duel/fairPlay.functions");

  /** Two players in a rated match of these games, its first one just begun: the clock reads 0. */
  const begin = async (types: readonly PuzzleType[], old = false) => {
    const [a, b] = [player(), player()];
    const m = await pair(a, b);
    setGames(m.room, types, old);
    const p = await until(m.room, [a, b], (x) => x.phase === "puzzle" && x.round === 1);
    if (p.phase !== "puzzle") throw new Error(`the first game never started (${JSON.stringify(p)})`);
    return { ...m, a, b };
  };
  /** The round's clock now reads `ms` (the room's own stamp moved, as if that much time had passed). */
  const at = (room: string, ms: number) => q(`UPDATE public.duels SET phase_started_at = now() - interval '${ms} milliseconds' WHERE id = '${room}' AND phase = 'puzzle'`);
  const submit = async (room: string, who: string, answer: string, msRemaining: number, round = 1) =>
    call(duel.submitAnswerFn, { roomId: room, roundNumber: round, answer, msRemaining }, userToken(who)) as Promise<{ ok: boolean; message?: string; waitMs?: number }>;
  let seq = 0;
  /** The phone's record of play so far, as it sends it while the round runs. */
  const commit = async (room: string, who: string, answer: string, round = 1) => {
    if (fair) await call(fair.commitPlayFn, { roomId: room, roundNumber: round, seq: ++seq, answer }, userToken(who));
  };
  /** `ms` more pass in the reveal (the round's own start moves back with the room's stamp, as time would have it). */
  const later = (room: string, ms: number) =>
    q(`UPDATE public.duels SET phase_started_at = phase_started_at - interval '${ms} milliseconds' WHERE id = '${room}' AND phase = 'reveal';
       ${db.psql("SELECT 1 FROM pg_class WHERE relname = 'round_play'").out.trim() ? `UPDATE public.round_play SET started_at = started_at - interval '${ms} milliseconds' WHERE duel_id = '${room}'` : ""}`);
  /** The room leaves the puzzle on its timer, with whoever hasn't answered still in it, and is three seconds into the reveal. */
  const toReveal = async (room: string, here: readonly string[]) => {
    const pub = JSON.parse(q(`SELECT puzzles_public->0 FROM public.duel_secrets WHERE duel_id = '${room}'`)) as PuzzleData;
    at(room, roomTimeoutMs(pub) + 1_000);
    await beat(room, here);
    await call(duel.advancePhaseFn, { roomId: room }, userToken(here[0]!));
    later(room, 3_000);
    return phaseOf(room).phase;
  };
  const extraOf = (room: string, slot: number, round = 1) => JSON.parse(q(`SELECT coalesce((SELECT extra FROM public.round_results WHERE duel_id = '${room}' AND player_slot = ${slot} AND round_number = ${round}), '{}'::jsonb)`)) as Record<string, unknown>;
  const today = (puzzle: PuzzleData, answer: string, phase: "puzzle" | "reveal", elapsedMs: number, claim: number) =>
    gradeRoomAnswer(puzzle, { phase, phaseStartedAt: new Date(1_000_000).toISOString(), nowMs: 1_000_000 + elapsedMs }, answer, claim).graded;

  await section("late", async () => {
    const hanoi = dealOf("tower")!;
    const limit = puzzleTimeLimitMs(hanoi.puzzle);
    const full = hanoi.answer;
    const half = full.split(",").slice(0, 12).join(",");
    // The audit's case: the solution arrives three seconds into the reveal.
    {
      const m = await begin(["tower", "maze", "burst"]);
      const phase = await toReveal(m.room, [m.a, m.b]);
      check(phase === "reveal", `late: the room is on the reveal (${phase})`);
      await submit(m.room, m.a, full, 0);
      check(scoreOf(m.room, 1, 1) <= 0, `late: a solution first sent in the reveal scores nothing (${scoreOf(m.room, 1, 1)})`);
    }
    // The audit's other case: six seconds past the clock with the room still on the puzzle.
    {
      const m = await begin(["tower", "maze", "burst"]);
      at(m.room, limit + 6_000);
      await submit(m.room, m.a, full, 0);
      check(scoreOf(m.room, 1, 1) <= 0, `late: a solution first sent 6 s after the clock scores nothing (${scoreOf(m.room, 1, 1)})`);
    }
    // Solving on after the clock from what had been played: only what had been played counts.
    {
      const m = await begin(["tower", "maze", "burst"]);
      at(m.room, 60_000);
      await commit(m.room, m.a, half);
      await toReveal(m.room, [m.a, m.b]);
      await commit(m.room, m.a, full);
      await submit(m.room, m.a, full, 0);
      const want = today(hanoi.puzzle, half, "reveal", limit, 0).score;
      check(scoreOf(m.room, 1, 1) === want && want < today(hanoi.puzzle, full, "reveal", limit, 0).score, `late: moves made after the clock add nothing to the ${want} already played (${scoreOf(m.room, 1, 1)})`);
    }
    // Honest: a slow phone's time-out answer lands 1.3 s after the buzzer.
    {
      const m = await begin(["tower", "maze", "burst"]);
      at(m.room, limit + 1_300);
      await submit(m.room, m.a, full, 0);
      const want = today(hanoi.puzzle, full, "reveal", limit, 0).score;
      check(scoreOf(m.room, 1, 1) === want, `late: a slow phone's answer 1.3 s after the buzzer grades as today (${scoreOf(m.room, 1, 1)} v ${want})`);
    }
    // Honest: the last packet is lost and its retry lands in the reveal; the play itself had been sent.
    {
      const m = await begin(["tower", "maze", "burst"]);
      at(m.room, limit - 1_000);
      await commit(m.room, m.a, full);
      await toReveal(m.room, [m.a, m.b]);
      await submit(m.room, m.a, full, 0);
      const want = today(hanoi.puzzle, full, "reveal", limit, 0).score;
      check(scoreOf(m.room, 1, 1) === want, `late: a lost last packet, sent again in the reveal, grades as today (${scoreOf(m.room, 1, 1)} v ${want})`);
    }
    // Honest: offline for 20 s in the middle, back before the end.
    {
      const m = await begin(["tower", "maze", "burst"]);
      at(m.room, 20_000);
      await commit(m.room, m.a, full.split(",").slice(0, 4).join(","));
      at(m.room, 50_000);
      await submit(m.room, m.a, full, limit - 49_800);
      const want = today(hanoi.puzzle, full, "puzzle", 50_000, limit - 49_800).score;
      check(scoreOf(m.room, 1, 1) === want, `late: 20 s offline in mid-round, finished back online, grades as today (${scoreOf(m.room, 1, 1)} v ${want})`);
    }
    // Honest: an arcade run that ended on time and lands late in the arcade's own wait.
    {
      const m = await begin(["burst", "maze", "tower"]);
      const burst = dealOf("burst")!;
      at(m.room, puzzleTimeLimitMs(burst.puzzle) + 6_000);
      await submit(m.room, m.a, good("burst"), 0);
      check(scoreOf(m.room, 1, 1) === burst.score, `late: an arcade run that lands 6 s after its clock, inside the room's wait for it, counts (${scoreOf(m.room, 1, 1)} v ${burst.score})`);
    }
    // A match dealt before the rule takes late answers as it always did.
    {
      const m = await begin(["tower", "maze", "burst"], true);
      await toReveal(m.room, [m.a, m.b]);
      await submit(m.room, m.a, full, 0);
      const want = today(hanoi.puzzle, full, "reveal", limit, 0).score;
      check(scoreOf(m.room, 1, 1) === want && want > 0, `late: a match dealt before the rule grades a late answer as it did (${scoreOf(m.room, 1, 1)} v ${want})`);
    }
  });

  await section("early", async () => {
    const { PHONE_LOGS, honestRun, randomPlayer } = await import("./honest-logs");
    const stored = (room: string, slot = 1) => q(`SELECT count(*) FROM public.round_results WHERE duel_id = '${room}' AND player_slot = ${slot}`) === "1";
    const tempo = dealOf("beat")!;
    const runMs = puzzleTimeLimitMs(tempo.puzzle);
    // The audit's case: a whole Tempo run sent as the round starts.
    {
      const m = await begin(["beat", "maze", "tower"]);
      const first = await submit(m.room, m.a, tempo.answer, runMs);
      check(!stored(m.room), `early: a whole Tempo run sent at the start isn't stored (${JSON.stringify(first)}, ${scoreOf(m.room, 1, 1)})`);
      at(m.room, runMs / 2);
      const half = await submit(m.room, m.a, tempo.answer, runMs / 2);
      check(!stored(m.room) && Math.abs((half.waitMs ?? 0) - (runMs / 2 - 2_000)) < 4_000, `early: at half time it says how long the run still needs (${half.waitMs} of ${runMs / 2} ms)`);
      at(m.room, runMs + 400);
      const sent = await submit(m.room, m.a, tempo.answer, 0);
      check(sent.ok && scoreOf(m.room, 1, 1) === tempo.score, `early: sent again once its time has passed, it scores what it earned (${scoreOf(m.room, 1, 1)} v ${tempo.score})`);
    }
    // A run kept as the round's play before its time had passed is no run either.
    if (fair) {
      const m = await begin(["beat", "maze", "tower"]);
      at(m.room, 1_000);
      await commit(m.room, m.a, tempo.answer);
      await toReveal(m.room, [m.a, m.b]);
      await submit(m.room, m.a, tempo.answer, 0);
      check(scoreOf(m.room, 1, 1) <= 0, `early: a whole run kept in the first second is no run (${scoreOf(m.room, 1, 1)})`);
    }
    // Honest: a crash early on ends the run there, and counts the moment it lands. (Flail since 31 Dec 2026, Swerve before: a crash in
    // Swerve's race, swerveRev 6, no longer ends the run.)
    {
      const flail = dealOf("flail")!.puzzle;
      const crash = honestRun(flail, () => null, []).at(-1)!;
      const m = await begin(["flail", "maze", "tower"]);
      at(m.room, (crash.tick * 1000) / 60 + 150);
      const sent = await submit(m.room, m.a, crash.answer, 0);
      check(sent.ok && stored(m.room) && crash.tick < 2_000, `early: a crash ${Math.round(crash.tick / 60)} s in counts at once (${JSON.stringify(sent)})`);
    }
    // Every arcade game's own runs, played to their end on time, are never early: the replay always says how long one was.
    if (fair) {
      const { runStillOwesMs } = await import("../src/lib/duel/fairPlay.server");
      const { isPlayable } = await import("../src/lib/duel/catalogue");
      const { buildRoomPuzzles } = await import("../src/lib/duel/generate.server");
      let n = 7;
      const rand = (max: number) => (n = (n * 48_271) % 2_147_483_647) % max;
      const wrong: string[] = [];
      let runs = 0;
      for (const type of (Object.keys(PHONE_LOGS) as PuzzleType[]).filter(isPlayable)) {
        const p = buildRoomPuzzles({ seed: 27_122_026, roundOrder: [type], recent: [], recentBankKeys: new Set() }).puzzles[0]!;
        for (const finger of [() => null, randomPlayer(p, 60, rand)]) {
          const run = honestRun(p, finger, []).at(-1)!;
          const endMs = (run.tick * 1000) / 60;
          const extra = today(p, run.answer, "reveal", 0, 0).extra as Record<string, unknown> | null;
          runs++;
          if (runStillOwesMs(p, { startMs: 0, arrivedMs: endMs + 20 }, extra) > 0) wrong.push(`${type} refused at its own end (${endMs} ms)`);
          if (endMs > 5_000 && runStillOwesMs(p, { startMs: 0, arrivedMs: 1_000 }, extra) <= 0) wrong.push(`${type} taken at 1 s of ${endMs} ms`);
        }
      }
      check(wrong.length === 0 && runs > 100, `early: ${runs} runs of every arcade game count from their own end and not before (${wrong.join("; ") || "all"})`);
    }
  });

  const { fns, age } = phones;
  type Move = readonly [who: string, answer: string, atMs: number, claim: number];
  const playRound = async (room: string, round: number, here: readonly string[], moves: readonly Move[]) => {
    const p = await until(room, here, (x) => x.phase === "puzzle" && x.round === round);
    if (p.phase !== "puzzle" || p.round !== round) throw new Error(`game ${round} never started (${JSON.stringify(p)})`);
    for (const [who, answer, atMs, claim] of moves) {
      at(room, atMs);
      const sent = await submit(room, who, answer, claim, round);
      if (!sent.ok) throw new Error(`game ${round}: refused (${JSON.stringify(sent)})`);
    }
    await until(room, here, (x) => x.phase === "result");
  };
  const settle = async (m: { id: string; room: string }, who: readonly string[]) => {
    await until(m.room, who, () => false);
    const out = (await call(fns.ratedSettleFn, { matchId: m.id }, userToken(who[0]!))) as { result?: { winner?: string } };
    // A match level on games may be stored as a draw, with what the points and then the time say kept beside it.
    return (out.result as { tiebreak?: string } | undefined)?.tiebreak ?? out.result?.winner;
  };

  await section("tie", async () => {
    // Tower is practice only (26 Dec 2026, catalogue.ts PRACTICE_ONLY_TYPES), so no recorded match holds it: another puzzle here.
    const SECOND = "tubes" as const;
    const second = dealOf(SECOND)!;
    const beatRun = dealOf("beat")!;
    const secondMs = puzzleTimeLimitMs(second.puzzle);
    const beatMs = puzzleTimeLimitMs(beatRun.puzzle);
    // The audit's case: the same Tempo run from both, one phone claiming no time was used, and a game each way.
    const landed = beatMs - 3_000;
    const level = async (claimA: number, claimB: number) => {
      const m = await begin(["beat", SECOND, SECOND]);
      await playRound(m.room, 1, [m.a, m.b], [[m.a, beatRun.answer, landed, claimA], [m.b, beatRun.answer, landed, claimB]]);
      await playRound(m.room, 2, [m.a, m.b], [[m.a, second.answer, 50_000, secondMs - 50_000], [m.b, "", secondMs, 0]]);
      await playRound(m.room, 3, [m.a, m.b], [[m.a, "", secondMs, 0], [m.b, second.answer, 50_000, secondMs - 50_000]]);
      return { ...m, outcome: await settle(m, [m.a, m.b]) };
    };
    const claimed = await level(4_400, 0);
    check(claimed.outcome === "draw", `tie: the same runs and scores are a draw, whatever time a phone claims for Tempo (${claimed.outcome})`);
    // Nothing done in a game, sent at its start or left to the buzzer: the same.
    {
      const m = await begin(["maze", SECOND, SECOND]);
      const mazeMs = puzzleTimeLimitMs(dealOf("maze")!.puzzle);
      await playRound(m.room, 1, [m.a, m.b], [[m.a, "", 500, mazeMs - 500], [m.b, "", mazeMs, 0]]);
      await playRound(m.room, 2, [m.a, m.b], [[m.a, second.answer, 50_000, secondMs - 50_000], [m.b, "", secondMs, 0]]);
      await playRound(m.room, 3, [m.a, m.b], [[m.a, "", 500, secondMs - 500], [m.b, second.answer, 50_000, secondMs - 50_000]]);
      const outcome = await settle(m, [m.a, m.b]);
      check(outcome === "draw", `tie: an empty answer sent at once saves no match time (${outcome})`);
    }
    // Time still splits a level match when it was really saved: the earlier finishes win it.
    {
      const m = await begin(["maze", SECOND, SECOND]);
      const mazeMs = puzzleTimeLimitMs(dealOf("maze")!.puzzle);
      // The same score at two times: inside one step of the speed points.
      const score = (t: number) => today(second.puzzle, second.answer, "puzzle", t, secondMs - t).score;
      let fast = 50_000;
      while (fast > 30_000 && score(fast - 100) === score(50_000)) fast -= 100;
      await playRound(m.room, 1, [m.a, m.b], [[m.a, "", mazeMs, 0], [m.b, "", mazeMs, 0]]);
      await playRound(m.room, 2, [m.a, m.b], [[m.a, second.answer, fast, secondMs - fast], [m.b, "", secondMs, 0]]);
      await playRound(m.room, 3, [m.a, m.b], [[m.a, "", secondMs, 0], [m.b, second.answer, 50_000, secondMs - 50_000]]);
      const outcome = await settle(m, [m.a, m.b]);
      check(fast < 50_000 && outcome === "a", `tie: level on games and points, ${50_000 - fast} ms really saved still decides it (${outcome})`);
    }
    // The same performance against the same run, live and recorded. On roster games (rankedRoster.ts): a run holding Tempo or
    // Polypotions is no opponent since 1 Jan 2027.
    const [RUN, THEN] = ["pinball", "unblock"] as const;
    const [run, then] = [dealOf(RUN)!, dealOf(THEN)!];
    const [thenMs, over] = [puzzleTimeLimitMs(then.puzzle), puzzleTimeLimitMs(run.puzzle) - 3_000];
    for (const [label, mine, theirs, src] of [
      ["the same play", 0, 4_400, "rated"],
      ["an earlier 200", 0, 0, "old"],
    ] as const) {
      q("DELETE FROM public.mm_runs");
      const live = await begin([RUN, THEN, THEN], src === "old");
      await playRound(live.room, 1, [live.a, live.b], [[live.a, run.answer, over, mine], [live.b, run.answer, over, theirs]]);
      await playRound(live.room, 2, [live.a, live.b], [[live.a, then.answer, 50_000, thenMs - 50_000], [live.b, "", thenMs, 0]]);
      await playRound(live.room, 3, [live.a, live.b], [[live.a, "", thenMs, 0], [live.b, then.answer, 50_000, thenMs - 50_000]]);
      await settle(live, [live.a, live.b]);
      q(`DELETE FROM public.mm_runs WHERE match_id = '${live.id}' AND owner_id <> '${live.b}'`);
      const me = player();
      await call(fns.ratedQueueJoinFn, { format: "bo3", choice: "mixed" }, userToken(me));
      q(`UPDATE public.mm_queue SET joined_at = joined_at - interval '9 seconds' WHERE user_id = '${me}'`);
      const met = await call(fns.ratedQueuePollFn, {}, userToken(me));
      if (!check(met.state === "found" && met.match.kind === "recorded", `tie: ${label}: the run is met (${met.state})`) || met.state !== "found") continue;
      const m = { id: met.match.matchId as string, room: met.match.roomId as string };
      age(m.id);
      await playRound(m.room, 1, [me], [[me, run.answer, over, mine]]);
      await playRound(m.room, 2, [me], [[me, then.answer, 50_000, thenMs - 50_000]]);
      await playRound(m.room, 3, [me], [[me, "", thenMs, 0]]);
      const outcome = await settle(m, [me]);
      check(outcome === "draw", `tie: ${label} against a recorded run dealt ${src === "old" ? "before" : "with"} the rule is a draw, as it is live (${outcome})`);
      const facts = JSON.parse(q(`SELECT jsonb_agg(g->'extra' ? 'placeFact') FROM public.mm_matches, jsonb_array_elements(recorded_games->'games') g WHERE id = '${m.id}'`)) as boolean[];
      check(facts.every(Boolean) && !!extraOf(m.room, 1).placeFact, `tie: ${label}: both sides of a recorded match carry the facts that place a game (${facts.join()})`);
    }
  });

  await section("history", async () => {
    const { perfectAnswer } = await import("./rated-play-answers");
    const { encodeFlowPaths } = await import("../src/lib/duel/flow");
    const { stampLogRev } = await import("../src/lib/duel/brokenLog");
    const { stampPlaceRev, placeFactOf } = await import("../src/lib/duel/placeRule");
    const { encodeTimeline, stripTimeline } = await import("../src/lib/duel/standard/timeline");
    const fairness = ((m) => ("gradeSeen" in m ? m : null))(await import("../src/lib/duel/roomGrade.server"));
    const { buildRoomPuzzles } = await import("../src/lib/duel/generate.server");
    /** What the match stores for this answer, and what today's grade gives the same one. The seen drafts are the record of play. */
    const gradeOf = (puzzle: PuzzleData, sent: string, arrivedMs: number, claim: number, seen: readonly { atMs: number; answer: string }[]) => {
      const receipt = { phase: "puzzle" as const, phaseStartedAt: new Date(1_000_000).toISOString(), nowMs: 1_000_000 + arrivedMs };
      const old = gradeRoomAnswer(puzzle, receipt, sent, claim).graded;
      if (!fairness) return { now: old, old };
      return { now: fairness.gradeSeen(puzzle, { answer: sent, msRemaining: claim, receipt, arrivedMs }, seen.map((c, i) => ({ ...c, seq: i }))).graded, old };
    };
    const dealt = (type: PuzzleType, seed = 41): PuzzleData => stampLogRev(stampPlaceRev(buildRoomPuzzles({ seed, roundOrder: [type], recent: [], recentBankKeys: new Set() }).puzzles[0]!));
    const line = (drafts: readonly (readonly [number, string])[]) => drafts.at(-1)![1] + encodeTimeline(drafts.map(([t, draft]) => ({ t, draft })));

    // The audit's table: a right answer for each game, sent whole at the opening and whole at the buzzer.
    const boards = ["tents", "lightup", "shikaku", "trail", "bridges", "kakuro", "fillomino", "nonogram", "flow", "blockparty", "sudoku"] as const;
    const lists = ["tower", "unblock", "push", "tubes", "iceslide", "pairmatch"] as const;
    for (const type of [...boards, ...lists]) {
      const p = dealt(type);
      const limit = puzzleTimeLimitMs(p);
      const right = p.type === "flow" ? encodeFlowPaths(p.solution!) : stripTimeline(perfectAnswer(p) ?? "");
      const bare = gradeOf(p, right, limit, 0, []);
      if (!check(bare.old.isCorrect, `history: ${type}: there is a right answer to send (${bare.old.score})`)) continue;
      const at0 = gradeOf(p, line([[0, right]]), 0, limit, []);
      check((placeFactOf(at0.now.extra)?.at ?? limit) >= 1_000, `history: ${type}: a whole answer at 0 ms isn't placed at ${placeFactOf(at0.now.extra)?.at} ms`);
      if (!(boards as readonly string[]).includes(type)) continue;
      const one = gradeOf(p, line([[limit, right]]), limit, 0, []);
      check(one.now.score === bare.now.score, `history: ${type}: one snapshot earns nothing for a clean history (${one.now.score} v ${bare.now.score} with none)`);
      // Honest: the same board filled over the round, the phone's record arriving as it goes.
      const steps: [number, string][] = [[40, ""], [limit * 0.2, `${right.slice(0, Math.floor(right.length / 2))}`], [limit * 0.4, right.slice(0, -1)], [limit * 0.6, right]];
      const seen = steps.slice(0, -1).map((_, i) => ({ atMs: steps[i]![0] + 300, answer: line(steps.slice(0, i + 1)) })).slice(1);
      const played = gradeOf(p, line(steps), limit * 0.6 + 200, limit * 0.4, seen);
      check(played.now.score === played.old.score && Bun.deepEquals(placeFactOf(played.now.extra), placeFactOf(played.old.extra)), `history: ${type}: a board filled in view grades as today (${played.now.score} v ${played.old.score})`);
      // Honest: the connection drops for the middle 20 s of it, and comes back.
      const dropped = [[limit * 0.3, right.slice(0, -2)], [limit * 0.3 + 8_000, right.slice(0, -1)], [limit * 0.3 + 19_000, right]] as [number, string][];
      const back = gradeOf(p, line([steps[0]!, ...dropped]), limit * 0.3 + 20_000, limit * 0.7 - 19_000, [{ atMs: limit * 0.3 + 100, answer: line([steps[0]!, dropped[0]!]) }]);
      check(back.now.score === back.old.score, `history: ${type}: finished through a 20 s dropout grades as today (${back.now.score} v ${back.old.score})`);
    }

    // A wrong entry the server saw stays in the history, whatever the last one says; and a reload that lost the phone's own record loses nothing.
    {
      const p = dealt("sudoku");
      const limit = puzzleTimeLimitMs(p);
      const right = stripTimeline(perfectAnswer(p)!);
      const swap = (i: number) => { const c = right.split(""); c[i] = c[i] === "1" ? "2" : "1"; return c.join(""); };
      const given = (p as unknown as { givens: number[] }).givens;
      const cell = given.findIndex((g) => !g);
      const wrong = right.includes(",") ? right.split(",").map((d, i) => (i === cell ? (d === "1" ? "2" : "1") : d)).join(",") : swap(cell);
      const seen = [{ atMs: 20_100, answer: line([[50, "x"], [20_000, wrong]]) }];
      const hidden = gradeOf(p, line([[50, "x"], [60_000, right]]), 60_200, limit - 60_000, seen);
      const shown = gradeOf(p, line([[50, "x"], [20_000, wrong], [60_000, right]]), 60_200, limit - 60_000, seen);
      check(hidden.now.score === shown.now.score && shown.now.score === shown.old.score, `history: a wrong entry left out of the last history still counts (${hidden.now.score} v ${shown.old.score} with it; ${hidden.old.score} today)`);
      const reloaded = gradeOf(p, line([[40_000, right.slice(0, -1)], [60_000, right]]), 60_200, limit - 60_000, [{ atMs: 20_100, answer: line([[50, "x"], [20_000, right.slice(0, -2)]]) }]);
      check(reloaded.now.score === reloaded.old.score, `history: a phone that lost its own history in a reload keeps its clean credit (${reloaded.now.score} v ${reloaded.old.score})`);
    }

    // The same words sent at the buzzer: dating them at the start buys nothing.
    for (const type of ["wordsmith", "wordhunt", "wordsearch"] as const) {
      const p = dealt(type);
      const limit = puzzleTimeLimitMs(p);
      const words = stripTimeline(perfectAnswer(p)!);
      const early = gradeOf(p, line([[0, words]]), limit, 0, []);
      const end = gradeOf(p, line([[limit, words]]), limit, 0, []);
      const window = gradeOf(p, line([[limit - 22_500, words]]), limit, 0, []);
      check(early.old.score > end.old.score && early.now.score === window.old.score, `history: ${type}: words first seen at the buzzer aren't dated at the start (${early.now.score}; ${early.old.score} today, ${end.old.score} at the buzzer)`);
    }
    // Round Trip: every join dated at zero, first seen a second before the buzzer (74 of 75 s until the level pace, 2 Jan 2027).
    {
      const p = dealt("roundtrip");
      const sent = perfectAnswer(p)!;
      const zero = sent.replace(/@\d+/g, "@0");
      const limit = puzzleTimeLimitMs(p);
      const r = gradeOf(p, zero, limit - 1_000, 1_000, []);
      check((placeFactOf(r.now.extra)?.at ?? 0) >= limit - 25_000 && r.now.score < r.old.score, `history: roundtrip: joins first seen at ${limit / 1000 - 1} s aren't placed at 0 (${placeFactOf(r.now.extra)?.at} ms, ${r.now.score}; ${r.old.score} today)`);
      const last = Number(sent.split("@").at(-1));
      const live = gradeOf(p, sent, last + 200, 75_000 - last, [{ atMs: 300, answer: sent.split(",").slice(0, 1).join(",") }]);
      check(live.now.score === live.old.score, `history: roundtrip: a loop drawn in view grades as today (${live.now.score} v ${live.old.score})`);
    }
    // One millisecond more of delay never costs a step: the claim is held to the allowance, not dropped to the receipt.
    {
      const p = dealOf("tower")!;
      const sent = p.answer;
      const limit = puzzleTimeLimitMs(p.puzzle);
      const at = (ms: number) => gradeOf(p.puzzle, sent, ms, limit - 45_000, [{ atMs: 200, answer: "" }]).now;
      const [on, over, slow] = [at(46_500), at(46_501), at(47_500)];
      const placed = (g: typeof on) => placeFactOf((g.extra)) ?? null;
      check(on.score === over.score && Math.abs(on.storedMs - over.storedMs) <= 1 && over.storedMs - slow.storedMs <= 1_000, `history: 1 ms more delay moves a finish by 1 ms (${on.score}/${on.storedMs} v ${over.score}/${over.storedMs}; ${JSON.stringify(placed(over))})`);
    }
  });

  await section("attempts", async () => {
    const ask = async (room: string, who: string, moves: string) => (await call(duel.checkMovesFn, { roomId: room, roundNumber: 1, moves }, userToken(who))) as Record<string, unknown> | null;
    /** The code with the fewest slips opened that settle it: the log of a player who had read them all on the side. */
    const safeBest = (p: PuzzleData): string => {
      const code = `T${(p as { combination?: number[] }).combination!.map((d) => String(d).padStart(2, "0")).join("")}|`;
      const sets = Array.from({ length: 32 }, (_, k) => [..."abcde"].filter((_, i) => k & (1 << i)).join("") + code);
      const score = (log: string) => today(p, log, "puzzle", 40_000, 0).score;
      return sets.reduce((best, log) => (score(log) > score(best) ? log : best));
    };
    // What a player could learn on the side, and the answer it would then send as if it had known all along.
    const cases: { type: PuzzleType; probe: (p: PuzzleData) => string; right: (p: PuzzleData, answer: string) => string }[] = [
      { type: "codebreaker", probe: () => "cb1:1111@5000,2222@9000,3333@13000", right: (_p, answer) => answer },
      { type: "swapword", probe: () => "0-1,1-2,2-3", right: (_p, answer) => answer },
      { type: "strikeout", probe: () => "0Z,0Q,0J,1Z", right: (_p, answer) => answer },
      { type: "safe", probe: () => "abcde", right: (p) => safeBest(p) },
    ];
    for (const { type, probe, right } of cases) {
      const deal = dealOf(type)!;
      const limit = puzzleTimeLimitMs(deal.puzzle);
      const sent = right(deal.puzzle, deal.answer);
      const clean = today(deal.puzzle, sent, "puzzle", 40_000, limit - 40_000);
      const asked = today(deal.puzzle, probe(deal.puzzle), "puzzle", 40_000, limit - 40_000);
      const m = await begin([type, "maze", "tower"]);
      at(m.room, 15_000);
      check((await ask(m.room, m.a, probe(deal.puzzle))) !== null, `attempts: ${type}: the marks come back for the first tries`);
      at(m.room, 20_000);
      const elsewhere = await ask(m.room, m.a, sent);
      check(elsewhere === null, `attempts: ${type}: a list that leaves those tries out gets no marks`);
      at(m.room, 40_000);
      await submit(m.room, m.a, sent, limit - 40_000);
      const got = scoreOf(m.room, 1, 1);
      if (type === "safe") check(got < clean.score && Number(extraOf(m.room, 1).extraKeys ?? -1) >= 2, `attempts: safe: an answer that leaves out slips it opened pays for their keys (${got}, ${JSON.stringify(extraOf(m.room, 1).extraKeys)} extra; ${clean.score} for the answer alone)`);
      else check(got === asked.score && got < clean.score, `attempts: ${type}: an answer that leaves them out is graded on the tries kept (${got}; ${clean.score} for the answer alone)`);

      // Honest: each step asked as it is played, one asked twice, one arriving late; then the finish.
      const h = await begin([type, "maze", "tower"]);
      const steps = type === "codebreaker" ? ["cb1:1111@5000", `cb1:1111@5000,${deal.answer.slice(4)}`.replace(/@\d+$/, "@30000")]
        : type === "safe" ? ["a", "ab", "abc", "abcd", deal.answer]
        : (deal.answer.includes("\u001e") ? deal.answer.split("\u001e")[0]! : deal.answer).split(",").map((_, i, all) => all.slice(0, i + 1).join(","));
      at(h.room, 25_000);
      for (const s of steps) check((await ask(h.room, h.a, s)) !== null && (await ask(h.room, h.a, s)) !== null && (await ask(h.room, h.a, steps[0]!)) !== null, `attempts: ${type}: each try is answered, and so are a retry and a late one`);
      at(h.room, 40_000);
      await submit(h.room, h.a, steps.at(-1)!, limit - 40_000);
      const want = today(deal.puzzle, steps.at(-1)!, "puzzle", 40_000, limit - 40_000).score;
      check(scoreOf(h.room, 1, 1) === want, `attempts: ${type}: played in view, it grades as today (${scoreOf(h.room, 1, 1)} v ${want})`);
    }
    // Strikeout takes a word that isn't one back out of its list: that is no other list.
    {
      const m = await begin(["strikeout", "maze", "tower"]);
      const len = (dealOf("strikeout")!.puzzle as unknown as { words: string[] }).words[1]!.length;
      at(m.room, 10_000);
      await ask(m.room, m.a, "0Z");
      const refused = await ask(m.room, m.a, `0Z,1${"X".repeat(len)}`);
      const on = await ask(m.room, m.a, "0Z,0Q");
      check(refused?.["last"] === "notword" && on !== null, `attempts: strikeout: a refused word taken back out of the list changes nothing (${JSON.stringify(refused?.["last"])}, ${on !== null})`);
    }
    // Word Thief: words tried on the side and left out of the log still cost their lock.
    {
      const deal = dealOf("wordthief")!;
      const limit = puzzleTimeLimitMs(deal.puzzle);
      const moves = deal.answer.slice(4).split(",");
      const firstMs = Number(moves[0]!.split("@")[1]);
      const m = await begin(["wordthief", "maze", "tower"]);
      at(m.room, 60_000);
      const side = `wt1:QQQ@${firstMs - 300}`;
      check((await ask(m.room, m.a, side)) !== null, "attempts: wordthief: a wrong word is answered");
      check((await ask(m.room, m.a, deal.answer)) !== null, "attempts: wordthief: its board still comes back after a reload emptied the phone's list");
      await submit(m.room, m.a, deal.answer, limit - 60_000);
      const both = today(deal.puzzle, `${side},${moves.join(",")}`, "puzzle", 60_000, limit - 60_000);
      const alone = today(deal.puzzle, deal.answer, "puzzle", 60_000, limit - 60_000);
      const kept = Number(q(`SELECT errors FROM public.round_results WHERE duel_id = '${m.room}' AND player_slot = 1 AND round_number = 1`));
      check(kept > 0 && (alone.errors ?? 0) === 0 && scoreOf(m.room, 1, 1) <= alone.score, `attempts: wordthief: a wrong word left out of the log is still in it (${kept} refused, ${scoreOf(m.room, 1, 1)}; ${both.score}, and ${alone.score} without)`);
    }
  });

  await section("deal", async () => {
    const { createClient } = await import("@supabase/supabase-js");
    const { INTRO_WAIT_MS } = await import("../src/lib/duel/types");
    const device = (who: string) => createClient(process.env["SUPABASE_URL"]!, ANON_KEY, { auth: { persistSession: false, autoRefreshToken: false }, global: { headers: { Authorization: `Bearer ${userToken(who)}` } } });
    const readable = async (who: string, room: string) =>
      ((await device(who).from("duel_round_puzzles").select("round_number, puzzle").eq("duel_id", room).order("round_number")).data ?? []) as { round_number: number; puzzle: PuzzleData }[];
    const intro = async (types: readonly PuzzleType[], old = false) => {
      const [a, b] = [player(), player()];
      const m = await pair(a, b);
      setGames(m.room, types, old);
      const p = await until(m.room, [a, b], (x) => x.phase === "intro" && x.round === 1);
      if (p.phase !== "intro") throw new Error(`no intro (${JSON.stringify(p)})`);
      q(`UPDATE public.duels SET phase_started_at = now() WHERE id = '${m.room}'`);
      return { ...m, a, b };
    };
    const m = await intro(["pairmatch", "spotdiff", "maze"]);
    const early = await readable(m.a, m.room);
    check(early.length === 0, `deal: nothing of the board can be read while the intro waits for Ready (${early.length} rounds)`);
    const { data: briefs } = await device(m.a).from("duel_round_briefs" as never).select("brief").eq("duel_id", m.room);
    const brief = ((briefs ?? []) as { brief: Record<string, unknown> }[])[0]?.brief ?? {};
    check(brief["type"] === "pairmatch" && !("cards" in brief), `deal: the intro is told which game it is and none of its cards (${Object.keys(brief).join()})`);
    // Both ready: the 3-2-1 begins, and the board is there for it.
    for (const who of [m.a, m.b]) await call(duel.readyUpFn, { roomId: m.room, roundNumber: 1 }, userToken(who));
    const counted = await readable(m.a, m.room);
    check(phaseOf(m.room).phase === "intro" && counted.length === 1 && "cards" in counted[0]!.puzzle, `deal: the board is out for the whole of the 3-2-1 (${phaseOf(m.room).phase}, ${counted.length})`);
    check((await readable(player(), m.room)).length === 0, "deal: a player outside the match still reads nothing");
    // Nobody presses Ready: the countdown begins by itself, and so does the board.
    const slow = await intro(["spotdiff", "maze", "tower"]);
    q(`UPDATE public.duels SET phase_started_at = now() - interval '${INTRO_WAIT_MS - 1_500} milliseconds' WHERE id = '${slow.room}'`);
    const before = (await readable(slow.a, slow.room)).length;
    q(`UPDATE public.duels SET phase_started_at = now() - interval '${INTRO_WAIT_MS + 20} milliseconds' WHERE id = '${slow.room}'`);
    check(before === 0 && (await readable(slow.a, slow.room)).length === 1, "deal: with nobody ready it is out when the count starts by itself");
    // A phone builds these from the intro on.
    const built = await intro(["swing", "maze", "tower"]);
    check((await readable(built.a, built.room)).length === 1, "deal: a course the phone builds in the intro is there from its start");
    const older = await intro(["pairmatch", "maze", "tower"], true);
    check((await readable(older.a, older.room)).length === 1, "deal: a match dealt before the rule reads its round from the intro, as it did");

    // Every game's intro says the same from its brief as from its deal, and the brief carries none of the deal.
    const { isPlayable } = await import("../src/lib/duel/catalogue");
    const { GAME_DISPLAY_NAMES } = await import("../src/lib/duel/gameNames");
    const { buildRoomPuzzles } = await import("../src/lib/duel/generate.server");
    const { splitPuzzle } = await import("../src/lib/duel/secrets");
    const { loadGameDef } = await import("../src/lib/duel/gameLoader");
    const { levelOfPuzzle, puzzleLevel } = await import("../src/lib/levels/levels");
    const types = (Object.keys(GAME_DISPLAY_NAMES) as PuzzleType[]).filter(isPlayable);
    const pubs = types.map((t) => splitPuzzle(buildRoomPuzzles({ seed: 7, roundOrder: [t], recent: [], recentBankKeys: new Set() }).puzzles[0]!).pub);
    const made = JSON.parse(q(`SELECT jsonb_agg(public.round_brief(e) ORDER BY i) FROM jsonb_array_elements($j$${JSON.stringify(pubs)}$j$::jsonb) WITH ORDINALITY AS x(e, i)`)) as PuzzleData[];
    const wrong: string[] = [];
    for (const [i, type] of types.entries()) {
      const def = (await loadGameDef(type)) as { introLine?: (p: PuzzleData) => string | null } | null;
      const says = (p: PuzzleData) => {
        try {
          return JSON.stringify([def?.introLine?.(p) ?? null, puzzleTimeLimitMs(p), puzzleLevel(p), levelOfPuzzle(p), (p as { descending?: boolean }).descending ?? null]);
        } catch (err) {
          return `threw ${String(err)}`;
        }
      };
      if (says(made[i]!) !== says(pubs[i]!)) wrong.push(`${type}: ${says(made[i]!)} v ${says(pubs[i]!)}`);
      if ("seed" in made[i]! || JSON.stringify(made[i]).length > 420) wrong.push(`${type}: its brief is ${JSON.stringify(made[i]).slice(0, 200)}`);
    }
    check(wrong.length === 0 && types.length > 90, `deal: all ${types.length} games' intros read the same from a brief with no deal in it (${wrong.slice(0, 4).join(" | ")})`);
  });

  await section("seen", async () => {
    const { createClient } = await import("@supabase/supabase-js");
    const { createDealtMatchRoom } = await import("../src/lib/rated/rated.server");
    const { contentKey } = await import("../src/lib/duel/contentKey");
    const { dealOne } = await import("../src/lib/duel/generate.server");
    const { splitPuzzle } = await import("../src/lib/duel/secrets");
    const { logicDec22Entry } = await import("../src/lib/duel/logicDec22/deal.server");
    const admin = createClient(process.env["SUPABASE_URL"]!, SERVICE_KEY, { auth: { persistSession: false } }) as never;
    const json = (v: unknown) => `$j$${JSON.stringify(v)}$j$::jsonb`;
    let play = 0;
    const practised = (who: string, puzzles: readonly PuzzleData[]) =>
      q(`SET session_replication_role = replica;
         INSERT INTO public.mm_practice_deals (play_id, user_id, game, puzzle, answer, score, ms_remaining, recorded_at)
         SELECT ${(play += 1000)} + i, '${who}', e ->> 'type', e, '', 0, 0, now() - (i || ' minutes')::interval FROM jsonb_array_elements(${json(puzzles)}) WITH ORDINALITY x(e, i)`);
    const heldOf = (room: string) => JSON.parse(q(`SELECT puzzles_public FROM public.duel_secrets WHERE duel_id = '${room}'`)) as PuzzleData[];
    const match = async (...userIds: string[]) => heldOf((await createDealtMatchRoom(admin, { format: "bo5", choice: "puzzles", userIds, rated: true }, Date.now())).id);
    const keys = (puzzles: readonly PuzzleData[]) => puzzles.map(contentKey).filter((k): k is string => k !== null);

    // A mirror is the same board: Mosaic's and Box Six's whole banks, in every way they are shown.
    const all = (type: PuzzleType) => {
      const base = dealOne(type, { bankSeed: 1 });
      const { size } = logicDec22Entry(base, "normal", 0);
      return Array.from({ length: size }, (_, i) => logicDec22Entry(base, "normal", i).puzzle);
    };
    // 2 Jan 2027: rooms deal Mosaic from a few thousand pictures; the 16 before it are a bank small enough to meet whole.
    const before = <T,>(fn: () => T): T => withDealOptions({ pins: ["preLevelPace"] }, fn);
    const mosaics = before(() => all("nonogram"));
    const pictures = new Set(mosaics.map((p) => (p as { picture?: string }).picture));
    check(mosaics.length > pictures.size && new Set(keys(mosaics)).size === pictures.size, `seen: a mirrored Mosaic is the same picture (${mosaics.length} ways, ${pictures.size} pictures, ${new Set(keys(mosaics)).size} boards)`);

    // Player A has practised 60 deals of each game drawn from a bank (Mosaic, the smallest, all but three pictures).
    const banked = ["sudoku", "tents", "trail", "shikaku", "lightup", "bridges", "fillomino", "push", "rings", "laser", "flow", "blockparty", "unblock", "iceslide", "pipes", "wordsmith", "wordhunt", "letterwheel", "swapword", "strikeout", "codebreaker", "wordsearch", "safe"] as PuzzleType[];
    const [a, b, c] = [player(), player(), player()];
    const left = new Set([...pictures].slice(0, 3));
    const known = [...banked.flatMap((t) => Array.from({ length: 60 }, (_, i) => dealOne(t, { bankSeed: 900 + i }))), ...mosaics.filter((p) => !left.has((p as { picture?: string }).picture))];
    for (let i = 0; i < known.length; i += 300) practised(a, known.slice(i, i + 300));
    const met = new Set(keys(known));
    const dealt = [] as PuzzleData[];
    for (let i = 0; i < 12; i++) dealt.push(...(await Promise.all([match(b, a), match(b, a), match(a, b), match(b, a)])).flat());
    const again = dealt.filter((p) => met.has(contentKey(p) ?? ""));
    const drawn = dealt.filter((p) => banked.includes(p.type) || p.type === "nonogram").length;
    check(drawn > 30 && again.length === 0, `seen: of ${drawn} bank boards dealt to a player with 60 practice runs of each, whichever seat, none was one of them (${again.length}: ${[...new Set(again.map((p) => p.type))].join()})`);

    // Every board of a bank met: the match is still dealt, on the one met longest ago.
    const { seenContent, unseenRounds } = await import("../src/lib/rated/seenContent.server");
    practised(c, mosaics);
    const seen = await seenContent(admin, [c], ["nonogram"]);
    const oldest = [...seen].sort((x, y) => y[1] - x[1])[0]![0];
    const draws = Array.from({ length: 8 }, (_, i) => unseenRounds([mosaics[i]!], seen, 77 + i, (t, s) => before(() => dealOne(t, { bankSeed: s })))[0]!);
    check(seen.size === pictures.size && draws.filter((p) => contentKey(p) === oldest).length >= 6, `seen: with every picture met, the one met longest ago comes back (${draws.map((p) => (p as { picture?: string }).picture).join()})`);

    // Every mode counts: a room they sat in, Play again's game before it, and a Daily.
    const d = player();
    const room = await createDealtMatchRoom(admin, { format: "bo3", choice: "puzzles", userIds: [d, b], rated: true }, Date.now());
    const [x, y] = [dealOne("maze", { bankSeed: 5 }), dealOne("tilegrid", { bankSeed: 6 })].map((p) => splitPuzzle(p).pub);
    q(`UPDATE public.duel_secrets SET puzzles_public = ${json([dealOne("target", { bankSeed: 4 })].map((p) => splitPuzzle(p).pub))} WHERE duel_id = '${room.id}';
       INSERT INTO public.duel_round_puzzles (duel_id, game_index, round_number, puzzle) VALUES ('${room.id}', 0, 1, ${json(x)});
       SET session_replication_role = replica;
       INSERT INTO public.async_rooms (id, kind, opens_at, closes_at, puzzles_public, room_key, round_count, round_order, seed)
       VALUES ('00000000-0000-4000-9000-000000000077', 'daily_puzzle', now(), now() + interval '1 day', ${json([y])}, 'seen-test', 1, '["tilegrid"]', 6);
       INSERT INTO public.async_attempts (room_id, user_id, display_name) VALUES ('00000000-0000-4000-9000-000000000077', '${d}', 'D')`);
    const mine = await seenContent(admin, [d], ["maze", "tilegrid"]);
    check(mine.has(contentKey(x as PuzzleData)!) && mine.has(contentKey(y as PuzzleData)!) && (await seenContent(admin, [c], ["maze", "tilegrid"])).size === 0, `seen: boards from rooms and the Daily count, and only for who played them (${mine.size})`);

    // A recorded opponent: of two runs, a player is given the one on boards they have not met.
    q("DELETE FROM public.mm_runs");
    const runs = [await begin(["maze", "unblock", "unblock"]), await begin(["pairmatch", "commonground", "commonground"])];
    for (const r of runs) {
      for (const round of [1, 2, 3]) await playRound(r.room, round, [r.a, r.b], [[r.a, "", 60_000, 0], [r.b, "", 60_000, 0]]);
      await settle(r, [r.a, r.b]);
      q(`DELETE FROM public.mm_runs WHERE match_id = '${r.id}' AND owner_id <> '${r.b}'`);
    }
    check(q("SELECT count(*) FROM public.mm_runs") === "2", "seen: two recorded runs are waiting");
    for (const [i, r] of runs.entries()) {
      const me = player();
      practised(me, JSON.parse(q(`SELECT puzzles_public FROM public.duels WHERE id = '${r.room}'`)) as PuzzleData[]);
      await call(fns.ratedQueueJoinFn, { format: "bo3", choice: "mixed" }, userToken(me));
      q(`UPDATE public.mm_queue SET joined_at = joined_at - interval '9 seconds' WHERE user_id = '${me}'`);
      const met = await call(fns.ratedQueuePollFn, {}, userToken(me));
      const first = met.state === "found" ? heldOf(met.match.roomId as string)[0]!.type : met.state;
      check(first === (i === 0 ? "pairmatch" : "maze"), `seen: a player who has met one run's boards is given the other run (${first})`);
    }
  });
}
