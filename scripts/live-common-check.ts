/**
 * live-common-check (docs/live/versus/common.md): Common Ground live's rules, then the live games' standard proof (live-field-prove.ts).
 *
 *  1. Every ground can be played: each small card shares exactly one picture with it, never the same one, at every level.
 *  2. No seat has an edge: every tick of whole matches with the seats swapped is the same tick.
 *  3. Each rule on its own: a card taken, the gold one, a wrong tap, a late one, a dead heat, a stuck ground, the end.
 *  4. Played online over bad lines, both phones, the server and the app's replay agree.
 *
 *   bun scripts/live-common-check.ts
 */
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import { FIELD_SETUP } from "../src/lib/live/field/game";
import { CG_LEVELS, cgGround } from "../src/lib/live/games/common/deal";
import { COMMON_LIVE_TAP, commonLiveGame as game, commonLiveTurn, commonLiveWith, type CommonLiveState } from "../src/lib/live/games/common/game";
import { commonSpec } from "../src/lib/live/games/common/spec";
import { COMMON_LIVE_TUNING as T } from "../src/lib/live/games/common/tuning";
import { LEVELS } from "../src/lib/levels/levels";
import { COMMON_EVEN, COMMON_MASH, COMMON_WEAK, CommonLiveBot, CommonMind, type CommonSkill } from "./live-common-bot";
import { checker, proveFieldGame, proveMatch, same } from "./live-field-prove";
import { playSim } from "./live-field-sim";

type S = CommonLiveState;
const check = checker("live-common-check");
const tap = (s: S, a: number, n = s.ground.n): ArcadeInputEvent => ({ t: s.tick + 1, k: COMMON_LIVE_TAP, a, b: n & 255, c: 0, d: 0 });

/* 1. */
{
  let bad = 0;
  for (const level of LEVELS)
    for (let seed = 1; seed <= 300; seed++) {
      const shape = CG_LEVELS[level];
      const g = cgGround(seed * 7919, seed % 20, shape, T.cards);
      const shared = g.cards.map((c) => c.pics.filter((p) => g.pics.includes(p)));
      const all = [...g.pics, ...g.cards.flatMap((c) => c.pics.filter((p) => p !== c.answer))];
      if (g.pics.length !== shape[0] || g.cards.some((c) => c.pics.length !== shape[1]) || shared.some((x, k) => x.length !== 1 || x[0] !== g.cards[k]!.answer) || new Set(all).size !== all.length) bad++;
    }
  check(bad === 0, `deal: of 1,200 grounds at the four levels every small card shares one picture with the big one, each another, and no other picture is there twice (${bad} bad)`);
  check(same(cgGround(5, 3, CG_LEVELS.normal, 5), cgGround(5, 3, CG_LEVELS.normal, 5)) && !same(cgGround(5, 3, CG_LEVELS.normal, 5).pics, cgGround(6, 3, CG_LEVELS.normal, 5).pics), "deal: one seed always deals the same grounds, another seed others");
  const places = new Map<number, number>();
  for (let seed = 1; seed <= 900; seed++) {
    const g = cgGround(seed, 0, CG_LEVELS.normal, T.cards);
    const at = g.pics.indexOf(g.cards[0]!.answer);
    places.set(at, (places.get(at) ?? 0) + 1);
  }
  check(places.size === 9 && Math.min(...places.values()) > 60, "deal: the answer may lie anywhere on the ground");
}

