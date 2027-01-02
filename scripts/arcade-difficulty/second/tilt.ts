import { tiltCellCentre, tiltFieldX, tiltLeanEvent, tiltOpenNeighbour, TILT_LEAN_R, type Maze, type TiltState } from "../../../src/lib/arcade/tilt";
import type { ArcadeInputEvent } from "../../../src/lib/arcade/engine";
import { gameOf, play } from "../bands";
import { personFor, type Player, type Strength } from "../lib";

/**
 * Tilt's second pair of hands (2 Jan 2027), written apart from the first: a player on the arrow keys, who has eight leans and level
 * and nothing between. It pictures where each of them would roll the marble it is minding from what it saw a moment ago, takes the
 * one that gets it furthest along the way, and keeps an eye on the other marble. It knows nothing of pressure plates, so it is
 * measured on Easy and Normal only.
 *   beginner  pictures a short roll, looks seldom, thinks long over each maze and often presses the wrong way
 *   good      pictures the next turning and now and then presses the wrong way
 *   master    pictures the turning after that, looks often and minds both marbles
 */
const HANDS: Record<Strength, { think: number; look: number; lag: number; ahead: number; wrong: number; other: number; holes: number; stuck: number }> = {
  beginner: { think: 260, look: 28, lag: 17, ahead: 16, wrong: 0.34, other: 0, holes: 0.3, stuck: 300 },
  good: { think: 120, look: 16, lag: 14, ahead: 24, wrong: 0.16, other: 0.1, holes: 0.85, stuck: 200 },
  master: { think: 30, look: 8, lag: 9, ahead: 28, wrong: 0.01, other: 0.15, holes: 1, stuck: 90 },
};
const D = Math.round(TILT_LEAN_R * 0.707);
const KEYS: readonly (readonly [number, number])[] = [[TILT_LEAN_R, 0], [D, D], [0, TILT_LEAN_R], [-D, D], [-TILT_LEAN_R, 0], [-D, -D], [0, -TILT_LEAN_R], [D, -D], [0, 0]];
const fields = new WeakMap<Maze, Map<string, number[]>>();
const fieldOf = (m: Maze, target: number, keys: number): number[] => {
  let all = fields.get(m);
  if (!all) fields.set(m, (all = new Map()));
  const k = `${target}:${keys}`;
  let f = all.get(k);
  if (!f) all.set(k, (f = tiltFieldX(m, target, keys)));
  return f;
};

/** How far a marble has still to roll, px: along the way to `cell`, or Infinity where a gate shuts it out. */
function roll(m: Maze, x: number, y: number, cell: number, keys: number): number {
  const c = Math.floor(y / m.cs) * m.n + Math.floor(x / m.cs), f = fieldOf(m, cell, keys);
  if (!(f[c]! >= 0)) return Infinity;
  const next = f[c] === 0 ? c : [0, 1, 2, 3].map((d) => tiltOpenNeighbour(m, c, d)).find((n) => n >= 0 && f[n]! >= 0 && f[n]! < f[c]!)!;
  const o = tiltCellCentre(m, next);
  return Math.max(0, f[c]! - 1) * m.cs + Math.abs(x - o.x) + Math.abs(y - o.y);
}
/** What is left to do for one marble: its key first where a gate shuts it out. */
function left(s: TiltState, which: 0 | 1): number {
  const m = s.list[s.level]!, keys = s.keysGot ?? 0;
  const b = which ? (s.bHome ? null : s.b) : s.aHome ? null : s;
  if (!b) return 0;
  const cup = which ? m.exit2! : m.exit, home = roll(m, b.x, b.y, cup, keys);
  if (home < Infinity) return home;
  const key = Math.min(...(m.keys ?? []).map((k, i) => ((keys >> i) & 1 ? Infinity : roll(m, b.x, b.y, k, keys))));
  return (key === Infinity ? 0 : key) + 60 * m.cs;
}

export const player: Player = (p, strength) => {
  const human = personFor("tilt2", p.seed, strength), h = HANDS[strength], game = gameOf(p);
  const step = (s: TiltState, e: ArcadeInputEvent | null) => game.step(s, e) as TiltState;
  const events: ArcadeInputEvent[] = [], sent = new Map<number, ArcadeInputEvent>();
  const seen: TiltState[] = [];
  let s = game.init(p.seed) as TiltState, from = h.think, level = 0, minding: 0 | 1 = 0, key = 8;
  let best = Infinity, bestAt = 0;
  while (!game.isOver(s)) {
    seen.push(s);
    if (seen.length > 20) seen.shift();
    const t = s.tick + 1;
    if (s.level !== level) (level = s.level), (from = s.tick + h.think), (minding = human.u() < 0.5 ? 0 : 1), (best = Infinity), (bestAt = from);
    if (left(s, minding) === 0) (minding = minding ? 0 : 1), (best = Infinity), (bestAt = s.tick);
    let next = key;
    if (s.tick < from) next = 8;
    else if (s.tick % h.look === 0) {
      const far = left(s, minding);
      if (far < best - 4 * 256) (best = far), (bestAt = s.tick);
      if (human.u() < h.wrong || s.tick - bestAt > h.stuck) {
        next = Math.floor(human.u() * 8);
        if (s.tick - bestAt > h.stuck) (bestAt = s.tick - h.stuck + 2 * h.look), (best = far);
      } else {
        // From what it saw, with the keys it knows it has pressed since.
        let now = seen[Math.max(0, seen.length - 1 - h.lag)]!;
        if (now.level !== s.level) now = s;
        while (now.tick < s.tick) now = step(now, sent.get(now.tick + 1) ?? null);
        const wary = human.u() < h.holes;
        let low = Infinity;
        KEYS.forEach(([lx, ly], i) => {
          let half = Infinity;
          let q = step(now, tiltLeanEvent(lx, ly, t));
          for (let k = 1; k < h.ahead && q.level === now.level && !game.isOver(q); k++) {
            q = step(q, null);
            if (k === h.ahead >> 1) half = left(q, minding);
          }
          const done = q.level !== now.level || q.mazes > now.mazes;
          const fell = wary && (q.falls ?? 0) > (now.falls ?? 0) ? 1e6 : 0;
          const cost = done ? -1e6 : Math.min(half, left(q, minding)) * 0.5 + left(q, minding) * 0.5 + h.other * Math.min(left(q, minding ? 0 : 1), 1e7) + fell + (i === 8 ? 200 : 0);
          if (cost < low) (low = cost), (next = i);
        });
      }
    }
    let input: ArcadeInputEvent | null = null;
    if (next !== key) {
      key = next;
      input = tiltLeanEvent(KEYS[key]![0], KEYS[key]![1], t);
      events.push(input);
      sent.set(t, input);
    }
    s = step(s, input);
  }
  return play(p, { events });
};
