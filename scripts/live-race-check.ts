/**
 * live-race-check (docs/live/races.md): the eight live races, each proved the same way.
 *
 *  1. It is the solo game's run: every lane of a full race is, tick for tick, the solo game's own state for that log, and its time
 *     is the solo clock's.
 *  2. Rooms of 2, 3, 8 and 16 scripted racers through the real server and phones on a simulated network, with a TV: the record
 *     replays, nobody's copy differs, each run is graded as the same answer to an ordinary round, and places follow the line.
 *  3. A racer who comes late, drops and comes back, or goes for good; a server that restarts.
 *  4. Every deal the game can make fits the ticket and lays the solo game's own course, so the solo game's proved 200s are here too.
 *  5. What it costs the live server at 16.
 *
 *   bun scripts/live-race-check.ts [game …] [--part=k/n]
 */
import { gradeAnswer } from "../src/lib/duel/gradeAnswer.server";
import { generatePuzzle } from "../src/lib/duel/generate.server";
import type { PuzzleData } from "../src/lib/duel/types";
import { LEVELS, puzzleLevel } from "../src/lib/levels/levels";
import { crowdTick, replayCrowdRecord, type AnyCrowdGame, type CrowdMove } from "../src/lib/live/crowd/game";
import { crowdAppGameFor } from "../src/lib/live/crowd/games.server";
import { dealtCrowd, ownPuzzle } from "../src/lib/live/crowd/round";
import { setCourseGhostSource } from "../src/lib/arcade/courseGhosts.renderer";
import { end6Car } from "../src/lib/three/games/racing6Layout";
import { raceAnswer } from "../src/lib/live/games/race/answers";
import { RaceBoard } from "../src/lib/live/games/race/board";
import { RaceDrive } from "../src/lib/live/games/race/drive";
import { RaceTeller } from "../src/lib/live/games/race/hud";
import { raceTrack, type RaceField } from "../src/lib/live/games/race/field";
import { RACE_LOOKS } from "../src/lib/live/games/race/looks";
import { RACES, raceGameOf } from "../src/lib/live/games/race/races";
import { same as alike } from "../src/lib/live/games/race/solo";
import { makeStepper } from "../src/lib/replay/steppers";
import { playCrowd, proveCrowd, type SimCrowd } from "./live-crowd-sim";
import { checker, same } from "./live-field-prove";
import type { DealPin } from "../src/lib/duel/dealEra";
import { RaceBot, raceFixture, raceName, type RaceFixture } from "./live-race-kit";
import { partOf } from "./theme-screens";

/** An older version is dealt under its own pin. */
const OLD_PINS: Record<string, DealPin> = { "swerve@1": "swervePreSight" };

const check = checker("live-race-check");
const only = process.argv.slice(2).filter((a) => !a.startsWith("--"));
/** A state as it goes over the wire. */
const plain = (state: object): unknown => JSON.parse(JSON.stringify(state));

/** What each stored run must be, whatever became of its racer. */
function gradesOf(name: string, f: RaceFixture, record: string): { scores: number[]; places: number[]; homes: number[]; seats: number[] } {
  const game = raceGameOf(f.solo);
  const app = crowdAppGameFor(game.id, game.rev)!;
  const live = dealtCrowd(f.puzzle, app.game);
  const dealt = app.deal(live)!;
  const replay = replayCrowdRecord(app.game, dealt.seed, f.setup, record);
  check(!replay.flagged && same(dealt, { seed: f.seed, deal: f.setup.deal }), `${name}: the app's own deal replays it (${replay.reason ?? "ok"})`);
  const { seats, places, endTick } = replay.result;
  const state = replay.state as RaceField;
  const graded = seats.map((seat) => app.grade(live, replay, seat));
  const own = ownPuzzle(live);
  const flagged = seats.filter((seat, i) => {
    const { answer } = raceAnswer(f.solo, own, replay.record, seat, endTick)!;
    const g = gradeAnswer(own, answer, 0);
    const diag = (g.extra?.["diag"] ?? {}) as Record<string, unknown>;
    return graded[i]!.score !== g.score || g.extra?.["flagged"] === true || (diag["desyncTick"] ?? null) !== null || diag["inputOk"] === false;
  });
  check(!flagged.length, `${name}: each run is an ordinary answer, unflagged (not ${flagged.join()}): ${graded.map((g) => g.score).join()}`);
  const homes = seats.map((seat) => state.lanes[seat]!.home);
  const facts = graded.map((g) => (g.extra?.["placeFact"] as { by: string; at: number | null }).at ?? 0);
  check(same(facts, homes), `${name}: the line is what places them (${homes.join()})`);
  const ordered = seats.every((x, i) => seats.every((y, j) => !(homes[i] && homes[j]) || Math.sign(homes[i]! - homes[j]!) === Math.sign(places[x]! - places[y]!)));
  check(ordered && Math.min(...seats.map((s) => places[s]!)) === 1, `${name}: places follow the times (${seats.map((s) => places[s]).join()})`);
  return { scores: graded.map((g) => g.score), places: seats.map((s) => places[s]!), homes, seats };
}

