/**
 * live-cueball-check (docs/live/games/cue-ball.md): Cue Ball live, one table and two players.
 *
 *  1. The table is Cue Ball's: the same shot from the same table leaves every ball exactly where solo Cue Ball leaves it, and
 *     a seat's points are what solo's own scoring gives for the same balls, positions and fouls.
 *  2. The rack and the lag.
 *  3. The break: opened, not opened, missed, the white or the black down.
 *  4. Turns: who is heard, a pot, a miss, every foul, the white in hand, the shot clock, the black won and lost.
 *  5. Time: the last shot rolls out, a draw, a decider, and never more than three minutes with the lag.
 *  6. Whole matches by scripted players: the same twice, whole numbers only, never past the longest, no seat ahead.
 *  7. Through the server and two phones on lines from 10 to 240 ms: one record, replayed from the seed; a shot at the last
 *     second counts; the other player's shot is drawn without a jump; drops, a restart and a tampering phone.
 *
 *   bun scripts/live-cueball-check.ts
 */
import { fp, type ArcadeInputEvent } from "../src/lib/arcade/engine";
import {
  POOL_BALL_R_V7_UNITS as R, POOL_BAULK_Y, POOL_BLACK, POOL_CL, POOL_CUE, POOL_INPUT_SHOT, POOL_POCKETS, POOL_REV_CUE, POOL_SPIN2_CENTRE, POOL_V8_TRIAL, poolGameFor, poolScore, poolShot2, type PoolBall,
} from "../src/lib/arcade/pool";
import { LEVELS } from "../src/lib/levels/levels";
import { FIELD_SETUP } from "../src/lib/live/field/game";
import {
  CUE_BALL_INPUT_PLACE, cueBallLiveGame, cueBallLiveWith, cueBallMayPlace, cueBallPoints, cueBallRack, HAND_ANY, HAND_BAULK, HAND_NONE, type CueBallCall, type CueBallLiveState, type CueBallTable,
} from "../src/lib/live/games/cueball/game";
import { CUE_BALL_INPUT_LAG, cueBallLag, type LagState } from "../src/lib/live/games/cueball/lag";
import { CUE_BALL_LIVE_TUNING as T } from "../src/lib/live/games/cueball/tuning";
import { cueBallPoolState } from "../src/lib/live/games/cueball/view";
import { decodeFieldRecord } from "../src/lib/live/field/record";
import { CUE_SKILLS, CueBallSimBot, playCueBall } from "./live-cueball-bots";
import { checker, proveFieldGame, proveMatch, same } from "./live-field-prove";
import { playSim, type Link } from "./live-field-sim";

const check = checker("live-cueball-check");
const game = cueBallLiveGame;
const ev = (k: number, a: number, b = 0, c = 0, d = 0): ArcadeInputEvent => ({ t: 0, k, a, b, c, d });
const shoot = (dx: number, dy: number, power: number, spin = POOL_SPIN2_CENTRE): ArcadeInputEvent => ev(POOL_INPUT_SHOT, dx, dy, power, spin);
const ball = (id: number, x: number, y: number, down = 0): PoolBall => ({ id, x: fp(x), y: fp(y), vx: 0, vy: 0, down });

/** A match past the lag and the break, with these balls up (the rest down) and this seat at the table. */
function at(up: readonly PoolBall[], turn: number, over: Partial<CueBallTable> = {}, setup = FIELD_SETUP): CueBallLiveState {
  const s = game.init(7, setup);
  const balls = Array.from({ length: 16 }, (_, id) => up.find((b) => b.id === id) ?? ball(id, 0, 0, 1));
  return { ...s, tick: 100, openedAt: 100, play: { ...s.play, turn, table: { ...s.play.table, balls, breaking: false, hand: HAND_NONE, ...over } } };
}
/** One input from a seat, then on until the turn is over (or the match is). */
function play(s: CueBallLiveState, seat: number, e: ArcadeInputEvent | null, g = game): CueBallLiveState {
  const turns = s.play.turns;
  s = g.step(s, [0, 1].map((i) => (i === seat ? e : null)));
  while (!g.isOver(s) && s.play.turns === turns) s = g.step(s, [null, null]);
  return s;
}
const up = (s: CueBallLiveState, id: number): PoolBall | undefined => s.play.table.balls.find((b) => b.id === id && !b.down);
/** Left for a straight pot into the top left corner: a ball there, and the white behind it on the pocket's line. */
const corner = POOL_POCKETS[0]!;
const straight = (id: number, out = 60, back = 60): PoolBall[] => {
  const p = [corner.x / 256, corner.y / 256] as const;
  const u = Math.SQRT1_2;
  return [ball(id, p[0] + out * u, p[1] + out * u), ball(POOL_CUE, p[0] + (out + back) * u, p[1] + (out + back) * u)];
};
const potIt = shoot(-1000, -1000, 260);

