/**
 * Rally live, rallyLiveRev 1 (24 Dec 2026; docs/gameplay/games/rally.md "Live proposal", Trial): a mirrored court, a paddle
 * at each end and one shared ball. Spin and speed build until a player misses; the other takes the point, the speed resets
 * and the player who missed is served to, with the clock running. First to five, or leading at 60 seconds; level is a draw,
 * except in a decider, where the next point wins (still level after another
 * minute, it is a draw after all). No bumpers, gold or powers.
 *
 * Rally itself (src/lib/arcade/rally.ts, rallyAttack.ts) is untouched. The paddle's feel is Rally's: the contact point alone
 * sets the angle, a swipe kicks the ball its way and curves it back (rallyRev 12's spin, the same constants).
 *
 * The court is one frame for everybody: seat 0 defends the bottom, seat 1 the top. Each phone turns the picture half
 * way round for seat 1 (`rallyLiveTurn`), so both players see their own end at the bottom. Turning the state half way
 * round and swapping the seats gives exactly the turned match (live-rally-check), so neither end has an edge.
 */
import { ARCADE_INPUT_DRAG, clampInt, inputRange, isqrt, rngBelow, setLength, TICKS_PER_SECOND, type ArcadeInputEvent } from "@/lib/arcade/engine";
import {
  RALLY_MIN_VY, RALLY_PADDLE_LIFT, RALLY_SPEED_START, RALLY_V10_H, RALLY_V10_W, RALLY_V11_SPIN_DECAY, RALLY_V11_SPIN_END, RALLY_V11_STEEP, RALLY_V12_KICK_DEN,
  RALLY_V12_KICK_NUM, RALLY_V16_BALL_R, RALLY_WALL, rallyCurveSpinFrom,
} from "@/lib/arcade/rally";
import type { FieldGame, FieldSetup } from "../../field/game";
import { RALLY_LIVE_TUNING, type RallyLiveTuning } from "./tuning";

export const RALLY_LIVE_REV = 1;
export const RALLY_LIVE_W = RALLY_V10_W;
export const RALLY_LIVE_H = RALLY_V10_H;
export const RALLY_LIVE_BALL_R = RALLY_V16_BALL_R;
export const RALLY_LIVE_WALL = RALLY_WALL;
/** Each paddle's face, px from the top of the court: seat 0's near the bottom, seat 1's the mirror of it. */
export const RALLY_LIVE_FACES = [RALLY_LIVE_H - RALLY_PADDLE_LIFT, RALLY_PADDLE_LIFT] as const;

export interface RallyLiveState {
  tick: number;
  rng: number;
  /** Each seat's paddle centre, whole px, and its smoothed speed (1/256 px a tick). */
  paddle: readonly [number, number];
  pv: readonly [number, number];
  x: number;
  y: number;
  vx: number;
  vy: number;
  spin: number;
  speed: number;
  /** The tick the ball is served on (0 while it is in play), and the seat it is served towards. */
  serveAt: number;
  serveTo: number;
  points: readonly [number, number];
  /** Returns in this rally, and each seat's in the match. */
  rally: number;
  returns: readonly [number, number];
  /** 1 in a decider: level at the end plays on until the next point. */
  decider: number;
}

const R = RALLY_LIVE_BALL_R * 256;
const CX = Math.trunc(RALLY_LIVE_W / 2);
const CY = Math.trunc(RALLY_LIVE_H / 2);

/** +1 for seat 0 (the ball comes to it down the court), -1 for seat 1. */
const towards = (seat: number): 1 | -1 => (seat === 0 ? 1 : -1);

/** A velocity never flatter than the tuning's steepest share, its speed kept. */
function steep(vx: number, vy: number, speed: number, steepest: number): { vx: number; vy: number } {
  const out = setLength(vx, vy, speed);
  const floor = Math.max(RALLY_MIN_VY, Math.trunc((speed * steepest) / 256));
  if (Math.abs(out.vy) >= floor) return out;
  const side = isqrt(speed * speed - floor * floor);
  return { vx: out.vx < 0 ? -side : side, vy: out.vy < 0 ? -floor : floor };
}

