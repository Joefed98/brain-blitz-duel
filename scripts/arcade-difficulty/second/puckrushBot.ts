/**
 * Puck Rush (puckRev 3 and later, the stick): a player who only knows what the screen shows. They get behind the puck, watch
 * the keeper, the sliding bar and the pillars as they were a moment ago, guess where the keeper and bar will be when the puck
 * gets there, and strike along the line that looks most open; the better ones see lines off a side rail too, and wait for a
 * gap when there is none. The hand then misses: the stick meets the puck off its middle by the level's pointing error, which
 * turns the shot by that much over the two radii. It never reads the deal, its proved strikes or the score.
 */
import type { ArcadeInputEvent } from "../../../src/lib/arcade/engine";
import { PR_BAR_HALF_T, PR_HL, PR_HW, PR_INPUT_STICK, PR_KY, PR_MID, PR_READY, PR_SERVE, PR_SHOW, PR3_TRIAL, prBarX, prBodyOf, prDealOf, prMouth, prStrikePath, type PrState } from "../../../src/lib/arcade/puckrush";
import type { SkillLevel } from "../../arcade-skill-bands/human";
import { driveEvents, type SkillBot } from "../../arcade-skill-bands/bot";

/** Phone pixels to a table unit where the strike happens (390 wide). */
const PX = 240;
/** How sure they want to be of a gap before they strike (table units), and how long they will wait for one (ticks). */
const WANT: Record<SkillLevel, number> = { weak: 0, average: 0.02, good: 0.04, great: 0.05, near: 0.06, elite: 0.07, perfect: 0.07 };
const PATIENCE: Record<SkillLevel, number> = { weak: 10, average: 25, good: 45, great: 70, near: 90, elite: 110, perfect: 120 };
/** How much of the keeper's and bar's movement while the puck flies they allow for, and whether they see shots off a rail. */
const LEAD: Record<SkillLevel, number> = { weak: 0.1, average: 0.3, good: 0.6, great: 0.8, near: 0.9, elite: 0.95, perfect: 1 };
const BANKS: Record<SkillLevel, number> = { weak: 0, average: 0.1, good: 0.35, great: 0.6, near: 0.85, elite: 0.95, perfect: 1 };
const PACE: Record<SkillLevel, number> = { weak: 0.7, average: 0.8, good: 0.9, great: 0.95, near: 0.98, elite: 1, perfect: 1 };
const U = PR_HW;

