/**
 * live-curlchamp-check (docs/live/games/curl-champ.md): Curl Champ live, one sheet and two players.
 *
 *  1. The ice is Curl Champ's: a stone thrown and brushed the same way stops exactly where solo Curl Champ stops it.
 *  2. The count, as curling scores an end: one side only, no house stones, an exact tie, a stone just out of the house.
 *  3. The opening stone: nearest wins, one lost to the clock or the boards, a tie thrown again, a toss, the choice of order.
 *  4. Turns: only the thrower is heard, one stone a turn, the brushing, the shot clock, the hog line.
 *  5. The end: after the last stone, a level match thrown off, nearest the centre; and two ends, the count between them, the last stone once each.
 *  6. Whole matches by scripted players: the same twice, whole numbers only, never past the longest, no seat ahead.
 *  7. Through the server and two phones on lines from 10 to 240 ms: one record, replayed from the seed; a stone let go at the
 *     last second counts; the other player's stone is drawn without a jump; drops, a restart and a tampering phone.
 *
 *   bun scripts/live-curlchamp-check.ts
 */
import { CU, cm, CURL_AIM, CURL_INPUT_PUSH, CURL_INPUT_TAP, CURL_INPUT_THROW, CURL_TRAVEL, curlDist, CURLING_REV, curlingGameFor, HOG_FAR, IN_HOUSE, type CurlingState } from "../src/lib/arcade/curling";
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import { LEVELS } from "../src/lib/levels/levels";
import { FIELD_SETUP } from "../src/lib/live/field/game";
import { decodeFieldRecord } from "../src/lib/live/field/record";
import { curlChampLiveGame, curlChampLiveWith, type CurlChampLiveState, type CurlTable } from "../src/lib/live/games/curlchamp/game";
import { CURL_CHAMP_INPUT_ORDER, curlOpener, type CurlOpener } from "../src/lib/live/games/curlchamp/opener";
import { clearSheet, curlCount, sheetAtRest, stepSheet } from "../src/lib/live/games/curlchamp/sheet";
import { CURL_CHAMP_LIVE_TUNING as T } from "../src/lib/live/games/curlchamp/tuning";
import { CURL_SKILLS, CurlSimBot, playCurlChamp } from "./live-curlchamp-bots";
import { checker, proveFieldGame, proveMatch, same } from "./live-field-prove";
import { playSim, type Link } from "./live-field-sim";

const check = checker("live-curlchamp-check");
const game = curlChampLiveGame;
const ev = (k: number, a = 0, b = 0, c = 0, d = 0): ArcadeInputEvent => ({ t: 0, k, a, b, c, d });
const DRAW = 316;
const throwAt = (bx: number, weight = DRAW, turn = 0, sx = 0): ArcadeInputEvent => ev(CURL_INPUT_THROW, bx, 0, weight * 2 + turn, sx);
const sum = (s: CurlingState) => [s.x, s.y, s.vx, s.vy, s.live, s.curl, s.phase, s.sweep, s.out];

/* ------------------------------ 1. Solo's ice ------------------------------ */
{
  const solo = curlingGameFor(CURLING_REV);
  let ok = true;
  let settled = 0;
  for (const [bx, w, turn, sx, taps] of [[0, 316, 0, 0, 0], [40, 330, 1, -60, 9], [-90, 420, 0, 80, 3], [15, 900, 1, 0, 0], [200, 1000, 0, 100, 0], [0, 120, 0, 0, 12]] as const) {
    // Solo with its reds taken off the ice and out of its plan.
    const start = solo.init(5);
    let a: CurlingState = { ...start, x: [], y: [], vx: [], vy: [], live: [], curl: [], team: [], wait: [], theirs: 0, redPlan: [] };
    let b = clearSheet(5);
    for (let t = 0; t < 1100; t++) {
      const press = t === 5 ? ev(CURL_INPUT_PUSH, 40, sx) : t === 12 ? ev(CURL_INPUT_PUSH, 90, sx) : t === 20 ? throwAt(bx, w, turn, sx) : t > 120 && t % 9 === 0 && (t - 120) / 9 <= taps ? ev(CURL_INPUT_TAP, 1) : null;
      a = solo.step(a, press);
      b = stepSheet(b, press);
      ok &&= same(sum(a), sum(b));
    }
    if (sheetAtRest(b) && b.x.length === 1) settled++;
  }
  check(ok && settled === 6, `ice: the same push, throw and brushing moves the stone exactly as solo does (${settled} of 6 came to rest)`);
}

