/** One scripted player a party game (play.ts). Good enough to make a real match of it, never perfect. */
import { hubRadius, plateRadius, SLOPE, type BalanceState } from "../../src/lib/live/games/party/offBalance";
import { middleOf, isFloor, plateAt, RING, type RingState } from "../../src/lib/live/games/party/ringOut";
import { ARM_ONE, armSpeed, type JumpState } from "../../src/lib/live/games/party/jumpStart";
import { inStrike, roofOf, type StormState } from "../../src/lib/live/games/party/storm";
import { FLOOR, stoneAt, stoneSpot, type FloorState } from "../../src/lib/live/games/party/lastFloor";
import { coreOf, gardenOf, glows, reachOf, type PotatoState } from "../../src/lib/live/games/party/hotPotato";
import { BRINK, pulled, type BrinkState } from "../../src/lib/live/games/party/brink";
import { lightOf, STILL, type StillState } from "../../src/lib/live/games/party/deadStill";
import { DEFLECT, halfShield, rimOf, wayOf, type DeflectState } from "../../src/lib/live/games/party/deflect";
import { atPile, gapNow, GOLD, isOut, vaultOf, type GoldState } from "../../src/lib/live/games/party/goldGrab";
import { MAZE, mazeSize, SQUARE, squareOf, wallOrder, type MazeState } from "../../src/lib/live/games/party/blastMaze";
import { type UpState } from "../../src/lib/live/games/party/goingUp";
import { leader, SKY, type SkyState } from "../../src/lib/live/games/party/spitfire";
import { BLUFF_SAY, bidPad, counts, diceOut, fewest, maySide, type Bid, type BluffState } from "../../src/lib/live/games/party/bluff";
import { DECOY, FINE, postsOf, type DecoyState } from "../../src/lib/live/games/party/decoys";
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
    // The nearest; a good one, when it glows, whoever in reach has nobody by them to pass it on to.
    const lonely = ({ q, i }: (typeof can)[number]): number => Math.min(...others.flatMap((o) => (o.i === i ? [] : [Math.hypot(o.q.x - q.x, o.q.y - q.y)])), 9 * UNIT);
    const worth = (o: (typeof can)[number]): number => {
      const far = Math.hypot(o.q.x - p.x, o.q.y - p.y);
      return m.skill > 0.7 && glows(core) && far < reachOf(core) * 0.95 ? -lonely(o) : far;
    };
    const { q } = can.reduce((a, b) => (worth(b) < worth(a) ? b : a));
    const gap = Math.hypot(q.x - p.x, q.y - p.y);
    // A good one holds on until it glows; a weak one is rid of it as soon as it can be.
    m.note["nerve"] ??= m.roll(100);
    const ready = core.held > 24 && (core.lit >= core.white + Math.round(Math.max(0, m.skill - 0.5) * 80) || (m.skill < 0.35 + m.note["nerve"]! / 400 && core.held > 24 + (1 - m.skill) * 70));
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

/** Pulls for the edge, more or less, and digs in when it looks like going over. */
export const brinkPlay: Play<BrinkState> = (s, seat, m) => {
  const p = s.seats[seat]!;
  if (s.part === 0) {
    if (m.note["slide"] !== s.slide) {
      m.note["slide"] = s.slide;
      // A good one goes in hot and means to dig in; a weak one guesses.
      m.note["pull"] = m.skill > 0.5 ? 12 + m.roll(3) : 8 + m.roll(7);
      m.note["side"] = m.roll(5) - 2;
      m.note["err"] = ((m.roll(201) - 100) / 100) * (0.5 + 2.6 * (1 - m.skill));
    }
    return { x: m.note["side"]!, y: m.note["pull"]!, held: s.at < 200 };
  }
  if (s.part !== 1 || p.over || p.still || p.dug) return { x: 0, y: 0, held: false };
  const v = Math.hypot(p.vx, p.vy);
  const late = 24 - 10 * m.skill;
  const stops = (d: number) => (v * v) / (2 * d);
  const ahead = p.y + p.vy * late;
  const room = (BRINK.long - ahead) / UNIT - (m.note["err"] ?? 0);
  const held = ahead + stops(BRINK.ice) > BRINK.long && room < stops(BRINK.heels) / UNIT + 0.5;
  return { x: 0, y: 0, held };
};
void pulled;

