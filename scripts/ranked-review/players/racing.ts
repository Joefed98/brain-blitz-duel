/** Apex (racingRev 6): the skill-band driver (proved on rev 6) at three strengths, and drivers with one idea. */
import { RACING_INPUT_STICK, RACING_LAP_SEGS, RACING_LAPS, racingGoTick, type RacingState } from "../../../src/lib/arcade/racing";
import { bot } from "../../arcade-skill-bands/bots/racing";
import { racingDriverInput, racingStickFor } from "../../racing-oracle";
import { band, live } from "../sports-kit";
import type { Players } from "../lib";

const facts = (s: RacingState) => ({ finished: s.finishTick > 0 ? 1 : 0, seconds: Math.round((s.finishTick || s.tick) / 60), gravelTicks: s.offTicks, walls: s.wallHits });
/** Steers to the middle of the road with a good driver's hands and never lifts off this much pedal. */
const one = (pedal: number, steer = true) => live(() => {
  let sent = "", lim: Int32Array | null = null;
  return (t, s: RacingState) => {
    if (t < racingGoTick(s.rev) || t % 4) return null;
    lim ??= new Int32Array(RACING_LAP_SEGS * RACING_LAPS).fill(1 << 30);
    const c = steer ? racingDriverInput(s, lim, { share: 1, brakeShare: 0.8, look: 1, line: 0, gain: 0.13 }, { s: s.s, x: s.x, v: s.v }) : { steer: 0 };
    const a = Math.max(-100, Math.min(100, Math.round(racingStickFor(s.rev, c.steer) / 10) * 10)), key = `${a}`;
    if (key === sent) return null;
    sent = key;
    return { t, k: RACING_INPUT_STICK, a, b: pedal, c: 0, d: 0 };
  };
}, facts);
export default {
  beginner: band(bot, "racing", "weak", facts),
  good: band(bot, "racing", "good", facts),
  master: band(bot, "racing", "elite", facts),
  rules: { "full throttle, never brake, steer to the middle": one(100), "two thirds throttle, never brake, steer to the middle": one(66), "half throttle, never brake, steer to the middle": one(50), "full throttle, never steer": one(100, false) },
  about: "The repo's skill-band driver. Beginner: 0.38 s, moves the thumb nine times a second, corners at two thirds of the limit with a wide spread, never pushes to pass. Good: 0.23 s, 83 per cent of the limit. Master: 0.15 s, 94 per cent, takes the racing line's lane and the push to pass.",
} satisfies Players;
