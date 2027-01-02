/**
 * Off Balance: one plate on one pole, everybody's weight, and a steel ball. Run uphill. The plate tips toward wherever people
 * stand, a stomp is double the weight for a moment, and whoever falls comes back riding a one-tonne block over the plate and
 * chooses where it lands. Two goes (docs/live/party-games.md; signed: docs/design/mockups-dec-2026/party-games, round 2 and 3).
 *
 * Nobody can touch anybody: the plate does it all, and it is heavy, so what can hurt a player takes about a second to arrive.
 */
import { icos, isin, TRIG_ONE } from "@/lib/arcade/trig";
import { along, chance, emptySeats, far, happened, newPad, onItsOwn, padSums, part, partySim, partyTurn, perSecond, placeWorth, seconds, shuffled, UNIT, wanted, within, type PartySeat, type PartyState } from "./kit";

/** A slope of 1 (one up for one along). */
export const SLOPE = 1 << 20;
export const BALANCE = {
  goes: 2,
  /** Finding yourself before each go, the go, and the cheer after it. */
  readyTicks: seconds(4),
  goTicks: seconds(50),
  cheerTicks: seconds(4),
  run: perSecond(5.4),
  /** How hard a foot holds, 1,024ths of the speed wanted a tick: dry at the start of a go, wet by its end. */
  grip: [104, 46] as const,
  gravity: 364,
  /** How far the plate answers to weight, per cent, and for each player. */
  gain: [215, 27] as const,
  /** The steepest it goes, at the start and by the end. */
  steep: [Math.round(0.42 * SLOPE), Math.round(1.02 * SLOPE)] as const,
  /** A stomp: the hop, how long the weight lasts, and the wait for the next. Weights in tenths. */
  hopTicks: 12,
  stompTicks: 34,
  againTicks: 105,
  weight: 10,
  stomp: 30,
  ball: 15,
  block: 45,
  ballRadius: Math.round(1.05 * UNIT),
  body: Math.round(0.42 * UNIT),
  /** The hub is a great dome, this much of the plate's radius per cent: nobody can stand on it, so nobody sits the game out in the middle. */
  hub: 31,
  /** Two figures standing together edge apart. Nobody is ever knocked by another. */
  apart: Math.round(1.5 * UNIT),
  /** When each ball drops, ticks into a go: another and another, so a go always thins out. */
  balls: [4, 15, 24, 31, 37, 42].map(seconds),
  /** A block: how fast it is swung, its fall, its rest on the plate, and the wait for the next. */
  swing: perSecond(6.5),
  fallTicks: 40,
  restTicks: 140,
  reloadTicks: 80,
  blockReach: Math.round(1.05 * UNIT),
  /** A player who was hit can't run for this long. */
  stunTicks: 34,
  /** Whose weight did it: a stomp or a block this recent, on the side they went off. */
  blameTicks: 130,
} as const;

/** The plate's radius for so many players. */
export const plateRadius = (n: number): number => Math.round((5.6 + 0.36 * Math.min(16, n)) * UNIT);
export const ballsAtOnce = (n: number): number => (n > 8 ? 2 : 1);
export const hubRadius = (n: number): number => part(plateRadius(n), BALANCE.hub, 100);

/** What `events` names here. */
export const BALANCE_EVENT = { stomp: 1, fell: 2, ball: 3, block: 4, hit: 5, go: 6, over: 7, blame: 8 } as const;

export interface Balancer extends PartySeat {
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** 0 on the plate; 1 off it, on a block. */
  out: number;
  /** When the last stomp landed or the last block came down, and where (kept for the blame); -9999 for never. */
  beat: number;
  bx: number;
  by: number;
  /** Ticks until the next stomp may be made, and of the hop left. */
  wait: number;
  hop: number;
  stun: number;
  /** A block's fall left, then its rest; 0 and 0 while it hangs. */
  fall: number;
  rest: number;
  /** When they went off in this go, ticks into it; 0 while they are on. */
  off: number;
  /** Seconds stayed on, points for places, and players tipped off, over the goes. */
  time: number;
  place: number;
  tips: number;
}
export interface BalanceState extends PartyState<Balancer> {
  go: number;
  /** Ticks into this part of the go: getting ready, on, or the cheer. */
  part: 0 | 1 | 2;
  at: number;
  /** The plate's slope: toward +x and +y it goes down by these. And how fast it is turning. */
  sx: number;
  sy: number;
  ux: number;
  uy: number;
  balls: { x: number; y: number; vx: number; vy: number }[];
}