/* ------------------------------ 1. Solo's table ------------------------------ */
{
  const solo = poolGameFor(POOL_REV_CUE);
  let shots = 0;
  let exact = true;
  for (let seed = 1; seed <= 24; seed++) {
    let a = solo.init(seed);
    const angle = (seed * 137.5 * Math.PI) / 180;
    const { c, d } = poolShot2(250 + seed * 30, ((seed * 37) % 141) - 70, ((seed * 53) % 141) - 70);
    const e = shoot(Math.round(Math.cos(angle) * 4000), Math.round(Math.sin(angle) * 4000), c, d);
    const seat = seed % 2;
    let b = at(a.balls, 0);
    if (seat) b = { ...b, play: { ...b.play, turn: 1 } };
    a = solo.step(a, e);
    b = game.step(b, seat ? [null, e] : [e, null]);
    while (a.phase === 1 && b.play.table.shot) {
      a = solo.step(a, null);
      b = game.step(b, [null, null]);
      const live = b.play.table.balls;
      // A white or black put back after the shot is the live game's own business.
      if (b.play.table.shot) exact &&= a.balls.every((p) => same([p.x, p.y, p.vx, p.vy, p.down], [live[p.id]!.x, live[p.id]!.y, live[p.id]!.vx, live[p.id]!.vy, live[p.id]!.down]));
    }
    shots++;
    exact &&= (a.phase !== 1) === (b.play.table.shot === null);
  }
  check(exact, `table: ${shots} shots leave every ball where solo Cue Ball does, on every tick`);
}
{
  let agreed = true;
  for (const level of LEVELS)
    for (let n = 0; n < 200; n++) {
      const downs = [n % 8, (n * 3) % 8];
      const balls = Array.from({ length: 16 }, (_, id) => ball(id, 100 + id * 5, 300, (id >= 1 && id <= downs[0]!) || (id >= 9 && id < 9 + downs[1]!) ? 1 : 0));
      const table = { ...at([], 0).play.table, level, need: POOL_V8_TRIAL[level].need, balls, seats: [0, 1].map((i) => ({ positions: (n + i) % 7, fouls: (n * (i + 2)) % 5, acted: n % 9 > 0 })) };
      for (const seat of [0, 1]) agreed &&= cueBallPoints(table, seat) === poolScore({ ...cueBallPoolState(table, seat, 0), acted: table.seats[seat]!.acted ? 1 : 0 });
      const won: CueBallTable = { ...table, blackTo: 1, call: { seat: 1, what: "black-won", tick: 0 }, balls: balls.map((b) => (b.id === POOL_BLACK ? { ...b, down: 1 } : b)) };
      agreed &&= cueBallPoints(won, 1) === poolScore({ ...cueBallPoolState(won, 1, 0), acted: won.seats[1]!.acted ? 1 : 0 });
    }
  check(agreed, "score: with solo's own count of balls a seat's points are solo Cue Ball's for the same balls, positions and fouls, at every level");
  const needs = LEVELS.map((level) => game.init(1, { level, decider: false }).play.table.need);
  const four = at([5, 6, 7].map((id) => ball(id, 100 + id * 20, 300)), 0, { seats: [0, 1].map(() => ({ positions: 0, fouls: 0, acted: true })) }).play.table;
  check(needs.every((n) => n === T.balls) && cueBallPoints(four, 0) === 140, `score: here ${T.balls} of your seven are all the balls' points, at every level`);
}

