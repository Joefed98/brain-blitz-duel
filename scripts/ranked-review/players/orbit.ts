import { innerLobe, releaseVel } from "../../../src/lib/arcade/orbit";
import type { OrbitRaceState } from "../../../src/lib/arcade/orbitRace";
import { orbitRaceBot } from "../../arcade-skill-bands/bots/orbitRace";
import { tapAt } from "../../orbit-race-oracle";
import { band } from "../arcade-kit";
import { arcade, type Players } from "../lib";

const facts = (s: OrbitRaceState) => ({ sun: s.finished ? 1 : 0, seconds: (s.finished ? s.endedTick : s.tick) / 60, planets: s.best, crashes: s.race.crashes, misses: s.race.misses, passed: s.race.skips });
/** Tap when the rocket points straight at the next planet, once the charge is at least `full` (0 to 1). Nothing else is looked at. */
const pointing = (full: number, late = 0, sd = 0) => arcade((_p, rng) => {
  let due = -1;
  return (t, st) => {
    const s = st as unknown as OrbitRaceState;
    if (s.flying > 0 || (s.hold ?? 0) || (s.warp ?? 0)) { due = -1; return null; }
    if (due > 0) { if (t < due) return null; due = -1; return tapAt(t); }
    const next = s.planets[s.cur + 1];
    if (!next || s.race.charge < 65536 * full || innerLobe(s.race.here, s.angle)) return null;
    const v = releaseVel(s.race.here, s.angle) as unknown as { vx: number; vy: number };
    const dx = next.x - s.x, dy = next.y - s.y;
    const cos = (v.vx * dx + v.vy * dy) / (Math.hypot(v.vx, v.vy) * Math.hypot(dx, dy) || 1);
    if (cos < 0.985) return null;
    if (late || sd) { due = Math.max(t + 1, t + late + Math.round(rng.normal(0, sd))); return null; }
    return tapAt(t);
  };
});
export default {
  beginner: band(orbitRaceBot, "orbit", "weak", 21, facts),
  good: band(orbitRaceBot, "orbit", "good", 21, facts),
  master: band(orbitRaceBot, "orbit", "near", 21, facts),
  rules: {
    "tap the instant it points at the next planet": pointing(0),
    "the same with a good player's hands (30 ms)": pointing(0, 3, 1.8),
    "the same with a beginner's hands (65 ms)": pointing(0, 3, 3.9),
    "the same, but wait for half a charge": pointing(0.5, 3, 1.8),
    "tap once a second": arcade(() => (t) => (t % 60 === 0 ? tapAt(t) : null)),
  },
  about: "The repo's own Orbit pilot on the dealt course: it sees where a launch would go (the real sim) and presses with its own timing. Beginner 65 ms timing, waits for more charge than it needs, almost only goes to the next planet; good 30 ms; master 12 ms, sees the launches that pass a planet or take a black hole.",
} satisfies Players;
