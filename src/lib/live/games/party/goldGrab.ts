/**
 * Gold Grab: every bar goes on the stack over your head. A tall stack is slow, and one barge knocks it over for anybody to pick
 * up. Get out through the closing doors with what you can carry; anyone still inside loses the lot (docs/live/party-games.md;
 * signed: docs/design/mockups-dec-2026/party-games, tv-round, `gold`).
 *
 * Three raids, and the last one's bars count double. Out with your bars, you may go back for more, if you dare.
 */
import { iatan2 } from "@/lib/arcade/trig";
import { along, chance, clamp, edgeApart, emptySeats, far, happened, newPad, onItsOwn, padSums, part, partySim, partyTurn, perSecond, placeWorth, seconds, shuffled, steer, UNIT, within, type PartySeat, type PartyState } from "./kit";

export const GOLD = {
  raids: 3,
  readyTicks: seconds(4),
  againReady: seconds(2.4),
  raidTicks: seconds(18),
  showTicks: seconds(2.2),
  cheerTicks: seconds(4.5),
  run: perSecond(6.8),
  grip: 170,
  /** A hundredth of the speed gone for each bar, and the most bars a stack holds. */
  slower: 6,
  most: 10,
  body: Math.round(0.6 * UNIT),
  /** Near enough to the pile to take one, and how often. */
  takeTicks: 16,
  looseTicks: 7,
  looseReach: Math.round(0.95 * UNIT),
  /** A barge: how fast, for how long, and the wait for the next. */
  barge: perSecond(14),
  bargeTicks: 13,
  againTicks: 150,
  stunTicks: 36,
  safeTicks: 130,
  /** Outside the doors. */
  porch: Math.round(3.4 * UNIT),
  wall: Math.round(0.9 * UNIT),
  looseMost: 70,
  barPoints: 3,
  bargePoints: 3,
} as const;
/** Half the vault's width and depth; the pile's reach across and its middle. */
export const vaultOf = (n: number): { w: number; d: number; px: number; py: number; gap: number } => {
  const w = Math.round((6.2 + 0.33 * Math.min(16, n)) * UNIT);
  const d = part(w, 50, 100);
  return { w, d, px: part(w, 46, 100), py: -part(d, 72, 100), gap: part(w, 44, 100) };
};
/** Half the gap between the doors now. */
export const gapNow = (s: GoldState): number => {
  const { gap } = vaultOf(s.n);
  if (s.part === 0) return gap;
  if (s.part > 1) return 0;
  // Wide open for a moment, then shut at an even pace, so everybody can judge it.
  return part(gap, clamp(GOLD.raidTicks - s.at, 0, GOLD.raidTicks - 180), GOLD.raidTicks - 180);
};
export const GOLD_EVENT = { take: 1, barge: 2, spill: 3, bank: 4, shut: 5, go: 6, end: 7, miss: 8 } as const;

export interface Raider extends PartySeat {
  x: number;
  y: number;
  vx: number;
  vy: number;
  face: number;
  bars: number;
  /** Ticks until the next bar can be taken. */
  take: number;
  dash: number;
  wait: number;
  stun: number;
  safe: number;
  /** Bars out this raid, and out in all (the last raid's twice). */
  raid: number;
  banked: number;
  barges: number;
  place: number;
  lost: number;
}
export interface GoldState extends PartyState<Raider> {
  raid: number;
  /** 0 ready, 1 the raid, 2 the doors are shut, 3 the cheer. */
  part: 0 | 1 | 2 | 3;
  at: number;
  /** Bars on the floor. */
  loose: { x: number; y: number }[];
}
const fresh = (): Raider => ({ ...newPad(), x: 0, y: 0, vx: 0, vy: 0, face: 49_152, bars: 0, take: 0, dash: 0, wait: 0, stun: 0, safe: 0, raid: 0, banked: 0, barges: 0, place: 0, lost: 0 });
export const isOut = (s: GoldState, p: Raider): boolean => p.y > vaultOf(s.n).d + GOLD.wall;
export const atPile = (s: GoldState, p: Raider): boolean => {
  const { px, py, d } = vaultOf(s.n);
  // An oval against the back wall.
  return far(part(p.x, d, px), part(p.y - py, 3, 2)) < part(d, 78, 100);
};

