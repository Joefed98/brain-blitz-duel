/** Someone who never swings: he runs the ground and hops what is in the way (swingRev 24). How far the forest floor alone takes him. */
import { grCourse } from "../../src/lib/arcade/grapplerCourse";
import { GR_LEVEL_NAMES } from "../../src/lib/arcade/grapplerLevels";
import { GR_RUN, type GrState } from "../../src/lib/arcade/grapplerRace";
import { against, play } from "./players";

/** `hop`: leaps at every chance, not only at the edges. */
export const walker = (hop = false) => (s: GrState) => {
  if (s.mode !== GR_RUN) return { down: false, pull: 0 };
  const d = grCourse(s.seed, s.level), p = d.plats[s.on]!;
  let gap = p.x1 - s.x;
  for (const b of d.solids) if (b.kind === "log" && b.x0 > s.x && b.y1 === p.y) gap = Math.min(gap, b.x0 - s.x - 60 * 256);
  return { down: !s.down && (gap < 40 * 256 || (hop && gap > 500 * 256)), pull: 0 };
};
if (import.meta.main)
  for (const level of GR_LEVEL_NAMES)
    for (const hop of [false, true]) {
      const r = Array.from({ length: 12 }, (_, i) => play(against(level, i, 900000), level, walker(hop))), far = r.map((s) => Math.round((100 * s.far) / grCourse(s.seed, s.level).finish)).sort((a, b) => a - b);
      console.log(level, hop ? "hopping" : "walking", far.join(" "), "falls", (r.reduce((a, s) => a + s.falls, 0) / r.length).toFixed(1), "banks", (r.reduce((a, s) => a + s.lands, 0) / r.length).toFixed(0), "leaps", (r.reduce((a, s) => a + s.leaps, 0) / r.length).toFixed(0), "kicks", r[0]!.kicks);
    }