/* ------------------------------ 2. The rack and the lag ------------------------------ */
{
  let ok = true;
  const seen = new Set<string>();
  for (let seed = 1; seed <= 400; seed++) {
    const rack = cueBallRack(seed * 7919, seed % 3);
    seen.add(JSON.stringify(rack));
    ok &&= rack.length === 16 && rack.every((b, i) => b.id === i && Number.isInteger(b.x) && Number.isInteger(b.y));
    const balls = rack.slice(1);
    ok &&= balls.every((a, i) => balls.slice(i + 1).every((b) => Math.hypot(a.x - b.x, a.y - b.y) >= 2 * R));
    const back = [...[...balls].sort((a, b) => a.y - b.y).slice(0, 5)].sort((a, b) => a.x - b.x);
    ok &&= back[0]!.id > 8 !== back[4]!.id > 8 && back.every((b) => b.id !== POOL_BLACK);
    const mid = balls.find((b) => b.id === POOL_BLACK)!;
    ok &&= balls.filter((b) => Math.hypot(b.x - mid.x, b.y - mid.y) < 2 * R + 400).length === 7;
  }
  check(ok, "rack: sixteen balls, none touching, the black in the middle, a spot and a stripe in the back corners");
  check(seen.size === 400, "rack: every seed's is its own");
}
const lag = cueBallLag(T);
/** A lag with each seat's pull (0: never played), and a second pair for the retake. */
function lagged(seed: number, pulls: readonly (readonly [number, number])[]): { end: LagState; ticks: number } {
  let s = lag.init(seed);
  while (s.first === null) {
    const now = pulls[s.retakes] ?? [0, 0];
    const due = s.tick + 1 === s.since + 60;
    s = lag.step(s, now.map((p) => (due && p ? ev(CUE_BALL_INPUT_LAG, p) : null)));
  }
  return { end: s, ticks: s.tick };
}
{
  let near = true;
  let spread = new Set<number>();
  for (let seed = 1; seed <= 60; seed++) {
    const { end } = lagged(seed, [[560, 640], [600, 660]]);
    near &&= end.last!.every((d) => d >= -1) && (end.last![0] === end.last![1] || end.first === ((end.last![0]! >= 0 && end.last![0]! < end.last![1]!) || end.last![1]! < 0 ? 0 : 1));
    spread.add(lag.init(seed).line);
  }
  check(near, "lag: the white nearest the near cushion wins");
  check(spread.size > 25, `lag: the start line moves with the seed (${spread.size} places in 60)`);
  check(lagged(3, [[0, 600]]).end.first === 1 && lagged(3, [[600, 0]]).end.first === 0, "lag: a player who never plays theirs loses it");
  check(lagged(3, [[60, 600]]).end.first === 1 && lagged(3, [[60, 600]]).end.last![0] === -1, "lag: one that never reaches the far cushion loses it");
  check(lagged(3, [[600, 600], [600, 0]]).end.first === 0 && lagged(3, [[600, 600], [600, 0]]).end.retakes === 1, "lag: level is retaken");
  const toss = Array.from({ length: 200 }, (_, i) => lagged(i, []).end.first!);
  const ones = toss.filter(Boolean).length;
  check(ones > 70 && ones < 130, `lag: nobody plays twice and the seed tosses for it, either way as often (${ones} of 200)`);
  check(Math.max(...[1, 2, 3].map((n) => lagged(n, []).ticks), lagged(5, [[1000, 1000], [1000, 1000]]).ticks) <= lag.maxTicks, "lag: never longer than it says");
}

