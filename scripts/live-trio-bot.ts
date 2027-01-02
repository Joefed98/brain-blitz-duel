/** The Trio live's scripted player: it looks for one trio at a time, a person's time each, and claims it if it is still there. */
import { FieldPhone } from "../src/lib/live/field/phone";
import { triosOn } from "../src/lib/live/games/trio/deal";
import { TRIO_LIVE_CLAIM, trioLiveGame, type TrioLiveState } from "../src/lib/live/games/trio/game";
import { simRandom, type SimBot } from "./live-field-sim";

export interface TrioSkill {
  /** Ticks a find takes, at least and at most; how often it claims a wrong one, percent. */
  quick: number;
  slow: number;
  slip: number;
}
export const TRIO_EVEN: TrioSkill = { quick: 200, slow: 900, slip: 10 };
export const TRIO_WEAK: TrioSkill = { quick: 420, slow: 1_700, slip: 22 };
export const TRIO_MASH: TrioSkill = { quick: 18, slow: 24, slip: 100 };

export class TrioMind {
  private at = -1;
  private eye: readonly number[] = [];
  private readonly below: (n: number) => number;
  constructor(seed: number, private readonly skill: TrioSkill = TRIO_EVEN) {
    this.below = simRandom(seed * 31 + 7);
  }
  /** The three tiles to claim now, or null. */
  think(s: TrioLiveState, me: number): readonly number[] | null {
    const { quick, slow, slip } = this.skill;
    if (s.locked[me]! >= s.tick || s.tick < s.laid[0]!) return null;
    if (!this.eye.length || this.eye.some((c) => !s.table.includes(c))) {
      const all = triosOn(s.table);
      if (!all.length) return null;
      // Losing one to the other player doesn't start the search from nothing: part of the looking is done.
      const again = this.eye.length > 0;
      this.eye = all[this.below(all.length)]!;
      this.at = s.tick + Math.trunc((quick + this.below(slow - quick)) / (again ? 2 : 1));
      return null;
    }
    if (s.tick < this.at) return null;
    if (this.below(100) < slip) {
      const t = s.table.filter((c) => c >= 0);
      this.at = s.tick + quick;
      return [0, 1, 2].map((k) => t[(this.below(4) + k * 4) % t.length]!);
    }
    const eye = this.eye;
    this.eye = [];
    return eye;
  }
}

export class TrioLiveBot implements SimBot<TrioLiveState> {
  readonly phone: FieldPhone<TrioLiveState>;
  private readonly mind: TrioMind;
  constructor(seed: number, skill: TrioSkill = TRIO_EVEN, game = trioLiveGame) {
    this.phone = new FieldPhone(game);
    this.mind = new TrioMind(seed, skill);
  }
  frame(now: number): void {
    const { phone } = this;
    const frames = phone.phase === "playing" && phone.startsIn(now) === 0 ? phone.frames(now) : [];
    const s = frames[frames.length - 1];
    const tiles = s && this.mind.think(s, phone.seat);
    if (tiles) phone.input(TRIO_LIVE_CLAIM, tiles, now);
  }
}