export const goldPlay: Play<GoldState> = (s, seat, m) => {
  const p = s.seats[seat]!;
  if (s.part !== 1) return { x: 0, y: 0, held: false };
  const { d, py } = vaultOf(s.n);
  const gap = gapNow(s);
  const out = isOut(s, p);
  if (m.roll(10) === 0) m.note["off"] = ((m.roll(201) - 100) / 100) * (1 - m.skill) * 0.9;
  const off = m.note["off"] ?? 0;
  const turned = (x: number, y: number, push = 1) => stick(x * Math.cos(off) - y * Math.sin(off), x * Math.sin(off) + y * Math.cos(off), push);
  const speed = GOLD.run * (1 - (GOLD.slower / 100) * p.bars);
  const way = (x: number, y: number): [number, number] => {
    // By the middle of the gap when the wall is in between.
    const cross = (p.y > d) !== (y > d);
    return cross && Math.abs(p.x) > gap * 0.7 ? [-p.x * 2, Math.abs(p.y - d) < UNIT * 1.2 ? 0 : y - p.y] : [x - p.x, y - p.y];
  };
  const left = GOLD.raidTicks - s.at;
  const need = (d + 2 * UNIT - p.y) / speed + Math.abs(p.x) / speed * 0.5;
  // How close they cut it: a weak one misjudges it, either way.
  m.note["nerve"] ??= 20 + m.roll(40);
  const spare = 70 + (m.note["nerve"] + ((m.roll(201) - 100) / 100) * 60) * (1.2 - m.skill);
  if (out) return left > 2 * need + 260 + 40 * (1 - m.skill) * m.roll(6) ? { ...turned(...way(0, py + UNIT)), held: false } : { x: 0, y: 0, held: false };
  const go = need + spare > left || p.bars >= 5 + (m.skill > 0.8 ? 0 : m.note["nerve"]! % 6);
  // A good one sees a barge coming and steps out of its way.
  const foe = p.bars > 1 && !p.safe ? s.seats.find((q, i) => q?.here && i !== seat && !q.wait && !q.stun && Math.hypot(q.x - p.x, q.y - p.y) < 2.1 * UNIT && (q.vx * (p.x - q.x) + q.vy * (p.y - q.y)) > 0) : null;
  if (foe && m.roll(100) < 85 * (m.skill - 0.3)) return { ...turned(p.y - foe.y, go ? 1.2 * UNIT : foe.x - p.x), held: false };
  const prey = s.seats.flatMap((q, i) => (q?.here && i !== seat && !q.safe && !q.stun && q.bars > 2 && Math.hypot(q.x - p.x, q.y - p.y) < 3.2 * UNIT ? [q] : [])).sort((a, b) => b.bars - a.bars)[0];
  if (prey && p.bars < prey.bars && !p.wait && m.roll(100) < 5 + 22 * m.skill) {
    const lead = 26;
    return { ...turned(prey.x + prey.vx * lead - p.x, prey.y + prey.vy * lead - p.y), held: !p.held };
  }
  if (go) return { ...turned(...way(0, d + 2.4 * UNIT)), held: false };
  const loose = [...s.loose].sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0];
  if (loose && Math.hypot(loose.x - p.x, loose.y - p.y) < 4 * UNIT) return { ...turned(loose.x - p.x, loose.y - p.y), held: false };
  m.note["side"] ??= (m.roll(9) - 4) * 0.16;
  return atPile(s, p) ? { x: 0, y: 0, held: false } : { ...turned(m.note["side"] * d * 2 - p.x, py + 1.4 * UNIT - p.y), held: false };
};

