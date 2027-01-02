import { NINJA_INPUT_TAP, type MoonState } from "./ricochetNinja";
import { MOON_REV_TALL, moonRaceGameFor } from "./moonRace";

/** The race's intro still (ricoRev 12): two seconds up seed 1's tower, a leap off the first crouch under way. */
export function moonRaceIntroState(): MoonState {
  const game = moonRaceGameFor("normal", MOON_REV_TALL);
  let s = game.init(1);
  for (const t of [20, 60]) {
    while (s.tick < t) s = game.step(s, null);
    s = game.step(s, { t: s.tick + 1, k: NINJA_INPUT_TAP, a: 0, b: 1, c: 0, d: 0 });
    s = game.step(s, { t: s.tick + 1, k: NINJA_INPUT_TAP, a: 0, b: -1, c: 0, d: 0 });
  }
  while (s.tick < 72) s = game.step(s, null);
  return { ...s, hitTick: -999, landTick: 0 };
}
