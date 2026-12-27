/**
 * arcade-early-check (load and safety audit L8, Joe's decision of 11 Dec 2026): the early-arrival trial, log only.
 * An arcade run whose answer arrives before its own play could have finished (start + the replay's played length − 2 s)
 * is recorded as `arcade_run_early`; nothing is flagged, regraded, stored on the result or refused.
 *
 * What it proves:
 * - the rule (src/lib/round/wallClock.ts arcadeEarlyArrival): for every active arcade game an honest run that ends on
 *   the buzzer is never early, nor is one 2 s ahead; 3 s ahead is; a run that crashed (extra.endedSeconds) is judged on
 *   its own length; puzzles and runs with no start are never judged;
 * - the recorder writes the event with the numbers only and flags nothing; the room, practice and async (Daily,
 *   challenges, Score Attack) submits call it after grading, without touching the stored result;
 * - the event is on the server's list (never the phone's), and on a local PostgreSQL 16 with every migration applied
 *   the analytics constraint takes it and keeps every earlier event; a recorded event lands with its numbers.
 */
import { readFileSync } from "node:fs";

import { SERVICE_KEY, postgresBin, startLocalDb, startRestServer, type LocalDb, type RestServer } from "./server-fn-harness";

let passes = 0;
const failures: string[] = [];
function check(ok: boolean, label: string): void {
  if (ok) passes++;
  else failures.push(label);
  if (!ok) console.log(`FAIL ${label}`);
}
const src = (p: string) => readFileSync(p, "utf8");

const w = await import("../src/lib/round/wallClock");
const { puzzleRunMs } = await import("../src/lib/duel/catalogue");
const { ACTIVE_ARCADE_GAMES } = await import("../src/lib/arcade/arcadeFxGames.renderer");

/* ------------------------------------------------------------------ 1. the rule */
check(w.EARLY_SLACK_MS === 2_000, "the line: the run's own length less 2 s");
let honest = 0;
const timed = ACTIVE_ARCADE_GAMES.filter((t) => puzzleRunMs({ type: t } as never) !== null);
for (const t of timed) {
  const p = { type: t } as never;
  const run = puzzleRunMs(p)!;
  const start = 1_000_000;
  const onBuzzer = w.arcadeEarlyArrival(p, start, start + run)!;
  const twoAhead = w.arcadeEarlyArrival(p, start, start + run - 2_000)!;
  const threeAhead = w.arcadeEarlyArrival(p, start, start + run - 3_000)!;
  if (onBuzzer.earlyMs === 0 && twoAhead.earlyMs === 0 && threeAhead.earlyMs === 1_000) honest++;
  else check(false, `${t}: on the buzzer and 2 s ahead aren't early, 3 s ahead is 1 s early (${onBuzzer.earlyMs}, ${twoAhead.earlyMs}, ${threeAhead.earlyMs})`);
}
check(timed.length >= 20 && honest === timed.length, `every active arcade game with a clock (${timed.length}): honest arrivals are never early`);
const breaker = { type: "breaker" } as never;
check(
  w.arcadeEarlyArrival(breaker, 0, 21_000, { endedSeconds: 20 })?.earlyMs === 0 &&
    w.arcadeEarlyArrival(breaker, 0, 15_000, { endedSeconds: 20 })?.earlyMs === 3_000 &&
    w.arcadeEarlyArrival(breaker, 0, 15_000, { endedSeconds: 20 })?.playedMs === 20_000,
  "a run that crashed at 20 s is judged on its 20 s: arriving at 21 s isn't early, at 15 s is 3 s early",
);
check(
  w.arcadeEarlyArrival(breaker, 0, 100, { endedSeconds: 9_999 })?.playedMs === puzzleRunMs(breaker),
  "a played length is never taken past the run's own length",
);
check(
  w.arcadeEarlyArrival({ type: "sudoku" } as never, 0, 1) === null && w.arcadeEarlyArrival(breaker, undefined, 5) === null && w.arcadeEarlyArrival(breaker, Number.NaN, 5) === null,
  "puzzles, and runs with no start, are never judged",
);

