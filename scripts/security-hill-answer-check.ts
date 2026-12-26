/**
 * King of the Hill's answer stays on the server while its week is open (26 Dec 2026): on a throwaway PostgreSQL with the
 * real handlers and made-up players, for every hill whose deal has an answer to hide:
 *  1. Signed out, as a guest and as a player with an account: dealing the hill and finishing it, by the live grade, the
 *     queued one or the same run sent again, never brings the answer back, in the puzzle or in the run's own figures.
 *  2. The live checks don't either: Codebreaker's code once every row is used, Word Thief's best words once it is over.
 *  3. The deal isn't kept where another reveal would show it (Challenge a friend, a recorded ranked opponent), and no
 *     phone reads the stored deals.
 *  4. The deal can't be worked out ahead: the code that deals it can be read by anyone, so its seed isn't only the
 *     game and the week.
 *  5. The score, the first try and the hill itself are as before, and once the week has closed the answer shows.
 *
 * Run: bun scripts/security-hill-answer-check.ts
 */
import { roomCheck, uid, withRoomHarness } from "./room-checks-lib";

const t = roomCheck("security-hill-answer-check", "no phone gets a hill's answer, signed out, as a guest or as a player, until its week has closed.");
const { check, section, finish } = t;
const [ANN, BEN, GUEST] = [1, 2, 3].map(uid) as [string, string, string];
type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any

