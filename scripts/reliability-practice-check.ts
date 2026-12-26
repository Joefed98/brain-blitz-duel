/**
 * reliability-practice-check (ranked and economy fixes, 26 Dec 2026; docs/audit-dec26/ranked-economy-fixes.md E1 to E5):
 * a practice round is kept for the player who played it, or it isn't called done. The phone's own server calls on a
 * local PostgreSQL with every migration applied and chosen requests failed.
 *
 * What it proves:
 * - E2: a round dealt to one player is never stored for the next one signed in; it is refused until they are back;
 * - E3: a run that couldn't be stored, or whose player couldn't be read, is an error (the phone keeps it), not a grade;
 * - E4: a challenge whose write failed is owed with the play and completed later, with its coins and Joules once;
 * - E5: a run sent again two months later is still the same play, and no answer is graded while nobody can say it is
 *   the first;
 * - E1: a run timed by the phone alone is marked so, and is never an opponent's run; its star, best score and challenges
 *   without a clock count, its coins for speed don't (Joe, 26 Dec 2026).
 *
 *   bun scripts/reliability-practice-check.ts
 */
import { challengesFor, evaluateChallenge } from "../src/lib/duel/practiceChallenges";
import { puzzleTimeLimitMs } from "../src/lib/duel/registry";
import { puzzlePrepMs } from "../src/lib/duel/catalogue";
import { INTRO_MS } from "../src/lib/duel/types";
import { clearFaults, fault } from "./fixtures/dbFaults";
import { runReliability, uid } from "./fixtures/reliabilityHarness";
import { KITS } from "./puzzle-fairness/kits";
import { hashText, makeRng, SKILLS } from "./puzzle-fairness/kit";
import { accountToken, callServerFn } from "./server-fn-harness";

