/**
 * Cue Ball live, cueBallLiveRev 1 (24 Dec 2026; docs/gameplay/games/pool.md "Live" and docs/live/games/cue-ball.md): two
 * players, one table, one shot at a time. Only the player at the table is heard; the server plays the shot and both phones
 * see the same one, because the shot is all that travels.
 *
 * The table, the balls, the cue, the spin and every collision are Cue Ball's own (`poolRollTick`, src/lib/arcade/pool.ts),
 * and so is what a shot is worth (poolRev 8 and 9). Solo Cue Ball is untouched. What is new here is only what a second
 * player brings:
 *
 *  - Seat 0 pots the spots, seat 1 the stripes: any four of their seven, then the black. A lag decides who breaks a full rack.
 *  - A legal pot keeps the table; a miss passes it; so does a missed shot clock.
 *  - A foul gives the other player the white in hand, anywhere on the table.
 *  - The black, once your four are down, wins. Too early, or with a foul, it loses.
 *  - The whole match is three minutes at most (Joe, 25 Dec 2026), the lag and the last shot's roll included. At time the player
 *    with more points wins. Level is a draw; a decider stops half a minute sooner and, if level, the next lead wins.
 */
import { fp, inputRange, rngBelow, type ArcadeInputEvent } from "@/lib/arcade/engine";
import { stdEach, stdFinal, stdLine } from "@/lib/arcade/arcadeStandard";
import {
  POOL_BALL_R_V7_UNITS as R, POOL_BAULK_Y, POOL_BLACK, POOL_CB, POOL_CL, POOL_CR, POOL_CT, POOL_CUE, POOL_INPUT_RANGES_V2, POOL_INPUT_SHOT, POOL_SHOT_CAP, POOL_V8_BLACK_PTS,
  POOL_V8_POSITION_EACH, POOL_V8_POSITION_PTS, POOL_V8_TRIAL, poolIsSpot, poolIsStripe, poolNextPot, poolRollTick, poolShotVelocity, poolShownId, poolSpin2Of, type PoolBall,
} from "@/lib/arcade/pool";
import type { Level } from "@/lib/levels/levels";
import type { FieldGame } from "../../field/game";
import { openedTurnsGame, type OpenedSpec, type OpenedState } from "../opener";
import { cueBallLag, CUE_BALL_INPUT_LAG, type LagState } from "./lag";
import { CUE_BALL_LIVE_TUNING, type CueBallLiveTuning } from "./tuning";

export const CUE_BALL_LIVE_REV = 1;
/** The solo table this match is made of, whatever solo Cue Ball plays by now: another is another cueBallLiveRev. */
export const CUE_BALL_POOL_REV = 9;
/** Input kind 2: the white put down, in hand. a, b = where (units). A place it may not go is ignored. */
export const CUE_BALL_INPUT_PLACE = 2;

/** Where the white may be put before the shot: nowhere (it is played where it lies), behind the baulk line, or anywhere. */
export const HAND_NONE = 0;
export const HAND_BAULK = 1;
export const HAND_ANY = 2;

/** What the last turn came to, for the screens' words (they never decide play). */
export type CueBallCall =
  | "pot" | "miss" | "timeout" | "scratch" | "wrong-ball" | "no-ball" | "their-ball" | "weak-break" | "black-won" | "black-lost";

export interface CueBallSeat {
  /** Clean pots that left a clear next one. */
  positions: number;
  fouls: number;
  /** Has played a shot. */
  acted: boolean;
}

export interface CueBallTable {
  tick: number;
  /** The last tick a shot may be struck on, on this table's own clock (it starts when the lag has been shown). */
  until: number;
  seed: number;
  level: Level;
  decider: boolean;
  /** How many of their own a player must pot before the black. */
  need: number;
  balls: readonly PoolBall[];
  /** The break is still to be played (or is rolling). */
  breaking: boolean;
  reracks: number;
  hand: number;
  /** The shot under way: null while the table rests. */
  shot: { ticks: number; firstHit: number; topBack: number; side: number; sideLeft: number; dropped: readonly number[] } | null;
  seats: readonly CueBallSeat[];
  /** The seat that won on the black, once somebody has. */
  blackTo: number | null;
  /** The match ended at time. */
  timeUp: boolean;
  /** The last turn: whose it was, what it came to, and when. */
  call: { seat: number; what: CueBallCall; tick: number } | null;
}

export const cueBallOwns = (seat: number, id: number): boolean => (seat === 0 ? poolIsSpot(id) : poolIsStripe(id));
/** How many of a seat's seven are down, whoever potted them. */
export const cueBallDown = (t: Pick<CueBallTable, "balls">, seat: number): number => t.balls.filter((b) => b.down && cueBallOwns(seat, b.id)).length;
export const cueBallBlackOpen = (t: Pick<CueBallTable, "balls" | "need">, seat: number): boolean => cueBallDown(t, seat) >= t.need;

