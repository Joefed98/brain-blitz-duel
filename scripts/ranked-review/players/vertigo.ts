import type { ArcadeInputEvent } from "../../../src/lib/arcade/engine";
import { VR_GAP, VR_INPUT, VR_U, vrRevOf, type VrState } from "../../../src/lib/arcade/vertigoRoll";
import { VR_ALL, vrCourse } from "../../../src/lib/arcade/vertigoRollCourse";
import { PLAYERS, race } from "../../vertigo-roll-players";
import { arcade, fromEvents, type Level, type Players, type Who } from "../lib";

const who = (name: "beginner" | "good" | "master"): Who => (puzzle, rng, level) => {
  const r = race(puzzle.seed, level as never, PLAYERS[name]!, 1 + rng.below(1e6), undefined, vrRevOf(puzzle["vertigoRev"]));
  const s = r.s;
  return { ...fromEvents(puzzle, r.events), facts: { finished: s.best >= VR_ALL ? 1 : 0, seconds: s.endTick / 60, falls: s.falls, hops: s.hops, spins: s.spins, under: s.unders } };
};
const ev = (t: number, a: number, b = 0): ArcadeInputEvent => ({ t, k: VR_INPUT, a, b, c: 0, d: 0 });
/** Pushes back towards the middle of the road; hops every gap a moment before it, if asked. */
const middle = (hop: boolean): Who => arcade((puzzle, _r, level: Level) => {
  const c = vrCourse(puzzle.seed, level as never, vrRevOf(puzzle["vertigoRev"]));
  let held = 0, next = 0;
  return (t, st) => {
    const s = st as unknown as VrState, p = c.pieces[s.pi]!;
    const u = s.u / VR_U, vu = (s.vu * 60) / VR_U, x = u + vu * 0.35;
    const want = x > 0.18 ? -100 : x < -0.18 ? 100 : 0;
    const n = c.pieces[p.nx[0]?.to ?? s.pi]!;
    if (hop && !s.air && t > next && n.kind === VR_GAP && p.kind !== VR_GAP && p.len - s.at < 0.9 * VR_U) { next = t + 30; held = want; return ev(t, want, 1); }
    if (want !== held) { held = want; return ev(t, want); }
    return null;
  };
});
export default {
  beginner: who("beginner"), good: who("good"), master: who("master"),
  rules: { "keep to the middle and hop every gap": middle(true), "keep to the middle, never hop": middle(false), "hands off": arcade(() => (t) => (t === 45 ? ev(t, 1) : null)) },
  about: "The rebuild's own computer players through the real controls: they look ahead on the real sim. Beginner sees 0.95 s ahead, hands 5 ticks late, 5 moves in 100 missed, no spins, no going over the edge, takes the long roads; good 1.25 s, 2.6 ticks, two spins; master 1.7 s, 0.7 ticks, every spin and the underside.",
} satisfies Players;
