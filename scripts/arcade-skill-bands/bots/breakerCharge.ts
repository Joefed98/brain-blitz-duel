/**
 * Breaker's player on brkRev 16 and 17 (charged returns, stored powers, the last launch). They read where the next ball will
 * come down, go there and stand: standing for a third of a second is what charges the return. They miss as people do. The
 * landing is read late and with an error that shrinks as the ball falls, a correction moves the paddle and loses the charge,
 * the finger puts the paddle a little off, and with several balls attention sits on one at a time. Stronger players look for
 * the part of the paddle that opens the wall. On brkRev 17 a held ball is aimed at the bricks left: a look at a few
 * directions, blurred by the level's judgement, and a release with the level's pointing error.
 *
 * `style`: "plays" stands and charges; "returns" plays the same reads but never stands still (the safe way brkRev 17 caps).
 */
import { ARCADE_INPUT_BUTTON, ARCADE_INPUT_DRAG, type ArcadeInputEvent } from "../../../src/lib/arcade/engine";
import {
  BRK16_LASER, BRK17_AIM_PX, BRK17_HOLD_TICKS, brk16Next, BRK_BALL_R, BRK_BRICK_H, BRK_ROW_PITCH, BRK_V9_W, BRK_WALL, BRK_WALL_Y, brkBrickAtDeep, brkPaddleWOf, brkPaddleY,
  type BrkBall, type BrkState,
} from "../../../src/lib/arcade/breaker";
import { driveEvents, type BotCtx, type BotResult } from "../bot";
import type { SkillLevel } from "../human";

/** Finger top speed, px a tick; the landing read's error, px a tick of flight left; where the finger puts the paddle, sd px. */
const FINGER: Record<SkillLevel, number> = { weak: 12, average: 18, good: 23, great: 28, near: 32, elite: 34, perfect: 34 };
const READ: Record<SkillLevel, number> = { weak: 0.4, average: 0.28, good: 0.19, great: 0.12, near: 0.075, elite: 0.055, perfect: 0 };
const PLACE: Record<SkillLevel, number> = { weak: 20, average: 15, good: 11, great: 8, near: 6, elite: 5, perfect: 0 };
/** The chance of working a return towards the bricks instead of only catching it, and of following the ball itself. */
const STEER: Record<SkillLevel, number> = { weak: 0, average: 0.15, good: 0.4, great: 0.65, near: 0.85, elite: 0.95, perfect: 1 };
const CHASE: Record<SkillLevel, number> = { weak: 0.45, average: 0.15, good: 0.05, great: 0, near: 0, elite: 0, perfect: 0 };

export interface BreakerChargeOpts {
  style?: "plays" | "returns";
}

const LO = BRK_WALL + BRK_BALL_R;
const HI = BRK_V9_W - BRK_WALL - BRK_BALL_R;

/** Where and when a falling ball reaches the paddle's line, off the side walls only. */
function landing(b: BrkBall, lineY: number): { x: number; t: number } | null {
  if (b.vy <= 0) return null;
  const t = (lineY * 256 - b.y) / b.vy;
  if (t < -1) return null;
  const w = (HI - LO) * 256;
  let x = b.x + b.vx * Math.max(0, t) - LO * 256;
  x = ((x % (2 * w)) + 2 * w) % (2 * w);
  if (x > w) x = 2 * w - x;
  return { x: x / 256 + LO, t: Math.max(0, t) };
}