/* ------------------------------------------------------------------ 2. the recorder and the wiring */
const ws = src("src/lib/round/wallClock.server.ts");
const early = ws.slice(ws.indexOf("export function noteEarlyArcadeRun"));
check(/event: "arcade_run_early"/.test(early) && !/flag/i.test(early.replace(/\/\*\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "")), "the recorder records arcade_run_early and flags nothing");
check(/props: \{ run_ms: reading\.runMs, played_ms: reading\.playedMs, early_ms: reading\.earlyMs \}/.test(early), "the event carries three numbers only");
const duel = src("src/lib/duel/duel.functions.ts");
const submit = duel.slice(duel.indexOf("export const submitAnswerFn"), duel.indexOf("export const", duel.indexOf("export const submitAnswerFn") + 10));
// Changed 27 Dec 2026 (Joe's standing rule): #1001 keeps the whole grade in `grade` until the run is over, so the note reads grade.graded.extra; before: graded.extra.
check(/gradeRoomAnswer\([\s\S]*?noteEarlyArcadeRun\(\{ mode: "room", puzzle, startMs: room\.phase_started_at[\s\S]*?extra: grade\.graded\.extra[\s\S]*?insertRoundResult\(client, \{[\s\S]*?\.\.\.resultColumns\(graded\)/.test(submit), "a room's answer is noted after grading, and the stored result is the grade unchanged");
const practice = src("src/lib/duel/practice.functions.ts");
check(/gradePracticeRun\([\s\S]*?noteEarlyArcadeRun\(\{ mode: "practice", puzzle, startMs: practiceStartMs\(\{ dealtAt, startAt, nowMs \}\), nowMs, extra:/.test(practice), "a practice run is noted after grading, from the server's start");
const asyncSrc = src("src/lib/duel/asyncRoom.server.ts");
check(/updateOpenAsyncResult\([\s\S]*?noteEarlyArcadeRun\(\{\s*mode: asyncMode\(room\.kind\),\s*puzzle,\s*startMs: startedAt,/.test(asyncSrc), "a Daily, challenge or Score Attack run is noted after it is stored, from the player's own stored start");
const { ANALYTICS_EVENTS, CLIENT_EVENTS } = await import("../src/lib/analytics/events");
check((ANALYTICS_EVENTS as readonly string[]).includes("arcade_run_early") && !(CLIENT_EVENTS as readonly string[]).includes("arcade_run_early"), "the event is the server's: on the list, never taken from the phone");

/* ------------------------------------------------------------------ 3. on PostgreSQL */
if (!postgresBin()) {
  if (process.env.CI) check(false, "no PostgreSQL binaries on CI");
  else console.log("NOTE arcade-early-check: no PostgreSQL binaries here; the database part skipped");
} else {
  let db: LocalDb | null = null;
  let rest: RestServer | null = null;
  const saved = { url: process.env["SUPABASE_URL"], role: process.env["SUPABASE_SERVICE_ROLE_KEY"] };
  try {
    db = startLocalDb("arcade-early-");
    check(db.failed === null, `every migration applies (${JSON.stringify(db.failed)})`);
    const q = (sql: string): string => {
      const out = db!.psql(sql);
      if (!out.ok) throw new Error(`psql: ${out.err}`);
      return out.out;
    };
    check(
      q(`SELECT count(*) FROM pg_constraint WHERE conname = 'events_event_check' AND pg_get_constraintdef(oid) LIKE '%arcade_run_early%' AND pg_get_constraintdef(oid) LIKE '%arcade_run_slow%' AND pg_get_constraintdef(oid) LIKE '%app_opened%'`) === "1",
      "analytics keeps every event and adds arcade_run_early",
    );
    rest = await startRestServer(db.socketDir);
    process.env["SUPABASE_URL"] = rest.url;
    process.env["SUPABASE_SERVICE_ROLE_KEY"] = SERVICE_KEY;
    const { noteEarlyArcadeRun } = await import("../src/lib/round/wallClock.server");
    const { flushAnalytics } = await import("../src/lib/data/events.server");
    const run = puzzleRunMs(breaker)!;
    const noted = noteEarlyArcadeRun({ mode: "practice", puzzle: breaker, startMs: 0, nowMs: 10_000 });
    const quiet = noteEarlyArcadeRun({ mode: "practice", puzzle: breaker, startMs: 0, nowMs: run });
    await flushAnalytics();
    const rows = q(`SELECT string_agg(concat_ws('|', game, mode, props->>'run_ms', props->>'played_ms', props->>'early_ms'), ';') FROM analytics.events WHERE event = 'arcade_run_early'`);
    check(noted && !quiet && rows === `breaker|practice|${run}|${run}|${run - 2_000 - 10_000}`, `an early run lands with its numbers, an honest one records nothing (${rows})`);
  } catch (err) {
    check(false, `database part ran (${err instanceof Error ? err.message : String(err)})`);
  } finally {
    if (saved.url) process.env["SUPABASE_URL"] = saved.url;
    else delete process.env["SUPABASE_URL"];
    if (saved.role) process.env["SUPABASE_SERVICE_ROLE_KEY"] = saved.role;
    else delete process.env["SUPABASE_SERVICE_ROLE_KEY"];
    await rest?.stop();
    db?.stop();
  }
}

console.log(`arcade-early-check: ${passes} passed, ${failures.length} failed`);
if (failures.length) {
  console.log("FAIL");
  process.exit(1);
}
