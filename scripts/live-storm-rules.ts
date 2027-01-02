/**
 * The Storm live, its rules on their own (docs/live/games/storm.md): part of live-storm-check, which calls them. Every expected number is
 * read from the tuning, so tuning the game does not break it.
 */
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import {
  stormHitsLeft, stormInit, stormIsOut, stormPlan3, stormScore, stormStep, STORM_BOLT, STORM_INPUT_TARGET, STORM_ORB, STORM_RING, STORM_REV_THREE, STORM_RUN_TICKS, STORM_THREE_CELLS, STORM_THREE_TICKS, STORM_W, type StormState,
} from "../src/lib/arcade/storm";
import { FIELD_SETUP, fieldResult, type FieldGame } from "../src/lib/live/field/game";
import { ATTACK, attackComes, NO_ATTACK, waitingIn } from "../src/lib/live/games/kit/attack";
import { inStrikesWay, roomFor, seatIn, stormLiveGame as game, stormLiveSwap, stormLiveWith, type StormLiveState, type StormSeat } from "../src/lib/live/games/storm/game";
import { STORM_LIVE_TUNING as T } from "../src/lib/live/games/storm/tuning";
import { same, type Checker } from "./live-field-prove";
import { playStorm, StormThumb, type StormSkill } from "./live-storm-bot";
import { wayOut } from "./live-storm-wayout";
import { simRandom } from "./live-field-sim";

const target = (t: number, x: number, y: number): ArcadeInputEvent => ({ t, k: STORM_INPUT_TARGET, a: x, b: y, c: 0, d: 0 });
/** The state two scripted players are in at a tick. */
function at(seed: number, tick: number, skill: StormSkill = "near"): StormLiveState {
  const thumbs = [new StormThumb(seed, skill), new StormThumb(seed + 1, skill)];
  let s = game.init(seed, FIELD_SETUP);
  while (s.tick < tick) s = game.step(s, thumbs.map((thumb, i) => { const to = thumb.target(s.seats[i as 0 | 1]); return to ? target(s.tick + 1, to.x, to.y) : null; }));
  return s;
}
const withSeat = (s: StormLiveState, a: Partial<StormSeat>, b: Partial<StormSeat> = {}): StormLiveState => ({ ...s, seats: [{ ...s.seats[0], ...a }, { ...s.seats[1], ...b }] });
const run = (seat: StormSeat, over: Partial<StormState>): StormState => ({ ...seat.run, ...over });

