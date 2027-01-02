/**
 * Grappler's staged demo: the race through the forest (swingRev 24). The run is planned first, offline, by the race's own computer players
 * (scripts/grappler/players.ts) on the course the demo is dealt: a few plain swings, then the pump, a brass wheel, a kick or a leap, and at
 * the end a drop to the forest floor. The thumb then does exactly that on the real round.
 */
import { grCourse } from "../../../src/lib/arcade/grapplerCourse";
import { grLevelOf, type GrLevel } from "../../../src/lib/arcade/grapplerLevels";
import { GR_PULL, GR_ROPE, GR_RUN, grClone, type GrState } from "../../../src/lib/arcade/grapplerRace";
import { play, thinker } from "../../grappler/players";
import type { Play } from "../lib";

interface Move {
  t: number;
  down: boolean;
  pull: number;
}
interface Shot {
  from: number;
  to: number;
}
interface Plan {
  /** The planned race, tick by tick, to hold the real one against. */
  seen: GrState[];
  moves: Move[];
  plain: Shot;
  pump: Shot;
  wheel: Shot;
  feet: Shot;
  floor: Shot;
  kick: boolean;
}
/** The pump is shown from this tick; before it he only swings. */
const PUMP_AT = 420;
const LAST = 3600;
/** No touch before this: the round's first moments go by before the recorder's thumb is ready. */
const READY = 84;
const DONE = Symbol("planned");

/** One way of playing the course, and where in it each thing to show happens. Null when something is missing or goes wrong. */
function plan(seed: number, level: GrLevel, go: number): Plan | null {
  const plain = thinker("best", go, { pump: true }), over = thinker("master", go), kicks = thinker("good", go), seen: GrState[] = [], moves: Move[] = [];
  let was = { down: false, pull: 0 }, drop = 0, wheel: Shot | null = null, feet: Shot | null = null, floor: Shot | null = null, kick = false, caught = 0, landed = 0;
  const shown = (s: GrState): boolean => wheel !== null && feet !== null && s.tick > PUMP_AT + 300;
  const think = (s: GrState): { down: boolean; pull: number } => {
    const a = seen.at(-1);
    if (s.tick > LAST || (floor && s.tick > floor.to)) throw DONE;
    if (a && !drop) {
      if (!wheel && s.flings > a.flings && s.tick > PUMP_AT) wheel = { from: caught - 24, to: s.tick + 50 };
      // His feet: a kick off a trunk, or a leap from a branch, that is caught again.
      if (!feet && s.tick > PUMP_AT && (s.kicks > a.kicks || (s.leaps > a.leaps && !grCourse(seed, level).plats[a.on]?.floor))) {
        feet = { from: s.tick - 70, to: s.tick + 55 };
        kick = s.kicks > a.kicks;
      }
    }
    if (s.mode === GR_ROPE && a?.mode !== GR_ROPE) caught = s.tick;
    seen.push(grClone(s));
    // Everything shown: he lets go over dry ground, lands, runs, and a low vine takes him up again.
    if (!drop && shown(s) && s.mode === GR_ROPE && s.since > 4 && s.turns === 0) {
      const at = s.x, dry = grCourse(seed, level).plats.find((p) => p.floor && p.x0 < at && p.x1 > at + 520 * 256);
      const clear = grCourse(seed, level).solids.every((b) => b.x1 < at || b.x0 > at + 1000 * 256 || b.y1 < s.ay);
      if (dry && clear) drop = s.tick;
    }
    // The master goes over the top of a wheel; the good player kicks and leaps more.
    let to = s.tick < READY ? { down: false, pull: 0 } : s.tick < PUMP_AT ? plain(s) : wheel && s.tick > wheel.to ? kicks(s) : over(s);
    if (drop && !floor) {
      // No thumb until he has landed and run a while; then the good player takes the next low vine.
      if (!landed && s.mode === GR_RUN) landed = s.tick;
      if (!landed || s.tick - landed < 70) to = { down: false, pull: 0 };
      if (a && a.mode !== GR_ROPE && s.mode === GR_ROPE && landed > 0) floor = { from: drop - 30, to: s.tick + 50 };
    }
    // As the real thumb has it: a press starts with no pull, and there is none to make until he has hold of a ring.
    if (to.pull && (!was.down || s.mode !== GR_ROPE || a?.mode !== GR_ROPE)) to = { ...to, pull: 0 };
    if (to.down !== was.down || (to.down && to.pull !== was.pull)) moves.push({ t: s.tick + 1, ...to });
    was = to;
    return to;
  };
  try {
    play(seed, level, think);
  } catch (e) {
    if (e !== DONE) throw e;
  }
  const swings = seen.filter((s, i) => s.mode === GR_ROPE && seen[i - 1]?.mode !== GR_ROPE).map((s) => s.tick), [w, f, g] = [wheel, feet, floor] as (Shot | null)[];
  if (!w || !f || !g || w.to - w.from > 300 || g.to - g.from > 420 || swings.length < 8) return null;
  const pumps = swings.filter((t) => t > PUMP_AT), one = { from: Math.max(6, swings[0]! - 30), to: swings[3]! + 30 }, two = { from: pumps[0]! - 12, to: pumps[3]! + 40 };
  // A knock or a fall between the clips is never seen; inside one it would be the wrong lesson.
  const slips = (t: number): number => {
    const s = seen[Math.min(t, seen.length) - 1]!;
    return s.falls + s.birds + s.knocks;
  };
  if (one.to > PUMP_AT || two.to - two.from > 420 || [w, f].some((q) => q.from < two.to) || (w.from < f.to && f.from < w.to)) return null;
  if ([one, two, w, f, g].some((q) => slips(q.to) !== slips(q.from))) return null;
  return { seen, moves, plain: one, pump: two, wheel: w, feet: f, floor: g, kick };
}