/* ------------------------------ 2. The count ------------------------------ */
/** Stones at rest: [seat, x cm, y cm]. */
const lie = (stones: readonly (readonly [number, number, number])[]): { sheet: CurlingState; owner: number[] } => {
  const none = stones.map(() => 0);
  return { sheet: { ...clearSheet(1), x: stones.map((s) => cm(s[1])), y: stones.map((s) => cm(s[2])), vx: none, vy: none, live: stones.map(() => 1), curl: none, team: none }, owner: stones.map((s) => s[0]) };
};
{
  const count = (...stones: (readonly [number, number, number])[]) => {
    const { sheet, owner } = lie(stones);
    return curlCount(sheet, owner).points.join();
  };
  check(count() === "0,0" && count([0, 0, 400], [1, 0, 300]) === "0,0", "count: nobody scores on an empty house");
  check(count([0, 10, 0], [0, 50, 0], [1, 0, 80], [0, 0, 120]) === "2,0", "count: every stone nearer than the other side's nearest, and none beyond it");
  check(count([1, 10, 0], [0, 50, 0], [1, 0, 80]) === "0,1", "count: only the side with the nearest stone scores");
  check(count([0, 30, 0], [1, 0, 30]) === "0,0" && count([0, 30, 0], [0, 10, 0], [1, 0, -10]) === "0,0", "count: the two nearest exactly level score nothing");
  check(count([0, 0, 10], [0, 0, 60], [0, 0, 110], [0, 100, 100], [0, -100, 100]) === "5,0", "count: with the other side not in the house, every stone in it scores");
  check(count([0, 0, Math.floor(IN_HOUSE)]) === "1,0" && count([0, 0, Math.ceil(IN_HOUSE) + 1]) === "0,0", "count: a stone touching the house is in it; one clear of it isn't");
  const dead = lie([[0, 0, 0], [1, 0, 50]]);
  dead.sheet.live[0] = 0;
  check(curlCount(dead.sheet, dead.owner).points.join() === "0,1", "count: a stone out of play is not there");
}

