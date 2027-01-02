/**
 * The Storm for two, stormLiveRev 1 (2 Jan 2027; docs/live/games/storm.md): the same three storms for both from the seed, each
 * player in their own arena, and Trade between them (../kit/attack.ts). Gold taken from a strike's way sends lightning to the
 * other player, who sees it coming for three seconds and can take it off the same way.
 *
 * Each arena is The Storm's own step (arcade/storm.ts, stormRev 3, Normal), imported and unchanged: with nobody attacking it is
 * Practice's own run, tick for tick. This file adds only what passes between the two. The game's three things:
 *
 *  - good play: a cell taken from a strike's way (eight a storm), told as that strike falls. One of them burning untaken, or any
 *    hit, ends the streak; the two in each storm's calm do neither.
 *  - what is sent: one column of lightning each, at places from the seed, never aimed. They come down together where the
 *    storm leaves room (`roomFor`), marked on the ground first, with a way out between any two.
 *  - how it is drawn arriving: arena.renderer.ts.
 *
 * A sent strike costs a hit like any other, but never the last one of a storm: then it only ends the streak.
 */
import { inputRange, rngBelow, type ArcadeInputEvent } from "@/lib/arcade/engine";
import {
  stormChecksum, stormInit, stormIsOut, stormPartsSum, stormStep, stormSurvived, stormWindowFrom, STORM_BOLT, STORM_COVER_TICKS, STORM_H, STORM_INPUT_TARGET, STORM_ORB, STORM_REV_THREE, STORM_RING, STORM_RUN_TICKS,
  STORM_SPARK_R, STORM_THREE_CALM, STORM_THREE_CELLS_A_STORM, STORM_THREE_TICKS, STORM_W, type StormPlan, type StormState,
} from "@/lib/arcade/storm";
import type { FieldGame } from "../../field/game";
import { ATTACK, attackComes, attackDue, attackLands, attackMiss, attackPlay, attackSums, checkAttack, NO_ATTACK, type AttackLane } from "../kit/attack";
import { STORM_LIVE_TUNING, type StormLiveTuning } from "./tuning";

export const STORM_LIVE_REV = 1;

/** Sent lightning in an arena: the columns' middles (px), the ticks it was marked, strikes from and strikes to. */
export interface Volley {
  xs: readonly number[];
  at: number;
  go: number;
  end: number;
  /** 1 it cost a hit, 2 it only ended the streak (the last hit of a storm is never taken); 0 not touched. */
  hit: 0 | 1 | 2;
}
export interface StormSeat {
  /** The Storm's own state. */
  run: StormState;
  lane: AttackLane;
  /** The newest volley, kept until the next. */
  volley: Volley | null;
  /** The stream its places come from, the same for both seats: the nth volley falls alike for either, wherever the storm allows it. */
  places: number;
  /** Hits taken from sent lightning. */
  struck: number;
}
export interface StormLiveState {
  tick: number;
  seats: readonly [StormSeat, StormSeat];
}

/** Whether a dealt cell counts as good play: the eight a storm dealt in strikes' way, not the two in its calm. */
export const inStrikesWay = (cell: number): boolean => cell % STORM_THREE_CELLS_A_STORM >= 2;
/** Still in this storm, so that it can play and be played at. */
export const seatIn = ({ run }: StormSeat): boolean => !run.ended && !stormIsOut(run);

/** The storm's calm opening: its first threat's own warning is not before this, so nothing sent strikes before it either. */
const OPENS = 84;
/** Does a column (by its middle, px) touch the spark there? */
export const inColumn = (x: number, px: number, T: StormLiveTuning = STORM_LIVE_TUNING): boolean => Math.abs(px - x * 256) <= (T.width / 2 + STORM_SPARK_R) * 256;

/**
 * Where up to `n` strikes marked on this tick come down, as many as the storm leaves room for, or null for none: inside one storm, with
 * none of its walls, sweeps, closing rings or lanes dangerous around then, each clear of the others and of the storm's own lightning.
 * live-storm-check proves that whoever could outlast the storm alone from there still can.
 */
export function roomFor(plan: StormPlan, tick: number, n: number, rng: number, T: StormLiveTuning = STORM_LIVE_TUNING): { xs: number[]; rng: number } | null {
  const go = tick + T.mark;
  const end = go + T.strike - 1;
  const into = (tick - 1) % STORM_THREE_TICKS;
  if (n <= 0 || tick < 1 || into + 1 + T.mark < OPENS || into + T.mark + T.strike > STORM_THREE_TICKS - STORM_THREE_CALM) return null;
  /** Where no column may reach, px. */
  const off: [number, number][] = [];
  for (let i = stormWindowFrom(plan, go - T.around); i < plan.threats.length; i++) {
    const th = plan.threats[i]!;
    if (th.t0 > end + T.around) break;
    if (th.go > end + T.around || th.end < go - T.around) continue;
    if (th.k === STORM_ORB || th.k === STORM_RING) continue;
    if (th.k !== STORM_BOLT) return null;
    off.push([(th.x >> 8) - (th.w >> 1) - T.clear, (th.x >> 8) + (th.w >> 1) + T.clear]);
  }
  const xs: number[] = [];
  const half = T.width / 2;
  let state = rng;
  for (let tries = 0; tries < 24 && xs.length < n; tries++) {
    const d = rngBelow(state, STORM_W - T.width + 1);
    state = d.state;
    const x = half + d.value;
    if (xs.every((o) => Math.abs(o - x) >= T.width + T.clear) && off.every(([from, to]) => x + half <= from || x - half >= to)) xs.push(x);
  }
  return xs.length ? { xs: xs.sort((p, q) => p - q), rng: state } : null;
}