for (const solo of partOf(RACES.filter((r) => !only.length || only.includes(raceName(r))), process.argv)) {
  const name = raceName(solo);
  const f = raceFixture(name);
  const game = raceGameOf(solo);
  const track = raceTrack(solo, { seed: f.seed, ...f.setup });
  const everybody = f.runs.map((_, seat): CrowdMove => [1, seat, 1]);

  /* 1. The same run */
  {
    const logs = f.runs.map((log) => new Map(log.map((e) => [e.t, e])));
    const stepper = makeStepper(f.puzzle, "")!;
    const solos = f.runs.map(() => stepper.init() as { tick: number });
    const ended = solos.map(() => 0);
    let s = game.init(f.seed, f.setup);
    const bad: string[] = [];
    let wire = 0;
    while (!game.isOver(s)) {
      // A state comes back from the wire as it went.
      if (s.tick % 600 === 300) {
        const text = JSON.stringify(s);
        wire = Math.max(wire, text.length);
        s = JSON.parse(text) as RaceField;
      }
      s = crowdTick(game, s, (seat, t) => logs[seat]?.get(t) ?? null, everybody);
      for (const [seat, lane] of s.lanes.entries()) {
        if (!lane || seat >= solos.length) continue;
        if (!stepper.isOver(solos[seat]!)) {
          // The solo game's own step, straight from its sim: what a phone alone would show.
          const e = logs[seat]!.get(s.tick) ?? null;
          solos[seat] = (stepper as unknown as { game?: { step(a: unknown, b: unknown): { tick: number } } }).game?.step(solos[seat], e) ?? track.course.step(solos[seat]!, e);
        } else ended[seat] ||= s.tick;
        if (s.tick % 50 && ended[seat] !== s.tick) continue;
        const [mine, alone] = [track.full(lane.run), solos[seat]!].map((state) => ({ ...state, ...Object.fromEntries(track.course.shared.map((k) => [k, 0])) }));
        if (!alike(plain(mine!), plain(alone!))) bad.push(`seat ${seat} tick ${s.tick}`);
      }
    }
    const fixed = (state: object): unknown => track.course.shared.map((k) => (state as Record<string, unknown>)[k]);
    if (!alike(plain([fixed(track.full(s.lanes[0]!.run))]), plain([fixed(solos[0]!)]))) bad.push("the course itself");
    check(!bad.length && f.runs.length >= 12, `${name}: ${f.runs.length} lanes are the solo run, tick for tick (${bad.slice(0, 3).join("; ")})`);
    const homes = s.lanes.map((l) => l?.home ?? 0).filter(Boolean);
    check(homes.length >= 8 && new Set(homes).size >= homes.length - 2, `${name}: ${homes.length} of ${f.runs.length} came home, ${new Set(homes).size} times apart`);
    check(wire < 120_000, `${name}: the whole field is ${Math.round(wire / 1024)} KiB on the wire`);
  }

  /* 2 and 5. Rooms of every size */
  const room = (n: number, over: Partial<SimCrowd<RaceField>> = {}): SimCrowd<RaceField> => ({
    game, setup: f.setup, seed: f.seed, bots: Array.from({ length: n }, (_, i) => new RaceBot(solo, f.runs[(i * 5 + 3) % f.runs.length]!)), tvAt: 500, tvLink: { ms: 60, jitter: 40, stallEvery: 100, stallMs: 400 },
    links: Array.from({ length: n }, (_, i) => ({ ms: 10 + ((i * 13) % 90), jitter: 12, stallEvery: 120, stallMs: 250 })), ...over,
  });
  for (const n of [2, 3, 8, 16]) {
    const m = room(n);
    const r = await playCrowd(m);
    const who = `${name}, ${n} racers`;
    proveCrowd(check, who, m, r);
    const g = gradesOf(who, f, r.row.done!.record!);
    check(r.row.logs.slice(0, n).every((log, i) => log.length === (m.bots[i] as RaceBot).presses), `${who}: every press reached its lane`);
    const wanted = m.bots.map((_, i) => raceAnswer(solo, f.puzzle, { moves: everybody, logs: Array.from({ length: 16 }, () => f.runs[(i * 5 + 3) % f.runs.length]!) }, 0, game.runTicks)!.lane.home);
    check(same(g.homes, wanted), `${who}: each ran the race they would have run alone (${wanted.join()})`);
    if (n === 16) {
      const c = r.counts;
      const seconds = c.ms / 1000;
      check(c.in / seconds < 340 && c.out / seconds < 250 && c.worstFrame < 6_000 && c.worstStart < 130_000, `${who}: the load stays small (${Math.round(c.in / seconds)} messages a second in, ${Math.round(c.out / seconds)} out, the largest frame ${c.worstFrame} characters, the largest start ${c.worstStart})`);
      check(r.store.chars < 1_000_000, `${who}: the stored row stays under Cloudflare's 2 MB (${Math.round(r.store.chars / 1024)} KiB)`);
      check.note(`${who}: ${seconds.toFixed(1)} s; ${c.in} in, ${c.out} out (${(c.outChars / 1024 / 17 / seconds).toFixed(2)} KiB a second a screen); the server's own work ${c.hostMs.toFixed(0)} ms in all, ${c.worstTick.toFixed(1)} ms at worst; ${r.store.saves} rows written, the largest ${Math.round(r.store.chars / 1024)} KiB; the record ${Math.round(r.row.done!.record!.length / 1024)} KiB`);
    }
  }

  /* 3. Late, dropped, gone; a server that restarts */
  {
    const late = 3_500 + ((solo.go / 60) * 1000);
    const m = room(5, { arrive: [0, 40, 80, 120, late + 3_000], events: [{ at: 17_000, seat: 2, forMs: 1_500 }, { at: 20_000, seat: 3, forMs: 500_000 }, { at: 24_000, forMs: 700 }] });
    const r = await playCrowd(m);
    const who = `${name}, one late, one dropped, one gone, the server restarted`;
    proveCrowd(check, who, m, r, [0, 1, 2, 4]);
    const g = gradesOf(who, f, r.row.done!.record!);
    check(same(g.seats, [0, 1, 2, 3, 4]), `${who}: all five are in it`);
    check(g.homes[3] === 0 && g.scores[3]! < 150 && g.homes.every((at, i) => !at || g.places[i]! < g.places[3]!), `${who}: the one who went keeps what they did (${g.scores[3]}), behind everybody who got home`);
  }

  /* 4. Every deal */
  {
    const no: string[] = [];
    for (const level of LEVELS)
      for (let i = 0; i < 12; i++) {
        const puzzle = generatePuzzle(solo.type, { level } as never, OLD_PINS[name] ? { pins: [OLD_PINS[name]] } : undefined);
        const dealt = solo.deal(dealtCrowd(puzzle, game as unknown as AnyCrowdGame));
        if (!dealt || dealt.deal.length > 64 || dealt.deal.some((v) => !Number.isSafeInteger(v) || Math.abs(v) > 1e9)) {
          no.push(`${level} ${i}`);
          continue;
        }
        // The course the ticket describes is the one the solo game would lay out.
        const own = makeStepper(puzzle, "")!.init();
        if (!alike(plain(own as object), plain(solo.course(dealt.seed, puzzleLevel(puzzle), dealt.deal).init()))) no.push(`${level} ${i}: another course`);
      }
    check(!no.length, `${name}: every deal fits the ticket and lays the same course, all four levels (${no.slice(0, 3).join("; ")})`);
    check(solo.deal({ type: solo.type, seed: 1 } as unknown as PuzzleData) === null, `${name}: an older stamp isn't raced live`);
  }
}
/* 6. The TV's rows: a pass is shown once it has held, and one who goes by several goes up by several. */
{
  const spots = Array.from({ length: 16 }, (_, seat) => 1_000 - seat * 20);
  const field = { tick: 600, lanes: spots.map(() => ({ home: 0, here: 1, splits: [] })) };
  const drive = {
    seat: 0, field, track: { solo: { go: 0, runTicks: 5_400 } }, share: (s: number) => spots[s]! / 2_000, gap: (a: number, b: number) => (spots[a]! >= spots[b]! ? (spots[a]! - spots[b]!) / 2 : null),
    places: () => spots.map((at) => 1 + spots.filter((o) => o > at).length),
  };
  const phone = { phase: "playing", here: [], settled: { tick: 600 }, startsIn: () => 0, coming: () => [] };
  const board = new RaceBoard(drive as never, phone as never, spots.map((_, seat) => ({ seat, name: `P${seat}`, ink: "" })));
  const order = (now: number): number[] => board.read(now).rows.map((r) => r.seat);
  const start = order(0);
  spots[12] = 915; // by seven at once, into sixth
  const early = order(100), held = order(300), after = order(460);
  spots[14] = 1_010; // and a lead that is lost again before it holds
  const flash = order(500);
  spots[14] = 720;
  const back = order(900);
  const want = [0, 1, 2, 3, 4, 12, 5, 6, 7, 8, 9, 10, 11, 13, 14, 15];
  check(same(start, spots.map((_, s) => s)) && same(early, start) && same(held, start) && same(after, want), `the TV shows a pass once it has held, all of it at once (${after.join()})`);
  check(same(flash, want) && same(back, want), `and not one that didn't hold (${back.join()})`);
  const top = (now: number): string => {
    const { rows, line } = board.read(now);
    return `${rows.slice(0, 3).map((r) => `${r.place} ${r.name} ${r.tail}`).join(", ")}: ${line}`;
  };
  const alone = top(4_000);
  spots[2] = spots[1] = spots[0] = 1_200; // three in one place, one of them from behind
  top(4_100);
  const level = top(4_700);
  spots[2] = 1_300;
  top(8_000);
  const led = top(8_500);
  check(/^1 P0 Leads, 2 P1 \+/.test(alone) && /^1 P\d Level, 1 P\d Level, 1 P\d Level: /.test(level) && !/takes the lead|leads by/.test(level), `nobody leads while the first three are level (${alone} / ${level})`);
  check(/^1 P2 Leads, 2 P0 .*: P2 takes the lead$/.test(led), `and whoever goes clear does (${led})`);
}