/* ------------------------------ 3. The opening stone ------------------------------ */
const opener = curlOpener();
/** Plays an opener: what each seat sends, by the tick since the try began. */
function open(at: (tick: number, seat: number, s: CurlOpener) => ArcadeInputEvent | null, seed = 3): CurlOpener {
  let s = opener.init(seed);
  while (opener.first(s) === null && s.tick < opener.maxTicks + 10) s = opener.step(s, [0, 1].map((seat) => at(s.tick - s.since, seat, s)));
  return s;
}
{
  const near = open((t, seat) => (t === 60 ? throwAt(seat ? 60 : -14) : null));
  check(near.winner === (near.last![0]! < near.last![1]! ? 0 : 1) && near.retakes === 0, `opener: the nearer stone wins (${near.last!.map((d) => Math.round(d / CU)).join(" and ")} cm)`);
  check(near.first === 1 - near.winner!, "opener: with no choice made the winner throws second");
  const pick = (a: number, who: (w: number) => number) => open((t, seat, s) => (t === 60 ? throwAt(seat ? 60 : -14) : s.winner !== null && seat === who(s.winner) ? ev(CURL_CHAMP_INPUT_ORDER, a) : null));
  const chose = pick(0, (w) => w);
  check(chose.first === chose.winner && pick(1, (w) => w).first === 1 - chose.winner!, "opener: the winner may throw first or second");
  check(pick(0, (w) => 1 - w).first === 1 - chose.winner!, "opener: the loser can't choose");
  const idle = open((t, seat) => (seat === 1 && t === 60 ? throwAt(0, 200) : null));
  check(idle.winner === 1 && idle.last![0] === -1 && idle.last![1]! >= 0, "opener: a stone never thrown loses to one in play");
  const wide = open((t, seat) => (t === 60 ? (seat ? throwAt(20) : throwAt(200, 1000, 0, 100)) : null));
  check(wide.last![0] === -1 && wide.winner === 1, "opener: a stone out of play loses");
  const both = open(() => null);
  check(both.retakes === T.openerRetakes && both.last!.join() === "-1,-1" && both.winner !== null, "opener: neither thrown, twice: a toss");
  const tosses = Array.from({ length: 40 }, (_, seed) => open(() => null, seed + 1).winner!);
  check(tosses.includes(0) && tosses.includes(1) && same(tosses.slice(0, 5), [1, 2, 3, 4, 5].map((seed) => open(() => null, seed).winner)), "opener: the toss is the seed's, and falls both ways");
  const tie = open((t, seat, s) => (t === 60 ? throwAt(s.retakes && seat ? 50 : 0) : null));
  check(tie.retakes === 1 && tie.winner !== null, "opener: exactly level is thrown again");
  const alone = open((t, seat) => (t === 60 && seat === 0 ? throwAt(0) : t === 90 && seat === 1 ? throwAt(30) : null));
  const other = open((t, seat) => (t === 60 && seat === 0 ? throwAt(0) : t === 90 && seat === 1 ? throwAt(-120, 900) : null));
  check(alone.last![0] === other.last![0], "opener: neither stone touches the other's");
  check([near, idle, both].every((s) => s.tick <= opener.maxTicks), "opener: never past its longest time");
}

