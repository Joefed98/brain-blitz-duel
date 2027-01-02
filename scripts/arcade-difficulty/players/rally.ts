import type { ArcadeInputEvent } from "../../../src/lib/arcade/engine";
import { rallyPaddleWOf, type RallyState } from "../../../src/lib/arcade/rally";
import { crowded, drag, flightScore, MOVE, nextArrival, sum } from "../../rally-attack-player";
import { gameOf, play } from "../bands";
import { personFor, type Player } from "../lib";

/**
 * Rally: a player who looks from one paddle contact to the next. A beginner only gets the paddle under the ball; a good
 * player picks among the returns they can see; a master reads where each would go. Every slide starts a reaction after the
 * last contact, takes a hand's time, and stops a little off.
 */
export const player: Player = (p, strength) => {
  const game = gameOf(p);
  const h = personFor("rally", p.seed, strength);
  const events: ArcadeInputEvent[] = [];
  let s = game.init(p.seed) as RallyState;
  let free = h.reactTicks();
  while (!game.isOver(s)) {
    const at = nextArrival(game, s);
    if (!at) {
      s = game.step(s, null);
      continue;
    }
    const half = rallyPaddleWOf(s) / 2;
    const start = Math.max(free, s.tick + 1);
    const room = at.tick - 2 - start;
    const go = (x: number): { s: RallyState; ev: ArcadeInputEvent[] } => {
      const to = Math.max(0, Math.min(420, Math.round(x)));
      const steps = Math.max(MOVE, Math.min(18, room - 6));
      const ev: ArcadeInputEvent[] = [];
      if (Math.abs(to - s.aimX) >= 1 && room > 2) for (let i = 1; i <= steps; i++) ev.push(drag(start + i - 1, Math.round(s.aimX + ((to - s.aimX) * i) / steps)));
      const by = new Map(ev.map((e) => [e.t, e]));
      const hits = s.hits + s.goldHits;
      let n = s;
      while (!game.isOver(n) && n.tick < at.tick + 12 && n.hits + n.goldHits === hits) n = game.step(n, by.get(n.tick + 1) ?? null);
      return { s: n, ev };
    };
    const spots = strength === "beginner" ? [0] : strength === "good" ? [-0.75, -0.4, 0, 0.4, 0.75] : [-0.85, -0.7, -0.55, -0.4, -0.2, 0, 0.2, 0.4, 0.55, 0.7, 0.85];
    const xs = spots.map((k) => at.x / 256 - k * half);
    let x = xs[0]!;
    if (xs.length > 1) {
      const values = xs.map((c) => {
        const r = go(c).s;
        if ((r.lives ?? 0) < (s.lives ?? 0) || r.hits + r.goldHits === s.hits + s.goldHits) return -60;
        return (at.id >= 0 ? flightScore(game, r, at.id) : sum(r)) - crowded(game, r) * 0.5;
      });
      x = xs[h.pick(values)]!;
    }
    // Where the ball will land is read from its path: off by more the less practised the eye.
    const done = go(x + h.aim(1, 1.6) + (h.slip(0.35) ? h.normal() * half : 0));
    events.push(...done.ev.filter((e) => e.t <= done.s.tick));
    free = done.s.tick + h.reactTicks();
    s = done.s;
  }
  return play(p, { events });
};