export function checkMatches(check: Checker): void {
  const first = { gap: [] as number[], waits: [] as number[] };
  let volleys = 0, struck = 0, spared = 0, dropped = 0, marked = 0;
  const bad = new Set<string>();
  const ok = (fine: boolean, what: string): void => void (fine || bad.add(what));
  const kinds: [StormSkill | "random", StormSkill | "random", boolean][] = [["near", "near", true], ["great", "great", false], ["good", "great", false], ["average", "near", true], ["weak", "good", true], ["random", "random", true]];
  kinds.forEach(([a, b, dodges], k) => {
    for (let seed = 1; seed <= 4; seed++) {
      const below = simRandom(seed * 31 + k);
      const wild = { target: () => (below(20) ? null : { x: below(391), y: below(781) }) } as unknown as StormThumb;
      const thumb = (skill: StormSkill | "random", n: number) => (skill === "random" ? wild : new StormThumb(seed * 7 + n, skill, dodges));
      playStorm(seed * 101 + k, [thumb(a, 1), thumb(b, 2)], (s, was) => {
        ok(game.sums(s).every((n) => Number.isInteger(n) && Math.abs(n) <= 0xffffffff), "every number is whole");
        ok(s.seats[0].run.plan === s.seats[1].run.plan || same(s.seats[0].run.plan, s.seats[1].run.plan), "both are in the same storm");
        s.seats.forEach((p, i) => {
          const q = was.seats[i]!;
          const other = s.seats[1 - i]!;
          const n = p.lane.landed - q.lane.landed;
          ok(waitingIn(p.lane) <= ATTACK.holds, "no more than the cap is ever coming");
          ok(seatIn(p) || waitingIn(p.lane) === 0, "nothing is coming to somebody out of the storm");
          ok(p.lane.aimed - q.lane.aimed === (seatIn(p) ? other.lane.sent - was.seats[1 - i]!.lane.sent : 0), "a player is sent what the other's gold sent, and nothing else");
          if (!seatIn(p) && waitingIn(q.lane)) dropped += waitingIn(q.lane);
          if (p.lane.streak > q.lane.streak) {
            ok(p.run.plan.cells.some((cell, j) => cell.end === s.tick - 1 && inStrikesWay(j) && !!(p.run.got & (1 << j))), "only gold from a strike's way counts, and as that strike falls");
          }
          if (p.volley && p.volley.at === s.tick) {
            const v = p.volley;
            volleys++;
            marked += v.xs.length;
            ok(n === v.xs.length && n >= 1 && n <= ATTACK.most, "what lands is what is marked, and never more than the most at once");
            ok(v.go - v.at === T.mark && v.end - v.go === T.strike - 1, "each is marked before it strikes");
            const hit = q.lane.waiting[0]!;
            ok(s.tick >= hit.at, "never before its three seconds");
            first.waits.push(s.tick - Math.max(hit.at, q.lane.rested));
            ok(v.xs.every((x, j) => x - T.width / 2 >= 0 && x + T.width / 2 <= STORM_W && (!j || x - v.xs[j - 1]! >= T.width + T.clear)), "the columns are inside the arena, with room between any two");
            ok(Math.floor((v.at - 1) / STORM_THREE_TICKS) === Math.floor((v.end - 1) / STORM_THREE_TICKS), "a volley begins and ends in one storm");
            ok(p.run.plan.threats.every((th) => th.go > v.end + T.around || th.end < v.go - T.around || [STORM_BOLT, STORM_ORB, STORM_RING].includes(th.k)), "none of the storm's walls, sweeps, closing rings or lanes is dangerous around it");
          } else ok(n === 0, "nothing lands unmarked");
          const was2 = q.volley?.at === p.volley?.at ? q.volley?.hit : 0;
          if (p.volley?.hit && !was2) {
            if (p.volley.hit === 1) {
              struck++;
              ok(p.run.hits === q.run.hits + 1 && p.run.cover > 0, "a sent strike costs a hit, and covers like one");
            } else {
              spared++;
              ok(p.run.hits === q.run.hits && stormHitsLeft(p.run) === 1, "the last hit of a storm is never taken by a sent strike");
            }
            ok(p.run.out === 0 && p.run.ended === 0 && p.lane.streak === 0, "a sent strike never puts anybody out, and ends the streak");
          }
        });
      });
    }
  });
  check(bad.size === 0, `whole matches: ${[...bad].join("; ")}`);
  check(volleys > 60 && struck > 5 && spared > 2, `whole matches: enough landed to say so (${volleys} volleys, ${struck} hits, ${spared} spared)`);
  first.waits.sort((p, q) => p - q);
  const q = (f: number) => (first.waits[Math.floor(f * (first.waits.length - 1))]! / 60).toFixed(1);
  check.note(`24 matches: ${volleys} volleys of ${(marked / volleys).toFixed(1)}; after the 3 s they waited ${q(0.5)} s for a gap in the storm in the middle, ${q(0.9)} s at nine in ten; ${struck} cost a hit, ${spared} found a player on their last and only ended a streak`);
}

