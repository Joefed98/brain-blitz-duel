/**
 * Cue Ball live, drawn: the match as solo Cue Ball's own state, so its renderers draw the table, the balls, the cue and the
 * aim line as they are (src/lib/arcade/pool*.renderer.ts). Drawing only.
 */
import { POOL_AIM, POOL_BLACK, POOL_CUE, POOL_DONE, POOL_ROLL, poolLevelOf, poolPreviewFor, type PoolState } from "@/lib/arcade/pool";
import type { PoolAim } from "@/lib/arcade/pool.renderer";
import { CUE_BALL_LIVE_TUNING, type CueBallLiveTuning } from "./tuning";
import { CUE_BALL_POOL_REV, cueBallBlackOpen, cueBallDown, cueBallMine, type CueBallCall, type CueBallLiveState, type CueBallTable } from "./game";
import type { FieldPhone } from "../../field/phone";
import { TurnsCamera } from "../turnsView";

export const cueBallCamera = (phone: FieldPhone<CueBallLiveState>, t: CueBallLiveTuning = CUE_BALL_LIVE_TUNING) => new TurnsCamera(phone, t.shotSeconds * 60 + t.graceTicks, t.graceTicks);

/** The table as solo Cue Ball's state, seen by the player at it (their balls and black are what is lit and locked). */
export function cueBallPoolState(table: CueBallTable, seat: number, turns: number): PoolState {
  const balls = cueBallMine(table.balls, seat);
  const { shot, call } = table;
  const level = poolLevelOf(table.level);
  const lastPot = Math.max(0, ...balls.filter((b) => b.down && b.id !== POOL_CUE).map((b) => b.downAt ?? 0));
  const fouled = call !== null && ["scratch", "wrong-ball", "no-ball", "their-ball"].includes(call.what);
  return {
    tick: table.tick, rev: CUE_BALL_POOL_REV, seed: table.seed, set: seat, ...(level ? { level } : {}), cueSpots: [], balls, phase: table.blackTo !== null || table.timeUp ? POOL_DONE : shot ? POOL_ROLL : POOL_AIM,
    lost: 0, shots: turns + (shot ? 1 : 0), shotTicks: shot?.ticks ?? 0, firstHit: shot?.firstHit ?? -1, topBack: shot?.topBack ?? 0, side: shot?.side ?? 0, sideLeft: shot?.sideLeft ?? 0,
    shotSpots: 0, shotStripes: 0, shotCue: 0, shotBlack: 0, spotsDown: cueBallDown(table, seat), fouls: table.seats[seat]!.fouls, streak: 0, follows: 0, streakBest: 0,
    black: balls.some((b) => b.id === POOL_BLACK && b.down) ? 1 : 0, finishAt: 0, positions: table.seats[seat]!.positions, posTick: 0, nextBall: -1, acted: 1, over: 0,
    pots: lastPot ? 1 : 0, potTick: lastPot, foulTick: fouled ? call.tick : 0, scratches: call?.what === "scratch" ? 1 : 0, scratchTick: call?.what === "scratch" ? call.tick : 0, hits: 0, hitTick: 0, cushionTick: 0,
  };
}

/** What a phone shows of its cue to the others while it aims (`FieldPhone.show`), and back again. */
export interface CueBallShown {
  /** The turn it belongs to: anything older is left over. */
  turns: number;
  /** Radians, 0 to 1, px, -100 to 100 each. */
  angle: number;
  power: number;
  back: number;
  tip: { x: number; y: number };
  /** The white being carried, in hand (units), or null. */
  white: { x: number; y: number } | null;
}
export const cueBallShow = (s: CueBallShown): number[] => [s.turns, Math.round(s.angle * 10_000), Math.round(s.power * 1000), Math.round(s.back), s.tip.x, s.tip.y, ...(s.white ? [Math.round(s.white.x), Math.round(s.white.y)] : [])];
export function cueBallShown(d: readonly number[] | undefined, turns: number): CueBallShown | null {
  if (!d || d.length < 6 || d[0] !== turns) return null;
  return { turns, angle: d[1]! / 10_000, power: d[2]! / 1000, back: d[3]!, tip: { x: d[4]!, y: d[5]! }, white: d.length >= 8 ? { x: d[6]!, y: d[7]! } : null };
}
/** The cue as the renderer wants it. */
export const cueBallAim = (s: CueBallShown, level: CueBallTable["level"]): PoolAim => ({ dx: Math.cos(s.angle), dy: Math.sin(s.angle), preview: poolPreviewFor(CUE_BALL_POOL_REV, level), power: s.power, back: s.back, spinX: s.tip.x, spinY: s.tip.y });

/** Whole seconds left to strike a shot in; null once a level decider is waiting for the next lead. */
export function cueBallTimeLeft(table: CueBallTable, t: CueBallLiveTuning = CUE_BALL_LIVE_TUNING): number | null {
  const stop = table.until - (table.decider ? t.extraSeconds * 60 : 0);
  return table.decider && table.tick >= stop ? null : Math.max(0, Math.ceil((stop - table.tick) / 60));
}

/** What just happened, in a few words, for the player reading it. */
export function cueBallWords(table: CueBallTable, me: number, turn: number): string {
  const { call } = table;
  const yours = turn === me;
  const hand = yours && table.hand === 2 ? ". Ball in hand" : "";
  if (!call) return yours ? `You break. Pot ${table.need}, then the black` : `They break. Pot ${table.need}, then the black`;
  const mine = call.seat === me;
  const said: Record<CueBallCall, string> = {
    pot: cueBallBlackOpen(table, call.seat) ? (mine ? "Potted. Now the black" : "They potted. They're on the black") : mine ? "Potted. Your shot again" : "They potted and stay on",
    miss: yours ? "Your shot" : "Their shot",
    timeout: mine ? "Out of time" : "They ran out of time",
    scratch: mine ? "You potted the white" : "They potted the white",
    "wrong-ball": mine ? "Foul: wrong ball first" : "Their foul: wrong ball first",
    "no-ball": mine ? "Foul: no ball hit" : "Their foul: no ball hit",
    "their-ball": mine ? "Foul: you potted theirs" : "Their foul: they potted yours",
    "weak-break": mine ? "The pack didn't open. They break" : "The pack didn't open. You break",
    "black-won": mine ? "You potted the black" : "They potted the black",
    "black-lost": mine ? "The black went too soon" : "They lost the black",
  };
  return said[call.what] + hand;
}