/* 7. A phone at ten frames a second: the game's own stage plays every tick, so no press of its player is lost. */
{
  const f = raceFixture("hover"), game = raceGameOf(f.solo), moves: CrowdMove[] = [[1, 0, 1]];
  const fields = [game.init(f.seed, f.setup)];
  while (fields.length <= 600) fields.push(crowdTick(game, fields.at(-1)!, () => null, moves));
  const run = (frameMs: number, stageFirst: boolean, loads: [number, number]): { stage: number; all: number } => {
    let now = 0;
    const at = (ms: number): number => (ms * 60) / 1000;
    const source = { phase: "playing", playing: true, seat: 0, settled: fields[0]!, time: at, input() {}, frames: (ms: number) => fields.slice(0, Math.min(600, Math.ceil(at(ms)) + 2)) };
    const drive = new RaceDrive(source as never, raceTrack(f.solo, { seed: f.seed, level: f.setup.level, deal: f.setup.deal as number[] }), RACE_LOOKS[f.solo.type]!, 0, {}, () => now);
    let stage = 0;
    const plays = (): void => {
      if (now >= loads[0] && now < loads[1]) return;
      for (let n = drive.ticks(now); n > 0; n--, stage++) drive.step(null);
    };
    for (; now < 9_000; now += frameMs) {
      if (stageFirst) plays();
      drive.keepUp(now);
      if (!stageFirst) plays();
    }
    return { stage, all: drive.state().tick };
  };
  for (const ms of [17, 60, 100, 180])
    for (const first of [true, false]) {
      const { stage, all } = run(ms, first, [0, 0]);
      check(all > 480 && all - stage < 15, `a frame every ${ms} ms, the stage ${first ? "first" : "second"}: it plays the whole race itself (${stage} of ${all} ticks)`);
    }
  const { stage, all } = run(17, false, [2_000, 5_000]);
  check(all > 480 && all - stage > 150 && all - stage < 190, `while the stage loads for three seconds the race goes on without it (${all - stage} ticks of ${all})`);
}

