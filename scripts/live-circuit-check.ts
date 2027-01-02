/**
 * live-circuit-check (docs/live/versus/circuit.md): Circuit Duel live's rules, then the live games' standard proof (live-field-prove.ts).
 *
 *  1. Every tick of whole matches, turned half way round with the seats swapped, is the same tick: no seat has an edge.
 *  2. Each rule on its own: taps and what can't be turned, terminals, loops and what they count, every way to burn out, the end.
 *  3. Played online over bad lines, both phones, the server and the app's replay agree.
 *
 *   bun scripts/live-circuit-check.ts
 */
import { CT_CROSS, CT_E, CT_N, CT_S, CT_W, ctRotate } from "../src/lib/arcade/circuitBase";
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import { FIELD_SETUP } from "../src/lib/live/field/game";
import {
  CIRCUIT_LIVE_TAP, circuitLiveGame as game, circuitLiveTurn, circuitLiveWith, CL_BROKEN, CL_CELLS, CL_CLASH, CL_COLS, CL_EDGE, CL_TRAPPED, CL_WIRE, clAhead, clCanTurn, clHome, clInside, clTurnCell, type CircuitLiveState, type ClSpark,
} from "../src/lib/live/games/circuit/game";
import { circuitSpec } from "../src/lib/live/games/circuit/spec";
import { CIRCUIT_LIVE_TUNING as T } from "../src/lib/live/games/circuit/tuning";
import { CircuitLiveBot, CircuitMind } from "./live-circuit-bot";
import { checker, proveFieldGame, proveMatch, same } from "./live-field-prove";
import { playSim } from "./live-field-sim";

type S = CircuitLiveState;
const check = checker("live-circuit-check");
const press = (t: number, a: number): ArcadeInputEvent => ({ t, k: CIRCUIT_LIVE_TAP, a, b: 0, c: 0, d: 0 });
const at = (c: number, r: number) => r * CL_COLS + c;

/* 1. */
{
  let turned = true;
  const seen = { gold: 0, loops: 0, burns: 0, spoilt: 0 };
  const wins = [0, 0];
  for (let seed = 1; seed <= 24; seed++) {
    let s: S = game.init(seed, FIELD_SETUP);
    if (!same(circuitLiveTurn(s), s)) turned = false;
    const minds = [new CircuitMind(seed), new CircuitMind(seed + 500)];
    while (!game.isOver(s)) {
      const back = circuitLiveTurn(s);
      const taps = [minds[0]!.think(s), clTurnCell(minds[1]!.think(back))];
      const inputs = taps.map((a) => (a >= 0 ? press(s.tick + 1, a) : null));
      const next = game.step(s, inputs);
      if (seed <= 8 && !same(circuitLiveTurn(next), game.step(back, [inputs[1], inputs[0]].map((e) => e && { ...e, a: clTurnCell(e.a) })))) turned = false;
      for (const q of [0, 1] as const) {
        const [a, b] = [s.news[q], next.news[q]];
        if (b.gold !== a.gold) seen.gold++;
        if (b.loop !== a.loop && b.loop!.points) seen.loops++;
        if (b.burn !== a.burn) seen.burns++;
      }
      if (taps[0]! >= 0 && s.s[1].trail.length && s.grid[taps[0]!] !== CT_CROSS) seen.spoilt++;
      s = next;
    }
    const w = game.standing(s).winner;
    if (w !== null) wins[w]!++;
  }
  check(turned, "rules: the board both start from is its own half turn, and every tick of 8 whole matches turned half way round is the same tick of the turned match");
  check(Object.values(seen).every((n) => n >= 8), `rules: the matches above have all of it in them (${JSON.stringify(seen)})`);
  check.note(`even scripted players, 24 matches: seat 1 won ${wins[0]}, seat 2 won ${wins[1]}`);
  const play = (seed: number, flip: boolean) => {
    const minds = [new CircuitMind(seed), new CircuitMind(seed + 500)];
    if (flip) minds.reverse();
    let s: S = game.init(seed, FIELD_SETUP);
    while (!game.isOver(s)) {
      const taps = [minds[0]!.think(s), clTurnCell(minds[1]!.think(circuitLiveTurn(s)))];
      s = game.step(s, taps.map((a) => (a >= 0 ? press(s.tick + 1, a) : null)));
    }
    return s.points;
  };
  check([1, 2, 3, 4, 5, 6].every((seed) => same(play(seed, false), [...play(seed, true)].reverse())), "rules: the same two players in each other's seats play the same match, each with their own points");
}