/** The first plan, over a few ways of playing, that has everything in it; the shortest if there are several. */
export function demoPlan(seed: number, level: GrLevel, goes = 60): Plan {
  const all = Array.from({ length: goes }, (_, i) => plan(seed, level, i + 1)).filter((p) => p !== null);
  const long = (p: Plan): number => [p.plain, p.pump, p.wheel, p.feet, p.floor].reduce((n, q) => n + q.to - q.from, 0) - (p.kick ? 200 : 0);
  if (!all.length) throw new Error("swing: no run shows everything");
  return all.sort((a, b) => long(a) - long(b))[0]!;
}

/** How far the thumb drags for a full pull and how far it may drift first, as the stage reads it (src/puzzles/grapplerRace.tsx). */
const FULL = 64, DEAD = 7;

export default (async (d) => {
  const deal = d.pub as unknown as { seed: number; level?: string }, p = demoPlan(deal.seed, grLevelOf(deal.level)), thumb = await d.world(300, 560);
  const touches = new Map<number, () => Promise<void>>();
  let down = false;
  for (const m of p.moves) {
    const was = down, y = thumb[1] + (m.pull ? DEAD + ((FULL - DEAD) * m.pull) / GR_PULL + 0.5 : 0);
    down = m.down;
    touches.set(m.t, async () => {
      const on = await d.state<GrState>(), want = p.seen.find((q) => q.tick === on.tick);
      if (want && want.x !== on.x) throw new Error(`off the plan at tick ${on.tick} (touch ${m.t}): ${JSON.stringify([want.x, want.len, want.pull, want.down, on.x, on.len, on.pull, on.down])}`);
      if (!m.down) return d.release();
      if (!was) return d.press(thumb);
      return d.move([thumb[0], y]);
    });
  }
  const shots = ([
    [p.plain, "Hold to catch, lift to fly", 1],
    [p.pump, "Drag down to pull for speed", 2],
    [p.wheel, "On a wheel, lift in the gold", 3],
    [p.feet, "Tap to kick or leap", 4],
    [p.floor, "The ground is safe but slow", 5],
  ] as const).toSorted((a, b) => a[0].from - b[0].from);
  for (const [shot, caption, place] of shots) {
    await d.follow(touches, shot.from);
    await d.clip(caption, () => d.follow(touches, shot.to), { place });
    const s = await d.state<GrState>();
    d.log(caption, `ticks ${shot.from} to ${s.tick}: ${s.catches} catches, ${s.flings} throws, ${s.kicks} kicks, ${s.leaps} leaps`);
  }
  const s = await d.state<GrState>();
  if (!s.flings || !(s.kicks + s.leaps) || !s.lows) throw new Error("off the plan at the end");
}) satisfies Play;
