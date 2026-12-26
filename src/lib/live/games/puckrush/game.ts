/**
 * Puck Rush live, puckRushLiveRev 1 (24 Dec 2026; docs/gameplay/games/puckrush.md "Live", Trial): open air hockey. Two
 * players on one table with one puck, each with a stick that follows the thumb and strikes the puck. First to five goals,
 * or ahead at 60 seconds; level is a draw, except in a decider, where the next goal wins (still level after another minute, it
 * is a draw after all). No keeper, obstacles or powers.
 *
 * A prototype: no room, practice or rated game deals it, and Puck Rush itself (src/lib/arcade/puckrush.ts) is untouched.
 * The table, the pieces' sizes and the strike are puckRev 3's: the stick goes where the thumb is on that very tick, at
 * most `stickMax` of the way, and the puck leaves along the line from the stick's centre through its own, as fast as the
 * stick was moving into it.
 *
 * One frame for the puck: x across, y along the table, seat 0's end at -PR_HL and seat 1's at +PR_HL. Each stick, and
 * each input, is in its own player's frame (their end at the bottom), so both seats' inputs have the same ranges and one
 * piece of code moves both. Turning the table half way round and swapping the seats gives exactly the turned match
 * (`puckRushLiveTurn`; live-puck-rush-check), so neither end has an edge.
 *
 * A stick's centre stops one stick and one puck short of halfway, so a puck in one half can only ever be touched by the
 * player whose half it is: no contact is ever disputed, whatever either player's connection does.
 */
import { clampInt, inputRange, isqrt, rngBelow, TICKS_PER_SECOND, type ArcadeInputEvent } from "@/lib/arcade/engine";
import { PR3_TRIAL, PR_HL, PR_HW, PR_INPUT_STICK, PR_PR, PR_U } from "@/lib/arcade/puckrush";
import type { FieldGame, FieldSetup } from "../../field/game";
import { PUCK_RUSH_LIVE_TUNING, type PuckRushLiveTuning } from "./tuning";

export const PUCK_RUSH_LIVE_REV = 1;
/** The input: where the thumb wants the stick (a across, b along, the player's own frame) and whether it is touching (c). */
export const PUCK_RUSH_LIVE_INPUT = PR_INPUT_STICK;

const u = (n: number): number => Math.round(n * PR_U);
const trunc = Math.trunc;
/** Stick centre to puck centre as they touch. */
export const PUCK_RUSH_LIVE_REACH = PR3_TRIAL.stickR + PR_PR;
const R = PUCK_RUSH_LIVE_REACH;
const SIDE = PR_HW - PR_PR;
const END = PR_HL - PR_PR;
/** Slower than this a puck stops (puckRev 3's). */
const STOP_SPEED = u(0.0025);
/** A rail is heard only when the puck meets it faster than this (puckRev 3's). */
const RAIL_HEARD = u(0.008);

/** Where a stick's centre may go, in its player's frame, on a set of numbers. */
export const puckRushLiveReach = (T: PuckRushLiveTuning): { x: number; low: number; high: number } => ({ x: u(T.stickX), low: -u(T.stickBack), high: -R });
/** A puck scores when its centre crosses the goal line inside this (puckrush.ts prMouth: what the renderer leaves open). */
export const puckRushLiveMouth = (T: PuckRushLiveTuning): number => u(T.goalHalf) - (PR_PR >> 1);

/** In play; a goal being shown; a puck dropping onto its spot. */
export const PUCK_RUSH_LIVE_PLAY = 0;
export const PUCK_RUSH_LIVE_GOAL = 1;
export const PUCK_RUSH_LIVE_SERVE = 2;

/** One player's stick, in their own frame. */
export interface PuckRushLiveStick {
  x: number;
  y: number;
  /** Where the thumb wants it, and whether it is touching. */
  tx: number;
  ty: number;
  on: number;
  /** Its moves of the last two ticks. */
  m1x: number;
  m1y: number;
  m2x: number;
  m2y: number;
}

