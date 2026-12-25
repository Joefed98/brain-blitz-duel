/**
 * practice-resend-check (stars and notifications audit, 24 Dec 2026; docs/audit-dec24/stars-notifications.md finding
 * 1): a practice run sent more than once. The real server functions on a local PostgreSQL with every migration applied.
 *
 * What it proves:
 * - a run sent again (a lost reply, the offline queue, three sends at once) is one play, whoever plays it;
 * - its reply is the first one's: the stored score, the star it earned, the best it set and the challenges it
 *   completed, whatever clock the second send claims;
 * - a count or a challenge check the first send never finished is finished by the next, once;
 * - another deal is another play, a second answer to a deal is still refused, and a run that earned nothing the first
 *   time earns nothing on the second.
 *
 *   bun scripts/practice-resend-check.ts
 */
import { puzzleTimeLimitMs } from "../src/lib/duel/registry";
import { clearFaults, fault } from "./fixtures/dbFaults";
import { runReliability, uid } from "./fixtures/reliabilityHarness";
import { spec } from "./logic-dec22/lightup";
import { accountToken, callServerFn, userToken } from "./server-fn-harness";

await runReliability("practice-resend-check", "a practice run is one play however often it is sent, and every reply says what it earned.", async ({ check, section, q }) => {
  const practice = await import("../src/lib/duel/practice.functions");
  const { unsealRaw } = await import("../src/lib/duel/practiceSeal.server");
  const { getMyPracticeProgressFn } = await import("../src/lib/practice/progress.functions");

  const USERS = Array.from({ length: 8 }, (_, i) => uid(i + 1));
  const GUEST = uid(50);
  q(`INSERT INTO auth.users (id, is_anonymous, email) VALUES ${USERS.map((u, i) => `('${u}', false, 'r${i}@example.test')`).join(", ")}, ('${GUEST}', true, NULL)`);
  USERS.forEach((u, i) => q(`SELECT public.create_profile('${u}', 'Resend_${i}', ${i}::smallint, DATE '1990-01-01', NULL)`));
  let next = 0;
  const fresh = () => USERS[next++]!;

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  type Any = any;
  const dealt = async (token: string) => {
    const d = (await callServerFn(practice.practiceGenerateFn, { type: "lightup" }, token)) as Any;
    const raw = (await unsealRaw(d.sealed)) as Any;
    const full = { ...d.puzzle, ...(raw.priv ?? raw) };
    const steps = spec.perfect(full) as { answer: string }[];
    return { d, full, best: steps[steps.length - 1]!.answer };
  };
  type Deal = Awaited<ReturnType<typeof dealt>>;
  const send = (x: Deal, answer: string, token: string, left = puzzleTimeLimitMs(x.full) - 1000) =>
    callServerFn(practice.practiceGradeFn, { puzzle: x.d.puzzle, sealed: x.d.sealed, answer, msRemaining: left }, token) as Promise<Any>;
  const queued = (x: Deal, answer: string, token: string, left = puzzleTimeLimitMs(x.full) - 1000) =>
    callServerFn(practice.practiceGradeQueuedFn, { puzzle: x.d.puzzle, sealed: x.d.sealed, answer, msRemaining: left }, token) as Promise<Any>;
  const plays = (u: string) => Number(q(`SELECT count(*) FROM public.practice_plays WHERE user_id = '${u}'`));
  const uncounted = (u: string) => Number(q(`SELECT count(*) FROM public.practice_plays WHERE user_id = '${u}' AND progress_counted_at IS NULL`));
  const paid = (u: string) => q(`SELECT coalesce(sum(amount), 0) FROM public.coin_ledger WHERE user_id = '${u}' AND reason = 'challenge_reward'`);
  /** A breakdown with its keys in order (the database keeps them in its own). */
  const sorted = (json: string) => JSON.stringify(JSON.parse(json), (_, v) => (v && typeof v === "object" && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : 1))) : v));
  const ids = (r: Any) => (r.challenges as { id: string }[]).map((c) => c.id).sort().join();
  const earned = (r: Any) => ({ score: r.score, star: r.progress?.starEarned, best: r.progress?.best, before: r.progress?.previousBest, improved: r.progress?.improved, total: r.progress?.starTotal, challenges: ids(r) });
  const same = (a: Any, b: Any) => JSON.stringify(earned(a)) === JSON.stringify(earned(b));

  for (const [who, u, token] of [["an account", USERS[7]!, accountToken(USERS[7]!)], ["a guest", GUEST, userToken(GUEST)]] as const) {
    await section(`a lost reply, ${who}`, async () => {
      const x = await dealt(token);
      const first = await send(x, x.best, token);
      check(first.score >= 175 && first.progress?.starEarned === true && first.challenges.length > 0, `${who}: the first run earns its star and a challenge (${JSON.stringify(earned(first))})`);
      const second = await queued(x, x.best, token);
      check(plays(u) === 1, `${who}: sent again by the queue, it is one play (${plays(u)})`);
      check(second.status === "graded" && same(first, second), `${who}: and the reply is the first one's (${JSON.stringify(earned(second))})`);
      check(second.playId === first.playId && sorted(second.extraJson) === sorted(first.extraJson), `${who}: the same stored play and breakdown`);
      const late = await queued(x, x.best, token, 1_000);
      check(late.score === first.score && late.msRemaining === first.msRemaining, `${who}: a send that claims another clock is answered the stored score (${late.score}, ${late.msRemaining} ms)`);
      check(plays(u) === 1, `${who}: still one play`);
      const view = (await callServerFn(getMyPracticeProgressFn, undefined, token)) as Any;
      check(view.stars === 1 && view.games.lightup?.classic?.best === first.score, `${who}: one star and that best after a reload`);

      // Another deal is another play; it beats nothing and earns no second star.
      const y = await dealt(token);
      const other = await send(y, y.best, token, 1_000);
      check(plays(u) === 2 && other.progress?.starEarned === false, `${who}: a new deal is a new play (${plays(u)})`);
      const again = await queued(y, y.best, token);
      check(plays(u) === 2 && same(other, again), `${who}: which, sent again, still earned nothing new (${JSON.stringify(earned(again))})`);
    });
  }

  await section("three sends at once", async () => {
    const u = fresh();
    const token = accountToken(u);
    const x = await dealt(token);
    const replies = await Promise.all([send(x, x.best, token), send(x, x.best, token), queued(x, x.best, token)]);
    check(plays(u) === 1 && uncounted(u) === 0, `one play, counted (${plays(u)})`);
    check(replies.every((r) => r.score === replies[0].score && r.progress?.starEarned === true), "every reply says the star was earned");
    const all = new Set(replies.flatMap((r) => (r.challenges as { id: string }[]).map((c) => c.id)));
    const done = q(`SELECT coalesce(string_agg(challenge_id, ',' ORDER BY challenge_id), '') FROM public.practice_challenge_progress WHERE user_id = '${u}' AND completed_at IS NOT NULL`);
    check([...all].sort().join() === done && done !== "", `their challenges are the ones stored (${done})`);
  });

  await section("a better run after a worse one", async () => {
    const token = accountToken(USERS[6]!);
    const a = await dealt(token);
    const low = await send(a, "", token);
    const b = await dealt(token);
    const high = await send(b, b.best, token);
    const again = await queued(b, b.best, token);
    check(high.progress?.previousBest === low.score && high.progress?.improved === true, `the better run beats ${low.score}`);
    check(same(high, again), `and says so again when it is sent again (${JSON.stringify(earned(again))})`);
    const oldAgain = await queued(a, "", token);
    check(oldAgain.score === low.score && oldAgain.progress?.starEarned === false && oldAgain.progress?.improved === false, "the worse run, sent again, claims nothing of the better one's");
  });

  await section("a second answer", async () => {
    const u = fresh();
    const token = accountToken(u);
    const x = await dealt(token);
    await send(x, "", token);
    const refused = await queued(x, x.best, token);
    check(refused.status === "rejected" && refused.reason === "graded" && plays(u) === 1, "is refused, and stores nothing");
  });

  await section("a first send whose count failed", async () => {
    const u = fresh();
    const token = accountToken(u);
    const x = await dealt(token);
    fault({ on: "rpc/practice_record_play" });
    const first = await send(x, x.best, token);
    clearFaults();
    check(first.progress?.pending === true && uncounted(u) === 1, "it is stored and still to be counted");
    const second = await queued(x, x.best, token);
    check(plays(u) === 1 && uncounted(u) === 0 && second.progress?.starEarned === true, "sent again, it is counted then, once, with its star");
  });

  await section("a first send that stopped before its challenges", async () => {
    const u = fresh();
    const token = accountToken(u);
    const x = await dealt(token);
    fault({ on: "rpc/challenge_record" });
    fault({ on: "rpc/practice_keep_challenges" });
    const first = await send(x, x.best, token);
    clearFaults();
    check(first.challenges.length === 0, "no challenge was recorded");
    const second = await queued(x, x.best, token);
    check(second.challenges.length > 0 && plays(u) === 1, `sent again, they are (${ids(second)})`);
    const coins = paid(u);
    const third = await queued(x, x.best, token);
    check(ids(third) === ids(second) && paid(u) === coins, `and once only (${coins} coins)`);
  });

  await section("the phone's access", async () => {
    for (const fn of ["practice_store_play(text, jsonb)", "practice_keep_challenges(bigint, jsonb)", "practice_play_outcome(bigint)"])
      for (const role of ["anon", "authenticated"]) check(q(`SELECT has_function_privilege('${role}', 'public.${fn}', 'EXECUTE')`) === "f", `${role} can't call ${fn}`);
    check(q(`SELECT has_table_privilege('authenticated', 'public.practice_deal_plays', 'SELECT')`) === "f", "nor read the deals kept");
  });
});
