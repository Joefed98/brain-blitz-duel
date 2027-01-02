import { FP_DRAW, FP_DRAW_MAX, FP_INPUT_HOLD, FP_INPUT_RELEASE, FP_READY, fpBossAt, fpReticle, fpSettings, type FpState } from "../../../src/lib/arcade/flight10";
import type { ArcadeInputEvent } from "../../../src/lib/arcade/engine";
import { gameOf, play } from "../bands";
import { personFor, type Player } from "../lib";

/** Centimetres of the face under a phone pixel at the draw's close-up. */
const CM_PER_PX = 0.6;

/**
 * Flightpath: the closed-loop hands of scripts/sports-feel/bullseye-hands.ts with a person's errors. They see the sight a
 * reaction late, drag it to the gold, correct it once, and let go when the ring has closed. Nobody is told of wind or a
 * lead: they put what the screen shows on the gold.
 */
export const player: Player = (p, strength) => {
  const game = gameOf(p);
  const h = personFor("bullseye", p.seed, strength);
  const react = h.reactTicks();
  const events: ArcadeInputEvent[] = [];
  let s = game.init(p.seed) as FpState;
  const seen: { x: number; y: number }[] = [];
  let at = -1, k = 0, from = { x: 0, y: 0 }, err = { x: 0, y: 0 }, steadyFor = 0, patience = 0;
  while (!game.isOver(s)) {
    if (s.phase !== FP_READY && s.phase !== FP_DRAW) {
      s = game.step(s, null);
      continue;
    }
    if (at !== s.arrowIndex) {
      [at, k, seen.length, from, steadyFor] = [s.arrowIndex, 0, 0, { x: s.aimX, y: s.aimY }, 0];
      err = { x: h.aim(CM_PER_PX, 1.5), y: h.aim(CM_PER_PX, 1.5) };
      // A lapse lets go before the ring has closed, or holds on past it.
      patience = h.slip() ? h.int(-18, 50) : h.timingTicks();
    }
    k++;
    const boss = fpBossAt(s.setup.arrows[s.arrowIndex]!, s.tick);
    const mid = fpReticle(s);
    seen.push({ x: (boss.x - mid.cx) / 64 + s.aimX, y: (boss.y - mid.cy) / 64 + s.aimY });
    if (k < react) {
      s = game.step(s, null);
      continue;
    }
    if (k === react + 44) err = { x: h.aim(CM_PER_PX, 0.85), y: h.aim(CM_PER_PX, 0.85) };
    const want = seen[Math.max(0, seen.length - 1 - Math.floor(h.p.trackLagMs / 17))]!;
    const u = Math.min(1, (k - react) / 26);
    const e = u * u * (3 - 2 * u);
    const goal = { x: want.x + err.x * 4, y: want.y + err.y * 4 };
    const b = Math.round(k <= react + 26 ? from.x + (goal.x - from.x) * e : s.aimX + (goal.x - s.aimX) * 0.25);
    const c = Math.round(k <= react + 26 ? from.y + (goal.y - from.y) * e : s.aimY + (goal.y - s.aimY) * 0.25);
    if (s.breath === 1) steadyFor++;
    const go = steadyFor > react + 4 + patience || (k > 200 && s.drawV >= FP_DRAW_MAX) || s.breathUsed >= fpSettings(s).breath;
    const same = b === s.aimX && c === s.aimY && s.phase === FP_DRAW && s.drawV >= FP_DRAW_MAX;
    const ev: ArcadeInputEvent | null = go ? { t: s.tick + 1, k: FP_INPUT_RELEASE, a: FP_DRAW_MAX, b, c, d: 0 } : same ? null : { t: s.tick + 1, k: FP_INPUT_HOLD, a: FP_DRAW_MAX, b, c, d: 0 };
    if (ev) events.push(ev);
    s = game.step(s, ev);
  }
  return play(p, { events });
};
