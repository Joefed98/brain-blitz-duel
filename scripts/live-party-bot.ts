/** Scripted players for the whole-room games (docs/live/versus/room.md): each looks for one answer at a time, a person's time over it. */
import { CrowdPhone } from "../src/lib/live/crowd/phone";
import type { CrowdGame } from "../src/lib/live/crowd/game";
import { COMMON_ROOM_TAP, commonRoomGame, type CommonRoomDeal } from "../src/lib/live/games/common/room";
import type { PartyState, PartyTuning } from "../src/lib/live/games/party/party";
import { TRIO_ROOM_CLAIM, trioRoomGame, type TrioRoomDeal } from "../src/lib/live/games/trio/room";
import type { CrowdBot } from "./live-crowd-sim";
import { simRandom } from "./live-field-sim";

export interface PartySkill {
  /** Ticks a find takes, at least and at most; how often it claims a wrong one, percent (100: always, as fast as it may). */
  quick: number;
  slow: number;
  slip: number;
}
/** What a bot needs of a game: the answers it could find, and the input for one, or for a wrong claim. */
export interface PartyHand<C> {
  game: CrowdGame<PartyState<C>> & { tuning: PartyTuning };
  open(s: PartyState<C>): number[];
  claim(s: PartyState<C>, answer: number): readonly [number, readonly number[]];
  wrong(s: PartyState<C>, below: (n: number) => number): readonly [number, readonly number[]];
}
export const COMMON_HAND: PartyHand<CommonRoomDeal> = {
  game: commonRoomGame,
  open: (s) => s.c.places.filter((p) => p.card >= 0 && s.tick >= p.at && !s.taken[p.card]).map((p) => p.card),
  claim: (s, answer) => [COMMON_ROOM_TAP, [s.c.ground.cards[answer]!.answer, s.n]],
  wrong: (s, below) => [COMMON_ROOM_TAP, [s.c.ground.pics[below(s.c.ground.pics.length)]!, s.n]],
};
export const TRIO_HAND: PartyHand<TrioRoomDeal> = {
  game: trioRoomGame,
  open: (s) => s.c.trios.flatMap((_, i) => (s.taken[i] ? [] : [i])),
  claim: (s, answer) => [TRIO_ROOM_CLAIM, [...s.c.trios[answer]!, s.n]],
  wrong: (s, below) => {
    const k = below(4);
    return [TRIO_ROOM_CLAIM, [s.c.table[k]!, s.c.table[k + 4]!, s.c.table[(k + 9) % 12]!, s.n]];
  },
};

export class PartyMind<C> {
  private n = -1;
  private eye = -1;
  private at = 0;
  private readonly below: (n: number) => number;
  constructor(seed: number, private readonly hand: PartyHand<C>, private readonly skill: PartySkill) {
    this.below = simRandom(seed * 41 + 11);
  }
  think(s: PartyState<C>, seat: number): readonly [number, readonly number[]] | null {
    const me = s.players[seat];
    const { quick, slow, slip } = this.skill;
    if (!me?.here || me.got >= 0 || me.misses >= this.hand.game.tuning.misses || me.locked >= s.tick || s.turn || s.over || s.tick < s.from + 12) return null;
    const open = this.hand.open(s);
    if (s.n !== this.n || !open.includes(this.eye)) {
      if (!open.length) return null;
      const again = s.n === this.n;
      this.n = s.n;
      this.eye = open[this.below(open.length)]!;
      // Somebody took the one it was on: part of the looking is done.
      this.at = s.tick + Math.trunc((quick + this.below(slow - quick)) / (again ? 2 : 1));
      return null;
    }
    if (s.tick < this.at) return null;
    this.at = s.tick + quick;
    return this.below(100) < slip ? this.hand.wrong(s, this.below) : this.hand.claim(s, this.eye);
  }
}
export class PartyBot<C> implements CrowdBot<PartyState<C>> {
  readonly phone: CrowdPhone<PartyState<C>>;
  private readonly mind: PartyMind<C>;
  constructor(seed: number, hand: PartyHand<C>, skill: PartySkill) {
    this.phone = new CrowdPhone(hand.game);
    this.mind = new PartyMind(seed, hand, skill);
  }
  frame(now: number): void {
    const { phone } = this;
    if (phone.phase !== "playing" || !phone.playing || phone.startsIn(now) > 0) return;
    const s = phone.frames(now).at(-1);
    const did = s && this.mind.think(s, phone.seat);
    if (did) phone.input(did[0], did[1], now);
  }
}
/** `n` people, from quick to slow: the slowest take about twice as long as the quickest. `pace`: what the game's finds take. */
export const partySkills = (n: number, pace: readonly [number, number]): PartySkill[] =>
  Array.from({ length: n }, (_, i) => ({ quick: Math.trunc(pace[0] * (1 + i / Math.max(1, n - 1))), slow: Math.trunc(pace[1] * (1 + i / Math.max(1, n - 1))), slip: 5 + (i % 4) * 3 }));
export const COMMON_PACE = [70, 420] as const;
export const TRIO_PACE = [180, 1_300] as const;