const NEVER = -9_999;
const fresh = (): Balancer => ({ ...newPad(), x: 0, y: 0, vx: 0, vy: 0, out: 1, beat: NEVER, bx: 0, by: 0, wait: 0, hop: 0, stun: 0, fall: 0, rest: 0, off: 0, time: 0, place: 0, tips: 0 });
const score = (p: Balancer): number => Math.min(100, p.time) + p.place + Math.min(40, p.tips * 10);
/** From `a` at a go's start to `b` at its end. */
const wear = ([a, b]: readonly [number, number], at: number): number => a + part(b - a, Math.min(at, BALANCE.goTicks), BALANCE.goTicks);

/** Everybody on the plate for a new go, in rings round the hub: whoever is last so far starts nearest the middle, the safest place. */
function setOut(s: BalanceState): void {
  const seats = s.seats.flatMap((p, i) => (p?.here ? [i] : []));
  const order = shuffled(s, seats).sort((a, b) => score(s.seats[a]!) - score(s.seats[b]!));
  const turn = chance(s, 65_536);
  const inner = order.length > 9 ? Math.floor(order.length / 3) : 0;
  const R = plateRadius(s.n);
  order.forEach((seat, i) => {
    const [ring, k, of] = i < inner ? [45, i, inner] : [order.length > 9 ? 70 : 54, i - inner, order.length - inner];
    // Nobody is set further out than their turn in the order says; the spread is even, so the plate starts level.
    const angle = (turn + Math.floor((65_536 * k) / of)) & 65_535;
    const out = part(R, ring + (inner ? 0 : Math.floor((10 * i) / order.length)), 100);
    Object.assign(s.seats[seat]!, { x: part(icos(angle), out, TRIG_ONE), y: part(isin(angle), out, TRIG_ONE), vx: 0, vy: 0, out: 0, beat: NEVER, wait: 0, hop: 0, stun: 0, fall: 0, rest: 0, off: 0 });
  });
  Object.assign(s, { sx: 0, sy: 0, ux: 0, uy: 0, balls: [] });
}

function fell(s: BalanceState, seat: number, R: number): void {
  const p = s.seats[seat]!;
  happened(s, BALANCE_EVENT.fell, seat, p.x, p.y);
  Object.assign(p, { out: 1, off: Math.max(1, s.at), fall: 0, rest: 0, stun: 0, hop: 0, wait: BALANCE.reloadTicks });
  p.time += Math.floor(s.at / 60);
  // Whoever just put weight on that side did it.
  s.seats.forEach((q, i) => {
    if (!q || i === seat || s.tick - q.beat > BALANCE.blameTicks) return;
    const toward = q.bx * p.x + q.by * p.y;
    if (toward * 100 < 22 * R * far(p.x, p.y)) return;
    q.tips++;
    happened(s, BALANCE_EVENT.blame, i, p.x, p.y, seat);
  });
  [p.x, p.y] = along(p.x, p.y, part(R, 66, 100));
  Object.assign(p, { vx: 0, vy: 0, beat: NEVER });
}

const weightOf = (p: Balancer, tick: number): number => (tick - p.beat < BALANCE.stompTicks ? BALANCE.stomp : p.hop > 0 ? 0 : BALANCE.weight);

