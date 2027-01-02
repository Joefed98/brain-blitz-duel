/**
 * Coral Pop bubbleRev 17 (the earned shots and the swinging roots, Stage 2; docs/gameplay/games/bubble.md,
 * docs/arcade-standard/bubble.md):
 *  1. The deal: every level deals bubbleRev 17 on a seed of its proved bank; bubblePreShots deals bubbleRev 16 still.
 *  2. The proof: stored runs replay through the server to exactly 200, every part full, each input 36 ticks or more after
 *     the gun is free (HUMAN_LIMITS allow 24). A sample of each level; every one with --full.
 *  3. The reef: the agreed colours, six chests that never touch, every bubble held at the start, and on Normal, Hard and
 *     Expert two clusters on two roots each. No special is ever dealt: only play earns one.
 *  4. Hanging: two roots hold still, one swings up to two bubbles towards itself, none falls; what meets in a swing pops.
 *  5. Earning: five matches in a row, ten dropped by one shot, every second chest; only while the seat is empty; a special
 *     costs no shot and leaves the run alone.
 *  6. Each special does what the help says, harms no chest and never stays in the reef.
 *  7. What the aim shows is what happens, swings, chains and seats included; the gun waits while a cluster swings.
 *  8. Scoring: three parts to exactly 200; nothing for a special itself.
 *  9. Every older stamp plays, step by step, as on the tree before (174 recorded digests), and refuses the new input.
 * 10. Help, levels, sounds, bands and practice stamps read bubbleRev 17.
 *
 *   bun scripts/coral-shots-check.ts [--full]
 */
import { readFileSync } from "node:fs";
import { checkInputEvents, decodeInputEvents, type ArcadeInputEvent } from "../src/lib/arcade/engine";
import * as B from "../src/lib/arcade/bubble";
import { LIVE_BANDS } from "../src/lib/arcade/liveBands";
import { generatePuzzle } from "../src/lib/duel/generate.server";
import { withDealOptions } from "../src/lib/duel/dealEra";
import { withSeededRandom } from "../src/lib/duel/random";
import { PUZZLE_INSTRUCTIONS } from "../src/lib/duel/instructions";
import { PRACTICE_STAMPS } from "../src/lib/duel/practiceStamps.data";
import { BUBBLE_DEAL_V17 } from "../src/lib/duel/bubbleDealV17.server";
import { GAME_LEVELS } from "../src/lib/levels/gameLevels";
import { SHOTS_BANK } from "./coral-shots-deal";
import { legacyDigests, readLegacy } from "./coral-shots-legacy";
import { quickAim, shotAt } from "./coral-shots-lib";
import { BANK_LEVELS, candidateSeed, checkBank, readWitnesses } from "./strategy-deal-lib";
import { FULL_DEPTH } from "./check-depth";

type S = B.BubState;
let checks = 0;
const failures: string[] = [];
const ok = (cond: unknown, label: string) => {
  checks++;
  if (!cond) failures.push(label);
};
const { BUB_COLS: W, BUB_CHEST: CHEST, BUB_JOKER: JOKER, BUB_BOMB: MINE, BUB_LINE: TORPEDO, BUB_V17_LEVELS: LV } = B;
const isSpecial = (v: number) => v === JOKER || v === MINE || v === TORPEDO;
const cellsOf = (grid: readonly number[]) => grid.flatMap((v, i) => (v ? [i] : []));
const at = (r: number, c: number) => r * W + c;
const touching = (a: number, b: number) => {
  const [ra, rb] = [Math.floor(a / W), Math.floor(b / W)];
  const dx = B.bubCellX(ra, a % W) - B.bubCellX(rb, b % W);
  const dy = B.bubCellY(ra, 0) - B.bubCellY(rb, 0);
  return a !== b && dx * dx + dy * dy <= 36 * 36;
};
const input = (t: number, k: number, a = 0, b = 0, c = 0): ArcadeInputEvent => ({ t, k, a, b, c, d: 0 }) as ArcadeInputEvent;
const shoot = (t: number, half: number, c = 0) => input(t, B.BUB_INPUT_SHOT, shotAt(half).a, shotAt(half).b, c);
const arm = (t: number, seat: number) => input(t, B.BUB_INPUT_ARM, seat);

