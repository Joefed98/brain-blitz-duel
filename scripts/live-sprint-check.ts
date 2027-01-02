/**
 * live-sprint-check (docs/live/server-plan.md section 12): Hundred Metres for a whole room (src/lib/live/games/sprint/race.ts).
 *
 *  1. It is the solo game's race: thousands of logs, good, bad and broken, end exactly as `replaySprint` says, on every level.
 *  2. Rooms of 3, 8 and 16 scripted runners, through the real server and phones on a simulated network: each runner's log,
 *     taken out of the stored match and graded as an ordinary answer, is the race everybody saw; places follow the times.
 *  3. A runner who comes late, drops or leaves is graded on what they ran; nobody's race touches anybody else's.
 *  4. Every deal can reach 200 through the stored match.
 *  5. The load at 16, measured in simulation (live-crowd-worker-check measures it in Cloudflare's runtime).
 *
 *   bun scripts/live-sprint-check.ts
 */
import { gradeAnswer } from "../src/lib/duel/gradeAnswer.server";
import { decodeSprintLog, replaySprint, type SprintInput, type SprintPuzzleData } from "../src/lib/duel/sprint";
import { generateSprintLive } from "../src/lib/duel/sprint.server";
import type { PuzzleData } from "../src/lib/duel/types";
import { LEVELS } from "../src/lib/levels/levels";
import { CROWD_SEATS, crowdTick, encodeCrowdRecord, replayCrowdRecord, type AnyCrowdGame, type CrowdMove, type CrowdSetup } from "../src/lib/live/crowd/game";
import { crowdAppGameFor } from "../src/lib/live/crowd/games.server";
import { crowdRoundMs, dealtCrowd, ownPuzzle } from "../src/lib/live/crowd/round";
import { sprintAnswer, sprintDeal, sprintLiveGame, sprintPress, type RaceState, type Runner } from "../src/lib/live/games/sprint/race";
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import { playCrowd, proveCrowd, type SimCrowd } from "./live-crowd-sim";
import { checker, same } from "./live-field-prove";
import { simRandom } from "./live-field-sim";
import { sprintField } from "./live-sprint-bot";
import { SPRINT_KIT_LEVELS, sprintKitInputs } from "./sprint-kits";

const check = checker("live-sprint-check");
const app = crowdAppGameFor(sprintLiveGame.id, sprintLiveGame.rev)!;
const LIMIT = 25_000;
/** The round as it is graded when the room plays it together: on the match's own length (Expert alone is 21 s since paceRev 2, 2 Jan 2027). */
const together = (p: SprintPuzzleData) => ownPuzzle(dealtCrowd(p as unknown as PuzzleData, sprintLiveGame as unknown as AnyCrowdGame)) as unknown as SprintPuzzleData;

/** A solo log as match inputs: each on the tick its ms falls in, the next tick when that one is taken (as the server queues them). */
function events(inputs: readonly SprintInput[]): ArcadeInputEvent[] {
  let last = 0;
  return inputs.filter((i) => i.t >= 0 && i.t <= LIMIT).map((i) => {
    const tick = Math.max(last + 1, Math.ceil((i.t * 60) / 1000));
    const from = Math.floor(((tick - 1) * 1000) / 60) + 1;
    last = tick;
    return { t: tick, k: "LRJD".indexOf(i.k) + 1, a: Math.max(0, Math.min(16, i.t - from)), b: 0, c: 0, d: 0 };
  });
}

/** Everybody's race at once, run to the end of the clock. */
function run(puzzle: SprintPuzzleData, logs: readonly ArcadeInputEvent[][], moves: CrowdMove[]): RaceState {
  const by = logs.map((log) => new Map(log.map((e) => [e.t, e])));
  let s = sprintLiveGame.init(0, { level: "normal", deal: sprintDeal(puzzle) });
  while (s.tick < sprintLiveGame.runTicks) s = crowdTick(sprintLiveGame, s, (seat, tick) => by[seat]?.get(tick) ?? null, moves);
  return s;
}

