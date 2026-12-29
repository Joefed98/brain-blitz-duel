/**
 * rated-broken-log-check (25 Dec 2026, Joe's rule; src/lib/duel/brokenLog.ts): a broken game log can't stop the other
 * player's rating from moving. Whoever sends one scores 0 for that game, the match settles as normal and the flag is
 * kept against them.
 *
 * 1. Every game with a recorded log: a log with a wrong score, another seed or altered inputs or checkpoints is graded
 *    0 with the flag kept, or is an honest log after all; never flagged with its points.
 * 2. Whole rated matches from the queue to the result screen (rated-phones.ts, on a local PostgreSQL 16 with every
 *    migration): each kind of broken log from the losing player leaves the winner exactly the rating, placement and
 *    Joules they'd have if that player had done nothing; one from the player ahead costs them that game; both players
 *    sending one draws it; a recorded match; and a match made before the rule still freezes as it did.
 */
import { installServerFnPlugin, postgresBin, SERVICE_KEY, ANON_KEY, callServerFn as call, startLocalDb, startRestServer, userToken, type LocalDb, type RestServer } from "./server-fn-harness";
import { honestRun, PHONE_LOGS, randomPlayer } from "./honest-logs";
import { phoneToken, ratedPhones } from "./rated-phones";
import type { PuzzleData, PuzzleType } from "../src/lib/duel/types";

const NAME = "rated-broken-log-check";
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
async function section(name: string, body: () => Promise<void>): Promise<void> {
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
  say("PASS: a broken log scores its sender 0 for that game and never holds up anybody else's rating.");
  process.exit(0);
}

/** A phone's log: `seed|score|inputs|ended at|checkpoints`, then the phone's own counters. */
const edit = (log: string, change: (parts: string[]) => void): string => {
  const [body = "", ...rest] = log.split("~");
  const parts = body.split("|");
  change(parts);
  return [parts.join("|"), ...rest].join("~");
};
/** What a modified app might send in place of an honest log. */
const BROKEN: Record<string, (log: string) => string> = {
  "a score it didn't earn": (log) => edit(log, (p) => (p[1] = String(Number(p[1]) === 200 ? 199 : 200))),
  "a log of another seed": (log) => edit(log, (p) => (p[0] = String(Number(p[0]) + 1))),
  "no checkpoints": (log) => edit(log, (p) => (p[4] = "")),
  "an altered checkpoint": (log) => edit(log, (p) => (p[4] = (p[4] ?? "").replace(/\d(?=[^\d]*$)/, (d) => String((Number(d) + 1) % 10)))),
  "inputs outside the game": (log) => edit(log, (p) => (p[2] = "1:99:99999999:-99999999:7,1:99:5:5:5,x")),
  "junk": () => "0|200|zz|9|zz",
};

let db: LocalDb | null = null;
let rest: RestServer | null = null;
await section("every game's broken logs", async () => {
  const { buildRoomPuzzles } = await import("../src/lib/duel/generate.server");
  const { gradeRoomAnswer } = await import("../src/lib/duel/roomGrade.server");
  const { isPlayable } = await import("../src/lib/duel/catalogue");
  const { gradedNoRun, scoredZeroForLog, stampLogRev } = await import("../src/lib/duel/brokenLog");
  const { stampPlaceRev } = await import("../src/lib/duel/placeRule");
  const reveal = { phase: "reveal", phaseStartedAt: new Date(0).toISOString(), nowMs: 500 };
  let n = 11;
  const rand = (max: number) => (n = (n * 48_271) % 2_147_483_647) % max;
  for (const type of (Object.keys(PHONE_LOGS) as PuzzleType[]).filter(isPlayable)) {
    const dealt = stampPlaceRev(buildRoomPuzzles({ seed: 25_122_026, roundOrder: [type], recent: [], recentBankKeys: new Set() }).puzzles[0]!) as PuzzleData;
    const p = stampLogRev(dealt);
    const honest = honestRun(p, randomPlayer(p, 60, rand), []).at(-1)!;
    const bad: string[] = [];
    for (const [kind, broken] of Object.entries(BROKEN)) {
      const g = gradeRoomAnswer(p, reveal, broken(honest.answer), 0).graded;
      const zeroed = scoredZeroForLog(g.extra) && g.score === 0 && !g.isCorrect;
      const kept = (g.extra as { flagged?: unknown } | null)?.flagged !== true && (g.score === honest.score || (gradedNoRun(g.extra) && g.score === 0));
      if (kind === "a score it didn't earn" || kind === "a log of another seed" ? !zeroed : !zeroed && !kept) bad.push(`${kind}: ${g.score} ${JSON.stringify(g.extra).slice(0, 80)}`);
    }
    // The same log in a room without the rule is graded as it always was.
    const old = gradeRoomAnswer(dealt, reveal, BROKEN["a score it didn't earn"]!(honest.answer), 0).graded;
    check((old.extra as { flagged?: unknown }).flagged === true && !scoredZeroForLog(old.extra), `${type}: without the stamp a flagged log keeps the grade it always had`);
    check(bad.length === 0, `${type}: a broken log scores 0 and is flagged (${bad.join("; ") || "all kinds"})`);
  }
});