console.log("1. The deal");
for (const level of BANK_LEVELS) {
  const opts = level === "normal" ? undefined : { level };
  const bank = new Set(BUBBLE_DEAL_V17[level]);
  ok(bank.size === SHOTS_BANK.want, `${level}: ${SHOTS_BANK.want} different proved seeds (${bank.size})`);
  for (let n = 0; n < 8; n++) {
    const deal = () => generatePuzzle("bubble", opts as never) as unknown as { seed: number; bubbleRev: number };
    const now = withSeededRandom(1700 + n, deal);
    const again = withSeededRandom(1700 + n, deal);
    const old = withSeededRandom(1700 + n, () => withDealOptions({ pins: ["bubblePreShots"] }, deal));
    ok(now.bubbleRev === B.BUB_REV_SHOTS && bank.has(now.seed), `${level} ${n}: rooms deal bubbleRev 17 on a proved seed`);
    ok(now.seed === again.seed, `${level} ${n}: the room seed alone decides the deal`);
    ok(old.bubbleRev === B.BUB_REV_ROOTS, `${level} ${n}: bubblePreShots deals bubbleRev 16`);
  }
}

console.log("2. The proof");
{
  const r = checkBank(SHOTS_BANK, FULL_DEPTH ? 1 : 12);
  for (const p of r.problems) ok(false, p);
  ok(r.replayed > 0, "stored runs were replayed");
  console.log(`  ${r.replayed} of ${r.stored} stored runs replayed to exactly 200`);
}

console.log("3. The reef");
const AGREED = { easy: 3, normal: 5, hard: 5, expert: 6 } as const;
for (const level of BANK_LEVELS) {
  const game = B.bubbleShotsGame(level);
  ok(LV[level].colours === AGREED[level], `${level}: the agreed ${AGREED[level]} colours`);
  for (const seed of BUBBLE_DEAL_V17[level].slice(0, 40)) {
    const s = game.init(seed) as S;
    const cells = cellsOf(s.grid);
    const chests = cells.filter((i) => s.grid[i] === CHEST);
    ok(chests.length === 6 && !chests.some((a) => chests.some((b) => touching(a, b))), `${level} ${seed}: six chests apart`);
    ok(new Set(cells.filter((i) => s.grid[i] !== CHEST).map((i) => s.grid[i])).size === AGREED[level], `${level} ${seed}: ${AGREED[level]} colours in the reef`);
    ok(!s.grid.some(isSpecial) && !s.queue.some((v) => isSpecial(v) || v === CHEST || v <= 0), `${level} ${seed}: no special is dealt`);
    ok(s.seats!.join() === "0,0,0" && !s.arm && !s.run && !s.pair, `${level} ${seed}: every seat starts empty`);
    ok(s.roots!.every((r) => r < W && s.grid[r] && s.grid[r] !== CHEST), `${level} ${seed}: each root on a coloured ceiling bubble`);
    // Nothing pops, falls or swings by itself.
    const still = B.bubV17Settle(s.grid, s.grid, s.roots!, []);
    ok(still.grid.join() === s.grid.join() && still.roots.join() === s.roots!.join(), `${level} ${seed}: the reef hangs still at the start`);
    ok(s.origTotal === cells.length - 6, `${level} ${seed}: the reef counts its coloured bubbles`);
    if (level === "easy") ok(s.roots!.length === 3, `${level} ${seed}: a root for each of three sections`);
    else {
      ok(s.roots!.length === 4, `${level} ${seed}: four roots, two a cluster`);
      const ceiling = cells.filter((i) => i < W).sort((a, b) => a - b);
      const gap = ceiling.findIndex((c, i) => i > 0 && c - ceiling[i - 1]! > 1);
      const left = ceiling.slice(0, gap);
      ok(gap > 0 && s.roots!.filter((r) => left.includes(r)).length === 2, `${level} ${seed}: two clusters, two roots each`);
    }
  }
  const mirror = (GAME_LEVELS as unknown as Record<string, { levels: Record<string, { settings: object }> }>).bubble!.levels[level];
  if (level !== "normal") ok(JSON.stringify(mirror!.settings) === JSON.stringify(LV[level]), `${level}: gameLevels.ts copies BUB_V17_LEVELS`);
}

