/**
 * live-log-check: findings 6 and 16 of the live server's audit (docs/live/audit-fixes-dec26.md). Whatever the server plays, its
 * record can hold, its replay can read and its storage can keep: the longest and busiest legal match of every live game is
 * played through the real host, one input a tick, to one under the cap, the cap and past it.
 *
 *   bun scripts/live-log-check.ts
 */
import { encodeInputEvents, type ArcadeInputEvent } from "../src/lib/arcade/engine";
import { generateSprintLive } from "../src/lib/duel/sprint.server";
import { decodeSprintLog, SPRINT_LOG_MAX } from "../src/lib/duel/sprint";
import { dealtCrowd } from "../src/lib/live/crowd/round";
import { crowdAppGameFor } from "../src/lib/live/crowd/games.server";
import { decodeCrowdRecord, replayCrowdRecord, type AnyCrowdGame } from "../src/lib/live/crowd/game";
import { CROWD_SETTLE_MAX_CHARS, crowdSettleBody, readCrowdSettleBody } from "../src/lib/live/crowd/settle";
import { FIELD_SETUP, type AnyFieldGame } from "../src/lib/live/field/game";
import { FIELD_SUPPORTED, fieldGameFor } from "../src/lib/live/field/games";
import { decodeFieldRecord, encodeFieldRecord, replayFieldRecord } from "../src/lib/live/field/record";
import { LIVE_SETTLE_MAX_CHARS, readSettleBody, settleBody } from "../src/lib/live/field/settle";
import { sprintAnswer, sprintDeal, sprintLiveGame, type RaceState } from "../src/lib/live/games/sprint/race";
import { checker, same } from "./live-field-prove";
import { pair, Pair, Room, T0 } from "./live-fix-kit";

const check = checker("live-log-check");
/** The widest text one stored row may be, a quarter of what a Durable Object's SQLite takes. */
const ROW = 500_000;
/** The widest row written, whichever way the rows are kept. */
const widest = (store: object): number => {
  const { kept, body, chars } = store as { kept?: { widest: number }; body?: string | null; chars?: number };
  return kept?.widest ?? chars ?? body?.length ?? 0;
};
const quiet = console.error;

/** A game on a state that never ends, so its log can be filled: every input it is sent it takes, and its sums see each. */
function endless(game: AnyFieldGame): AnyFieldGame {
  type S = { tick: number; seen: number };
  return {
    ...game,
    init: () => ({ tick: 0, seen: 7 }),
    step: (s: S, inputs) => ({ tick: s.tick + 1, seen: inputs.reduce((h, e, seat) => (e ? Math.imul(h ^ (e.a + e.b * 3 + e.c * 5 + e.d * 7 + seat), 16777619) >>> 0 : h), s.seen) }),
    isOver: (s: S) => s.tick >= game.runTicks,
    standing: () => ({ points: [1, 0], winner: 0 }),
    sums: (s: S) => [s.tick, s.seen],
    counts: undefined,
    sealed: undefined,
  } as unknown as AnyFieldGame;
}

for (const name of FIELD_SUPPORTED) {
  const [id, rev] = name.split("@") as [string, string];
  const game = endless(fieldGameFor(id, Number(rev))!);
  const p = await pair(game);
  const range = game.inputRanges.reduce((a, b) => (JSON.stringify(b).length > JSON.stringify(a).length ? b : a));
  const wide = ([low, high]: readonly [number, number]) => (String(low).length > String(high).length ? low : high);
  // Every tick of the match both players send their widest input, as fast as the server lets a phone speak.
  console.error = () => undefined;
  for (let t = 1; t <= game.runTicks && !p.host.done; t += 4)
    for (const seat of [0, 1]) p.say(seat, p.at(t + 3) + 5, [0, 1, 2, 3].filter((i) => t + i <= game.runTicks).map((i) => [t + i, range.k, wide(range.a), wide(range.b), wide(range.c), wide(range.d)]));
  p.alarms(p.at(game.runTicks) + 60_000);
  console.error = quiet;
  const { done } = p.host;
  const replay = done?.record ? replayFieldRecord(game, 1, FIELD_SETUP, done.record) : null;
  check(!!replay && !replay.flagged && replay.result.winner === 0, `${name}: its busiest match replays (${replay?.reason ?? (done ? "ok" : "it never ended")})`);
  const body = settleBody(p.host.settlement()!, T0);
  check(body.length <= LIVE_SETTLE_MAX_CHARS && readSettleBody(body)?.record === done?.record, `${name}: the main app can be told of it (${body.length} characters of ${LIVE_SETTLE_MAX_CHARS})`);
  check(widest(p.store) <= ROW, `${name}: no row is wider than ${ROW} characters (${widest(p.store)})`);
  check(p.store.load()?.done?.record === done?.record, `${name}: and it is read back whole`);
  const counts = decodeFieldRecord(done!.record!, 2).logs.map((log) => log.length);
  check.note(`${name}: ${game.runTicks} ticks, ${counts.join(" and ")} inputs in the record, ${Math.round(body.length / 1024)} KiB to the main app, widest row ${Math.round(widest(p.store) / 1024)} KiB`);
}