/* ------------------------------ 3. The break ------------------------------ */
const breaking = (seed: number, turn = 0): CueBallLiveState => {
  const s = game.init(seed, FIELD_SETUP);
  return { ...s, tick: 100, openedAt: 100, play: { ...s.play, turn } };
};
const call = (s: CueBallLiveState): CueBallCall | undefined => s.play.table.call?.what;
{
  let opened = 0;
  let sound = true;
  for (let seed = 1; seed <= 40; seed++) {
    const s = play(breaking(seed), 0, shoot((seed % 9) - 4, -1000, 1000));
    const t = s.play.table;
    if (t.reracks === 0) opened++;
    const potted = t.balls.some((b) => b.down && b.id >= 1 && b.id <= 7);
    sound &&= !t.breaking && up(s, POOL_BLACK) !== undefined && up(s, POOL_CUE) !== undefined && t.blackTo === null && t.seats.every((x) => x.fouls === 0) && s.play.turn === (potted && call(s) === "pot" ? 0 : 1);
  }
  check(opened === 40 && sound, `break: a full one opens the pack (${opened} of 40), costs nothing, and only a pot of your own keeps the table`);
  const soft = play(breaking(1), 0, shoot(0, -1000, 150));
  check(call(soft) === "weak-break" && soft.play.turn === 1 && soft.play.table.breaking && soft.play.table.hand === HAND_BAULK && soft.play.table.reracks === 1, "break: one that opens nothing is racked again for the other player");
  check(!same(soft.play.table.balls, cueBallRack(7, 0)), "break: the new rack is a new one");
  const wide = play(breaking(1), 0, shoot(1000, 0, 100));
  check(call(wide) === "no-ball" && wide.play.turn === 1 && wide.play.table.breaking, "break: one that hits nothing, the same");
  let third = breaking(1);
  for (const seat of [0, 1, 0]) third = play(third, seat, shoot(0, -1000, 150));
  check(!third.play.table.breaking && third.play.table.reracks === T.reracks, "break: after two more racks the table is played as it lies");
  const slept = play(breaking(1), 0, null);
  check(call(slept) === "timeout" && slept.play.turn === 1 && slept.play.table.breaking, "break: a missed clock passes the break");
  const white = play(at([ball(POOL_CUE, corner.x / 256 + 60, corner.y / 256 + 60), ball(3, 200, 300), ball(10, 250, 300), ball(POOL_BLACK, 200, 500)], 0, { breaking: true, reracks: T.reracks }), 0, shoot(-1000, -1000, 260));
  check(call(white) === "scratch" && white.play.turn === 1 && white.play.table.hand === HAND_ANY && up(white, POOL_CUE)?.y === fp(POOL_BAULK_Y) && white.play.table.seats[0]!.fouls === 0, "break: the white down gives the other player the white in hand");
  const black = play(at([...straight(POOL_BLACK), ball(3, 200, 300), ball(10, 250, 300)], 0, { breaking: true, reracks: T.reracks }), 0, potIt);
  check(black.play.table.blackTo === null && up(black, POOL_BLACK) !== undefined, "break: the black goes back up, nobody has won or lost");
}