/* ------------------------------ 4. Turns ------------------------------ */
function at(turn: number, over: Partial<CurlTable> = {}, setup = FIELD_SETUP, g = game): CurlChampLiveState {
  const s = g.init(7, setup);
  return { ...s, tick: 100, openedAt: 100, play: { ...s.play, turn, table: { ...s.play.table, ...over } } };
}
/** One input, then on until the turn is over. */
function play(s: CurlChampLiveState, seat: number, e: ArcadeInputEvent | null, g = game): CurlChampLiveState {
  const { turns } = s.play;
  s = g.step(s, [0, 1].map((i) => (i === seat ? e : null)));
  while (!g.isOver(s) && (s.play.turns === turns || s.play.table.clearAt)) s = g.step(s, [null, null]);
  return s;
}
for (const seat of [0, 1]) {
  const s = at(seat);
  const done = play(s, seat, throwAt(0));
  const { table } = done.play;
  check(done.play.turn === 1 - seat && table.owner.join() === String(seat) && table.left[seat] === T.stones - 1 && table.left[1 - seat] === T.stones && table.call!.what === "thrown", `seat ${seat}: one stone, then the other player's turn`);
  check(same(game.step(s, [0, 1].map((i) => (i === seat ? null : throwAt(0)))).play.table.sheet.phase, CURL_AIM), `seat ${seat}: the other player's throw isn't heard`);
  const late = play(s, seat, null);
  check(late.play.turn === 1 - seat && late.play.table.call!.what === "timeout" && late.play.table.owner.length === 0 && late.play.table.left[seat] === T.stones - 1, `seat ${seat}: a missed clock loses the stone and passes the turn`);
  check(late.play.tick === T.shotSeconds * 60 + T.graceTicks, `seat ${seat}: and it takes exactly the shot clock`);
}
{
  let s = game.step(at(0), [ev(CURL_INPUT_PUSH, 60, 0), null]);
  while (s.play.turn === 0) s = game.step(s, [null, null]);
  check((s.play.table.sheet.out ?? 0) === 0 && (s.play.table.sheet.swing ?? 0) === 0, "clock: a push cut short puts the stone back");
  const last = at(0);
  last.play.tick = T.shotSeconds * 60 + T.graceTicks - 1;
  check(play(last, 0, throwAt(0)).play.table.call!.what === "thrown", "clock: a stone let go on the very last tick runs");

  const run = (taps: (n: number) => (ArcadeInputEvent | null)[]) => {
    let m = game.step(at(0), [throwAt(0, 250), null]);
    for (let n = 0; m.play.turn === 0; n++) m = game.step(m, m.play.table.sheet.phase === CURL_TRAVEL && n % 8 === 0 ? taps(n) : [null, null]);
    return m.play.table.sheet;
  };
  const plain = run(() => [null, null]);
  const brushed = run(() => [ev(CURL_INPUT_TAP, 1), null]);
  check(brushed.y[0]! < plain.y[0]! - cm(30), `brushing: the thrower's carries the stone on (${Math.round((plain.y[0]! - brushed.y[0]!) / CU)} cm)`);
  check(same(run(() => [null, ev(CURL_INPUT_TAP, 1)]).y, plain.y), "brushing: the other player's does nothing");
  const twice = run((n) => [n % 16 ? throwAt(50, 900) : null, throwAt(50, 900)]);
  check(twice.x.length === 1 && same(twice.y, plain.y), "turn: no second stone while one runs");
  // The lightest delivery clears the hog line on open ice: only a stone in its way can stop it short.
  const lightest = play(at(0), 0, throwAt(0, 1)).play.table.sheet;
  const guard = [lightest.x[0]! / CU, HOG_FAR] as const;
  const short = play(at(0, lie([[1, ...guard]])), 0, throwAt(0, 1)).play.table.sheet;
  check(lightest.live[0] === 1 && short.y[1]! > cm(HOG_FAR) && short.live[1] === 0, "hog line: a stone that stops short of it is taken off");
  const spot = play(at(1), 1, throwAt(0)).play.table.sheet;
  const hit = play(at(1, lie([[0, spot.x[0]! / CU, spot.y[0]! / CU]])), 1, throwAt(0, DRAW + 60)).play.table;
  check(hit.owner.join() === "0,1" && Math.hypot(hit.sheet.x[0]! - spot.x[0]!, hit.sheet.y[0]! - spot.y[0]!) > cm(20), "takeout: a stone in the way is knocked on");
}