export interface PuckRushLiveState {
  tick: number;
  rng: number;
  phase: number;
  /** The tick a goal's show or a serve ends on (0 in play). */
  until: number;
  /** The seat the puck is served to (the next serve's, while a goal is shown). */
  serveTo: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  sticks: readonly [PuckRushLiveStick, PuckRushLiveStick];
  goals: readonly [number, number];
  /** The half the puck is in, by seat, and the tick it came in. */
  side: number;
  since: number;
  /** 1 in a decider: level at the end plays on until the next goal. */
  decider: number;
  /** For the picture and the sounds: strikes by each seat, the last one's tick and force, and rails met. */
  hits: readonly [number, number];
  hitTick: number;
  hitV: number;
  rails: number;
}

interface Puck {
  x: number;
  y: number;
  vx: number;
  vy: number;
}
/** A stick's move this tick, and its speed as the puck feels it. */
interface Move {
  x: number;
  y: number;
  dx: number;
  dy: number;
  ux: number;
  uy: number;
}

/** The puck seen from a seat's own end, or back again. `|| 0` keeps a turned zero a plain 0, never -0. */
function turnPuck(p: Puck, seat: number): void {
  if (seat === 0) return;
  p.x = -p.x || 0;
  p.y = -p.y || 0;
  p.vx = -p.vx || 0;
  p.vy = -p.vy || 0;
}

const stickSums = (k: PuckRushLiveStick): number[] => [k.x, k.y, k.tx, k.ty, k.on, k.m1x, k.m1y, k.m2x, k.m2y];

