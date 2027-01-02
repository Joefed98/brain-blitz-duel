/** One scripted player a party game (play.ts). Good enough to make a real match of it, never perfect. */
import { hubRadius, plateRadius, SLOPE, type BalanceState } from "../../src/lib/live/games/party/offBalance";
import { middleOf, isFloor, plateAt, RING, type RingState } from "../../src/lib/live/games/party/ringOut";
import { ARM_ONE, armSpeed, type JumpState } from "../../src/lib/live/games/party/jumpStart";
import { inStrike, roofOf, type StormState } from "../../src/lib/live/games/party/storm";
import { FLOOR, stoneAt, stoneSpot, type FloorState } from "../../src/lib/live/games/party/lastFloor";
import { coreOf, gardenOf, reachOf, type PotatoState } from "../../src/lib/live/games/party/hotPotato";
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

export const stormPlay: Play<StormState> = (s, seat, m) => {
  const p = s.seats[seat]!;
  const look = 0.25 + 0.75 * m.skill;
  if (m.roll(10) === 0) m.note["off"] = ((m.roll(201) - 100) / 100) * (1 - m.skill) * 1.2;
  const off = m.note["off"] ?? 0;
  const turned = (x: number, y: number, push = 1) => stick(x * Math.cos(off) - y * Math.sin(off), x * Math.sin(off) + y * Math.cos(off), push);
  if (s.part === 0 || s.part === 3) return { x: 0, y: 0, held: false };
  if (p.up) {
    const prey = s.seats.filter((q) => q?.here && !q.up && !q.safe) as NonNullable<(typeof s.seats)[number]>[];
    if (!prey.length) return { x: 0, y: 0, held: false };
    const q = prey.reduce((a, b) => (Math.hypot(b.x - p.ax, b.y - p.ay) < Math.hypot(a.x - p.ax, a.y - p.ay) ? b : a));
    const lead = 48 * look;
    const [dx, dy] = [q.x + q.vx * lead - p.ax, q.y + q.vy * lead - p.ay];
    const near = Math.hypot(dx, dy) < (1.9 - m.skill) * UNIT;
    return { ...turned(dx, dy, Math.min(1, Math.hypot(dx, dy) / (1.5 * UNIT))), held: near && !p.held };
  }
  if (s.part === 2) return { ...turned(s.dx - p.x, s.dy - p.y, Math.min(1, Math.hypot(s.dx - p.x, s.dy - p.y) / UNIT)), held: false };
  const bad = s.strikes.filter((k) => inStrike({ ...k, r: k.r + 0.5 * UNIT }, p.x, p.y)).sort((a, b) => a.at - b.at)[0];
  if (bad && m.roll(100) < 45 + 55 * m.skill) {
    const [w, d] = roofOf(s.n);
    const x = bad.strip ? (p.x - bad.x || 1) : p.x - bad.x;
    const y = bad.strip ? 0 : p.y - bad.y;
    // Not into the wall: out of it the other way.
    return { ...turned(Math.abs(p.x + Math.sign(x) * UNIT) > w ? -x * 0.2 : x || 1, Math.abs(p.y + Math.sign(y) * UNIT) > d ? (p.y > 0 ? -1 : 1) * Math.abs(x) * 0.4 : y), held: false };
  }
  const stone = [...s.stones].sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0];
  if (stone && m.roll(100) < 30 + 70 * m.skill) return { ...turned(stone.x - p.x, stone.y - p.y), held: false };
  return { ...turned(-p.x + (m.roll(9) - 4) * UNIT, -p.y + (m.roll(5) - 2) * UNIT, 0.5), held: false };
};

/** When to press is worked out from the arm as seen; a weak one is early or late by more. */
export const jumpPlay: Play<JumpState> = (s, seat, m) => {
  const p = s.seats[seat]!;
  if (s.part !== 1) return { x: 0, y: 0, held: s.part === 0 && m.tick % 100 < 8 };
  const speed = armSpeed(s.at) / ARM_ONE;
  let soon = Infinity;
  let kind = 0;
  s.arms.forEach((arm, k) => {
    if (!arm) return;
    const at = (s.angle / ARM_ONE + (k * 65_536) / 3) % 65_536;
    const ahead = s.way > 0 ? (p.spot - at + 65_536) % 65_536 : (at - p.spot + 65_536) % 65_536;
    if (ahead / speed < soon) [soon, kind] = [ahead / speed, arm];
  });
  // The field it sees is some way behind, and its own wobble on top.
  const late = Math.round(24 - 10 * m.skill);
  if (m.note["for"] !== Math.round((m.tick + soon) / 40)) {
    m.note["for"] = Math.round((m.tick + soon) / 40);
    m.note["err"] = ((m.roll(201) - 100) / 100) * (7 + 15 * (1 - m.skill)) * (m.roll(100) < 4 + 10 * (1 - m.skill) ? 3 : 1);
  }
  const left = soon - late + (m.note["err"] ?? 0);
  if (kind === 2) return { x: 0, y: 0, held: left < 16 && left > -8 };
  return { x: 0, y: 0, held: left < 18 && left > 8 };
};

