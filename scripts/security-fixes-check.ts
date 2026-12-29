/**
 * security-fixes-check (7 Nov 2026): the server-side fixes for the findings docs/audit-nov-2026/security.md marks
 * "before the Supabase move". One section per finding; no browser, no database (~2 s).
 *
 *   H2  a daily's or a challenge's reveal and round board carry no private half and no answer line until the room's
 *       window closes (asyncRoom.ts SolutionLock); the player's own result comes at once; the reveal shows the lock line.
 *   H1  practice tokens seal a digest of the public half and every handler that merges the phone's public half
 *       opens the token through it (practiceSeal.server.ts); Hanoi's table is built only for a legal board and the
 *       progress caches are bounded.
 *   M2  one name cleaner (displayName.server.ts) for rooms, the daily, challenges and the room-to-challenge copy;
 *       chat takes the same strip and the stronger mask.
 *   M4  create buckets fail closed on a database error (open only while the counter function is missing); per-address
 *       buckets on the signed-out practice paths and the create paths; per-user buckets on starts and lobby looks.
 *   M5  security headers on every production response (src/lib/securityHeaders.ts, src/server.ts).
 *   M6  a player who left can't answer, READY, check words or moves, or change their look.
 *   M7  demo saves need the server's own switch in production; key guesses are rate limited.
 *   L1  database errors reach the phone as a plain message; a room id that isn't a uuid never reaches the database.
 *   L3  chat's gap and per-room cap as atomic buckets.
 *   L4  room share places up to 16; terms dates are the server's; beta events rate limited.
 *   L7  no room or daily seed in a log line.
 *   L8  a dedicated practice seal key with a key id; older tokens still open.
 *   L13 the standard grader's answer body is cut to the game's cap first.
 *
 *   bun scripts/security-fixes-check.ts
 */
import { readFileSync } from "node:fs";

process.env["SUPABASE_URL"] ??= "https://security-fixes-check.invalid";
delete process.env["SUPABASE_SERVICE_ROLE_KEY"];
delete process.env["PRACTICE_SEAL_KEY"];

const failures: string[] = [];
let passes = 0;
const check = (ok: boolean, message: string) => {
  if (ok) passes++;
  else failures.push(message);
};
const src = (path: string) => readFileSync(path, "utf8");
/** The text of one server function, from its export to the next export. */
function fnText(file: string, name: string): string {
  const text = src(file);
  const at = text.indexOf(`export const ${name} =`);
  if (at < 0) return "";
  const next = text.indexOf("\nexport ", at + 10);
  return text.slice(at, next < 0 ? undefined : next);
}