function playOn(s: BalanceState, pressed: readonly boolean[]): void {
  const R = plateRadius(s.n);
  const hub = hubRadius(s.n);
  const wet = wear(BALANCE.grip, s.at);
  const steep = wear(BALANCE.steep, s.at);
  const on = s.seats.flatMap((p, i) => (p && p.here && !p.out ? [i] : []));

  // The plate: everything's weight, where it is.
  let [wx, wy, all] = [0, 0, 0];
  const press = (x: number, y: number, w: number): void => {
    wx += x * w;
    wy += y * w;
    all += w;
  };
  for (const i of on) press(s.seats[i]!.x, s.seats[i]!.y, weightOf(s.seats[i]!, s.tick));
  for (const p of s.seats) if (p?.out && p.rest > 0) press(p.x, p.y, BALANCE.block);
  for (const b of s.balls) press(b.x, b.y, BALANCE.ball);
  const gain = BALANCE.gain[0] + BALANCE.gain[1] * s.n;
  // As if something stood still at the hub too, so the last two aren't on a knife edge.
  const even = (all + 18) * R;
  let [tx, ty] = [part(wx, part(SLOPE, gain, 100), even), part(wy, part(SLOPE, gain, 100), even)];
  [tx, ty] = within(tx, ty, steep);
  s.ux += part(tx - s.sx, 1, 620) - part(s.ux, 1, 22);
  s.uy += part(ty - s.sy, 1, 620) - part(s.uy, 1, 22);
  [s.sx, s.sy] = within(s.sx + s.ux, s.sy + s.uy, steep);

  // The balls roll to the low side and stay there.
  if (BALANCE.balls.includes(s.at)) {
    // Off the dome, two at once onto a big plate.
    const first = chance(s, 65_536);
    for (let i = 0; i < ballsAtOnce(s.n); i++) {
      const angle = (first + i * 32_768) & 65_535;
      const ball = { x: part(icos(angle), hub, TRIG_ONE), y: part(isin(angle), hub, TRIG_ONE), vx: 0, vy: 0 };
      s.balls = [...s.balls, ball];
      happened(s, BALANCE_EVENT.ball, -1, ball.x, ball.y);
    }
  }
  s.balls = s.balls.map((b) => {
    let vx = b.vx + part(s.sx, 250, SLOPE) - part(b.vx, 1, 260);
    let vy = b.vy + part(s.sy, 250, SLOPE) - part(b.vy, 1, 260);
    let [x, y] = [b.x + vx, b.y + vy];
    const rim = R - part(BALANCE.ballRadius, 8, 10);
    const out = far(x, y);
    if (out > rim) {
      // The rim stops it: what was going outward comes back at under half.
      const going = part(vx, x, out) + part(vy, y, out);
      if (going > 0) {
        vx -= part(x, part(going, 14, 10), out);
        vy -= part(y, part(going, 14, 10), out);
      }
      [x, y] = along(x, y, rim);
    }
    return { x, y, vx, vy };
  });
  for (let i = 0; i < s.balls.length; i++)
    for (let j = i + 1; j < s.balls.length; j++) {
      const [a, b] = [s.balls[i]!, s.balls[j]!];
      const [dx, dy] = [b.x - a.x, b.y - a.y];
      const gap = far(dx, dy);
      const over = 2 * BALANCE.ballRadius - gap;
      if (over <= 0) continue;
      const [nx, ny] = gap ? [part(dx, over, 2 * gap), part(dy, over, 2 * gap)] : [BALANCE.ballRadius, 0];
      const closing = gap ? part(a.vx - b.vx, dx, gap) + part(a.vy - b.vy, dy, gap) : 0;
      const [ix, iy] = closing > 0 ? [part(dx, closing, gap), part(dy, closing, gap)] : [0, 0];
      s.balls[i] = { x: a.x - nx, y: a.y - ny, vx: a.vx - ix, vy: a.vy - iy };
      s.balls[j] = { x: b.x + nx, y: b.y + ny, vx: b.vx + ix, vy: b.vy + iy };
    }

  // Where everybody stood before anyone moves, so no seat has an edge.
  const stood = on.map((i) => [s.seats[i]!.x, s.seats[i]!.y] as const);
  on.forEach((i, k) => {
    const p = s.seats[i]!;
    for (const [n, [x, y]] of stood.entries()) {
      if (n === k) continue;
      const [dx, dy] = [stood[k]![0] - x, stood[k]![1] - y];
      const gap = far(dx, dy);
      if (gap >= BALANCE.apart) continue;
      const [ox, oy] = gap ? along(dx, dy, part(BALANCE.apart - gap, 1, 9)) : [k < n ? 900 : -900, 0];
      p.x += ox;
      p.y += oy;
    }
    if (p.wait) p.wait--;
    if (p.stun) p.stun--;
    if (p.hop && --p.hop === 0) {
      Object.assign(p, { beat: s.tick, bx: p.x, by: p.y });
      happened(s, BALANCE_EVENT.stomp, i, p.x, p.y);
    }
    if (pressed[i] && !p.wait && !p.stun) Object.assign(p, { hop: BALANCE.hopTicks, wait: BALANCE.againTicks });
    // On its own it walks for the high side and the middle, no faster than it must.
    const [gx, gy] = onItsOwn(p) ? within(-p.x - part(s.sx, 9 * UNIT, SLOPE), -p.y - part(s.sy, 9 * UNIT, SLOPE), part(BALANCE.run, 4, 10)) : wanted(p, BALANCE.run);
    const hold = p.stun ? 14 : wet;
    p.vx += part(gx - p.vx, p.stun ? 0 : hold, 1024) - (p.stun ? part(p.vx, hold, 1024) : 0) + part(s.sx, BALANCE.gravity, SLOPE);
    p.vy += part(gy - p.vy, p.stun ? 0 : hold, 1024) - (p.stun ? part(p.vy, hold, 1024) : 0) + part(s.sy, BALANCE.gravity, SLOPE);
    p.x += p.vx;
    p.y += p.vy;
    const mid = far(p.x, p.y);
    if (mid < hub) {
      const [ox, oy] = along(p.x, p.y, part(hub - mid, 1, 4));
      p.x += ox;
      p.y += oy;
    }
    for (const b of s.balls) {
      const [dx, dy] = [p.x - b.x, p.y - b.y];
      const gap = far(dx, dy);
      const reach = BALANCE.ballRadius + BALANCE.body;
      if (gap >= reach) continue;
      const closing = gap ? part(b.vx - p.vx, dx, gap) + part(b.vy - p.vy, dy, gap) : 0;
      const [ox, oy] = along(dx, dy, reach);
      [p.x, p.y] = [b.x + ox, b.y + oy];
      if (closing > perSecond(1.5) && !p.stun) {
        const [kx, ky] = along(dx, dy, Math.min(perSecond(8.5), closing + perSecond(3.2)));
        Object.assign(p, { vx: part(b.vx, 6, 10) + kx, vy: part(b.vy, 6, 10) + ky, stun: BALANCE.stunTicks, hop: 0 });
        happened(s, BALANCE_EVENT.hit, i, p.x, p.y, 1);
      } else if (closing > 0) {
        p.vx += part(dx, closing, gap);
        p.vy += part(dy, closing, gap);
      }
    }
  });

  // The blocks. They stand where they land, and go back up.
  const hung = s.seats.flatMap((p, i) => (p?.here && p.out && !p.fall && !p.rest ? [[i, [p.x, p.y]] as const] : []));
  s.seats.forEach((p, i) => {
    if (!p?.here || !p.out) return;
    if (p.rest > 0) {
      if (--p.rest === 0) p.wait = BALANCE.reloadTicks;
      return;
    }
    if (p.fall > 0) {
      if (--p.fall > 0) return;
      Object.assign(p, { rest: BALANCE.restTicks, beat: s.tick, bx: p.x, by: p.y });
      happened(s, BALANCE_EVENT.block, i, p.x, p.y);
      for (const j of on) {
        const q = s.seats[j]!;
        const [dx, dy] = [q.x - p.x, q.y - p.y];
        if (far(dx, dy) >= BALANCE.blockReach + BALANCE.body) continue;
        const [kx, ky] = along(dx, dy, perSecond(6));
        Object.assign(q, { vx: kx, vy: ky, stun: BALANCE.stunTicks, hop: 0 });
        happened(s, BALANCE_EVENT.hit, j, q.x, q.y, 2);
      }
      return;
    }
    const [gx, gy] = onItsOwn(p) ? [0, 0] : wanted(p, BALANCE.swing);
    // Two hanging blocks shoulder each other aside.
    for (const [j, [x, y]] of hung) {
      if (j === i) continue;
      const [dx, dy] = [p.x - x, p.y - y];
      const gap = far(dx, dy);
      const wide = 2 * BALANCE.blockReach;
      if (gap >= wide) continue;
      const [ox, oy] = gap ? along(dx, dy, part(wide - gap, 1, 14)) : [i < j ? 900 : -900, 0];
      p.x += ox;
      p.y += oy;
    }
    p.vx += part(gx - p.vx, 150, 1024);
    p.vy += part(gy - p.vy, 150, 1024);
    [p.x, p.y] = within(p.x + p.vx, p.y + p.vy, R - BALANCE.blockReach);
    if (p.wait) p.wait--;
    else if (pressed[i]) Object.assign(p, { fall: BALANCE.fallTicks, vx: 0, vy: 0 });
  });

  for (const i of on) if (far(s.seats[i]!.x, s.seats[i]!.y) > R) fell(s, i, R);
}

