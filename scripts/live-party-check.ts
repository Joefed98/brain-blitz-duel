/**
 * live-party-check (docs/live/versus/room.md): Common Ground and Trio for a whole room, 3 to 16 players at one table.
 *
 *  1. The deals: on every level and for every size of room each has its answers on the table and fewer than there are players,
 *     and a player who is first to one in every deal scores 200, through the stored record and the app's own grade.
 *  2. The rules: 3, 2 and 1; double and triple at the end; one answer each a deal; a wrong claim costs, two end the deal; late is
 *     free; claims on one tick are a dead heat.
 *  3. No seat has an edge: the same hands in other seats give the same match.
 *  4. Rooms of 3, 8 and 16 and a TV through the real server and phones on a simulated network, with a line dropped, somebody
 *     late, a slow phone and the server restarting: everybody sees one match, and nothing shown is taken back.
 *  5. What is stored: the record, whole scores 0 to 200 in the order they came, and never more for somebody who came behind.
 *  6. Who comes back from last at half time, and that claiming at random doesn't pay, over many scripted matches.
 *  7. The deal: the game for two in a room of two, this one from three up, the ordinary round for every doubt; the TV is told of it.
 *
 *   bun scripts/live-party-check.ts [common|trio]
 */
import { readFileSync } from "node:fs";
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import { LEVELS, type Level } from "../src/lib/levels/levels";
import type { DuelRow, PuzzleData } from "../src/lib/duel/types";
import { generatePuzzle } from "../src/lib/duel/generate.server";
import { withSeededRandom } from "../src/lib/duel/random";
import { CROWD_SEATS, crowdTick, decodeCrowdRecord, encodeCrowdRecord, replayCrowdRecord, type AnyCrowdGame, type CrowdMove } from "../src/lib/live/crowd/game";
import { crowdAppGameFor } from "../src/lib/live/crowd/games.server";
import { crowdFieldOf, crowdRoundMs } from "../src/lib/live/crowd/round";
import { scoresInOrder } from "../src/lib/live/crowd/scores";
import { liveFieldOf } from "../src/lib/live/field/round";
import { PARTY_POINTS, partyAnswers, partyScore, type PartyState, type PartyTuning } from "../src/lib/live/games/party/party";
import { LIVE_STAGES } from "../src/lib/live/match/gate";
import { dealOneLive } from "../src/lib/live/match/deal.server";
import { LIVE_RESULTS, LIVE_SCREENS, LIVE_STILLS } from "../src/lib/live/match/screens";
import { LIVE_RULES } from "../src/lib/live/match/rules";
import { TV_ROOMS } from "../src/lib/live/match/tvGames";
import { liveWordsOf } from "../src/lib/live/match/words";
import { tvTable } from "../src/lib/tv/tv.server";
import { playCrowd, proveCrowd, type SimCrowd } from "./live-crowd-sim";
import { checker, same } from "./live-field-prove";
import { simRandom } from "./live-field-sim";
import { HOSTS_SWITCHES } from "./live-hosts/plugin";
import { COMMON_HAND, COMMON_PACE, PartyBot, PartyMind, partySkills, TRIO_HAND, TRIO_PACE, type PartyHand, type PartySkill } from "./live-party-bot";
import { TEST_SWITCHES } from "./test-address/config";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
type S = PartyState<Any>;
interface Kit {
  key: string;
  name: string;
  type: "commonground" | "trio";
  pair: string;
  hand: PartyHand<Any>;
  pace: readonly [number, number];
}
const KITS: Kit[] = [
  { key: "common", name: "Common Ground", type: "commonground", pair: "commonlive@1", hand: COMMON_HAND, pace: COMMON_PACE },
  { key: "trio", name: "Trio", type: "trio", pair: "triolive@1", hand: TRIO_HAND, pace: TRIO_PACE },
];
const check = checker("live-party-check");
const SIZES = [3, 8, 16] as const;
const asked = process.argv.slice(2);
const event = (t: number, [k, [a = 0, b = 0, c = 0, d = 0]]: readonly [number, readonly number[]]): ArcadeInputEvent => ({ t, k, a, b, c, d });
const everybody = (n: number): CrowdMove[] => Array.from({ length: n }, (_, seat) => [1, seat, 1]);