/* ------------------------------ 5. The end ------------------------------ */
{
  // One end of five on its own, and below two of three as they are dealt.
  const game = curlChampLiveWith({ ...T, ends: 1, stones: 5 });
  const lastOne = (stones: Parameters<typeof lie>[0], setup = FIELD_SETUP, over: Partial<CurlTable> = {}, g = game) => play(at(1, { ...lie(stones), left: [0, 1], began: 0, ...over }, setup, g), 1, null, g);
  const two = lastOne([[0, 10, 0], [0, 40, 0], [1, 0, 90]]);
  check(game.isOver(two) && game.standing(two).points.join() === "2,0" && game.standing(two).winner === 0, "end: after the last stone it is counted");
  check(game.score({ ...game.standing(two), left: [] } as never, 0) === 2 * T.stoneScore && game.score({ points: [5, 0], winner: 0, left: [] } as never, 0) === 200, "score: 40 a counting stone, all five 200");
  const empty = lastOne([[0, 0, 400]]);
  const level = lastOne([[0, 30, 0], [1, 0, 30]]);
  check([empty, level].every((s) => !game.isOver(s) && game.standing(s).winner === null && s.play.table.call!.what === "extra"), "end: an empty house and an exact tie score nothing, and a level match is thrown off");
  const decider = { level: "normal", decider: true } as const;
  check(same(lastOne([], decider), { ...lastOne([]), play: { ...lastOne([]).play, table: { ...lastOne([]).play.table, decider: true } } }), "level: a room's last round is thrown off like any other");
  const more = lastOne([]);
  const t = more.play.table;
  check(!game.isOver(more) && t.owner.length === 0 && t.left.join() === "1,1" && t.call!.what === "extra" && more.play.turn === 1, "level: the ice is cleared, one more stone each, the other player first");
  const won = play(play(more, 1, null), 0, throwAt(0));
  check(game.isOver(won) && game.standing(won).winner === 0 && game.standing(won).points.join() === "1,0", "level: the only extra stone in play wins");
  // Nearest wins wherever it stops, and the two never meet: the first is lifted before the second is thrown.
  const off = (a: ArcadeInputEvent | null, b: ArcadeInputEvent | null) => play(play(more, 1, a), 0, b);
  const first = play(more, 1, throwAt(0));
  check(first.play.turn === 0 && first.play.table.mark?.seat === 1 && first.play.table.sheet.x.length === 0 && first.play.table.clearAt === 0, "level: the first extra stone is lifted before the other player's turn");
  const spot = off(null, throwAt(-70)).play.table.sheet;
  const after = off(throwAt(0), throwAt(0));
  check(after.play.table.call!.what === "extra" && after.play.table.extras === 2 && after.play.turn === 0 && !game.isOver(after), "level: the same stone twice is level again, and thrown off once more");
  const far = [-70, 0].map((bx) => off(null, throwAt(bx)).play.table.sheet).map((s) => curlDist(s.x[0]!, s.y[0]!));
  const nearer = off(throwAt(0), throwAt(-70));
  const further = off(throwAt(-70), throwAt(0));
  check(far[0]! < far[1]! && game.standing(nearer).winner === 0 && game.standing(further).winner === 1 && game.isOver(nearer) && game.isOver(further), "level: the nearer stone wins, thrown first or second");
  check(same(nearer.play.table.sheet.y, spot.y) && same(nearer.play.table.sheet.x, spot.x), "level: the second stone runs on clear ice, whatever the first did");
  const wide = [off(throwAt(0, 200), throwAt(0, 120)), off(throwAt(0, 120), throwAt(0, 200))];
  check(wide.every((s) => curlCount(s.play.table.sheet, s.play.table.owner).points.join() === "0,0") && game.standing(wide[0]!).winner === 1 && game.standing(wide[1]!).winner === 0, "level: two short of the house, the nearer still wins");
  let idle = at(0);
  while (!game.isOver(idle)) idle = game.step(idle, [null, null]);
  check(idle.play.table.extras === T.extras && game.standing(idle).winner === null && idle.play.tick < game.runTicks, `level: after ${T.extras} more with nothing in play it is a draw`);
  const pair = curlChampLiveGame;
  check(T.ends === 2 && T.stones === 3, "ends: two, of three stones each");
  const half = lastOne([[0, 10, 0]], FIELD_SETUP, {}, pair);
  check(!pair.isOver(half) && half.play.turn === 1 && half.play.table.left.join() === "3,3" && pair.standing(half).points.join() === "1,0", "ends: with two, the ice is cleared, the points kept and the other player throws first");
  const full = playCurlChamp(4, [CURL_SKILLS.club, CURL_SKILLS.club], "normal", false, pair);
  check(full.state.play.table.ends === 1 + full.state.play.table.extras && full.throws.length === 12 + 2 * full.state.play.table.extras && full.state.play.tick <= pair.runTicks, "ends: two of three stones play to the finish");
  const orders = [1, 2, 3, 4, 5, 6].map((seed) => playCurlChamp(seed, [CURL_SKILLS.club, CURL_SKILLS.club], "normal", false, pair)).map((m) => ({ seats: m.throws.map((x) => x.seat), extras: m.state.play.table.extras }));
  check(orders.every(({ seats: o, extras }) => o.length === 12 + 2 * extras && o.slice(0, 12).every((seat, i) => seat === (i < 6 ? o[0]! ^ (i & 1) : 1 ^ o[0]! ^ (i & 1))) && o[5] === 1 - o[11]!), "ends: stones alternate, the other player starts the second, and each has the last stone once");

  // The finished end stays up, its points already counted, and nobody can throw on it.
  let up = pair.step(at(1, { ...lie([[0, 10, 0]]), left: [0, 1], began: 0 }, FIELD_SETUP, pair), [null, null]);
  while (!up.play.table.clearAt) up = pair.step(up, [null, null]);
  const shown = up.play.tick;
  check(pair.standing(up).points.join() === "1,0" && up.play.table.owner.length === 1 && up.play.table.call!.what === "end", "count: a finished end is counted at once and stays on the ice");
  while (up.play.table.clearAt) up = pair.step(up, [throwAt(0), throwAt(0)]);
  const { play: fresh } = up;
  check(fresh.tick - shown === T.countSeconds * 60 && fresh.table.owner.length === 0 && fresh.table.sheet.x.length === 0 && fresh.table.left.join() === "3,3", `count: it is up for ${T.countSeconds} s, a throw in that time isn't heard, and then the ice is clear`);
  check(fresh.turn === 1 && !fresh.moving && fresh.since === fresh.tick, "count: the next player's shot clock starts when the ice is clear");
  const second = pair.step(up, [null, throwAt(0)]);
  check(second.play.table.sheet.phase !== CURL_AIM, "count: and they can throw at once");

  const both = lastOne([[1, 10, 0]], FIELD_SETUP, { ends: 1, banked: [1, 0] }, pair);
  check(!pair.isOver(both) && pair.standing(both).points.join() === "1,1" && pair.standing(both).winner === null, "ends: the points add up over the two, and level isn't the end");
  const thrownOff = lastOne([[1, 10, 0]], FIELD_SETUP, { ends: 1, banked: [1, 0] }, pair);
  check(!pair.isOver(thrownOff) && thrownOff.play.table.call!.what === "extra" && thrownOff.play.table.left.join() === "1,1" && thrownOff.play.turn === 1, "ends: a match level after two is thrown off, one more stone each");
  const score = (n: number) => pair.score({ points: [n, 1], winner: 0, left: [] } as never, 0);
  check([1, 2, 3, 4, 5, 6].map(score).join() === "40,80,120,160,200,200", "score: 40 a counting stone over both ends, 200 at most");
  let slow = pair.init(7, decider);
  while (!pair.isOver(slow)) slow = pair.step(slow, [null, null]);
  check(slow.play.table.extras === T.extras && slow.tick < pair.runTicks, "ends: the longest match ends itself inside the match's longest time");
}

