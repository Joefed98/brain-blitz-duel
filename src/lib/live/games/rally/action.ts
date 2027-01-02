/**
 * What a drawn frame of Rally live needs besides where things are (view.ts): the ball's trail, the flash of a return, the
 * court's give, and a point as it is won; and the moments that make a sound. The same for a match being played and for its
 * replay. It only looks at the game.
 */
import { RALLY_LIVE_BALL_R, RALLY_LIVE_W, RALLY_LIVE_WALL } from "./game";
import type { RallyLiveView } from "./view";

/** What it reads of a moment. */
export type CourtMoment = Pick<RallyLiveView, "mine" | "theirs" | "x" | "y" | "resting" | "rest" | "gone" | "leaving" | "way" | "returns" | "ball" | "points" | "away">;

export interface CourtFrame extends CourtMoment {
  /** The other player isn't in yet: their half unlit, no ball. */
  waiting: boolean;
  path: readonly { x: number; y: number }[];
  /** 1 to 0 after each paddle's return: this player's, the other's. */
  struck: readonly [number, number];
  /** How far the whole court has given, px. */
  kick: { x: number; y: number };
  /** The point just won: whose, their new score, where the ball went out, how much of it is left and how far it has opened. */
  point: { mine: boolean; n: number; x: number; k: number; open: number } | null;
  /** The replay only: both scores on the floor, dim. */
  floor?: readonly [number, number];
}

export interface CourtCues {
  /** `before`: the returns already made in this rally. */
  hit(before: number, mine: boolean): void;
  wall(): void;
  serve(): void;
  point(won: boolean): void;
}

const TRAIL_MS = 433;
const STRUCK_MS = 170;
/** A point stays up this long, the last part of it fading; the ball then rests in the middle until it is served. */
export const POINT_MS = 720;
const POINT_FADE_MS = 160;
const OPEN_MS = 130;
/** The same return seen twice (the server put a swipe a tick later) makes one sound. */
const SAME_RETURN_MS = 300;

export class RallyLiveAction {
  private was: CourtMoment | null = null;
  private path: { x: number; y: number; at: number }[] = [];
  private hitAt = [-Infinity, -Infinity];
  private most = [0, 0];
  private hits = 0;
  private turned = 0;
  private point: { mine: boolean; n: number; x: number; at: number } | null = null;

  constructor(private readonly cues: CourtCues | null) {}

  /** Forgets what came before: the replay was moved, or the match goes on from somewhere else. */
  jump(): void {
    this.was = null;
    this.path = [];
    this.hitAt = [-Infinity, -Infinity];
    this.point = null;
    this.hits = 0;
  }

  /** `still`: no movement but the game's own. `hold`: the match is over, so its last point stays up. */
  frame(m: CourtMoment, now: number, { still = false, hold = false, waiting = false }: { still?: boolean; hold?: boolean; waiting?: boolean } = {}): CourtFrame {
    const { was, cues } = this;
    this.was = m;
    if (was && !waiting) {
      if (m.ball !== was.ball) this.hits = 0;
      for (const seat of [0, 1] as const) {
        if (m.returns[seat] <= was.returns[seat] || (m.returns[seat] <= this.most[seat]! && now - this.hitAt[seat]! < SAME_RETURN_MS)) continue;
        this.most[seat] = m.returns[seat];
        this.hitAt[seat] = now;
        cues?.hit(this.hits++, seat === 0);
      }
      const atWall = Math.min(m.x, RALLY_LIVE_W - m.x) < RALLY_LIVE_WALL + RALLY_LIVE_BALL_R + 24;
      if (m.way && m.way === -was.way && m.leaving === was.leaving && atWall && !m.resting) cues?.wall();
      if (was.resting && !m.resting && !m.gone) cues?.serve();
      for (const seat of [0, 1] as const) {
        if (m.points[seat] <= was.points[seat]) continue;
        this.point = { mine: seat === 0, n: m.points[seat], x: Math.max(30, Math.min(RALLY_LIVE_W - 30, was.x)), at: now };
        cues?.point(seat === 0);
      }
    }
    if (!was || waiting || m.resting || m.ball !== was.ball || m.leaving !== was.leaving) this.path = [];
    if (!m.gone && !m.resting) this.path.push({ x: m.x, y: m.y, at: now });
    while (this.path.length && now - this.path[0]!.at > TRAIL_MS) this.path.shift();

    const age = this.point ? now - this.point.at : Infinity;
    if (!hold && age >= POINT_MS) this.point = null;
    const { point } = this;
    const struck = this.hitAt.map((at) => Math.max(0, 1 - (now - at) / STRUCK_MS)) as [number, number];
    const kick = { x: 0, y: 0 };
    if (!still) {
      kick.y = 3 * struck[0] - 1.5 * struck[1];
      if (point && !point.mine && age < 260) {
        const k = 1 - age / 260;
        kick.x = Math.sin(age / 14) * 5 * k;
        kick.y += Math.cos(age / 17) * 4 * k;
      }
    }
    return {
      ...m, waiting, path: this.path, struck, kick,
      // While a point is up the ball stays away: the number has the court.
      gone: m.gone || point !== null,
      point: point && { mine: point.mine, n: point.n, x: point.x, k: hold ? 1 : Math.min(1, (POINT_MS - age) / POINT_FADE_MS), open: still ? 1 : Math.min(1, 0.35 + (0.65 * age) / OPEN_MS) },
    };
  }
}
