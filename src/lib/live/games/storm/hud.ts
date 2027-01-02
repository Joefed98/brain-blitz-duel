/**
 * What The Storm live's screen says at a moment: everything but the arena. What every live game says is the kit's (../kit/hud.ts).
 * A check can drive it.
 */
import { stormHitsLeft, stormIsOut, STORM_RUN_TICKS, STORM_THREE_TICKS } from "@/lib/arcade/storm";
import { TICKS_PER_SECOND } from "@/lib/arcade/engine";
import type { MatchLineState } from "../../match/line";
import { waitingIn } from "../kit/attack";
import { said, standing } from "../kit/attackWords";
import { LiveHud, WORD_MS, type StageHud } from "../kit/hud";
import { stormTongue, WATCH_AFTER_TICKS } from "./action";
import type { StormLiveState, StormSeat } from "./game";
import { backIn, type StormLiveView } from "./view";

export interface SeatHud {
  /** Hits it can still take in this storm. */
  lives: number;
  /** Out of this storm: seconds until the next, or 0 for the rest of the match. Null while in. */
  out: number | null;
}
export interface Hud extends StageHud {
  points: readonly [number, number];
  seconds: number;
  sides: readonly [SeatHud, SeatHud];
  /** This player is out for good and is shown the other's arena. */
  watching: boolean;
  flash: "me" | "them" | null;
}
const FULL: SeatHud = { lives: 2, out: null };
/** What is coming is said in words this many times; after that the walls say it. */
const TOLD = 2;
const FLASH_MS = 500;

const sideOf = (seat: StormSeat, tick: number): SeatHud => ({ lives: seat.run.ended === 2 ? 0 : stormHitsLeft(seat.run), out: seat.run.ended === 2 ? 0 : stormIsOut(seat.run) ? backIn(tick) : null });

export class StormLiveHud extends LiveHud<StormLiveState> {
  private was: { mine: StormSeat; theirs: StormSeat } | null = null;
  private most = { hit: [0, 0], coming: 0, mark: 0 };
  private told = { coming: 0, marked: 0 };
  private hitAt: { me: boolean; at: number } | null = null;

  read(state: MatchLineState, v: StormLiveView | null, now: number): Hud {
    const hud: Hud = { ...this.stage(state, v && v.count, now), points: v?.points ?? [0, 0], seconds: v?.seconds ?? STORM_RUN_TICKS / TICKS_PER_SECOND, sides: v ? [sideOf(v.mine, v.tick), sideOf(v.theirs, v.theirTick)] : [FULL, FULL], watching: false, flash: null };
    if (v) {
      const { mine, theirs } = v;
      const { was, rival } = this;
      if (was && hud.mode === "play") this.tell(v, was, rival, now);
      this.was = { mine, theirs };
      hud.watching = mine.run.ended === 2 && v.tick > mine.run.endTick + WATCH_AFTER_TICKS && !theirs.run.ended;
      if (this.hitAt && now - this.hitAt.at < FLASH_MS) hud.flash = this.hitAt.me ? "me" : "them";
    }
    this.finish(hud, now);
    if (hud.mode === "play" && hud.watching && !hud.word) hud.word = { tone: "them", text: `You’re out. Watching ${this.rival}` };
    return hud;
  }

  private tell({ mine, theirs, tick }: StormLiveView, was: { mine: StormSeat; theirs: StormSeat }, rival: string, now: number): void {
    const { most, told } = this;
    const waiting = waitingIn(mine.lane);
    const came = mine.lane.aimed;
    if (came > most.coming) {
      if (waiting > waitingIn(was.mine.lane) && told.coming++ < TOLD) this.say(standing(mine.lane, tick, stormTongue(rival)) ?? said({ k: "coming", n: waiting, left: 0, at: now }, stormTongue(rival)), now);
      most.coming = came;
    }
    const at = mine.volley?.at ?? 0;
    if (at > most.mark) {
      if (told.marked++ < TOLD) this.say({ tone: "them", text: `${rival}’s lightning`, small: "Get out of the orange" }, now);
      most.mark = at;
    }
    // `hit` is set once a volley, so its own tick tells it apart from the last one.
    if (mine.volley?.hit && at > most.hit[0]!) {
      most.hit[0] = at;
      if (mine.volley.hit === 1) this.hitAt = { me: false, at: now };
      this.say(mine.volley.hit === 1 ? { tone: "them", text: `${rival}’s lightning hit you` } : { tone: "plain", text: "Your last hit is safe", small: "Their lightning only ends your streak" }, now);
    }
    if (theirs.volley?.hit === 1 && theirs.volley.at > most.hit[1]!) {
      most.hit[1] = theirs.volley.at;
      this.hitAt = { me: true, at: now };
      this.say({ tone: "you", text: `You hit ${rival}` }, now);
    }
    const went = (a: StormSeat, b: StormSeat): boolean => (stormIsOut(b.run) && !stormIsOut(a.run)) || (b.run.ended === 2 && a.run.ended !== 2);
    if (went(was.theirs, theirs)) this.say({ tone: "you", text: theirs.run.ended === 2 ? `${rival}’s out of the last storm` : `${rival}’s out of this storm` }, now);
    if (went(was.mine, mine)) this.say({ tone: "them", text: mine.run.ended === 2 ? "You’re out of the last storm" : "You’re out of this storm", ...(mine.run.ended === 2 ? {} : { small: "You’re back for the next one" }) }, now);
    if (tick >= STORM_THREE_TICKS && !mine.run.ended) {
      const [me, them] = [stormIsOut(was.mine.run) && !stormIsOut(mine.run), stormIsOut(was.theirs.run) && !stormIsOut(theirs.run)];
      if (me) this.say({ tone: "plain", text: "You’re back in" }, now, WORD_MS);
      else if (them) this.say({ tone: "plain", text: `${rival}’s back in` }, now, WORD_MS);
    }
  }
}