/** A seat's points before the 0 to 200 limits: Cue Ball's own parts (140 for the balls, 30 the black, 30 position) less its fouls. */
export function cueBallSum(t: CueBallTable, seat: number): number {
  const s = t.seats[seat]!;
  return stdLine(140, cueBallDown(t, seat), t.need) + (t.blackTo === seat && t.call?.what === "black-won" ? POOL_V8_BLACK_PTS : 0) + stdEach(s.positions, POOL_V8_POSITION_EACH, POOL_V8_POSITION_PTS) - s.fouls * POOL_V8_TRIAL[t.level].foul;
}
export const cueBallPoints = (t: CueBallTable, seat: number): number => stdFinal(cueBallSum(t, seat), t.seats[seat]!.acted);

/** The table as a seat's own: their balls are 1 to 7, as solo Cue Ball's rules and art expect. */
export const cueBallMine = (balls: readonly PoolBall[], seat: number): PoolBall[] => balls.map((b) => ({ ...b, id: poolShownId(b.id, seat) }));

/* ================================= The rack ================================= */

const FOOT = { x: (POOL_CL + POOL_CR) / 2, y: POOL_CT + (POOL_CB - POOL_CT) / 4 };
/** Where the white starts a break, and comes back to after it is potted (the first of them that is free). */
const RETURN_X = [0, 40, -40, 80, -80, 120, -120].map((dx) => (POOL_CL + POOL_CR) / 2 + dx);

/** The full rack: the black in the middle, a spot and a stripe in the back corners, the rest by the seed, never quite tight. */
export function cueBallRack(seed: number, rack: number): PoolBall[] {
  let rng = (seed ^ 0x3ac4_ba11 ^ Math.imul(rack + 1, 0x9e3779b1)) | 0;
  const draw = (n: number): number => {
    const r = rngBelow(rng, n);
    rng = r.state;
    return r.value;
  };
  const shuffle = (ids: number[]): number[] => {
    for (let i = ids.length - 1; i > 0; i--) {
      const j = draw(i + 1);
      [ids[i], ids[j]] = [ids[j]!, ids[i]!];
    }
    return ids;
  };
  const spots = shuffle([1, 2, 3, 4, 5, 6, 7]);
  const stripes = shuffle([9, 10, 11, 12, 13, 14, 15]);
  const corners = draw(2) ? [spots.pop()!, stripes.pop()!] : [stripes.pop()!, spots.pop()!];
  const rest = shuffle([...spots, ...stripes]);
  const balls: PoolBall[] = [{ id: POOL_CUE, x: fp(RETURN_X[0]!), y: fp(POOL_BAULK_Y), vx: 0, vy: 0, down: 0 }];
  // Half a px between neighbours, and each up to an eighth off its place, so no two breaks run alike and none starts touching.
  const across = 2 * R + 128;
  for (let row = 0; row < 5; row++)
    for (let i = 0; i <= row; i++) {
      const id = row === 2 && i === 1 ? POOL_BLACK : row === 4 && (i === 0 || i === 4) ? corners[i ? 1 : 0]! : rest.pop()!;
      balls.push({ id, x: fp(FOOT.x) + Math.trunc(((2 * i - row) * across) / 2) + draw(65) - 32, y: fp(FOOT.y) - Math.trunc((row * across * 223) / 256) + draw(65) - 32, vx: 0, vy: 0, down: 0 });
    }
  return balls.sort((a, b) => a.id - b.id);
}

const far2 = (ax: number, ay: number, bx: number, by: number): number => (ax - bx) * (ax - bx) + (ay - by) * (ay - by);
const GAP = 2 * R + 32;

/** Whether the white may be put down here: on the cloth, behind the line for a break, touching nothing. */
export function cueBallMayPlace(balls: readonly PoolBall[], hand: number, x: number, y: number): boolean {
  if (hand === HAND_NONE) return false;
  if (x < fp(POOL_CL + 1) + R || x > fp(POOL_CR - 1) - R || y > fp(POOL_CB - 1) - R || y < (hand === HAND_BAULK ? fp(POOL_BAULK_Y) : fp(POOL_CT + 1) + R)) return false;
  return balls.every((b) => b.id === POOL_CUE || b.down > 0 || far2(b.x, b.y, x, y) >= GAP * GAP);
}