export const stillPlay: Play<StillState> = (s, seat, m) => {
  const p = s.seats[seat]!;
  if (s.part !== 1) return { x: 0, y: 0, held: false };
  const reach = lightOf(s.n);
  if (s.keeper === seat) {
    const prey = s.seats.flatMap((q, i) => (q?.here && i !== seat && !q.back ? [q] : [])).filter((q) => q.vx > 0 || q.x > 3 * UNIT);
    if (!prey.length) return { ...stick(STILL.long * 0.4 - s.x, -s.y, 0.5), held: false };
    // Whoever is nearest the diamond and moving, if it can be reached.
    const worth = (q: (typeof prey)[number]) => q.x * (0.4 + 0.6 * m.skill) + (q.vx > 0 ? 5 * UNIT : 0) - Math.hypot(q.x - s.x, q.y - s.y) * 0.8;
    const q = prey.reduce((a, b) => (worth(b) > worth(a) ? b : a));
    const lead = 30 * m.skill;
    const [dx, dy] = [q.x + q.vx * lead - s.x, q.y - s.y];
    const wob = (1 - m.skill) * UNIT * 1.4;
    return { ...stick(dx + ((m.roll(201) - 100) / 100) * wob, dy + ((m.roll(201) - 100) / 100) * wob, Math.min(1, Math.hypot(dx, dy) / (1.6 * UNIT))), held: false };
  }
  // Stops when the light will be on them by the time they have. The better, the finer: a good one runs up to its very edge, and
  // off again the moment it goes the other way; a weak one misjudges it both ways, and is slow to see it go.
  const late = 13 + 9 * (1 - m.skill);
  const reached = (at: number): number => Math.hypot(s.x + s.vx * at - p.x - p.vx * Math.min(at, 9) * 0.6, s.y + s.vy * at - p.y);
  const from = Math.min(reached(0), reached(late / 2), reached(late));
  if (m.tick % 30 === 0) m.note["eye"] = ((m.roll(201) - 100) / 100) * 2.2 * (1 - m.skill);
  const care = reach + UNIT * (0.15 + (m.note["eye"] ?? 0) + 0.5 * (1 - m.skill));
  return { x: 0, y: 0, held: from > care || !!s.swap };
};

export const deflectPlay: Play<DeflectState> = (s, seat, m) => {
  const p = s.seats[seat]!;
  if (s.part !== 1) return { x: Math.round(Math.sin(m.tick / 40 + seat) * 12), y: 0, held: false };
  const R = rimOf(s.n) - DEFLECT.ball;
  const arc = (Math.PI * 2) / s.cuts;
  const swing = arc / 2 - (halfShield(s) / 65_536) * Math.PI * 2;
  let soon = Infinity;
  let to = 0;
  for (const b of s.balls) {
    if (b.wait) continue;
    const a = (b.turn / 65_536) * Math.PI * 2;
    const [ux, uy] = [Math.cos(a), Math.sin(a)];
    const dot = b.x * ux + b.y * uy;
    const go = -dot + Math.sqrt(Math.max(0, dot * dot - (b.x * b.x + b.y * b.y - R * R)));
    const at = Math.atan2(b.y + uy * go, b.x + ux * go);
    let off = at - (p.spot / 65_536) * Math.PI * 2;
    off = ((off + Math.PI * 5) % (Math.PI * 2)) - Math.PI;
    if (Math.abs(off) < arc / 2 + 0.05 && go / b.fast < soon) [soon, to] = [go / b.fast, off];
  }
  if (soon === Infinity) return { x: 0, y: 0, held: false };
  if (m.note["ball"] !== Math.round((m.tick + soon) / 30)) {
    m.note["ball"] = Math.round((m.tick + soon) / 30);
    m.note["err"] = ((m.roll(201) - 100) / 100) * (0.25 + 1.15 * (1 - m.skill)) + (m.roll(100) < 4 + 14 * (1 - m.skill) ? 1.2 : 0);
  }
  const aim = to + (m.note["err"]! * 2 * UNIT) / R;
  return { x: Math.max(-16, Math.min(16, Math.round((aim / swing) * 16 * wayOf(p)))), y: 0, held: false };
};

