import type { ArcadeInputEvent } from "../../../src/lib/arcade/engine";
import { PR3_ORACLE_TRAVEL, PR3_STRIKE_TICK, PR3_TRIAL, PR_INPUT_STICK, PR_LEVEL_ORDER, PR_MID, PR_READY, PR_SERVE, PR_SHOW, prDeal, prStrikePath, type PrState } from "../../../src/lib/arcade/puckrush";
import review from "../../ranked-review/players/puckrush";
import { gameOf, play, stampOf } from "../bands";
import type { NoSkill } from "../noSkill";
import { personFor, type Player } from "../lib";

/** How often they see the opening, and how far off (degrees) a strike leaves the line they meant. */
const HOW = { beginner: { sees: 0.35, deg: 5, look: 75, pace: 0.7 }, good: { sees: 0.75, deg: 2.2, look: 50, pace: 0.9 }, master: { sees: 0.985, deg: 0.55, look: 45, pace: 1 } } as const;
const DEG = 182;
/** Ticks before the swing of the last look at a keeper that glides (puckRev 4). */
const LAST_LOOK = 16;

/** Puck Rush: behind the puck, a look at the keeper, and a strike along the line they see; anywhere near the goal when they see none. */
export const player: Player = (p, strength, level) => {
  const game = gameOf(p);
  const h = personFor("puckrush", p.seed, strength);
  const how = HOW[strength];
  const deal = prDeal(p.seed, PR_LEVEL_ORDER[PR_LEVEL_ORDER.indexOf(level)]!, stampOf(p)!);
  const { rules, body } = deal;
  const events: ArcadeInputEvent[] = [];
  let s = game.init(p.seed) as PrState;
  let x = s.mx!, y = s.my!;
  let plan: { path: readonly (readonly [number, number])[]; at: number; key: string; again?: (side: number) => readonly (readonly [number, number])[] } | null = null;
  const clampX = (v: number) => Math.max(-body.stickX, Math.min(body.stickX, Math.round(v)));
  const clampY = (v: number) => Math.max(body.stickLow, Math.min(body.stickHigh, Math.round(v)));
  while (!game.isOver(s)) {
    const t = s.tick + 1;
    const was = [x, y];
    const go = (gx: number, gy: number) => {
      const d = Math.hypot(gx - x, gy - y);
      const k = d > PR3_ORACLE_TRAVEL ? PR3_ORACLE_TRAVEL / d : 1;
      x = Math.round(x + (gx - x) * k);
      y = Math.round(y + (gy - y) * k);
    };
    const mine = s.phase === PR_READY || (s.phase !== PR_SERVE && s.phase !== PR_SHOW && s.y < PR_MID && Math.abs(s.vy) < PR3_TRIAL.stickMax / 12 && Math.abs(s.vx) < PR3_TRIAL.stickMax / 12);
    if (s.phase === PR_SHOW) plan = null;
    if (!plan && (mine || s.phase === PR_SERVE)) {
      const fresh = s.phase === PR_SERVE;
      const spot = fresh ? deal.spots[s.serve]! : ([s.x, s.y] as const);
      const proof = fresh ? deal.proof[s.serve] : undefined;
      const sees = proof && h.chance(how.sees);
      // A keeper that glides (puckRev 4) is seen off to one side or not: they go for the other.
      const side = (deal.stages && s.kx && h.chance(how.sees) ? -Math.sign(s.kx) : 0) || (h.chance(0.5) ? 1 : -1);
      // No opening seen: at a corner of the goal and hope.
      const off = h.normal() * how.deg * DEG;
      const at = (way: number) => Math.round((sees ? proof!.a : Math.round((Math.atan2(way * rules.goalHalf * 0.75 - spot[0], 1.75 - spot[1]) * 32768) / Math.PI)) + off);
      const speed = Math.round((proof?.b ?? PR3_TRIAL.puckMax) * how.pace * h.power(0.5));
      const start = fresh ? s.phaseTick + 24 : s.tick;
      const wait = sees ? proof!.c + h.timingTicks() : Math.max(how.look, h.reactTicks() + 20);
      const path = (way: number) => prStrikePath(spot[0], spot[1], at(way), speed, body);
      plan = { path: path(side), at: start + wait, key: "", ...(deal.stages && !sees && h.chance(how.sees) ? { again: path } : {}) };
    }
    // The keeper stands in the middle while a puck drops: which side it has left is seen just before the swing, not then.
    if (plan?.again && t >= plan.at - LAST_LOOK && s.kx) plan = { ...plan, path: plan.again(-Math.sign(s.kx)), again: undefined };
    if (plan) {
      const k = t - plan.at + PR3_STRIKE_TICK;
      if (k > 0) {
        const to = plan.path[Math.min(k, plan.path.length - 1)]!;
        [x, y] = [clampX(to[0]), clampY(to[1])];
        if (k > plan.path.length + 4) plan = null;
      } else if (s.phase !== PR_SERVE || s.tick - s.phaseTick >= h.p.reactionMs[0] / 17) go(clampX(plan.path[0]![0]), clampY(plan.path[0]![1]));
    } else go(body.stickRest[0], body.stickRest[1]);
    const ev = x !== was[0] || y !== was[1] ? { t, k: PR_INPUT_STICK, a: x, b: y, c: 1, d: 0 } : null;
    if (ev) events.push(ev);
    s = game.step(s, ev);
  }
  return play(p, { events });
};

/** The ranked review's players who never look at the keeper: straight up the table, or at the middle of the goal, every time. */
export const noSkill: NoSkill = Object.fromEntries(Object.entries(review.rules).filter(([name]) => !name.includes("keeper")));
