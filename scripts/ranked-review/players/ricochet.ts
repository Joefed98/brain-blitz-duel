import { MODE_CLING, MODE_FLIGHT, MODE_RIDE, NINJA_INPUT_TAP } from "../../../src/lib/arcade/ricochetNinja";
import type { MoonRaceState } from "../../../src/lib/arcade/moonRace";
import { moonRaceBot } from "../../arcade-skill-bands/bots/moonRace";
import { band } from "../arcade-kit";
import { arcade, type Players } from "../lib";

const facts = (s: MoonRaceState) => ({ summit: s.ended === 2 ? 1 : 0, seconds: s.tick / 60, hits: s.hits, leaps: s.leaps, doubleJumps: s.djs });
const tap = (t: number, b: number) => ({ t, k: NINJA_INPUT_TAP, a: 0, b, c: 0, d: 0 });
/** Tap `wait` ticks after every landing, and a second jump `dj` ticks after the leap (0: never). No look at the tower. */
export const onLanding = (wait: number, dj: number) => arcade(() => {
  let at = -1, up = -1, second = -1, was = -1;
  return (t, st) => {
    const s = st as unknown as MoonRaceState;
    if (up > 0 && t >= up) { up = -1; return tap(t, -1); }
    if (s.mode === MODE_FLIGHT && second > 0 && t >= second) { second = -1; up = t + 3; return tap(t, 1); }
    if (s.mode !== was) { was = s.mode; if (s.mode === MODE_CLING || s.mode === MODE_RIDE) at = t + wait; }
    if ((s.mode === MODE_CLING || s.mode === MODE_RIDE) && at > 0 && t >= at && up < 0) { at = t + 40; up = t + 3; second = dj ? t + dj : -1; return tap(t, 1); }
    return null;
  };
});
/** A thumb drumming every `gap` ticks, each beat out by about a fiftieth of a second. */
export const drum = (gap: number) => arcade((_p, rng) => {
  let next = 20, up = -1;
  return (t) => {
    if (t === up) return tap(t, -1);
    if (t < next) return null;
    up = t + 4; next = t + Math.max(6, gap + Math.round(rng.normal(0, 1.2)));
    return tap(t, 1);
  };
});
export default {
  beginner: band(moonRaceBot, "ricochet", "weak", 11, facts),
  good: band(moonRaceBot, "ricochet", "good", 11, facts),
  master: band(moonRaceBot, "ricochet", "near", 11, facts),
  rules: {
    "tap the moment you land, never look": onLanding(2, 0),
    "tap the moment you land and once more in the air, never look": onLanding(2, 14),
    "wait a third of a second on every wall, then a double jump, never look": onLanding(20, 14),
    "drum the screen three times a second, eyes shut": drum(20),
    "drum the screen four times a second, eyes shut": drum(15),
    "drum the screen six times a second, eyes shut": drum(10),
  },
  about: "The repo's own Moon Climb climber on the dealt tower: at each landing it weighs how long to crouch and when to jump again on the real sim, blurred by its skill, and presses with its own timing. Beginner 0.38 s and 65 ms timing, misjudges half of what it sees; good 0.23 s and 30 ms; master 0.16 s and 12 ms. All three know the crouch and the second jump.",
} satisfies Players;