await runReliability("reliability-practice-check", "a practice round is kept once, for the player who played it, with everything it earned.", async ({ check, section, q, throws }) => {
  const practice = await import("../src/lib/duel/practice.functions");
  const { openDeal, sealDeal, unsealRaw } = await import("../src/lib/duel/practiceSeal.server");
  const { progressFor } = await import("../src/lib/practice/progress.server");
  const { myChallengeProgress } = await import("../src/lib/challenges/challenges.server");
  const client = await (await import("../src/lib/data/db.server")).adminDb();

  const USERS = Array.from({ length: 24 }, (_, i) => uid(i + 1));
  q(`INSERT INTO auth.users (id, is_anonymous, email) VALUES ${USERS.map((u, i) => `('${u}', false, 'p${i}@example.test')`).join(", ")}`);
  USERS.forEach((u, i) => q(`SELECT public.create_profile('${u}', 'Practice_${i}', ${i % 8}::smallint, DATE '1990-01-01', NULL)`));
  let next = 0;
  const fresh = () => USERS[next++]!;

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  type Any = any;
  const { gradeAnswer } = await import("../src/lib/duel/generate.server");
  const GAME = "laser";
  /** The deal with its best answer, or null for a board whose best answer doesn't complete every challenge of the game. */
  const solve = async (d: Any) => {
    const tags = (await unsealRaw(d.sealed)) as Any;
    const full = { ...d.puzzle, ...Object.fromEntries(Object.entries(tags).filter(([k]) => !k.startsWith("__"))) } as Any;
    const limit = puzzleTimeLimitMs(full);
    const { steps } = KITS[GAME]!.play(full, makeRng(hashText("reliability-practice")), SKILLS.near, limit);
    const last = steps[steps.length - 1]!;
    const [best, left] = [last.answer, limit - Math.ceil(last.atMs) - 500];
    const g = gradeAnswer(full, best, left, undefined, left);
    const run = { score: g.score, isCorrect: g.isCorrect, reactionAvgMs: null, extra: (g.extra ?? null) as Any, level: null };
    if (!challengesFor(GAME).every((c) => evaluateChallenge(c, run).met)) return null;
    // Sealed again as dealt long enough ago for the solve to have been played, so its honest times are believed.
    const { priv } = (await openDeal(d.sealed, d.puzzle))!;
    const kept = Object.fromEntries(Object.entries(tags).filter(([k]) => k.startsWith("__") && k !== "__pub"));
    const dealtAt = "__dealtAt" in kept ? { __dealtAt: Date.now() - INTRO_MS - puzzlePrepMs(full) - (limit - left) } : {};
    return { d: { ...d, sealed: await sealDeal(d.puzzle, priv as Any, { ...kept, ...dealtAt } as Any) }, full, best, left };
  };
  /** A board like that: most are, so it is dealt again until one comes. */
  const until = async (deal: () => Promise<Any>) => {
    for (let i = 0; i < 60; i++) {
      const x = await solve(await deal());
      if (x) return x;
    }
    throw new Error("no board completes every challenge");
  };
  const dealt = (u: string) => until(() => callServerFn(practice.practiceGenerateFn, { type: GAME }, accountToken(u)));
  const packed = (u: string) => until(async () => ((await callServerFn(practice.practicePackFn, { types: [GAME], count: 1 }, accountToken(u))) as Any).packs[0].deals[0]);
  type Deal = Awaited<ReturnType<typeof until>>;
  const body = (x: Deal, more: object = {}) => ({ puzzle: x.d.puzzle, sealed: x.d.sealed, answer: x.best, msRemaining: x.left, ...more });
  const send = (x: Deal, token: string | null, more?: object) => callServerFn(practice.practiceGradeFn, body(x, more), token) as Promise<Any>;
  const queued = (x: Deal, token: string | null, more?: object) => callServerFn(practice.practiceGradeQueuedFn, body(x, more), token) as Promise<Any>;
  const plays = (u: string) => Number(q(`SELECT count(*) FROM public.practice_plays WHERE user_id = '${u}'`));
  const nobody = () => Number(q(`SELECT count(*) FROM public.practice_plays WHERE user_id IS NULL`));
  const stars = (u: string) => Number(q(`SELECT count(*) FROM public.practice_progress WHERE user_id = '${u}' AND star_at IS NOT NULL`));
  const done = (u: string) => q(`SELECT coalesce(string_agg(challenge_id, ',' ORDER BY challenge_id), '') FROM public.practice_challenge_progress WHERE user_id = '${u}' AND completed_at IS NOT NULL`);
  const paid = (u: string) => q(`SELECT count(*) || ':' || coalesce(sum(amount), 0) FROM public.coin_ledger WHERE user_id = '${u}' AND reason = 'challenge_reward'`);
  const credit = (u: string) => q(`SELECT count(*) FROM jsonb_array_elements(public.pass_activity('${u}', now() - interval '1 day', now() + interval '1 day')) a WHERE a ->> 'k' = 'practice_challenge'`);
  const later = () => Date.now() + 60_000;
  const settle = () => new Promise((r) => setTimeout(r, 400));

  // What a clean run of these boards earns: the yardstick for the ones that fail.
  let clean = { done: "", paid: "", credit: "" };
  await section("a clean run", async () => {
    const u = fresh();
    const r = await send(await dealt(u), accountToken(u));
    clean = { done: done(u), paid: paid(u), credit: credit(u) };
    check(r.progress?.starEarned === true && r.player === u, `the grade says who it was kept for (${String(r.player)})`);
    check(clean.done.split(",").length === 3 && clean.paid.startsWith("1:") && clean.credit === "3", `it completes all three challenges, one with coins (${clean.done}; ${clean.paid}; ${clean.credit})`);
  });

  /* ------------------------------------------------------------------ E2 */

  await section("a round played by one player, sent by the next", async () => {
    const [a, b] = [fresh(), fresh()];
    const x = await dealt(a);
    check(await throws(() => queued(x, accountToken(b))), "the next player's send is refused, so the phone keeps the round");
    check(plays(b) === 0 && stars(b) === 0 && paid(b) === "0:0", "and nothing of it is theirs");
    const back = await queued(x, accountToken(a));
    check(back.status === "graded" && back.player === a && plays(a) === 1 && stars(a) === 1, "once the first player is back it is graded and kept for them");
  });

  await section("a saved deal played by the player the phone names", async () => {
    const [a, b] = [fresh(), fresh()];
    const x = await packed(a);
    check(await throws(() => queued(x, accountToken(a), { player: b })), "a round the phone says another player played is refused");
    check(plays(a) === 0 && plays(b) === 0, "and kept for neither");
    const r = await queued(x, accountToken(b), { player: b });
    check(r.status === "graded" && r.player === b && plays(b) === 1, "the player who played a saved deal gets it, whoever it was saved for");
  });

  /* ------------------------------------------------------------------ E3 */

  for (const [how, sendIt] of [["queued", queued], ["live", send]] as const)
    await section(`a play that couldn't be stored, ${how}`, async () => {
      const u = fresh();
      const x = await dealt(u);
      const f = fault({ on: "rpc/practice_store_play" });
      check(await throws(() => sendIt(x, accountToken(u))), `${how}: an error, never a grade nobody kept`);
      check(f.hits === 2, `${how}: after asking twice (${f.hits})`);
      clearFaults();
      const r = await queued(x, accountToken(u));
      check(r.status === "graded" && r.progress?.starEarned === true && plays(u) === 1 && stars(u) === 1, `${how}: sent again, it is kept once with its star`);
    });

  await section("a stored play whose reply was lost", async () => {
    const u = fresh();
    const x = await dealt(u);
    fault({ on: "rpc/practice_store_play", mode: "lost", times: 1 });
    const r = await queued(x, accountToken(u));
    clearFaults();
    check(r.status === "graded" && r.progress?.starEarned === true && plays(u) === 1, `the second ask finds it: one play, and its star is said (${plays(u)})`);
  });

  await section("a player who couldn't be read", async () => {
    const u = fresh();
    const x = await dealt(u);
    const before = nobody();
    const bad = accountToken(u).split(".").slice(0, 2).join(".") + ".bad";
    check(await throws(() => queued(x, bad)), "a sign-in the server can't read: the queued round is refused");
    check(await throws(() => send(x, bad)), "and so is a live one (the phone then queues it)");
    check(await throws(() => queued(x, null)), "a queued round with no sign-in at all is refused too");
    check(nobody() === before && plays(u) === 0, "none is stored as nobody's");
    const y = await dealt(u);
    const open = await send(y, null);
    check(open.score > 0 && open.player === null, "practice stays open without a sign-in: a live round is still graded");
    const r = await queued(x, accountToken(u));
    check(r.status === "graded" && plays(u) === 1 && stars(u) === 1, "signed in again, the first round is kept");
  });

  await section("an intro example", async () => {
    const u = fresh();
    const d = (await callServerFn(practice.practiceGenerateFn, { type: GAME, example: true }, accountToken(u))) as Any;
    fault({ on: "rpc/practice_store_play" });
    fault({ on: "rpc/practice_claim_deal" });
    const r = (await callServerFn(practice.practiceGradeFn, { puzzle: d.puzzle, sealed: d.sealed, answer: "", msRemaining: 1_000 }, accountToken(u))) as Any;
    clearFaults();
    check(typeof r.score === "number" && r.progress === null, "is graded whatever fails: it is kept for nobody");
  });

  /* ------------------------------------------------------------------ E4 */

  await section("the second challenge's write failed", async () => {
    const u = fresh();
    fault({ on: "rpc/challenge_record", after: 1 });
    const r = await send(await dealt(u), accountToken(u));
    clearFaults();
    check(r.progress?.starEarned === true && done(u) !== clean.done, `the star is kept and a challenge is missing (${done(u) || "none"})`);
    await progressFor(client, u, later());
    check(done(u) === clean.done && paid(u) === clean.paid && credit(u) === clean.credit, `the next look at Practice completes it: ${done(u)}; coins ${paid(u)}; pass ${credit(u)}`);
    await progressFor(client, u, later());
    await myChallengeProgress(client, u);
    check(paid(u) === clean.paid && credit(u) === clean.credit, "once only");
  });

  await section("a challenge write that failed once, or whose reply was lost", async () => {
    for (const mode of ["refused", "lost"] as const) {
      const u = fresh();
      const x = await dealt(u);
      const f = fault({ on: "rpc/challenge_record", mode, times: 1 });
      const r = await send(x, accountToken(u));
      clearFaults();
      const said = (r.challenges as { id: string }[]).map((c) => c.id).sort().join();
      check(f.hits === 1 && said === clean.done && done(u) === clean.done && paid(u) === clean.paid, `${mode}: asked again at once, and the reply names them all (${said})`);
    }
  });

  await section("a stored run that couldn't be read back", async () => {
    const u = fresh();
    const f = fault({ on: "practice_plays", method: "GET" });
    const r = await send(await dealt(u), accountToken(u));
    clearFaults();
    check(f.hits === 2 && r.challenges.length === 0 && done(u) === "", "its challenges aren't checked, after two tries");
    const list = await (async () => {
      q(`UPDATE public.practice_deal_plays SET stored_at = stored_at - interval '1 minute' WHERE user_id = '${u}'`);
      return myChallengeProgress(client, u);
    })();
    check(done(u) === clean.done && paid(u) === clean.paid && list.filter((c) => c.done).length === clean.done.split(",").length, "the challenge list finishes the check and shows them done");
  });

  await section("sent again after its challenges failed", async () => {
    const u = fresh();
    const x = await dealt(u);
    fault({ on: "rpc/challenge_record", after: 1 });
    await send(x, accountToken(u));
    clearFaults();
    const r = await queued(x, accountToken(u));
    const said = (r.challenges as { id: string; coins: number; paid: boolean }[]).map((c) => c.id).sort().join();
    check(said === clean.done && plays(u) === 1 && paid(u) === clean.paid, `the reply has every challenge the run completed, the first try's too (${said})`);
    const [one, two] = await Promise.all([queued(x, accountToken(u)), queued(x, accountToken(u))]);
    check(one.challenges.length === two.challenges.length && one.challenges.length === clean.done.split(",").length && paid(u) === clean.paid, "and the same on every later send");
  });

  /* ------------------------------------------------------------------ E5 */

  await section("a run sent again two months later", async () => {
    const u = fresh();
    const x = await dealt(u);
    await queued(x, accountToken(u));
    q(`UPDATE public.practice_deal_plays SET stored_at = now() - interval '61 days' WHERE user_id = '${u}'`);
    q(`UPDATE public.practice_graded_deals SET graded_at = now() - interval '61 days'`);
    const again = await queued(x, accountToken(u));
    check(again.repeat === true && plays(u) === 1, `is the play it was the first time (${plays(u)})`);
    q(`UPDATE public.practice_graded_deals SET graded_at = now() - interval '61 days'`);
    const other = await queued({ ...x, best: "" }, accountToken(u));
    check(other.status === "rejected" && other.reason === "graded", "and a different answer to it is still refused");
  });

  await section("whether it is the first answer can't be asked", async () => {
    const u = fresh();
    const x = await dealt(u);
    const f = fault({ on: "rpc/practice_claim_deal" });
    check((await throws(() => queued(x, accountToken(u)))) && (await throws(() => send(x, accountToken(u)))), "no answer is graded, live or queued");
    check(f.hits === 4 && plays(u) === 0, "each asks twice and stores nothing");
    clearFaults();
    check((await queued(x, accountToken(u))).status === "graded" && plays(u) === 1, "sent again, it is graded");
  });

  /* ------------------------------------------------------------------ E1 */

  await section("who timed the run", async () => {
    const [live, away] = [fresh(), fresh()];
    await send(await dealt(live), accountToken(live));
    await queued(await dealt(away), accountToken(away));
    await settle();
    const pool = (u: string) => q(`SELECT count(*) FROM public.mm_practice_deals WHERE user_id = '${u}'`);
    check(pool(live) === "1", "a run timed by the server can be another player's recorded opponent");
    check(pool(away) === "0", `one timed only by the phone never is (${pool(away)})`);
    check(q(`SELECT string_agg(timing, ',' ORDER BY id) FROM public.practice_plays WHERE user_id IN ('${live}', '${away}')`) === "server,phone", "and each stored run says which it is");
  });

  /* ------------------------------------------------------------------ E1, Joe's answer of 26 Dec 2026 */

  await section("coins that depend on the time taken", async () => {
    const pc = (await import("../src/lib/duel/practiceChallenges")) as typeof import("../src/lib/duel/practiceChallenges");
    const strip = pc.withoutPhoneTime ?? ((r: unknown) => r as never);
    const met = (id: string, run: Parameters<typeof pc.evaluateChallenge>[1]) => pc.goalMet(pc.challengeById(id)!.goal, run);
    const base = { isCorrect: true, reactionAvgMs: null, level: "classic" as const };
    const finish = (speed: number, more: object = {}) => ({ standard: 1, parts: { kind: "finish", base: 150, speed, efficiency: 20 }, ...more });
    const timed: [string, Parameters<typeof pc.evaluateChallenge>[1]][] = [
      ["sudoku.box-clever", { ...base, score: 200, extra: finish(30) }],
      ["laser.speed-of-light", { ...base, score: 200, extra: finish(30) }],
      ["reaction.greased-lightning", { ...base, score: 200, reactionAvgMs: 150, extra: { falseStarts: 0, misses: 0 } }],
      ["snap.hair-trigger", { ...base, score: 200, reactionAvgMs: 400, extra: finish(30, { caught: 9, total: 9 }) }],
      ["cross.keep-moving", { ...base, score: 200, extra: { crossings: 5, endedSeconds: 50 } }],
      ["sprint.photo-finish", { ...base, score: 200, extra: finish(30, { raceMs: 10_000 }) }],
      ["freecell.card-sharp", { ...base, score: 200, extra: { reveal: { lines: ["Speed: 30 s → 45 of 45"] } } }],
      ["tripeaks.summit-sprint", { ...base, score: 200, extra: { reveal: { lines: ["Speed: 30 s → 25 of 25"] } } }],
      ["tilt.marble-madness", { ...base, score: 200, extra: { endedSeconds: 50, reveal: { lines: ["Mazes: 4 of 4 → 170 of 170"] } } }],
    ];
    const live = timed.filter(([id, run]) => met(id, run)).map(([id]) => id);
    const still = timed.filter(([id, run]) => met(id, strip(run))).map(([id]) => id);
    check(live.length === timed.length && still.length === 0, `each is met by a run the server timed, none by one only the phone did (${live.length}, ${still.join() || "none"})`);
    const plain: typeof timed = [
      ["queens.crowning-glory", { ...base, score: 195, extra: finish(25, { mistakes: 0 }) }],
      ["wordhunt.forager-supreme", { ...base, score: 170, extra: { standard: 1 } }],
      ["pinball.jackpot", { ...base, score: 100, extra: { jackpots: 3 } }],
    ];
    check(plain.every(([id, run]) => met(id, strip(run))), "the ones that need no clock still count offline");
    // Every coin challenge whose words name a time reads something the rule above leaves out.
    const words = pc.PRACTICE_CHALLENGES.filter((c) => c.coins > 0 && /within \d+ s|under \d+ ms/.test(JSON.stringify(c)));
    const reads = words.filter((c) => c.goal.kind === "speed" || c.goal.kind === "score" || /avgMs|finishSeconds|endedSeconds|raceMs|"label":"Speed"/.test(JSON.stringify(c.goal)));
    check(words.length >= 9 && reads.length === words.length, `every coin challenge with a time in its words is covered (${reads.length} of ${words.length})`);

    const [on, off] = [fresh(), fresh()];
    await send(await dealt(on), accountToken(on));
    const r = await queued(await dealt(off), accountToken(off));
    await settle();
    check(paid(on).startsWith("1:"), `played online, its coins are paid (${paid(on)})`);
    check(r.progress?.starEarned === true && stars(off) === 1, "played offline, the star and the best score count");
    check(paid(off) === "0:0" && done(off).split(",").length === 2, `and its two challenges without coins, but not the coins for speed (${paid(off)}, ${done(off)})`);
    const late = fresh();
    const x = await dealt(late);
    const f = fault({ on: "rpc/challenge_record" });
    await queued(x, accountToken(late));
    clearFaults();
    await myChallengeProgress(client, late);
    q(`UPDATE public.practice_deal_plays SET stored_at = stored_at - interval '1 minute' WHERE user_id = '${late}'`);
    await myChallengeProgress(client, late);
    check(f.hits > 0 && paid(late) === "0:0" && done(late).split(",").length === 2, `checked later from the stored run, the same (${paid(late)}, ${done(late)})`);
  });
});