export const mazePlay: Play<MazeState> = (s, seat, m) => {
  const p = s.seats[seat]!;
  if (s.part !== 1) return { x: 0, y: 0, held: false };
  const [cols, rows] = mazeSize(s.n);
  if (p.out) {
    if (m.roll(40) === 0) m.note["way"] = m.roll(3) - 1;
    return { x: 16 * (m.note["way"] ?? 1), y: 16 * (m.note["way"] ?? 1), held: !p.held };
  }
  const [c, r] = squareOf(p);
  const at = (a: number, b: number): number => (a < 0 || b < 0 || a >= cols || b >= rows ? -1 : b * cols + a);
  const open = (a: number, b: number): boolean => at(a, b) >= 0 && s.squares[at(a, b)] === SQUARE.open && !s.bombs.some((q) => q.c === a && q.r === b);
  const inLine = (q: { c: number; r: number; reach: number }, a: number, b: number): boolean => {
    if (q.c !== a && q.r !== b) return false;
    const [dx, dy] = [Math.sign(a - q.c), Math.sign(b - q.r)];
    const long = Math.abs(a - q.c) + Math.abs(b - q.r);
    if (long > q.reach) return false;
    for (let k = 1; k < long; k++) if (s.squares[at(q.c + dx * k, q.r + dy * k)] !== SQUARE.open) return false;
    return true;
  };
  const walls = s.at > MAZE.wallsAt - 120 ? new Set(wallOrder(s.n).slice(0, s.walls + 16)) : new Set<number>();
  const hot = (a: number, b: number, bombs: { c: number; r: number; reach: number }[] = s.bombs): boolean => s.fire[at(a, b)]! > 0 || walls.has(at(a, b)) || bombs.some((q) => inLine(q, a, b));
  // Out from here, square by square.
  const search = (good: (a: number, b: number, far: number) => boolean, bombs = s.bombs): [number, number, number] | null => {
    const seen = new Set([at(c, r)]);
    let line: [number, number, number, number][] = [[c, r, 0, 0]];
    for (let far = 0; line.length && far < 11; far++) {
      const next: typeof line = [];
      for (const [a, b, fx, fy] of line) {
        if (good(a, b, far)) return [fx, fy, far];
        for (const [dx, dy] of [[1, 0], [0, 1], [-1, 0], [0, -1]] as const) {
          const i = at(a + dx, b + dy);
          if (i < 0 || seen.has(i) || !open(a + dx, b + dy) || s.fire[i]! > 0) continue;
          if (!hot(c, r, bombs) && hot(a + dx, b + dy, bombs)) continue;
          seen.add(i);
          next.push([a + dx, b + dy, far ? fx : dx, far ? fy : dy]);
        }
      }
      line = next;
    }
    return null;
  };
  const go = (to: [number, number, number] | null): { x: number; y: number; held: boolean } => (to ? { x: to[0] * 16, y: to[1] * 16, held: false } : { x: 0, y: 0, held: false });
  if (hot(c, r)) {
    // A weak one is slow to notice.
    if (m.roll(100) > 30 + 70 * m.skill) return { x: 0, y: 0, held: false };
    return go(search((a, b) => !hot(a, b)));
  }
  const mine = s.bombs.filter((b) => b.by === seat).length;
  const foe = (a: number, b: number): boolean => s.seats.some((q, i) => q?.here && !q.out && i !== seat && !q.safe && inLine({ c: a, r: b, reach: p.reach }, ...squareOf(q)) && m.skill > 0.3);
  const crate = (a: number, b: number): boolean => [[1, 0], [0, 1], [-1, 0], [0, -1]].some(([dx, dy]) => at(a + dx!, b + dy!) >= 0 && s.squares[at(a + dx!, b + dy!)]! > 1);
  if (mine < p.bombs && (foe(c, r) || (crate(c, r) && m.roll(100) < 40 + 50 * m.skill))) {
    // Only with somewhere to go.
    const would = [...s.bombs, { c, r, reach: p.reach }] as typeof s.bombs;
    const way = search((a, b, far) => far > 0 && !hot(a, b, would), would);
    if (way || m.roll(100) > 60 + 40 * m.skill) return { ...go(way), held: !p.held };
  }
  const thing = search((a, b) => s.things[at(a, b)]! > 0);
  if (thing && thing[2] < 7) return go(thing);
  return go(search((a, b, far) => far > 0 && (foe(a, b) || crate(a, b))) ?? search((_, __, far) => far >= 3));
};

