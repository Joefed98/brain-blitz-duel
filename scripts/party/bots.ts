/** One scripted player a party game (play.ts). Good enough to make a real match of it, never perfect. */
import { hubRadius, plateRadius, SLOPE, type BalanceState } from "../../src/lib/live/games/party/offBalance";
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