/* ------------------------------ 4. Turns ------------------------------ */
for (const seat of [0, 1]) {
  const who = `seat ${seat + 1}`;
  const mine = seat ? 9 : 1;
  const theirs = seat ? 1 : 9;
  // Four of the seven still up: only three down, one short of the black.
  const four = [0, 1, 2, 3].map((i) => ball(mine + i, 180 + i * 40, 620));
  const rest = [ball(mine + 1, 300, 600), ball(theirs + 1, 60, 640), ball(POOL_BLACK, 300, 200)];
  const s = play(at([...straight(mine), ...rest], seat), seat, potIt);
  check(call(s) === "pot" && s.play.turn === seat && !up(s, mine) && s.play.table.hand === HAND_NONE, `${who}: a pot keeps the table`);
  check(same(play(at([...straight(mine), ...rest], seat), 1 - seat, potIt).play.table.call?.what, "timeout"), `${who}: the other player's shot isn't heard`);
  const miss = play(at([...straight(mine), ...rest], seat), seat, shoot(-1000, -800, 260));
  check(call(miss) === "miss" && miss.play.turn === 1 - seat && miss.play.table.hand === HAND_NONE && miss.play.table.seats[seat]!.fouls === 0, `${who}: a miss passes it, the white where it lies`);
  const foul = (name: CueBallCall, from: CueBallLiveState, e: ArcadeInputEvent, points = 1) => {
    const f = play(from, seat, e);
    check(call(f) === name && f.play.turn === 1 - seat && f.play.table.hand === HAND_ANY && f.play.table.seats[seat]!.fouls === points && up(f, POOL_CUE) !== undefined && !game.isOver(f), `${who}: ${name} is a foul, and the white is in the other player's hand`);
  };
  foul("no-ball", at([...straight(mine), ...rest], seat), shoot(1000, 1000, 30));
  foul("wrong-ball", at([ball(theirs, 195, 300), ball(POOL_CUE, 195, 380), ...rest], seat), shoot(0, -1000, 200));
  foul("wrong-ball", at([ball(POOL_BLACK, 195, 300), ball(POOL_CUE, 195, 380), ...four, ball(theirs, 60, 600)], seat), shoot(0, -1000, 200));
  // Follow straight through a ball by the pocket sends the white in after it: no points off, as solo's scratch.
  foul("scratch", at([...straight(mine, 26, 60), ...rest], seat), shoot(-1000, -1000, 900, poolShot2(1, 0, 100).d), 0);
  // Mine first, onto theirs in the pocket's mouth.
  const [mouth] = straight(theirs, 22);
  const [behind, white] = straight(mine, 50, 60);
  foul("their-ball", at([mouth!, behind!, white!, ...rest], seat), shoot(-1000, -1000, 330));
  const slow = play(at([...straight(mine), ...rest], seat), seat, null);
  check(call(slow) === "timeout" && slow.play.turn === 1 - seat && slow.play.table.hand === HAND_NONE && slow.play.tick === T.shotSeconds * 60 + T.graceTicks && slow.play.table.seats[seat]!.fouls === 0, `${who}: a missed shot clock passes the turn and nothing else`);

  const last = [ball(theirs + 1, 60, 640)];
  const won = play(at([...straight(POOL_BLACK), ...last], seat), seat, potIt);
  check(game.isOver(won) && game.standing(won).winner === seat && call(won) === "black-won", `${who}: the black, once their four are down, wins`);
  const early = play(at([...straight(POOL_BLACK), ...four, ...last], seat), seat, potIt);
  check(game.isOver(early) && game.standing(early).winner === 1 - seat && call(early) === "black-lost", `${who}: the black too soon loses`);
  const both = play(at([...straight(POOL_BLACK, 26, 60), ...last], seat), seat, shoot(-1000, -1000, 900, poolShot2(1, 0, 100).d));
  check(game.standing(both).winner === 1 - seat, `${who}: the black with the white after it loses`);
  const open = play(at([...straight(POOL_BLACK), ...four.slice(1), ...last], seat), seat, potIt);
  check(game.standing(open).winner === seat && call(open) === "black-won", `${who}: with ${T.balls} down and three still up, the black is on`);

  const held = at([...straight(mine), ...rest], seat, { hand: HAND_ANY });
  const put = (st: CueBallLiveState, x: number, y: number, by = seat) => game.step(st, [0, 1].map((i) => (i === by ? ev(CUE_BALL_INPUT_PLACE, fp(x), fp(y)) : null))).play.table.balls[0]!;
  check(put(held, 200, 400).x === fp(200) && put(held, 200, 400).y === fp(400), `${who}: the white in hand goes where it is put`);
  const stays = (b: PoolBall) => b.x === held.play.table.balls[0]!.x;
  check(stays(put(held, 300, 605)) && stays(put(held, POOL_CL + 2, 400)) && stays(put(held, 200, 400, 1 - seat)) && stays(put({ ...held, play: { ...held.play, table: { ...held.play.table, hand: HAND_NONE } } }, 200, 400)), `${who}: not onto a ball or a cushion, not by the other player, not when it isn't in hand`);
  const after = play(held, seat, potIt);
  check(after.play.table.hand === HAND_NONE, `${who}: once it is played it is no longer in hand`);
}
check(!cueBallMayPlace(cueBallRack(1, 0), HAND_BAULK, fp(195), fp(POOL_BAULK_Y - 3)) && cueBallMayPlace(cueBallRack(1, 0), HAND_BAULK, fp(150), fp(POOL_BAULK_Y + 20)), "break: the white stays behind the line");
{
  const s = at([...straight(1), ball(2, 300, 600), ball(9, 60, 640), ball(POOL_BLACK, 300, 200)], 0);
  const rolling = game.step(s, [potIt, null]);
  let twice = game.step(rolling, [shoot(1000, 1000, 1000), shoot(1000, 1000, 1000)]);
  let once = game.step(rolling, [null, null]);
  while (once.play.table.shot) [once, twice] = [game.step(once, [null, null]), game.step(twice, [null, null])];
  check(same(once, twice), "turn: nothing is heard while the balls roll");
}

