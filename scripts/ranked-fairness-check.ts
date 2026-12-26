/**
 * ranked-fairness-check (27 Dec 2026; the outside audit docs/audit-dec26/game-fairness.md, "What changes a result"): whole
 * rated matches on a local PostgreSQL 16 with every migration, played by scripted phones through the server functions a
 * phone calls (rated-phones.ts). Each section replays the audit's own case, then the honest player it must not touch.
 *
 * 1. late: a solution found in the reveal, or after the clock with the room still on the puzzle, scores nothing it hadn't
 *    already sent; a slow phone, a lost last packet and a brief disconnect grade as they did.
 * 2. early: an arcade run sent before its own length has passed isn't stored; the same run sent again on time is, whole.
 *    A crash counts at once, in every arcade game.
 */
import { installServerFnPlugin, postgresBin, SERVICE_KEY, ANON_KEY, callServerFn as call, startLocalDb, startRestServer, userToken, type LocalDb, type RestServer } from "./server-fn-harness";
import { phoneToken, ratedPhones } from "./rated-phones";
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
const only = process.argv[2]?.startsWith("--only=") ? process.argv[2].slice(7).split(",") : null;
async function section(name: string, body: () => Promise<void>): Promise<void> {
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
    // Honest: a crash 16 s in ends the run there, and counts the moment it lands.
    {
      const swerve = dealOf("swerve")!.puzzle;
      const crash = honestRun(swerve, () => null, []).at(-1)!;
      const m = await begin(["swerve", "maze", "tower"]);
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

  await section("tie", async () => {
    const { fns, age } = phones;
    const tower = dealOf("tower")!;
    const beatRun = dealOf("beat")!;
    const towerMs = puzzleTimeLimitMs(tower.puzzle);
    const beatMs = puzzleTimeLimitMs(beatRun.puzzle);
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
      return out.result?.winner;
    };
    // The audit's case: the same Tempo run from both, one phone claiming no time was used, and a game each way.
    const landed = beatMs - 3_000;
    const level = async (claimA: number, claimB: number) => {
      const m = await begin(["beat", "tower", "tower"]);
      await playRound(m.room, 1, [m.a, m.b], [[m.a, beatRun.answer, landed, claimA], [m.b, beatRun.answer, landed, claimB]]);
      await playRound(m.room, 2, [m.a, m.b], [[m.a, tower.answer, 50_000, towerMs - 50_000], [m.b, "", towerMs, 0]]);
      await playRound(m.room, 3, [m.a, m.b], [[m.a, "", towerMs, 0], [m.b, tower.answer, 50_000, towerMs - 50_000]]);
      return { ...m, outcome: await settle(m, [m.a, m.b]) };
    };
    const claimed = await level(4_400, 0);
    check(claimed.outcome === "draw", `tie: the same runs and scores are a draw, whatever time a phone claims for Tempo (${claimed.outcome})`);
    // Nothing done in a game, sent at its start or left to the buzzer: the same.
    {
      const m = await begin(["maze", "tower", "tower"]);
      const mazeMs = puzzleTimeLimitMs(dealOf("maze")!.puzzle);
      await playRound(m.room, 1, [m.a, m.b], [[m.a, "", 500, mazeMs - 500], [m.b, "", mazeMs, 0]]);
      await playRound(m.room, 2, [m.a, m.b], [[m.a, tower.answer, 50_000, towerMs - 50_000], [m.b, "", towerMs, 0]]);
      await playRound(m.room, 3, [m.a, m.b], [[m.a, "", 500, towerMs - 500], [m.b, tower.answer, 50_000, towerMs - 50_000]]);
      const outcome = await settle(m, [m.a, m.b]);
      check(outcome === "draw", `tie: an empty answer sent at once saves no match time (${outcome})`);
    }
    // Time still splits a level match when it was really saved: the earlier finishes win it.
    {
      const m = await begin(["maze", "tower", "tower"]);
      const mazeMs = puzzleTimeLimitMs(dealOf("maze")!.puzzle);
      // The same score at two times: inside one step of the speed points.
      const score = (t: number) => today(tower.puzzle, tower.answer, "puzzle", t, towerMs - t).score;
      let fast = 50_000;
      while (fast > 30_000 && score(fast - 100) === score(50_000)) fast -= 100;
      await playRound(m.room, 1, [m.a, m.b], [[m.a, "", mazeMs, 0], [m.b, "", mazeMs, 0]]);
      await playRound(m.room, 2, [m.a, m.b], [[m.a, tower.answer, fast, towerMs - fast], [m.b, "", towerMs, 0]]);
      await playRound(m.room, 3, [m.a, m.b], [[m.a, "", towerMs, 0], [m.b, tower.answer, 50_000, towerMs - 50_000]]);
      const outcome = await settle(m, [m.a, m.b]);
      check(fast < 50_000 && outcome === "a", `tie: level on games and points, ${50_000 - fast} ms really saved still decides it (${outcome})`);
    }
    // The same performance against the same run, live and recorded.
    for (const [label, mine, theirs, src] of [
      ["the same play", 0, 4_400, "rated"],
      ["an earlier 200", 0, 0, "old"],
    ] as const) {
      q("DELETE FROM public.mm_runs");
      const live = await begin(["beat", "tower", "tower"], src === "old");
      await playRound(live.room, 1, [live.a, live.b], [[live.a, beatRun.answer, landed, mine], [live.b, beatRun.answer, landed, theirs]]);
      await playRound(live.room, 2, [live.a, live.b], [[live.a, tower.answer, 50_000, towerMs - 50_000], [live.b, "", towerMs, 0]]);
      await playRound(live.room, 3, [live.a, live.b], [[live.a, "", towerMs, 0], [live.b, tower.answer, 50_000, towerMs - 50_000]]);
      await settle(live, [live.a, live.b]);
      q(`DELETE FROM public.mm_runs WHERE match_id = '${live.id}' AND owner_id <> '${live.b}'`);
      const me = player();
      await call(fns.ratedQueueJoinFn, { format: "bo3", choice: "mixed" }, userToken(me));
      q(`UPDATE public.mm_queue SET joined_at = joined_at - interval '9 seconds' WHERE user_id = '${me}'`);
      const met = await call(fns.ratedQueuePollFn, {}, userToken(me));
      if (!check(met.state === "found" && met.match.kind === "recorded", `tie: ${label}: the run is met (${met.state})`) || met.state !== "found") continue;
      const m = { id: met.match.matchId as string, room: met.match.roomId as string };
      age(m.id);
      await playRound(m.room, 1, [me], [[me, beatRun.answer, landed, mine]]);
      await playRound(m.room, 2, [me], [[me, tower.answer, 50_000, towerMs - 50_000]]);
      await playRound(m.room, 3, [me], [[me, "", towerMs, 0]]);
      const outcome = await settle(m, [me]);
      check(outcome === "draw", `tie: ${label} against a recorded run dealt ${src === "old" ? "before" : "with"} the rule is a draw, as it is live (${outcome})`);
      const facts = JSON.parse(q(`SELECT jsonb_agg(g->'extra' ? 'placeFact') FROM public.mm_matches, jsonb_array_elements(recorded_games->'games') g WHERE id = '${m.id}'`)) as boolean[];
      check(facts.every(Boolean) && !!extraOf(m.room, 1).placeFact, `tie: ${label}: both sides of a recorded match carry the facts that place a game (${facts.join()})`);
    }
  });
}