export function checkRules(check: Checker): void {
  /* The storm is Practice's own, on the room's seed. */
  for (const seed of [3, 77, 4021]) {
    const thumb = new StormThumb(seed, "great");
    let alone = stormInit(seed, "normal", STORM_REV_THREE);
    let equal = true;
    const end = playStorm(seed, [thumb, null], undefined, {
      ...game,
      step: (s: StormLiveState, inputs: readonly (ArcadeInputEvent | null)[]) => {
        alone = stormStep(alone, inputs[0] ?? null);
        const next = game.step(s, inputs);
        equal &&= same(next.seats[0].run, alone);
        return next;
      },
    } as FieldGame<StormLiveState>);
    check(equal && stormScore(end.seats[0].run) === stormScore(alone), `a player nobody attacks (${seed}): every tick is Practice's own run, and its score`);
    const [dealt, plan] = [stormPlan3(seed, "normal"), end.seats[1].run.plan];
    check(same([plan.threats, plan.cells], [dealt.threats, dealt.cells]), `and the other is in the same storm (${seed})`);
  }
  /* Neither seat is better. */
  {
    const thumbs = [new StormThumb(5, "near"), new StormThumb(6, "good")];
    let s = game.init(9, FIELD_SETUP);
    let mirrored = true;
    while (!game.isOver(s)) {
      const inputs = thumbs.map((thumb, i) => { const to = thumb.target(s.seats[i as 0 | 1]); return to ? target(s.tick + 1, to.x, to.y) : null; });
      const next = game.step(s, inputs);
      if (s.tick % 7 === 0 || next.seats.some((p, i) => p.lane !== s.seats[i]!.lane)) mirrored &&= same(stormLiveSwap(next), game.step(stormLiveSwap(s), [inputs[1]!, inputs[0]!]));
      s = next;
    }
    check(mirrored, "the match is the same whichever seat each player has");
  }
  /* Good play: the eight in strikes' way, one more from the second in a row. */
  {
    let s = at(1000, 300);
    const cells = s.seats[0].run.plan.cells;
    const takes = (got: number, from: number, streak: number) => {
      s = game.init(1000, FIELD_SETUP);
      const seat = (g: number): StormSeat => ({ ...s.seats[0], run: run(s.seats[0], { tick: from, got: g, px: 30 * 256, py: 750 * 256, tx: 30, ty: 750, cover: 999 }), lane: { ...NO_ATTACK, streak } });
      return game.step({ tick: from, seats: [seat(got), seat(-1)] }, [null, null]);
    };
    const [calm, one] = [cells[0]!, cells.findIndex((_, i) => inStrikesWay(i))];
    check(takes(1, calm.end, 0).seats[0].lane.sent === 0, "gold in the calm sends nothing");
    check(takes(0, calm.end, 3).seats[0].lane.streak === 3, "and leaving it ends no streak");
    check(takes(1 << one, cells[one]!.end, 0).seats[0].lane.sent === T.worth, `gold from a strike's way sends ${T.worth}`);
    check(takes(1 << one, cells[one]!.end, 1).seats[0].lane.sent === T.worth + ATTACK.streak, `and the next in a row ${T.worth + ATTACK.streak}`);
    const missed = takes(0, cells[one]!.end, 4).seats[0].lane;
    check(missed.sent === 0 && missed.streak === 0, "one burnt by its strike sends nothing and ends the streak");
  }
  /* Taking off, and both at once. */
  {
    const s = at(1000, 500);
    const cell = s.seats[0].run.plan.cells.findIndex((c, i) => inStrikesWay(i) && c.end > 500);
    const end = s.seats[0].run.plan.cells[cell]!.end;
    const coming = attackComes({ ...NO_ATTACK, streak: 1 }, 3, 1, end);
    const ready = (lane = coming): StormLiveState => ({ tick: end, seats: [0, 1].map((i) => ({ ...s.seats[i]!, run: run(s.seats[i]!, { tick: end, got: 1 << cell, cover: 999 }), lane: i ? { ...NO_ATTACK, streak: 1 } : lane })) as unknown as StormLiveState["seats"] });
    const next = game.step(ready(), [null, null]);
    const two = T.worth + ATTACK.streak;
    check(next.seats[0].lane.answered === two && next.seats[0].lane.sent === 0 && waitingIn(next.seats[0].lane) === 3 - two + two, "the same gold takes off what is coming before it sends");
    check(next.seats[1].lane.answered === 0 && next.seats[1].lane.sent === two, "two who take the same gold both count on the same tick, whoever was quicker");
  }
  /* A sent strike and the last hit, and somebody out. */
  {
    const s = at(1000, 900);
    const seat = (down: number): StormLiveState => withSeat(s, { run: run(s.seats[0], { hits: down, down, cover: 0 }), volley: { xs: [Math.max(20, Math.min(STORM_W - 20, s.seats[0].run.px >> 8))], at: s.tick - T.mark, go: s.tick + 1, end: s.tick + T.strike, hit: 0 }, lane: { ...NO_ATTACK, streak: 2 } });
    const a = game.step(seat(0), [null, null]).seats[0];
    check(a.volley?.hit === 1 && a.run.hits === 1 && a.struck === 1 && a.lane.streak === 0 && a.run.cover > 0, "standing in a sent strike costs a hit and the streak");
    const b = game.step(seat(1), [null, null]).seats[0];
    check(b.volley?.hit === 2 && b.run.hits === 1 && !stormIsOut(b.run) && b.lane.streak === 0 && b.run.cover === 0, "with one hit left it costs only the streak");
    const c = game.step(withSeat(s, { lane: attackComes(NO_ATTACK, 4, 1, s.tick - 10), run: run(s.seats[0], { out: 800, down: 2, hits: 2 }) }), [null, null]).seats[0];
    check(waitingIn(c.lane) === 0, "out of a storm, what was still coming is gone");
  }
  /* The order, and the score. */
  {
    const s = game.init(4, FIELD_SETUP);
    const done = (lived: number[], cells: number, hits: number): StormState => run(s.seats[0], { lived, cells, hits, ended: lived[2] === STORM_THREE_TICKS ? 1 : 2, acted: true, endTick: STORM_RUN_TICKS });
    const end = (a: StormState, b: StormState) => withSeat({ ...s, tick: STORM_RUN_TICKS }, { run: a }, { run: b });
    const F = STORM_THREE_TICKS;
    const [whole, most] = [done([F, F, F], 30, 0), done([F, F, F], 20, 1)];
    const win = end(whole, most);
    const result = fieldResult(game, win, []);
    check(game.isOver(win) && result.winner === 0 && game.score(result, 0) === stormScore(whole) && game.score(result, 0) === 200, "more points wins, and a whole storm untouched with every gold is 200");
    check(game.standing(end(most, most)).winner === null, "the same of everything is a draw");
    let found = false;
    for (let t = F - 60; t < F && !found; t++) {
      const [a, b] = [done([F, F, t], 20, 2), done([F, F, t - 1], 20, 2)];
      if (stormScore(a) !== stormScore(b)) continue;
      found = game.standing(end(a, b)).winner === 0 && game.standing(end(b, a)).winner === 1;
    }
    check(found, "level on points, whoever lasted longer wins");
  }
  for (const [name, over] of [["a warning the lines could reach", { delayTicks: ATTACK.warn }], ["a volley that could overlap the next", { mark: ATTACK.rest }]] as const) {
    let refused = false;
    try { stormLiveWith({ ...T, ...over }); } catch { refused = true; }
    check(refused, `tuning: ${name} is refused`);
  }
  check(STORM_THREE_CELLS === 30, "thirty gold a match, as The Storm deals them");
}