export const skyPlay: Play<SkyState> = (s, seat, m) => {
  const me = s.seats[seat]!;
  const p = s.planes[me.plane];
  if (!p || s.part === 2) return { x: 0, y: 0, held: false };
  const lock = p.sees >= 0 && p.lock >= SKY.lockTicks * (0.35 + 0.5 * (1 - m.skill)) && !p.wait;
  if (p.pilot !== p.gunner && p.gunner === seat) {
    // The guns go after whoever is nearest in front.
    const near = s.planes.filter((q) => q !== p && !q.down && !q.safe).sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0];
    return { ...(near && m.skill > 0.2 ? stick(near.x - p.x, near.y - p.y) : { x: 0, y: 0 }), held: lock && !me.held && m.roll(100) < 35 + 65 * m.skill };
  }
  if (p.pilot === p.gunner && lock && m.roll(100) < 35 + 65 * m.skill) return { x: 0, y: 0, held: false };
  if (m.roll(8) === 0) m.note["off"] = ((m.roll(201) - 100) / 100) * (1 - m.skill) * 0.9;
  const first = leader(s);
  let best: (typeof s.planes)[number] | null = null;
  let worth = -Infinity;
  s.planes.forEach((q, i) => {
    if (q === p || q.down || q.safe > 40) return;
    const gap = Math.hypot(q.x - p.x, q.y - p.y) / UNIT;
    const off = Math.abs(((q.way - p.way + 98_304) % 65_536) - 32_768) / 32_768;
    const w = -gap - off * 5 + (i === first ? 3 * m.skill : 0);
    if (w > worth) [best, worth] = [q, w];
  });
  const q = best as (typeof s.planes)[number] | null;
  if (!q) return { ...stick(-p.x - p.y * 0.5, -p.y + p.x * 0.5), held: false };
  // For the place behind it, then for the plane.
  const gap = Math.hypot(q.x - p.x, q.y - p.y);
  const a = (q.way / 65_536) * Math.PI * 2;
  const lead = 18 + (gap / UNIT) * 3;
  const trail = Math.abs(((q.way - p.way + 98_304) % 65_536) - 32_768) > 14_000 ? 4.5 * UNIT * m.skill : 0;
  const [tx, ty] = [q.x + Math.cos(a) * (SKY.fly * lead * m.skill - trail), q.y + Math.sin(a) * (SKY.fly * lead * m.skill - trail)];
  const off = m.note["off"] ?? 0;
  const [dx, dy] = [tx - p.x, ty - p.y];
  return { ...stick(dx * Math.cos(off) - dy * Math.sin(off), dx * Math.sin(off) + dy * Math.cos(off)), held: false };
};

export const upPlay: Play<UpState> = (s, seat, m) => {
  const still = { x: 0, y: 0, held: false };
  if (s.part !== 2) return still;
  // Once a go: a weak one has a favourite; a good one goes where there were too many last time, since most go where it went well.
  if (m.note["go"] !== s.go) {
    m.note["go"] = s.go;
    m.note["fav"] ??= m.roll(4);
    const me = s.seats[seat]!;
    const well = s.climbs.indexOf(Math.max(...s.climbs));
    const poor = s.full.indexOf(Math.max(...s.full));
    m.note["to"] = m.roll(100) < m.skill * 80 && s.go ? poor : m.roll(100) < 55 ? m.note["fav"]! : m.roll(2) ? well : Math.max(0, me.lift);
  }
  return { ...still, pick: 1 + m.note["to"]! };
};

