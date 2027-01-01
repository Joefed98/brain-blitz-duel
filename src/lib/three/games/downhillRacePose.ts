/**
 * The race's own poses for the skier (downhillRev 5, 31 Dec 2026; display only, no three.js), as drawn and passed in
 * docs/design/mockups-dec-2026/races/downhill/scenes.ts: the push, seen in his weight, and the arm that takes a pole.
 *
 * The push: his arms come up and forward, ready; both tips bite; his chest falls on to the poles and his knees fold; then his arms are flung
 * back past his hips, and he stands and glides. The tips stay where they bit while he goes past them. Held down instead, the same crouch goes
 * on into the tuck: the first of a push and the first of a tuck are the one movement.
 */
import type { RacePush } from "@/lib/arcade/downhillRaceShow";
import { raceEase as ease } from "@/lib/arcade/downhillRaceShow";
import type { V3 } from "./athleteRig";
import { LEFT, mirror, mixSki, PLANT, ski, type SkiPose } from "./sportsCaptainPose";

const m = (v: V3): V3 => [-v[0], v[1], v[2]];
const SOLE = PLANT.ankle[0][1];
const plan = (o: { pelvis: V3; hips: number; chest: number; head: number; hand: V3; tip: V3; f: V3; elbow: V3 }): SkiPose =>
  ski({ pelvis: o.pelvis, hips: [0, o.hips, 0], chest: [0, o.chest, 0], head: [0, o.head, 0], ankle: [[0.15, SOLE, 0], [-0.15, SOLE, 0]], boot: [[0, 0, 0], [0, 0, 0]], poles: [[o.hand, o.tip, o.f], [m(o.hand), m(o.tip), m(o.f)]], knee: [[0.1, 0, 1], [-0.1, 0, 1]], elbow: [o.elbow, m(o.elbow)], cape: PLANT.cape });
const REACH = plan({ pelvis: [0, 0.95, 0.03], hips: 8, chest: 14, head: 0, hand: [0.36, 1.56, 0.6], tip: [0.44, 0.34, 0.86], f: [-0.3, 0, 1], elbow: [0.7, -0.2, -0.4] });
const BITE = plan({ pelvis: [0, 0.9, 0], hips: 20, chest: 30, head: 2, hand: [0.36, 1.36, 0.6], tip: [0.44, 0, 0.66], f: [-0.3, 0, 1], elbow: [0.8, 0.1, -0.4] });
const PRESS = plan({ pelvis: [0, 0.7, -0.2], hips: 44, chest: 72, head: 14, hand: [0.36, 0.72, 0.16], tip: [0.44, 0, 0.1], f: [-0.2, -0.4, 0.8], elbow: [0.8, 0.6, -0.4] });
const FLUNG = plan({ pelvis: [0, 0.76, -0.12], hips: 46, chest: 74, head: 16, hand: [0.4, 0.92, -0.62], tip: [0.52, 0.5, -1.62], f: [-0.2, -0.6, 0.4], elbow: [0.6, 0.6, -0.4] });
const ARM = { ...LEFT, chest: [-22, 40, 24] as V3, poles: [[[0.62, 1.02, 0.62], [0.98, 1.18, -0.42], [-0.5, 0.6, 0.6]], LEFT.poles[1]] as const, elbow: [[0.9, 0.2, 0.1], LEFT.elbow[1]] as const };
const BLOCK_LEFT = ski(ARM), BLOCK_RIGHT = ski(mirror(ARM));

/** How long the press takes a full push (s), and the fling after it. */
const PRESS_S = 0.15, FLING_S = 0.16;
/** Past this long down (s) it was never a push: he goes on into the tuck. */
const HELD_S = 0.3;

/**
 * Him in a push, from the pose he would be in without one. `reach` 0…1 is how far his arms are up and ready; `run` how far he has gone since
 * the poles bit (m). Also how far his weight is down on the poles (0…1), for the camera's nod.
 */
export function pushPose(rest: SkiPose, p: RacePush | null, reach: number, run: number): { q: SkiPose; down: number } {
  let q = rest, down = 0;
  if (p) {
    const T = PRESS_S * (0.4 + 0.6 * p.worth), off = p.let < 0 ? -1 : Math.min(p.age - T, p.let), held = p.let < 0 ? ease(p.age, HELD_S - 0.08, HELD_S + 0.1) : p.age - p.let > HELD_S ? 1 : 0;
    if (off <= 0) {
      q = mixSki(BITE, PRESS, ease(p.age, 0, T));
      down = ease(p.age, 0, T);
    } else {
      q = off < FLING_S ? mixSki(PRESS, FLUNG, ease(off, 0, FLING_S)) : mixSki(FLUNG, rest, ease(off, FLING_S + 0.03, FLING_S + 0.3));
      down = 1 - ease(off, 0.04, FLING_S + 0.2);
    }
    // A jab hardly moves him: his arms were not back to push with.
    if (p.worth < 0.95) q = mixSki(rest, q, 0.4 + 0.5 * p.worth);
    down *= p.worth * (1 - held);
    if (off < FLING_S * 0.7) {
      const z = Math.max(-1.35, 0.66 - run);
      q = { ...q, tip: [[q.tip[0][0], 0, z], [q.tip[1][0], 0, z]] };
    }
    if (held > 0) q = mixSki(q, rest, held);
  }
  return { q: reach > 0 ? mixSki(q, REACH, reach) : q, down };
}
/** His arm out over a gate's pole. */
export const blockPose = (q: SkiPose, k: number, side: -1 | 1): SkiPose => (k > 0.3 ? mixSki(q, side < 0 ? BLOCK_LEFT : BLOCK_RIGHT, ease(k, 0.35, 0.95)) : q);
