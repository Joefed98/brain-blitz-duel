/**
 * live-divide-check (docs/live/versus/divide.md): The Divide live's own rules, then the standard proof every live game passes
 * (live-field-prove.ts).
 *
 *  1. The match turned half way round is the same match, so neither end has an edge. Claims, cuts, fire, sparks and beacons as
 *     the page says; 55% wins at once, the most land at the end; level is a draw, but in a decider the next claim wins.
 *  2. Two scripted players on real lines: one record for both, the server and the replay; drops, restarts, leaving, no-shows.
 *
 *   bun scripts/live-divide-check.ts
 */
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import { FIELD_SETUP, fieldResult } from "../src/lib/live/field/game";
import {
  DIVIDE_LIVE_COLS as COLS, DIVIDE_LIVE_FIELD, DIVIDE_LIVE_INPUT, DIVIDE_LIVE_ROWS as ROWS, divideClaim, divideLiveGame as game, divideLiveTurn, divideLiveTurnDir, divideLiveWith, type DivideLiveState,
} from "../src/lib/live/games/divide/game";
import { divideSpec } from "../src/lib/live/games/divide/spec";
import { sayScore } from "../src/lib/live/games/versus/spec";
import { DIVIDE_LIVE_TUNING as T } from "../src/lib/live/games/divide/tuning";
import { DivideLiveBot, DivideMind } from "./live-divide-bot";
import { checker, proveFieldGame, proveMatch, same } from "./live-field-prove";
import { playSim } from "./live-field-sim";

const check = checker("live-divide-check");
const press = (t: number, a: number): ArcadeInputEvent => ({ t, k: DIVIDE_LIVE_INPUT, a, b: 0, c: 0, d: 0 });
const FULL = T.seconds * 60;
type S = DivideLiveState;

/* 1. The rules. */

/** Two scripted players on the rules alone. */
function local(seed: number, decider: boolean, look: (was: S, now: S, inputs: (ArcadeInputEvent | null)[]) => void, rules = game): S {
  let s = rules.init(seed, { ...FIELD_SETUP, decider });
  const minds = [new DivideMind(seed), new DivideMind(seed + 500)];
  while (!rules.isOver(s)) {
    const ways = [minds[0]!.think(s), divideLiveTurnDir(minds[1]!.think(divideLiveTurn(s)))];
    const inputs = ways.map((a) => (a ? press(s.tick + 1, a) : null));
    const next = rules.step(s, inputs);
    look(s, next, inputs);
    s = next;
  }
  return s;
}
let turned = true;
let counted = true;
let whole = true;
const seen = { claims: 0, stolen: 0, cuts: 0, sparks: 0, out: 0, held: 0 };
const wins = [0, 0];
for (let seed = 1; seed <= 24; seed++) {
  const end = local(seed, seed % 2 === 0, (was, now, inputs) => {
    if (seed <= 8) turned &&= same(divideLiveTurn(now), game.step(divideLiveTurn(was), [inputs[1], inputs[0]].map((e) => (e ? press(e.t, divideLiveTurnDir(e.a)) : null))));
    if (now.owner !== was.owner) {
      const land = [1, 2].map((who) => now.owner.filter((o, i) => o === who && Math.floor(i / COLS) > 1 && Math.floor(i / COLS) < ROWS - 2).length + T.beacon * now.held.filter((h) => h === who).length);
      counted &&= same(land, now.points);
      whole &&= now.owner.every((o, i) => (o === 3) === (was.owner[i] === 3)) && now.sparks.every((q) => q.out > 0 || q.x % 2 !== 0);
    }
    for (const seat of [0, 1] as const) {
      const [a, b] = [was.news[seat], now.news[seat]];
      if (b.claim && b.claim.t === now.tick && a.claim !== b.claim) {
        seen.claims++;
        if (b.claim.stolen) seen.stolen++;
      }
      if (b.caught && b.caught.t === now.tick && a.caught !== b.caught) b.caught.by === 2 ? seen.sparks++ : seen.cuts++;
    }
  });
  const r = fieldResult(game, end, []);
  if (r.winner !== null) wins[r.winner]!++;
  seen.out += end.sparks.filter((q) => q.out).length;
  seen.held += end.held.filter(Boolean).length;
}
check(turned, "rules: every tick turned half way round, seats swapped, is the same tick of the turned match (8 whole matches)");
check(counted && whole, "rules: the points are the squares held, 20 more for each beacon; no square of the rail ever changes");
check(same(divideLiveTurn(game.init(5, FIELD_SETUP)), game.init(5, FIELD_SETUP)), "rules: the board both start from is its own half turn");
check(Object.values(seen).every((n) => n >= 8), `rules: the matches above have all of it in them (${JSON.stringify(seen)})`);
check.note(`even scripted players, 24 matches: seat 1 won ${wins[0]}, seat 2 won ${wins[1]}`);
{
  // The same two scripted players, then in each other's seats: who wins goes with the player, never the seat.
  const play = (seed: number, flip: boolean) => {
    const minds = [new DivideMind(seed), new DivideMind(seed + 500)];
    if (flip) minds.reverse();
    let s: S = game.init(seed, FIELD_SETUP);
    while (!game.isOver(s)) {
      const d = [minds[0]!.think(s), divideLiveTurnDir(minds[1]!.think(divideLiveTurn(s)))];
      s = game.step(s, d.map((way) => (way ? press(s.tick + 1, way) : null)));
    }
    return s.points;
  };
  check([1, 2, 3, 4, 5, 6].every((seed) => same(play(seed, false), [...play(seed, true)].reverse())), "rules: the same two players in each other's seats play the same match, each with their own points");
}
check(DIVIDE_LIVE_FIELD === 640 && T.target === Math.round((DIVIDE_LIVE_FIELD + 3 * T.beacon) * 0.55), "rules: 640 squares and three beacons of 20, and 55% of them wins");

