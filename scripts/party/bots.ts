/** One scripted player a party game (play.ts). Good enough to make a real match of it, never perfect. */
import { hubRadius, plateRadius, SLOPE, type BalanceState } from "../../src/lib/live/games/party/offBalance";
import { middleOf, isFloor, plateAt, RING, type RingState } from "../../src/lib/live/games/party/ringOut";
import { UNIT } from "../../src/lib/live/games/party/kit";
import { stick, type Play } from "./play";

export const balancePlay: Play<BalanceState> = (s, seat, m) => {
  const p = s.seats[seat]!;
  const R = plateRadius(s.n);
  const others = s.seats.flatMap((q, i) => (q && i !== seat && q.here && !q.out ? [q] : []));
  const press = (m.note["held"] = m.note["held"] ? 0 : 1) === 1;
  if (s.part !== 1) return { x: 0, y: 0, held: s.part === 0 && m.roll(40) === 0 };
  if (p.out) {
    // Over whoever is nearest the rim, and a good one aims where it will hurt: the low side.
    const prey = others.sort((a, b) => b.x * b.x + b.y * b.y - a.x * a.x - a.y * a.y)[m.roll(others.length > 1 && m.skill < 0.5 ? 2 : 1)];
    if (!prey) return { x: 0, y: 0, held: false };
    const [dx, dy] = [prey.x + prey.vx * 30 - p.x, prey.y + prey.vy * 30 - p.y];
    const near = Math.hypot(dx, dy) < 1.2 * UNIT;
    return { ...stick(dx, dy, near ? 0.3 : 1), held: near && press };
  }
  // Close to the dome, round on the high side as far as it is worth running, and out of the balls' way. A weak one reads it all less.
  const look = 0.15 + 0.85 * m.skill;
  const slope = Math.hypot(s.sx, s.sy) / SLOPE;
  const far = Math.hypot(p.x, p.y) || 1;
  const pull = Math.min(1, slope * 5) * look;
  const [ux, uy] = slope > 0.01 ? [-s.sx / SLOPE / slope, -s.sy / SLOPE / slope] : [0, 0];
  let [ax, ay] = [(p.x / far) * (1 - pull) + ux * pull, (p.y / far) * (1 - pull) + uy * pull];
  const along = Math.hypot(ax, ay) || 1;
  const stand = hubRadius(s.n) + (1.1 + (1 - look) * 2.2) * UNIT;
  [ax, ay] = [(ax / along) * stand, (ay / along) * stand];
  // Round the dome, never through it.
  let [wx, wy] = [(ax - p.x - p.vx * 14) / (1.6 * UNIT), (ay - p.y - p.vy * 14) / (1.6 * UNIT)];
  if (far < hubRadius(s.n) + 0.6 * UNIT) [wx, wy] = [wx + (p.x / far) * 1.5, wy + (p.y / far) * 1.5];
  for (const b of s.balls) {
    const ahead = 10 + 14 * m.skill;
    const [dx, dy] = [p.x - b.x - b.vx * ahead, p.y - b.y - b.vy * ahead];
    const gap = Math.hypot(dx, dy) / UNIT;
    if (gap < 3.6) [wx, wy] = [wx + (look * 5 * dx) / UNIT / (gap * gap + 0.3), wy + (look * 5 * dy) / UNIT / (gap * gap + 0.3)];
  }
  const wild = (1 - m.skill) * 1.2;
  [wx, wy] = [wx + ((m.roll(201) - 100) / 100) * wild, wy + ((m.roll(201) - 100) / 100) * wild];
  const long = Math.hypot(wx, wy);
  // A stomp when somebody stands further out on this side than they do.
  const beyond = others.some((q) => q.x * p.x + q.y * p.y > 1.25 * (p.x * p.x + p.y * p.y) && Math.hypot(q.x, q.y) > 0.62 * R);
  return { ...stick(wx, wy, Math.min(1, long * 2.5)), held: !p.wait && press && beyond && m.roll(100) < 20 + 60 * m.skill };
};