function lineUp(s: GoldState): void {
  const { d, gap } = vaultOf(s.n);
  // Whoever has the fewest bars stands nearest the gold.
  const here = shuffled(s, s.seats.flatMap((p, i) => (p?.here ? [i] : []))).sort((a, b) => s.seats[a]!.banked - s.seats[b]!.banked);
  const each = here.length > 6 ? Math.ceil(here.length / 2) : here.length;
  here.forEach((seat, i) => {
    const row = Math.floor(i / each);
    const inRow = Math.min(each, here.length - row * each);
    // From the middle of the row out.
    const k = i % each;
    const side = ((k + 1) >> 1) * (k % 2 ? 1 : -1) * 2 + (inRow % 2 ? 0 : 1);
    Object.assign(s.seats[seat]!, { x: part(gap, side * 88, 100 * inRow), y: d + GOLD.wall + Math.round((0.8 + row * 1.5) * UNIT), vx: 0, vy: 0, face: 49_152, bars: 0, take: 0, dash: 0, wait: 0, stun: 0, safe: 0, raid: 0, lost: 0 });
  });
  s.loose = [];
}
function spill(s: GoldState, seat: number, from: readonly [number, number]): void {
  const p = s.seats[seat]!;
  happened(s, GOLD_EVENT.spill, seat, p.x, p.y, p.bars);
  const { w, d } = vaultOf(s.n);
  for (let i = 0; i < p.bars; i++) {
    const turn = chance(s, 65_536);
    const out = part(UNIT, 60 + chance(s, 150), 100);
    const [dx, dy] = along(((turn & 255) - 128) * 256 || 256, ((turn >> 8) - 128) * 256, out);
    s.loose.push({ x: clamp(p.x + dx, UNIT / 2 - w, w - UNIT / 2), y: clamp(p.y + dy, -d + UNIT / 2, d + GOLD.wall + GOLD.porch - UNIT / 2) });
  }
  if (s.loose.length > GOLD.looseMost) s.loose.splice(0, s.loose.length - GOLD.looseMost);
  const [vx, vy] = along(p.x - from[0], p.y - from[1], perSecond(9));
  Object.assign(p, { bars: 0, stun: GOLD.stunTicks, safe: GOLD.safeTicks, vx, vy, dash: 0 });
}

function raidTick(s: GoldState, pressed: readonly boolean[]): void {
  const { w, d, py, px } = vaultOf(s.n);
  const gap = gapNow(s);
  const inset = GOLD.body;
  for (const [i, p] of s.seats.entries()) {
    if (!p?.here) continue;
    if (p.wait) p.wait--;
    if (p.safe) p.safe--;
    if (p.take) p.take--;
    if (p.stun) {
      p.stun--;
      p.vx -= part(p.vx, 1, 10);
      p.vy -= part(p.vy, 1, 10);
    } else if (p.dash) {
      if (--p.dash === 0) [p.vx, p.vy] = [part(p.vx, 1, 3), part(p.vy, 1, 3)];
    } else {
      const fast = part(GOLD.run, 100 - GOLD.slower * p.bars, 100);
      if (p.px || p.py) p.face = (iatan2(p.py, p.px) + 65_536) % 65_536;
      // On its own it takes a few and walks out.
      const home = p.bars >= 3 || isOut(s, p) ? [-p.x, d + 3 * UNIT - p.y] : [-p.x, py + UNIT - p.y];
      steer(p, fast, GOLD.grip, onItsOwn(p) ? (isOut(s, p) && p.raid ? [0, 0] : within(home[0]! >> 4, home[1]! >> 4, part(fast, 1, 2))) : undefined);
      if (pressed[i] && !p.wait && s.part === 1) {
        const [vx, vy] = p.px || p.py ? along(p.px * 256, p.py * 256, GOLD.barge) : along(p.vx || 0, p.vy || -1, GOLD.barge);
        // A tall stack is a slow barge.
        const how = 100 - 5 * p.bars;
        Object.assign(p, { vx: part(vx, how, 100), vy: part(vy, how, 100), dash: GOLD.bargeTicks, wait: GOLD.againTicks });
        happened(s, GOLD_EVENT.barge, i, p.x, p.y);
      }
    }
    const was = p.y;
    p.x = clamp(p.x + p.vx, inset - w, w - inset);
    p.y = clamp(p.y + p.vy, inset - d, d + GOLD.wall + GOLD.porch - inset);
    // The wall with the doors in it: through the gap, or not at all.
    const [near, beyond] = [d - inset, d + GOLD.wall + inset];
    if (p.y > near && p.y < beyond && Math.abs(p.x) > gap - part(inset, 1, 2)) {
      if (was <= near) p.y = near;
      else if (was >= beyond) p.y = beyond;
      else if (gap > inset) p.x = clamp(p.x, part(inset, 1, 2) - gap, gap - part(inset, 1, 2));
      else p.y = was < d + part(GOLD.wall, 1, 2) ? near : beyond;
    }
    // Not through the pile.
    const [ox, oy] = [part(p.x, d, px), p.y - py];
    const deep = far(ox, oy);
    const core = part(d, 42, 100);
    if (deep < core && p.y > py - UNIT) p.y += part(core - deep, 1, 2);
  }
  const on = s.seats.flatMap((p, i) => (p?.here ? [[p, i] as const] : []));
  for (const [p, i] of on) {
    if (!p.dash) continue;
    const hit = on.find(([q, j]) => j !== i && !q.safe && !q.stun && far(q.x - p.x, q.y - p.y) < 2 * GOLD.body + part(GOLD.body, 1, 3));
    if (!hit) continue;
    const [q, j] = hit;
    if (q.bars) p.barges++;
    spill(s, j, [p.x, p.y]);
    p.dash = 0;
    [p.vx, p.vy] = [part(p.vx, 1, 5), part(p.vy, 1, 5)];
  }
  edgeApart(on.map(([p]) => p), 2 * GOLD.body, 3);
  for (const [p, i] of on) {
    if (isOut(s, p)) {
      if (p.bars) {
        p.raid += p.bars;
        p.banked += p.bars * (s.raid + 1 === GOLD.raids ? 2 : 1);
        happened(s, GOLD_EVENT.bank, i, p.x, p.y, p.bars);
        p.bars = 0;
      }
      continue;
    }
    if (p.stun || p.dash || p.take || p.bars >= GOLD.most) continue;
    const k = s.loose.findIndex((q) => far(q.x - p.x, q.y - p.y) < GOLD.looseReach);
    if (k >= 0) {
      s.loose.splice(k, 1);
      Object.assign(p, { bars: p.bars + 1, take: GOLD.looseTicks });
      happened(s, GOLD_EVENT.take, i, p.x, p.y);
    } else if (atPile(s, p)) {
      Object.assign(p, { bars: p.bars + 1, take: GOLD.takeTicks });
      happened(s, GOLD_EVENT.take, i, p.x, p.y);
    }
  }
}

