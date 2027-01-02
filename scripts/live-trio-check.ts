/**
 * live-trio-check (docs/live/versus/trio.md): Trio live's rules, then the live games' standard proof (live-field-prove.ts).
 *
 *  1. Every table dealt or filled up has the trios it must have, no tile twice.
 *  2. No seat has an edge: every tick of whole matches with the seats swapped is the same tick.
 *  3. Each rule on its own: claims right, wrong, late, both at once, and overlapping; what they are worth; the end.
 *  4. Played online over bad lines, both phones, the server and the app's replay agree.
 *
 *   bun scripts/live-trio-check.ts
 */
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import { isTrio, trioValues } from "../src/lib/duel/trio";
import { FIELD_SETUP } from "../src/lib/live/field/game";
import { TRIO_TILES, trioFill, trioFull, trioSeed, triosOn, trioThird, trioWays } from "../src/lib/live/games/trio/deal";
import { TRIO_LIVE_CLAIM, trioLiveGame as game, trioLiveTurn, trioLiveWith, type TrioLiveState } from "../src/lib/live/games/trio/game";
import { trioSpec } from "../src/lib/live/games/trio/spec";
import { TRIO_LIVE_TUNING as T } from "../src/lib/live/games/trio/tuning";
import { LEVELS } from "../src/lib/levels/levels";
import { checker, proveFieldGame, proveMatch, same } from "./live-field-prove";
import { playSim } from "./live-field-sim";
import { TRIO_EVEN, TRIO_MASH, TRIO_WEAK, TrioLiveBot, TrioMind, type TrioSkill } from "./live-trio-bot";

type S = TrioLiveState;
const check = checker("live-trio-check");
const claim = (s: S, tiles: readonly number[]): ArcadeInputEvent => ({ t: s.tick + 1, k: TRIO_LIVE_CLAIM, a: tiles[0]!, b: tiles[1]!, c: tiles[2]!, d: 0 });
const empty = Array.from({ length: TRIO_TILES }, () => -1);

/* 1. */
{
  let bad = 0;
  for (let a = 0; a < 81; a++) for (let b = a + 1; b < 81; b++) if (!isTrio(a, b, trioThird(a, b))) bad++;
  check(bad === 0, "deal: the third tile worked out for any two makes a trio by the solo game's own rule");
  let few = 0;
  let twice = 0;
  for (const level of LEVELS)
    for (let seed = 1; seed <= 120; seed++) {
      const ways = trioWays(level);
      let table = trioFill(trioSeed(seed, 0), empty, ways, T.least + 1, true);
      for (let n = 1; n <= 8; n++) {
        if (triosOn(table).length < T.least) few++;
        if (new Set(table).size !== TRIO_TILES || (ways === 3 && table.some((c) => trioValues(c)[2] !== 0))) twice++;
        const [gone] = triosOn(table);
        table = trioFill(trioSeed(seed, n), table.map((c) => (gone!.includes(c) ? -1 : c)), ways, T.least, true);
      }
    }
  check(few === 0, `deal: 3,840 tables at the four levels, each after a trio is taken, all have two trios or more (${few} without)`);
  check(twice === 0, "deal: no tile is there twice, and Easy's all have one mark");
  check(trioFull([0, 40, 80], 4) && !trioFull([0, 1, 2], 4), "deal: all different in every way is told from the rest");
}

/* 2. */
const play = (seed: number, a: TrioSkill, b: TrioSkill, flip = false, each?: (was: S, now: S, inputs: (ArcadeInputEvent | null)[]) => void): S => {
  const minds = [new TrioMind(seed, a), new TrioMind(seed + 500, b)];
  let s = game.init(seed * 7919, { ...FIELD_SETUP, level: LEVELS[seed % 4]! });
  while (!game.isOver(s)) {
    const inputs = [0, 1].map((seat) => {
      const tiles = minds[flip ? 1 - seat : seat]!.think(s, seat);
      return tiles && claim(s, tiles);
    });
    const next = game.step(s, inputs);
    each?.(s, next, inputs);
    s = next;
  }
  return s;
};
{
  let turned = true;
  const wins = [0, 0];
  let alike = 0;
  for (let seed = 1; seed <= 40; seed++) {
    const end = play(seed, TRIO_EVEN, TRIO_EVEN, false, (s, next, inputs) => {
      if (seed <= 8 && !same(trioLiveTurn(next), game.step(trioLiveTurn(s), [inputs[1]!, inputs[0]!]))) turned = false;
    });
    const w = game.standing(end).winner;
    if (w !== null) wins[w]!++;
    if (same(play(seed, TRIO_EVEN, TRIO_EVEN, true).points, [...end.points].reverse())) alike++;
  }
  check(turned, "rules: every tick of 8 whole matches with the seats swapped is the same tick of the swapped match");
  check(alike === 40, `rules: the same two players in each other's seats play the same match, each with their own points (${alike} of 40)`);
  check.note(`even scripted players, 40 matches: seat 1 won ${wins[0]}, seat 2 won ${wins[1]}`);
  const mash = Array.from({ length: 20 }, (_, i) => play(i + 1, TRIO_WEAK, TRIO_MASH).points);
  check(mash.every(([, m]) => m <= 2) && mash.filter(([a, m]) => a > m).length >= 18, `rules: claiming at random loses to the slowest player who looks (${mash.map((p) => p.join("–")).join(" ")})`);
}

