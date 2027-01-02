/** A short run of the forest race by a simple thumb, for the pictures that show the game before it is played (the intro still). Display only. */
import { grCourse } from "./grapplerCourse";
import { GR_AIR, GR_PLANT, GR_PULL, GR_RAD, GR_ROPE, GR_RUN, grInit, grStep, grTarget, type GrState } from "./grapplerRace";

/** The first course of Normal's deal. */
export const GR_INTRO_SEED = 1185653616;
const TICKS = 268;

export function grIntroState(ticks = TICKS): GrState {
  const s = grInit(GR_INTRO_SEED, "normal");
  let pull = 0;
  while (s.tick < ticks) {
    let down = false;
    if (s.mode === GR_ROPE) {
      const th = s.th / GR_RAD;
      pull = s.om > 0 && th > -0.45 ? Math.min(GR_PULL, pull + 1) : 0;
      down = !(s.om > 0 && th > 0.6);
    } else {
      pull = 0;
      if (s.mode === GR_AIR) down = s.down === 1 || (s.since > 6 && !!grTarget(s));
      else if (s.mode === GR_PLANT) down = !s.down;
      else if (s.mode === GR_RUN) down = !s.down && grCourse(s.seed, s.level).plats[s.on]!.x1 - s.x < s.vx * 5;
    }
    const a = down ? 1 : 0;
    grStep(s, a !== s.want || pull !== s.pull ? { a, b: pull, c: a && !s.want ? (s.count + 1) & 3 : s.count } : null);
  }
  return s;
}