/* ------------------------------ 6. Whole matches ------------------------------ */
{
  let first = 0;
  let decided = 0;
  let last = 0;
  let sound = true;
  let one = true;
  const single = curlChampLiveWith({ ...T, ends: 1, stones: 5 });
  for (let seed = 1; seed <= 60; seed++) {
    const level = LEVELS[seed % 4]!;
    const skill = [CURL_SKILLS.casual, CURL_SKILLS.club, CURL_SKILLS.expert][seed % 3]!;
    const m = playCurlChamp(seed, [skill, skill], level, seed % 5 === 0);
    const { points, winner } = game.standing(m.state);
    sound &&= m.state.tick <= game.runTicks && points[0]! + points[1]! <= T.stones * T.ends + 1 && game.sums(m.state).every((n) => Number.isInteger(n) && Math.abs(n) <= 0xffffffff);
    if (seed <= 30) {
      const alone = playCurlChamp(seed, [skill, skill], level, seed % 5 === 0, single).state;
      const p = single.standing(alone).points;
      one &&= alone.tick <= single.runTicks && (p[0] === 0 || p[1] === 0) && Math.max(...p) <= 5 && single.sums(alone).every((n) => Number.isInteger(n) && Math.abs(n) <= 0xffffffff);
    }
    if (winner !== null) decided++;
    if (winner === 0) first++;
    if (winner !== null && winner !== m.state.opener.first) last++;
    if (seed <= 4) {
      const byTick = m.logs.map((log) => new Map(log.map((e) => [e.t, e])));
      let s = game.init(seed, { level, decider: seed % 5 === 0 });
      while (!game.isOver(s)) s = game.step(s, byTick.map((x) => x.get(s.tick + 1) ?? null));
      check(same(s, m.state), `match: seed ${seed} played again from its two logs is the same match`);
    }
  }
  check(sound, "match: every one ends in time, with whole numbers and no more points than stones");
  check(one, "match: one end of five on its own ends in time, with whole numbers and one side scoring at most five");
  check(first > decided * 0.3 && first < decided * 0.7, `match: neither seat has an edge (seat 1 won ${first} of ${decided})`);
  check.note(`the player with the first end's last stone won ${last} of ${decided}`);
}