/* 3. */
{
  const on = (s: S, until: number): S => {
    while (s.tick < until) s = game.step(s, [null, null]);
    return s;
  };
  // A table laid by hand: 0 1 2 (alike but in shape), 0 40 80 (all different), and nothing else of use with 27 and 54.
  const laid = (table: readonly number[], points: readonly [number, number] = [0, 0]): S => ({ ...on(game.init(3, FIELD_SETUP), 60), table, points });
  const s = laid([0, 1, 2, 40, 80, 27, 28, 9, 37, 66, 5, 7]);
  check(same(game.step(game.init(3, FIELD_SETUP), [claim(game.init(3, FIELD_SETUP), triosOn(game.init(3, FIELD_SETUP).table)[0]!), null]).points, [0, 0]), "rules: nothing counts before the tiles are out");
  let n = game.step(s, [claim(s, [0, 1, 2]), null]);
  check(same(n.points, [1, 0]) && same(n.table.slice(0, 3), [-1, -1, -1]) && n.fill === n.tick + T.again && same(n.news[0].take?.places, [0, 1, 2]), "rules: a trio is a point, and its tiles go");
  const full = on(n, n.fill);
  check(full.table.every((c) => c >= 0) && same(full.table.slice(3), s.table.slice(3)) && triosOn(full.table).length >= T.least, "rules: three new tiles come in their places, no other moves, and there are two trios or more again");
  check(same(game.step(s, [null, claim(s, [80, 0, 40])]).points, [0, 2]), "rules: one that differs in every way is two, in any order of taps");
  const late = game.step(n, [null, claim(n, [0, 40, 80])]);
  check(same(late.points, [1, 0]) && !late.locked[1] && late.news[1].late?.t === late.tick, "rules: a claim with a tile just taken is late, and costs nothing");
  const poor = laid(s.table, [3, 0]);
  const wrong = game.step(poor, [claim(poor, [0, 1, 40]), claim(poor, [0, 1, 40])]);
  check(same(wrong.points, [2, 0]) && same(wrong.locked, [wrong.tick + T.lock, wrong.tick + T.lock]) && same(wrong.table, poor.table), "rules: a wrong claim costs a point, never below nought, locks, and leaves the table as it was");
  check(same(game.step(wrong, [claim(wrong, [0, 1, 2]), null]).points, [2, 0]) && same(((n = on(wrong, wrong.tick + T.lock)), game.step(n, [claim(n, [0, 1, 2]), null])).points, [3, 0]), "rules: locked out, nothing counts; a second and a half later it does");
  const heat = game.step(s, [claim(s, [0, 1, 2]), claim(s, [2, 1, 0])]);
  check(same(heat.points, [1, 1]) && heat.news[0].take!.both && heat.news[1].take!.both, "rules: the same trio on one tick is a dead heat, and both score");
  const over = game.step(s, [claim(s, [0, 1, 2]), claim(s, [0, 40, 80])]);
  check(same(over.points, [1, 2]) && !over.news[0].take!.both && over.table.filter((c) => c < 0).length === 5, "rules: two trios that share a tile, on one tick, both stand");
  check(same(game.step(s, [claim(s, [0, 0, 0]), claim(s, [0, 1, 79])]).points, [0, 0]) && !game.step(s, [claim(s, [0, 0, 0]), claim(s, [0, 1, 79])]).locked.some(Boolean), "rules: a tile twice, or one that was never there, is no claim at all");
}
{
  const end = (points: [number, number], decider: number, tick = T.seconds * 60): S => ({ ...game.init(1, FIELD_SETUP), tick, points, decider });
  check(game.isOver(end([T.target, 3], 0, 600)) && !game.isOver(end([T.target - 1, 3], 0, 600)) && game.standing(end([T.target, 3], 0)).winner === 0, "rules: 10 points win at once");
  check(!game.isOver(end([T.target, T.target], 0, 600)), "rules: both there on one tick play on until one is ahead");
  check(game.isOver(end([5, 5], 0)) && game.standing(end([5, 5], 0)).winner === null, "rules: level at 90 seconds is a draw");
  check(!game.isOver(end([5, 5], 1)) && game.isOver(end([5, 6], 1, T.seconds * 60 + 9)) && game.isOver(end([5, 5], 1, game.runTicks)), "rules: level in a decider plays on, the next trio wins, and 30 seconds more is the end of it");
  const score = (a: number, b: number) => [0, 1].map((seat) => game.score({ points: [a, b], winner: null, endTick: 1, left: [] } as never, seat));
  check(same(score(10, 5), [200, 100]) && same(score(11, 3), [200, 60]), "score: 10 points is 200, the rest in proportion");
  check(trioSpec.target === T.target && trioSpec.seconds === T.seconds, "screens: they say the rules' own numbers");
}

/* 4. */
await proveFieldGame(check, { game, bot: (_, seed) => new TrioLiveBot(seed), at: 9_000 });
{
  const setup = { ...FIELD_SETUP, decider: true };
  const short = trioLiveWith({ ...T, seconds: 1 });
  const line = { ms: 40, jitter: 10 };
  const r = await playSim({ game: short, bots: [new TrioLiveBot(1, undefined, short), new TrioLiveBot(2, undefined, short)], seed: 5, setup, links: [line, line] });
  proveMatch(check, "a level decider", short, setup, r);
  check(r.row.done!.result!.winner !== null && r.row.done!.result!.endTick > 60, "a level decider: played on past the time to the next trio, online");
}
check.report();
process.exit(0);