/** Extra time's top speed: still under one ball a quarter-tick, so the ball can't pass through a paddle. */
export const RALLY_LIVE_EXTRA_CAP = 8000;

/** The game on a set of numbers: the dealt ones (`rallyLiveGame`), or others to try (scripts/live-rally-play.ts). */
export function rallyLiveWith(T: RallyLiveTuning): FieldGame<RallyLiveState> {
  const HALF = Math.trunc(T.paddleW / 2);
  const fullTicks = T.seconds * TICKS_PER_SECOND;
  const runTicks = fullTicks + T.extraSeconds * TICKS_PER_SECOND;

  const init = (seed: number, setup: FieldSetup): RallyLiveState => {
    const first = rngBelow((seed ^ 0x2a11711e) | 0, 2);
    return {
      tick: 0, rng: first.state, paddle: [CX, CX], pv: [0, 0], x: CX * 256, y: CY * 256, vx: 0, vy: 0, spin: 0, speed: T.startSpeed,
      serveAt: T.firstServeTicks, serveTo: first.value, points: [0, 0], rally: 0, returns: [0, 0], decider: setup.decider ? 1 : 0,
    };
  };

  const isOver = (s: RallyLiveState): boolean => {
      const [a, b] = s.points;
      if (a >= T.winPoints || b >= T.winPoints || s.tick >= runTicks) return true;
      return s.tick >= fullTicks && !(s.decider && a === b);
    };

  const step = (s: RallyLiveState, inputs: readonly (ArcadeInputEvent | null)[]): RallyLiveState => {
    if (isOver(s)) return s;
    const tick = s.tick + 1;
    const paddle: [number, number] = [s.paddle[0], s.paddle[1]];
    const pv: [number, number] = [s.pv[0], s.pv[1]];
    for (const seat of [0, 1] as const) {
      const input = inputs[seat];
      if (input && input.k === ARCADE_INPUT_DRAG) paddle[seat] = clampInt(input.a, RALLY_WALL + HALF, RALLY_LIVE_W - RALLY_WALL - HALF);
      pv[seat] = Math.trunc((3 * s.pv[seat] + 256 * (paddle[seat] - s.paddle[seat])) / 4);
    }
    const next: RallyLiveState = { ...s, tick, paddle, pv };

    if (s.serveAt > 0) {
      if (tick < s.serveAt) return next;
      const lean = rngBelow(s.rng, 2 * T.serveLean + 1);
      const dir = towards(s.serveTo);
      next.rng = lean.state;
      // The lean is the receiver's own left or right, so a serve is the same from either end.
      next.vx = dir * Math.trunc((T.startSpeed * (lean.value - T.serveLean)) / 256);
      next.vy = dir * isqrt(T.startSpeed * T.startSpeed - next.vx * next.vx);
      next.serveAt = 0;
      return next;
    }

    let { x, y, vx, vy, spin } = s;
    if (spin !== 0) {
      const speed = isqrt(vx * vx + vy * vy);
      const out = setLength(vx + Math.trunc((spin * speed) / (16 * RALLY_SPEED_START)), vy, speed);
      if (Math.abs(out.vy) < Math.trunc((speed * RALLY_V11_STEEP) / 256) && Math.abs(out.vy) < Math.abs(vy)) spin = 0;
      else {
        vx = out.vx;
        vy = out.vy;
        const wear = Math.max(1, Math.trunc(Math.abs(spin) / RALLY_V11_SPIN_DECAY));
        spin = spin > 0 ? spin - wear : spin + wear;
        if (Math.abs(spin) < RALLY_V11_SPIN_END) spin = 0;
      }
    }
    const leftWall = RALLY_WALL * 256 + R;
    const rightWall = (RALLY_LIVE_W - RALLY_WALL) * 256 - R;
    for (let sub = 0; sub < 4; sub++) {
      x += sub === 3 ? vx - 3 * Math.trunc(vx / 4) : Math.trunc(vx / 4);
      if (x < leftWall || x > rightWall) {
        x = x < leftWall ? leftWall : rightWall;
        vx = -vx;
        spin = -spin;
      }
      y += sub === 3 ? vy - 3 * Math.trunc(vy / 4) : Math.trunc(vy / 4);
      const seat = vy > 0 ? 0 : 1;
      const dir = towards(seat);
      /** How far the ball's centre is past the paddle's face. */
      const past = dir * (y - RALLY_LIVE_FACES[seat]! * 256);
      if (past + R >= 0 && past < 4 * 256) {
        const offset = x - paddle[seat]! * 256;
        if (Math.abs(offset) <= HALF * 256 + R) {
          // In a decider's extra time the cap comes off, so it can't go on for ever.
          const cap = tick > fullTicks ? RALLY_LIVE_EXTRA_CAP : T.capSpeed;
          const speed = Math.min(cap, Math.trunc((next.speed * T.growPct) / 100));
          vx = Math.trunc((clampInt(offset, -HALF * 256, HALF * 256) * speed * T.steer) / (HALF * 65536));
          vy = -dir * isqrt(speed * speed - vx * vx);
          y = RALLY_LIVE_FACES[seat]! * 256 - dir * R;
          spin = rallyCurveSpinFrom(pv[seat]!);
          if (spin !== 0) {
            const kicked = steep(vx + Math.trunc((spin * RALLY_V12_KICK_NUM) / RALLY_V12_KICK_DEN), vy, speed, T.steepest);
            vx = kicked.vx;
            vy = kicked.vy;
            spin = -spin;
          }
          next.speed = speed;
          next.rally = next.rally + 1;
          next.returns = seat === 0 ? [next.returns[0] + 1, next.returns[1]] : [next.returns[0], next.returns[1] + 1];
        }
      }
      if (dir * (y - CY * 256) > CY * 256 + R) {
        // Missed: the other seat's point, the speed resets, and the next serve goes to the player who missed.
        next.points = seat === 0 ? [s.points[0], s.points[1] + 1] : [s.points[0] + 1, s.points[1]];
        Object.assign(next, { x: CX * 256, y: CY * 256, vx: 0, vy: 0, spin: 0, speed: T.startSpeed, serveAt: tick + T.serveTicks, serveTo: seat, rally: 0 });
        return next;
      }
    }
    return Object.assign(next, { x, y, vx, vy, spin });
  };

  return {
    id: "rallylive", rev: RALLY_LIVE_REV, seats: 2, oneLevel: true, runTicks, delayTicks: T.delayTicks, late: "latest", sendMs: 50,
    inputRanges: [inputRange(ARCADE_INPUT_DRAG, [0, RALLY_LIVE_W])],
    init, step, isOver,
    standing: ({ points: [a, b] }) => ({ points: [a, b], winner: a === b ? null : a > b ? 0 : 1 }),
    // 40 a point, so first to five is 200 (Joe, 24 Dec 2026). The match decides the winner, not this.
    score: (result, seat) => Math.min(200, Math.trunc((200 * result.points[seat]!) / T.winPoints)),
    sums: (s) => [s.tick, s.rng, ...s.paddle, ...s.pv, s.x, s.y, s.vx, s.vy, s.spin, s.speed, s.serveAt, s.serveTo, ...s.points, s.rally, ...s.returns, s.decider],
  };
}

export const rallyLiveGame = rallyLiveWith(RALLY_LIVE_TUNING);

/** The match turned half way round with the seats swapped: what seat 1 sees (and the fairness proof's mirror). */
export function rallyLiveTurn(s: RallyLiveState): RallyLiveState {
  const swap = (p: readonly [number, number]): [number, number] => [p[1], p[0]];
  // `|| 0` keeps a turned zero a plain 0, never -0.
  return {
    ...s,
    paddle: [RALLY_LIVE_W - s.paddle[1], RALLY_LIVE_W - s.paddle[0]],
    pv: [-s.pv[1] || 0, -s.pv[0] || 0],
    x: RALLY_LIVE_W * 256 - s.x,
    y: RALLY_LIVE_H * 256 - s.y,
    vx: -s.vx || 0,
    vy: -s.vy || 0,
    // Turned half way round, a curve bends the same way in the ball's own frame, so its sideways pull turns with it.
    spin: -s.spin || 0,
    serveTo: 1 - s.serveTo,
    points: swap(s.points),
    returns: swap(s.returns),
  };
}
