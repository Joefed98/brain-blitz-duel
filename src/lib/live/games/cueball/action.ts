/**
 * The moments of Cue Ball live that make a sound, from the tables as they are drawn one after another: the strike, ball on ball,
 * a cushion, a pot, a foul, a turn beginning, the black. The same for a match being played and for its replay. It only looks.
 */
import { POOL_BALL_R_V7_UNITS as R, POOL_CB, POOL_CL, POOL_CR, POOL_CT, POOL_CUE, type PoolBall } from "@/lib/arcade/pool";
import { POOL_DROP_MOUTH_TICKS } from "@/lib/arcade/pool.renderer";
import { opened } from "../opener";
import { cueBallBlackOpen, type CueBallLiveState } from "./game";

export interface CueBallCues {
  strike(hard: boolean, mine: boolean): void;
  click(force: number, mine: boolean): void;
  cushion(mine: boolean): void;
  pot(mine: boolean): void;
  foul(mine: boolean): void;
  /** This player's turn begins. */
  turn(): void;
  /** One of this player's last three seconds to shoot. */
  hurry(): void;
  /** Only the black is left for this player. */
  onBlack(): void;
  end(won: boolean | null): void;
}

/** Further apart than this the two pictures are not of one moment: the line came back, or the replay was moved. */
const JUMP_TICKS = 30;
/** A strike this fast is a hard one, units a tick. */
const HARD = 9 * 256;
const FOULED = ["scratch", "wrong-ball", "no-ball", "their-ball", "weak-break"];
const speed = (b: PoolBall) => Math.hypot(b.vx, b.vy);
const nearCushion = (b: PoolBall) => b.x < (POOL_CL + 10) * 256 + R || b.x > (POOL_CR - 10) * 256 - R || b.y < (POOL_CT + 10) * 256 + R || b.y > (POOL_CB - 10) * 256 - R;

export class CueBallAction {
  private was: CueBallLiveState | null = null;
  private clicked = -Infinity;
  private bounced = -Infinity;
  private hurried = 0;
  private ended = false;

  constructor(private readonly cues: CueBallCues) {}

  jump(): void {
    this.was = null;
    this.ended = false;
  }

  /** `clock`: the seconds left to shoot, when it is this player's shot. `end`: who has won, once it is over. */
  frame(s: CueBallLiveState, seat: number, now: number, { clock = null, end }: { clock?: number | null; end?: boolean | null | undefined } = {}): void {
    const { was, cues } = this;
    this.was = s;
    if (!was || s.tick < was.tick || s.tick - was.tick > JUMP_TICKS) return;
    if (end !== undefined && !this.ended) {
      this.ended = true;
      cues.end(end);
    }
    if (!opened(s)) return this.lag(was, s, seat, now);
    const [a, b] = [was.play, s.play];
    const shooter = b.table.shot ? b.turn : a.turn;
    const mine = shooter === seat;
    if (!a.table.shot && b.table.shot) {
      const white = b.table.balls.find((q) => q.id === POOL_CUE)!;
      cues.strike(speed(white) >= HARD, mine);
      this.clicked = this.bounced = now - 1000;
    } else if (a.table.shot) this.rolling(a.table.balls, b.table.balls, mine, now);
    for (const q of b.table.balls) {
      const at = (q.downAt ?? -1e9) + POOL_DROP_MOUTH_TICKS;
      if (q.id !== POOL_CUE && q.down && a.table.tick < at && b.table.tick >= at) cues.pot(mine);
    }
    if (b.turns !== a.turns) {
      const call = b.table.call;
      if (call && call.tick !== a.table.call?.tick && FOULED.includes(call.what)) cues.foul(call.seat === seat);
      if (cueBallBlackOpen(b.table, seat) && !cueBallBlackOpen(a.table, seat) && b.table.blackTo === null) cues.onBlack();
    }
    if (b.turn === seat && end === undefined && (b.turns !== a.turns || !opened(was)) && (a.turn !== seat || !opened(was))) cues.turn();
    if (clock === null || clock > 3) this.hurried = 4;
    else if (clock > 0 && clock < this.hurried) {
      this.hurried = clock;
      cues.hurry();
    }
  }

  private lag(was: CueBallLiveState, s: CueBallLiveState, seat: number, now: number): void {
    for (const i of [seat, 1 - seat]) {
      if (!was.opener.struck[i] && s.opener.struck[i]) this.cues.strike(false, i === seat);
      if (!was.opener.far[i] && s.opener.far[i] && now - this.bounced > 60) {
        this.bounced = now;
        this.cues.cushion(i === seat);
      }
    }
  }

  /** Ball on ball is a ball that sets off or is turned away from the cushions; one turned at a cushion is the cushion's. */
  private rolling(from: readonly PoolBall[], to: readonly PoolBall[], mine: boolean, now: number): void {
    let knock = 0;
    let bounce = false;
    to.forEach((b, i) => {
      const a = from[i]!;
      if (b.down || a.down) return;
      const dv = Math.hypot(b.vx - a.vx, b.vy - a.vy);
      const turned = (b.vx * a.vx < 0 && Math.abs(b.vx - a.vx) > 200) || (b.vy * a.vy < 0 && Math.abs(b.vy - a.vy) > 200);
      if (turned && nearCushion(b)) bounce = true;
      else if (dv > 90 && (speed(a) < 8 || dv > 0.3 * speed(a))) knock = Math.max(knock, dv);
    });
    if (knock && now - this.clicked > 45) {
      this.clicked = now;
      this.cues.click(Math.min(1, knock / (8 * 256)), mine);
    }
    if (bounce && now - this.bounced > 60) {
      this.bounced = now;
      this.cues.cushion(mine);
    }
  }
}
