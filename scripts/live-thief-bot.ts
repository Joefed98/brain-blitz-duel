/** The Word Thief live's scripted player: it knows a part of the words, takes a person's time over each, and steals when it sees one. */
import { FieldPhone } from "../src/lib/live/field/phone";
import { THIEF_LIVE_WORD, thiefInput, thiefLiveGame, thiefNeeds, type ThiefLiveState } from "../src/lib/live/games/thief/game";
import { THIEF_WORTH } from "../src/lib/live/games/thief/tuning";
import { simRandom, type SimBot } from "./live-field-sim";
import { THIEF_BOT_WORDS } from "./live-thief-vocab";

export interface ThiefSkill {
  /** Ticks a word takes, at least and at most; how often it tries one that is none, percent; the share of the words it knows, percent. */
  quick: number;
  slow: number;
  slip: number;
  knows: number;
}
export const THIEF_EVEN: ThiefSkill = { quick: 180, slow: 480, slip: 8, knows: 45 };
export const THIEF_WEAK: ThiefSkill = { quick: 420, slow: 1_000, slip: 15, knows: 15 };
/** Types what comes, as fast as it may. */
export const THIEF_MASH: ThiefSkill = { quick: 20, slow: 30, slip: 100, knows: 0 };

export interface ThiefPlan {
  w: string;
  of: number;
}
/** Every word that can be made now, by somebody who knows `vocab`. */
export function thiefPlans(s: ThiefLiveState, vocab: readonly string[], least = 3): ThiefPlan[] {
  const out: ThiefPlan[] = [];
  const count = (w: string): Int8Array => {
    const c = new Int8Array(26);
    for (let i = 0; i < w.length; i++) c[w.charCodeAt(i) - 65]!++;
    return c;
  };
  const pool = count(s.pool.map((l) => l.c).join(""));
  const on = s.words.filter((x) => x.w.length < 7).map((x) => ({ ...x, c: count(x.w) }));
  for (const w of vocab) {
    if (w.length < least || s.made.includes(w)) continue;
    const c = count(w);
    if (c.every((n, i) => n <= pool[i]!)) out.push({ w, of: 0 });
    for (const x of on) if (w.length > x.w.length && !w.startsWith(x.w) && c.every((n, i) => n >= x.c[i]! && n - x.c[i]! <= pool[i]!)) out.push({ w, of: x.id });
  }
  return out;
}

export class ThiefMind {
  private at = -1;
  private plan: ThiefPlan | null = null;
  private looked = -1;
  private readonly vocab: readonly string[];
  private readonly below: (n: number) => number;
  constructor(seed: number, private readonly skill: ThiefSkill = THIEF_EVEN) {
    this.below = simRandom(seed * 37 + 3);
    // Short words are known to nearly everybody.
    this.vocab = THIEF_BOT_WORDS.filter((w) => this.below(100) < Math.min(95, skill.knows + (7 - w.length) * 12));
  }
  think(s: ThiefLiveState, me: number, least = 3): ThiefPlan | null {
    const { quick, slow, slip } = this.skill;
    if (s.locked[me]! >= s.tick || s.tick < 40) return null;
    if (slip >= 100) {
      if (s.tick < this.at) return null;
      this.at = s.tick + quick + this.below(slow - quick);
      const n = 3 + this.below(3);
      return { w: s.pool.map((l) => l.c).slice(0, n).reverse().join(""), of: 0 };
    }
    const still = this.plan && (!this.plan.of || s.words.some((x) => x.id === this.plan!.of)) && !s.made.includes(this.plan.w);
    if (!this.plan || !still) {
      if (s.tick < this.looked + 45) return null;
      this.looked = s.tick;
      const all = thiefPlans(s, this.vocab, least);
      if (!all.length) return null;
      // The best of a few that come to mind, with a liking for what is worth more.
      const worth = ({ w, of }: ThiefPlan) => {
        const old = s.words.find((x) => x.id === of);
        return THIEF_WORTH[w.length]! - (old ? THIEF_WORTH[old.w.length]! * (old.by === me + 1 ? 1 : -1) : 0);
      };
      const some = [0, 1, 2].map(() => all[this.below(all.length)]!);
      this.plan = some.reduce((a, b) => (worth(b) > worth(a) ? b : a));
      this.at = s.tick + quick + this.below(slow - quick) + this.plan.w.length * 12;
      return null;
    }
    if (s.tick < this.at) return null;
    const plan = this.plan;
    this.plan = null;
    if (this.below(100) < slip) return { w: [...plan.w].reverse().join(""), of: plan.of };
    return plan;
  }
}

export class ThiefLiveBot implements SimBot<ThiefLiveState> {
  readonly phone: FieldPhone<ThiefLiveState>;
  private readonly mind: ThiefMind;
  constructor(seed: number, skill: ThiefSkill = THIEF_EVEN, game = thiefLiveGame) {
    this.phone = new FieldPhone(game);
    this.mind = new ThiefMind(seed, skill);
  }
  frame(now: number): void {
    const { phone } = this;
    const frames = phone.phase === "playing" && phone.startsIn(now) === 0 ? phone.frames(now) : [];
    const s = frames[frames.length - 1];
    const plan = s && this.mind.think(s, phone.seat);
    // Only what its letters can still make: a word whose letters went meanwhile is not typed out.
    if (plan && (plan.of === 0 || thiefNeeds(plan.w, s.words.find((x) => x.id === plan.of)?.w ?? "") !== null)) phone.input(THIEF_LIVE_WORD, thiefInput(plan.w, plan.of), now);
  }
}