console.log("4. Hanging from two roots");
const G = B.bubbleShotsGame();
const SEED = BUBBLE_DEAL_V17.normal[0]!;
const BASE = G.init(SEED) as S;
const reef = (...cells: [r: number, c: number, v: number][]): number[] => {
  const grid = BASE.grid.map(() => 0);
  for (const [r, c, v] of cells) grid[at(r, c)] = v;
  return grid;
};
{
  // A cluster four wide hanging from columns 3 and 6.
  const grid = reef([0, 3, 1], [0, 4, 2], [0, 5, 3], [0, 6, 4], [1, 3, 5], [1, 4, 1], [1, 5, 2], [2, 4, CHEST]);
  const roots = [at(0, 3), at(0, 6)];
  const still = B.bubV17Settle(grid, grid, roots, [at(0, 5)]);
  ok(!still.waves.some((w) => w.swings.length || w.fallen.length) && still.roots.join() === roots.join(), "two roots hold it still");
  const right = B.bubV17Settle(grid, grid, roots, [at(0, 3)]);
  const moved = cellsOf(grid).filter((i) => i !== at(0, 3)).map((i) => i + 2);
  ok(right.waves[0]!.swings[0]?.by === 2 && cellsOf(right.grid).join() === moved.join() && right.roots.join() === String(at(0, 8)), "the left root cut, it swings two bubbles to the right, its root with it");
  ok(moved.every((i) => right.grid[i] === grid[i - 2]), "every bubble and the chest keep their places in the cluster");
  const left = B.bubV17Settle(grid, grid, roots, [at(0, 6)]);
  ok(left.waves[0]!.swings[0]?.by === -2, "the right root cut, it swings to the left");
  const none = B.bubV17Settle(grid, grid, roots, roots);
  ok(none.roots.length === 0 && cellsOf(none.grid).length === 0 && none.waves[0]!.fallen.length === 6, "both cut at once, everything left falls");
  const split = B.bubV17Settle(grid, grid, roots, [at(0, 4), at(0, 5), at(1, 4), at(2, 4), at(1, 5)]);
  ok(split.waves[0]!.swings.map((w) => w.by).join() === "-2,2", "cut down the middle, the halves swing apart");
  // A wall, or a neighbour, stops it.
  const wall = reef([0, 6, 1], [0, 7, 2], [0, 8, 3]);
  ok(B.bubV17Settle(wall, wall, [at(0, 6), at(0, 8)], [at(0, 6)]).waves[0]!.swings[0]?.by === 1, "the wall stops a swing");
  const near = reef([0, 1, 1], [0, 2, 2], [0, 3, 3], [0, 5, 4]);
  const bump = B.bubV17Settle(near, near, [at(0, 1), at(0, 3), at(0, 5)], [at(0, 1)]);
  ok(bump.waves[0]!.swings[0]?.by === 1 && bump.waves.length === 1, "another cluster stops a swing; colours that differ leave it there");
  // Three of a colour that meet pop, and can cut the next root.
  const chain = reef([0, 1, 1], [0, 2, 3], [0, 3, 3], [0, 5, 3], [1, 5, 2], [2, 5, CHEST]);
  const set = B.bubV17Settle(chain, chain, [at(0, 1), at(0, 3), at(0, 5)], [at(0, 1)]);
  ok(set.waves.length === 2 && set.waves[1]!.popped.length === 3 && set.waves[1]!.fallen.length === 2 && cellsOf(set.grid).length === 0, "three that meet in a swing pop, and the cluster whose root that was falls");
  const pair = reef([0, 1, 1], [0, 2, 2], [0, 3, 3], [0, 5, 3]);
  ok(B.bubV17Settle(pair, pair, [at(0, 1), at(0, 3), at(0, 5)], [at(0, 1)]).waves.length === 1, "two that meet stay");
}