/** What differs between a lane and the solo replay of its log; "" when nothing does. */
function differs(puzzle: SprintPuzzleData, log: readonly ArcadeInputEvent[], r: Runner): string {
  const solo = replaySprint(puzzle, decodeSprintLog(sprintAnswer(log), LIMIT).inputs);
  const pairs: Record<string, [unknown, unknown]> = {
    time: [solo.raceMs ?? 0, r.time], distance: [solo.distanceMm, Math.floor(r.pos100 / 100)], stumbles: [solo.stumbles, r.stumbles], mistimed: [solo.mistimed, r.mistimed],
    knocks: [solo.knocks, r.knocks], badDips: [solo.badDips, r.badDips], cleared: [solo.cleared, r.hurdles.filter((h) => h === 1).length], hurdles: [solo.hurdles.map((h) => h === true), r.hurdles.map((h) => h === 1)],
  };
  return Object.entries(pairs).flatMap(([k, [a, b]]) => (same(a, b) ? [] : [`${k} ${String(a)} not ${String(b)}`])).join(", ");
}

/* 1. The same race */
{
  const below = simRandom(9);
  const everybody = Array.from({ length: CROWD_SEATS }, (_, seat): CrowdMove => [1, seat, 1]);
  const kinds = ["L", "R", "J", "D"] as const;
  let ran = 0;
  let home = 0;
  const bad: string[] = [];
  for (const level of LEVELS)
    for (let deal = 0; deal < 12; deal++) {
      const puzzle = together(generateSprintLive(1000 + deal, level));
      const logs = Array.from({ length: CROWD_SEATS }, (_, i) => {
        const kit = SPRINT_KIT_LEVELS[i];
        if (kit) return events(sprintKitInputs(puzzle, kit, deal * 31 + i));
        // Thumbs gone wild: any press at any time, some rhythms broken, some in bursts.
        const out: SprintInput[] = [];
        for (let t = 2_500 + below(700); t < LIMIT; t += 10 + below(i % 3 === 0 ? 90 : 320)) out.push({ k: kinds[below(20) < 17 ? out.length % 2 : 2 + below(2)]!, t });
        return events(out);
      });
      run(puzzle, logs, everybody).lanes.forEach((r, seat) => {
        const why = differs(puzzle, logs[seat]!, r!);
        ran++;
        if (r!.time) home++;
        if (why) bad.push(`${level} ${deal} lane ${seat}: ${why}`);
      });
    }
  check(bad.length === 0, `the same race as the solo game: ${ran - bad.length} of ${ran} logs (${bad.slice(0, 2).join("; ")})`);
  check(home > ran / 4 && home < ran, `and they were real ones: ${home} of ${ran} reached the line`);
  const [a, b] = sprintPress("J", 200.99);
  check(a === 3 && b[0]! >= 0 && b[0]! <= 16 && same(sprintAnswer([{ t: 201, k: 3, a: b[0]!, b: 0, c: 0, d: 0 }]), `run1:J${Math.floor((200.99 * 1000) / 60)}`), "a press keeps the ms it was made at");
}

