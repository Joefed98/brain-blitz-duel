/**
 * live-rules-check: Joe's seven answers on how a live match ends (26 December 2026; docs/live/audit-fixes-dec26.md, "Joe's
 * seven rules"), in rounds stamped with rules 1 only; one without the stamp ends as it always did.
 *
 *   1. Everybody quiet: no result, unless somebody had already won.
 *   2. Ranked: a connected player who never plays doesn't win on play, only when the rival never came.
 *   3. Ranked: a no-show loses to whoever came, a race's too, and counts as leaving. Nobody came, or no server: nothing.
 *   4. A winner on 0 points earns no placing points.
 *   5. A match that must have a winner and ends level is stored as a draw, and the usual tie-breaks decide.
 *   6. A knockout's drawn live round sends the lower score out; level, the usual tie-breaks.
 *   7. Two runners are enough for a ranked race.
 *
 * On the real hosts by hand (live-fix-kit.ts), then on a local PostgreSQL 16 with every migration and the app's own server
 * functions. Without PostgreSQL's programs that half prints a NOTE locally and fails on CI.
 *
 *   bun scripts/live-rules-check.ts
 */
import { readdirSync, readFileSync } from "node:fs";
import { ARCADE_INPUT_DRAG } from "../src/lib/arcade/engine";
import { generateSprintLive } from "../src/lib/duel/sprint.server";
import { stampPlaceSeats } from "../src/lib/duel/placeRule";
import { liveVerdict } from "../src/lib/duel/roundRank";
import { knockoutOut } from "../src/lib/duel/roomFormats/rules";
import { roundPlacingsOf } from "../src/lib/duel/scoring";
import { roomTieRounds, stampTieRev } from "../src/lib/duel/tieBreak";
import type { PuzzleData, RoundResultRow } from "../src/lib/duel/types";
import { crowdNoResult, crowdResult, type AnyCrowdGame, type CrowdSetup } from "../src/lib/live/crowd/game";
import { CROWD_WAIT_MS } from "../src/lib/live/crowd/protocol";
import { crowdFieldOf, dealtCrowd } from "../src/lib/live/crowd/round";
import { crowdSettleBody } from "../src/lib/live/crowd/settle";
import type { AnyFieldGame, FieldGame } from "../src/lib/live/field/game";
import { FIELD_AWAY_MS, FIELD_WAIT_MS } from "../src/lib/live/field/protocol";
import { replayFieldRecord } from "../src/lib/live/field/record";
import { dealtLive, liveFieldOf, liveGraded, liveRoundMs, liveScores } from "../src/lib/live/field/round";
import { readSettleBody, settleBody } from "../src/lib/live/field/settle";
import { curlChampLiveGame, type CurlChampLiveState } from "../src/lib/live/games/curlchamp/game";
import { rallyLiveGame, type RallyLiveState } from "../src/lib/live/games/rally/game";
import { sprintDeal, sprintLiveGame, type RaceState } from "../src/lib/live/games/sprint/race";
import { LIVE_RULES } from "../src/lib/live/match/rules";
import { LIVE_SIGNATURE_HEADER, signBody } from "../src/lib/live/match/sign";
import type { LiveFieldPart } from "../src/lib/live/match/ticket";
import { gamePlaces, matchOutcome } from "../src/lib/rated/matchmaking";
import { CURL_SKILLS, CurlSimBot } from "./live-curlchamp-bots";
import { checker, same } from "./live-field-prove";
import { playSim, SIM_SECRET } from "./live-field-sim";
import { Pair, pair, Room } from "./live-fix-kit";
import { ANON_KEY, callServerFn, installServerFnPlugin, postgresBin, SERVICE_KEY, startLocalDb, startRestServer, userToken, type LocalDb } from "./server-fn-harness";

const check = checker("live-rules-check");
const rally = rallyLiveGame as unknown as AnyFieldGame;
const race = sprintLiveGame as unknown as AnyCrowdGame;
/** A ticket's terms: `rules` as dealt now, or left out as before. */
const part = (over: Partial<LiveFieldPart> = {}, rules = true): { field: LiveFieldPart } => ({ field: { decider: false, ranked: false, slots: [1, 2], ...(rules ? { rules: LIVE_RULES } : {}), ...over } });
const ranked = (rules = true) => part({ ranked: true, mustWin: true }, rules);
const doneOf = (p: { store: { load(): { done?: unknown } | null } }) => p.store.load()?.done as { record: string | null; result: { winner: number | null; left: number[]; points: number[] } | null; why?: string; noShow?: number[] } | undefined;
/** A drag to the middle on the tick of `ms`: a player who has played. */
const drag = (p: Pair, seat: number, ms: number): void => void p.say(seat, ms, [[Math.floor(((ms - p.at(0)) * 60) / 1000), ARCADE_INPUT_DRAG, 90, 0, 0, 0]]);

