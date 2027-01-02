/**
 * What a drawn frame of The Storm live needs besides where things are (view.ts): the other spark's trail, what was just sent or
 * taken off, whose arena is on the screen, and the moments that make a sound. The same for a match being played and its replay.
 * It only looks at the game.
 */
import type { StormState } from "@/lib/arcade/storm";
import { attackSeen, waitingIn } from "../kit/attack";
import { inStrikesWay, seatIn, type StormSeat, type Volley } from "./game";

export interface StormMoment {
  /** The arena's own player, and the other. */
  mine: StormSeat;
  theirs: StormSeat;
  tick: number;
}
export interface Float {
  text: string;
  /** Where the gold was, world px. */
  x: number;
  y: number;
  /** 0 to 1 as it goes. */
  k: number;
  sent: boolean;
}
export interface ArenaFrame {
  run: StormState;
  /** The moment, in ticks. */
  tick: number;
  volley: Volley | null;
  /** What is coming to this arena. */
  coming: ReturnType<typeof attackSeen>;
  /** The other player's spark, and where it has lately been, world px; null while they are out of the storm. */
  other: readonly { x: number; y: number }[] | null;
  floats: readonly Float[];
  /** This player's arena (true), or the other's while they wait. Which colour the sender's strikes and the other spark take. */
  own: boolean;
  still: boolean;
}
/** What is heard, besides the storm itself. */
export interface StormCues {
  /** Every frame of this player's own run: the storm's own sounds. */
  run(state: StormState, running: boolean): void;
  sent(n: number): void;
  off(n: number): void;
  coming(): void;
  marked(): void;
  strikes(): void;
  /** What this player sent hit the other. */
  hitThem(): void;
}

const FLOAT_MS = 900;
const TRAIL = 9;
/** Struck out of the last storm, a player sees their own finish this long, and then the other's arena. */
export const WATCH_AFTER_TICKS = 150;

export class StormLiveAction {
  private floats: (Omit<Float, "k"> & { at: number })[] = [];
  private trail: { x: number; y: number }[] = [];
  private trailOf = -1;
  /** The most of each that has been seen: late news can take a tick back, and nothing is told twice. */
  private most: { sent: number; answered: number; waiting: number; mark: number; go: number; struck: number } | null = null;

  constructor(private readonly cues: StormCues | null) {}

  /** Forgets what came before: the replay was moved, or turned round. */
  jump(): void {
    this.floats = [];
    this.trail = [];
    this.most = null;
  }

  /** `watches`: this player may be shown the other's arena once their own run has ended. */
  frame({ mine, theirs, tick }: StormMoment, now: number, { still = false, running = true, watches = true }: { still?: boolean; running?: boolean; watches?: boolean } = {}): ArenaFrame {
    const { cues } = this;
    const { lane, volley } = mine;
    const was = this.most;
    const waiting = waitingIn(lane);
    const live = volley && tick >= volley.go ? volley.at : 0;
    if (was && running) {
      const cells = mine.run.plan.cells;
      const say = (n: number, sent: boolean): void => {
        // The newest strike whose gold this player had.
        let c = cells.length - 1;
        while (c > 0 && !(inStrikesWay(c) && cells[c]!.end < tick && mine.run.got & (1 << c))) c--;
        // One of each at a time, so two never lie over each other.
        this.floats = this.floats.filter((f) => f.sent !== sent);
        this.floats.push({ text: sent ? `Sent ${n}` : `Took ${n} off`, x: cells[c]!.x / 256, y: cells[c]!.y / 256 + (sent ? 0 : 20), sent, at: now });
      };
      if (lane.answered > was.answered) {
        say(lane.answered - was.answered, false);
        cues?.off(lane.answered - was.answered);
      }
      if (lane.sent > was.sent) {
        say(lane.sent - was.sent, true);
        cues?.sent(lane.sent - was.sent);
      }
      if (waiting > was.waiting) cues?.coming();
      if (volley && volley.at > was.mark) cues?.marked();
      if (live > was.go) cues?.strikes();
      if (theirs.struck > was.struck) cues?.hitThem();
    }
    cues?.run(mine.run, running);
    this.most = {
      sent: Math.max(was?.sent ?? 0, lane.sent), answered: Math.max(was?.answered ?? 0, lane.answered), waiting,
      mark: Math.max(was?.mark ?? 0, volley?.at ?? 0), go: Math.max(was?.go ?? 0, live), struck: Math.max(was?.struck ?? 0, theirs.struck),
    };
    this.floats = this.floats.filter((f) => now - f.at < FLOAT_MS);

    const own = !(watches && mine.run.ended === 2 && tick > mine.run.endTick + WATCH_AFTER_TICKS && !theirs.run.ended);
    const [here, there] = own ? [mine, theirs] : [theirs, mine];
    if (!seatIn(there)) this.trail = [];
    else {
      if (this.trailOf !== (own ? 1 : 0)) this.trail = [];
      this.trailOf = own ? 1 : 0;
      this.trail.push({ x: there.run.px / 256, y: there.run.py / 256 });
      if (this.trail.length > TRAIL) this.trail.shift();
    }
    const v = here.volley;
    return {
      run: here.run, tick: own ? tick : here.run.tick, own, still,
      volley: v && seatIn(here) && here.run.tick <= v.end + 6 ? v : null,
      coming: seatIn(here) ? attackSeen(here.lane, here.run.tick) : null,
      other: this.trail.length ? [...this.trail] : null,
      floats: own ? this.floats.map(({ at, ...f }) => ({ ...f, k: (now - at) / FLOAT_MS })) : [],
    };
  }
}
