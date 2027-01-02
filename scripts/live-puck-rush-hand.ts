/** The scripted thumb of live Puck Rush's two bench pages (live-puck-rush-harness.tsx, live-puck-rush-tv-harness.tsx). Not a check. */
import { PR_U } from "../src/lib/arcade/puckrush";
import { PUCK_RUSH_LIVE_PLAY, PUCK_RUSH_LIVE_REACH, puckRushLiveReach } from "../src/lib/live/games/puckrush/game";
import { PUCK_RUSH_LIVE_TUNING } from "../src/lib/live/games/puckrush/tuning";
import type { PuckRushLiveView } from "../src/lib/live/games/puckrush/view";

type Spot = { x: number; y: number };
const S = puckRushLiveReach(PUCK_RUSH_LIVE_TUNING);
const [SX, LOW, HIGH] = [S.x / PR_U, S.low / PR_U, S.high / PR_U];
const REACH = PUCK_RUSH_LIVE_REACH / PR_U;
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

/** Who is to score next: the first goal of the list its player hasn't had yet, so one that goes in by accident costs nobody theirs. */
export function nextScorer<T>(wins: readonly T[], goals: (who: T) => number): T | undefined {
  const had = new Map<T, number>();
  return wins.find((who) => {
    had.set(who, (had.get(who) ?? 0) + 1);
    return had.get(who)! > goals(who);
  });
}

/** One player's thumb: the scorer strikes at the goal, the other taps the puck over and keeps out of the way, and with nothing to win both stand aside. */
export class Hand {
  at: Spot = { x: 0, y: -1.35 };
  private through: Spot | null = null;
  move(v: PuckRushLiveView, wins: boolean | null, dt: number): Spot {
    const p = v.puck;
    const vel = { x: v.state.vx / PR_U, y: v.state.vy / PR_U };
    const aside = { x: p.x > 0 ? -0.8 : 0.8, y: -1.5 };
    let to: Spot;
    if (v.state.phase !== PUCK_RUSH_LIVE_PLAY || p.y > -0.02) {
      this.through = null;
      to = wins ? { x: clamp(p.x * 0.4, -0.3, 0.3), y: -1.45 } : aside;
    } else if (wins === null) to = aside;
    else if (vel.y < -0.02) {
      this.through = null;
      to = wins ? { x: clamp(p.x + (vel.x * (-1.45 - p.y)) / vel.y, -0.6, 0.6), y: -1.45 } : aside;
    } else if (this.through) {
      to = this.through;
      if (Math.hypot(this.at.x - to.x, this.at.y - to.y) < 0.02) this.through = null;
    } else {
      // Wind up behind where it will be, then drive through it.
      const q = { x: clamp(p.x + vel.x * 10, -0.9, 0.9), y: clamp(p.y + vel.y * 10, -1.65, 0) };
      const aim = wins ? { x: 0, y: 1.8 } : { x: p.x > 0 ? 0.75 : -0.75, y: 1 };
      const d = Math.hypot(aim.x - q.x, aim.y - q.y);
      const dir = { x: (aim.x - q.x) / d, y: (aim.y - q.y) / d };
      to = { x: clamp(q.x - dir.x * (REACH + 0.18), -SX, SX), y: clamp(q.y - dir.y * (REACH + 0.18), LOW, HIGH) };
      if (Math.hypot(this.at.x - to.x, this.at.y - to.y) < 0.05) this.through = to = { x: clamp(q.x + dir.x * 0.2, -SX, SX), y: clamp(q.y + dir.y * 0.2, LOW, HIGH) };
    }
    const reach = ((wins ? 0.12 : 0.06) * dt * 60) / 1000;
    const far = Math.hypot(to.x - this.at.x, to.y - this.at.y);
    const k = far > reach ? reach / far : 1;
    this.at = { x: this.at.x + (to.x - this.at.x) * k, y: this.at.y + (to.y - this.at.y) * k };
    return this.at;
  }
}