/** The game on a set of numbers. */
export function stormLiveWith(T: StormLiveTuning): FieldGame<StormLiveState> {
  checkAttack(ATTACK, T.delayTicks);
  if (ATTACK.rest < T.mark + T.strike) throw new Error("stormlive: a volley must be over before the next may land");

  const turn = (seat: StormSeat, input: ArcadeInputEvent | null, tick: number): { seat: StormSeat; send: number } => {
    const was = seat.run;
    if (was.ended) return { seat, send: 0 };
    let run = stormStep(was, input);
    let { lane, volley, places, struck } = seat;
    let send = 0;
    // The strike the gold lay under falls now: for whoever took it, it goes to the other player. Both are told on the same tick,
    // so the quicker of two who took the same cell has no edge, and it is the next gold that answers.
    run.plan.cells.forEach((cell, c) => {
      if (!inStrikesWay(c) || cell.end !== tick - 1) return;
      if (!(run.got & (1 << c))) return void (lane = attackMiss(lane));
      const play = attackPlay(lane, T.worth);
      lane = play.lane;
      send += play.send;
    });
    if (run.hits > was.hits) lane = attackMiss(lane);
    if (run.ended || stormIsOut(run)) {
      // Out of the storm: what was still coming is gone, so the next one starts clear.
      return { seat: { ...seat, run, lane: lane.waiting.length ? { ...lane, waiting: [] } : lane }, send };
    }
    if (volley && !volley.hit && tick >= volley.go && tick <= volley.end && run.cover === 0 && volley.xs.some((x) => inColumn(x, run.px, T))) {
      lane = attackMiss(lane);
      const down = (run.down ?? 0) + 1;
      if (down < run.lv.hits) {
        struck++;
        run = { ...run, hits: run.hits + 1, down, cover: STORM_COVER_TICKS, hitTick: tick, pops: [...run.pops.slice(-7), { t: tick, k: 1, x: run.px >> 8, y: run.py >> 8 }] };
        volley = { ...volley, hit: 1 };
      } else volley = { ...volley, hit: 2 };
    }
    // `due` counts what may land whatever the storm does; the storm's own gaps are then this game's room for it.
    const due = attackDue(lane, tick, true, ATTACK.most);
    const room = due ? roomFor(run.plan, tick, due, places, T) : null;
    if (room) {
      lane = attackLands(lane, room.xs.length, tick);
      volley = { xs: room.xs, at: tick, go: tick + T.mark, end: tick + T.mark + T.strike - 1, hit: 0 };
      places = room.rng;
    }
    return { seat: { run, lane, volley, places, struck }, send };
  };

  const points = (s: StormSeat): number => stormPartsSum(s.run);
  return {
    id: "stormlive", rev: STORM_LIVE_REV, seats: 2, oneLevel: true, runTicks: STORM_RUN_TICKS, delayTicks: T.delayTicks, late: "latest", sendMs: 50,
    inputRanges: [inputRange(STORM_INPUT_TARGET, [0, STORM_W], [0, STORM_H])],
    init: (seed) => {
      const seat = (): StormSeat => ({ run: stormInit(seed, "normal", STORM_REV_THREE), lane: NO_ATTACK, volley: null, places: (seed ^ 0x2f6b91d3) | 0, struck: 0 });
      return { tick: 0, seats: [seat(), seat()] };
    },
    step: (s, inputs) => {
      if (s.seats.every((p) => p.run.ended)) return s;
      const tick = s.tick + 1;
      const a = turn(s.seats[0], inputs[0] ?? null, tick);
      const b = turn(s.seats[1], inputs[1] ?? null, tick);
      // Nobody out of a storm is sent anything, and what had nobody to go to was never sent.
      const after = (me: typeof a, other: typeof a, from: number): StormSeat => {
        let { lane } = me.seat;
        if (me.send && !seatIn(other.seat)) lane = { ...lane, sent: lane.sent - me.send };
        if (other.send && seatIn(me.seat)) lane = attackComes(lane, other.send, from, tick);
        return lane === me.seat.lane ? me.seat : { ...me.seat, lane };
      };
      return { tick, seats: [after(a, b, 1), after(b, a, 0)] };
    },
    isOver: (s) => s.seats.every((p) => p.run.ended !== 0),
    // The Storm's own points, then who lasted longer over the three storms, then a draw.
    standing: ({ seats: [a, b] }) => {
      const lead = points(a) - points(b) || stormSurvived(a.run) - stormSurvived(b.run);
      return { points: [points(a), points(b)], winner: lead === 0 ? null : lead > 0 ? 0 : 1 };
    },
    score: (result, seat) => result.points[seat]!,
    sums: (s) => [
      s.tick,
      ...s.seats.flatMap((p) => [stormChecksum(p.run), p.places, p.struck, ...attackSums(p.lane), ...(p.volley ? [p.volley.at, p.volley.hit, ...p.volley.xs] : [0])]),
    ],
  };
}

export const stormLiveGame = stormLiveWith(STORM_LIVE_TUNING);
/** The match with the seats swapped: what the other player sees. */
export const stormLiveSwap = (s: StormLiveState): StormLiveState => {
  const turn = (p: StormSeat): StormSeat => (p.lane.waiting.length ? { ...p, lane: { ...p.lane, waiting: p.lane.waiting.map((h) => ({ ...h, from: 1 - h.from })) } } : p);
  return { ...s, seats: [turn(s.seats[1]), turn(s.seats[0])] };
};