/* 8. Apex's own finish brings on a computer car just beaten. In a live race it would be taken for a player. */
{
  const ends = (["win", "clock", "overtaken"] as const).map((how) => () => end6Car({ x: 0 }, how, 0.5, 3_000));
  check(ends.every((e) => e() !== null), "Apex alone: its finish has its blue car");
  setCourseGhostSource(() => [], null, 7);
  check(ends.every((e) => e() === null), "Apex raced live: no car at the finish that isn't somebody's");
  setCourseGhostSource(null);
}

/* 9. The last one home: the server ends the race before its last ticks are heard of, and the finish just drawn stays. */
{
  const f = raceFixture("hover"), game = raceGameOf(f.solo), moves: CrowdMove[] = [[1, 0, 1], [1, 1, 1]];
  const timed = f.runs.map((log) => ({ log: new Map(log.map((e) => [e.t, e])), home: raceAnswer(f.solo, f.puzzle, { moves, logs: Array.from({ length: 16 }, () => log) }, 0, game.runTicks)!.lane.home })).filter((r) => r.home).sort((a, b) => b.home - a.home);
  const pair = [timed[0]!, timed.at(-1)!];
  const fields = [game.init(f.seed, f.setup)];
  while (!game.isOver(fields.at(-1)!)) fields.push(crowdTick(game, fields.at(-1)!, (seat, t) => pair[seat]?.log.get(t) ?? null, moves));
  const end = fields.length - 1;
  let now = 0;
  const at = (ms: number): number => (ms * 60) / 1000;
  const phone = {
    phase: "playing", playing: true, seat: 0, here: [], settled: fields[0]!, done: null as unknown, time: at, input() {}, startsIn: () => 0, coming: () => [], waitLeft: () => 0,
    frames: (ms: number) => fields.slice(0, Math.min(end, Math.ceil(at(ms))) + 1),
  };
  const drive = new RaceDrive(phone as never, raceTrack(f.solo, { seed: f.seed, level: f.setup.level, deal: f.setup.deal as number[] }), RACE_LOOKS[f.solo.type]!, 0, {}, () => now);
  const teller = new RaceTeller(drive, phone as never, [0, 1].map((seat) => ({ seat, name: `P${seat}`, ink: "" })));
  const until = (ms: number) => {
    for (; now < ms; now += 17) {
      drive.keepUp(now);
      // What is settled runs twenty ticks behind what is drawn.
      if (phone.phase !== "done") phone.settled = fields[Math.min(end, Math.max(0, Math.floor(at(now)) - 20))]!;
      teller.read("open", now);
    }
    return teller.read("open", now);
  };
  const home = (end * 1000) / 60;
  const crossed = until(home + 100);
  check(crossed.mode === "home" && crossed.finish?.at === pair[0]!.home && !crossed.finish.sure, `the last one home has their time at once, and no place until it can't change (${JSON.stringify(crossed.finish)})`);
  check(phone.settled.tick < end, "the server's last word is still of a race being run");
  phone.phase = "done";
  phone.done = { record: "", result: { ...game.standing(fields[end]!), endTick: end, seats: [0, 1] }, kept: "stored" };
  const over = until(home + 900);
  check(over.mode === "over" && over.finish?.at === pair[0]!.home && over.finish.sure && over.finish.place === 2 && over.place === 2, `the race over, their finish stays and has its place (${over.mode}, ${JSON.stringify(over.finish)})`);
}

check.report();