console.log("5. Earning");
/** A hand-made moment, and one shot whose result is set by hand through the sim's own tally. */
const settle = (s: S, game = G): S => {
  while ((s.flightColour || s.busy) && !game.isOver(s)) s = game.step(s, null) as S;
  return s;
};
/** The steadiest aim that lands in a cell. */
const aimAt = (grid: readonly number[], cell: number): number => {
  const hits: number[] = [];
  for (let h = -150; h <= 150; h++) if (quickAim(grid, 0, shotAt(h).a, shotAt(h).b) === cell) hits.push(h);
  if (!hits.length) throw new Error(`no aim reaches ${cell}`);
  return hits[Math.floor(hits.length / 2)]!;
};
const made = (grid: number[], roots: number[], patch: Partial<S> = {}): S => ({
  ...BASE, grid, roots, orig: grid.map((v) => (v ? 1 : 0)), origTotal: grid.filter((v) => v && v !== CHEST).length, origCleared: 0, startCount: 9, ...patch,
});
const fire = (s: S, half: number, seat = 0): S => {
  if (seat) s = G.step(s, arm(s.tick + 1, seat)) as S;
  return settle(G.step(s, shoot(s.tick + 1, half)) as S);
};
{
  const two = (v: number) => reef([0, 4, v], [0, 5, v], [0, 0, 5], [0, 9, 5]);
  const roots = [at(0, 4), at(0, 0), at(0, 9)];
  const queue = [1, 1, ...BASE.queue.slice(2)];
  const under = aimAt(two(1), at(1, 4));
  const hit = (patch: Partial<S>) => fire(made(two(1), roots, { queue, ...patch }), under);
  const miss = (patch: Partial<S>) => fire(made(two(2), roots, { queue, ...patch }), under);
  ok(hit({ run: 0 }).run === 1 && hit({ run: 3 }).run === 4 && hit({ run: 3 }).seats![0] === 0, "a match adds one to the run");
  ok(hit({ run: 4 }).seats!.join() === "1,0,0" && hit({ run: 4 }).run === 0 && hit({ run: 4 }).earned === 1, "the fifth in a row earns the Joker and starts the run again");
  ok(miss({ run: 4 }).run === 0 && miss({ run: 4 }).seats![0] === 0, "a shot that matches nothing ends the run");
  ok(hit({ run: 4, seats: [1, 0, 0] }).run === 0 && hit({ run: 0, seats: [1, 0, 0] }).run === 0 && hit({ run: 0, seats: [1, 0, 0] }).earned === (BASE.earned ?? 0), "a full seat earns nothing");

  // Ten dropped by one shot, and nine.
  const under2 = (n: number) => {
    const grid = two(1);
    const cells = [at(1, 5), at(2, 5), at(2, 6), at(3, 5), at(3, 6), at(4, 6), at(4, 5), at(5, 5), at(5, 6), at(6, 6)];
    for (const [k, i] of cells.slice(0, n).entries()) grid[i] = 2 + (k % 3);
    return grid;
  };
  for (const n of [9, 10]) {
    const grid = under2(n);
    const s = fire(made(grid, roots, { queue }), aimAt(grid, at(1, 4)));
    ok(s.dropped === n && s.seats![1] === (n === 10 ? 1 : 0), `${n} dropped by one shot ${n === 10 ? "earn" : "do not earn"} the Mine`);
  }
  // Every second chest, across shots.
  const chest = (n: number) => {
    const grid = two(1);
    grid[at(1, 5)] = CHEST;
    if (n > 1) { grid[at(2, 6)] = 3; grid[at(3, 6)] = CHEST; }
    return grid;
  };
  const free = (n: number, patch: Partial<S>) => fire(made(chest(n), roots, { queue, ...patch }), aimAt(chest(n), at(1, 4)));
  ok(free(1, {}).pair === 1 && free(1, {}).seats![2] === 0, "one chest is halfway");
  ok(free(1, { pair: 1 }).seats![2] === 1 && free(2, {}).seats![2] === 1, "the second earns the Torpedo, in one shot or two");
  ok(free(2, { seats: [0, 0, 1] }).pair === 0, "chests freed while it waits are not saved up");
}