/** A match played by a list of turns, `[tick, seat, way in the field's own frame]`, on a board without sparks. */
function played(turns: readonly (readonly [number, 0 | 1, number])[], until: number, from: Partial<S> = {}): S {
  let s: S = { ...game.init(3, FIELD_SETUP), ...from };
  s = { ...s, sparks: s.sparks.map((q) => ({ ...q, out: 1 })) };
  while (s.tick < until) s = game.step(s, ([0, 1] as const).map((seat) => { const e = turns.find((x) => x[0] === s.tick + 1 && x[1] === seat); return e ? press(e[0], e[2]) : null; }));
  return s;
}
/** Ticks to run one square in the open. */
const SQUARE = (24 * 256) / T.speed;
const after = (squares: number) => Math.ceil(squares * SQUARE);
{
  // Up five, right five, down home.
  const loop = [[1, 0, 1], [after(4.5), 0, 2], [after(9.5), 0, 3]] as const;
  const s = played(loop, after(16));
  check(s.points[0] >= 25 && s.points[0] === s.news[0].claim?.n && !s.p[0].trail.length, `rules: home with a loop takes the wire and all inside it (${s.points[0]} squares)`);
  const own = s.owner.map((o) => (o === 1 ? 1 : o));
  check(same(divideClaim(own, 0, []), []), "rules: and there is nothing left to claim without a wire");
}
{
  // Seat 0 goes straight up; seat 1 comes down beside it and turns across its wire.
  const s0 = game.init(3, FIELD_SETUP);
  const at = (c: number, r: number) => r * COLS + c;
  const out = { ...s0.p[0], cell: at(10, 20), dir: 1, to: at(10, 19), trail: Array.from({ length: 14 }, (_, i) => at(10, 33 - i)), anchor: at(10, 34) };
  const cutter = { ...s0.p[1], cell: at(12, 28), dir: 4, to: at(11, 28), trail: [at(12, 28)], anchor: at(12, 27) };
  const land = s0.owner.map((o, i) => (i === at(12, 27) ? 2 : o));
  let s: S = { ...s0, owner: land, p: [out, cutter], sparks: s0.sparks.map((q) => ({ ...q, out: 1 })) };
  let lit = 0;
  while (!s.p[0].fire && s.tick < 200) s = game.step(s, [null, null]);
  lit = s.tick;
  const where = s.p[0].fire!.at / 256;
  while (!s.p[0].down && s.tick < 400) s = game.step(s, [null, null]);
  check(lit > 0 && where === 6 && s.cuts[1] === 1 && s.news[0].caught?.by === 1, `rules: crossing a wire lights it where it was crossed (${where}), and the flame catches a runner who carries on`);
  check(s.tick - lit > T.smoulder && s.tick - lit < 130 && same(s.p[0].trail, []) && s.points[0] === 0, `rules: the wire is lost, ${((s.tick - lit) / 60).toFixed(1)} s after it was lit, and no land with it`);
  const down = s.p[0].down;
  while (s.p[0].down) s = game.step(s, [null, null]);
  check(s.tick === down && down - s.news[0].caught!.t === T.down, "rules: and the runner is back at home a second later");
}
{
  const at = (points: [number, number], decider: number, tick = FULL): S => ({ ...game.init(1, FIELD_SETUP), tick, points, decider });
  check(!game.isOver(at([T.target - 1, 0], 0, 900)) && game.isOver(at([T.target, 0], 0, 900)) && game.standing(at([T.target, 0], 0, 900)).winner === 0, "rules: 55% wins at once");
  check(game.isOver(at([200, 200], 0)) && game.standing(at([200, 200], 0)).winner === null, "rules: level at 60 seconds is a draw");
  check(game.isOver(at([200, 201], 1)) && game.standing(at([200, 201], 1)).winner === 1, "rules: a square ahead at 60 seconds wins, in a decider too");
  check(!game.isOver(at([200, 200], 1)) && game.isOver(at([200, 210], 1, FULL + 30)) && game.isOver(at([200, 200], 1, game.runTicks)), "rules: level in a decider plays on, the next claim wins, and 30 seconds more is the end of it");
  const score = (a: number, b: number) => [0, 1].map((seat) => game.score({ points: [a, b], winner: a === b ? null : a > b ? 0 : 1, endTick: FULL, left: [] } as never, seat));
  check(same(score(T.target, 100), [200, 51]) && same(score(430, 0), [200, 0]) && same(score(192, 193), [99, 100]), `score: 55% of the field is 200, the rest in proportion (${JSON.stringify([score(T.target, 100), score(192, 193)])})`);
}
{
  const s = local(2, false, () => {});
  check(same(divideLiveTurn(divideLiveTurn(s)), s), "screens: turned twice is the board as it was");
  check(same([0, T.target, 700].map((n) => sayScore(divideSpec, n)), ["0%", "55%", "100%"]), "screens: points are said as whole percents");
}

/* 2. The standard proof. */
await proveFieldGame(check, { game, bot: (_, seed) => new DivideLiveBot(seed), at: 9_000 });
{
  const setup = { ...FIELD_SETUP, decider: true };
  const short = divideLiveWith({ ...T, seconds: 1 });
  const line = { ms: 40, jitter: 10 };
  const r = await playSim({ game: short, bots: [new DivideLiveBot(1, undefined, short), new DivideLiveBot(2, undefined, short)], seed: 5, setup, links: [line, line] });
  proveMatch(check, "a level decider", short, setup, r);
  check(r.row.done!.result!.winner !== null && r.row.done!.result!.endTick > 60, "a level decider: played on past the time to the next claim, online");
}
check.report();