export function breakerChargeBot({ game, seed, human }: BotCtx, o: BreakerChargeOpts = {}): BotResult & { state: BrkState } {
  const level = human.level;
  const init = game.init(seed) as BrkState;
  const W = brkPaddleWOf(init);
  const lineY = brkPaddleY(init) - BRK_BALL_R;
  const lag = human.lagTicks();
  const speed = FINGER[level];
  const history: BrkState[] = [];
  const reads = new Map<string, { err: number; off: number; place: number; chase: boolean }>();
  let finger = init.paddleX;
  let sent = init.aimX;
  let goal = finger;
  let focus = "";
  let moveAt = 0;
  let tapAt = -1;
  let frozen = 0;
  let shot: { fire: number; at: number } | null = null;

  /** What the wall loses in the seconds after a landing taken `off` px from the paddle's middle, standing still. */
  const worth = (s0: BrkState, x: number, off: number): number => {
    let s = s0;
    const at = Math.round(Math.max(0, Math.min(BRK_V9_W, x - off)));
    let up = false;
    for (let i = 0; i < 190 && !game.isOver(s); i++) {
      s = game.step(s, up ? null : { t: s.tick + 1, k: ARCADE_INPUT_DRAG, a: at, b: 0, c: 0, d: 0 });
      if (s.balls.some((b) => b.vy < 0 && b.y > (lineY - 20) * 256)) up = true;
      else if (up && s.balls.every((b) => b.vy > 0 && b.y > (lineY - 60) * 256)) break;
      if (s.losses > s0.losses) return -20;
    }
    return s.hits - s0.hits + (s.cleared ? 10 : 0);
  };
  /** The best direction for a held ball: the bricks its flight takes, sooner better. */
  const aimAt = (s0: BrkState, after: number): number => {
    const offs: number[] = [];
    for (let d = -BRK17_AIM_PX; d <= BRK17_AIM_PX; d += 6) if (s0.paddleX + d >= 0 && s0.paddleX + d <= BRK_V9_W) offs.push(d);
    const base = Array.from({ length: after }).reduce<BrkState>((s) => (game.isOver(s) ? s : game.step(s, null)), s0);
    const values = offs.map((d) => {
      let s = game.step(base, { t: base.tick + 1, k: ARCADE_INPUT_DRAG, a: s0.paddleX + d, b: 0, c: 0, d: 0 });
      if (s.hold! > 0) s = game.step(s, { t: s.tick + 1, k: ARCADE_INPUT_BUTTON, a: 0, b: 0, c: 0, d: 0 });
      let w = 0;
      for (let i = 0; i < 170 && !game.isOver(s); i++) {
        const before = s.hits;
        s = game.step(s, null);
        w += (s.hits - before) * (2 - i / 170);
        if (s.balls.every((b) => b.vy > 0 && b.y > (lineY - 60) * 256)) break;
      }
      return w + (s.cleared ? 6 : 0);
    });
    return s0.paddleX + offs[human.pick(values)]!;
  };

  const r = driveEvents<BrkState>(game, (s, t): Omit<ArcadeInputEvent, "t"> | null => {
    history.push(s);
    const seen = history[Math.max(0, history.length - 1 - lag)]!;
    const press = { k: ARCADE_INPUT_BUTTON, a: 0, b: 0, c: 0, d: 0 };
    const drag = (to: number, v = speed) => {
      finger += Math.max(-v, Math.min(v, to - finger));
      const a = Math.max(0, Math.min(BRK_V9_W, Math.round(finger)));
      if (a === sent) return null;
      sent = a;
      return { k: ARCADE_INPUT_DRAG, a, b: 0, c: 0, d: 0 };
    };

    /* brkRev 17's held ball: see it, turn the aim, let go. */
    if ((s.hold ?? 0) > 0) {
      if (!shot) {
        const start = human.reactTicks();
        const think = human.thinkTicks(500);
        const wait = Math.min(BRK17_HOLD_TICKS - 25, start + think);
        const at = aimAt(s, wait + 12) + human.aim(1, 0.7);
        shot = { at, fire: t + Math.min(BRK17_HOLD_TICKS - 4, wait + 14 + Math.max(0, human.timingTicks())) };
        moveAt = t + wait;
        finger = s.paddleX;
      }
      if (t >= shot.fire) {
        finger = s.paddleX;
        sent = s.paddleX;
        return press;
      }
      return t >= moveAt ? drag(shot.at) : null;
    }
    if (shot) {
      shot = null;
      finger = s.paddleX;
      sent = s.aimX;
      goal = finger;
      focus = "";
      frozen = t + human.reactTicks();
    }

    /* A waiting ball: launch it. */
    if (s.pause > 0) {
      if (tapAt < t - 200 || tapAt < 0) tapAt = t + human.reactTicks() + human.thinkTicks(350);
      focus = "";
      if (t === tapAt) {
        tapAt = -1;
        frozen = t + 8;
        return press;
      }
      return null;
    }

    const falling = seen.balls
      .map((b, i) => ({ l: landing(b, lineY), b, id: `${i}:${Math.sign(b.vx)}:${seen.hits}:${seen.losses}:${seen.charged}` }))
      .filter((c): c is { l: { x: number; t: number }; b: BrkBall; id: string } => c.l !== null)
      .sort((a, b) => a.l.t - b.l.t);
    const next = falling[0];

    /* A stored power: a tap while no ball is about to land. */
    const at = brk16Next(s);
    if (at >= 0 && t >= frozen && (tapAt < 0 || tapAt < t - 30)) {
      let useful = s.balls.length < 3;
      if (s.queue![at] === BRK16_LASER) {
        let n = 0;
        for (let row = s.lv16!.rows - 1; row >= 0; row--) {
          const i = brkBrickAtDeep(s, s.paddleX, BRK_WALL_Y + row * BRK_ROW_PITCH + BRK_BRICK_H / 2, t);
          if (i >= 0 && s.bricks[i]! > 0) n++;
        }
        useful = n >= 2;
      }
      if (useful && (!next || next.l.t > 45)) tapAt = t + human.reactTicks();
    }
    if (tapAt === t) {
      tapAt = -1;
      frozen = t + 8;
      return press;
    }
    if (t < frozen) return null;

    if (next) {
      let read = reads.get(next.id);
      if (!read) {
        let off = 0;
        if (human.chance(STEER[level])) {
          const offs = [-0.36, -0.18, 0, 0.18, 0.36].map((f) => f * W);
          off = offs[human.pick(offs.map((f) => worth(s, next.l.x, f)))]!;
        }
        read = { err: human.normal(), off, place: human.normal() * PLACE[level], chase: human.chance(CHASE[level]) };
        reads.set(next.id, read);
        if (focus !== next.id) {
          focus = next.id;
          moveAt = t + Math.max(0, human.reactTicks() - lag);
          goal = NaN;
        }
      }
      if (t >= moveAt) {
        const x = read.chase ? next.b.x / 256 : next.l.x + read.err * READ[level] * next.l.t;
        const want = x - read.off + read.place * 0.7;
        // Go once, then stand: put right only what would miss.
        if (Number.isNaN(goal) || read.chase || Math.abs(want - goal) > W * 0.22) goal = want;
      }
    }
    if (Number.isNaN(goal)) return o.style === "returns" ? drag(finger + (t % 8 < 4 ? 4 : -4)) : null;
    // Never standing: the same catch, the finger always moving a little.
    return drag(o.style === "returns" ? goal + (t % 8 < 4 ? 5 : -5) : goal);
  }, init);
  return r;
}