console.log("6. The three shots");
{
  const roots = [at(0, 2), at(0, 7)];
  const grid = reef([0, 2, 4], [0, 3, 1], [0, 4, 1], [0, 5, 2], [0, 6, 3], [0, 7, 3], [1, 5, 2], [2, 5, CHEST]);
  const s0 = made(grid, roots, { seats: [1, 1, 1], run: 3, pair: 1 });
  const joker = fire(s0, aimAt(grid, at(1, 4)), 1);
  ok(joker.shots === 0 && joker.specials === 1 && joker.seats!.join() === "0,1,1", "fired from its seat, it costs no shot");
  ok(joker.queueAt === s0.queueAt && joker.queue.join() === s0.queue.join(), "the loaded bubble is still loaded");
  ok(joker.run === 3, "the run of matches is left alone");
  ok(joker.popped === 4, `the Joker pops both colours it touches (${joker.popped})`);
  ok(joker.chests === 1 && joker.pair === 1, "a chest that falls after it is won, and the full Torpedo seat counts nothing more");
  const mine = fire(s0, aimAt(grid, at(1, 4)), 2);
  const near = cellsOf(grid).filter((i) => {
    const dx = B.bubCellX(Math.floor(i / W), i % W) - B.bubCellX(1, 4);
    const dy = (Math.floor(i / W) - 1) * B.BUB_ROW_H;
    return grid[i] !== CHEST && dx * dx + dy * dy <= B.BUB_V17_MINE_REACH ** 2;
  });
  ok(mine.popped === near.length && near.length >= 5, `the Mine blows away every bubble near it (${near.length})`);
  const lone = reef([0, 4, CHEST], [0, 5, 1], [0, 3, 2]);
  const beside = B.bubV17Landing(lone, [at(0, 4), at(0, 5), at(0, 3)], at(1, 4), MINE);
  ok(beside.grid[at(0, 4)] === CHEST && cellsOf(beside.grid).length === 1, "a Mine never harms a chest");
  // A Torpedo straight up a column of eight, and one with a chest in its way.
  const tall = reef(...Array.from({ length: 9 }, (_, r) => [r, 5 - (r % 2), 1 + (r % 4)] as [number, number, number]), [0, 2, 1]);
  const bored = fire(made(tall, [at(0, 5), at(0, 2)], { seats: [0, 0, 1] }), 0, 3);
  ok(bored.popped === B.BUB_V17_TORPEDO_HITS, `the Torpedo bores through ${B.BUB_V17_TORPEDO_HITS} bubbles of any colour (${bored.popped})`);
  const shut = [...tall];
  shut[at(6, 5)] = CHEST;
  const stopped = fire(made(shut, [at(0, 5), at(0, 2)], { seats: [0, 0, 1] }), 0, 3);
  ok(stopped.popped === 2 && stopped.grid[at(6, 5)] === CHEST, "a chest stops it");
  for (const s of [joker, mine, bored, stopped]) ok(!s.grid.some(isSpecial), "no special stays in the reef");

  // Loading: in, out, across, and with the swap.
  const in1 = G.step(s0, arm(1, 1)) as S;
  ok(in1.arm === 1 && B.bubV17Loaded(in1) === JOKER, "a full seat's shot goes in the gun");
  ok(!(G.step(in1, arm(2, 1)) as S).arm && !(G.step(in1, arm(2, 0)) as S).arm, "the same tap takes it out");
  ok((G.step(in1, arm(2, 3)) as S).arm === 3, "another seat changes it over");
  const out = G.step(in1, input(2, B.BUB_INPUT_SWAP)) as S;
  ok(!out.arm && out.queue.join() === s0.queue.join() && !out.swaps, "a tap on the gun puts it back, and swaps nothing");
  ok(!(G.step({ ...s0, seats: [0, 1, 1] } as S, arm(1, 1)) as S).arm, "an empty seat loads nothing");
}

