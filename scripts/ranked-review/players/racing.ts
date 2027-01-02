/** Apex (racingRev 6): the skill-band driver (proved on rev 6) at three strengths, and drivers with one idea. */
import { RACING_INPUT_STICK, RACING_LAP_SEGS, RACING_LAPS, racingGoTick, type RacingState } from "../../../src/lib/arcade/racing";
import { bot } from "../../arcade-skill-bands/bots/racing";
import { racingDriverInput, racingStickFor } from "../../racing-oracle";
import { band, gauss, live } from "../sports-kit";
import type { Players } from "../lib";

const facts = (s: RacingState) => ({ finished: s.finishTick > 0 ? 1 : 0, seconds: Math.round((s.finishTick || s.tick) / 60), gravelTicks: s.offTicks, walls: s.wallHits });
/** Steers to the middle of the road and never lifts off this much pedal. `lag` ticks late, a thumb move every `every` ticks, out by `off` (of 100). */
export const one = (pedal: number, hand: { lag: number; every: number; off: number; go: number } | null) => live((_p, rng) => {
  let sent = "", lim: Int32Array | null = null;
  const seen: { s: number; x: number; v: number }[] = [];
  return (t, s: RacingState) => {
    seen.push({ s: s.s, x: s.x, v: s.v });
    if (t < racingGoTick(s.rev) + (hand?.go ?? 20) || t % (hand?.every ?? 4)) return null;
    lim ??= new Int32Array(RACING_LAP_SEGS * RACING_LAPS).fill(1 << 30);
    const c = hand ? racingDriverInput(s, lim, { share: 1, brakeShare: 0.8, look: 1, line: 0, gain: 0.1 }, seen[Math.max(0, seen.length - 1 - hand.lag)]!) : { steer: 0 };
    const a = Math.max(-100, Math.min(100, Math.round((racingStickFor(s.rev, c.steer) + (hand ? gauss(rng) * hand.off : 0)) / 10) * 10)), key = `${a}`;
    if (key === sent) return null;
    sent = key;
    return { t, k: RACING_INPUT_STICK, a, b: pedal, c: 0, d: 0 };
  };
}, facts);
/** A beginner's hand and a good player's: how late, how often, how far out. */
export const BEGINNER = { lag: 23, every: 7, off: 16, go: 23 }, GOOD = { lag: 14, every: 4, off: 8, go: 14 };
export default {
  beginner: band(bot, "racing", "weak", facts),
  good: band(bot, "racing", "good", facts),
  master: band(bot, "racing", "elite", facts),
  rules: {
    "thumb up and never brake, steer to the middle (a beginner's hands)": one(100, BEGINNER),
    "thumb up and never brake, steer to the middle (a good player's hands)": one(100, GOOD),
    "half throttle, never brake, steer to the middle (a beginner's hands)": one(50, BEGINNER),
    "thumb up, never steer": one(100, null),
  },
  about: "The repo's skill-band driver. Beginner: 0.38 s, moves the thumb nine times a second, corners at two thirds of the limit with a wide spread, never pushes to pass. Good: 0.23 s, 83 per cent of the limit. Master: 0.15 s, 94 per cent, takes the racing line's lane and the push to pass.",
} satisfies Players;
