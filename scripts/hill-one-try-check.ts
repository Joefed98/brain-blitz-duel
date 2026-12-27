/**
 * Opening King of the Hill's deal uses the week's try (Joe, 27 Dec 2026), on a throwaway PostgreSQL with the real handlers
 * and made-up players, for the hills that count one try (puzzles and card games):
 *  1. Opened, left and opened again: the second go counts for nothing, however good, in the same tab, another tab, another
 *     device or after signing in, and whether or not the first go was ever finished.
 *  2. The first go still counts, once, and the page says the try is used from the moment the puzzle has shown.
 *  3. A connection that drops before the puzzle shows costs nothing: the deal opens again as the same try for ten minutes,
 *     with a full clock. Once it has shown, the try is used, and the phone says so itself if the server never heard.
 *  4. A deal opened with no sign-in, or by someone else, counts for nobody; a sign-in or a database that can't be read
 *     opens nothing and uses nothing.
 *  5. A guest's opening is their try too: saving their progress puts their own run on the hill, never a second go.
 *  6. Arcade hills keep their unlimited tries, next week is a new try, and a deal from before the rule counts as it did.
 *
 * Run: bun scripts/hill-one-try-check.ts
 */
import { roomCheck, uid, withRoomHarness } from "./room-checks-lib";

const t = roomCheck("hill-one-try-check", "opening the week's hill uses its one try: it can't be opened, left and replayed, and a dropped connection costs nothing.");
const { check, section, finish } = t;
const IDS = Array.from({ length: 12 }, (_, i) => uid(i + 1));
type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any

