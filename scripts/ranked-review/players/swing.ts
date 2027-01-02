import { raceTarget, type SwingRaceState } from "../../../src/lib/arcade/swingRace";
import { press, release } from "../../swing-race-oracle";
import { swingReleaseReach } from "../../../src/lib/arcade/swing21Look.renderer";
import { swingRaceBot } from "../../arcade-skill-bands/bots/swingRace";
import { band } from "../arcade-kit";
import { arcade, type Players } from "../lib";

const facts = (s: SwingRaceState) => ({ finished: s.race.finishTick === null ? 0 : 1, seconds: s.tick / 60, falls: s.race.falls, caught: s.caught ?? 0 });
/** Let go when the swing is `out` of a vine's length past the ring; press again as soon as a further ring is in reach. */
const byAngle = (out: number) => arcade(() => {
  let last = -1, held = false, wait = 0;
  return (t, st) => {
    const s = st as unknown as SwingRaceState;
    if (--wait > 0 || (s.respawn ?? 0) > 0) { if (held && (s.respawn ?? 0) > 0) { held = false; return release(t); } return null; }
    if ((s.ledgeOn ?? -1) >= 0) { if (held) { held = false; wait = 6; return release(t); } held = true; wait = 8; return press(t); }
    if (s.rope >= 0) {
      const a = s.anchors[s.rope]!;
      if (s.om > 0 && s.x - a.x > s.len * out) { last = s.rope; held = false; wait = 8; return release(t); }
      return null;
    }
    if (held) { held = false; return release(t); }
    const j = raceTarget(s, s.x, s.y, s.tick);
    if (j >= 0 && (j > last || s.vy > 2000)) { held = true; wait = 8; return press(t); }
    return null;
  };
});
/** Does what the picture says: lets go a reaction after the green ring closes on a vine, presses a reaction after a new vine is in reach. */
const followRing = (react: number) => arcade((_p, rng) => {
  let last = -1, held = false, wait = 0, due = -1;
  const late = () => Math.max(4, Math.round(rng.normal(react, react / 6)));
  return (t, st) => {
    const s = st as unknown as SwingRaceState;
    if ((s.respawn ?? 0) > 0) { due = -1; if (held) { held = false; return release(t); } last = -1; return null; }
    if (--wait > 0) return null;
    if ((s.ledgeOn ?? -1) >= 0) { due = -1; wait = 8; held = !held; return held ? press(t) : release(t); }
    if (s.rope >= 0) {
      if (due < 0 && swingReleaseReach(s) > s.rope) due = t + late();
      if (due > 0 && t >= due) { due = -1; last = s.rope; held = false; wait = 6; return release(t); }
      return null;
    }
    if (held) { held = false; return release(t); }
    if (due < 0 && raceTarget(s, s.x, s.y, s.tick) > last) due = t + Math.round(late() / 2);
    if (due > 0 && t >= due) { due = -1; held = true; wait = 8; return press(t); }
    return null;
  };
});
const beat = (on: number, off: number) => arcade(() => (t) => (t % (on + off) === 20 ? press(t) : t % (on + off) === (20 + on) % (on + off) ? release(t) : null));
export default {
  beginner: band(swingRaceBot, "swing", "weak", 23, facts),
  good: band(swingRaceBot, "swing", "good", 23, facts),
  master: band(swingRaceBot, "swing", "near", 23, facts),
  rules: { "let go when the green ring lights, press when the next vine glows (0.23 s late)": followRing(14), "the same, a beginner's 0.38 s late": followRing(23), "let go half way up every swing, grab whatever comes": byAngle(0.5), "let go near the top of every swing, grab whatever comes": byAngle(0.75), "hold and let go to a steady beat, eyes shut": beat(50, 20) },
  about: "The repo's own Grappler computer player on the dealt course: it pictures each release on the real sim and picks with its own eyes, timing and slips. Beginner 0.38 s and 65 ms timing, almost never skips a ring, never shortens the vine; good 0.23 s and 30 ms; master 0.16 s and 12 ms, sees shortcuts and shortens the vine.",
} satisfies Players;