const LENGTH = GOLD.readyTicks + (GOLD.raids - 1) * GOLD.againReady + GOLD.raids * (GOLD.raidTicks + GOLD.showTicks) + GOLD.cheerTicks;
export const goldGrab = partySim<GoldState>({
  id: "goldgrab",
  rev: 1,
  runTicks: LENGTH,
  enterTicks: LENGTH - seconds(24),
  init: (seed) => ({ tick: 0, rng: seed | 0, n: 2, seats: emptySeats(), events: [], raid: 0, part: 0, at: 0, loose: [] }),
  step(prev, turn) {
    const { s, news } = partyTurn<Raider, GoldState>(prev, turn, fresh);
    s.loose = [...s.loose];
    if (s.tick === 1) lineUp(s);
    else for (const seat of [...news.fresh, ...news.back]) Object.assign(s.seats[seat]!, { x: 0, y: vaultOf(s.n).d + GOLD.wall + 2 * UNIT, vx: 0, vy: 0, bars: 0, stun: 0, dash: 0 });
    s.at++;
    if (s.part === 0) {
      if (s.at >= (s.raid ? GOLD.againReady : GOLD.readyTicks)) {
        Object.assign(s, { part: 1, at: 0 });
        happened(s, GOLD_EVENT.go, -1);
      }
      return s;
    }
    if (s.part === 1) {
      raidTick(s, news.pressed);
      const all = s.seats.flatMap((p) => (p ? [p] : []));
      if (s.at < GOLD.raidTicks) return s;
      for (const [i, p] of s.seats.entries()) {
        if (!p?.here) continue;
        [p.vx, p.vy] = [0, 0];
        if (isOut(s, p)) continue;
        p.lost = 1;
        happened(s, GOLD_EVENT.miss, i, p.x, p.y, p.bars);
      }
      for (const p of all) if (p.raid) p.place += placeWorth(1 + all.filter((q) => q.raid > p.raid).length, all.length, 20);
      Object.assign(s, { part: 2, at: 0 });
      happened(s, GOLD_EVENT.shut, -1);
      return s;
    }
    if (s.part === 2 && s.at >= GOLD.showTicks) {
      if (s.raid + 1 < GOLD.raids) {
        Object.assign(s, { raid: s.raid + 1, part: 0, at: 0 });
        lineUp(s);
      } else {
        Object.assign(s, { part: 3, at: 0 });
        happened(s, GOLD_EVENT.end, -1);
      }
    }
    return s;
  },
  isOver: (s) => s.part === 3 && s.at >= GOLD.cheerTicks,
  won: (s) => s.part === 3,
  marks: (s) => [s.raid, s.part, s.loose.length, ...s.seats.map((p) => (p ? p.banked * 100 + p.bars : -1))],
  parts(s, seat) {
    const p = s.seats[seat]!;
    return [
      { name: "Bars carried out", points: Math.min(120, p.banked * GOLD.barPoints), most: 120 },
      { name: "Places", points: p.place, most: 60 },
      { name: "Barges", points: Math.min(20, p.barges * GOLD.bargePoints), most: 20 },
    ];
  },
  sums: (s) => [
    s.tick, s.rng, s.n, s.raid, s.part, s.at, ...s.loose.flatMap((q) => [q.x, q.y]),
    ...s.seats.flatMap((p) => (p ? [...padSums(p), p.x, p.y, p.vx, p.vy, p.bars, p.take, p.dash, p.wait, p.stun, p.safe, p.raid, p.banked, p.barges, p.place, p.lost] : [-1])),
  ],
});