if (!postgresBin()) {
  if (process.env["CI"]) check(false, "no PostgreSQL binaries on the CI runner");
  else say("  NOTE no PostgreSQL binaries found: the matches were not played (CI plays them)");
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
  const { fns, TRIO, START, age, dealOf, good, idle, matchesOf, pair, player, playGame, ratedOnce, ratingsOf, deltasOf, scoreOf, setGames, shown, until, free } = await ratedPhones(NAME, q, check);
  type Outcome = { moved: boolean; frozen: string | null; flagged: boolean; joules: number; result: string; placement: { label: string; played: number; results: { result: string }[] } };
  const outcomeOf = (id: string, who: string) => deltasOf(id, who) as unknown as Outcome;
  /** The flags kept for Joe's review of this match: `player:game`. */
  const flagsOf = (id: string) => q(`SELECT coalesce(string_agg(player_id || ':' || game_idx, ',' ORDER BY game_idx, player_id), '') FROM moderation.rated_flags WHERE match_id = '${id}'`);
  const stampsOf = (room: string) => q(`SELECT string_agg(coalesce(p->>'logRev', 'none'), ',') FROM public.duel_secrets, jsonb_array_elements(puzzles_private) p WHERE duel_id = '${room}'`);
  const runsOf = (id: string, who: string) => Number(q(`SELECT count(*) FROM public.mm_runs WHERE match_id = '${id}' AND owner_id = '${who}'`));
  type Side = "good" | "quiet" | "idle" | keyof typeof BROKEN;
  /** `quiet`: the game played to its end without a touch, a whole honest run. */
  const quiet = (type: PuzzleType) => honestRun(dealOf(type)!.puzzle, () => null, []).at(-1)!.answer;
  const text = (type: PuzzleType, side: Side) => (side === "good" ? good(type) : side === "quiet" ? quiet(type) : side === "idle" ? idle(type) : BROKEN[side]!(good(type)));
  /** One whole match between two new players. */
  const play = async (games: readonly [a: Side, b: Side][], old = false) => {
    const [a, b] = [player(), player()];
    const m = await pair(a, b);
    const dealt = stampsOf(m.room);
    setGames(m.room, TRIO, old);
    for (const [i, [sa, sb]] of games.entries()) await playGame(m.room, i + 1, [[a, text(TRIO[i]!, sa)], [b, text(TRIO[i]!, sb)]]);
    await until(m.room, [a, b], () => false);
    // Asked for by both phones, twice each: rated once.
    await Promise.all([a, b, a, b].map((u) => call(fns.ratedSettleFn, { matchId: m.id }, userToken(u))));
    return { ...m, a, b, dealt };
  };
  const J = JSON.stringify;

  await section("the losing player's broken log", async () => {
    // What the winner gets when the other player does nothing at all in the last game.
    const plain = await play([["good", "idle"], ["quiet", "good"], ["good", "idle"]]);
    check(plain.dealt === "1,1,1", `a new rated match deals every game with the rule (logRev ${plain.dealt})`);
    ratedOnce("no broken log", plain.id, plain.a, plain.b, "a");
    const [want, wantOut] = [J(ratingsOf(plain.a)), outcomeOf(plain.id, plain.a)];
    const placed = ({ placement: x }: Outcome) => J([x.label, x.played, x.results.map((y) => y.result)]);
    check(q(`SELECT puzzles_public::text LIKE '%logRev%' FROM public.duels WHERE id = '${plain.room}'`) === "f", "a phone's copy of the puzzles never names the rule");
    // A friend challenge made from a rated match copies its puzzles, not the rule.
    const { challengeFromRoomFn } = await import("../src/lib/duel/challenge.functions");
    const made = await call(challengeFromRoomFn, { duelId: plain.room }, userToken(plain.a));
    const copied = q(`SELECT string_agg(coalesce(p->>'logRev', 'none'), ',') FROM public.async_room_secrets, jsonb_array_elements(puzzles_private) p`);
    check(made.ok === true && copied === "none,none,none", `a friend challenge made from a rated match doesn't carry the rule (${made.ok ? copied : made.message})`);
    check(wantOut.joules > 0, `a win pays the winner Joules (${wantOut.joules})`);
    for (const kind of Object.keys(BROKEN)) {
      const m = await play([["good", "idle"], ["quiet", "good"], ["good", kind]]);
      const label = `the loser sends ${kind}`;
      await shown(label, m, m.a, m.b, { a: "won", games: [2, 1] });
      ratedOnce(label, m.id, m.a, m.b, "a");
      const [winner, loser] = [outcomeOf(m.id, m.a), outcomeOf(m.id, m.b)];
      check(J(ratingsOf(m.a)) === want && winner.joules === wantOut.joules && placed(winner) === placed(wantOut) && !winner.flagged,
        `${label}: the winner's rating, placement and Joules are what they'd have been without it (${J([ratingsOf(m.a), winner.joules, placed(winner)])}, not ${J([ratingsOf(plain.a), wantOut.joules, placed(wantOut)])})`);
      check(scoreOf(m.room, 2, 3) === 0, `${label}: it scores 0 (${scoreOf(m.room, 2, 3)})`);
      check(flagsOf(m.id) === `${m.b}:2` && loser.flagged && loser.joules === 0, `${label}: the flag is kept against them, once, and they earn no Joules (${flagsOf(m.id)}, ${loser.joules})`);
      check(runsOf(m.id, m.b) === 0 && runsOf(m.id, m.a) === 1, `${label}: their run is never kept as an opponent, the winner's is (${runsOf(m.id, m.b)}, ${runsOf(m.id, m.a)})`);
      await free(label, m.a);
    }
  });

  await section("a broken log with a perfect run in it", async () => {
    // Its sender would have won the game: they lose it, and the match with it.
    const m = await play([["idle", "a score it didn't earn"], ["good", "idle"], ["idle", "no checkpoints"]]);
    await shown("the player ahead sends broken logs", m, m.a, m.b, { a: "won", games: [1, 0] });
    ratedOnce("the player ahead sends broken logs", m.id, m.a, m.b, "a");
    check(flagsOf(m.id) === `${m.b}:0,${m.b}:2`, `the player ahead sends broken logs: each is flagged (${flagsOf(m.id)})`);

    const two = await play([["good", "junk"], ["good", "a log of another seed"]]);
    await shown("broken logs in both games of a 2–0", two, two.a, two.b, { a: "won", games: [2, 0] });
    ratedOnce("broken logs in both games of a 2–0", two.id, two.a, two.b, "a");

    const both = await play([["junk", "junk"], ["good", "idle"], ["idle", "good"]]);
    await shown("both send one", both, both.a, both.b, { a: "drawn", games: [1, 1] });
    ratedOnce("both send one", both.id, both.a, both.b, "draw");
    check([both.a, both.b].every((u) => outcomeOf(both.id, u).flagged && outcomeOf(both.id, u).joules === 0) && flagsOf(both.id).split(",").length === 2, `both send one: both are flagged and neither earns Joules (${flagsOf(both.id)})`);
  });

  await section("an honest player whose game never started", async () => {
    const m = await play([["good", "idle"], ["good", "idle"]]);
    check(flagsOf(m.id) === "" && !outcomeOf(m.id, m.b).flagged, `no answer at all is never flagged (${flagsOf(m.id) || "none"})`);
  });

  await section("a recorded match", async () => {
    q(`DELETE FROM public.mm_runs`);
    const src = await play([["good", "idle"], ["quiet", "good"], ["good", "idle"]]);
    q(`DELETE FROM public.mm_runs WHERE match_id = '${src.id}' AND owner_id <> '${src.a}'`);
    const me = player();
    await call(fns.ratedQueueJoinFn, { format: "bo3", choice: "mixed" }, userToken(me));
    q(`UPDATE public.mm_queue SET joined_at = joined_at - interval '9 seconds' WHERE user_id = '${me}'`);
    const met = await call(fns.ratedQueuePollFn, {}, userToken(me));
    if (!check(met.state === "found" && met.match.kind === "recorded", `a recorded run is met at 8 s (${met.state})`) || met.state !== "found") {
      await call(fns.ratedQueueLeaveFn, {}, userToken(me));
      return;
    }
    const { matchId: id, roomId: room } = met.match as { matchId: string; roomId: string };
    age(id);
    check(stampsOf(room) === "1,1,1", `a recorded match has the rule too (logRev ${stampsOf(room)})`);
    const owner = J(ratingsOf(src.a));
    await playGame(room, 1, [[me, BROKEN["a score it didn't earn"]!(good(TRIO[0]!))]]);
    await playGame(room, 2, [[me, idle(TRIO[1]!)]]);
    await playGame(room, 3, [[me, idle(TRIO[2]!)]]);
    await until(room, [me], () => false);
    await call(fns.ratedSettleFn, { matchId: id }, userToken(me));
    const out = outcomeOf(id, me);
    check(out.result === "loss" && out.moved && out.flagged && out.joules === 0 && Object.values(ratingsOf(me)).every((x) => x < START), `a broken log against a recorded run: a loss, rated, flagged (${J(out).slice(0, 160)})`);
    check(J(ratingsOf(src.a)) !== owner, "a broken log against a recorded run: the run's owner still moves by the owner's rule");
  });

  await section("a match made before the rule", async () => {
    const m = await play([["good", "idle"], ["idle", "good"], ["good", "a score it didn't earn"]], true);
    const [oa, ob] = [outcomeOf(m.id, m.a), outcomeOf(m.id, m.b)];
    check(!oa.moved && !ob.moved && oa.frozen === "flagged_run" && ob.frozen === "flagged_run" && ob.flagged && matchesOf(m.a) === 0,
      `an unstamped match still freezes for both (${oa.frozen}, ${ob.frozen}, ${matchesOf(m.a)} matches)`);
  });
}