/* ------------------------------------------------------------------ H2: daily and challenge solutions ---- */
{
  const { memoryDb } = await import("./fixtures/memoryDb");
  const { ensureDailyRoom } = await import("../src/lib/duel/daily.server");
  const asyncServer = await import("../src/lib/duel/asyncRoom.server");
  const { createChallenge, challengeByCode, challengeRoundBoard } = await import("../src/lib/duel/challenge.server");
  const { solutionLockText } = await import("../src/lib/duel/asyncRoom");
  const { revealLockLine } = await import("../src/lib/duel/asyncApi");
  const { splitPuzzle } = await import("../src/lib/duel/secrets");
  const { puzzleTimeLimitMs, puzzlePrepMs } = await import("../src/lib/duel/registry");
  const UNIQUE = {
    async_rooms: ["room_key"], async_attempts: ["room_id", "user_id"], async_results: ["attempt_id", "round_number"],
    async_events: ["attempt_id", "round_number", "event"], async_room_secrets: ["room_id"], challenges: ["code"],
    challenge_events: ["room_id", "user_id", "event"],
  };
  const store = () => memoryDb({ async_rooms: [], async_attempts: [], async_results: [], async_events: [], async_room_secrets: [], challenges: [], challenge_events: [] }, { unique: UNIQUE });
  const quietly = async <T>(fn: () => Promise<T>): Promise<T> => {
    const saved = [console.log, console.warn, console.error];
    console.log = console.warn = console.error = () => {};
    try {
      return await fn();
    } finally {
      [console.log, console.warn, console.error] = saved;
    }
  };
  const NOW = Date.parse("2026-10-27T12:00:00Z");
  const privOf = (db: ReturnType<typeof store>, roomId: string, round: number) =>
    ((db.tables.async_room_secrets!.find((r) => r["room_id"] === roomId) as { puzzles_private: Record<string, unknown>[] }).puzzles_private[round - 1] ?? {});
  /**
   * Every field of the private half a response carries, by name or by value (values of six or more characters). The
   * response's `puzzle` is left out: it is the public half the player was dealt at the round's start (checked apart).
   */
  const leaks = (response: unknown, priv: Record<string, unknown>) => {
    const text = JSON.stringify(response && typeof response === "object" && "puzzle" in response ? { ...(response as object), puzzle: null } : response);
    return Object.entries(priv).filter(([k, v]) => k !== "type" && (text.includes(`"${k}":`) || (JSON.stringify(v) ?? "").length >= 6 && text.includes(JSON.stringify(v))));
  };
  /** A throwaway attempt plays every round with an empty answer, then asks for each round's reveal (and board). */
  const room_pub = (room: unknown, r: number) => (room as { puzzles_public: unknown[] }).puzzles_public[r - 1];
  async function sweep(db: ReturnType<typeof store>, room: { id: string; round_count: number; closes_at: string; kind: string }, userId: string, board: boolean) {
    const { attemptFor } = asyncServer;
    const attempt = (await attemptFor(db.client, room.id, userId))!;
    let t = NOW + 1000;
    let locked = 0, open = 0, leaked: string[] = [], scored = 0;
    for (let r = 1; r <= room.round_count; r++) {
      const s = await asyncServer.startAsyncRound(db.client, room as never, attempt, r, t);
      if (!s.ok) throw new Error(`round ${r}: ${s.message}`);
      const receive = t + puzzlePrepMs(s.puzzle) + 1000;
      const sub = await quietly(() => asyncServer.submitAsyncAnswer(db.client, room as never, attempt, { round: r, answer: "", msRemaining: puzzleTimeLimitMs(s.puzzle) - 1000 }, receive));
      const priv = privOf(db, room.id, r);
      const hasPriv = Object.keys(priv).some((k) => k !== "type");
      const reveal = await quietly(() => asyncServer.asyncRoundReveal(db.client, room as never, attempt, r, receive + 10));
      if (!reveal.ok) throw new Error(`reveal ${r}: ${reveal.message}`);
      if (reveal.result.score === (sub as { score?: number }).score) scored++;
      const responses: unknown[] = [reveal];
      // The reveal's puzzle is exactly the public half while locked (the stored public half, nothing merged in).
      if (Object.keys(priv).some((k) => k !== "type") && JSON.stringify(reveal.puzzle) !== JSON.stringify(room_pub(room, r))) leaked.push(`round ${r} reveal puzzle is not the public half`);
      if (board) {
        const b = await quietly(() => challengeRoundBoard(db.client, room as never, attempt, r, receive + 10));
        if (!b.ok) throw new Error(`board ${r}: ${b.message}`);
        // This round's rows here; every earlier round's rows against that round's own private half.
        responses.push({ ...b.board, results: b.board.results.filter((row) => row.round_number === r) });
        for (let e = 1; e < r; e++)
          leaked.push(...leaks(b.board.results.filter((row) => row.round_number === e), privOf(db, room.id, e)).map(([k]) => `board ${r}, round ${e} row .${k}`));
        if (hasPriv && (b.board.correctAnswer !== null || b.board.solutionLock?.kind !== "challenge")) leaked.push(`board ${r} answer line`);
      }
      if (hasPriv) {
        locked++;
        responses.forEach((resp, i) => leaked.push(...leaks(resp, priv).map(([k]) => {
          const text = JSON.stringify(resp);
          const at = text.indexOf(`"${k}":`);
          return `round ${r} ${s.puzzle.type}.${k} in ${i === 0 ? "reveal" : "board"} (${at >= 0 ? text.slice(Math.max(0, at - 60), at + 30) : "by value"})`;
        })));
        if (reveal.correctAnswer !== null || !reveal.solutionLock || reveal.solutionLock.unlocksAt !== room.closes_at) leaked.push(`round ${r} answer line or lock`);
      } else {
        open++;
        if (reveal.solutionLock !== null) leaked.push(`round ${r} ${s.puzzle.type} locked with nothing private`);
      }
      // Once the window closes, the full puzzle and answer come back.
      const after = await quietly(() => asyncServer.asyncRoundReveal(db.client, room as never, attempt, r, Date.parse(room.closes_at)));
      if (!after.ok || after.solutionLock !== null || Object.keys(splitPuzzle(after.puzzle).priv).filter((k) => k !== "type").length !== Object.keys(priv).filter((k) => k !== "type").length)
        leaked.push(`round ${r} not opened after the close`);
      t = receive + 60_000;
    }
    return { locked, open, leaked, scored };
  }

  // The daily: a throwaway device plays all six rounds with empty answers.
  const dailyDb = store();
  const daily = await quietly(() => ensureDailyRoom(dailyDb.client, "puzzle", NOW, "u1"));
  await asyncServer.startAttempt(dailyDb.client, daily, "throwaway", { name: "Tmp", colour: null, icon: null }, NOW);
  const d = await sweep(dailyDb, daily, "throwaway", false);
  check(d.locked >= 3 && d.leaked.length === 0, `locked solutions: the daily's reveals carry no private field or answer before midnight (${d.locked} locked, ${d.open} with nothing private; ${d.leaked.join(", ") || "no leaks"})`);
  check(d.scored === daily.round_count, `locked solutions: the player's own score comes back at once on every daily round (${d.scored} of ${daily.round_count})`);

  // A challenge: its creator plays every round, round board included.
  const chDb = store();
  const made = await quietly(() => createChallenge(chDb.client, "maker", { categories: ["logic", "pattern", "word", "attention"], rounds: 6, who: { name: "Maker", colour: null, icon: null } }, NOW));
  if (!made.ok) throw new Error(made.message);
  const found = (await challengeByCode(chDb.client, made.code))!;
  const c = await sweep(chDb, found.room, "maker", true);
  check(c.locked >= 3 && c.leaked.length === 0, `locked solutions: a challenge's reveals and round boards carry no private field or answer line before it closes (${c.locked} locked; ${c.leaked.join(", ") || "no leaks"})`);
  {
    const { challengeFinalBoard } = await import("../src/lib/duel/challenge.server");
    const fresh = (await challengeByCode(chDb.client, made.code))!;
    const maker = (await asyncServer.attemptFor(chDb.client, fresh.room.id, "maker"))!;
    const finalBoard = await quietly(() => challengeFinalBoard(chDb.client, fresh, maker, NOW + 3_600_000));
    const finalLeaks = finalBoard.ok
      ? Array.from({ length: fresh.room.round_count }, (_, i) => i + 1).flatMap((r) =>
          leaks(finalBoard.board.results.filter((row) => row.round_number === r), privOf(chDb, fresh.room.id, r)).map(([k]) => `round ${r}.${k}`),
        )
      : ["no final board"];
    check(finalLeaks.length === 0, `locked solutions: the challenge's final board carries no private field before it closes (${finalLeaks.join(", ") || "none"})`);
  }

  // Every active puzzle with a private half: an empty answer's stored extra, cut by lockedExtra, names no private field.
  {
    const { ACTIVE_PUZZLE_TYPES } = await import("../src/lib/duel/registry");
    const { generatePuzzle, gradeAnswer } = await import("../src/lib/duel/generate.server");
    // Changed with Joe's approval, 13 Nov 2026: the fixed seed for Chroma Lines' board in the sweep below.
    const { withSeededRandom } = await import("../src/lib/duel/random");
    const FLOW_SWEEP_SEED = 20261113;
    const named = (value: unknown, keys: Set<string>): string[] => {
      if (Array.isArray(value)) return value.flatMap((v) => named(v, keys));
      if (!value || typeof value !== "object") return [];
      return Object.entries(value as Record<string, unknown>).flatMap(([k, v]) => [...(keys.has(k) ? [k] : []), ...named(v, keys)]);
    };
    let typesWithPriv = 0, before = 0;
    const left: string[] = [];
    for (const type of ACTIVE_PUZZLE_TYPES) {
      // Changed with Joe's approval, 13 Nov 2026: Chroma Lines (flow) is dealt on a fixed seed (the same generatePuzzle
      // call, every draw from withSeededRandom), so its random-restart generator can never fail to find a unique
      // board mid-check; every other game, and every assertion, as before.
      const full = await quietly(async () =>
        type === "flow" ? withSeededRandom(FLOW_SWEEP_SEED, () => generatePuzzle(type as never)) : generatePuzzle(type as never));
      const { priv } = splitPuzzle(full);
      const keys = new Set(Object.keys(priv).filter((k) => k !== "type"));
      if (!keys.size) continue;
      typesWithPriv++;
      for (const answer of ["", "x"]) {
        const graded = await quietly(async () => gradeAnswer(full, answer, 30_000));
        if (named(graded.extra, keys).length) before++;
        const cut = named(asyncServer.lockedExtra(graded.extra ?? null, priv), keys);
        if (cut.length) left.push(`${type}: ${cut.join(",")}`);
      }
    }
    console.log(`  locked-solution sweep: ${typesWithPriv} puzzles with a private half; ${before} raw extras named a private field`);
    check(typesWithPriv >= 30 && left.length === 0, `locked solutions: on all ${typesWithPriv} active puzzles with a private half, a locked result's extra names no private field (${before} raw extras did; ${left.join("; ") || "none left"})`);
  }

  // The lock itself.
  const room = { kind: "daily_puzzle", closes_at: "2026-10-28T00:00:00.000Z" };
  const close = Date.parse(room.closes_at);
  check(asyncServer.solutionLockFor(room, { type: "sudoku", solution: [1] }, close - 1)?.kind === "daily" && asyncServer.solutionLockFor(room, { type: "sudoku", solution: [1] }, close) === null, "locked solutions: the lock holds to the close and opens on it");
  check(asyncServer.solutionLockFor(room, { type: "breaker" }, close - 1) === null && asyncServer.solutionLockFor(room, null, close - 1) === null, "locked solutions: nothing private, no lock (arcade rounds)");
  check(asyncServer.solutionLockFor({ kind: "challenge", closes_at: room.closes_at }, { type: "sudoku", solution: [1] }, close - 1)?.kind === "challenge", "locked solutions: a challenge's lock is the challenge's");
  check(solutionLockText({ kind: "daily", unlocksAt: room.closes_at }) === "Solution unlocks at midnight" && solutionLockText({ kind: "challenge", unlocksAt: room.closes_at }) === "Solution unlocks when the challenge closes", "locked solutions: the lock lines read as agreed");
  check(revealLockLine({ solutionLock: { kind: "daily", unlocksAt: room.closes_at } }) === "Solution unlocks at midnight" && revealLockLine({ solutionLock: null }) === null && revealLockLine(null) === null, "locked solutions: the async screens pass the line only while locked");
  const reveal = src("src/components/duel/AnswerReveal.tsx");
  check(/answersReady && solutionLock \? \(\s*<SolutionLocked/.test(reveal) && /answersReady && !solutionLock \? <SolutionSwitch/.test(reveal), "locked solutions: the reveal draws the lock line in the board's place (no board, no Solution / Yours switch)");
  check(/solutionLock=\{revealLockLine\(reveal\)\}/.test(src("src/components/async/AsyncRun.tsx")) && /solutionLock=\{revealLockLine\(shown\)\}/.test(src("src/components/async/AsyncResults.tsx")), "locked solutions: the daily and challenge reveals (live and from results) pass the lock");
  check(/Date\.now\(\)/.test(fnText("src/lib/duel/asyncRoom.functions.ts", "asyncRevealFn")) && /Date\.now\(\)/.test(fnText("src/lib/duel/challenge.functions.ts", "challengeRoundBoardFn")), "locked solutions: both calls judge the lock on the server's clock");
  // Changed with Joe's approval, 4 Dec 2026 (stage 8 PR 8: one-game challenges).
  // One-game challenges (stage 8 PR 8): a challenge room like any other, so the lock above holds its solution; made only
  // from a result that has stopped taking answers.
  const og = src("src/lib/duel/oneGameChallenge.server.ts");
  check(/storeChallenge\(/.test(og) && !/kind: "(daily|daily_puzzle|daily_arcade)"/.test(og), "locked solutions: a one-game challenge is stored as a challenge room, so its solution stays on the server until it closes");
  check(/Wait for the round to finish/.test(og) && /nowMs < msOf\(room\.closes_at\)/.test(og), "locked solutions: a one-game challenge is made from a room round only once it stops taking answers, and from a Daily round only once its day has closed");
}

/* ------------------------------------------------------------------ H1: practice deals ---- */
{
  const seal = await import("../src/lib/duel/practiceSeal.server");
  const { splitPuzzle, mergePuzzle } = await import("../src/lib/duel/secrets");
  const { generateTower } = await import("../src/lib/duel/tower.server");
  const full = generateTower();
  const { pub, priv } = splitPuzzle(full);
  const token = await seal.sealDeal(pub, priv as Record<string, unknown>);
  const opened = await seal.openDeal(token, pub);
  check(!!opened && opened.priv["type"] === "tower" && JSON.stringify(mergePuzzle(opened.pub, opened.priv)) === JSON.stringify(mergePuzzle(pub, priv)), "practice deals: a deal opens for the public half it was dealt with, merging to the dealt puzzle");
  const roundTrip = JSON.parse(JSON.stringify(pub));
  check(!!(await seal.openDeal(token, roundTrip)), "practice deals: the public half after a JSON round trip (the phone's copy) still matches");
  check(!!(await seal.openDeal(token, mergePuzzle(pub, priv))), "practice deals: the full puzzle sent back (the reveal's demo save) matches on its public fields");
  const forged = { ...(pub as unknown as Record<string, unknown>), discs: 14, start: [[14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1], [], [], []] };
  check((await seal.openDeal(token, forged)) === null, "practice deals: a public half with Hanoi's disc count changed is refused");
  check((await seal.openDeal(token, { ...(pub as unknown as Record<string, unknown>), timeLimitMs: 10_000_000 })) === null, "practice deals: a public half with the clock changed is refused");
  check((await seal.openDeal(token, { ...(pub as unknown as Record<string, unknown>), type: "sudoku" })) === null, "practice deals: another game's type is refused");
  const legacy = await seal.seal(priv);
  check((await seal.openDeal(legacy, pub)) === null, "practice deals: a token sealed without the digest (before the fix) is refused");
  check((await seal.openDeal("not-a-token", pub)) === null && (await seal.openDeal(token, null)) === null, "practice deals: a malformed token or puzzle is refused, not thrown");
  let threw = false;
  try {
    await seal.openDealOrThrow(token, forged);
  } catch (e) {
    threw = e instanceof Error && /didn’t load/.test(e.message);
  }
  check(threw, "practice deals: live calls get the usual \"didn’t load\" error for a refused token");
  // Secret fields the phone sends are dropped before the merge (the sealed half always wins, and nothing else rides in).
  const withSecret = { ...(pub as unknown as Record<string, unknown>), solution: [{ from: 0, to: 1 }] };
  const o2 = await seal.openDeal(token, withSecret);
  check(!!o2 && !("solution" in (o2.pub as unknown as Record<string, unknown>)), "practice deals: a secret field sent by the phone is not part of the public half merged");
  // An arcade deal (no private half): the seed and stamps are bound too.
  const arcadePub = { type: "breaker", seed: 12345, brkRev: 11 } as never;
  const arcadeToken = await seal.sealDeal(arcadePub, { type: "breaker" });
  check(!!(await seal.openDeal(arcadeToken, arcadePub)) && (await seal.openDeal(arcadeToken, { type: "breaker", seed: 1, brkRev: 11 })) === null && (await seal.openDeal(arcadeToken, { type: "breaker", seed: 12345, brkRev: 5 })) === null, "practice deals: an arcade deal's seed and stamp can't be swapped");

  // Every practice handler that merges the phone's half goes through openDeal, and every deal is sealed with its digest.
  const pf = src("src/lib/duel/practice.functions.ts");
  check(!/\bunseal(Raw)?\([^)]*\)\s*;?\s*\n[^\n]*mergePuzzle\(data\.puzzle/.test(pf) && !/mergePuzzle\(data\.puzzle/.test(pf), "practice deals: no handler merges the phone's puzzle as sent (mergePuzzle(data.puzzle …) is gone)");
  for (const name of ["practiceGradeFn", "practiceGradeQueuedFn", "practiceCheckMovesFn", "saveIntroDemoFn", "savePuzzleDemoFn"]) {
    check(/openDeal(OrThrow)?\(/.test(fnText("src/lib/duel/practice.functions.ts", name)), `practice deals: ${name} opens its token through openDeal`);
  }
  const word = fnText("src/lib/duel/practice.functions.ts", "practiceCheckWordFn");
  check((word.match(/openDealOrThrow\(/g) ?? []).length === 2, "practice deals: practiceCheckWordFn's two sealed games (Roundabout, Lookout) open through openDeal");
  check(!/\bseal\(\{/.test(pf) && (pf.match(/sealDeal\(/g) ?? []).length >= 4, "practice deals: every practice deal (live, intro example, pack) is sealed with sealDeal");
  const queued = fnText("src/lib/duel/practice.functions.ts", "practiceGradeQueuedFn");
  check(/reason: "deal"/.test(queued) && !/pack !== undefined &&/.test(queued), "practice deals: a queued run is checked against its digest whether or not it came from a pack");

  // Hanoi: no table for an illegal board, legal boards grade as before, the cache stays small.
  const progress = await import("../src/lib/duel/puzzleProgress");
  progress.clearProgressCaches();
  const legalShare = progress.rev3Progress({ puzzle: full, answer: "", extra: null, latestMs: 0 });
  check(typeof legalShare === "number" && legalShare >= 0 && legalShare <= 1, `practice deals: a dealt Hanoi board still has a progress share (${legalShare})`);
  const t0 = Date.now();
  const huge = progress.rev3Progress({ puzzle: forged as never, answer: "", extra: null, latestMs: 0 });
  check(huge === 0 && Date.now() - t0 < 200, `practice deals: a 14-disc board gets no credit and no table (${huge}, ${Date.now() - t0} ms)`);
  check(!progress.towerBoardLegal(4, 0, 14) && !progress.towerBoardLegal(5, 0, 9) && !progress.towerBoardLegal(4, 4, 9) && !progress.towerBoardLegal(3, 0, 1.5) && progress.towerBoardLegal(4, 3, 9) && progress.towerBoardLegal(3, 2, 9), "practice deals: towerBoardLegal takes 3–4 pegs, a target among them and at most 10 discs");
  for (let target = 0; target < 4; target++)
    for (const discs of [6, 7, 8, 9, 10]) {
      const start = [Array.from({ length: discs }, (_, i) => discs - i), [], [], []];
      progress.rev3Progress({ puzzle: { ...full, start, discs, targetPeg: target } as never, answer: "", extra: null, latestMs: 0 });
    }
  check(progress.progressCacheSizes().tower <= progress.TOWER_TABLE_CAP, `practice deals: the Hanoi cache holds at most ${progress.TOWER_TABLE_CAP} tables (${progress.progressCacheSizes().tower})`);
  // Rings: any pattern number folds onto the real patterns, so the cache can't grow without bound.
  const { generateRings } = await import("../src/lib/duel/rings.server");
  const { RING_PATTERNS } = await import("../src/lib/duel/rings");
  const rings = generateRings();
  progress.clearProgressCaches();
  const baseline = progress.rev3Progress({ puzzle: rings, answer: "0,2", extra: null, latestMs: 0 });
  for (let k = 1; k <= 40; k++)
    progress.rev3Progress({ puzzle: { ...rings, pattern: rings.pattern + k * RING_PATTERNS.length } as never, answer: "0,2", extra: null, latestMs: 0 });
  const again = progress.rev3Progress({ puzzle: { ...rings, pattern: rings.pattern + 7 * RING_PATTERNS.length } as never, answer: "0,2", extra: null, latestMs: 0 });
  check(progress.progressCacheSizes().rings <= RING_PATTERNS.length && again === baseline, `practice deals: 40 pattern numbers for one pattern share its table (${progress.progressCacheSizes().rings} cached; ${again} = ${baseline})`);
}

/* ------------------------------------------------------------------ M2: names and chat ---- */
{
  const names = await import("../src/lib/duel/displayName.server");
  const { NAME_REFUSED_MESSAGE } = await import("../src/lib/duel/boardName.server");
  const clean = names.cleanDisplayName;
  check(clean("Jo‮evil") === "Joevil" && clean("A​li") === "Ali" && clean("Sa\u0000m\u0007") === "Sam" && clean("Ｓａｍ") === "Sam", "names: bidi, zero-width and control characters are dropped; full-width letters read plain");
  const emoji = clean("😀".repeat(20));
  check(Array.from(emoji).length === names.DISPLAY_NAME_MAX && !/[\uD800-\uDBFF](?![\uDC00-\uDFFF])/.test(emoji), "names: names are cut by code point (no half emoji)");
  check(clean("a\uD800b") === "ab", "names: a lone surrogate is dropped");
  check(clean(42 as unknown) === "42" && clean({} as unknown) === "" && clean(null) === "", "names: a non-string name is no name (never a 500)");
  const refused = ["f​uck", "fυck", "Ｆｕｃｋ", "fück", "Joulz", "J0ULZ fan", "Duelz", "Admin", "moderator"];
  const allowed = ["Cassie", "Dickens", "Scunthorpe", "Hancock", "Ali 😀", "Zoë", "Sam", "Jo", "Teamster", "Penistone"];
  const wrongRefused = allowed.filter((n) => names.nameRefusal(clean(n)) !== null);
  const wrongAllowed = refused.filter((n) => names.nameRefusal(clean(n)) === null);
  check(wrongRefused.length === 0, `names: ordinary names are allowed (${wrongRefused.join(", ") || "all"})`);
  check(wrongAllowed.length === 0, `names: look-alike, zero-width and reserved names are refused (${wrongAllowed.join(", ") || "all"})`);
  check(names.nameRefusal("fυck")?.message === NAME_REFUSED_MESSAGE && names.nameRefusal("Joulz")?.reason === "reserved", "names: an offensive name gets the board's message, a reserved one its own");
  check(names.copiedDisplayName("fυck") === "Player" && names.copiedDisplayName("  Ali‮  ") === "Ali" && names.copiedDisplayName("") === "Player", "names: a room name copied onto a challenge board is cleaned, and a refused one becomes Player");
  const chat = names.censorChat(names.cleanChatText("hi fuckyou and  sh1t‮\nbye", 120));
  check(chat === "hi ★★★ and ★★★ bye", `names: chat strips bidi characters and masks joined words ("${chat}")`);
  check(names.censorChat("Scunthorpe is glass half full, assess") === "Scunthorpe is glass half full, assess", "names: chat's mask leaves ordinary words alone");
  const duel = src("src/lib/duel/duel.functions.ts");
  check(/cleanDisplayName\(name\)/.test(duel) && !/\(name \?\? ""\)\.trim\(\)\.slice\(0, 14\)/.test(duel), "names: rooms store names through cleanDisplayName");
  check(/roomNameRefusal\(data\.displayName\)/.test(fnText("src/lib/duel/duel.functions.ts", "createRoomFn")) && /roomNameRefusal\(data\.displayName\)/.test(fnText("src/lib/duel/duel.functions.ts", "joinRoomFn")), "names: creating and joining a room refuse an offensive or reserved name");
  check(/nameRefusal\(name\)/.test(src("src/lib/duel/daily.functions.ts")) && /nameRefusal\(name\)/.test(src("src/lib/duel/challenge.functions.ts")), "names: the daily and challenge starts use the same refusal");
  check(/copiedDisplayName\(player\.display_name\)/.test(src("src/lib/duel/challenge.server.ts")), "names: a room's names copied onto a challenge go through copiedDisplayName");
  const chatFn = src("src/lib/duel/chat.functions.ts");
  check(/cleanChatText\(data\.text/.test(chatFn) && /censorChat\(text\)/.test(chatFn), "names: chat is cleaned and masked by the shared helpers");
}

/* ------------------------------------------------------------------ M4: rate limits ---- */
{
  const rl = await import("../src/lib/duel/rateLimit.server");
  const answering = (error: unknown, data: unknown = true) => ({ rpc: async () => ({ data, error }) });
  const throwing = { rpc: async () => { throw new Error("network down"); } };
  const id = "00000000-0000-4000-8000-000000000000";
  check(await rl.withinRateLimit(answering(null, true), id, rl.CREATE_ROOM_LIMIT), "rate limits: under the limit, allowed");
  check(!(await rl.withinRateLimit(answering(null, false), id, rl.CREATE_ROOM_LIMIT)), "rate limits: over the limit, refused");
  check(!(await rl.withinRateLimit(answering({ code: "57014", message: "canceling statement" }), id, rl.CREATE_ROOM_LIMIT)), "rate limits: a database error refuses a create (fail closed)");
  check(!(await rl.withinRateLimit(throwing, id, rl.CHALLENGE_CREATE_LIMIT)), "rate limits: a thrown error refuses a challenge create (fail closed)");
  check(await rl.withinRateLimit(answering({ code: "PGRST202", message: "Could not find the function public.take_rate_limit" }), id, rl.CREATE_ROOM_LIMIT), "rate limits: the counter function missing (migration not applied) still lets a create through");
  check(await rl.withinRateLimit(answering({ code: "57014", message: "x" }), id, rl.ROOM_LOOKUP_LIMIT), "rate limits: other buckets still fail open");
  check(!!rl.CREATE_ROOM_LIMIT.failClosed && !!rl.CHALLENGE_CREATE_LIMIT.failClosed && !!rl.IP_CREATE_ROOM_LIMIT.failClosed && !rl.ROOM_LOOKUP_LIMIT.failClosed, "rate limits: only the create buckets fail closed");
  const k1 = await rl.addressKey("203.0.113.9");
  check(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(k1) && k1 === (await rl.addressKey("203.0.113.9")) && k1 !== (await rl.addressKey("203.0.113.10")) && !k1.includes("203"), "rate limits: an address keys its bucket by a stable uuid-shaped hash (the address is never stored)");
  check(await rl.withinIpRateLimit(rl.IP_PRACTICE_DEAL_LIMIT, answering(null, false)), "rate limits: with no request (no address) the per-address limit allows the call");
  const pf = "src/lib/duel/practice.functions.ts";
  for (const [name, kind] of [["practiceGenerateFn", "deal"], ["practiceSameDealFn", "deal"], ["practicePackFn", "pack"], ["practiceGradeFn", "grade"], ["practiceGradeQueuedFn", "grade"], ["practiceCheckWordFn", "check"], ["practiceCheckMovesFn", "check"]] as const)
    check(fnText(pf, name).includes(`practiceLimit("${kind}")`), `rate limits: ${name} is limited per address (${kind})`);
  check(/withinIpRateLimit\(IP_CREATE_ROOM_LIMIT/.test(fnText("src/lib/duel/duel.functions.ts", "createRoomFn")), "rate limits: making a room is limited per address too");
  const cf = "src/lib/duel/challenge.functions.ts";
  check(/withinIpRateLimit\(IP_CHALLENGE_CREATE_LIMIT/.test(fnText(cf, "createChallengeFn")) && /withinIpRateLimit\(IP_CHALLENGE_CREATE_LIMIT/.test(fnText(cf, "challengeFromRoomFn")), "rate limits: making a challenge is limited per address too");
  check(/START_ROOM_LIMIT/.test(fnText("src/lib/duel/duel.functions.ts", "startRoomFn")) && /CHALLENGE_START_LIMIT/.test(fnText(cf, "startChallengeFn")) && /PLAYER_LOOK_LIMIT/.test(fnText("src/lib/duel/duel.functions.ts", "setPlayerLookFn")), "rate limits: starting a room or challenge and changing a look have per-user buckets");
  // Changed with Joe's approval, 4 Dec 2026 (stage 8 PR 8: one-game challenges).
  check(/withinIpRateLimit\(IP_CHALLENGE_CREATE_LIMIT/.test(fnText(cf, "challengeFromResultFn")) && /ROOM_LOOKUP_LIMIT/.test(fnText(cf, "oneGameInfoFn")), "rate limits: a one-game challenge is limited like any other challenge, and its link's lookups too");
}

/* ------------------------------------------------------------------ M5: headers ---- */
{
  const h = await import("../src/lib/securityHeaders");
  const https = h.securityHeadersFor("https://joulz.uk/practice");
  check(/frame-ancestors 'self'/.test(https["Content-Security-Policy"] ?? "") && !/\*\.lovable\.app/.test(h.FRAME_ANCESTORS) && https["X-Content-Type-Options"] === "nosniff" && https["Referrer-Policy"] === "strict-origin-when-cross-origin" && /max-age=\d{7,}/.test(https["Strict-Transport-Security"] ?? ""), "headers: frame-ancestors, nosniff, referrer policy and HSTS over HTTPS");
  check(!("Strict-Transport-Security" in h.securityHeadersFor("http://localhost:3000/")), "headers: no HSTS over plain HTTP");
  const before = new Response("<p>hi</p>", { status: 200, headers: { "content-type": "text/html", "Referrer-Policy": "no-referrer" } });
  const after = h.withSecurityHeaders(before, "https://joulz.uk/");
  check(after.headers.get("x-content-type-options") === "nosniff" && after.headers.get("referrer-policy") === "no-referrer" && after.headers.get("content-type") === "text/html" && (await after.text()) === "<p>hi</p>", "headers: headers added, existing ones and the body kept");
  check(h.withSecurityHeaders(new Response(null, { status: 304 }), "https://joulz.uk/").status === 304, "headers: a 304 passes through");
  const server = src("src/server.ts");
  check(/withSecurityHeaders\(response, request\.url\)/.test(server) && (server.match(/secured\(/g) ?? []).length >= 3 && /import\.meta\.env\.PROD/.test(server), "headers: the server entry adds them to every production response, the error page included");
}

/* ------------------------------------------------------------------ M6: players who left ---- */
{
  const df = "src/lib/duel/duel.functions.ts";
  for (const name of ["submitAnswerFn", "readyUpFn", "checkWordFn", "checkMovesFn", "setPlayerLookFn"]) {
    const text = fnText(df, name);
    const left = text.indexOf("playerHasLeft(");
    check(left > 0 && left < text.indexOf("getRoom(") , `left players: ${name} refuses a player who left before reading the room`);
  }
  const submit = fnText(df, "submitAnswerFn");
  const reactivate = submit.indexOf('setPlayerStatus(client, player.id, "active")');
  check(reactivate > 0 && submit.indexOf("playerHasLeft(") < reactivate, "left players: an answer never brings a player who left back (only one who went quiet)");
  const { playerHasLeft } = await import("../src/lib/duel/duel.functions");
  check(playerHasLeft({ status: "left" }) && !playerHasLeft({ status: "inactive" }) && !playerHasLeft({ status: "active" }), "left players: left is refused; inactive and active are not");
}

/* ------------------------------------------------------------------ M7: intro demos ---- */
{
  const { demoSavesOpen } = await import("../src/lib/duel/demoSaves.server");
  check(!demoSavesOpen(true, undefined) && !demoSavesOpen(true, "true") && demoSavesOpen(true, "1") && demoSavesOpen(false, undefined), "demo saves: a production build takes demo saves only with INTRO_DEMO_SAVES=1; a dev server always");
  const pf = "src/lib/duel/practice.functions.ts";
  for (const name of ["saveIntroDemoFn", "savePuzzleDemoFn"])
    check(/data\.dev !== true \|\| !\(await demoSavesAllowed\(\)\)/.test(fnText(pf, name)), `demo saves: ${name} asks the server, not only the phone's dev flag`);
  check(/withinIpRateLimit\(IP_DEMO_KEY_LIMIT\)/.test(fnText(pf, "checkDemoKeyFn")), "demo saves: key guesses are limited per address");
}

/* ------------------------------------------------------------------ L1: error text ---- */
{
  const { dbError, DB_ERROR_MESSAGE, isUuid } = await import("../src/lib/duel/dbError");
  const quiet = console.error;
  console.error = () => {};
  const e = dbError({ message: 'invalid input syntax for type uuid: "x"', code: "22P02" }, "duel");
  console.error = quiet;
  check(e.message === DB_ERROR_MESSAGE && !/uuid|syntax/.test(e.message), "database errors: a database error becomes a plain message");
  check(isUuid("123e4567-e89b-42d3-a456-426614174000") && !isUuid("x") && !isUuid(42), "database errors: isUuid");
  for (const file of ["duel.functions.ts", "roomSettings.server.ts", "playerLook.server.ts", "reveal.server.ts", "asyncRoom.server.ts", "challenge.server.ts"])
    check(!/throw new Error\(\w+\.message\)/.test(src(`src/lib/duel/${file}`)), `database errors: ${file} never throws a database error's own text`);
  const duel = src("src/lib/duel/duel.functions.ts");
  const getRoom = duel.slice(duel.indexOf("async function getRoom"), duel.indexOf("async function getPlayers"));
  check(getRoom.indexOf("readRoom(client, roomId)") > 0 && getRoom.indexOf("isUuid(roomId)") > 0 && getRoom.indexOf("isUuid(roomId)") < getRoom.indexOf("readRoom(client, roomId)"), "database errors: getRoom refuses an id that isn't a uuid before querying");
}

/* ------------------------------------------------------------------ L3: chat limits ---- */
{
  const rl = await import("../src/lib/duel/rateLimit.server");
  const { MESSAGE_MIN_GAP_MS, MESSAGE_MAX_PER_PLAYER } = await import("../src/lib/duel/chatConstants");
  const gap = rl.chatGapLimit(MESSAGE_MIN_GAP_MS);
  const cap = rl.chatRoomLimit("room-1", MESSAGE_MAX_PER_PLAYER);
  // A counter as take_rate_limit keeps it (atomic per user and bucket): ten parallel sends, one through the gap.
  const hits = new Map<string, number>();
  const counter = { rpc: async (_: string, a: { p_user_id: string; p_bucket: string; p_max: number }) => {
    const key = `${a.p_user_id}:${a.p_bucket}`;
    const n = (hits.get(key) ?? 0) + 1;
    hits.set(key, n);
    return { data: n <= a.p_max, error: null };
  } };
  const through = (await Promise.all(Array.from({ length: 10 }, () => rl.withinRateLimit(counter, "u", gap)))).filter(Boolean).length;
  check(gap.max === 1 && gap.windowSeconds === 2 && through === 1, `chat buckets: one of ten parallel sends passes the gap (${through})`);
  check(cap.max === MESSAGE_MAX_PER_PLAYER && cap.bucket.includes("room-1") && rl.chatRoomLimit("room-2", 30).bucket !== cap.bucket, "chat buckets: the per-room cap is its own bucket per room");
  const chat = src("src/lib/duel/chat.functions.ts");
  const at = chat.indexOf("chatGapLimit(MESSAGE_MIN_GAP_MS)");
  check(at > 0 && chat.indexOf("chatRoomLimit(data.roomId, MESSAGE_MAX_PER_PLAYER)") > at && at < chat.indexOf("insertRoomMessage(supabaseAdmin, {"), "chat buckets: both buckets are taken before the message is stored");
}

/* ------------------------------------------------------------------ L4: beta events ---- */
{
  const { shareEventRow } = await import("../src/lib/duel/betaRecord.server");
  const row = shareEventRow("u", { event: "share_tap", method: "native", duelId: "123e4567-e89b-42d3-a456-426614174000", roomCode: "ABCD", place: 14, players: 16, rounds: 6 });
  check(row?.place === 14 && row.players === 16, "beta events: a 16-player room's share keeps its place and count");
  check(shareEventRow("u", { event: "share_tap", place: 17, players: 17 })?.place === null, "beta events: past 16 in a room is still refused");
  check(/agreedAt: new Date\(\)\.toISOString\(\)/.test(src("src/lib/beta/terms.functions.ts")), "beta events: the terms date stored is the server's");
  check(/BETA_EVENT_LIMIT/.test(src("src/lib/beta/terms.functions.ts")) && /BETA_EVENT_LIMIT/.test(src("src/lib/duel/share.functions.ts")), "beta events: share and terms events are rate limited");
}

/* ------------------------------------------------------------------ L7: seeds in logs ---- */
{
  const { readdirSync, statSync } = await import("node:fs");
  const walk = (dir: string): string[] =>
    readdirSync(dir).flatMap((name) => {
      const p = `${dir}/${name}`;
      return statSync(p).isDirectory() ? walk(p) : /\.tsx?$/.test(name) ? [p] : [];
    });
  const leaks = walk("src/lib/duel").filter((f) => /console\.(log|info|warn|error)\([^\n]*seed=\$\{/.test(src(f)));
  check(leaks.length === 0, `logs: no log line prints a room or daily seed (${leaks.join(", ") || "none"})`);
}

/* ------------------------------------------------------------------ L8: the seal key ---- */
{
  const seal = await import("../src/lib/duel/practiceSeal.server");
  const old = await seal.seal({ type: "tower", solution: [1] });
  process.env["PRACTICE_SEAL_KEY"] = "a-dedicated-practice-key-for-the-check-0123456789";
  const fresh = await seal.seal({ type: "tower", solution: [2] });
  check(fresh.startsWith("k2.") && !old.startsWith("k2."), "seal key: with PRACTICE_SEAL_KEY a token carries the key id k2");
  check(JSON.stringify(await seal.unsealRaw(fresh)) === JSON.stringify({ type: "tower", solution: [2] }), "seal key: a k2 token opens with the dedicated key");
  check(JSON.stringify(await seal.unsealRaw(old)) === JSON.stringify({ type: "tower", solution: [1] }), "seal key: a token from before (no key id) still opens with the old key");
  process.env["PRACTICE_SEAL_KEY"] = "another-key-entirely-0123456789-abcdefghijklmnop";
  let refused = false;
  try {
    await seal.unsealRaw(fresh);
  } catch {
    refused = true;
  }
  delete process.env["PRACTICE_SEAL_KEY"];
  let refusedNoKey = false;
  try {
    await seal.unsealRaw(fresh);
  } catch {
    refusedNoKey = true;
  }
  check(refused && refusedNoKey, "seal key: a k2 token never opens with another key or with none");
}

/* ------------------------------------------------------------------ L13: the answer cap ---- */
{
  const { standardParts } = await import("../src/lib/duel/generate.server");
  const { answerCapFor } = await import("../src/lib/duel/grade");
  const { TIMELINE_MARK } = await import("../src/lib/duel/standard/timeline");
  const puzzle = { type: "sudoku" } as never;
  const cap = answerCapFor(puzzle);
  const long = "1".repeat(cap * 50);
  const parts = standardParts(puzzle, long);
  check(cap === 4000 && parts.body.length === cap && parts.timeline === null, `answer caps: a standard puzzle's body is cut to its cap (${parts.body.length} of ${long.length})`);
  const timed = standardParts(puzzle, `123${TIMELINE_MARK}[[0,"123"]]`);
  check(timed.body === "123" && timed.timeline === '[[0,"123"]]', "answer caps: a short answer and its timeline split exactly as before");
  check(answerCapFor({ type: "breaker" } as never) === 400_000, "answer caps: arcade run logs keep their 400,000 cap");
}

console.log(`security-fixes-check: ${passes} passed, ${failures.length} failed`);
if (failures.length) {
  console.log(`FAIL: ${failures.length} problems`);
  for (const f of failures) console.log(`  - ${f}`);
  process.exit(1);
}
console.log("PASS: the before-the-move security fixes hold");
process.exit(0);