/* The cap: one under it, at it, and past it. */
{
  const base = fieldGameFor("cueball", 1) ?? fieldGameFor(FIELD_SUPPORTED[FIELD_SUPPORTED.length - 1]!.split("@")[0]!, 1)!;
  const game = endless(base);
  const range = game.inputRanges[0]!;
  const fill = async (n: number): Promise<{ p: Pair; log: number }> => {
    const p = await pair(game);
    console.error = () => undefined;
    for (let t = 1; t <= game.runTicks && !p.host.done; t += 6) for (const seat of [0, 1]) p.say(seat, p.at(t + 5) + 5, seat ? [] : [0, 1, 2, 3, 4, 5].filter((i) => t + i <= n).map((i) => [t + i, range.k, range.a[0], range.b[0], range.c[0], range.d[0]]));
    p.alarms(p.at(game.runTicks) + 60_000);
    console.error = quiet;
    return { p, log: decodeFieldRecord(p.host.done!.record!, 2).logs[0]!.length };
  };
  const cap = Math.min(7_200, game.runTicks);
  for (const [n, want] of [[cap - 1, cap - 1], [cap, cap], [cap + 1, cap], [6_001, 6_001]] as const) {
    const { p, log } = await fill(n);
    const replay = replayFieldRecord(game, 1, FIELD_SETUP, p.host.done!.record!);
    check(log === want && !replay.flagged, `the cap, ${n} inputs sent: ${want} are played and recorded, and it replays (${log}, ${replay.reason ?? "ok"})`);
  }
  // A record with one more than the cap, or a changed end, isn't one the host wrote.
  const { p } = await fill(200);
  const record = p.host.done!.record!;
  const read = decodeFieldRecord(record, 2);
  const long = { ...read, logs: [Array.from({ length: cap + 1 }, (_, i): ArcadeInputEvent => ({ t: i + 1, k: range.k, a: range.a[0], b: range.b[0], c: range.c[0], d: range.d[0] })), []] };
  check(replayFieldRecord(game, 1, FIELD_SETUP, encodeFieldRecord(long)).flagged, "the cap: a record with more is flagged");
  const parts = record.split("|");
  check(parts.length === 9, `the record says the state it ended in and who won (${parts.length} fields)`);
  for (const [i, what] of [[7, "another last state"], [8, "another winner"]] as const) {
    const changed = parts.map((v, n) => (n === i ? (v === "0" ? "1" : "0") : v)).join("|");
    check(replayFieldRecord(game, 1, FIELD_SETUP, changed).flagged, `the record: ${what} is flagged`);
  }
}

/* The first form of a record, six fields, reads as it always did. */
{
  const log: ArcadeInputEvent[] = Array.from({ length: 30 }, (_, i) => ({ t: 5 + i * 4, k: 10, a: i % 10, b: 0, c: 0, d: 0 }));
  const old = `1|0:0|${encodeInputEvents(log)};|300|300:1|`;
  const read = decodeFieldRecord(old, 2);
  check(same(read.logs, [log, []]) && read.endTick === 300 && !("final" in read) && encodeFieldRecord(read) === old, "an old record of six fields is read, and written, as it always was");
}

/* A race: the log the race is run on is the log the grader reads, to the last press. */
{
  const puzzle = generateSprintLive(5);
  const race = { level: "normal" as const, deal: sprintDeal(puzzle) };
  const r = Room.of(sprintLiveGame, race, Array.from({ length: 16 }, (_, i) => i + 1));
  const seats = Array.from({ length: 16 }, (_, i) => i);
  for (const seat of seats) await r.join(seat, seat);
  const at0 = 3_015;
  console.error = () => undefined;
  // Everybody presses on every tick: a stumble each time, so the race runs its whole 1,500 ticks.
  for (let t = 1; t <= 1_560 && !r.host.done; t += 6)
    for (const seat of seats) r.say(seat, at0 + Math.ceil(((t + 5) * 1000) / 60) + seat, Array.from({ length: 6 }, (_, i) => t + i).filter((x) => x <= 1_500).map((x) => [x, 1, 16, 0, 0, 0]));
  r.alarms(at0 + 26_500, 60_000);
  console.error = quiet;
  const row = r.host.finished()!;
  const record = row.done!.record!;
  const logs = decodeCrowdRecord(record).logs;
  const replay = replayCrowdRecord(sprintLiveGame, 5, race, record);
  check(!replay.flagged && replay.result.endTick === sprintLiveGame.runTicks, `sixteen runners pressing every tick: it replays (${replay.reason ?? "ok"}, tick ${replay.result.endTick})`);
  const read = logs.map((log) => decodeSprintLog(sprintAnswer(log), 1e9));
  check(read.every(({ inputs, diag }, i) => inputs.length === logs[i]!.length && !diag.dropped && !diag.clamped), `and the grader reads every press the race was run on (${read[0]!.inputs.length} of ${logs[0]!.length}; it stops at ${SPRINT_LOG_MAX})`);
  const body = crowdSettleBody(row, T0);
  check(body.length <= CROWD_SETTLE_MAX_CHARS && readCrowdSettleBody(body)?.record === record, `and the main app can be told of it (${body.length} characters of ${CROWD_SETTLE_MAX_CHARS})`);
  check(widest(r.store) <= ROW && r.store.load()?.done?.record === record, `and no row is wider than ${ROW} characters (${widest(r.store)})`);
  // Each runner's grade is for the race they ran.
  const app = crowdAppGameFor("sprintlive", 1)!;
  const dealt = dealtCrowd(puzzle, sprintLiveGame as unknown as AnyCrowdGame);
  const graded = seats.map((seat) => app.grade(dealt, replay as never, seat).extra as { placeFact?: { ms?: number } } | null);
  check(graded.every(Boolean) && (replay.state as RaceState).lanes.filter(Boolean).length === 16, "and each of the sixteen is graded");
}
check.report();
