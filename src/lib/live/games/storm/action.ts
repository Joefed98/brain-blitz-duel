/**
 * What a drawn frame of The Storm live needs besides where things are (view.ts): the other spark's trail, what was just sent or
 * taken off (the kit's: ../kit/attackWatch.ts), whose arena is on the screen, and the moments that make a sound. The same for a match being played and its replay.
 * It only looks at the game.
 */
import type { StormState } from "@/lib/arcade/storm";
import type { AttackLane } from "../kit/attack";
import { AttackWatch, type AttackMoment } from "../kit/attackWatch";
import { ATTACK_WORD_MS, said, standing, type AttackTongue } from "../kit/attackWords";
import type { HudWord } from "../kit/hud";
import { inStrikesWay, seatIn, type StormSeat, type Volley } from "./game";

export interface StormMoment {
  /** The arena's own player, and the other. */
  mine: StormSeat;
  theirs: StormSeat;
  tick: number;
}
export interface ArenaFrame {
  run: StormState;
  /** The moment, in ticks. */
  tick: number;
  volley: Volley | null;
  /** What is coming to this arena; null while its player is out. */
  lane: AttackLane | null;
  /** What was lately sent and taken off, and where the gold was that did it, world px. */
  moments: readonly AttackMoment[];
  gold: { x: number; y: number };
  /** The attack in words: what just happened, or what is coming. */
  word: HudWord | null;
  now: number;
  /** The other player's spark, and where it has lately been, world px; null while they are out of the storm. */
  other: readonly { x: number; y: number }[] | null;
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
  coming(n: number): void;
  marked(): void;
  strikes(): void;
  /** What this player sent hit the other. */
  hitThem(): void;
}

/** The kit's words for it: what is sent, what takes it off, what keeps a streak. */
export const stormTongue = (rival: string): AttackTongue => ({ rival, unit: ["strike", "strikes"], answer: "Gold takes it off", again: "Next gold: +1" });

const TRAIL = 9;
/** Struck out of the last storm, a player sees their own finish this long, and then the other's arena. */
export const WATCH_AFTER_TICKS = 150;

export class StormLiveAction {
  private readonly attack: AttackWatch;
  private gold = { x: 0, y: 0 };
  private trail: { x: number; y: number }[] = [];
  private trailOf = -1;
  /** The newest strike and hit that were told: late news can take a tick back, and nothing is told twice. */
  private most: { go: number; struck: number } | null = null;

  constructor(private readonly cues: StormCues | null) {
    this.attack = new AttackWatch(cues && { send: (n) => cues.sent(n), cancel: (n) => cues.off(n), coming: (n) => cues.coming(n), land: () => cues.marked() }, 0);
  }

  /** Forgets what came before: the replay was moved, or turned round. */
  jump(): void {
    this.attack.jump();
    this.trail = [];
    this.most = null;
  }

  /** `watches`: this player may be shown the other's arena once their own run has ended. `rival`: whom what is sent goes to, in words. */
  frame({ mine, theirs, tick }: StormMoment, now: number, { still = false, running = true, watches = true, rival = null }: { still?: boolean; running?: boolean; watches?: boolean; rival?: string | null } = {}): ArenaFrame {
    const { cues } = this;
    const { lane, volley } = mine;
    const was = this.most;
    const live = volley && tick >= volley.go ? volley.at : 0;
    if (!running) this.attack.jump();
    const moments = this.attack.frame(lane, now);
    const fresh = moments.some((m) => m.at === now && (m.k === "send" || m.k === "cancel"));
    if (fresh) {
      // The newest strike whose gold this player had.
      const { cells } = mine.run.plan;
      let c = cells.length - 1;
      while (c > 0 && !(inStrikesWay(c) && cells[c]!.end < tick && mine.run.got & (1 << c))) c--;
      this.gold = { x: cells[c]!.x / 256, y: cells[c]!.y / 256 };
    }
    if (was && running) {
      if (live > was.go) cues?.strikes();
      if (theirs.struck > was.struck) cues?.hitThem();
    }
    cues?.run(mine.run, running);
    this.most = { go: Math.max(was?.go ?? 0, live), struck: Math.max(was?.struck ?? 0, theirs.struck) };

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
      lane: seatIn(here) ? here.lane : null, moments: own ? moments : [], gold: this.gold, now,
      word: own && rival !== null && seatIn(here) ? this.word(moments, here, rival, now) : null,
      other: this.trail.length ? [...this.trail] : null,
    };
  }

  private word(moments: readonly AttackMoment[], here: StormSeat, rival: string, now: number): HudWord | null {
    const tongue = stormTongue(rival);
    const last = [...moments].reverse().find((m) => (m.k === "send" || m.k === "cancel") && now - m.at < ATTACK_WORD_MS);
    return last ? said(last, tongue) : standing(here.lane, here.run.tick, tongue);
  }
}