/** A go is settled: whoever is still on has lasted it all, and everybody has a place by when they went. */
function endGo(s: BalanceState): void {
  const all = s.seats.flatMap((p) => (p && (p.off || !p.out) ? [p] : []));
  const whole = BALANCE.goTicks + 1;
  for (const p of all) if (!p.off) p.time += BALANCE.goTicks / 60;
  const until = all.map((p) => p.off || whole);
  all.forEach((p, i) => (p.place += placeWorth(1 + until.filter((u) => u > until[i]!).length, all.length, 30)));
  happened(s, BALANCE_EVENT.over, -1, 0, 0, s.go);
}

const LENGTH = BALANCE.goes * (BALANCE.readyTicks + BALANCE.goTicks + BALANCE.cheerTicks);
export const offBalance = partySim<BalanceState>({
  id: "offbalance",
  rev: 1,
  runTicks: LENGTH,
  enterTicks: BALANCE.readyTicks + BALANCE.goTicks,
  init: (seed) => ({ tick: 0, rng: seed | 0, n: 2, seats: emptySeats(), events: [], go: 0, part: 0, at: 0, sx: 0, sy: 0, ux: 0, uy: 0, balls: [] }),
  step(prev, turn) {
    const { s, news } = partyTurn<Balancer, BalanceState>(prev, turn, fresh);
    for (const seat of news.gone) {
      // Gone from the plate without a splash: it is nobody's doing.
      const p = s.seats[seat]!;
      if (!p.out) Object.assign(p, { off: Math.max(1, s.at), time: p.time + (s.part === 1 ? Math.floor(s.at / 60) : 0), out: 1, fall: 0, rest: 0, wait: 0 });
    }
    if (s.tick === 1) setOut(s);
    s.at++;
    const on = (): number => s.seats.filter((p) => p?.here && !p.out).length;
    if (s.part === 0) {
      // Nobody can fall yet: a press is a hop, so a player can find themselves.
      for (const p of s.seats) if (p?.hop) p.hop--;
      news.pressed.forEach((down, i) => down && s.seats[i]?.here && !s.seats[i]!.out && (s.seats[i]!.hop ||= BALANCE.hopTicks));
      if (s.at >= BALANCE.readyTicks) {
        for (const p of s.seats) if (p) p.hop = 0;
        Object.assign(s, { part: 1, at: 0 });
        happened(s, BALANCE_EVENT.go, -1);
      }
    } else if (s.part === 1) {
      playOn(s, news.pressed);
      if (on() <= 1 || s.at >= BALANCE.goTicks) {
        endGo(s);
        Object.assign(s, { part: 2, at: 0 });
      }
    } else {
      s.sx -= part(s.sx, 1, 12);
      s.sy -= part(s.sy, 1, 12);
      if (s.at >= BALANCE.cheerTicks && s.go + 1 < BALANCE.goes) {
        Object.assign(s, { part: 0, at: 0, go: s.go + 1 });
        setOut(s);
      }
    }
    return s;
  },
  isOver: (s) => s.tick >= LENGTH || (s.go + 1 >= BALANCE.goes && s.part === 2 && s.at >= BALANCE.cheerTicks),
  won: (s) => s.go + 1 >= BALANCE.goes && s.part === 2,
  marks: (s) => [s.go, s.part, ...s.seats.map((p) => (p ? p.off : -1))],
  parts(s, seat) {
    const p = s.seats[seat]!;
    return [
      { name: "Staying on", points: Math.min(100, p.time), most: 100 },
      { name: "Places", points: p.place, most: 60 },
      { name: "Tipped off", points: Math.min(40, p.tips * 10), most: 40 },
    ];
  },
  sums: (s) => [
    s.tick, s.rng, s.n, s.go, s.part, s.at, s.sx, s.sy, s.ux, s.uy, ...s.balls.flatMap((b) => [b.x, b.y, b.vx, b.vy]),
    ...s.seats.flatMap((p) => (p ? [...padSums(p), p.x, p.y, p.vx, p.vy, p.out, p.beat, p.bx, p.by, p.wait, p.hop, p.stun, p.fall, p.rest, p.off, p.time, p.place, p.tips] : [-1])),
  ],
});