console.log("7. What you see is what happens");
let swings = 0, chains = 0, earnedSeen = 0, specials = 0;
/** The shot as the aim showed it, against the state it landed in. */
const agree = (what: string, was: S, seen: B.BubV17Seen | null, now: S): void => {
  if (!seen) return;
  const waves = seen.settled.waves;
  const pops = waves.reduce((m, w) => m + w.popped.length, 0), falls = waves.reduce((m, w) => m + w.fallen.length, 0);
  ok(now.popped - was.popped === pops && now.dropped - was.dropped === falls && now.chests! - was.chests! === seen.chests, `${what}: as many pop and fall as the aim shows`);
  ok(now.descents !== was.descents || now.cleared || seen.settled.grid.join() === now.grid.join(), `${what}: the reef ends where the aim shows it`);
  ok(now.earned! - was.earned! === seen.earns.filter(Boolean).length, `${what}: the seats the aim lights are the ones earned`);
  const swung = waves.reduce((m, w) => m + w.swings.length, 0);
  ok(now.cleared || Boolean(now.busy) === swung > 0, `${what}: the gun waits for a swing, and only for one`);
  swings += swung;
  chains += waves.length - 1;
  earnedSeen += seen.earns.filter(Boolean).length;
  if (now.specials! > was.specials!) specials++;
};
// The proof runs, shot by shot: a planner's play, which swings and chains far more than stray shots do.
for (const level of BANK_LEVELS) {
  const game = B.bubbleShotsGame(level);
  for (const w of readWitnesses(SHOTS_BANK.witness).witnesses.filter((x) => x.level === level).slice(0, FULL_DEPTH ? 120 : 20)) {
    const events = new Map(decodeInputEvents(w.log).map((e) => [e.t, e]));
    let s = game.init(candidateSeed(w.i)) as S;
    while (!game.isOver(s)) {
      const e = events.get(s.tick + 1) ?? null;
      const was = s;
      s = game.step(s, e) as S;
      if (e?.k !== B.BUB_INPUT_SHOT) continue;
      while (s.flightColour && !game.isOver(s)) s = game.step(s, null) as S;
      agree(`${level} proof ${w.i} at ${was.tick}`, was, B.bubV17See(was, e.a, e.b), s);
    }
  }
}
for (const level of BANK_LEVELS) {
  const game = B.bubbleShotsGame(level);
  for (const seed of BUBBLE_DEAL_V17[level].slice(0, FULL_DEPTH ? 24 : 6)) {
    let s = game.init(seed) as S;
    for (let n = 0; n < 30 && !game.isOver(s); n++) {
      // Every seat filled by hand in turn, so all three are fired on real reefs.
      if (n % 3 === 1) {
        const seat = (Math.floor(n / 3) % 3) + 1;
        s = game.step({ ...s, seats: s.seats!.map((v, k) => (k === seat - 1 ? 1 : v)) } as S, arm(s.tick + 1, seat)) as S;
      }
      const half = (Math.abs(seed ^ (n * 7919)) % 141) - 70;
      const { a, b } = shotAt(half);
      const seen = B.bubV17See(s, a, b);
      ok(n % 3 === 1 || (B.bubV16Aim(s.grid, s.descents, a, b)?.cell ?? null) === quickAim(s.grid, s.descents, a, b), `${level} ${seed} shot ${n}: the quick aim is the sim's own`);
      const was = s;
      const [slow, fast] = [0, 2].map((c) => {
        let x = game.step(was, shoot(was.tick + 1, half, c)) as S;
        while (x.flightColour && !game.isOver(x)) x = game.step(x, null) as S;
        return x;
      }) as [S, S];
      ok(slow.grid.join() === fast.grid.join() && slow.seats!.join() === fast.seats!.join(), `${level} ${seed} shot ${n}: a fast shot does what a slow one does`);
      agree(`${level} ${seed} shot ${n}`, was, seen, slow);
      if (slow.busy) {
        const held = game.step(slow, shoot(slow.tick + 1, 0)) as S;
        ok(!held.flightColour && held.shots === slow.shots, `${level} ${seed} shot ${n}: no shot leaves while a cluster swings`);
      }
      ok(slow.origCleared! + slow.orig!.filter((v, i) => v && slow.grid[i] !== CHEST).length === slow.origTotal, `${level} ${seed} shot ${n}: the reef's own bubbles are either up or counted`);
      ok(slow.roots!.every((r) => slow.grid[r]) && B.bubV17Settle(slow.grid, slow.grid, slow.roots!, []).grid.join() === slow.grid.join(), `${level} ${seed} shot ${n}: nothing is left hanging from nothing`);
      s = settle(slow, game);
    }
  }
}
ok(swings >= 40 && chains >= 15 && earnedSeen >= 100 && specials >= 200, `real reefs showed it all (${swings} swings, ${chains} chains, ${earnedSeen} earned, ${specials} specials)`);
{
  let s = G.init(SEED) as S;
  while (s.tick < B.BUB_RUN_TICKS - 1) s = G.step(s, null) as S;
  s = G.step(s, shoot(B.BUB_RUN_TICKS, 6)) as S;
  ok(G.isOver(s) && s.shots === 1 && s.flightColour === 0 && s.tick === B.BUB_RUN_TICKS, "the shot in the air at the buzzer lands");
}