/** A ball back on the table at the first free place along a line of them. */
function spotBall(balls: readonly PoolBall[], id: number, places: readonly { x: number; y: number }[]): PoolBall[] {
  const free = places.find((p) => balls.every((b) => b.id === id || b.down > 0 || far2(b.x, b.y, p.x, p.y) >= GAP * GAP)) ?? places[places.length - 1]!;
  return balls.map((b) => (b.id === id ? { id, x: free.x, y: free.y, vx: 0, vy: 0, down: 0 } : b));
}
/** Two rows are always enough for the white: fourteen balls can't stand on every one of these places. */
const WHITE_PLACES = [0, 30, 60, 90].flatMap((dy) => RETURN_X.map((x) => ({ x: fp(x), y: fp(POOL_BAULK_Y + dy) })));
const BLACK_PLACES = Array.from({ length: 24 }, (_, i) => ({ x: fp(FOOT.x), y: fp(FOOT.y + i * 18) }));

/* ================================= The game ================================= */

/** A full game from a tuning (the checks and the try-it page pass their own). */
export function cueBallLiveWith(t: CueBallLiveTuning): FieldGame<CueBallLiveState> {
  const lastTicks = (t.seconds - t.rollSeconds) * 60;
  const extraTicks = t.extraSeconds * 60;
  const lag = cueBallLag(t);

  const begin = (table: CueBallTable, seat: number, e: ArcadeInputEvent): CueBallTable => {
    const dot = poolSpin2Of(e.d);
    const v = poolShotVelocity(e.a, e.b, e.c, CUE_BALL_POOL_REV);
    const pct = table.breaking ? t.breakPct : 100;
    return {
      ...table,
      hand: HAND_NONE,
      balls: table.balls.map((b) => (b.id === POOL_CUE ? { ...b, vx: Math.trunc((v.vx * pct) / 100), vy: Math.trunc((v.vy * pct) / 100) } : b)),
      shot: { ticks: 0, firstHit: -1, topBack: dot.y, side: dot.x, sideLeft: dot.x !== 0 ? 2 : 0, dropped: [] },
      seats: table.seats.map((s, i) => (i === seat ? { ...s, acted: true } : s)),
    };
  };

  const roll = (table: CueBallTable): CueBallTable => {
    const shot = table.shot!;
    const balls = table.balls.map((b) => ({ ...b }));
    const spin = { firstHit: shot.firstHit, topBack: shot.topBack, side: shot.side, sideLeft: shot.sideLeft, fine: 1, strong: 1 };
    const ticks = shot.ticks + 1;
    const { dropped } = poolRollTick(balls, spin, ticks, R);
    for (const b of balls) if (dropped.includes(b.id)) b.downAt = table.tick;
    return { ...table, balls, shot: { ...shot, ticks, firstHit: spin.firstHit, sideLeft: spin.sideLeft, dropped: dropped.length ? [...shot.dropped, ...dropped] : shot.dropped } };
  };
  const moving = (table: CueBallTable): boolean => table.balls.some((b) => !b.down && (b.vx !== 0 || b.vy !== 0));

  /** The table after a turn: what it was worth, who plays next and where the white is. */
  const settle = (table: CueBallTable, seat: number, ranOut: boolean): { table: CueBallTable; next: number } => {
    const other = 1 - seat;
    const called = (what: CueBallCall): CueBallTable["call"] => ({ seat, what, tick: table.tick });
    if (ranOut) return { table: { ...table, call: called("timeout") }, next: other };
    const { dropped, firstHit } = table.shot!;
    const scratch = dropped.includes(POOL_CUE);
    const mine = dropped.filter((id) => cueBallOwns(seat, id)).length;
    const theirs = dropped.filter((id) => cueBallOwns(other, id)).length;
    let next: CueBallTable = { ...table, shot: null, breaking: false };
    const white = () => {
      if (scratch) next = { ...next, balls: spotBall(next.balls, POOL_CUE, WHITE_PLACES) };
    };

    if (table.breaking) {
      const racked = new Map(cueBallRack(table.seed, table.reracks).map((b) => [b.id, b]));
      const moved = table.balls.filter((b) => b.id !== POOL_CUE && (b.down > 0 || far2(b.x, b.y, racked.get(b.id)!.x, racked.get(b.id)!.y) >= fp(t.breakMovedPx) ** 2)).length;
      // A break that opens nothing is no way to leave the other player a closed table: racked again, theirs to break.
      if (moved < t.breakSpread && mine + theirs === 0 && table.reracks < t.reracks) {
        const reracks = table.reracks + 1;
        return { table: { ...table, shot: null, balls: cueBallRack(table.seed, reracks), reracks, hand: HAND_BAULK, call: called(firstHit < 0 ? "no-ball" : "weak-break") }, next: other };
      }
      // The black is never won or lost on the break: it goes back up.
      if (dropped.includes(POOL_BLACK)) next = { ...next, balls: spotBall(next.balls, POOL_BLACK, BLACK_PLACES) };
      white();
      if (scratch) return { table: { ...next, hand: HAND_ANY, call: called("scratch") }, next: other };
      return { table: { ...next, call: called(mine ? "pot" : "miss") }, next: mine ? seat : other };
    }

    const before = cueBallDown(table, seat) - mine;
    const open = before >= table.need;
    const wrong = firstHit === POOL_BLACK ? !open : firstHit >= 0 && !cueBallOwns(seat, firstHit);
    const foul = firstHit < 0 || wrong || theirs > 0;
    if (foul) next = { ...next, seats: next.seats.map((s, i) => (i === seat ? { ...s, fouls: s.fouls + 1 } : s)) };
    if (dropped.includes(POOL_BLACK)) {
      const won = open && !foul && !scratch;
      white();
      return { table: { ...next, blackTo: won ? seat : other, call: called(won ? "black-won" : "black-lost") }, next: seat };
    }
    white();
    if (foul || scratch) return { table: { ...next, hand: HAND_ANY, call: called(scratch ? "scratch" : firstHit < 0 ? "no-ball" : wrong ? "wrong-ball" : "their-ball") }, next: other };
    if (!mine) return { table: { ...next, call: called("miss") }, next: other };
    if (poolNextPot(cueBallMine(next.balls, seat), table.need, R)) next = { ...next, seats: next.seats.map((s, i) => (i === seat ? { ...s, positions: s.positions + 1 } : s)) };
    return { table: { ...next, call: called("pot") }, next: seat };
  };

  /** At time with nothing rolling: over, unless it is a decider and level. */
  const timed = (table: CueBallTable): boolean =>
    table.shot === null && (table.tick >= table.until || (table.decider && table.tick >= table.until - extraTicks && cueBallSum(table, 0) !== cueBallSum(table, 1)));

  const spec: OpenedSpec<CueBallTable> = {
    id: "cueball",
    rev: CUE_BALL_LIVE_REV,
    turnTicks: t.shotSeconds * 60 + t.graceTicks,
    // The last shot may be struck on the last tick, and rolls out.
    runTicks: lastTicks + POOL_SHOT_CAP + 2,
    inputRanges: [...POOL_INPUT_RANGES_V2, inputRange(CUE_BALL_INPUT_PLACE, [fp(POOL_CL), fp(POOL_CR)], [fp(POOL_CT), fp(POOL_CB)]), inputRange(CUE_BALL_INPUT_LAG, [1, 1000])],
    init: (seed, { level, decider }) => ({
      tick: 0, until: lastTicks, seed, level, decider, need: Math.min(t.balls, POOL_V8_TRIAL[level].need), balls: cueBallRack(seed, 0), breaking: true, reracks: 0, hand: HAND_BAULK, shot: null,
      seats: [0, 1].map(() => ({ positions: 0, fouls: 0, acted: false })), blackTo: null, timeUp: false, call: null,
    }),
    begin: (table, openedAt) => ({ ...table, until: lastTicks - openedAt }),
    step: (prev, input, seat) => {
      const table = { ...prev, tick: prev.tick + 1 };
      if (table.shot) return roll(table);
      if (timed(table)) return { ...table, timeUp: true };
      if (input?.k === POOL_INPUT_SHOT && (input.a !== 0 || input.b !== 0)) return begin(table, seat, input);
      if (input?.k === CUE_BALL_INPUT_PLACE && cueBallMayPlace(table.balls, table.hand, input.a, input.b)) return { ...table, balls: table.balls.map((b) => (b.id === POOL_CUE ? { ...b, x: input.a, y: input.b } : b)) };
      return table;
    },
    resting: (table) => table.shot === null || (table.shot.ticks > 0 && !moving(table)),
    settle,
    isOver: (table) => table.blackTo !== null || table.timeUp,
    standing: (table) => {
      const sums = [cueBallSum(table, 0), cueBallSum(table, 1)] as const;
      const ahead = table.blackTo ?? (sums[0] === sums[1] ? null : sums[0] > sums[1] ? 0 : 1);
      return { points: [cueBallPoints(table, 0), cueBallPoints(table, 1)], winner: ahead };
    },
    score: (result, seat) => result.points[seat]!,
    sums: (table) => [
      table.tick, table.until, table.breaking ? 1 : 0, table.reracks, table.hand, table.blackTo ?? -1, table.timeUp ? 1 : 0,
      ...(table.shot ? [table.shot.ticks, table.shot.firstHit, table.shot.topBack, table.shot.side, table.shot.sideLeft, ...table.shot.dropped] : [-1]),
      ...table.seats.flatMap((s) => [s.positions, s.fouls, s.acted ? 1 : 0]),
      ...table.balls.flatMap((b) => [b.id, b.x, b.y, b.vx, b.vy, b.down]),
    ],
  };
  return openedTurnsGame(lag, spec);
}

export type CueBallLiveState = OpenedState<LagState, CueBallTable>;
export const cueBallLiveGame: FieldGame<CueBallLiveState> = cueBallLiveWith(CUE_BALL_LIVE_TUNING);