/* 2. */
const play = (seed: number, a: CommonSkill, b: CommonSkill, flip = false, each?: (was: S, now: S, inputs: (ArcadeInputEvent | null)[]) => void): S => {
  const minds = [new CommonMind(seed, a), new CommonMind(seed + 500, b)];
  let s = game.init(seed * 7919, FIELD_SETUP);
  while (!game.isOver(s)) {
    const inputs = [0, 1].map((seat) => {
      const pic = minds[flip ? 1 - seat : seat]!.think(s, seat);
      return pic < 0 ? null : tap(s, pic);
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
    const end = play(seed, COMMON_EVEN, COMMON_EVEN, false, (s, next, inputs) => {
      if (seed <= 8 && !same(commonLiveTurn(next), game.step(commonLiveTurn(s), [inputs[1]!, inputs[0]!]))) turned = false;
    });
    const w = game.standing(end).winner;
    if (w !== null) wins[w]!++;
    if (same(play(seed, COMMON_EVEN, COMMON_EVEN, true).points, [...end.points].reverse())) alike++;
  }
  check(turned, "rules: every tick of 8 whole matches with the seats swapped is the same tick of the swapped match");
  check(alike === 40, `rules: the same two players in each other's seats play the same match, each with their own points (${alike} of 40)`);
  check.note(`even scripted players, 40 matches: seat 1 won ${wins[0]}, seat 2 won ${wins[1]}`);
  const mash = Array.from({ length: 20 }, (_, i) => play(i + 1, COMMON_WEAK, COMMON_MASH).points);
  check(mash.every(([, m]) => m <= 4) && mash.filter(([a, m]) => a > m).length >= 18, `rules: tapping everything loses to the slowest player who looks (${mash.map((p) => p.join("–")).join(" ")})`);
}

/* 3. */
{
  const none = [null, null] as const;
  const on = (s: S, until: number): S => {
    while (s.tick < until) s = game.step(s, none);
    return s;
  };
  const answer = (s: S, k: number) => s.ground.cards[s.places[k]!.card]!.answer;
  let s = game.init(77, FIELD_SETUP);
  check(same(game.step(s, [tap(s, answer(s, 0)), null]).points, [0, 0]) && !game.step(s, [tap(s, 200), null]).news[0].wrong, "rules: nothing counts before the cards are out");
  s = on(s, 60);
  const first = answer(s, 1);
  let n = game.step(s, [null, tap(s, first)]);
  check(same(n.points, [0, 1]) && n.taken[1]?.by === 2 && n.news[1].take?.pic === first && n.places[1]!.card === 3 && n.places[1]!.at === n.tick + T.again, "rules: naming the shared picture takes that card, and the next one takes its place");
  const late = game.step(n, [tap(n, first), null]);
  check(same(late.points, [0, 1]) && !late.locked[0] && late.news[0].late?.pic === first, "rules: a tap on a card just taken is late, and costs nothing");
  const wrongPic = s.ground.pics.find((p) => !s.ground.cards.some((c) => c.answer === p))!;
  let w = game.step(n, [null, tap(n, wrongPic)]);
  check(same(w.points, [0, 0]) && w.locked[1] === w.tick + T.lock && w.news[1].wrong?.cost === 1, "rules: a wrong tap costs a point and locks for a second");
  check(same(game.step(w, [null, tap(w, answer(w, 0))]).points, [0, 0]) && same(on(w, w.tick + T.lock).points, [0, 0]) && ((w = on(w, w.tick + T.lock)), same(game.step(w, [null, tap(w, answer(w, 0))]).points, [0, 1])), "rules: locked out, nothing counts; a second later it does");
  check(same(game.step(s, [tap(s, wrongPic), null]).points, [0, 0]) && game.step(s, [tap(s, wrongPic), null]).locked[0] > 0, "rules: points never go below nought");
  const decoy = s.ground.cards[0]!.pics.find((p) => p !== s.ground.cards[0]!.answer)!;
  check(game.step(s, [tap(s, decoy), null]).news[0].wrong !== null && game.step(s, [tap(s, answer(s, 0), 5), null]).tick === s.tick + 1 && same(game.step(s, [tap(s, answer(s, 0), 5), null]).points, [0, 0]), "rules: a picture only on a small card is wrong; a tap meant for another ground is nothing");
  const heat = game.step(s, [tap(s, first), tap(s, first)]);
  check(same(heat.points, [1, 1]) && heat.taken[1]?.by === 3, "rules: both on one tick is a dead heat, and both score");
  // A whole ground by one player: four cards, a pause, the gold one alone, then another ground.
  n = s;
  for (let k = 0; k < 4; k++) {
    const p = n.places.findIndex((q) => q.card >= 0 && n.tick >= q.at);
    n = on(game.step(n, [tap(n, answer(n, p)), null]), n.tick + 1 + T.again);
  }
  const golden = n.places.filter((p) => p.card >= 0);
  check(n.points[0] === 4 && golden.length === 1 && golden[0]!.card === 4 && n.places[1]!.card === 4, "rules: the gold card comes alone, in the middle, when the other four are gone");
  n = on(n, golden[0]!.at);
  n = game.step(n, [tap(n, n.ground.cards[4]!.answer), null]);
  check(n.points[0] === 6 && n.turn === n.tick + T.next, "rules: it is worth two, and ends the ground");
  check(on(n, n.turn).ground.n === 1 && on(n, n.turn).places.every((p) => p.card >= 0), "rules: then the next ground lies there");
  const stuck = on(s, T.first + T.stuck);
  check(stuck.turn > 0 && stuck.points.join() === "0,0" && on(stuck, stuck.turn).ground.n === 1, "rules: nothing found for twelve seconds, and a new ground is dealt");
}
{
  const end = (points: [number, number], decider: number, tick = T.seconds * 60): S => ({ ...game.init(1, FIELD_SETUP), tick, points, decider });
  check(game.isOver(end([T.target, 3], 0, 600)) && !game.isOver(end([T.target - 1, 3], 0, 600)) && game.standing(end([T.target, 3], 0)).winner === 0, "rules: 20 points win at once");
  check(!game.isOver(end([T.target, T.target], 0, 600)), "rules: both there on one tick play on until one is ahead");
  check(game.isOver(end([5, 5], 0)) && game.standing(end([5, 5], 0)).winner === null, "rules: level at 60 seconds is a draw");
  check(!game.isOver(end([5, 5], 1)) && game.isOver(end([5, 6], 1, T.seconds * 60 + 9)) && game.isOver(end([5, 5], 1, game.runTicks)), "rules: level in a decider plays on, the next card wins, and 30 seconds more is the end of it");
  const score = (a: number, b: number) => [0, 1].map((seat) => game.score({ points: [a, b], winner: null, endTick: 1, left: [] } as never, seat));
  check(same(score(20, 10), [200, 100]) && same(score(21, 3), [200, 30]), "score: 20 points is 200, the rest in proportion");
  check(commonSpec.target === T.target && commonSpec.seconds === T.seconds, "screens: they say the rules' own numbers");
}

/* 4. */
await proveFieldGame(check, { game, bot: (_, seed) => new CommonLiveBot(seed), at: 9_000 });
{
  const setup = { ...FIELD_SETUP, decider: true };
  const short = commonLiveWith({ ...T, seconds: 1 });
  const line = { ms: 40, jitter: 10 };
  const r = await playSim({ game: short, bots: [new CommonLiveBot(1, undefined, short), new CommonLiveBot(2, undefined, short)], seed: 5, setup, links: [line, line] });
  proveMatch(check, "a level decider", short, setup, r);
  check(r.row.done!.result!.winner !== null && r.row.done!.result!.endTick > 60, "a level decider: played on past the time to the next card, online");
}
check.report();
process.exit(0);