await withRoomHarness(t, "security-hill-answer-check", [ANN, BEN, GUEST], async (h) => {
  const { q, call, token, db } = h;
  for (const [u, name] of [[ANN, "HillAnn"], [BEN, "HillBen"]] as const) {
    q(`UPDATE auth.users SET is_anonymous = false, email = '${name.toLowerCase()}@example.test' WHERE id = '${u}'`);
    q(`SELECT public.create_profile('${u}', '${name}', 3::smallint, DATE '1990-01-01', NULL)`);
  }
  const practice = (await import("../src/lib/duel/practice.functions")) as Any;
  const { PUZZLE_TYPES } = await import("../src/lib/duel/catalogue");
  const { sealedKeysOf, splitPuzzle } = await import("../src/lib/duel/secrets");
  const { openDeal } = await import("../src/lib/duel/practiceSeal.server");
  const { HILL_LEVEL, hasHill, hillSeed, hillWeekWindow, ukWeekKey } = await import("../src/lib/leaderboards/hills");
  const { dealOne } = await import("../src/lib/duel/generate.server");
  const { withSeededRandom } = await import("../src/lib/duel/random");

  const week = ukWeekKey(Date.now());
  const realNow = Date.now;
  /** Runs `body` with the server's clock moved on. */
  const later = async <T,>(ms: number, body: () => Promise<T>): Promise<T> => {
    Date.now = () => realNow() + ms;
    try {
      return await body();
    } finally {
      Date.now = realNow;
    }
  };
  const deal = (type: string, who: string | null) => call(practice.practiceGenerateFn, { type, hill: true }, who && token(who)) as Promise<Any>;
  /** The sealed answer of a deal: what no phone may be sent. */
  const secretsOf = async (d: Any): Promise<Record<string, unknown>> => {
    const priv = ((await openDeal(d.sealed, d.puzzle)) as Any).priv as Record<string, unknown>;
    return Object.fromEntries(sealedKeysOf(d.puzzle).filter((k) => k in priv && priv[k] !== undefined).map((k) => [k, priv[k]]));
  };
  /** Every sealed field, by name or by its whole value, found anywhere in what a phone was sent. */
  const leaked = (sent: Any, secrets: Record<string, unknown>, dealt: Any): string[] => {
    const full = { ...sent, ...(typeof sent?.extraJson === "string" ? { extraJson: JSON.parse(sent.extraJson) } : {}) };
    const walk = (v: unknown, into: Set<string>): Set<string> => {
      if (Array.isArray(v)) v.forEach((x) => walk(x, into));
      else if (v && typeof v === "object") for (const [k, x] of Object.entries(v)) (into.add(k), walk(x, into));
      return into;
    };
    // A name the board itself uses (Spot the Difference says how many to find) is judged by its value alone.
    const own = walk(dealt.puzzle, new Set());
    const names = walk(full.extraJson, walk(full.puzzle, new Set()));
    const text = JSON.stringify(full);
    const shown = JSON.stringify(dealt.puzzle);
    return Object.entries(secrets)
      .filter(([k, v]) => {
        const whole = JSON.stringify(v);
        return (names.has(k) && !own.has(k)) || (whole.length >= 8 && text.includes(whole) && !shown.includes(whole));
      })
      .map(([k]) => k);
  };
  const left = (d: Any) => Math.round((d.puzzle.timeLimitMs ?? 60_000) / 2);
  const grade = (d: Any, who: string | null, answer = "") => call(practice.practiceGradeFn, { puzzle: d.puzzle, sealed: d.sealed, answer, msRemaining: left(d) }, who && token(who)) as Promise<Any>;
  const queued = (d: Any, who: string | null) => call(practice.practiceGradeQueuedFn, { puzzle: d.puzzle, sealed: d.sealed, answer: "", msRemaining: left(d) }, who && token(who)) as Promise<Any>;
  /** A queued run with nobody to keep it for isn't graded (a clear message): the phone gets no answer that way either. */
  const queuedOrRefused = (d: Any, who: string | null): Promise<Any> => (who ? queued(d, who) : queued(d, who).then((r) => ({ ...r, status: "answered" }), (e: Error) => ({ status: "graded", message: e.message })));

  const secret = PUZZLE_TYPES.filter((type) => hasHill(type) && sealedKeysOf({ type } as Any).length > 0);
  check(secret.length >= 40, `the hills with an answer to hide are all here (${secret.length})`);
  const WHO = [["signed out", null], ["a guest", GUEST], ["a player", ANN]] as const;

  await section("the grades", async () => {
    const out: Record<string, string[]> = {};
    const note = (where: string, type: string, found: string[]) => found.length && (out[where] ??= []).push(`${type}: ${found.join(", ")}`);
    let hidden = 0;
    for (const type of secret) {
      for (const [name, who] of WHO) {
        const d = await deal(type, who);
        const secrets = await secretsOf(d);
        if (Object.keys(secrets).length === 0) continue;
        hidden++;
        note(`${name}: the deal`, type, leaked({ puzzle: d.puzzle }, secrets, d));
        const done = await grade(d, who);
        note(`${name}: the live grade`, type, leaked(done, secrets, d));
        note(`${name}: the same run sent again`, type, leaked(await grade(d, who), secrets, d));
        const other = await deal(type, who);
        const sent = await queuedOrRefused(other, who);
        if (sent.status !== "graded") out[`${name}: the queued grade`] = [`${type}: ${sent.status}`];
        note(`${name}: the queued grade`, type, leaked(sent, secrets, other));
        const late = await deal(type, who);
        note(`${name}: a queued grade sent late`, type, leaked(await later((late.puzzle.timeLimitMs ?? 60_000) + 90_000, () => queuedOrRefused(late, who)), secrets, late));
      }
    }
    check(hidden >= 3 * 40, `each was played signed out, as a guest and as a player (${hidden})`);
    for (const [name] of WHO)
      for (const where of ["the deal", "the live grade", "the same run sent again", "the queued grade", "a queued grade sent late"]) {
        const bad = out[`${name}: ${where}`] ?? [];
        check(bad.length === 0, `${name}: ${where} carries no answer (${bad.length} games: ${bad.slice(0, 3).join("; ")})`);
      }
  });

  await section("the live checks", async () => {
    const { encodeCodebreakerLog, eachCodebreakerCode } = await import("../src/lib/duel/codebreaker");
    for (const [name, who] of WHO) {
      const d = await deal("codebreaker", who);
      const code = String((await secretsOf(d))["code"]);
      const p = d.puzzle;
      const wrong: number[][] = [];
      eachCodebreakerCode(p.pegs, p.colours, p.repeats, (c: readonly number[]) => {
        if (wrong.length < p.tries && String(c) !== code && !(p.probe && String(p.probe.pegs) === String(c))) wrong.push([...c]);
      });
      const moves = encodeCodebreakerLog(wrong.map((pegs, i) => ({ pegs, t: 100 * (i + 1) })) as Any);
      const lost = (await call(practice.practiceCheckMovesFn, { puzzle: p, sealed: d.sealed, moves }, who && token(who))) as Any;
      check(lost.out === true && !("code" in lost && lost.code), `${name}: every row used, and Codebreaker's lid stays shut`);

      const thief = await deal("wordthief", who);
      const { start } = (await call(practice.practiceStartFn, { sealed: thief.sealed }, who && token(who))) as Any;
      await grade(thief, who);
      const over = (await later((thief.puzzle.timeLimitMs ?? 90_000) + 5_000, () => call(practice.practiceCheckMovesFn, { puzzle: thief.puzzle, sealed: thief.sealed, moves: "", start }, who && token(who)) as Promise<Any>)) as Any;
      check(over !== null && !over.couldHave, `${name}: Word Thief over and graded, and its best words stay hidden`);
    }
  });

  await section("where a deal is kept", async () => {
    const types = secret.map((s) => `'${s}'`).join(",");
    check(q(`SELECT count(*) FROM public.practice_plays WHERE user_id = '${ANN}' AND game_id IN (${types})`) !== "0", "the player's runs are stored");
    // The deal is kept in the background, after the grade has answered.
    await new Promise((r) => setTimeout(r, 1_500));
    const kept = q(`SELECT count(DISTINCT game) FROM public.mm_practice_deals WHERE game IN (${types})`);
    check(kept === "0", `none of their deals is kept for a challenge or a ranked opponent (${kept} games)`);
    const { createOneGameChallenge } = await import("../src/lib/duel/oneGameChallenge.server");
    const { adminDb } = await import("../src/lib/data/db.server");
    const play = q(`SELECT max(id) FROM public.practice_plays WHERE user_id = '${ANN}' AND game_id = 'sudoku'`);
    const made = await createOneGameChallenge(await adminDb(), ANN, { kind: "practice", ref: play } as Any, { name: "HillAnn" } as Any, Date.now()).catch((e: Error) => ({ ok: false, message: e.message }));
    check(made.ok === false, "and none can be sent as a challenge");
    for (const role of ["anon", "authenticated"]) check(!db.psql(`SET ROLE ${role}; SELECT priv FROM public.hill_deals;`).ok, `${role} can't read the stored deals`);
  });

  await section("worked out ahead", async () => {
    let same = 0;
    for (const type of secret) {
      const seed = hillSeed(type, week);
      const guess = splitPuzzle(withSeededRandom(seed, () => dealOne(type, { bankSeed: seed, level: HILL_LEVEL } as Any))).pub;
      const stored = (await deal(type, GUEST)).puzzle;
      if (JSON.stringify(Object.entries(guess).sort()) === JSON.stringify(Object.entries(stored).sort())) same++;
    }
    // A small bank can deal the same board by chance.
    check(same <= 5, `the game and the week don't give the deal away (${same} of ${secret.length} worked out)`);
  });

  await section("as before", async () => {
    const d = await deal("sudoku", BEN);
    const right = String((await secretsOf(d))["solution"]);
    const done = await grade(d, BEN, right);
    check(done.isCorrect === true && done.score >= 150 && done.hill?.counted === true && done.hill?.king === true, `a player who solves it scores and takes the hill (${done.score}, ${JSON.stringify(done.hill)})`);
    check(done.playId === null && done.progress?.counted === true, "their stars and best count, and it can't be sent as a challenge yet");
    const plain = (await call(practice.practiceGenerateFn, { type: "sudoku", level: "expert" }, token(BEN))) as Any;
    const own = await grade(plain, BEN);
    check(!!own.puzzle.solution && !own.solutionLocked && typeof own.playId === "number", "an ordinary Expert game still shows its answer and can be sent as a challenge");
    const arcade = await deal("snake", BEN);
    const run = await grade(arcade, BEN);
    check(!run.solutionLocked && typeof run.playId === "number", "an arcade hill has nothing to hide and is as before");
    const open = await deal("sudoku", GUEST);
    const { closesAt } = hillWeekWindow(week);
    const nearly = await deal("sudoku", GUEST);
    const before = await later(closesAt - realNow() - 60_000, () => grade(nearly, GUEST));
    const after = await later(closesAt - realNow() + 60_000, () => grade(open, GUEST));
    check(!before.puzzle.solution && String(after.puzzle.solution) === right, "hidden to the last minute of the week, and shown once it has closed");
  });
});

finish();
