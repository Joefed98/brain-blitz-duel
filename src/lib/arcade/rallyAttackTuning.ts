/**
 * Rally rallyRev 17, setups and finishes: every number still on trial (docs/gameplay/games/rally.md), in one place for
 * Joe's tuning. Plain data, no sim import, so the Games page can read it. A change here is a change of play: it needs
 * the next rallyRev once rooms deal it.
 */
import type { Level } from "@/lib/levels/levels";

export interface RallyAttackLv {
  /** Blue balls. */
  lives: number;
  /** The paddle's starting and narrowest width, px (5 px off each return, as before). */
  paddleStart: number;
  paddleMin: number;
  /** The ball's first speed (1/256 px a tick) and its top speed, per cent of Normal's cap. */
  startSpeed: number;
  capPct: number;
  /** Seconds in when each bumper arrives (0 from the serve, 99 never). */
  bumper1S: number;
  bumper2S: number;
  /** Seconds in when each gold ball first arrives: one entry a ball in play at once. */
  goldAtS: readonly number[];
  /** The two finishes' widths on the far wall, px. */
  standardW: number;
  difficultW: number;
}

export const RALLY_ATTACK_LEVELS: Readonly<Record<Level, RallyAttackLv>> = {
  easy: { lives: 4, paddleStart: 168, paddleMin: 84, startSpeed: 1200, capPct: 86, bumper1S: 99, bumper2S: 99, goldAtS: [5], standardW: 88, difficultW: 56 },
  normal: { lives: 3, paddleStart: 120, paddleMin: 40, startSpeed: 1200, capPct: 100, bumper1S: 30, bumper2S: 45, goldAtS: [5], standardW: 84, difficultW: 44 },
  hard: { lives: 2, paddleStart: 72, paddleMin: 28, startSpeed: 1280, capPct: 115, bumper1S: 0, bumper2S: 0, goldAtS: [5, 15], standardW: 72, difficultW: 36 },
  expert: { lives: 1, paddleStart: 48, paddleMin: 24, startSpeed: 1280, capPct: 125, bumper1S: 0, bumper2S: 0, goldAtS: [5, 15], standardW: 60, difficultW: 30 },
};

/** rallyRev 18 (2 Jan 2027, docs/arcade-standard/rally.md "rallyRev 18"): its own levels. */
export const RALLY_BUILD_LEVELS: Readonly<Record<Level, RallyAttackLv>> = {
  easy: { lives: 4, paddleStart: 150, paddleMin: 84, startSpeed: 1180, capPct: 86, bumper1S: 99, bumper2S: 99, goldAtS: [1], standardW: 64, difficultW: 44 },
  normal: { lives: 3, paddleStart: 120, paddleMin: 64, startSpeed: 1400, capPct: 102, bumper1S: 30, bumper2S: 45, goldAtS: [1], standardW: 60, difficultW: 36 },
  hard: { lives: 3, paddleStart: 80, paddleMin: 44, startSpeed: 1400, capPct: 115, bumper1S: 12, bumper2S: 30, goldAtS: [1, 20], standardW: 58, difficultW: 32 },
  expert: { lives: 2, paddleStart: 76, paddleMin: 44, startSpeed: 1400, capPct: 120, bumper1S: 8, bumper2S: 24, goldAtS: [1, 15], standardW: 56, difficultW: 32 },
};

export const RALLY_ATTACK_TUNING = {
  /** A lost gold ball is replaced after this long, ticks (2 s). */
  goldBackTicks: 120,
  /** A lost blue ball waits this long at the serve spot, ticks (1.5 s). */
  blueBackTicks: 90,
  /** Each return speeds the balls up to this per cent. */
  growPct: 104,
  /** How far the paddle's edge turns a return: its sideways share of the speed, /256 (128 = 30 degrees). */
  steer: 128,
  /** A bumper never sends a ball flatter than this share of its speed up or down the court, /256. */
  steepest: 102,
  /** A gold ball's sideways share of its speed as it arrives, at most, /256. */
  goldLean: 90,
} as const;