await withRoomHarness(t, "hill-one-try-check", IDS, async (h) => {
  const { q, call, token, db } = h;
  const account = (id: string, name: string) => {
    q(`UPDATE auth.users SET is_anonymous = false, email = '${name.toLowerCase()}@example.test' WHERE id = '${id}'`);
    q(`SELECT public.create_profile('${id}', '${name}', 3::smallint, DATE '1990-01-01', NULL)`);
  };
  const [ANN, BEN, CAL, DEE, EVE, FAY, GUS, HAL, IVY, JON, GUEST, GUEST2] = IDS as [string, string, string, string, string, string, string, string, string, string, string, string];
  [ANN, BEN, CAL, DEE, EVE, FAY, GUS, HAL, IVY, JON].forEach((id, i) => account(id, `Hill${"ABCDEFGHIJ"[i]}player`));
  const practice = (await import("../src/lib/duel/practice.functions")) as Any;
  const { hillBoardFn } = (await import("../src/lib/leaderboards/hills.functions")) as Any;
  const { openDeal, sealDeal } = await import("../src/lib/duel/practiceSeal.server");
  const { HILL_TEXT, hillMark, hillWeekWindow, ukWeekKey } = await import("../src/lib/leaderboards/hills");

  const week = ukWeekKey(Date.now());
  const realNow = Date.now;
  let ahead = 0;
  Date.now = () => realNow() + ahead;
  /** Runs `body` with the server's clock moved on. */
  const later = async <T,>(ms: number, body: () => Promise<T>): Promise<T> => {
    ahead = ms;
    try {
      return await body();
    } finally {
      ahead = 0;
    }
  };
  const open = (who: string | null, type = "sudoku", shown = false) => call(practice.practiceGenerateFn, { type, hill: true, ...(shown ? { shown: true } : {}) }, who && token(who)) as Promise<Any>;
  /** The puzzle has shown and its clock runs (practice.tsx asks for this then). */
  const start = (d: Any, who: string | null) => call(practice.practiceStartFn, { sealed: d.sealed }, who && token(who)) as Promise<Any>;
  const solution = async (d: Any) => String(((await openDeal(d.sealed, d.puzzle)) as Any).priv.solution);
  const limit = (d: Any) => (d.puzzle.timeLimitMs ?? 60_000) as number;
  const grade = (d: Any, who: string | null, answer = "", msRemaining = Math.round(limit(d) / 2), token0?: string) =>
    call(practice.practiceGradeFn, { puzzle: d.puzzle, sealed: d.sealed, answer, msRemaining, ...(token0 ? { start: token0 } : {}) }, who && token(who)) as Promise<Any>;
  const page = async (who: string, game = "sudoku") => ((await call(hillBoardFn, { game }, token(who))) as Any).page as Any;
  const runs = (who: string, game = "sudoku") => q(`SELECT count(*) FROM public.hill_runs WHERE user_id = '${who}' AND game_id = '${game}' AND counted`);
  const best = (who: string, game = "sudoku") => q(`SELECT coalesce((SELECT score::text FROM public.hill_bests WHERE user_id = '${who}' AND game_id = '${game}' AND week = '${week}'), '-')`);

  await section("opened, left and opened again", async () => {
    const before = await page(ANN);
    check(before.tried === false, "before it is opened, the try is there");
    const first = await open(ANN);
    await start(first, ANN);
    check((await page(ANN)).tried === true, "the puzzle has shown: the try is used, finished or not");
    const again = await open(ANN);
    const done = await grade(again, ANN, await solution(again));
    check(done.isCorrect === true && done.score >= 150, "the second go can still be played, and is scored");
    check(done.hill?.counted === false && done.hill?.reason === "not_first", `and counts for nothing on the hill (${JSON.stringify(done.hill)})`);
    check(runs(ANN) === "0" && best(ANN) === "-", "nothing of it is on the hill");
    const own = await grade(first, ANN, "");
    check(own.hill?.counted === true && runs(ANN) === "1", `the first go is the one that counts, sent after the second (${JSON.stringify(own.hill)})`);
    const third = await open(ANN);
    const more = await grade(third, ANN, await solution(third));
    check(more.hill?.reason === "not_first" && best(ANN) === String(own.score), "and no later go replaces it");
  });

  await section("two tabs, two devices", async () => {
    // Both opened before either is played: the one that starts is the try.
    const one = await open(BEN);
    const two = await open(BEN);
    await start(one, BEN);
    await start(two, BEN);
    const late = await grade(two, BEN, await solution(two));
    check(late.hill?.counted === false && runs(BEN) === "0", `the tab played second counts for nothing (${JSON.stringify(late.hill)})`);
    check((await grade(one, BEN, "")).hill?.counted === true, "the tab played first counts");
  });

  await section("at the same moment", async () => {
    const all = await Promise.all(Array.from({ length: 6 }, () => open(CAL)));
    await start(all[3], CAL);
    const done = await Promise.all(all.map(async (d) => grade(d, CAL, await solution(d))));
    check(done.filter((d) => d.hill?.counted).length === 1 && done[3]!.hill?.counted === true, "six openings at once are one try: the one that was played");
  });

  await section("a connection that drops", async () => {
    // The answer to the first opening is lost: nothing showed, so nothing started.
    await open(DEE);
    check((await page(DEE)).tried === false, "the deal never showed: the try is still there");
    await later(4 * 60_000, async () => {
      const d = await open(DEE);
      const { start: startToken } = await start(d, DEE);
      const done = await grade(d, DEE, await solution(d), limit(d), startToken);
      check(done.hill?.counted === true && done.score >= 150, `opened again four minutes later, it is the same try and counts (${JSON.stringify(done.hill)})`);
      check(done.msRemaining >= limit(d) - 2_000, `with its whole clock (${done.msRemaining} of ${limit(d)} ms)`);
    });
    // Ten minutes is the end of it, whatever the phone says.
    await open(EVE);
    await later(9 * 60_000, () => open(EVE));
    await later(11 * 60_000, async () => {
      check((await page(EVE)).tried === true, "ten minutes after the first opening the try is used");
      const d = await open(EVE);
      const done = await grade(d, EVE, await solution(d));
      check(done.hill?.counted === false && done.hill?.reason === "not_first", "and opening it again in between doesn't stretch that");
    });
    // The puzzle showed, but the server was never told: the phone says so when it asks again.
    const shown = await open(FAY);
    const again = await open(FAY, "sudoku", true);
    check((await grade(again, FAY, await solution(again))).hill?.counted === false, "a puzzle that showed with the signal gone is a used try too");
    check((await grade(shown, FAY, "")).hill?.counted === true, "and its own run, sent when the signal is back, counts");
    // A live check answered is a start too.
    const code = await open(GUS, "codebreaker");
    await call(practice.practiceCheckMovesFn, { puzzle: code.puzzle, sealed: code.sealed, moves: await guess(code.puzzle) }, token(GUS));
    const fresh = await open(GUS, "codebreaker");
    check((await grade(fresh, GUS)).hill?.counted === false, "guesses the server has answered can't be taken back by opening it again");
  });

  await section("who opened it", async () => {
    const nobody = await open(null);
    const taken = await grade(nobody, HAL, await solution(nobody));
    check(taken.hill?.counted === false && runs(HAL) === "0", `a deal opened with no sign-in counts for no account (${JSON.stringify(taken.hill)})`);
    const theirs = await open(IVY);
    await open(HAL);
    check((await grade(theirs, HAL, await solution(theirs))).hill?.counted === false, "nor does one another player opened");
    // The sign-in is sent and can't be read.
    let refused = "";
    const real = q(`SELECT count(*) FROM public.hill_tries`);
    await (call(practice.practiceGenerateFn, { type: "sudoku", hill: true }, `${token(JON)}broken`) as Promise<Any>).catch((e: Error) => (refused = e.message));
    check(/didn.t load/.test(refused) && q(`SELECT count(*) FROM public.hill_tries`) === real, `a sign-in that can't be read opens nothing (${refused})`);
    // The try can't be written.
    q(`ALTER TABLE public.hill_tries RENAME TO hill_tries_away`);
    refused = "";
    await open(JON).catch((e: Error) => (refused = e.message));
    q(`ALTER TABLE public.hill_tries_away RENAME TO hill_tries`);
    check(/didn.t load/.test(refused), `and a try that can't be written down hands out no deal (${refused})`);
    const ok = await open(JON);
    check((await grade(ok, JON)).hill?.counted === true, "neither cost the player their try");
  });

  await section("a guest who saves their progress", async () => {
    const d = await open(GUEST);
    await start(d, GUEST);
    const run = await grade(d, GUEST, await solution(d));
    check(run.hill?.reason === "guest", "a guest's run is not on the hill");
    account(GUEST, "SavedOne");
    const seen = await page(GUEST);
    check(runs(GUEST) === "1" && best(GUEST) === String(run.score) && seen.me?.isMe === true, `once their progress is saved, the run they played is (${best(GUEST)})`);
    const again = await open(GUEST);
    check((await grade(again, GUEST, await solution(again))).hill?.counted === false, "and there is no second go");
    // Opened as a guest and left.
    await start(await open(GUEST2), GUEST2);
    account(GUEST2, "SavedTwo");
    const fresh = await open(GUEST2);
    check((await grade(fresh, GUEST2, await solution(fresh))).hill?.counted === false && runs(GUEST2) === "0", "opened as a guest, left, saved and opened again: still one try");
  });

  await section("what stays as it was", async () => {
    for (let i = 0; i < 3; i++) {
      const d = await open(HAL, "snake");
      await start(d, HAL);
      check((await grade(d, HAL)).hill?.counted === true, `an arcade hill: try ${i + 1} counts`);
    }
    check((await page(HAL, "snake")).tried !== true && q(`SELECT count(*) FROM public.hill_tries WHERE game_id = 'snake'`) === "0", "and opening it uses nothing");
    // Dealt before the rule, on a phone that was open through the update: no mark of a try in its seal.
    const old = await open(IVY, "kakuro");
    const { priv } = (await openDeal(old.sealed, old.puzzle)) as Any;
    q(`DELETE FROM public.hill_tries WHERE user_id = '${IVY}'`);
    const before = { puzzle: old.puzzle, sealed: await sealDeal(old.puzzle, priv, { __hill: hillMark("kakuro", week), __owner: IVY, __dealtAt: Date.now() }) };
    check((await grade(before, IVY)).hill?.counted === true, "a deal opened before the rule still counts");
    const after = await open(IVY, "kakuro");
    check((await grade(after, IVY)).hill?.counted === false, "and was that week's try");
    const { closesAt } = hillWeekWindow(week);
    await later(closesAt - realNow() + 60_000, async () => {
      check((await page(ANN)).tried === false, "next week is a new hill and a new try");
    });
  });

  await section("the words and the table", async () => {
    check(/open/i.test(HILL_TEXT.rule.first), `the page says opening it uses the try (“${HILL_TEXT.rule.first}”)`);
    check(HILL_TEXT.used.length > 0 && !/…/.test(HILL_TEXT.used), `and says when it is used (“${HILL_TEXT.used}”)`);
    for (const role of ["anon", "authenticated"]) {
      check(!db.psql(`SET ROLE ${role}; SELECT count(*) FROM public.hill_tries;`).ok, `${role} can't read the tries`);
      for (const fn of ["hill_open_try('sudoku', CURRENT_DATE, gen_random_uuid(), 'x', false, now())", "hill_start_try('sudoku', CURRENT_DATE, gen_random_uuid(), 'x', now())", "hill_record_try(1, 'sudoku', CURRENT_DATE, 'x', now())", "hill_try_used('sudoku', CURRENT_DATE, gen_random_uuid(), now())"])
        check(!db.psql(`SET ROLE ${role}; SELECT public.${fn};`).ok, `${role} can't call ${fn.split("(")[0]}`);
    }
    check(!db.psql(`SET ROLE service_role; DELETE FROM public.hill_tries;`).ok, "the server can only change one through its functions");
    q(`INSERT INTO public.hill_tries (game_id, week, user_id, opened_at) VALUES ('sudoku', DATE '2026-01-05', '${ANN}', '2026-01-05')`);
    q(`SELECT public.hill_purge('${new Date(realNow()).toISOString()}'::timestamptz)`);
    check(q(`SELECT count(*) FROM public.hill_tries WHERE week = DATE '2026-01-05'`) === "0" && q(`SELECT count(*) FROM public.hill_tries WHERE week = '${week}'`) !== "0", "old weeks' tries are cleared, this week's kept");
    q(`DELETE FROM auth.users WHERE id = '${GUS}'`);
    check(q(`SELECT count(*) FROM public.hill_tries WHERE user_id = '${GUS}'`) === "0", "a removed player's go with them");
  });
  Date.now = realNow;

  /** One wrong Codebreaker row, as the phone writes it. */
  async function guess(p: Any): Promise<string> {
    const { encodeCodebreakerLog, eachCodebreakerCode } = await import("../src/lib/duel/codebreaker");
    let row: number[] | null = null;
    eachCodebreakerCode(p.pegs, p.colours, p.repeats, (c: readonly number[]) => void (row ??= String(p.probe?.pegs) === String(c) ? null : [...c]));
    return encodeCodebreakerLog([{ pegs: row!, t: 1_000 }] as Any);
  }
});

finish();
