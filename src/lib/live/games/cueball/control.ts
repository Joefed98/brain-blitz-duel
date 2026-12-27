/**
 * The player's hand at the live table: Cue Ball's one cue action from above (src/lib/arcade/poolCue.ts, the same figures as
 * solo), the white carried when it is in hand, and the lag's straight pull. No DOM: positions are the world's px, times ms,
 * `scale` CSS px a world px. It says what to send; the caller sends it.
 */
import { fp } from "@/lib/arcade/engine";
import { POOL9_TRIAL as T, PoolAimDrag, PoolCueHand, poolWrapAngle } from "@/lib/arcade/poolCue";
import { POOL_CUE, POOL_INPUT_SHOT, POOL_POWER_MAX, poolShot2 } from "@/lib/arcade/pool";
import { CUE_BALL_INPUT_LAG, LAG_X, type LagState } from "./lag";
import { CUE_BALL_INPUT_PLACE, cueBallMayPlace, HAND_NONE, type CueBallTable } from "./game";
import type { CueBallShown } from "./view";

export interface CuePress {
  k: number;
  payload: number[];
}

export class CueBallControl {
  angle = -Math.PI / 2;
  tip = { x: 0, y: 0 };
  /** The white being carried (units), and whether it may go down there. */
  carried: { x: number; y: number; free: boolean } | null = null;
  scale = 1;
  private hand: PoolCueHand | null = null;
  private drag: { aim: PoolAimDrag; round: number } | null = null;
  private from = { x: 0, y: 0, at: 0, moved: 0, lastX: 0, lastY: 0 };
  private turn = -1;
  private grip = { x: 0, y: 0 };

  /** A new turn: the cue points at the nearest ball the player may hit, the tip back in the middle. */
  begin(turns: number, table: CueBallTable, owns: (id: number) => boolean): void {
    if (turns === this.turn) return;
    this.turn = turns;
    this.drop();
    this.tip = { x: 0, y: 0 };
    const white = table.balls[0]!;
    const near = table.balls
      .filter((b) => b.id !== POOL_CUE && !b.down && (table.breaking || owns(b.id)))
      .sort((a, b) => Math.hypot(a.x - white.x, a.y - white.y) - Math.hypot(b.x - white.x, b.y - white.y))[0];
    if (near) this.angle = Math.atan2(near.y - white.y, near.x - white.x);
  }

  /** Puts everything down with no shot (a second finger, a lost touch, the end of the turn). */
  drop(): void {
    this.hand?.cancel();
    this.hand = null;
    this.drag = null;
    this.carried = null;
  }

  get pull(): { power: number; back: number } {
    const h = this.hand;
    return h && !h.done ? { power: Math.min(1, h.pull.power), back: (h.pull.back * h.full) / this.scale } : { power: 0, back: 0 };
  }

  shown(turns: number): CueBallShown {
    const { power, back } = this.pull;
    return { turns, angle: this.angle, power, back, tip: this.tip, white: this.carried };
  }

  down(x: number, y: number, at: number, table: CueBallTable): void {
    if (this.hand?.carrying) return;
    this.drop();
    this.from = { x, y, at, moved: 0, lastX: x, lastY: y };
    const white = table.balls[0]!;
    const wx = white.x / 256;
    const wy = white.y / 256;
    const dist = Math.hypot(x - wx, y - wy);
    if (table.hand !== HAND_NONE && dist * this.scale <= 30) {
      this.grip = { x: wx - x, y: wy - y };
      this.carried = { x: white.x, y: white.y, free: true };
      return;
    }
    const bx = -Math.cos(this.angle);
    const by = -Math.sin(this.angle);
    const along = (x - wx) * bx + (y - wy) * by;
    const across = Math.abs((x - wx) * by - (y - wy) * bx) * this.scale;
    if (along >= 0 && along <= 300 && across <= T.gripPx) this.hand = new PoolCueHand(along * this.scale, at);
    else this.drag = { aim: new PoolAimDrag(at), round: Math.atan2(y - wy, x - wx) };
  }

