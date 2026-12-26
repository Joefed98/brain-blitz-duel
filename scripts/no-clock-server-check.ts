/**
 * no-clock-server-check (25 Dec 2026; docs/build-dec-2026/no-clock/README.md): a no-clock round leaves nothing behind.
 * The real server functions on a local PostgreSQL with every migration applied.
 *
 * What it proves:
 * - a no-clock round (solved, shown, or never ended) changes no row in any table but the deal-once fingerprint, the rate
 *   limits and its one analytics event: no play, star, best, crown, gem, challenge, coin, badge, pass, board or rated row;
 * - its reply carries no score, and says solved, the time and the answer;
 * - its deal gives away nothing: the phone's half has no solution, and the mark is only in the sealed half;
 * - every other practice call refuses its deal (grade, the offline queue, the round's start, the same deal again), and
 *   its own end refuses a timed deal, a changed deal and a second answer: neither kind can pass for the other;
 * - only the 47 puzzles are dealt; a deal asked for with a hill mark is an ordinary no-clock deal;
 * - the same player's timed round of the same game still counts exactly as it always has, so the check can see a play.
 *
 *   bun scripts/no-clock-server-check.ts
 */
import { NO_CLOCK_LIMIT_MS } from "../src/lib/duel/noClock";
import { puzzleTimeLimitMs } from "../src/lib/duel/registry";
import { mergePuzzle, splitPuzzle } from "../src/lib/duel/secrets";
import type { PuzzleData } from "../src/lib/duel/types";
import { runReliability, uid } from "./fixtures/reliabilityHarness";
import { noClockSolve, slowed } from "./no-clock-solves";
import { accountToken, callServerFn, userToken } from "./server-fn-harness";