console.log("8. Scoring");
ok(B.BUB_V17_STD_SPEC.parts.reduce((n, p) => n + p.max, 0) === 200, "the parts sum to exactly 200");
for (const level of BANK_LEVELS) {
  const lv = LV[level];
  const game = B.bubbleShotsGame(level);
  let idle = game.init(BUBBLE_DEAL_V17[level][1]!) as S;
  while (!game.isOver(idle)) idle = game.step(idle, null) as S;
  ok(game.score(idle) === 0 && idle.tick === B.BUB_RUN_TICKS, `${level}: an untouched run lasts 90 s and scores 0`);
  const done = { ...idle, acted: 1, cleared: true, origCleared: idle.origTotal, chests: 6, shots: lv.par } as unknown as S;
  ok(game.score(done) === 200 && game.score({ ...done, shots: lv.par + 1 } as S) < 200, `${level}: a clear in ${lv.par} shots is 200, one more is less`);
  ok(game.score({ ...done, shots: lv.none } as S) === 180 && game.score({ ...done, cleared: false } as S) === 180, `${level}: the shot points are gone at ${lv.none}, and need a clear`);
  ok(game.score({ ...done, chests: 5 } as S) === 190, `${level}: 10 a chest`);
  ok(game.score({ ...done, cleared: false, chests: 2, specials: 9, earned: 9, swung: 9, seats: [1, 1, 1] } as S) === game.score({ ...done, cleared: false, chests: 2 } as S), `${level}: a special earns no points of its own`);
}

console.log("9. Older stamps");
{
  const was = readLegacy();
  const now = legacyDigests();
  ok(Object.keys(was).length === 174 && Object.keys(now).length === 174, "174 older runs");
  for (const [key, digest] of Object.entries(was)) ok(now[key] === digest, `${key}: plays and scores as before bubbleRev 17`);
  ok(checkInputEvents([arm(5, 1)], B.BUB_RUN_TICKS, B.bubbleInputRangesFor(17)).ok, "bubbleRev 17 takes the loading tap");
  for (const rev of [undefined, 2, 5, 8, 11, 12, 13, 14, 15, 16]) {
    ok(!B.bubbleInputRangesFor(rev).some((range) => range.k === B.BUB_INPUT_ARM), `bubbleRev ${rev ?? "none"} refuses it`);
    const s = B.bubbleGameFor(rev).init(77) as S;
    ok(["seats", "arm", "run", "pair", "busy", "last", "earned", "swung", "specials"].every((k) => !(k in s)), `bubbleRev ${rev ?? "none"}: none of bubbleRev 17's state`);
  }
}

console.log("10. The help and the stamps");
{
  const help = JSON.stringify(PUZZLE_INSTRUCTIONS.bubble);
  for (const word of ["Joker", "Mine", "Torpedo", "swing", "seat", "root", "chest", "1, 2 and 3"]) ok(help.includes(word), `the help explains ${word}`);
  ok(help.includes(`make ${B.BUB_V17_EARN[0]} matches in a row`) && help.includes(`drop ${B.BUB_V17_EARN[1]} bubbles with one shot`) && help.includes(`free ${B.BUB_V17_EARN[2]} chests`), "the help says what earns each, from the sim's own numbers");
  ok(LIVE_BANDS.bubble!.rev === 17 && /bubbleRev=17\b/.test(PRACTICE_STAMPS.bubble ?? ""), "the live band and the practice stamps read bubbleRev 17");
  const manifest = readFileSync("src/lib/fx/manifest.ts", "utf8"), sounds = readFileSync("src/lib/fx/gameSounds.ts", "utf8");
  for (const cue of ["bubble.earned", "bubble.swing"]) ok(manifest.includes(`"${cue}": {`) && sounds.includes(`effectCue("${cue}")`), `${cue}: a slot, and played by the game`);
}

if (failures.length) {
  for (const f of [...new Set(failures)].slice(0, 30)) console.log(`  FAIL ${f}`);
  console.log(`coral-shots-check: FAIL (${failures.length} of ${checks})`);
  process.exit(1);
}
console.log(`coral-shots-check: PASS (${checks} checks)`);
process.exit(0);