/* ------------------------------ 5. Time ------------------------------ */
{
  const { until } = game.init(7, FIELD_SETUP).play.table;
  const early = until - T.extraSeconds * 60;
  const late = (over: Partial<CueBallTable> = {}, setup = FIELD_SETUP) => at([...straight(1), ball(2, 300, 600), ball(9, 60, 640), ball(10, 60, 600), ball(POOL_BLACK, 300, 200)], 0, { tick: until - 2, ...over }, setup);
  const rolled = play(late(), 0, potIt);
  const end = game.step(rolled, [null, null]);
  check(call(rolled) === "pot" && !game.isOver(rolled) && game.isOver(end) && game.standing(end).winner === 0, "time: a shot played on the last tick rolls out and counts");
  let idle = late();
  while (!game.isOver(idle)) idle = game.step(idle, [null, null]);
  check(idle.play.table.tick === until && game.standing(idle).winner === null, "time: level is a draw");
  const decider = { level: "normal", decider: true } as const;
  let extra = late({ tick: early - 2 }, decider);
  for (let i = 0; i < 200; i++) extra = game.step(extra, [null, null]);
  check(!game.isOver(extra), "decider: level half a minute from the end plays on");
  while (!game.isOver(extra)) extra = game.step(extra, [null, null]);
  check(extra.play.table.tick === until && game.standing(extra).winner === null, "decider: still level at the end is a draw");
  const next = play(late({ decider: true, tick: early - 2 }, decider), 0, potIt);
  check(game.isOver(game.step(next, [null, null])) && game.standing(next).winner === 0, "decider: the next lead wins");
  const fouled = play({ ...late({ decider: true, tick: early + 60 }, decider) }, 0, shoot(1000, 1000, 30));
  check(game.isOver(game.step(fouled, [null, null])) && game.standing(fouled).winner !== 0, "decider: a foul can lose it");
  // The match's own clock counts the lag, however long it took.
  const ends = [0, 1, 2].map((lags) => {
    let s = game.init(5, FIELD_SETUP);
    while (!game.isOver(s)) {
      const due = !s.openedAt && s.tick + 1 === s.opener.since + (lags === 2 ? 480 : 60) && s.opener.retakes < lags;
      s = game.step(s, due ? [ev(CUE_BALL_INPUT_LAG, 600), ev(CUE_BALL_INPUT_LAG, lags === 2 ? 600 : 560)] : [null, null]);
    }
    return s.tick / 60;
  });
  check(ends.every((sec) => sec === T.seconds - T.rollSeconds), `time: nobody plays, and the match still ends on the same second however long the lag took (${ends.join(", ")} s)`);
  let longest = 0;
  for (let n = 0; n < 240; n++) {
    const angle = n % 2 ? (n * 137.5 * Math.PI) / 180 : -Math.PI / 2 + ((n % 9) - 4) / 200;
    const from = breaking(n + 1);
    const s = play(n % 2 ? { ...from, play: { ...from.play, table: { ...from.play.table, breaking: false } } } : from, 0, shoot(Math.round(Math.cos(angle) * 4000), Math.round(Math.sin(angle) * 4000), 1000));
    longest = Math.max(longest, s.tick - from.tick);
  }
  check(longest <= T.rollSeconds * 60, `time: the hardest shots stop within the ${T.rollSeconds} s kept for the last one (${(longest / 60).toFixed(1)} s)`);
}

/* ------------------------------ 6. Whole matches ------------------------------ */
{
  let first = 0;
  let decided = 0;
  let sound = true;
  let whole = true;
  for (let seed = 1; seed <= 48; seed++) {
    const level = LEVELS[seed % 4]!;
    const m = playCueBall(seed, seed % 2 ? [CUE_SKILLS.club, CUE_SKILLS.club] : [CUE_SKILLS.expert, CUE_SKILLS.expert], level, seed % 5 === 0);
    const { points, winner } = game.standing(m.state);
    sound &&= m.state.tick <= T.seconds * 60 && points.every((p) => Number.isInteger(p) && p >= 0 && p <= 200);
    whole &&= game.sums(m.state).every((n) => Number.isInteger(n) && Math.abs(n) <= 0xffffffff);
    if (winner !== null) decided++;
    if (winner === 0) first++;
    if (seed <= 4) {
      const byTick = m.logs.map((log) => new Map(log.map((e) => [e.t, e])));
      let s = game.init(seed, { level, decider: seed % 5 === 0 });
      while (!game.isOver(s)) s = game.step(s, byTick.map((x) => x.get(s.tick + 1) ?? null));
      check(same(s, m.state), `match: seed ${seed} played again from its two logs is the same match`);
    }
  }
  check(sound && whole, `match: every one is over within ${T.seconds} s, with whole numbers and 0 to 200 points a seat`);
  check(first > decided * 0.25 && first < decided * 0.75, `match: neither seat has an edge (seat 1 won ${first} of ${decided})`);
  const short = cueBallLiveWith({ ...T, seconds: 60, shotSeconds: 5 });
  check(short.runTicks < game.runTicks && short.isOver(playCueBall(1, [CUE_SKILLS.casual, CUE_SKILLS.casual], "normal", false, short).state), "tuning: another match length and shot clock play to an end");
}

