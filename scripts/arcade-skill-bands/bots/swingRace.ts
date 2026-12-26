/**
 * Grappler's player on swingRev 21 (the race). On each ring they see what a release would lead to (the planner's own moves,
 * swing-race-oracle.ts, stand in for what a player learns to see), pick one and let go with their own timing error; in the
 * air they press when the ring they want comes in reach, late by their own beat. Better players see more: the first good
 * moment, a ring to skip, a shorter vine for speed. Weaker ones often swing back and forth once more to be sure. Off target,
 * they press for anything in reach; after a fall they gather themselves and go again.
 */
import type { ArcadeInputEvent } from "../../../src/lib/arcade/engine";
import { raceTarget, type SwingRaceState } from "../../../src/lib/arcade/swingRace";
import { bodyOf, ev, press, release, swingOptions, SWP, type Hold, type SwingOption } from "../../swing-race-oracle";
import type { SkillBot } from "../bot";
import type { SkillLevel } from "../human";

const FP = 256;
/** Ticks in a row a player wants to be able to let go in. */
const ROOM: Record<SkillLevel, number> = { weak: 6, average: 6, good: 6, great: 5, near: 4, elite: 4, perfect: 3 };
/** Chance of swinging back and forth once more before going. */
const AGAIN: Record<SkillLevel, number> = { weak: 0.6, average: 0.4, good: 0.18, great: 0.06, near: 0.02, elite: 0.01, perfect: 0 };
/** Chance of seeing past the next ring (a skip or a shortcut). */
const FAR: Record<SkillLevel, number> = { weak: 0.05, average: 0.2, good: 0.45, great: 0.7, near: 0.9, elite: 0.95, perfect: 1 };
/** Chance of thinking to shorten the vine when it helps. */
const REEL: Record<SkillLevel, number> = { weak: 0, average: 0.08, good: 0.25, great: 0.5, near: 0.8, elite: 0.9, perfect: 1 };
/** Ticks they take to read a new swing before they can let go, and what a tick of room is worth to them. */
const READ: Record<SkillLevel, number> = { weak: 30, average: 24, good: 18, great: 14, near: 12, elite: 11, perfect: 9 };
const SAFE: Record<SkillLevel, number> = { weak: 4, average: 4, good: 3, great: 2, near: 1.5, elite: 1, perfect: 0.5 };
/** A px further on is worth this many ticks. */
const PX = 0.17;

export const swingRaceBot: SkillBot = ({ game, seed, human }) => {
  let s = game.init(seed) as unknown as SwingRaceState;
  const out: ArcadeInputEvent[] = [];
  let queue: ArcadeInputEvent[] = [];
  let sent = 0, want = -1, held = -2, airWait = -1;
  const lvl = human.level;
  while (!s.ended) {
    const t = s.tick + 1;
    const still = (s.respawn ?? 0) > 0;
    if (still) {
      queue = [];
      held = -2;
      airWait = -1;
    } else if ((s.ledgeOn ?? -1) >= 0) {
      airWait = -1;
      held = -2;
      if (!queue.length) queue = [press(t + 6 + Math.round((human.reactionMs() / (1000 / 60)) * 0.7) + (human.chance(AGAIN[lvl]) ? 25 : 0))];
    } else if (s.rope >= 0) {
      airWait = -1;
      if (held !== s.grabTick) {
        held = s.grabTick;
        queue = [];
        const h: Hold = { ledge: false, at: s.rope, tick: s.tick, free: Math.max(sent + SWP.gap, t + READ[lvl]), b: bodyOf(s), ax: s.anchors[s.rope]!.x, ay: s.anchors[s.rope]!.y, from: null, events: [], finish: false };
        const far = human.chance(FAR[lvl]);
        const x0 = s.anchors[s.rope]!.x;
        const best = (list: SwingOption[], room: number): SwingOption | null => {
          let top: SwingOption | null = null, cost = Number.POSITIVE_INFINITY;
          for (const o of list) {
            if (o.room < room) continue;
            const x = o.finish ? s.race.finishX : o.ledge ? s.ledges![o.to]!.x : s.anchors[o.to]!.x;
            if (x <= x0 || (!far && !o.finish && !o.ledge && o.to > s.rope + 1)) continue;
            const c = o.tick - s.tick - (PX * (x - x0)) / FP - SAFE[lvl] * Math.min(12, o.room) - ((Math.abs(o.b.om) * (o.b.len / FP)) / (10430 * 16 * FP)) * 2;
            if (c < cost) [top, cost] = [o, c];
          }
          return top;
        };
        const span = 130;
        const reels = human.chance(REEL[lvl]) ? [0, 14] : [0];
        const again = human.chance(AGAIN[lvl]) ? 60 : 0;
        const seen = swingOptions(s, { ...h, free: h.free + again }, span + again, reels, 4, 60);
        const o = best(seen, ROOM[lvl]) ?? best(swingOptions(s, h, 330, reels, 4, 60), Math.min(4, ROOM[lvl])) ?? best(swingOptions(s, h, 330, [0, 14], 4, 60), 1);
        if (o) {
          // Let go near the middle of the moments that work.
          const late = (human.chance(human.p.lapse) ? human.int(4, 12) : 0) + (human.chance(human.p.mistake) ? human.int(-14, 14) : 0);
          for (const e of o.events) if (e.k === 4) queue.push(ev(Math.max(t, e.t + human.timingTicks(1)), 4, 0));
          queue.push(release(Math.max(t, o.let + human.timingTicks(1) + late)));
          want = o.ledge || o.finish ? -1 : o.to;
        } else queue.push(release(t + 200));
      }
    } else {
      // In the air: the wanted ring as it comes in reach, or anything once it has gone by.
      if (!queue.length) {
        const j = raceTarget(s, s.x, s.y, s.tick);
        const low = s.vy > 6 * FP || (want >= 0 && s.vy > 0 && s.x > s.anchors[want]!.x);
        if (want >= 0 && j >= 0 && (j === want || j > want || low)) {
          if (airWait < 0) airWait = t + Math.max(0, Math.round(human.reactionMs() / (1000 / 60) / 5)) + human.timingTicks(1) + (human.chance(human.p.lapse) ? human.int(4, 10) : 0);
        } else if (want < 0 && j >= 0 && s.vy > 9 * FP && raceTarget(s, s.x, s.y, s.tick) >= 0 && !s.ledges!.some((l) => Math.abs(l.x - s.x) < 120 * FP)) airWait = airWait < 0 ? t + 6 : airWait;
        if (airWait >= 0 && t >= airWait && t >= sent + 3) queue = [press(t)];
      }
    }
    let e: ArcadeInputEvent | null = null;
    if (queue.length && queue[0]!.t <= t) {
      e = { ...queue.shift()!, t };
      out.push(e);
      sent = t;
      // A press that catches nothing is let go and tried again.
      if (e.k === 12 && e.a === 1 && s.rope < 0 && (s.ledgeOn ?? -1) < 0) queue = [release(t + 10)];
    }
    s = game.step(s as never, e) as unknown as SwingRaceState;
    if (e && e.k === 12 && e.a === 1 && s.rope >= 0) queue = [];
  }
  return { events: out };
};
