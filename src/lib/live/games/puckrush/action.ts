/**
 * What a drawn frame of Puck Rush live needs besides where things are (view.ts): the strike under the thumb, the light of a goal,
 * and the moments that make a sound. The same for a match being played and for its replay. It only looks at the game.
 */
import { TICKS_PER_SECOND } from "@/lib/arcade/engine";
import { PR_LIVE, PR_OUT_GOAL, PR_SERVE, PR_SERVE_TICKS, PR_U, prInit, PUCKRUSH_REV_STICK, type PrState } from "@/lib/arcade/puckrush";
import type { PlState } from "@/lib/arcade/puckrushLook.renderer";
import { PUCK_RUSH_LIVE_GOAL, PUCK_RUSH_LIVE_PLAY, PUCK_RUSH_LIVE_SERVE, type PuckRushLiveState } from "./game";
import { PUCK_RUSH_LIVE_TUNING as T } from "./tuning";

export type Spot = { x: number; y: number };
/** The table at a moment, this player's end at the bottom, in table units. */
export interface TableMoment {
  mine: Spot;
  theirs: Spot;
  puck: Spot;
  /** This player's stick's last move, for the ring of light its speed fills: the sim's units a tick. */
  move: Spot;
  /** The state the puck is drawn from, turned to this player's side. */
  state: PuckRushLiveState;
  /** The match at this very moment, where the picture of the puck may be a little behind it: this player's own strikes are answered from here. */
  latest?: PuckRushLiveState;
  points: readonly [number, number];
  away: boolean;
}

export interface TableCues {
  /** `hard`: 0 to 1, as fast as the puck may leave a stick. */
  hit(hard: number, mine: boolean): void;
  rail(hard: number): void;
  goal(mine: boolean): void;
  /** The puck sliding, or not. */
  glide(on: boolean): void;
}
export interface FrameSays {
  /** The match is over, or the replay stands still: what is lit stays lit. */
  hold?: boolean;
  /** Nothing moves: the trail behind the puck stands still with it (a replay that is paused). */
  paused?: boolean;
  /** Seen from the rival's end: the near stick is theirs. */
  flip?: boolean;
  /** The other player isn't in yet. */
  waiting?: boolean;
}

/** A goal's light stays this long, and its word with it: the next puck has landed by then. */
export const GOAL_MS = 900;
/** The same strike seen twice (the server put the puck a hair elsewhere) makes one sound. */
const SAME_STRIKE_MS = 300;
const SOFT = 0.05;

/** Solo's table with nothing on it: Easy has no pillars or bar. */
const TABLE: PrState = { ...prInit(1, "easy", PUCKRUSH_REV_STICK), struck: 1, readyTick: 0 };
const START = 1_000;

export const PUCK_MAX = T.puckMax * PR_U;
const speed = (s: PuckRushLiveState): number => Math.hypot(s.vx, s.vy) / PUCK_MAX;

export class PuckRushAction {
  private was: TableMoment | null = null;
  private clock = START;
  private at: number | null = null;
  private most: [number, number] = [0, 0];
  private hitAt: [number, number] = [-Infinity, -Infinity];
  private strike: Pick<PrState, "hx" | "hy" | "hvx" | "hvy" | "hitTick" | "hitV"> = {};
  private struck: "near" | "far" = "near";
  private goal: { near: boolean; at: number } | null = null;
  private scoredAt = -999;

  constructor(private readonly cues: TableCues | null) {}

  /** Forgets what came before: the replay was moved, or turned round. */
  jump(): void {
    this.was = null;
    this.goal = null;
    this.strike = {};
    this.scoredAt = -999;
    this.most = [0, 0];
    // The picture's own memory of the puck's way starts again when its clock goes back.
    this.clock = START;
    this.at = null;
  }

  frame(m: TableMoment, now: number, { hold = false, paused = false, flip = false, waiting = false }: FrameSays = {}): PlState {
    const { cues } = this;
    const s = m.state;
    if (this.at !== null && !paused) this.clock += (Math.min(100, Math.max(0, now - this.at)) * TICKS_PER_SECOND) / 1000;
    this.at = now;
    const tick = Math.floor(this.clock);
    const { was } = this;
    this.was = m;
    if (was && !waiting) {
      for (const seat of [0, 1] as const) {
        const of = (q: TableMoment) => (seat === 0 && q.latest) || q.state;
        const hit = of(m);
        if (hit.hits[seat] <= of(was).hits[seat] || (hit.hits[seat] <= this.most[seat] && now - this.hitAt[seat] < SAME_STRIKE_MS)) continue;
        this.most[seat] = hit.hits[seat];
        this.hitAt[seat] = now;
        const hard = Math.min(1, hit.hitV / PUCK_MAX);
        if (hard <= SOFT) continue;
        cues?.hit(hard, (seat === 0) !== flip);
        this.struck = seat === 0 ? "near" : "far";
        this.strike = { hx: m.puck.x * PR_U, hy: m.puck.y * PR_U, hvx: hit.vx, hvy: hit.vy, hitTick: tick, hitV: hit.hitV };
      }
      if (s.rails > was.state.rails && s.phase === PUCK_RUSH_LIVE_PLAY) cues?.rail(Math.min(1, speed(s)));
      for (const seat of [0, 1] as const) {
        if (m.points[seat] <= was.points[seat]) continue;
        this.goal = { near: seat === 0, at: now };
        if (seat === 0) this.scoredAt = tick;
        cues?.goal((seat === 0) !== flip);
      }
    }
    cues?.glide(!waiting && !hold && !paused && s.phase === PUCK_RUSH_LIVE_PLAY && speed(s) > 0.04);

    const age = this.goal ? now - this.goal.at : Infinity;
    if (!hold && age >= GOAL_MS) this.goal = null;
    const serving = s.phase === PUCK_RUSH_LIVE_SERVE;
    const drop = PR_SERVE_TICKS - Math.round((Math.min(T.serveTicks, Math.max(0, s.until - s.tick)) * PR_SERVE_TICKS) / T.serveTicks);
    return {
      ...TABLE, ...this.strike, tick, phase: serving ? PR_SERVE : PR_LIVE, phaseTick: serving ? tick - drop : 0,
      x: m.puck.x * PR_U, y: m.puck.y * PR_U, vx: s.phase === PUCK_RUSH_LIVE_GOAL ? 0 : s.vx, vy: s.phase === PUCK_RUSH_LIVE_GOAL ? 0 : s.vy, mx: m.mine.x * PR_U, my: m.mine.y * PR_U, m1x: m.move.x, m1y: m.move.y,
      ...(tick - this.scoredAt < 40 ? { out: PR_OUT_GOAL, outTick: this.scoredAt } : {}),
      match: {
        ...m.theirs, away: m.away, goals: m.points, of: T.winGoals, struck: this.struck, flip,
        goal: this.goal && { near: this.goal.near, k: hold ? 1 : Math.min(1, ((GOAL_MS - age) / GOAL_MS) * 1.6) },
      },
    };
  }
}

/** Before there is a match: both sticks at rest and no puck yet. */
const REST = { x: 0, y: -T.stickRest };
export function restMoment(blank: PuckRushLiveState): TableMoment {
  return { mine: REST, theirs: { x: 0, y: T.stickRest }, puck: { x: blank.x / PR_U, y: blank.y / PR_U }, move: { x: 0, y: 0 }, state: { ...blank, phase: PUCK_RUSH_LIVE_SERVE, until: blank.tick + T.serveTicks }, points: [0, 0], away: false };
}