/* ------------------------------ 7. The server and two phones ------------------------------ */
{
  const bot = (seat: 0 | 1, seed: number) => new CueBallSimBot(seat, seed, CUE_SKILLS.expert);
  await proveFieldGame(check, { game, bot });

  const link = (ms: number, jitter: number): Link => ({ ms, jitter, stallEvery: 150, stallMs: 300 });
  const far: [Link, Link] = [link(120, 40), link(75, 20)];

  // Every shot left to the clock's last second, on the slowest line: the server still plays each one.
  const hurry = [new CueBallSimBot(0, 41, CUE_SKILLS.club, T, true), new CueBallSimBot(1, 1041, CUE_SKILLS.club, T, true)] as const;
  const last = await playSim({ game, bots: hurry, seed: 41, links: far });
  proveMatch(check, "shots at the last second", game, FIELD_SETUP, last);
  const played = decodeFieldRecord(last.row.done!.record!, game.seats).logs.map((log) => log.filter((e) => e.k === POOL_INPUT_SHOT).length);
  check(hurry.every((b, seat) => b.sent > 4 && b.sent - played[seat]! <= 1), `last second: a shot the phone let go was played (sent ${hurry.map((b) => b.sent).join()}, played ${played.join()})`);

  // The picture: their shot runs as smoothly as one's own, and never backwards.
  const eyes = [bot(0, 42), bot(1, 1042)] as const;
  proveMatch(check, "drawn on a slow line", game, FIELD_SETUP, await playSim({ game, bots: eyes, seed: 42, links: far }));
  check(eyes.every((b) => b.backwards === 0), "drawn: the picture never goes backwards");
  check.note(`the furthest a ball moved between two frames on 240 ms: ${eyes.map((b) => `${b.worst.drawn.toFixed(0)} px (${b.worst.plain.toFixed(0)} px drawn plainly)`).join(", ")}`);
  check(eyes.every((b) => b.worst.drawn <= 2.5 * (T.lagMaxV * T.breakPct) / 100), `drawn: no ball jumps further than its own speed (${eyes.map((b) => b.worst.drawn.toFixed(0)).join()})`);

  // A phone that plays when it isn't its turn: every tick it can, a full shot. None of them counts.
  const greedy = await playSim({
    game, bots: [bot(0, 43), bot(1, 1043)], seed: 43, links: far,
    tamper: (seat, msg) => (seat === 1 && msg.m === "in" ? { ...msg, ev: msg.ev.flatMap((e) => [e, [e[0] + 200, POOL_INPUT_SHOT, 1000, 1000, 1000, POOL_SPIN2_CENTRE] as typeof e]) } : msg),
  });
  proveMatch(check, "shots out of turn", game, FIELD_SETUP, greedy);
  const { logs } = decodeFieldRecord(greedy.row.done!.record!, game.seats);
  let s = game.init(43, FIELD_SETUP);
  const byTick = logs.map((log) => new Map(log.map((e) => [e.t, e])));
  let stolen = 0;
  while (!game.isOver(s)) {
    const inputs = byTick.map((m) => m.get(s.tick + 1) ?? null);
    const next = game.step(s, inputs);
    const { shot } = next.play.table;
    if (shot && !s.play.table.shot && !inputs[s.play.turn]) stolen++;
    s = next;
  }
  check(stolen === 0, "out of turn: only the player at the table ever strikes the white");
}

check.report();