export const ringPlay: Play<RingState> = (s, seat, m) => {
  const p = s.seats[seat]!;
  if (s.part === 0 || s.part === 3 || p.out) return { x: 0, y: 0, held: s.part === 0 && m.tick % 90 < 40 };
  const look = 0.2 + 0.8 * m.skill;
  const mid = Math.hypot(p.x, p.y) || 1;
  const red = (x: number, y: number): boolean => {
    const k = plateAt(s, x, y);
    return !isFloor(s, x, y) || (k >= 0 && s.plates[k] === 1);
  };
  // A weak one's aim is a slow wander either side of right.
  if (m.roll(12) === 0) m.note["off"] = ((m.roll(201) - 100) / 100) * (1 - m.skill) * 1.3;
  const jitter = m.note["off"] ?? 0;
  // Off the red first, and away from the edge.
  const unsafe = red(p.x, p.y);
  if (unsafe && m.roll(100) < 30 + 70 * look) return { ...stick(-p.x + jitter * mid, -p.y - jitter * mid), held: false };
  const prey = s.seats.flatMap((q, i) => (q && i !== seat && q.here && !q.out && !q.safe ? [q] : []));
  if (!prey.length) return { ...stick(-p.x, -p.y, 0.6), held: false };
  // Whoever is nearest, and a good one picks whoever has the edge behind them.
  const worth = (q: (typeof prey)[number]): number => {
    const [dx, dy] = [q.x - p.x, q.y - p.y];
    const gap = Math.hypot(dx, dy);
    // Shoving from the middle outward wins; from the edge inward only swaps places with them.
    const inside = (Math.hypot(q.x, q.y) - mid) / UNIT;
    const behind = (inside > 0 ? 1.5 : -2) * look + (isFloor(s, Math.trunc(q.x + (dx / gap) * 3.4 * UNIT), Math.trunc(q.y + (dy / gap) * 3.4 * UNIT)) ? 0 : 3.2 * look);
    return gap / UNIT - behind;
  };
  const q = prey.reduce((a, b) => (worth(b) < worth(a) ? b : a));
  const lead = 12 * look;
  const [dx, dy] = [q.x + q.vx * lead - p.x, q.y + q.vy * lead - p.y];
  const gap = Math.hypot(dx, dy) / UNIT;
  const [ax, ay] = [dx + jitter * Math.abs(dy), dy - jitter * Math.abs(dx)];
  // Somebody winding up close by: step aside, if it is seen.
  const danger = prey.find((o) => o.charge > 10 && Math.hypot(o.x - p.x, o.y - p.y) < 3.8 * UNIT && Math.abs(((((o.face * Math.PI) / 32768 - Math.atan2(p.y - o.y, p.x - o.x)) % (2 * Math.PI)) + 3 * Math.PI) % (2 * Math.PI) - Math.PI) < 0.6);
  if (danger && p.charge < 24 && m.roll(100) < 90 * m.skill) return { ...stick(-(danger.y - p.y) - p.x * 0.4, danger.x - p.x - p.y * 0.4), held: false };
  const want = m.note["want"] ?? 20;
  if (p.charge > 0 || p.held) {
    const reach = 1.4 + 3 * (p.charge / RING.chargeTicks);
    const go = m.skill > 0.5 ? gap < reach && (p.charge > 34 || gap < 1.7 * (p.charge / 20)) : p.charge >= want && gap < 5.2;
    if (go || p.charge >= RING.chargeTicks) m.note["want"] = 10 + m.roll(42);
    return { ...stick(ax, ay), held: !(go || (p.charge >= RING.chargeTicks && m.roll(3) === 0)) };
  }
  // Nobody worth it near by: a good one waits in the middle.
  if (m.skill > 0.5 && worth(q) > 3.4 && mid > middleOf(s) * 0.45) return { ...stick(-p.x, -p.y), held: false };
  const room = mid < middleOf(s) * 0.9 || s.part === 1;
  return gap < 4.6 && !p.wait ? { ...stick(ax, ay), held: true } : { ...stick(room ? dx : -p.x, room ? dy : -p.y, 0.9), held: false };
};