/* 2. A board laid by hand: crossings everywhere, so a spark runs straight until something is put in its way. */
const idle: ClSpark = { trail: [], p: 0, go: 1e6, ready: 0 };
const laid = (over: Partial<S> = {}, tiles: Record<number, number> = {}, gold: readonly number[] = []): S => {
  const s = game.init(3, FIELD_SETUP);
  const grid = Array.from({ length: CL_CELLS }, (_, i) => tiles[i] ?? CT_CROSS);
  return { ...s, grid, gold: Array.from({ length: CL_CELLS }, (_, i) => (gold.includes(i) ? 1 : 0)), s: [idle, idle], ...over };
};
/** A spark that came up a column from row `from`, now on row `to`. */
const up = (col: number, from: number, to: number): ClSpark => ({ trail: Array.from({ length: from - to + 1 }, (_, k) => ({ i: at(col, from - k), from: CT_S, to: CT_N })), p: 0, go: 0, ready: 0 });
const run = (s: S, until: (s: S) => boolean, taps: Record<number, readonly [number, number]> = {}, most = 900): S => {
  for (let n = 0; n < most && !until(s); n++) {
    const tap = taps[n + 1];
    s = game.step(s, [0, 1].map((seat) => (tap?.[0] === seat ? press(s.tick + 1, tap[1]) : null)));
  }
  return s;
};
const tap = (s: S, seat: number, i: number) => game.step(s, [0, 1].map((q) => (q === seat ? press(s.tick + 1, i) : null)));
{
  const s = laid({ s: [up(3, 8, 5), idle] }, { [at(0, 4)]: CT_N | CT_E, [at(3, 4)]: CT_N | CT_S }, [at(5, 4)]);
  const theirs = at(0, 4);
  check(tap(s, 1, theirs).grid[theirs] === ctRotate(CT_N | CT_E) && tap(s, 0, theirs).grid[theirs] === ctRotate(CT_N | CT_E), "rules: a tap turns any free tile a quarter, for either player");
  const both = game.step(s, [press(1, theirs), press(1, theirs)]);
  check(both.grid[theirs] === ctRotate(ctRotate(CT_N | CT_E)) && both.hand[theirs] === 3, "rules: two taps on one tile on one tick both count");
  const fixed = [at(3, 6), at(5, 4)];
  check(fixed.every((i) => [0, 1].every((seat) => !clCanTurn(s, seat, i) && tap(s, seat, i).grid[i] === s.grid[i])), "rules: live wire and terminals can't be turned");
  check(clAhead(s, 0).i === at(3, 4) && !clCanTurn(s, 1, at(3, 4)) && clCanTurn(s, 0, at(3, 4)), "rules: the very next tile of a spark is locked to the other player, not to its own");
}
{
  const s = run(laid({ s: [up(3, 8, 5), idle] }, {}, [at(3, 3)]), (q) => q.points[0] > 0);
  check(same(s.points, [T.gold, 0]) && s.news[0].gold?.i === at(3, 3) && !s.gold[at(3, 3)], "rules: running through a terminal takes it, for a point");
}
{
  const why = (s: S, seat: 0 | 1 = 0) => run(s, (q) => q.news[seat].burn !== null).news[seat].burn?.why;
  check(why(laid({ s: [up(3, 8, 5), idle] })) === CL_EDGE, "rules: off the board burns a spark out");
  check(why(laid({ s: [up(3, 8, 5), idle] }, { [at(3, 3)]: CT_N | CT_E })) === CL_BROKEN, "rules: so does a tile that doesn't meet it");
  const across = { trail: [1, 2, 3, 4].map((c) => ({ i: at(c, 3), from: CT_W, to: CT_E })), p: 0, go: 0, ready: 0 };
  check(why(laid({ s: [up(3, 8, 5), across] })) === CL_WIRE, "rules: and the other spark's live wire");
  const down = { trail: [1, 2].map((r) => ({ i: at(3, r), from: CT_N, to: CT_S })), p: 0, go: 0, ready: 0 };
  const clash = run(laid({ s: [up(3, 7, 6), down] }), (q) => q.news[0].burn !== null);
  check(clash.news[0].burn?.why === CL_CLASH && clash.news[1].burn?.why === CL_CLASH && same(clash.points, [0, 0]), "rules: both onto one tile, and both burn");
  const burnt = run(laid({ s: [up(3, 8, 5), idle] }), (q) => q.news[0].burn !== null);
  check(burnt.s[0].trail.length === 0 && burnt.s[0].go - burnt.tick === T.burnt && same(burnt.points, [0, 0]), "rules: burning out costs the wire and a second and a half, never a point");
}
{
  // The longest ring there can be, twelve tiles round a 2 by 2 block: in at (1,6), up to (1,3), across to (4,3), down to (4,6) and back.
  const corner = { [at(1, 3)]: CT_S | CT_E, [at(4, 3)]: CT_W | CT_S, [at(4, 6)]: CT_N | CT_W };
  const ring = [
    ...[6, 5, 4].map((r) => ({ i: at(1, r), from: CT_S, to: CT_N })), { i: at(1, 3), from: CT_S, to: CT_E }, ...[2, 3].map((c) => ({ i: at(c, 3), from: CT_W, to: CT_E })), { i: at(4, 3), from: CT_W, to: CT_S },
    ...[4, 5].map((r) => ({ i: at(4, r), from: CT_N, to: CT_S })), { i: at(4, 6), from: CT_N, to: CT_W }, ...[3, 2].map((c) => ({ i: at(c, 6), from: CT_E, to: CT_W })),
  ];
  check(ring.length === T.wire && clInside(ring.map((e) => e.i)).length === 4, "rules: what a ring shuts in is what can't reach the edge without crossing it");
  const spark: ClSpark = { trail: ring, p: 0, go: 0, ready: 0 };
  const closed = run(laid({ s: [spark, idle] }, corner, [at(3, 4)]), (q) => q.news[0].loop !== null);
  check(closed.points[0] === 4 * T.tile + T.goldIn && closed.news[0].loop!.golds === 1, `rules: a loop is a point for each tile inside, and a terminal in it two more (${closed.points[0]})`);
  const caught: ClSpark = { trail: [4].map((r) => ({ i: at(2, r), from: CT_N, to: CT_S })), p: 0, go: 0, ready: 0 };
  const trap = run(laid({ s: [spark, caught] }, corner), (q) => q.news[0].loop !== null);
  const loop = trap.news[0].loop!;
  check(loop.trapped && loop.held >= 2 && trap.news[1].burn?.why === CL_TRAPPED && trap.points[0] === 4 * T.tile + loop.held * T.wireIn + T.trap, `rules: round their live wire each tile of it is worth one more, and their spark inside burns out for two (${trap.points[0]})`);
  const cut: ClSpark = { trail: [...[3, 4, 5].map((c) => ({ i: at(c, 0), from: CT_W, to: CT_E }))], p: 0, go: 0, ready: 0 };
  check(run(laid({ s: [spark, cut] }, corner), (q) => q.news[0].loop !== null).s[1].trail.length > 0, "rules: a spark outside the loop runs on");
}
{
  const end = (points: [number, number], decider: number, tick = T.seconds * 60): S => ({ ...game.init(1, FIELD_SETUP), tick, points, decider });
  check(game.isOver(end([T.target, 3], 0, 600)) && !game.isOver(end([T.target - 1, 3], 0, 600)) && game.standing(end([T.target, 3], 0)).winner === 0, "rules: 12 points win at once");
  check(!game.isOver(end([T.target, T.target], 0, 600)), "rules: both there on one tick play on until one is ahead");
  check(game.isOver(end([5, 5], 0)) && game.standing(end([5, 5], 0)).winner === null, "rules: level at 75 seconds is a draw");
  check(!game.isOver(end([5, 5], 1)) && game.isOver(end([5, 6], 1, T.seconds * 60 + 9)) && game.isOver(end([5, 5], 1, game.runTicks)), "rules: level in a decider plays on, the next point wins, and 30 seconds more is the end of it");
  const score = (a: number, b: number) => [0, 1].map((seat) => game.score({ points: [a, b], winner: null, endTick: 1, left: [] } as never, seat));
  check(same(score(12, 6), [200, 100]) && same(score(15, 1), [200, 16]), "score: 12 points is 200, the rest in proportion");
  const s = game.init(9, FIELD_SETUP);
  check(same(circuitLiveTurn(circuitLiveTurn(s)), s) && clHome(0) === clTurnCell(clHome(1)) && circuitSpec.target === T.target, "screens: turned twice is the board as it was");
}

/* 3. */
await proveFieldGame(check, { game, bot: (_, seed) => new CircuitLiveBot(seed), at: 9_000 });
{
  const setup = { ...FIELD_SETUP, decider: true };
  const short = circuitLiveWith({ ...T, seconds: 1 });
  const line = { ms: 40, jitter: 10 };
  const r = await playSim({ game: short, bots: [new CircuitLiveBot(1, undefined, short), new CircuitLiveBot(2, undefined, short)], seed: 5, setup, links: [line, line] });
  proveMatch(check, "a level decider", short, setup, r);
  check(r.row.done!.result!.winner !== null && r.row.done!.result!.endTick > 60, "a level decider: played on past the time to the next point, online");
}
check.report();
process.exit(0);
