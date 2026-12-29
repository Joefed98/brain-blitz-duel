/**
 * Cue Ball's turning balls (poolRev 9, 23 Dec 2026; display only, never read by the sim or the server). The sim's balls are
 * points with a velocity; this keeps how each one has turned, from the distance it moved between drawn ticks, so both
 * views show it rolling, slowing with the cloth and stopping. The white also shows its spin: a draw shot skids turning
 * backwards until it meets a ball, follow over-turns, side spins it like a top and dies away.
 *
 * Axes are the 3D scene's: x right, y up off the cloth, z towards the player's end (the table's own y). Quaternions are
 * [x, y, z, w].
 */
import { POOL_CUE, POOL_ROLL, poolBallRFor, type PoolState } from "./pool";

export type Quat = [number, number, number, number];
type V3 = [number, number, number];

/** Trial (display): how much a full follow or draw adds to the white's roll, how fast side turns it, how it dies away. */
export const POOL_TURN = { topBack: 2, side: 0.055, fadeTicks: 45, sideFadeTicks: 150 } as const;

const mulQ = (a: Quat, b: Quat): Quat => [
  a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
  a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
  a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
  a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2],
];
const turnQ = (x: number, y: number, z: number, angle: number): Quat => {
  const s = Math.sin(angle / 2);
  return [x * s, y * s, z * s, Math.cos(angle / 2)];
};
const normQ = (q: Quat): Quat => {
  const l = Math.hypot(q[0], q[1], q[2], q[3]) || 1;
  return [q[0] / l, q[1] / l, q[2] / l, q[3] / l];
};
/** A vector turned back into the ball's own frame (the inverse turn). */
export function unturn(q: Quat, v: V3): V3 {
  const [x, y, z, w] = [-q[0], -q[1], -q[2], q[3]];
  const tx = 2 * (y * v[2] - z * v[1]);
  const ty = 2 * (z * v[0] - x * v[2]);
  const tz = 2 * (x * v[1] - y * v[0]);
  return [v[0] + w * tx + y * tz - z * ty, v[1] + w * ty + z * tx - x * tz, v[2] + w * tz + x * ty - y * tx];
}

interface Turned {
  q: Quat;
  x: number;
  y: number;
}

/** Every ball's turn, stepped once per new tick drawn. */
export class PoolTurns {
  private readonly balls = new Map<number, Turned>();
  private seed = -1;
  private tick = -1;
  private contactTick = -1;
  private shot = -1;

  reset(): void {
    this.balls.clear();
    this.seed = -1;
    this.tick = -1;
    this.contactTick = -1;
    this.shot = -1;
  }

  /** The turns at a state (its balls' places, world px), stepped from the last one drawn. */
  note(s: PoolState): void {
    if (s.seed !== this.seed || s.tick < this.tick) this.reset();
    if (s.tick === this.tick) return;
    const ticks = this.tick < 0 ? 0 : s.tick - this.tick;
    this.seed = s.seed;
    this.tick = s.tick;
    if (s.shots !== this.shot) {
      this.shot = s.shots;
      this.contactTick = -1;
    }
    if (s.firstHit >= 0 && this.contactTick < 0) this.contactTick = s.tick;
    const r = poolBallRFor(s.rev);
    for (const b of s.balls) {
      const x = b.x / 256;
      const y = b.y / 256;
      const was = this.balls.get(b.id);
      if (!was) {
        this.balls.set(b.id, { q: [0, 0, 0, 1], x, y });
        continue;
      }
      const dx = x - was.x;
      const dy = y - was.y;
      const d = Math.hypot(dx, dy);
      was.x = x;
      was.y = y;
      // A jump (a ball put back on its spot) is no roll.
      if (d < 1e-4 || d > 60) continue;
      let roll = d / r;
      if (b.id === POOL_CUE && s.phase === POOL_ROLL) {
        const since = this.contactTick < 0 ? 0 : s.tick - this.contactTick;
        const left = Math.max(0, 1 - since / POOL_TURN.fadeTicks);
        roll *= 1 + POOL_TURN.topBack * (s.topBack / 100) * left;
        const spun = (s.side / 100) * POOL_TURN.side * Math.max(0, 1 - s.shotTicks / POOL_TURN.sideFadeTicks) * ticks * Math.PI;
        // Right-hand side turns the white anticlockwise seen from above, as a real cue's does.
        if (spun) was.q = mulQ(turnQ(0, 1, 0, spun), was.q);
      }
      was.q = normQ(mulQ(turnQ(dy / d, 0, -dx / d, roll), was.q));
    }
  }

  of(id: number): Quat {
    return this.balls.get(id)?.q ?? [0, 0, 0, 1];
  }
}

/** The run's turns (the stage's draw and the 3D view read the same ones, so a change of view changes nothing). */
export const POOL_TURNS = new PoolTurns();

/* ============================== The face of a ball (2D) ============================== */

/**
 * What shows at a point of a ball's face, in the ball's own frame (a unit vector): 0 its colour, 1 white, 2 the number's
 * disc (with the point on it, −1…1 across and down), 3 a slate dot (not red: the tip target's is). The number sits on top at rest, a stripe's in its white
 * band: at rest a ball looks as poolRev 8's does.
 */
export function poolFace(n: readonly [number, number, number], id: number): { at: 0 | 1 | 2 | 3; u: number; v: number } {
  if (id === POOL_CUE) {
    // Six dots, so the white's own turn shows whichever way it lies.
    const near = Math.max(Math.abs(n[0]), Math.abs(n[1]), Math.abs(n[2]));
    return { at: near > 0.965 ? 3 : 1, u: 0, v: 0 };
  }
  const disc = id >= 9 ? 0.32 : 0.38;
  if (Math.abs(n[1]) > 0.5 && Math.hypot(n[0], n[2]) < disc) return { at: 2, u: n[0] / disc, v: (n[2] / disc) * Math.sign(n[1]) };
  if (id >= 9 && Math.abs(n[2]) < 0.36) return { at: 1, u: 0, v: 0 };
  return { at: 0, u: 0, v: 0 };
}