/** The chances of 0, 1, 2… out of `n` dice that each count with chance `p`. */
function odds(n: number, p: number): number[] {
  const out = [(1 - p) ** n];
  for (let i = 0; i < n; i++) out.push((out[i]! * (n - i) * p) / ((i + 1) * (1 - p)));
  return out;
}
/** Knows only its own dice. It reckons the rest by the odds, a good one nearly rightly, and believes a bid a little. */
export const bluffPlay: Play<BluffState> = (s, seat, m) => {
  const p = s.seats[seat]!;
  const still = { x: 0, y: 0, held: false };
  const own = m.own.map((v) => v + 1);
  const all = diceOut(s);
  const has = (face: number): number => own.filter((d) => counts(d, face)).length;
  const noise = 0.34 - 0.33 * m.skill;
  const off = (): number => ((m.roll(2_001) - 1_000) / 1_000) * noise;
  // A beginner forgets how much the bolts add to everybody else's dice.
  const like = 1 / 3 - 0.11 * (1 - m.skill);
  // A good player listens: whoever has bid on a number probably has some, and has fewer of the others.
  if (s.bid && (m.note["heard"] !== s.hand * 1_000 + s.bid[0] * 10 + s.bid[1])) Object.assign(m.note, { heard: s.hand * 1_000 + s.bid[0] * 10 + s.bid[1], [`said${s.bidder}`]: s.hand * 10 + s.bid[1] });
  /** The chance that there are `count` of a face: its own, and the rest by the odds. */
  const least = (face: number, count: number): number => {
    let rest = [1];
    s.seats.forEach((q, i) => {
      if (!q?.cup || i === seat) return;
      const said = m.note[`said${i}`] ?? -1;
      const theirs = odds(q.cup, Math.min(0.85, like + (Math.floor(said / 10) === s.hand ? m.skill * (said % 10 === face ? 0.9 / (q.cup + 1) : -0.06) : 0)));
      const both = Array<number>(rest.length + q.cup).fill(0);
      rest.forEach((x, j) => theirs.forEach((y, k) => (both[j + k]! += x * y)));
      rest = both;
    });
    return rest.slice(Math.max(0, count - has(face))).reduce((x, y) => x + y, 0);
  };
  if (s.part === 3 && maySide(s, seat)) {
    if (m.note["sided"] !== s.hand) Object.assign(m.note, { sided: s.hand, side: least(s.bid![1], s.bid![0]) + off() > 0.5 ? BLUFF_SAY.holds : BLUFF_SAY.liar, sideAt: m.tick + 25 + m.roll(110) });
    const t = m.tick - m.note["sideAt"]!;
    return { ...still, pick: m.note["side"]!, held: t > 0 && t < 20 };
  }
  if (s.part !== 2 || s.spot !== seat || !p.cup || !own.length) return still;
  const key = s.hand * 1_000 + (s.bid ? s.bid[0] * 10 + s.bid[1] : 0);
  if (m.note["turn"] !== key) Object.assign(m.note, { turn: key, at: m.tick + 70 + m.roll(170), pick: 0 });
  const t = m.tick - m.note["at"]!;
  if (t < 0) return still;
  if (!m.note["pick"]) {
    const faces = [2, 3, 4, 5, 6];
    let best: Bid = [1, 2];
    if (!s.bid) {
      // Opens on its best face, or now and then on one it hasn't got, about as high as is safe.
      const like = faces.map((f) => has(f) + m.roll(300) / 1_000);
      const face = m.roll(100) < 14 * m.skill ? 2 + m.roll(5) : faces[like.indexOf(Math.max(...like))]!;
      let n = 1;
      while (n < all && least(face, n + 1) + off() / 2 > 0.6 + m.roll(20) / 100) n++;
      best = [n, face];
      m.note["pick"] = BLUFF_SAY.bid;
    } else {
      const lie = 1 - least(s.bid[1], s.bid[0]) + off();
      let worth = -1;
      for (const face of faces)
        for (let c = fewest(s.bid, face), k = 0; c <= all && k < 2; c++, k++) {
          const w = (least(face, c) + off()) * 0.7 + 0.12;
          if (w > worth) [worth, best] = [w, [c, face]];
        }
      m.note["pick"] = s.last || lie > worth ? BLUFF_SAY.lie : BLUFF_SAY.bid;
    }
    const pad = bidPad(...best);
    Object.assign(m.note, { px: pad.x, py: pad.y });
  }
  return { x: m.note["px"]!, y: m.note["py"]!, pick: m.note["pick"]!, held: t % 50 > 6 && t % 50 < 26 };
};

/**
 * Isn't told which figure it is, as nobody is. It holds its stick one way, watches the TV for who turns that way, and only then makes
 * for its lamps, a good one for those that are dark and have company; it watches the lamps that glow for who was by them. A weak one sees less, and presses on a whim.
 */