/** The game on a set of numbers: the dealt ones (`puckRushLiveGame`), or others to try (scripts/live-puck-rush-play.ts). */
export function puckRushLiveWith(T: PuckRushLiveTuning): FieldGame<PuckRushLiveState> {
  const STICK_MAX = u(T.stickMax);
  const PUCK_MAX = u(T.puckMax);
  const S = puckRushLiveReach(T);
  const MOUTH = puckRushLiveMouth(T);
  const fullTicks = T.seconds * TICKS_PER_SECOND;
  const runTicks = fullTicks + T.extraSeconds * TICKS_PER_SECOND;

  const restStick = (): PuckRushLiveStick => ({ x: 0, y: -u(T.stickRest), tx: 0, ty: -u(T.stickRest), on: 0, m1x: 0, m1y: 0, m2x: 0, m2y: 0 });

  /** The next puck, dropping onto a seeded spot in `serveTo`'s half: the same choice from either end. */
  function serve(s: PuckRushLiveState, ticks: number): PuckRushLiveState {
    const spot = rngBelow(s.rng, 2 * u(T.serveX) + 1);
    const p: Puck = { x: spot.value - u(T.serveX), y: -u(T.serveBack), vx: 0, vy: 0 };
    turnPuck(p, s.serveTo);
    return { ...s, ...p, rng: spot.state, phase: PUCK_RUSH_LIVE_SERVE, until: s.tick + ticks, side: s.serveTo, since: s.tick + ticks };
  }

  function init(seed: number, setup: FieldSetup): PuckRushLiveState {
    const first = rngBelow((seed ^ 0x50754c56) | 0, 2);
    return serve({
      tick: 0, rng: first.state, phase: PUCK_RUSH_LIVE_SERVE, until: 0, serveTo: first.value, x: 0, y: 0, vx: 0, vy: 0, sticks: [restStick(), restStick()],
      goals: [0, 0], side: first.value, since: 0, decider: setup.decider ? 1 : 0, hits: [0, 0], hitTick: -999, hitV: 0, rails: 0,
    }, T.firstServeTicks);
  }

  const isOver = (s: PuckRushLiveState): boolean => {
    const [a, b] = s.goals;
    if (a >= T.winGoals || b >= T.winGoals || s.tick >= runTicks) return true;
    return s.tick >= fullTicks && !(s.decider && a === b);
  };

  /** Straight at the thumb, up to the stick's top speed (puckrush.ts moveStick; the speed felt is averaged over two ticks,
   *  because touch screens report a steady thumb unevenly). */
  function moveOf(k: PuckRushLiveStick): Move {
    let dx = k.on ? k.tx - k.x : 0;
    let dy = k.on ? k.ty - k.y : 0;
    const d = isqrt(dx * dx + dy * dy);
    if (d > STICK_MAX) {
      dx = trunc((dx * STICK_MAX) / d);
      dy = trunc((dy * STICK_MAX) / d);
    }
    const moving = k.m1x !== 0 || k.m1y !== 0 || k.m2x !== 0 || k.m2y !== 0;
    return { x: k.x, y: k.y, dx, dy, ux: moving ? trunc((dx + k.m1x) / 2) : dx, uy: moving ? trunc((dy + k.m1y) / 2) : dy };
  }

  /**
   * The stick in the puck's way this tick (puckrush.ts meetStick): from 128ths `from` of the tick on, the instant they meet,
   * the puck takes the strike. `p` holds where the puck would have started the tick on the line it is now on. Answers with
   * that instant and the strike's force, or null.
   */
  function meet(p: Puck, m: Move, from: number): { k: number; hit: number } | null {
    const gap = (k: number): [number, number] => [p.x + trunc((p.vx * k) / 128) - m.x - trunc((m.dx * k) / 128), p.y + trunc((p.vy * k) / 128) - m.y - trunc((m.dy * k) / 128)];
    const near = (k: number): boolean => {
      const [gx, gy] = gap(k);
      return gx * gx + gy * gy < R * R;
    };
    let k = from;
    while (!near(k)) {
      if (k === 128) return null;
      k = Math.min(128, k + 8);
    }
    for (let step = 4; step; step >>= 1) if (k - step >= from && near(k - step)) k -= step;
    let [nx, ny] = gap(k);
    if (!nx && !ny) ny = R;
    const d = Math.max(1, isqrt(nx * nx + ny * ny));
    const px = p.x + trunc((p.vx * k) / 128);
    const py = p.y + trunc((p.vy * k) / 128);
    const into = trunc(((m.ux - p.vx) * nx + (m.uy - p.vy) * ny) / d);
    if (into <= 0) return { k, hit: 0 };
    const hit = trunc((into * (16 + T.bounce)) / 16);
    p.vx += trunc((hit * nx) / d);
    p.vy += trunc((hit * ny) / d);
    const v = isqrt(p.vx * p.vx + p.vy * p.vy);
    if (v > PUCK_MAX) {
      p.vx = trunc((p.vx * PUCK_MAX) / v);
      p.vy = trunc((p.vy * PUCK_MAX) / v);
    }
    // Rounded as solo rounds it, so a strike here is exactly a strike there.
    p.x = px + trunc((p.vx * (128 - k)) / 128) - p.vx;
    p.y = py + trunc((p.vy * (128 - k)) / 128) - p.vy;
    return { k, hit };
  }

  /** A puck still inside a stick's reach is put at its edge. */
  function clear(p: Puck, x: number, y: number): void {
    const ex = p.x - x;
    const ey = p.y - y;
    const e2 = ex * ex + ey * ey;
    if (e2 >= R * R) return;
    const e = Math.max(1, isqrt(e2));
    p.x = x + (e2 ? trunc((ex * R) / e) : 0);
    p.y = y + (e2 ? trunc((ey * R) / e) : R);
  }

  /** The stick held off a puck that a rail holds; at the edge of its own half, the puck slides out along the rail instead. */
  function squeeze(p: Puck, at: { x: number; y: number }): void {
    const gx = p.x - at.x;
    const gy = p.y - at.y;
    const g2 = gx * gx + gy * gy;
    if (g2 >= R * R || g2 === 0) return;
    const g = isqrt(g2);
    at.x = clampInt(p.x - trunc((gx * R) / g), -S.x, S.x);
    at.y = clampInt(p.y - trunc((gy * R) / g), S.low, S.high);
    const free = (): boolean => (p.x - at.x) * (p.x - at.x) + (p.y - at.y) * (p.y - at.y) >= R * R;
    const beside = (o: number): number => isqrt(Math.max(0, R * R - o * o)) + 1;
    // In its own goal's mouth the posts hold it instead of the sides, and it can be pushed on to the line.
    const [side, end] = p.y < -END ? [MOUTH - 1, PR_HL] : [SIDE, END];
    if (!free() && Math.abs(p.x) < side) p.x = clampInt(at.x + (p.x < at.x ? -1 : 1) * beside(p.y - at.y), -side, side);
    if (!free()) p.y = Math.max(-end, at.y + (p.y < at.y ? -1 : 1) * beside(p.x - at.x));
  }

  const dragged = (v: number): number => (v === 0 ? 0 : v - (trunc(v / T.drag) || Math.sign(v)));
  const railed = (v: number): number => -trunc((v * T.railKeep) / 16) || 0;

  /** One tick of the puck and both sticks. Changes `p` and `at`; answers with what happened. */
  function play(p: Puck, moves: readonly [Move, Move], at: readonly [{ x: number; y: number }, { x: number; y: number }]): { hit: [number, number]; rails: number; goalIn: number } {
    const hit: [number, number] = [0, 0];
    let rails = 0;
    // The player whose half the puck is in meets it first; if it crosses halfway within the tick, the other may meet it next.
    const first = p.y < 0 || (p.y === 0 && p.vy < 0) ? 0 : 1;
    const pocket = Math.abs(p.y) > END;
    let from = 0;
    for (const seat of [first, 1 - first]) {
      turnPuck(p, seat);
      const met = meet(p, moves[seat]!, from);
      turnPuck(p, seat);
      if (!met) continue;
      from = met.k;
      hit[seat] = met.hit;
    }
    p.x += p.vx;
    p.y += p.vy;
    for (const seat of [first, 1 - first]) {
      turnPuck(p, seat);
      clear(p, at[seat]!.x, at[seat]!.y);
      turnPuck(p, seat);
    }
    p.vx = dragged(p.vx);
    p.vy = dragged(p.vy);
    // The sides; and inside a goal's mouth, its posts.
    const posts = pocket && Math.abs(p.y) > END;
    const lim = posts ? MOUTH - 1 : SIDE;
    if (Math.abs(p.x) > lim) {
      const way = p.x > 0 ? 1 : -1;
      p.x = way * (posts ? lim : 2 * lim) - (posts ? 0 : p.x);
      if (p.vx * way > 0) {
        if (Math.abs(p.vx) > RAIL_HEARD) rails++;
        p.vx = railed(p.vx);
      }
    }
    // The ends: into the mouth it runs on to the line; elsewhere the rail.
    if (Math.abs(p.y) > END) {
      const way = p.y > 0 ? 1 : -1;
      if (Math.abs(p.x) < MOUTH) {
        if (Math.abs(p.y) >= PR_HL) return { hit, rails, goalIn: way > 0 ? 1 : 0 };
      } else {
        p.y = way * 2 * END - p.y;
        if (p.vy * way > 0) {
          if (Math.abs(p.vy) > RAIL_HEARD) rails++;
          p.vy = railed(p.vy);
        }
      }
    }
    for (const seat of [first, 1 - first]) {
      turnPuck(p, seat);
      squeeze(p, at[seat]!);
      turnPuck(p, seat);
    }
    if (Math.abs(p.vx) + Math.abs(p.vy) < STOP_SPEED) p.vx = p.vy = 0;
    return { hit, rails, goalIn: -1 };
  }

  function step(s: PuckRushLiveState, inputs: readonly (ArcadeInputEvent | null)[]): PuckRushLiveState {
    if (isOver(s)) return s;
    const tick = s.tick + 1;
    const held = [0, 1].map((seat) => {
      const k = s.sticks[seat]!;
      const e = inputs[seat];
      return e && e.k === PUCK_RUSH_LIVE_INPUT ? { ...k, tx: clampInt(e.a, -S.x, S.x), ty: clampInt(e.b, S.low, S.high), on: e.c ? 1 : 0 } : k;
    });
    const moves: [Move, Move] = [moveOf(held[0]!), moveOf(held[1]!)];
    const at: [{ x: number; y: number }, { x: number; y: number }] = [{ x: moves[0].x + moves[0].dx, y: moves[0].y + moves[0].dy }, { x: moves[1].x + moves[1].dx, y: moves[1].y + moves[1].dy }];
    const p: Puck = { x: s.x, y: s.y, vx: s.vx, vy: s.vy };
    let next: PuckRushLiveState = { ...s, tick };

    if (s.phase === PUCK_RUSH_LIVE_PLAY) {
      const { hit, rails, goalIn } = play(p, moves, at);
      Object.assign(next, p, { rails: s.rails + rails, hits: [s.hits[0] + (hit[0] ? 1 : 0), s.hits[1] + (hit[1] ? 1 : 0)] });
      if (hit[0] || hit[1]) Object.assign(next, { hitTick: tick, hitV: Math.max(hit[0], hit[1]) });
      const side = p.y < 0 ? 0 : p.y > 0 ? 1 : s.side;
      if (side !== s.side) Object.assign(next, { side, since: tick });
      if (goalIn >= 0) {
        const goals: [number, number] = goalIn === 0 ? [s.goals[0], s.goals[1] + 1] : [s.goals[0] + 1, s.goals[1]];
        Object.assign(next, { goals, phase: PUCK_RUSH_LIVE_GOAL, until: tick + T.goalTicks, serveTo: goalIn });
      } else if (tick - next.since >= T.holdTicks) next = serve({ ...next, serveTo: 1 - next.side }, T.serveTicks);
    } else if (tick >= s.until) {
      if (s.phase === PUCK_RUSH_LIVE_GOAL) next = serve(next, T.serveTicks);
      else {
        // It lands beside a stick already standing there, never under it.
        turnPuck(p, s.serveTo);
        clear(p, at[s.serveTo]!.x, at[s.serveTo]!.y);
        squeeze(p, at[s.serveTo]!);
        turnPuck(p, s.serveTo);
        Object.assign(next, p, { phase: PUCK_RUSH_LIVE_PLAY, until: 0 });
      }
    }
    const after = (seat: number): PuckRushLiveStick => {
      const was = s.sticks[seat]!;
      return { ...held[seat]!, ...at[seat]!, m1x: at[seat]!.x - was.x, m1y: at[seat]!.y - was.y, m2x: was.m1x, m2y: was.m1y };
    };
    return { ...next, sticks: [after(0), after(1)] };
  }

  return {
    id: "puckrushlive", rev: PUCK_RUSH_LIVE_REV, seats: 2, oneLevel: true, runTicks, delayTicks: T.delayTicks, late: "latest", sendMs: 50,
    inputRanges: [inputRange(PUCK_RUSH_LIVE_INPUT, [-S.x, S.x], [S.low, S.high], [0, 1])],
    init, step, isOver,
    standing: ({ goals: [a, b] }) => ({ points: [a, b], winner: a === b ? null : a > b ? 0 : 1 }),
    // An equal share of 200 a goal, so the target is 200. The match decides the winner, not this.
    score: (result, seat) => trunc((200 * clampInt(result.points[seat]!, 0, T.winGoals)) / T.winGoals),
    sums: (s) => [
      s.tick, s.rng, s.phase, s.until, s.serveTo, s.x, s.y, s.vx, s.vy, ...stickSums(s.sticks[0]), ...stickSums(s.sticks[1]), ...s.goals, s.side, s.since, s.decider, ...s.hits, s.hitTick, s.hitV, s.rails,
    ],
  };
}

export const puckRushLiveGame = puckRushLiveWith(PUCK_RUSH_LIVE_TUNING);

/** The match turned half way round with the seats swapped: what seat 1 sees (and the fairness proof's mirror). */
export function puckRushLiveTurn(s: PuckRushLiveState): PuckRushLiveState {
  const p: Puck = { x: s.x, y: s.y, vx: s.vx, vy: s.vy };
  turnPuck(p, 1);
  return { ...s, ...p, serveTo: 1 - s.serveTo, side: 1 - s.side, sticks: [s.sticks[1], s.sticks[0]], goals: [s.goals[1], s.goals[0]], hits: [s.hits[1], s.hits[0]] };
}
