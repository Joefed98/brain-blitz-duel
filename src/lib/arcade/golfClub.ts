/**
 * Crazy Golf's club (golfRev 7, 23 Dec 2026, Joe: the club only, no golfer): where the putter or the wedge is at a state,
 * for both views. Pure and display only; the sim never reads it. It draws back with the pull, starts down on the tick the
 * stroke is let go, meets the ball on the sim's own strike tick (never before or after), follows through and lifts away.
 */
import { MG_AIM, MG_INPUT_CHIP, MG_POWER_MAX, MG_SWING, MG7_STRIKE_TICKS, MINIGOLF_REV_CLUB, type MinigolfState } from "./minigolf";

/** World px and ticks, all for Joe's tuning (TRIAL). */
export const GOLF_CLUB = {
  /** The gap between the club's face and the ball at address, and the furthest it draws back behind that. */
  rest: 2,
  draw: 30,
  /** The furthest the follow-through runs past the ball's place, over `followTicks`, then the club lifts away. */
  follow: 18,
  followTicks: 10,
  awayTicks: 14,
} as const;

export interface GolfClubPose {
  chip: boolean;
  /** The line of the shot (a unit vector) and the ball's place it is played from (sim units). */
  dx: number;
  dy: number;
  x: number;
  y: number;
  /** How far the club's face is behind the ball's edge along the line (world px; below 0 is past it). */
  back: number;
  /** The club's height off the ground, 0 to 1 (a wedge's backswing, any club lifting away), and how solid it is drawn. */
  lift: number;
  alpha: number;
}

export function golfClubPose(s: MinigolfState, aim: { dx: number; dy: number; power: number; chip: boolean } | null, chipHeld: boolean): GolfClubPose | null {
  if (s.rev < MINIGOLF_REV_CLUB || s.over) return null;
  if (s.phase === MG_AIM) {
    const cup = s.course[s.hole]!.cup;
    const dx = aim ? aim.dx : cup.x - s.x;
    const dy = aim ? aim.dy : cup.y - s.y;
    const l = Math.hypot(dx, dy) || 1;
    const chip = aim ? aim.chip : chipHeld;
    const p = aim ? Math.max(0, Math.min(1, aim.power)) : 0;
    return { chip, dx: dx / l, dy: dy / l, x: s.x, y: s.y, back: GOLF_CLUB.rest + p * GOLF_CLUB.draw, lift: chip ? p : p * 0.15, alpha: 1 };
  }
  const sw = s.sw;
  if (!sw) return null;
  const l = Math.hypot(sw.a, sw.b) || 1;
  const p = sw.c / MG_POWER_MAX;
  const chip = sw.k === MG_INPUT_CHIP;
  const line = { chip, dx: sw.a / l, dy: sw.b / l, x: s.fromX, y: s.fromY };
  if (s.phase === MG_SWING) {
    // Quickening all the way down: the face is on the ball's edge exactly as the sim strikes it.
    const u = Math.max(0, Math.min(1, 1 - (sw.at - s.tick) / MG7_STRIKE_TICKS));
    const left = 1 - u * u;
    return { ...line, back: (GOLF_CLUB.rest + p * GOLF_CLUB.draw) * left, lift: (chip ? p : p * 0.15) * left, alpha: 1 };
  }
  const since = s.tick - sw.at;
  if (since < 0 || since >= GOLF_CLUB.followTicks + GOLF_CLUB.awayTicks) return null;
  const k = Math.min(1, since / GOLF_CLUB.followTicks);
  const out = 1 - (1 - k) * (1 - k);
  const away = Math.max(0, since - GOLF_CLUB.followTicks) / GOLF_CLUB.awayTicks;
  const reach = 3 + p * (GOLF_CLUB.follow - 3);
  return { ...line, back: -reach * out, lift: Math.min(1, (chip ? 0.7 : 0.2) * p * out + away * 0.6), alpha: 1 - away };
}