/** One stored match's grades, each checked against the race everybody saw. */
function gradesOf(name: string, puzzle: SprintPuzzleData, setup: CrowdSetup, record: string): { scores: number[]; places: number[]; times: number[]; state: RaceState } {
  const live = dealtCrowd(puzzle as unknown as PuzzleData, sprintLiveGame as unknown as AnyCrowdGame);
  const dealt = app.deal(live)!;
  const replay = replayCrowdRecord(app.game, dealt.seed, setup, record);
  check(!replay.flagged && same(dealt.deal, setup.deal), `${name}: the app's own deal replays it (${replay.reason ?? "ok"})`);
  const state = replay.state as RaceState;
  const seats = replay.result.seats;
  const wrong = seats.filter((seat) => differs(puzzle, replay.record.logs[seat]!, state.lanes[seat]!));
  check(wrong.length === 0, `${name}: each runner's log is their race (not ${wrong.join()})`);
  const graded = seats.map((seat) => app.grade(live, replay, seat));
  const solo = seats.map((seat) => gradeAnswer(puzzle as unknown as PuzzleData, sprintAnswer(replay.record.logs[seat]!), 0));
  check(same(graded.map((g) => [g.score, g.storedMs, g.isCorrect]), solo.map((g) => [g.score, g.storedMs, g.isCorrect])), `${name}: and is graded as the same answer to an ordinary round (${graded.map((g) => g.score).join()})`);
  const times = seats.map((seat) => state.lanes[seat]!.time);
  const { places } = replay.result;
  const ordered = seats.every((x) => seats.every((y) => !(state.lanes[x]!.time && state.lanes[y]!.time) || Math.sign(state.lanes[x]!.time - state.lanes[y]!.time) === Math.sign(places[x]! - places[y]!)));
  check(ordered && Math.min(...seats.map((s) => places[s]!)) === 1, `${name}: places follow the times (${seats.map((s) => places[s]).join()})`);
  return { scores: graded.map((g) => g.score), places: seats.map((s) => places[s]!), times, state };
}

/* 2 and 5. Rooms of every size, and what they cost */
for (const n of [3, 8, 16])
  for (const level of n === 8 ? (["easy", "expert"] as const) : (["normal"] as const)) {
    const puzzle = together(generateSprintLive(500 + n, level));
    const setup: CrowdSetup = { level, deal: sprintDeal(puzzle) };
    const m: SimCrowd<RaceState> = {
      game: sprintLiveGame, setup, seed: 0, bots: sprintField(n, n), tvAt: 500, tvLink: { ms: 60, jitter: 40, stallEvery: 100, stallMs: 400 },
      links: Array.from({ length: n }, (_, i) => ({ ms: 10 + ((i * 13) % 90), jitter: 12, stallEvery: 120, stallMs: 350 })),
    };
    const r = await playCrowd(m);
    const name = `${n} runners, ${level}`;
    proveCrowd(check, name, m, r);
    const g = gradesOf(name, puzzle, setup, r.row.done!.record!);
    const home = g.times.filter(Boolean).length;
    check(home >= n - 2, `${name}: ${home} finished`);
    // The bot presses on what it sees on its own screen; the server must have run the same steps.
    const taken = r.row.logs.map((log) => log.length);
    check(m.bots.every((b, i) => taken[i] === (b as unknown as { presses: number }).presses), `${name}: every press reached its lane (${taken.slice(0, n).join()})`);
    if (n === 16) {
      const c = r.counts;
      const seconds = c.ms / 1000;
      check(c.in / seconds < 200 && c.out / seconds < 250 && c.worstFrame < 1_500 && c.worstStart < 8_000, `${name}: the load stays small (${Math.round(c.in / seconds)} messages a second in, ${Math.round(c.out / seconds)} out, the largest frame ${c.worstFrame} characters)`);
      check(r.store.chars < 1_000_000, `${name}: the stored row stays under Cloudflare's 2 MB (${Math.round(r.store.chars / 1024)} KiB)`);
      check.note(`${name}: ${seconds.toFixed(1)} s; ${c.in} in, ${c.out} out (${(c.outChars / 1024 / 17 / seconds).toFixed(2)} KiB a second a screen); the server's own work ${c.hostMs.toFixed(0)} ms in all, ${c.worstTick.toFixed(1)} ms at worst; ${r.store.saves} rows written, the largest ${Math.round(r.store.chars / 1024)} KiB; the record ${Math.round(r.row.done!.record!.length / 1024)} KiB`);
    }
  }