export const puckrushBot: SkillBot = ({ game, seed, human }) => {
  const level = human.level;
  const past: PrState[] = [];
  let hand: [number, number] | null = null;
  let plan: { path: readonly (readonly [number, number])[]; at: number } | null = null;
  let since = -1; // the tick this puck was first theirs
  let think = 0;
  let next = 0;
  let wide = 0; // the furthest out they have seen the keeper: where it turns
  return driveEvents<PrState>(
    game,
    (s, t) => {
      past.push(s);
      if (past.length > 40) past.shift();
      wide = Math.max(wide, Math.abs(s.kx));
      const body = prBodyOf(s);
      hand ??= [s.mx!, s.my!];
      const was: [number, number] = [hand[0], hand[1]];
      const clamp = ([x, y]: readonly [number, number]): [number, number] => [Math.max(-body.stickX, Math.min(body.stickX, Math.round(x))), Math.max(body.stickLow, Math.min(body.stickHigh, Math.round(y)))];
      const go = (x: number, y: number) => {
        const d = Math.hypot(x - hand![0], y - hand![1]);
        const k = Math.min(1, (0.04 * U) / Math.max(1, d));
        hand = clamp([hand![0] + (x - hand![0]) * k, hand![1] + (y - hand![1]) * k]);
      };
      const slow = Math.hypot(s.vx, s.vy) < 0.012 * U;
      const mine = s.phase === PR_READY || (s.phase !== PR_SERVE && s.phase !== PR_SHOW && s.y < PR_MID && slow);
      if (!mine && !plan) since = -1;
      if (mine && since < 0) {
        since = t;
        think = human.reactTicks() + human.thinkTicks(450);
        next = t + think;
      }
      if (plan) {
        const k = t - plan.at;
        if (k >= 0) hand = clamp(plan.path[Math.min(k, plan.path.length - 1)]!);
        if (k > plan.path.length + 3) {
          plan = null;
          since = -1;
        }
      } else if (mine || s.phase === PR_SERVE) {
        const R = body.stickR + body.puckR;
        go(s.x * 1.02, s.y - R - 0.28 * U);
        if (mine && t >= next) {
          const seen = past[Math.max(0, past.length - 1 - human.lagTicks())]!;
          const before = past[Math.max(0, past.length - 1 - human.lagTicks() - 6)]!;
          const run = Math.max(1, seen.tick - before.tick);
          const deal = prDealOf(seen);
          const { rules } = deal;
          const speed = PR3_TRIAL.puckMax * 0.96 * PACE[level];
          const mouth = prMouth(rules);
          const bar = (q: PrState) => (rules.bar ? prBarX(deal, q.tick - q.readyTick) : 0);
          const kv = (seen.kx - before.kx) / run;
          const bv = (bar(seen) - bar(before)) / run;
          const lines: { angle: number; gap: number }[] = [];
          for (let i = -6; i <= 6; i++)
            for (const side of [0, -1, 1]) {
              if (side && !human.chance(BANKS[level])) continue;
              const goal = (mouth * i) / 6.6;
              const wall = PR_HW - body.puckR;
              const aimX = side ? 2 * side * wall - goal : goal;
              const [dx, dy] = [aimX - seen.x, PR_HL - seen.y];
              const angle = Math.atan2(dx, dy);
              if (Math.abs(angle) > 0.95) continue;
              const xAt = (y: number) => {
                const x = seen.x + (dx * (y - seen.y)) / dy;
                return side && x * side > wall ? 2 * side * wall - x : x;
              };
              const late = (y: number) => (Math.hypot(dx, dy) * ((y - seen.y) / dy)) / speed + human.p.trackLagMs / 17 + 8;
              let keeper = seen.kx + kv * late(PR_KY) * LEAD[level];
              // the better ones know where it turns round
              if (Math.abs(keeper) > wide && LEAD[level] > 0.5) keeper = Math.sign(keeper) * Math.max(0, 2 * wide - Math.abs(keeper));
              // the nearest thing to the puck's path, less what it takes to miss it
              const slant = Math.cos(angle);
              let gap = Math.min(Math.abs(xAt(PR_KY) - keeper) * slant - rules.keeperR - body.puckR, (mouth - Math.abs(goal)) * slant);
              for (const [px, py] of rules.pillars) gap = Math.min(gap, Math.abs(xAt(py) - px) * slant - body.pillarR - body.puckR);
              if (rules.bar) gap = Math.min(gap, Math.abs(xAt(rules.bar.y - PR_BAR_HALF_T) - bar(seen) - bv * late(rules.bar.y) * LEAD[level]) - rules.bar.half - body.puckR);
              lines.push({ angle, gap: gap / U });
            }
          const i = human.pick(lines.map((l) => Math.max(-0.1, Math.min(0.2, l.gap))));
          const best = lines[i]!;
          if (best.gap < WANT[level] && t - since < think + PATIENCE[level]) next = t + 6;
          else {
            const off = human.aim(1 / PX) / (R / U);
            const angle = Math.round(((best.angle + off) * 32768) / Math.PI);
            const on = (human.moveTicks() * LEAD[level]) as number;
            plan = { path: prStrikePath(Math.round(s.x + s.vx * on), Math.round(s.y + s.vy * on), angle, Math.round(speed * human.power()), body), at: t + human.moveTicks() - 5 };
            since = t;
          }
        }
      } else go(body.stickRest[0], body.stickRest[1]);
      return hand[0] !== was[0] || hand[1] !== was[1] ? ({ k: PR_INPUT_STICK, a: hand[0], b: hand[1], c: 1, d: 0 } as Omit<ArcadeInputEvent, "t">) : null;
    },
    game.init(seed) as PrState,
  );
};