  move(x: number, y: number, at: number, table: CueBallTable): CuePress | null {
    const f = this.from;
    f.moved += Math.hypot(x - f.lastX, y - f.lastY) * this.scale;
    f.lastX = x;
    f.lastY = y;
    const white = table.balls[0]!;
    const wx = white.x / 256;
    const wy = white.y / 256;
    if (this.carried) {
      const to = { x: fp(x + this.grip.x), y: fp(y + this.grip.y) };
      this.carried = { x: Math.round(to.x), y: Math.round(to.y), free: cueBallMayPlace(table.balls, table.hand, Math.round(to.x), Math.round(to.y)) };
      return null;
    }
    const bx = -Math.cos(this.angle);
    const by = -Math.sin(this.angle);
    if (this.hand) {
      const power = this.hand.move(((x - wx) * bx + (y - wy) * by) * this.scale, at);
      if (power !== null) return this.shot(power);
      // Mostly across the cue, and hardly back: the hand is turning the aim, not pulling.
      const off = Math.abs((x - f.x) * by - (y - f.y) * bx) * this.scale;
      if (off >= T.gripTurnPx && off > 1.5 * this.hand.length) {
        this.drop();
        this.drag = { aim: new PoolAimDrag(at), round: Math.atan2(y - wy, x - wx) };
      }
      return null;
    }
    if (this.drag) {
      const round = Math.atan2(y - wy, x - wx);
      const dist = Math.hypot(x - wx, y - wy);
      if (dist > 12) this.angle = poolWrapAngle(this.angle + this.drag.aim.above(poolWrapAngle(round - this.drag.round), dist * this.scale, at));
      this.drag.round = round;
    }
    return null;
  }

  up(x: number, y: number, at: number, table: CueBallTable): CuePress | null {
    const press = this.move(x, y, at, table);
    if (press) return press;
    const put = this.carried;
    const tapped = this.from.moved < T.tapPx && at - this.from.at < T.tapMs;
    if (put) {
      this.drop();
      return put.free && !tapped ? { k: CUE_BALL_INPUT_PLACE, payload: [put.x, put.y] } : null;
    }
    this.hand?.release(at);
    if (!this.hand?.carrying) this.drop();
    if (tapped) this.pointAt(x, y, table);
    return null;
  }

  /** A tap points the cue at the ball under it, or at the spot itself. */
  private pointAt(x: number, y: number, table: CueBallTable): void {
    const white = table.balls[0]!;
    const near = table.balls
      .filter((b) => b.id !== POOL_CUE && !b.down)
      .map((b) => ({ x: b.x / 256, y: b.y / 256, d: Math.hypot(b.x / 256 - x, b.y / 256 - y) }))
      .sort((a, b) => a.d - b.d)[0];
    const to = near && near.d * this.scale < 22 ? near : { x, y };
    if (Math.hypot(to.x - white.x / 256, to.y - white.y / 256) >= 12) this.angle = Math.atan2(to.y - white.y / 256, to.x - white.x / 256);
  }

  /** Every frame: a cue held still is read, and one let go on the push runs on to the white. */
  tick(at: number): CuePress | null {
    const power = this.hand?.tick(at) ?? null;
    return power === null ? null : this.shot(power);
  }

  private shot(power: number): CuePress {
    const { c, d } = poolShot2(Math.round(power * POOL_POWER_MAX), this.tip.x, this.tip.y);
    const payload = [Math.round(Math.cos(this.angle) * 4000), Math.round(Math.sin(this.angle) * 4000), c, d];
    this.drop();
    return { k: POOL_INPUT_SHOT, payload };
  }

  /* The lag: the pull alone, anywhere in the player's half. */
  lagDown(y: number, at: number): void {
    if (!this.hand) this.hand = new PoolCueHand(y * this.scale, at);
  }
  lagMove(y: number, at: number): CuePress | null {
    return this.lagged(this.hand?.move(y * this.scale, at) ?? null);
  }
  lagUp(y: number, at: number): CuePress | null {
    const press = this.lagMove(y, at);
    if (press) return press;
    this.hand?.release(at);
    if (!this.hand?.carrying) this.drop();
    return null;
  }
  lagTick(at: number): CuePress | null {
    return this.lagged(this.hand?.tick(at) ?? null);
  }
  private lagged(power: number | null): CuePress | null {
    if (power === null) return null;
    this.drop();
    return { k: CUE_BALL_INPUT_LAG, payload: [Math.max(1, Math.round(power * POOL_POWER_MAX))] };
  }
}

/** Whether a seat may still play its lag. */
export const lagOpen = (o: LagState, seat: number): boolean => o.first === null && o.tick >= o.since && !o.struck[seat] && seat >= 0 && seat < LAG_X.length;