export const decoyPlay: Play<DecoyState> = (s, seat, m) => {
  const p = s.seats[seat]!;
  const tv = m.tv as DecoyState | null;
  const n = m.note;
  const still = { x: 0, y: 0, held: false };
  if (s.part >= 2 || p.out) {
    for (const k of Object.keys(n)) delete n[k];
    return still;
  }
  if ((n["till"] ?? 0) <= m.tick) Object.assign(n, { way: m.roll(65_536), held: m.tick, till: m.tick + 70 + m.roll(50) });
  const push = (way: number): { x: number; y: number } => ({ x: Math.round(Math.cos((way / 65_536) * Math.PI * 2) * 16), y: Math.round(Math.sin((way / 65_536) * Math.PI * 2) * 16) });
  if (!tv?.x.length) return { ...push(n["way"]!), held: false };
  const count = tv.x.length;
  const turn = (a: number, b: number): number => Math.abs(((((b - a + 32_768) % 65_536) + 65_536) % 65_536) - 32_768);
  // Who is going the way the stick has been held for a while?
  const posts = postsOf(tv.n);
  const gap = 9_000 - 5_000 * m.skill;
  if (m.tick - n["held"]! > 46 + 16 * (1 - m.skill) && m.tick - (n["saw"] ?? 0) >= 8) {
    n["saw"] = m.tick;
    for (let i = 0; i < count; i++) {
      // Nobody watches everybody at once.
      if (m.roll(1_000) > 350 + 620 * m.skill) continue;
      n[`e${i}`] = Math.max(-4, Math.min(9, (n[`e${i}`] ?? 0) + (turn(tv.a[i]!, n["way"]!) < gap ? 1 : -2)));
    }
  }
  // Who was by a lamp as it lit up?
  tv.lit.forEach((t, k) => {
    if (t <= (n[`l${k}`] ?? 0)) return void (n[`l${k}`] = t);
    n[`l${k}`] = t;
    // A weak one was looking elsewhere.
    if (m.roll(1_000) > 250 + 750 * m.skill) return;
    const by = tv.x.flatMap((x, i) => (Math.hypot(x - posts[k]![0], tv.y[i]! - posts[k]![1]) < DECOY.touch * 1.15 ? [i] : []));
    for (const i of by) n[`u${i}`] = (n[`u${i}`] ?? 0) + 1 / by.length;
  });
  const order = Array.from({ length: count }, (_, i) => i).sort((a, b) => (n[`e${b}`] ?? 0) - (n[`e${a}`] ?? 0));
  const [me, other] = [order[0]!, order[1]!];
  const sure = (n[`e${me}`] ?? 0) >= 4 && (n[`e${me}`] ?? 0) - (n[`e${other}`] ?? 0) >= 2;
  if (!sure) {
    // Another way, so that those who only happened to go the same one drop out.
    if (m.tick - n["held"]! > 100) Object.assign(n, { way: (n["way"]! + 16_384 + m.roll(32_768)) % 65_536, held: m.tick, till: m.tick + 130 });
    const whim = s.part === 1 && !p.ready && m.skill < 0.3 && m.roll(160) === 0;
    return { ...push(n["way"]!), held: whim };
  }
  const [x, y] = [tv.x[me]!, tv.y[me]!];
  const want = posts.flatMap(([px, py], k) => ((p.lamps >> k) & 1 ? [] : [[px, py, Math.hypot(px - x, py - y) + m.skill * (2 * Math.max(0, tv.lit[k]! * DECOY.march - Math.hypot(px - x, py - y)) - 500 * Math.min(3, tv.x.filter((ox, i) => i !== me && Math.hypot(ox - px, tv.y[i]! - py) < DECOY.touch * 1.15).length))] as const])).sort((a, b) => a[2] - b[2])[0];
  if (want && m.tick - n["held"]! > 62) {
    // Steers round whatever lamp stands between, and a good one not too straight.
    const way = Math.round((Math.atan2(want[1] - y, want[0] - x) / (Math.PI * 2)) * 65_536) + (m.roll(2) ? 1 : -1) * Math.round(m.skill * 1_500) + (Math.hypot(want[0] - x, want[1] - y) < FINE * 2.2 ? 0 : m.roll(3_000) - 1_500);
    Object.assign(n, { way: ((way % 65_536) + 65_536) % 65_536, held: m.tick, till: m.tick + 200 });
  }
  let held = false;
  if (s.part === 1 && !p.ready) {
    const near = tv.x.flatMap((ox, i) => {
      const d = Math.hypot(ox - x, tv.y[i]! - y);
      const at = Math.round((Math.atan2(tv.y[i]! - y, ox - x) / (Math.PI * 2)) * 65_536);
      return i !== me && d < DECOY.reach * 0.95 && turn(tv.a[me]!, at) < DECOY.wide * 0.9 ? [[i, d] as const] : [];
    }).sort((a, b) => a[1] - b[1])[0];
    const doubt = near ? (n[`u${near[0]}`] ?? 0) : 0;
    held = !!near && (doubt > 0.42 + m.skill * (16 - tv.n) * 0.022 || (m.skill < 0.4 && m.roll(140) === 0));
  }
  return { ...push(n["way"]!), held };
};