await runReliability("no-clock-server-check", "a no-clock round is never scored, never recorded and never taken for a timed one.", async ({ check, section, q, throws }) => {
  const practice = await import("../src/lib/duel/practice.functions");
  const { unsealRaw, NO_CLOCK_MARK } = await import("../src/lib/duel/practiceSeal.server");
  const { flushAnalytics } = await import("../src/lib/data/events.server");

  const PLAYER = uid(1);
  const GUEST = uid(50);
  q(`INSERT INTO auth.users (id, is_anonymous, email) VALUES ('${PLAYER}', false, 'n1@example.test'), ('${GUEST}', true, NULL)`);
  q(`SELECT public.create_profile('${PLAYER}', 'Unhurried', 1::smallint, DATE '1990-01-01', NULL)`);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  type Any = any;
  const tables = q(`SELECT string_agg(format('%I.%I', schemaname, tablename), ',' ORDER BY 1) FROM pg_tables WHERE schemaname IN ('public', 'analytics', 'economy', 'pass', 'rated')`).split(",");
  /** Every table's row count and contents, as one digest each. */
  const snapshot = () => Object.fromEntries(q(tables.map((t) => `SELECT '${t}' || '=' || count(*) || ':' || coalesce(md5(string_agg(x::text, '|' ORDER BY x::text)), '') FROM ${t} x`).join(" UNION ALL ")).split("\n").map((l) => l.split("=") as [string, string]));
  const changed = (a: Record<string, string>, b: Record<string, string>) => Object.keys(b).filter((t) => a[t] !== b[t]);
  /** What a no-clock round may touch: its spent deal, the rate limits, its one event. */
  const ALLOWED = new Set(["public.practice_graded_deals", "public.rate_limits", "analytics.events"]);

  const dealt = async (type: string, token: string, level = "normal") => {
    const d = (await callServerFn(practice.practiceNoClockDealFn, { type, level }, token)) as Any;
    const raw = (await unsealRaw(d.sealed)) as Any;
    return { d, raw, full: mergePuzzle(d.puzzle, raw) as PuzzleData };
  };
  type Deal = Awaited<ReturnType<typeof dealt>>;
  const end = (x: Deal, answer: string, token: string, shown = false, extra: object = {}) => callServerFn(practice.practiceNoClockEndFn, { puzzle: x.d.puzzle, sealed: x.d.sealed, answer, shown, ...extra }, token) as Promise<Any>;

  const TYPES = ["sudoku", "tower", "numline", "wordhunt", "balltrack", "lightup"];
  for (const [who, token] of [["an account", accountToken(PLAYER)], ["a guest", userToken(GUEST)]] as const)
    await section(`rounds of ${who}`, async () => {
      const before = snapshot();
      const events = Number(q("SELECT count(*) FROM analytics.events"));
      for (const type of TYPES) {
        const x = await dealt(type, token);
        check(x.d.puzzle.timeLimitMs === NO_CLOCK_LIMIT_MS && x.raw[NO_CLOCK_MARK] === 1, `${who}, ${type}: a day on the clock, and the mark in the sealed half`);
        check(!JSON.stringify(x.d.puzzle).includes(NO_CLOCK_MARK) && JSON.stringify(splitPuzzle(x.d.puzzle).pub) === JSON.stringify(x.d.puzzle), `${who}, ${type}: the phone's half holds no answer and no mark`);
        const { start } = (await callServerFn(practice.practiceNoClockStartFn, { sealed: x.d.sealed }, token)) as Any;
        const r = await end(x, slowed(x.full, noClockSolve(x.full), 3 * 3_600_000), token, false, { start });
        check(r.solved === true && typeof r.tookMs === "number" && r.tookMs < 60_000, `${who}, ${type}: solved, in the server's own time (${r.tookMs} ms, whatever the moves claim)`);
        const words = JSON.stringify(Object.keys({ ...r, ...(r.extraJson ? JSON.parse(r.extraJson) : {}) }));
        check(!/score|"parts"|progress"|challenges|playId|hill|coins|msRemaining/i.test(words) || type === "maze", `${who}, ${type}: no score, progress or reward in the reply (${words})`);
        check(!!r.puzzle && JSON.stringify(r.puzzle) !== JSON.stringify(x.d.puzzle), `${who}, ${type}: the answer comes with the end`);
      }
      // Show answer on a blank board, and a round walked away from.
      const y = await dealt("sudoku", token);
      const shown = await end(y, "", token, true);
      check(shown.solved === false && !!shown.puzzle.solution, `${who}: Show answer brings the answer, not a solve`);
      check(await throws(() => end(y, noClockSolve(y.full), token)), `${who}: the answer once shown can't be sent back as a solve`);
      await dealt("tents", token);
      await flushAnalytics();
      const touched = changed(before, snapshot());
      check(touched.every((t) => ALLOWED.has(t)), `${who}: nothing else in the database moved (${touched.join(", ")})`);
      check(Number(q("SELECT count(*) FROM analytics.events")) - events === TYPES.length + 1, `${who}: one event a round that ended`);
      check(q("SELECT count(*) FROM analytics.events WHERE mode = 'practice' AND (event <> 'no_clock_played' OR score IS NOT NULL)") === "0" && q("SELECT count(*) FROM analytics.events WHERE event = 'no_clock_played' AND completed AND duration_ms IS NOT NULL AND props ? 'level'") !== "0", `${who}: each its own kind, with no score (${q("SELECT string_agg(DISTINCT coalesce(mode, '-') || ' ' || event || ' ' || coalesce(score::text, 'no score'), ', ') FROM analytics.events")})`);
    });

  await section("no crossing over", async () => {
    const token = accountToken(PLAYER);
    const before = snapshot();
    const x = await dealt("sudoku", token);
    const best = noClockSolve(x.full);
    const sent = { puzzle: x.d.puzzle, sealed: x.d.sealed };
    check(await throws(() => callServerFn(practice.practiceGradeFn, { ...sent, answer: best, msRemaining: 80_000 }, token)), "a no-clock deal is refused a score");
    const queued = (await callServerFn(practice.practiceGradeQueuedFn, { ...sent, answer: best, msRemaining: 80_000 }, token)) as Any;
    check(queued.status === "rejected" && !queued.puzzle, `the offline queue rejects it (${JSON.stringify(queued)})`);
    check(await throws(() => callServerFn(practice.practiceStartFn, { sealed: x.d.sealed }, token)), "no timed start for it");
    check(await throws(() => callServerFn(practice.practiceSameDealFn, sent, token)), "it isn't dealt again as another round");
    // The mark or the clock taken off on the phone.
    check(await throws(() => callServerFn(practice.practiceGradeFn, { ...sent, puzzle: { ...x.d.puzzle, timeLimitMs: 120_000 }, answer: best, msRemaining: 80_000 }, token)), "nor with its clock put back on the phone");
    check((await end(x, best, token)).solved === true, "after all those refusals its own end still takes it");
    // A timed deal opened as a no-clock one would hand over its answer.
    const timed = (await callServerFn(practice.practiceGenerateFn, { type: "sudoku" }, token)) as Any;
    check(await throws(() => callServerFn(practice.practiceNoClockEndFn, { puzzle: timed.puzzle, sealed: timed.sealed, answer: "", shown: true }, token)), "a timed deal gives no answer to Show answer");
    check(await throws(() => callServerFn(practice.practiceNoClockEndFn, { puzzle: { ...timed.puzzle, timeLimitMs: NO_CLOCK_LIMIT_MS }, sealed: timed.sealed, answer: "", shown: true }, token)), "nor with a day put on its clock");
    for (const type of ["numhunt", "commonground", "wordthief", "minesweeper", "orbit", "swing"]) check(await throws(() => callServerFn(practice.practiceNoClockDealFn, { type }, token)), `${type} is dealt no no-clock round`);
    const hill = (await callServerFn(practice.practiceNoClockDealFn, { type: "sudoku", hill: true } as Any, token)) as Any;
    check(((await unsealRaw(hill.sealed)) as Any).__hill === undefined, "a hill asked for with no clock is no hill");
    await flushAnalytics();
    const touched = changed(before, snapshot());
    check(touched.every((t) => ALLOWED.has(t)), `none of it left a row (${touched.join(", ")})`);
  });

  await section("a timed round still counts", async () => {
    const token = accountToken(PLAYER);
    const before = snapshot();
    const timed = (await callServerFn(practice.practiceGenerateFn, { type: "sudoku" }, token)) as Any;
    const full = mergePuzzle(timed.puzzle, (await unsealRaw(timed.sealed)) as Any) as PuzzleData;
    const r = (await callServerFn(practice.practiceGradeFn, { puzzle: timed.puzzle, sealed: timed.sealed, answer: noClockSolve(full), msRemaining: puzzleTimeLimitMs(full) - 1_000 }, token)) as Any;
    await flushAnalytics();
    const touched = changed(before, snapshot());
    check(r.score >= 175 && r.progress?.starEarned === true && touched.includes("public.practice_plays"), `the timed round scores ${r.score}, earns its star and is seen by this check (${touched.join(", ")})`);
  });
});