for (const kit of KITS.filter((k) => !asked.length || asked.includes(k.key))) {
  const { name, hand } = kit;
  const game = hand.game as typeof hand.game & { tuning: PartyTuning };
  const T = game.tuning;
  const app = crowdAppGameFor(game.id, 1)!;
  const key = `${game.id}@1`;
  type Play = (s: S, seat: number) => readonly [number, readonly number[]] | null;
  /** A match of `n` played by `play`, with its record as the server would store it. */
  const run = (seed: number, level: Level, n: number, play: Play, moves = everybody(n)) => {
    const logs: ArcadeInputEvent[][] = Array.from({ length: CROWD_SEATS }, () => []);
    let s: S = game.init(seed, { level, deal: [] });
    let half: S | null = null;
    while (!game.isOver(s)) {
      const now = s;
      const did = logs.map((log, seat) => {
        const c = seat < n ? play(now, seat) : null;
        if (c) log.push(event(now.tick + 1, c));
        return c ? log[log.length - 1]! : null;
      });
      s = crowdTick(game, s, (seat) => did[seat]!, moves);
      if (!half && s.n === T.times.length >> 1) half = s;
    }
    return { s, logs, half: half!, moves };
  };
  const stored = (seed: number, level: Level, r: ReturnType<typeof run>) => {
    const raw = encodeCrowdRecord({ seed, endTick: r.s.tick, stopped: false, moves: r.moves, logs: r.logs, checkpoints: [] });
    return replayCrowdRecord(game, seed, { level, deal: [] }, raw);
  };
  /** Nobody does anything but `who`, who takes the first open answer as soon as it may. */
  const quickest = (who: number): Play => (s, seat) => {
    const open = seat === who && s.players[seat]?.got === -1 && !s.turn && s.tick > s.from ? hand.open(s)[0] : undefined;
    return open === undefined ? null : hand.claim(s, open);
  };

  /* 1. The deals. */
  {
    let deals = 0;
    const bad: string[] = [];
    const short: string[] = [];
    for (const level of LEVELS)
      for (let i = 0; i < 24; i++) {
        const seed = 1 + i * 7919 + LEVELS.indexOf(level) * 31;
        const n = 3 + (i % 14);
        const seen = new Set<number>();
        const r = run(seed, level, n, (s, seat) => {
          if (!s.turn && s.tick >= s.from && !seen.has(s.n)) {
            seen.add(s.n);
            deals++;
            if (s.answers !== partyAnswers(n, T.most) || s.answers >= n || s.answers < 1) bad.push(`${level} ${seed}: ${s.answers} answers for ${n}`);
            if (s.taken.length < s.answers || !hand.open(s).length) bad.push(`${level} ${seed}: deal ${s.n} has too few answers`);
          }
          return quickest(i % n)(s, seat);
        });
        const replay = stored(seed, level, r);
        const score = app.grade({ type: kit.type } as PuzzleData, replay, i % n).score;
        if (score !== 200 || replay.result.places[i % n] !== 1) short.push(`${level} ${seed}: ${score}`);
      }
    check(!bad.length && deals === LEVELS.length * 24 * T.times.length, `${name}: every deal has its answers, fewer than the players (${deals} deals; ${bad[0] ?? "ok"})`);
    check(!short.length, `${name}: first in every deal is 200, through the stored record, on every one dealt (${short[0] ?? "ok"})`);
  }

  /* 2. The rules. */
  {
    const at = (s: S, acts: Record<number, readonly [number, readonly number[]]>): S => crowdTick(game, s, (seat, t) => (acts[seat] ? event(t, acts[seat]) : null), everybody(8));
    const until = (s: S, tick: number): S => {
      while (s.tick < tick) s = at(s, {});
      return s;
    };
    let s = until(game.init(5, { level: "normal", deal: [] }), T.first + 40);
    const [one, two] = hand.open(s) as [number, number];
    const took = at(s, { 4: hand.claim(s, one), 1: hand.claim(s, one), 6: hand.claim(s, two) });
    check(same([4, 1, 6, 0].map((i) => took.players[i]!.points), [3, 3, 3, 0]) && took.takes.length === 2, `${name}: claims on one tick are a dead heat, on one answer or on two`);
    let t = at(took, { 4: hand.claim(took, two), 0: hand.claim(took, one) });
    check(t.players[4]!.points === 3 && t.players[4]!.misses === 0, `${name}: nobody takes a second in a deal`);
    check(t.players[0]!.points === 0 && !t.players[0]!.misses && t.players[0]!.late === t.tick && t.players[0]!.locked < t.tick, `${name}: just too late costs nothing`);
    t = until(t, t.tick + 60);
    const third = hand.open(t)[0]!;
    t = at(t, { 2: hand.claim(t, third) });
    check(t.players[2]!.points === PARTY_POINTS[2], `${name}: after the first two takes of a deal each is 1`);
    const no = hand.wrong(s, () => 0);
    const wrongOne = (from: S, seat: number): S => {
      // Any claim the game calls wrong, looked for among its own.
      for (let k = 0; k < 400; k++) {
        const below = simRandom(k + 1);
        const next = at(from, { [seat]: hand.wrong(from, below) });
        if (next.players[seat]!.wrongs > from.players[seat]!.wrongs) return next;
      }
      throw new Error(`no wrong claim found (${no.join()})`);
    };
    const behind = wrongOne(s, 3);
    check(behind.players[3]!.points === 0 && behind.players[3]!.locked === behind.tick + T.lock, `${name}: a wrong claim locks you out, and nobody goes below 0`);
    const rich: S = { ...s, players: s.players.map((p, i) => (i === 3 ? { ...p!, points: 5 } : p)) };
    let w = wrongOne(rich, 3);
    check(w.players[3]!.points === 5 - T.cost, `${name}: and costs ${T.cost}`);
    const early = at(w, { 3: hand.claim(w, hand.open(w)[0]!) });
    check(early.players[3]!.got < 0, `${name}: nothing is taken while locked out`);
    w = wrongOne(until(w, w.players[3]!.locked + 1), 3);
    const shut = until(w, w.players[3]!.locked + 1);
    const tried = at(shut, { 3: hand.claim(shut, hand.open(shut)[0]!) });
    check(w.players[3]!.misses === T.misses && tried.players[3]!.got < 0 && tried.players[3]!.points === 5 - 2 * T.cost, `${name}: two wrong, and the deal is over for you`);
    const next = until(tried, tried.until + T.gap + 1);
    check(next.n === 1 && next.players[3]!.misses === 0 && !next.turn && until(game.init(5, { level: "normal", deal: [] }), T.first + T.cap + T.gap + 1).n === 1, `${name}: a deal nobody finishes ends by the clock, and the next starts clean`);
    const last = run(5, "normal", 3, quickest(0)).s;
    check(last.players[0]!.points === 3 * T.times.reduce((a, b) => a + b, 0) && T.times[T.times.length - 1] === 3 && T.times.every((x, i) => !i || x >= T.times[i - 1]!), `${name}: the last deals count double, and the very last triple (${last.players[0]!.points} is the most there is)`);
  }

  /** People at their own pace, seat by seat. */
  const crew = (n: number, seed: number, skills: readonly PartySkill[] = partySkills(n, kit.pace)) => {
    const minds = Array.from({ length: n }, (_, i) => new PartyMind(seed * 100 + i, hand, skills[i]!));
    return (order: readonly number[] = minds.map((_, i) => i)): Play => (s, seat) => minds[order[seat]!]!.think(s, seat);
  };

  /* 3. No seat has an edge. */
  {
    let moved = 0;
    for (let seed = 1; seed <= 6; seed++) {
      const n = SIZES[seed % 3]!;
      const order = Array.from({ length: n }, (_, i) => (i * (n === 16 ? 5 : n - 1) + seed) % n);
      const straight = run(seed, "normal", n, crew(n, seed)()).s;
      const mixed = run(seed, "normal", n, crew(n, seed)(order)).s;
      if (order.every((who, seat) => mixed.players[seat]!.points === straight.players[who]!.points) && mixed.tick === straight.tick) moved++;
    }
    check(moved === 6, `${name}: the same hands in other seats play the very same match (${moved} of 6)`);
  }

  /* 4. Through the server and the phones. */
  for (const n of SIZES) {
    const skills = partySkills(n, kit.pace);
    const m: SimCrowd<S> = {
      game, seed: 400 + n, setup: { level: "normal", deal: [], rules: LIVE_RULES }, bots: skills.map((skill, i) => new PartyBot(n * 50 + i, hand, skill)),
      links: skills.map((_, i) => (i === 1 ? { ms: 160, jitter: 90, stallEvery: 60, stallMs: 500 } : { ms: 25 + (i % 5) * 12, jitter: 20 })),
      // One drops for a few seconds, one for longer than the field waits, and in the biggest room the server itself restarts.
      events: [{ at: 22_000, seat: 0, forMs: 4_000 }, { at: 34_000, seat: 2, forMs: 14_000 }, ...(n === 16 ? [{ at: 55_000, forMs: 1_500 }] : [])],
      tvAt: 400, ...(n === 8 ? { arrive: skills.map((_, i) => (i === 7 ? 30_000 : i * 30)), newcomers: [7] } : {}),
    };
    const r = await playCrowd(m);
    const where = `${name}, ${n} players and a TV`;
    proveCrowd(check, where, m, r);
    const { result, record } = r.row.done ?? {};
    if (!result || !record) continue;
    check(result.seats.length === n && r.row.state.players.filter((p) => p && p.took > 0).length >= Math.ceil(n * 0.75), `${where}: everybody was in it, and most took something (${r.row.state.players.filter((p) => p && p.took > 0).length})`);
    const each = r.counts.out / (n + 1) / (r.counts.ms / 1000);
    check(r.counts.worstFrame < 1_000 && each < 12, `${where}: a light line, ten frames a second and its own clock (${each.toFixed(1)} messages a second each, the widest frame ${r.counts.worstFrame} characters)`);
    /* 5. What is stored. */
    const replay = replayCrowdRecord(game, m.seed, m.setup, record);
    const grades = result.seats.map((seat) => app.grade({ type: kit.type } as PuzzleData, replay, seat));
    const own = grades.map((g) => g.score);
    const places = result.seats.map((seat) => result.places[seat]!);
    check(same(scoresInOrder(own, places), own) && own.every((x) => Number.isInteger(x) && x >= 0 && x <= 200), `${where}: whole scores, already in the order they came (${[...own].sort((a, b) => b - a).join(", ")})`);
    check(grades.every((g, i) => g.answer === record && g.isCorrect === (places[i] === 1)) && decodeCrowdRecord(grades[0]!.answer).seed === m.seed, `${where}: the record is what is stored (${record.length} characters)`);
    check.note(`${where}: ${Math.round(result.endTick / 60)} s, points ${result.seats.map((seat) => result.points[seat]).join(" ")}`);
  }
  check(same([partyScore([0, 0, 0], [0, 1, 2], 0, 20), partyScore([20, 0, 0], [0, 1, 2], 0, 20), partyScore([10, 10, 0], [0, 1, 2], 0, 20), partyScore([5], [0], 0, 20)], [0, 200, 125, 25]), `${name}: nothing found is 0; level players have beaten half of each other`);

  /* 6. Many matches. */
  {
    const N = 24;
    for (const n of SIZES) {
      let rose = 0;
      let level = 0;
      const mash: number[] = [];
      const people = partySkills(n, kit.pace).map((s, i, all) => ({ ...s, ...(i === 0 ? {} : { quick: all[n >> 1]!.quick, slow: all[n >> 1]!.slow }) }));
      for (let seed = 1; seed <= N; seed++) {
        const even = people.map((s) => ({ ...s, quick: people[1]!.quick, slow: people[1]!.slow }));
        const { s, half } = run(seed * 97, "normal", n, crew(n, seed, even)());
        const points = (x: S) => x.players.slice(0, n).map((p) => p!.points);
        const [h, e] = [points(half), points(s)];
        const last = h.indexOf(Math.min(...h));
        if (e.filter((x) => x > e[last]!).length < n / 2) rose++;
        if (new Set(e.filter((x) => x === Math.max(...e))).size && e.filter((x) => x === Math.max(...e)).length > 1) level++;
        if (seed > 12) continue;
        const masher = { quick: 4, slow: 5, slip: 100 };
        const b = points(run(seed * 97, "normal", n, crew(n, seed, [masher, ...even.slice(1)])()).s);
        mash.push(b.filter((x) => x > b[0]!).length / (n - 1));
      }
      const beat = mash.reduce((a, b) => a + b, 0) / mash.length;
      check(rose > 0, `${name}, ${n} level players: last at half time can still end in the top half (${rose} of ${N} did)`);
      check(beat > 0.5, `${name}, ${n} players: claiming at random loses to most of the room (to ${Math.round(beat * 100)}% of it)`);
      check.note(`${name}, ${n} level players: a shared first in ${level} of ${N}; last at half time ended in the top half in ${rose}; claiming at random lost to ${Math.round(beat * 100)}% of the room`);
    }
  }

  /* 7. From the room to the TV. */
  {
    const puzzle = withSeededRandom(5100, () => generatePuzzle(kit.type as never, { bankSeed: 5100 })) as PuzzleData;
    const ON = { field: true, crowd: true, stages: [kit.pair, key] };
    const says = (n: number, games = [kit.pair, key]) => Array.from({ length: n }, () => games);
    const two = dealOneLive(puzzle, says(2), ON);
    const three = dealOneLive(puzzle, says(3), ON);
    check(liveFieldOf(two)?.id === kit.pair.split("@")[0] && !crowdFieldOf(two), `${name}: a room of two has the match for two`);
    check(crowdFieldOf(three)?.id === game.id && !liveFieldOf(three) && same(three, dealOneLive(puzzle, says(3), ON)) && crowdFieldOf(dealOneLive(puzzle, says(16), ON)) !== null, `${name}: three to sixteen have this one, and everybody the same`);
    check(app.deal(three)?.seed === (three as { seed?: number }).seed && app.deal(puzzle) === null, `${name}: the match starts from the dealt round's own seed`);
    const plain = (phones: (string[] | null)[], dealing = ON) => dealOneLive(puzzle, phones, dealing) === puzzle;
    check(plain(says(1)) && plain(says(17)) && plain([...says(4), null]) && plain([...says(4), [kit.pair]]) && plain(says(4), { ...ON, crowd: false }) && plain(says(4), { ...ON, stages: [kit.pair] }) && plain(says(2), { ...ON, stages: [key] }), `${name}: one or seventeen players, a phone that can't or hasn't said, a switch off: the ordinary round`);
    const gate = readFileSync("src/lib/live/match/gate.ts", "utf8");
    const name0 = new RegExp(`(LIVE_\\w+_ENABLED) \\? \\["${key}"\\]`).exec(gate)?.[1] ?? "none";
    const file = Object.entries(HOSTS_SWITCHES).find(([, sw]) => sw === name0)?.[0] ?? "";
    check(!!file && readFileSync(file, "utf8").includes(`${name0}: boolean = false;`) && (TEST_SWITCHES[file] ?? []).includes(name0), `${name}: off by its own switch, and that one is on in a build for Joe's rooms and at the test address (${name0})`);
    check(!LIVE_STAGES.includes(key) && !LIVE_SCREENS[key] && [LIVE_STILLS, LIVE_RESULTS, TV_ROOMS].every((list) => list[key]), `${name}: as the app is, it has no stage; its picture, result and TV are there for when it does`);
    const words = liveWordsOf(three);
    check(!!words && words.seconds * 60 <= game.runTicks && crowdRoundMs(app.game as AnyCrowdGame) > (game.runTicks * 1000) / 60, `${name}: its words and its clock (${words?.seconds} s at the most)`);
    const room = (over: object) => ({ status: "in_progress", phase: "puzzle", current_round: 1, round_count: 3, puzzles_public: [three, puzzle, three], selected_categories: [], ...over }) as unknown as DuelRow;
    check(same(tvTable(room({}), false), { game: game.id, rev: 1 }) && !tvTable(room({ current_round: 2 }), false) && !tvTable(room({}), true) && !tvTable(room({ current_round: 3 }), false) && !tvTable(room({ phase: "result" }), false), `${name}: the TV is told of it while it is played; never in a rated room, nor in a dark last round`);
  }
}
check.report();
process.exit(0);