/* The stamp: every round dealt for a live room must carry it, and one without is left as it was. */
{
  const puzzle = { type: "rally", seed: 1 } as unknown as PuzzleData;
  const run = generateSprintLive(1) as unknown as PuzzleData;
  check(liveFieldOf(dealtLive(puzzle, rally, LIVE_RULES))?.rules === 1 && crowdFieldOf(dealtCrowd(run, race, LIVE_RULES))?.rules === 1, "stamp: a round dealt now says which rules it ends by");
  check(!("rules" in liveFieldOf(dealtLive(puzzle, rally))!) && !("rules" in crowdFieldOf(dealtCrowd(run, race))!), "stamp: one dealt without them says nothing");
  const files = (readdirSync("src", { recursive: true }) as string[]).filter((f) => /\.tsx?$/.test(f));
  const calls = files.flatMap((f) => [...readFileSync(`src/${f}`, "utf8").matchAll(/(?<!function )\b(dealtLive|dealtCrowd)\([^;]*;/g)].map((m) => ({ f, text: m[0] })));
  const bare = calls.filter(({ text }) => !text.includes("LIVE_RULES"));
  check(!bare.length, `stamp: nothing in the app deals a live round without them (${calls.length} calls; ${bare.map((c) => c.f).join(", ") || "none bare"})`);
}

/* 1. Everybody quiet. */
{
  // Rally with nobody touching it: a point falls to one of them on its own. Then both go silent, on different moments.
  for (const [name, terms] of [["friendly", part()], ["ranked", ranked()], ["friendly, before the rules", part({}, false)], ["ranked, before the rules", ranked(false)]] as const) {
    const p = await pair(rallyLiveGame, { ...terms, seed: 1 });
    drag(p, 0, 3_500);
    drag(p, 1, 3_500);
    p.chat(4_000, 14_000);
    p.say(1, 14_400);
    p.wake(14_400 + FIELD_AWAY_MS + 5);
    const done = doneOf(p)!;
    if (terms.field.rules) check(done.record === null && done.result === null && done.why === "everybody went quiet", `1. ${name}: both silent with the score uneven, no result (${done.why})`);
    else check(done.record !== null && same(done.result?.left, [0, 1]) && done.result?.winner !== null, `1. ${name}: it ends as it stood, as it always did (${JSON.stringify(done.result?.points)})`);
  }

  // Both go silent at match point. Where the last point falls before their time is up the match was over, and stands.
  const pointsOf = (p: Pair) => (p.host as unknown as { state: RallyLiveState }).state.points;
  let won = 0;
  let none = 0;
  for (const seed of [1, 2, 3, 4, 5, 6]) {
    const over = await pair(rallyLiveGame, { ...part(), seed });
    drag(over, 0, 3_500);
    drag(over, 1, 3_500);
    let ms = 4_000;
    for (; ms < 90_000 && Math.max(...pointsOf(over)) < 4; ms += 250) for (const seat of [0, 1]) over.say(seat, ms);
    over.wake(ms + FIELD_AWAY_MS + 5);
    const [a, b] = pointsOf(over);
    const { result, why } = doneOf(over)!;
    if (Math.max(a, b) === 5 && result?.winner === (a > b ? 0 : 1) && !result.left.length) won++;
    else if (Math.max(a, b) < 5 && why === "everybody went quiet") none++;
  }
  check(won > 0 && none > 0 && won + none === 6, `1. silent from match point: won where the last point fell in time, no result where it didn't (${won} and ${none} of 6)`);

  // A match that nobody could turn round any more, though it is still going on.
  const sure: FieldGame<RallyLiveState> = { ...rallyLiveGame, won: ({ points: [x, y] }) => (Math.max(x, y) < 3 ? null : x > y ? 0 : 1) };
  const stood = await pair(sure, { ...ranked(), seed: 1 });
  drag(stood, 0, 3_500);
  drag(stood, 1, 3_500);
  let till = 4_000;
  for (; till < 90_000 && Math.max(...pointsOf(stood)) < 3; till += 250) for (const seat of [0, 1]) stood.say(seat, till);
  stood.wake(till + FIELD_AWAY_MS + 5);
  const done = doneOf(stood)!;
  const lead = done.result?.points ?? [];
  check(done.record !== null && done.result?.winner === (lead[0]! > lead[1]! ? 0 : 1) && same(done.result.left, [0, 1]), `1. already won when both went: that win stands (${JSON.stringify(lead)})`);

  // A restart that neither comes back from is the same silence.
  const back = await pair(rallyLiveGame, { ...part(), seed: 1 });
  drag(back, 0, 3_500);
  drag(back, 1, 3_500);
  back.chat(4_000, 14_000);
  back.restart(15_000);
  back.wake(15_000);
  back.wake(15_000 + FIELD_AWAY_MS + 5);
  check(doneOf(back)?.why === "everybody went quiet", `1. and neither back after a restart (${doneOf(back)?.why})`);

  // One silent is still the rival's win.
  const one = await pair(rallyLiveGame, { ...ranked(), seed: 1 });
  drag(one, 0, 3_500);
  drag(one, 1, 3_500);
  one.chat(4_000, 5_000);
  one.chat(5_500, 16_000, [1]);
  check(doneOf(one)?.result?.winner === 1 && same(doneOf(one)?.result?.left, [0]), "1. one silent: the other wins, as before");
}

/* 1. Curl Champ's own "can't be caught": it is never said of a match that then goes another way. */
{
  const won = curlChampLiveGame.won!;
  let said = 0;
  let wrong = 0;
  let early = 0;
  const played = await Promise.all(Array.from({ length: 10 }, (_, i) => {
    const strong = i % 2;
    return playSim({ game: curlChampLiveGame, seed: 60 + i, links: [{ ms: 20 }, { ms: 30 }], bots: [new CurlSimBot(0, 7 + i, strong ? CURL_SKILLS.expert : CURL_SKILLS.casual), new CurlSimBot(1, 90 + i, strong ? CURL_SKILLS.casual : CURL_SKILLS.expert)] });
  }));
  for (const sim of played) {
    const row = sim.store.load()!;
    const { logs, result } = replayFieldRecord(curlChampLiveGame, row.seed, row.setup, row.done!.record!);
    const at = logs.map((log) => new Map(log.map((e) => [e.t, e])));
    let s: CurlChampLiveState = curlChampLiveGame.init(row.seed, row.setup);
    let first = 0;
    while (!curlChampLiveGame.isOver(s)) {
      const seat = won(s);
      if (seat !== null) first ||= s.tick;
      if (seat !== null && seat !== result.winner) wrong++;
      s = curlChampLiveGame.step(s, at.map((m) => m.get(s.tick + 1) ?? null));
    }
    if (first) { said++; early += s.tick - first; }
  }
  check(wrong === 0, `1. Curl Champ: a lead it calls safe was never lost (${said} of ${played.length} matches had one, ${wrong} wrong)`);

  // Three stones to none, and the other side has only two left that could still count.
  const start = curlChampLiveGame.init(1, { level: "normal", decider: false });
  const table = { ...start.play.table, ends: 1, banked: [3, 0] as const, points: [3, 0] as const, left: [2, 2] };
  const at = (over: object): number | null => won({ ...start, openedAt: 1, tick: 9, play: { ...start.play, table: { ...table, ...over } } } as CurlChampLiveState);
  check(at({}) === 0 && at({ left: [3, 3] }) === null && at({ banked: [2, 0] }) === null && at({ ends: 0 }) === null && at({ extras: 1 }) === null, "1. Curl Champ: 3-0 with two stones left to answer is won; with three, on a smaller lead, or with an end to come, not yet");
}

/* 2. A connected player who never plays. */
{
  const idle = async (terms: { field: LiveFieldPart }, plays: readonly number[], seed = 1) => {
    const p = await pair(rallyLiveGame, { ...terms, seed });
    for (const seat of plays) drag(p, seat, 3_500);
    p.chat(4_000, 90_000);
    return doneOf(p)!;
  };
  const both = await idle(ranked(), []);
  check(both.record === null && both.why === "the winner never played", `2. ranked, neither touches it: the one ahead by luck doesn't win (${both.why})`);
  const was = await idle(ranked(false), []);
  const lucky = was.result!.winner!;
  check(was.record !== null && lucky !== null, `2. before the rules, seat ${lucky} won that ${was.result!.points.join("-")}`);
  const player = await idle(ranked(), [0, 1]);
  check(player.record !== null && player.result?.winner !== null, "2. ranked: whoever wins having played does win");
  const friendly = await idle(part(), []);
  check(friendly.record !== null, "2. friendly: left as it was");

  // The rival plays, then goes: nothing for the one who only looked on.
  const left = async (terms: { field: LiveFieldPart }) => {
    const p = await pair(rallyLiveGame, { ...terms, seed: 1 });
    drag(p, 0, 3_500);
    p.chat(4_000, 5_000);
    p.chat(5_500, 16_000, [1]);
    return doneOf(p)!;
  };
  const gone = await left(ranked());
  check(gone.record === null && gone.why === "the winner never played", `2. ranked: nor when the rival came, played and left (${gone.why})`);
  check((await left(ranked(false))).result?.winner === 1, "2. before the rules they won that");

  const came = async (terms: { field: LiveFieldPart }, seat = 1) => {
    const p = Pair.of(rallyLiveGame, { ...terms, seed: 1 });
    await p.join(seat, 0);
    p.chat(500, FIELD_WAIT_MS + 1_000, [seat]);
    return doneOf(p)!;
  };
  const alone = await came(ranked());
  check(alone.result?.winner === 1 && same(alone.noShow, [0]), `2 and 3. ranked: they win when the rival never came, who is named (${JSON.stringify(alone.noShow)})`);
  const before = await came(ranked(false));
  check(before.result?.winner === 1 && !("noShow" in before), "3. before the rules: the same win, and nobody named");
  const casual = await came(part());
  check(casual.record === null && casual.why === "somebody never came" && !("noShow" in casual), "3. a friendly match nobody else came to: no result, as before");
}

/* 3 and 7. Races, on the host. */
const deal = sprintDeal(generateSprintLive(4101) as never);
const raceSetup = (rules = true): CrowdSetup => ({ level: "normal", deal, ...(rules ? { rules: LIVE_RULES } : {}) });
const all = Array.from({ length: 16 }, (_, i) => i + 1);
/** The seats that come run (or only look on); everybody talks to the end. */
async function runners(slots: number[], comes: readonly number[], { rules = true, rated = true, runs = comes, until = 90_000 }: { rules?: boolean; rated?: boolean; runs?: readonly number[]; until?: number } = {}): Promise<Room> {
  const r = Room.of(sprintLiveGame, raceSetup(rules), slots, { seed: 0, ...(rated && rules ? { ranked: true } : {}) });
  for (const seat of comes) await r.join(seat, 100 * seat);
  let step = 0;
  let sent = 0;
  for (let ms = 2_000; ms <= until && !r.host.done; ms += 250) {
    r.wake(ms);
    const { state, clock } = r.host as unknown as { state: RaceState; clock: unknown };
    for (const seat of comes) {
      const ev: number[][] = [];
      if (clock && state.t > state.goMs && runs.includes(seat)) for (let t = Math.max(sent, state.tick + 14); t < state.tick + 29; t += 8) ev.push([t + (seat % 5), 1 + (step + ev.length) % 2, 8, 0, 0, 0]);
      r.say(seat, ms, ev);
    }
    if (clock && state.t > state.goMs) { sent = state.tick + 29; step ^= 1; }
  }
  return r;
}
{
  const two = await runners(all, [0, 5]);
  const done = doneOf(two) as unknown as { record: string | null; result: { seats: number[]; points: number[] }; noShow?: number[]; why?: string };
  check(done.record !== null && same(done.result.seats, [0, 5]), `7. a ranked race of 16 that two came to is run and stored (${done.why ?? JSON.stringify(done.result.seats)})`);
  check(done.result.seats.every((seat) => done.result.points[seat]! > 0), `7. and both of them ran in it (${done.result.seats.map((s) => done.result.points[s]).join(", ")})`);
  check(same(done.noShow, all.map((n) => n - 1).filter((seat) => seat !== 0 && seat !== 5)), `3. the fourteen who never came are named (${done.noShow?.length})`);

  const one = await runners([1, 2, 3], [1]);
  const lone = doneOf(one) as unknown as typeof done;
  check(lone.record !== null && same(lone.result?.seats, [1]) && same(lone.noShow, [0, 2]), `3. a ranked race only one came to: they run it, and win (${lone.why ?? JSON.stringify(lone.noShow)})`);
  const begun = one.mail.find((m) => m.msg.m === "start")?.ms ?? -1;
  check(begun >= CROWD_WAIT_MS && begun < CROWD_WAIT_MS + 1_000, `3. after the whole wait for the others, no sooner (${begun} ms)`);
  for (const [name, o] of [["friendly", { rated: false }], ["ranked, before the rules", { rules: false }]] as const) {
    const was = doneOf(await runners([1, 2, 3], [1], o))!;
    check(was.record === null && was.why === "nobody came to play against", `3. ${name}: a race only one came to has no result, as before`);
  }

  const stands = doneOf(await runners([1, 2, 3], [0, 1], { runs: [] }))!;
  check(stands.record === null && stands.why === "the winner never played", `2. a ranked race nobody ran in has no winner (${stands.why})`);

  // Late, but there: they lose this race and aren't a no-show.
  const late = Room.of(sprintLiveGame, raceSetup(), [1, 2, 3], { seed: 0, ranked: true });
  for (const seat of [0, 1]) await late.join(seat, 0);
  late.chat(500, 25_000, [0, 1]);
  await late.join(2, 25_100);
  late.chat(25_500, 90_000, [0, 1, 2]);
  const { never } = late.store.load()!;
  check(!never?.length, `3. a player who comes once it has begun is late, not a no-show (${JSON.stringify(never)})`);

  const quiet = await runners([1, 2, 3], [0, 1, 2], { until: 14_000 });
  for (let ms = 14_250; ms < 60_000; ms += 1_000) quiet.wake(ms);
  check(doneOf(quiet)?.why === "everybody went quiet", `1. a race everybody goes from before anybody is home: no result (${doneOf(quiet)?.why})`);
  const old = await runners([1, 2, 3], [0, 1, 2], { until: 14_000, rules: false });
  for (let ms = 14_250; ms < 60_000; ms += 1_000) old.wake(ms);
  check(typeof doneOf(old)?.record === "string", "1. before the rules it was stored as it stood");
  const state = (quiet.host as unknown as { state: RaceState }).state;
  const home = { ...state, lanes: state.lanes.map((l, i) => (l && i === 1 ? { ...l, time: 12_000 } : l)) };
  const moves = [0, 1, 2].flatMap((seat) => [[1, seat, 1], [2, seat, 0]] as [number, number, 0 | 1][]).sort((a, b) => a[0] - b[0]);
  check(crowdNoResult(sprintLiveGame, raceSetup(), true, home, true, crowdResult(sprintLiveGame, home, moves), moves, all.map(() => [{}])) === null, "1. once somebody is home, the race stands whoever goes");
}

/* 4. A winner on nothing. */
const SETUP = { level: "normal", decider: false, rules: LIVE_RULES } as const;
const rowsOf = (own: readonly [number, number], winner: number | null): RoundResultRow[] => {
  const result = { points: [...own], winner, endTick: 0, left: [] };
  const scores = liveScores({ score: (r, seat) => r.points[seat]! }, result);
  return [1, 2].map((slot, seat) => ({ player_slot: slot, round_number: 1, ms_remaining: 0, reaction_avg_ms: null, ...liveGraded({ id: "rallylive", rev: 1, rules: LIVE_RULES }, SETUP, [1, 2], "", result, seat, scores[seat]!) }) as unknown as RoundResultRow);
};
{
  const placed = (rows: RoundResultRow[]) => roundPlacingsOf(rows, [{ slot: 1 }, { slot: 2 }], 1, roomTieRounds([stampPlaceSeats(stampTieRev({ type: "rally", seed: 1 } as unknown as PuzzleData), 2)] as never));
  const zero = placed(rowsOf([0, 0], 0));
  const some = placed(rowsOf([40, 0], 0));
  check(zero.get(1)?.points === 0 && zero.get(2)?.points === 0, `4. a live winner on 0 earns no placing points (${zero.get(1)?.points})`);
  check(some.get(1)!.points > 0, `4. one on 40 does (${some.get(1)!.points})`);
}

/* 5. A match that must have a winner, and hasn't. */
{
  // Curl Champ with nobody throwing: both ends blank, the extra stones lost to the clock, and it is level.
  const p = await pair(curlChampLiveGame, { ...ranked(), seed: 1 });
  p.chat(3_000, 900_000, [0, 1], 1_000);
  const done = doneOf(p)!;
  check(done.record !== null && done.result?.winner === null, `5. a ranked match level to its very end is stored, a draw (${done.why ?? JSON.stringify(done.result?.points)})`);
  const game = (own: readonly [number, number], times: readonly [number, number] = [0, 0]) => {
    const [a, b] = rowsOf(own, null);
    return { a: own[0], b: own[1], aTimeMs: times[0], bTimeMs: times[1], ...gamePlaces(a!.extra, b!.extra) };
  };
  const [score, time, level] = [matchOutcome([game([120, 40])]), matchOutcome([game([80, 80], [900, 800])]), matchOutcome([game([80, 80])])];
  check(score.winsA === 0 && score.winner === "a" && time.winner === "b" && level.winner === "draw", `5. then the usual tie-breaks: nobody's game, then the points, then the time (${score.winner}, ${time.winner}, ${level.winner})`);
}

/* 6. A knockout's drawn live round. */
{
  const out = (own: readonly [number, number], times: readonly [number, number], seed = 5) => knockoutOut(rowsOf(own, null).map((r, i) => ({ slot: i + 1, name: `P${i + 1}`, score: r.score, total: 500 - 400 * i, timeMs: times[i]!, match: liveVerdict(r.extra) })), 1, seed, 1);
  check(same(out([40, 120], [0, 9_000]), [1]) && same(out([120, 40], [9_000, 0]), [2]), "6. a drawn live round sends the lower score out, whoever was quicker or ahead in the room");
  check(same(out([80, 80], [9_000, 8_000]), [1]) && same(out([80, 80], [8_000, 9_000]), [2]), "6. level on the score too: more time used goes out");
  const draws = Array.from({ length: 12 }, (_, seed) => out([80, 80], [0, 0], seed)[0]!);
  check(same(draws, Array.from({ length: 12 }, (_, seed) => out([80, 80], [0, 0], seed)[0]!)) && new Set(draws).size === 2, `6. and level on that: the room's own draw, the same each time (${draws.join("")})`);
}

/* What the live server says is read strictly. */
{
  const p = Pair.of(rallyLiveGame, { ...ranked(), seed: 1 });
  await p.join(1, 0);
  p.chat(500, FIELD_WAIT_MS + 1_000, [1]);
  const body = JSON.parse(settleBody(p.host.settlement()!, 1)) as { setup: object; noShow: unknown };
  const read = (over: object) => readSettleBody(JSON.stringify({ ...body, ...over }));
  check(same(read({})?.noShow, [0]) && !read({ noShow: [2] }) && !read({ noShow: [0, 1] }) && !read({ noShow: 0 }) && !read({ setup: { ...body.setup, rules: 2 } }), "the call names one seat of the match at most, and only rules this app knows");
}

const quietly = { log: console.log, warn: console.warn, error: console.error };
if (!postgresBin()) {
  if (process.env["CI"]) check(false, "no PostgreSQL programs on the CI runner");
  else console.log("  NOTE no PostgreSQL programs found: the rooms' half not run (CI runs it)");
} else {
  const db = startLocalDb("live-rules-");
  let rest: Awaited<ReturnType<typeof startRestServer>> | null = null;
  try {
    check(db.failed === null, `every migration applies (${db.failed?.file ?? "ok"})`);
    rest = await startRestServer(db.socketDir);
    Object.assign(process.env, { SUPABASE_URL: rest.url, SUPABASE_PUBLISHABLE_KEY: ANON_KEY, SUPABASE_SERVICE_ROLE_KEY: SERVICE_KEY });
    await installServerFnPlugin();
    console.log = console.warn = console.error = () => {};
    await inRooms(db);
  } catch (error) {
    check(false, `threw ${error instanceof Error ? error.stack?.split("\n").slice(0, 3).join(" | ") : String(error)}`);
  } finally {
    Object.assign(console, quietly);
    await rest?.stop();
    db.stop();
  }
}
check.report();
process.exit(0);

async function inRooms(db: LocalDb): Promise<void> {
  const duel = await import("../src/lib/duel/duel.functions");
  const { handleLiveSettle } = await import("../src/lib/live/field/settle.server");
  const { handleCrowdSettle } = await import("../src/lib/live/crowd/settle.server");
  const { crowdTicketFor } = await import("../src/lib/live/crowd/ticket.server");
  const { liveTicketFor } = await import("../src/lib/live/field/ticket.server");
  const { verifyCrowdTicket } = await import("../src/lib/live/crowd/protocol");
  const { verifyLiveTicket } = await import("../src/lib/live/match/ticket");
  const { reviewRatedRoom } = await import("../src/lib/rated/rated.server");
  const { adminDb } = await import("../src/lib/data/db.server");
  const { splitPuzzle } = await import("../src/lib/duel/secrets");
  const { generatePuzzle } = await import("../src/lib/duel/generate.server");
  const { withSeededRandom } = await import("../src/lib/duel/random");
  const client = await adminDb();
  const uid = (n: number): string => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
  const users = all.map(uid);
  const q = (sql: string): string => {
    const out = db.psql(sql);
    if (!out.ok) throw new Error(`psql: ${out.err}`);
    return out.out;
  };
  const json = (v: unknown): string => `$J$${JSON.stringify(v)}$J$::jsonb`;
  q(`INSERT INTO auth.users (id) VALUES ${users.map((u) => `('${u}')`).join(", ")}`);
  let made = 900;
  /** A room in the play of its first round, its attempt open; `rated`: the live match it belongs to. */
  async function began(puzzle: PuzzleData, players: number, rated = true): Promise<{ id: string; match: string }> {
    const room = await callServerFn(duel.createRoomFn, { displayName: "P1" }, userToken(users[0]!));
    const id = room.roomId as string;
    q(`UPDATE public.duels SET max_players = 16 WHERE id = '${id}'`);
    for (let i = 1; i < players; i++) {
      const joined = await callServerFn(duel.joinRoomFn, { roomCode: room.roomCode, displayName: `P${i + 1}` }, userToken(users[i]!));
      if (!joined.ok) throw new Error(`join: ${JSON.stringify(joined)}`);
    }
    const match = uid(++made);
    if (rated)
      q(`INSERT INTO public.mm_matches (id, duel_id, format, choice, kind, status, created_at) VALUES ('${match}', '${id}', '${players === 2 ? "bo3" : "ffa8"}', 'arcade', 'live', 'playing', now() - interval '10 minutes');
         INSERT INTO public.mm_match_players (match_id, user_id, slot, rating_before) VALUES ${users.slice(0, players).map((u, i) => `('${match}', '${u}', ${i + 1}, 1000)`).join(", ")}`);
    const half = splitPuzzle(puzzle);
    q(`UPDATE public.duels SET status = 'in_progress', phase = 'intro', current_round = 1, round_count = 3, puzzles_public = ${json([half.pub, half.pub, half.pub])}, phase_started_at = now() - interval '10 minutes', round_started_at = now() WHERE id = '${id}';
       INSERT INTO public.duel_secrets (duel_id, puzzles_private) VALUES ('${id}', ${json([half.priv, half.priv, half.priv])}) ON CONFLICT (duel_id) DO UPDATE SET puzzles_private = EXCLUDED.puzzles_private;
       UPDATE public.duel_players SET last_seen_at = now(), joined_at = now() - interval '9 minutes' WHERE duel_id = '${id}'`);
    await callServerFn(duel.advancePhaseFn, { roomId: id }, userToken(users[0]!));
    return { id, match };
  }
  const left = (match: string): string => q(`SELECT coalesce(string_agg(slot::text, ' ' ORDER BY slot), 'nobody') FROM public.mm_match_players WHERE match_id = '${match}' AND left_at IS NOT NULL`);
  const ended = (match: string): string => q(`SELECT coalesce(ended, 'no') || ' ' || coalesce(leavers::text, '') FROM public.mm_matches WHERE id = '${match}'`);
  const rows = (id: string): string => q(`SELECT coalesce(string_agg(player_slot || ':' || score, ' ' ORDER BY player_slot), 'none') FROM public.round_results WHERE duel_id = '${id}'`);
  const state = (id: string): string => q(`SELECT coalesce(string_agg(state, ' '), 'none') FROM public.live_attempts WHERE duel_id = '${id}'`);
  const post = async (body: string, handle: typeof handleLiveSettle | typeof handleCrowdSettle = handleLiveSettle): Promise<string> => {
    const request = new Request("https://joulz.uk/api/live/settle", { method: "POST", body, headers: { [LIVE_SIGNATURE_HEADER]: await signBody(body, SIM_SECRET) } });
    const response = await handle(request, { secret: SIM_SECRET, client });
    const out = (await response.json()) as { stored: boolean; again?: boolean; why?: string };
    return `${response.status} ${out.stored ? (out.again ? "again" : "stored") : out.why}`;
  };
  const later = async (id: string, ms: number): Promise<void> => {
    // Everybody is in the room and heard: only the mark can end the match.
    q(`UPDATE public.duel_players SET last_seen_at = now() + interval '${ms} milliseconds' WHERE duel_id = '${id}'`);
    await reviewRatedRoom(client, id, Date.now() + ms);
  };

  const dealt = withSeededRandom(4101, () => generatePuzzle("rally", { bankSeed: 4101 }));
  const seed = (dealt as unknown as { seed: number }).seed;
  const live = dealtLive(dealt, rally, LIVE_RULES);

  /** The round's own ticket, as the phone is given it. */
  const fieldTicket = async (id: string, user: string, rated = true) => {
    const out = await liveTicketFor(client, user, id, 1, { secret: SIM_SECRET, ranked: rated, tournament: false, now: Date.now() });
    if (!out.ok) return null;
    const read = await verifyLiveTicket(out.ticket, SIM_SECRET, Date.now());
    return read.ok ? read.ticket : null;
  };
  const alone = Pair.of(rallyLiveGame, { ...ranked(), seed });
  await alone.join(1, 0);
  alone.chat(500, FIELD_WAIT_MS + 1_000, [1]);
  const said = (id: string, p: Pair, over: object = {}): string => JSON.stringify({ ...(JSON.parse(settleBody({ ...p.host.settlement()!, gi: 0, round: 1, room: id }, Date.now())) as object), ...over });

  /* 3. A ranked no-show. */
  {
    const { id, match } = await began(live, 2);
    const t = await fieldTicket(id, users[1]!);
    check(t?.field?.rules === 1 && t.field.ranked && t.field.mustWin === true, `3. a stamped ranked round's ticket carries the rules (${JSON.stringify(t?.field)})`);
    const first = await post(said(id, alone));
    check(first === "200 stored" && rows(id) === "1:0 2:0" && left(match) === "1", `3. the match is stored for the one who came, and the no-show has left (${first}; ${left(match)})`);
    const at = q(`SELECT left_at FROM public.mm_match_players WHERE match_id = '${match}' AND slot = 1`);
    check((await post(said(id, alone))) === "200 again" && q(`SELECT left_at FROM public.mm_match_players WHERE match_id = '${match}' AND slot = 1`) === at, "3. said again, it is marked once");
    await later(id, 10_000);
    check(ended(match).startsWith("no"), "3. it is a Leave like any other: nothing ends within the twenty seconds");
    await later(id, 21_000);
    check(ended(match).startsWith("forfeit") && ended(match).includes(users[0]!) && !ended(match).includes(users[1]!), `3. then the match is lost by the one who never came (${ended(match).slice(0, 80)})`);

    // The result was stored and the call stopped there: the next one still marks them.
    const cut = await began(live, 2);
    await post(said(cut.id, alone));
    q(`UPDATE public.mm_match_players SET left_at = NULL WHERE match_id = '${cut.match}'`);
    await post(said(cut.id, alone));
    check(left(cut.match) === "1", "3. a call that stopped half way is finished by the next");
    // A match settled since is left alone.
    q(`UPDATE public.mm_match_players SET left_at = NULL WHERE match_id = '${cut.match}'; UPDATE public.mm_matches SET status = 'settled' WHERE id = '${cut.match}'`);
    await post(said(cut.id, alone));
    check(left(cut.match) === "nobody", "3. but nothing is marked on a match already settled");

    const nobody = await began(live, 2);
    q(`UPDATE public.duels SET phase_started_at = phase_started_at - interval '18 seconds' WHERE id = '${nobody.id}'; UPDATE public.live_attempts SET opened_at = opened_at - interval '18 seconds', join_by = join_by - interval '18 seconds', play_by = play_by - interval '18 seconds' WHERE duel_id = '${nobody.id}'`);
    await later(nobody.id, 0);
    check(state(nobody.id) === "void" && rows(nobody.id) === "none" && left(nobody.match) === "nobody", `3. neither came: nobody scores and nobody has left (${state(nobody.id)}, ${left(nobody.match)})`);

    const down = await began(live, 2);
    const wait = liveRoundMs(rally) + 70_000;
    q(`UPDATE public.live_attempts SET asked = '{1,2}', opened_at = opened_at - interval '${wait} milliseconds', join_by = join_by - interval '${wait} milliseconds', play_by = play_by - interval '${wait} milliseconds' WHERE duel_id = '${down.id}'`);
    await later(down.id, 0);
    check(state(down.id) === "void" && rows(down.id) === "none" && left(down.match) === "nobody", `3. the live server never answered: the same (${state(down.id)}, ${left(down.match)})`);
  }

  /* 1 and 2 again: the app refuses what the rules do. */
  {
    const quiet = await pair(rallyLiveGame, { ...ranked(), seed });
    quiet.chat(3_500, 9_000);
    quiet.wake(9_000 + FIELD_AWAY_MS + 5);
    const { id, match } = await began(live, 2);
    const none = await post(said(id, quiet));
    check(none === "200 void: everybody went quiet" && rows(id) === "none" && state(id) === "void" && left(match) === "nobody", `1. both quiet: the round ends, nobody scores, nobody is marked (${none})`);

    const old = await pair(rallyLiveGame, { ...ranked(false), seed });
    old.chat(3_500, 90_000);
    const setup = { ...old.store.load()!.setup, rules: LIVE_RULES };
    const forced = await began(live, 2);
    const out = await post(said(forced.id, old, { setup }));
    check(!out.includes("stored") && out.includes("never played") && rows(forced.id) === "none", `2. a win by a player who never played is not stored, whoever sends it (${out})`);
    const mixed = await began(live, 2);
    check((await post(said(mixed.id, old))) === "200 another deal", "a match played without the rules isn't a stamped round's");
    const fake = await began(live, 2);
    const wrong = await post(said(fake.id, alone, { noShow: [1] }));
    check(!wrong.includes("stored") && left(fake.match) === "nobody", `3. the one who came can't be named the no-show (${wrong})`);

    const before = await began(dealtLive(dealt, rally), 2);
    const was = Pair.of(rallyLiveGame, { ...ranked(false), seed });
    await was.join(1, 0);
    was.chat(500, FIELD_WAIT_MS + 1_000, [1]);
    check((await post(said(before.id, was))) === "200 stored" && left(before.match) === "nobody", "3. a round dealt before the rules is stored as it was, and marks nobody");
  }

  /* 3 and 7. A ranked race. */
  {
    const puzzle = generateSprintLive(4101) as unknown as PuzzleData;
    const stamped = dealtCrowd(puzzle, race, LIVE_RULES);
    const body = (id: string, r: Room) => crowdSettleBody({ ...r.store.load()!, room: id, gi: 0, round: 1 }, Date.now());
    const two = await began(stamped, 16);
    const ticket = await crowdTicketFor(client, { userId: users[0]! }, two.id, 1, { secret: SIM_SECRET, match: true, now: Date.now() });
    const read = ticket.ok ? await verifyCrowdTicket(ticket.ticket, SIM_SECRET, Date.now()) : null;
    check(!!read?.ok && read.ticket.ranked === true && read.ticket.rules === 1 && read.ticket.slots.length === 16, `7. sixteen seats, and a ranked race's ticket for all of them (${ticket.ok ? "" : ticket.message}${read?.ok ? read.ticket.slots.length : ""})`);
    const out = await post(body(two.id, await runners(all, [0, 5])), handleCrowdSettle);
    check(out === "200 stored" && /^1:[1-9]\d* 6:[1-9]\d*$/.test(rows(two.id)), `7. the two who came have their results (${out}; ${rows(two.id)})`);
    check(left(two.match) === all.filter((n) => n !== 1 && n !== 6).join(" "), `3. and the fourteen who didn't have left (${left(two.match)})`);

    const one = await began(stamped, 3);
    const lone = await post(body(one.id, await runners([1, 2, 3], [1])), handleCrowdSettle);
    check(lone === "200 stored" && /^2:[1-9]\d*$/.test(rows(one.id)) && left(one.match) === "1 3", `3. one came: they have the race, the others have left (${lone}; ${rows(one.id)}; ${left(one.match)})`);

    const casual = await began(stamped, 3, false);
    const t = await crowdTicketFor(client, { userId: users[0]! }, casual.id, 1, { secret: SIM_SECRET, match: false, now: Date.now() });
    const plain = t.ok ? await verifyCrowdTicket(t.ticket, SIM_SECRET, Date.now()) : null;
    check(!!plain?.ok && !("ranked" in plain.ticket) && plain.ticket.rules === 1, "3. a friendly room's race isn't ranked");
  }
}