/** From every place the storm alone could be outlasted, it still can be with the strikes in it: at the mark, and half a second before they strike. */
export function checkWayOut(check: Checker, full: boolean): void {
  let [n, shut, lateShut, open] = [0, 0, 0, 0];
  for (let seed = 1; seed <= (full ? 120 : 30); seed++) {
    const plan = stormPlan3(seed * 7919, "normal");
    for (let tick = 100 + (seed % 97); tick < STORM_RUN_TICKS; tick += 97) {
      const room = roomFor(plan, tick, ATTACK.most, Math.imul(seed, 2654435761) ^ tick);
      if (!room) continue;
      const w = wayOut(plan, tick, room.xs);
      n++;
      open += w.open;
      shut += w.shut;
      lateShut += w.lateShut;
    }
  }
  check(n > 150 && open > 0, `a way out: enough volleys looked at (${n})`);
  check(shut === 0, `a way out: from every place the storm alone could be outlasted, it still can be as the strikes are marked (${shut} places of ${open} lost)`);
  check(lateShut === 0, `a way out: and still half a second before they strike (${lateShut})`);
  check.note(`${n} volleys on ${full ? 120 : 30} storms: none of the ${open.toLocaleString("en-GB")} places the storm alone could be outlasted from was lost`);
}

/** Scripted players of each kind against each other: even for equals, and the better one wins. */
export function checkFairness(check: Checker, full: boolean): void {
  const count = full ? 40 : 12;
  for (const [a, b] of [["near", "near"], ["good", "good"], ["near", "great"], ["great", "good"], ["good", "average"]] as const) {
    const sum = { won: [0, 0, 0], sent: 0, off: 0, landed: 0, struck: 0, points: [0, 0], out: [0, 0] };
    for (let i = 0; i < count; i++) {
      const s = playStorm(500 + i * 41, [new StormThumb(i * 2 + 1, a), new StormThumb(i * 2 + 2, b)]);
      const { points, winner } = game.standing(s);
      sum.won[winner ?? 2]!++;
      s.seats.forEach((p, seat) => {
        sum.points[seat]! += points[seat]!;
        sum.sent += p.lane.sent;
        sum.off += p.lane.answered;
        sum.landed += p.lane.landed;
        sum.struck += p.struck;
      });
    }
    const each = (v: number) => (v / count / 2).toFixed(1);
    check.note(`${a} v ${b}, ${count} matches: won ${sum.won[0]}, lost ${sum.won[1]}, drawn ${sum.won[2]}; points ${sum.points.map((p) => Math.round(p / count)).join(" and ")}; each sent ${each(sum.sent)}, took off ${each(sum.off)}, had ${each(sum.landed)} land and was hit by ${each(sum.struck)}`);
    if (a === b) check(Math.abs(sum.won[0]! - sum.won[1]!) <= 2 * Math.sqrt(count) + 1, `${a} against ${b}: neither seat wins more than chance (${sum.won[0]}-${sum.won[1]})`);
    else check(sum.won[0]! >= 0.6 * count, `${a} against ${b}: the better player wins most (${sum.won[0]} of ${count})`);
    if (a === "near" && b === "near") check(sum.sent / count / 2 >= 15 && sum.off > 0 && sum.landed / count / 2 >= 4, "two sharp players trade all the way through");
  }
}