/* 3. Late, dropped, gone */
{
  const puzzle = generateSprintLive(33);
  const setup: CrowdSetup = { level: "normal", deal: sprintDeal(puzzle) };
  const base = { game: sprintLiveGame, setup, seed: 0, links: [1, 2, 3, 4, 5].map((i) => ({ ms: 15 * i, jitter: 5 })), tvAt: 500 };
  const plain: SimCrowd<RaceState> = { ...base, bots: sprintField(5, 33) };
  const calm = await playCrowd(plain);
  const usual = gradesOf("five, calm", puzzle, setup, calm.row.done!.record!);
  const m: SimCrowd<RaceState> = { ...base, bots: sprintField(5, 33), arrive: [0, 40, 80, 120, 13_500], events: [{ at: 14_000, seat: 2, forMs: 1_500 }, { at: 15_000, seat: 3, forMs: 500_000 }] };
  const r = await playCrowd(m);
  proveCrowd(check, "five, one late, one dropped, one gone", m, r, [0, 1, 2, 4]);
  const g = gradesOf("five, one late, one dropped, one gone", puzzle, setup, r.row.done!.record!);
  check(g.times[2]! > 0 && g.times[4]! > usual.times[4]!, `the one who dropped finished; so did the late one, slower for it (${g.times.join()} ms, on a calm night ${usual.times.join()})`);
  check(g.times[3] === 0 && g.scores[3]! > 0 && g.scores[3]! < 150 && g.places[3] === 5, `the one who left is graded on the distance they ran (${g.scores[3]})`);

  // The same logs with and without the others: nobody's lane depends on anybody else.
  const logs = Array.from({ length: 6 }, (_, i) => events(sprintKitInputs(puzzle, i % 2 ? "good" : "weak", i)));
  const all = run(puzzle, logs, logs.map((_, seat): CrowdMove => [1, seat, 1]));
  const alone = logs.map((_, seat) => run(puzzle, logs.map((log, i) => (i === seat ? log : [])), [[1, seat, 1]]).lanes[seat]);
  check(same(all.lanes.slice(0, 6), alone), "a runner's race is the same with the others or without them");
  const s = sprintLiveGame.init(0, setup);
  check(!sprintLiveGame.isOver(s), "a race nobody has entered yet isn't over");
}

/* 4. 200 on every deal, through the stored match */
{
  const short: string[] = [];
  let deals = 0;
  for (const level of LEVELS)
    for (let i = 0; i < 40; i++) {
      const puzzle = together(generateSprintLive(i * 7919 + 3, level));
      const setup: CrowdSetup = { level, deal: sprintDeal(puzzle) };
      const log = events(sprintKitInputs(puzzle, "perfect", i));
      const moves: CrowdMove[] = [[1, 0, 1], [1, 1, 1]];
      const by = new Map(log.map((e) => [e.t, e]));
      let s = sprintLiveGame.init(0, setup);
      while (!sprintLiveGame.isOver(s)) s = crowdTick(sprintLiveGame, s, (seat, tick) => (seat === 0 ? (by.get(tick) ?? null) : null), moves);
      const logs = Array.from({ length: CROWD_SEATS }, (_, seat) => (seat === 0 ? log.filter((e) => e.t <= s.tick) : []));
      const replay = replayCrowdRecord(app.game, 0, setup, encodeCrowdRecord({ seed: 0, endTick: s.tick, stopped: false, moves, logs, checkpoints: [] }));
      const { score } = app.grade(dealtCrowd(puzzle as unknown as PuzzleData, app.game), replay, 0);
      deals++;
      if (score !== 200) short.push(`${level} ${i}: ${score} (${replay.reason ?? "ok"})`);
    }
  check(short.length === 0, `200 is there on every deal: ${deals - short.length} of ${deals} (${short.slice(0, 3).join("; ")})`);
  const puzzle = generateSprintLive(1) as unknown as PuzzleData;
  const live = dealtCrowd(puzzle, app.game);
  check(same(Object.entries(ownPuzzle(live)).sort(), Object.entries(puzzle).sort()) && (live as { timeLimitMs?: number }).timeLimitMs === crowdRoundMs(app.game) && crowdRoundMs(app.game) > 60_000, "a live round keeps its puzzle as dealt, on a clock that holds the gathering too");
  check(app.deal({ ...puzzle, sprintRev: 1 } as unknown as PuzzleData) === null, "an older stamp's race isn't offered live");
}
check.report();