/* ------------------------------ 7. The server and two phones ------------------------------ */
{
  const bot = (seat: 0 | 1, seed: number) => new CurlSimBot(seat, seed, CURL_SKILLS.club);
  await proveFieldGame(check, { game, bot });

  const link = (ms: number, jitter: number): Link => ({ ms, jitter, stallEvery: 150, stallMs: 300 });
  const far: [Link, Link] = [link(120, 40), link(75, 20)];
  const hurry = [new CurlSimBot(0, 41, CURL_SKILLS.club, T, true), new CurlSimBot(1, 1041, CURL_SKILLS.club, T, true)] as const;
  const last = await playSim({ game, bots: hurry, seed: 41, links: far });
  proveMatch(check, "stones at the last second", game, FIELD_SETUP, last);
  check(hurry.every((b) => b.sent === T.stones * T.ends) && last.phones[0].settled!.play.table.owner.length === 2 * T.stones, `last second: every stone the phones let go was thrown (${hurry.map((b) => b.sent).join()})`);

  const eyes = [bot(0, 42), bot(1, 1042)] as const;
  proveMatch(check, "drawn on a slow line", game, FIELD_SETUP, await playSim({ game, bots: eyes, seed: 42, links: far }));
  check(eyes.every((b) => b.backwards === 0), "drawn: the picture never goes backwards");
  check.note(`the furthest a stone moved between two frames on 240 ms: ${eyes.map((b) => `${b.worst.drawn.toFixed(0)} cm (${b.worst.plain.toFixed(0)} cm drawn plainly)`).join(", ")}`);
  // A stone's own top speed is 19.5 cm a tick, and a frame is up to two ticks.
  check(eyes.every((b) => b.worst.drawn <= 50), `drawn: no stone jumps (${eyes.map((b) => b.worst.drawn.toFixed(0)).join()} cm)`);

  // A phone that throws and brushes when it isn't its turn.
  const greedy = await playSim({
    game, bots: [bot(0, 43), bot(1, 1043)], seed: 43, links: far,
    tamper: (seat, msg) => (seat === 1 && msg.m === "in" ? { ...msg, ev: msg.ev.flatMap((e) => [e, [e[0] + 700, CURL_INPUT_TAP, 1, 0, 0, 0] as typeof e, [e[0] + 705, CURL_INPUT_THROW, 0, 0, 1800, 0] as typeof e]) } : msg),
  });
  proveMatch(check, "stones out of turn", game, FIELD_SETUP, greedy);
  const { logs } = decodeFieldRecord(greedy.row.done!.record!, game.seats);
  const byTick = logs.map((log) => new Map(log.map((e) => [e.t, e])));
  let s = game.init(43, FIELD_SETUP);
  let stolen = 0;
  while (!game.isOver(s)) {
    const next = game.step(s, byTick.map((m) => m.get(s.tick + 1) ?? null));
    if (next.play.table.owner.length > s.play.table.owner.length && next.play.table.owner.at(-1) !== s.play.turn) stolen++;
    s = next;
  }
  check(stolen === 0 && s.play.table.owner.filter((o) => o === 1).length <= T.stones, "out of turn: only the player whose turn it is ever throws");
}

check.report();
