/** The Common Ground live's scripted player: it looks the cards over one after another, each look taking a person's time, and names what it finds. */
import { FieldPhone } from "../src/lib/live/field/phone";
import { COMMON_LIVE_TAP, commonLiveGame, type CommonLiveState } from "../src/lib/live/games/common/game";
import { simRandom, type SimBot } from "./live-field-sim";

export interface CommonSkill {
  /** Ticks a find takes, at least and at most; how often it names a wrong one, percent. */
  quick: number;
  slow: number;
  slip: number;
}
export const COMMON_EVEN: CommonSkill = { quick: 60, slow: 200, slip: 8 };
export const COMMON_WEAK: CommonSkill = { quick: 130, slow: 420, slip: 20 };
/** Taps whatever is on the ground, as fast as it may. */
export const COMMON_MASH: CommonSkill = { quick: 8, slow: 14, slip: -1 };

export class CommonMind {
  private at = -1;
  private card = -1;
  private ground = -1;
  private readonly below: (n: number) => number;
  constructor(seed: number, private readonly skill: CommonSkill = COMMON_EVEN) {
    this.below = simRandom(seed * 29 + 5);
  }
  /** The picture to tap now, or -1. `me`: its seat in `s`. */
  think(s: CommonLiveState, me: number): number {
    const { quick, slow, slip } = this.skill;
    if (s.turn || s.locked[me]! >= s.tick) return -1;
    const out = s.places.filter((p) => p.card >= 0 && s.tick >= p.at && !s.taken[p.card]).map((p) => p.card);
    if (!out.length) return -1;
    if (this.ground !== s.ground.n || !out.includes(this.card)) {
      // Somebody took it, or there is nothing it is looking for yet: it starts on another.
      this.ground = s.ground.n;
      this.card = out[this.below(out.length)]!;
      this.at = s.tick + quick + this.below(slow - quick);
      return -1;
    }
    if (s.tick < this.at) return -1;
    const left = s.ground.pics.filter((pic) => !s.taken[s.ground.cards.findIndex((c) => c.answer === pic)]);
    this.at = s.tick + 30 + this.below(60);
    if (slip < 0 || this.below(100) < slip) {
      this.at = s.tick + quick;
      return left[this.below(left.length)]!;
    }
    const card = this.card;
    this.card = -1;
    return s.ground.cards[card]!.answer;
  }
}

export class CommonLiveBot implements SimBot<CommonLiveState> {
  readonly phone: FieldPhone<CommonLiveState>;
  private readonly mind: CommonMind;
  constructor(seed: number, skill: CommonSkill = COMMON_EVEN, game = commonLiveGame) {
    this.phone = new FieldPhone(game);
    this.mind = new CommonMind(seed, skill);
  }
  frame(now: number): void {
    const { phone } = this;
    const frames = phone.phase === "playing" && phone.startsIn(now) === 0 ? phone.frames(now) : [];
    const s = frames[frames.length - 1];
    if (!s) return;
    const pic = this.mind.think(s, phone.seat);
    if (pic >= 0) phone.input(COMMON_LIVE_TAP, [pic, s.ground.n & 255], now);
  }
}
