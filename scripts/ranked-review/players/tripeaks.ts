/** Summit (tripeaksRev 8): the skill-band player on the park rules at three strengths, and two rules. */
import { TP_CARDS, TP_INPUT_TAP, TP_STOCK_PILE, tpPlayable, type TpState } from "../../../src/lib/arcade/cards/tripeaks";
import { bot } from "../../arcade-skill-bands/bots/tripeaks";
import { band, live } from "../sports-kit";
import type { Players } from "../lib";

const facts = (s: TpState) => ({ cleared: s.cleared.filter(Boolean).length, seconds: Math.round(s.tick / 60) });
const rule = (every: number, low: boolean) => live((_p, rng) => {
  let at = every;
  return (t, s: TpState) => {
    if (t < at) return null;
    at = t + every;
    const on = Array.from({ length: TP_CARDS }, (_, i) => i).filter((i) => tpPlayable(s, i));
    return { t, k: TP_INPUT_TAP, a: on.length ? (low ? on.at(-1)! : rng.pick(on)) : TP_STOCK_PILE, b: 0, c: 0, d: 0 };
  };
}, facts);
export default {
  beginner: band(bot, "tripeaks", "weak", facts),
  good: band(bot, "tripeaks", "good", facts),
  master: band(bot, "tripeaks", "elite", facts),
  rules: { "tap any card that plays, else the stock (one a second)": rule(60, false), "tap the lowest card that plays, else the stock (one a second)": rule(60, true), "tap any card that plays, else the stock (one every 1.8 s)": rule(108, false) },
  about: "The repo's skill-band player on the park rules. Beginner: about 1.8 s a tap, plays what it sees. Good: 1 s a tap, looks a few plays ahead. Master: 0.4 s a tap, reads the covered cards and the next stock card.",
} satisfies Players;