export const floorPlay: Play<FloorState> = (s, seat, m) => {
  const p = s.seats[seat]!;
  if (s.part !== 1) return { x: 0, y: 0, held: false };
  if (p.out) {
    const prey = s.seats.filter((q) => q?.here && !q.out) as NonNullable<(typeof s.seats)[number]>[];
    if (!prey.length) return { x: 0, y: 0, held: false };
    const q = prey.reduce((a, b) => (Math.hypot(b.x - p.x, b.y - p.y) < Math.hypot(a.x - p.x, a.y - p.y) ? b : a));
    const lead = 20 * m.skill;
    const [dx, dy] = [q.x + q.vx * lead - p.x, q.y + q.vy * lead - p.y];
    return { ...stick(dx, dy, Math.min(1, Math.hypot(dx, dy) / UNIT)), held: Math.hypot(dx, dy) < 1.1 * UNIT && !p.held };
  }
  // The best stone next door: high ones, with more high ones round them.
  const near = (i: number): number[] => {
    const [x, y] = stoneSpot(s.n, i);
    return s.stones.flatMap((_, k) => (k !== i && Math.hypot(stoneSpot(s.n, k)[0] - x, stoneSpot(s.n, k)[1] - y) < 1.2 * FLOOR.across ? [k] : []));
  };
  const on = p.on < 0 ? stoneAt(s.n, p.x, p.y) : p.on;
  if (on < 0) return { ...stick(-p.x, -p.y), held: true };
  const mine = s.stones[on]!;
  const worth = (k: number): number => {
    const h = s.stones[k]!;
    if (h === 0) return -50;
    const taken = s.seats.some((q, i) => q && i !== seat && q.here && !q.out && q.on === k);
    return h * 4 - (h > mine ? 3 : 0) + (m.skill > 0.3 ? near(k).reduce((sum, j) => sum + s.stones[j]!, 0) * 0.55 * m.skill : 0) - (s.due[k] ? 6 : 0) - (taken ? 4 : 0) + (m.roll(100) / 100) * 9 * (1 - m.skill);
  };
  const last = m.note["to"] ?? -1;
  const round = near(on);
  let to = round.includes(last) && s.stones[last]! > 0 && m.roll(5) ? last : round.reduce((a, b) => (worth(b) > worth(a) ? b : a), round[0]!);
  let far = false;
  if (worth(to) < 0 || s.stones[to]! === 0) {
    // Nothing next door: over the gap.
    const over = s.stones.flatMap((h, k) => (h && Math.hypot(stoneSpot(s.n, k)[0] - p.x, stoneSpot(s.n, k)[1] - p.y) < 2.1 * FLOOR.across && k !== on ? [k] : []));
    if (over.length) [to, far] = [over.reduce((a, b) => (worth(b) > worth(a) ? b : a)), true];
  }
  m.note["to"] = to;
  const [x, y] = stoneSpot(s.n, to);
  // A good one waits for its stone to start going, so as not to waste the floor.
  const wait = m.skill > 0.5 && !p.air && p.stood < 26 * m.skill && !s.due[on] && mine > 0;
  if (wait && !far) return { x: 0, y: 0, held: false };
  return { ...stick(x - p.x, y - p.y), held: (far || s.stones[to]! > mine) && !p.held && !p.air && m.roll(100) < 60 + 40 * m.skill };
};

export const potatoPlay: Play<PotatoState> = (s, seat, m) => {
  const p = s.seats[seat]!;
  if (s.part !== 1 || p.out) return { x: 0, y: 0, held: false };
  if (m.roll(10) === 0) m.note["off"] = ((m.roll(201) - 100) / 100) * (1 - m.skill) * 1.1;
  const off = m.note["off"] ?? 0;
  const turned = (x: number, y: number, push = 1) => stick(x * Math.cos(off) - y * Math.sin(off), x * Math.sin(off) + y * Math.cos(off), push);
  const core = coreOf(s, seat);
  const others = s.seats.flatMap((q, i) => (q?.here && !q.out && i !== seat ? [{ q, i }] : []));
  if (core) {
    const can = others.filter(({ i }) => !coreOf(s, i) && !(core.from === i && s.tick - core.fromAt < 90));
    if (!can.length) return { x: 0, y: 0, held: false };
    const { q } = can.reduce((a, b) => (Math.hypot(b.q.x - p.x, b.q.y - p.y) < Math.hypot(a.q.x - p.x, a.q.y - p.y) ? b : a));
    const gap = Math.hypot(q.x - p.x, q.y - p.y);
    // A good one holds on a moment, to hand it over when it is nearly gone.
    const ready = core.held > 24 + (m.skill > 0.7 ? 20 : 0) + (1 - m.skill) * 70;
    return { ...turned(q.x + q.vx * 8 - p.x, q.y + q.vy * 8 - p.y), held: ready && gap < reachOf(core) * 0.97 && !p.held };
  }
  const [w, d] = gardenOf(s.n);
  let [ax, ay] = [-p.x / w / 2.2, -p.y / d / 2.2];
  for (const c of s.cores) {
    if (c.who < 0 || c.who === seat) continue;
    const [dx, dy] = [p.x - c.x, p.y - c.y];
    const gap = Math.hypot(dx, dy) / UNIT || 1;
    if (gap > 7.5 || m.roll(100) > 35 + 65 * m.skill) continue;
    ax += (dx / UNIT / gap) * (4 / gap);
    ay += (dy / UNIT / gap) * (4 / gap);
  }
  return { ...turned(ax, ay, Math.min(1, Math.hypot(ax, ay) * 1.6)), held: false };
};
