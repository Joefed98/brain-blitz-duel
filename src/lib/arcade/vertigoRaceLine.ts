/**
 * Vertigo's reference racer (vertigoRev 2, 22 Dec 2026; docs/arcade-standard/vertigo.md): the direct routes, every boost
 * strip ridden and every boost spent as soon as it is safe, each hop in the middle of its take-off window. It proves the
 * dealt courses (scripts/vertigo-race-deal.ts, vertigo-race-check) and draws the intro's still; no round reads it.
 */
import type { ArcadeInputEvent } from "./engine";
import {
  VG_AIR, VG_BOOST_TICKS, VG_FALL, VG_GAP, VG_INPUT, VG_MOVER, VG_RUN, VG_RUN_TICKS, VG_STEER_MAX, VG_TILES, VERTIGO_REV_RACE, vgCanBoost, vgColCentre,
  vgDealOf, vgInit, vgRouteOf, vgRowAt, vgSpeedAt, vgStep, type VgCourse, type VgLevel, type VgPiece, type VgState,
} from "./vertigo";

export interface VgRacePlan {
  /** Take the wide route at a split (default: the direct one). */
  wide?: (split: number) => boolean;
  /** Spend boosts (default yes). A plan without them takes the wide route wherever the other is a high bridge. */
  boost?: boolean;
  /** Stop after this many ticks. */
  until?: number;
  /** A real hand on the steering (scripts/vertigo-drag-deal.ts): what it sends on a tick the line asks `want` of it. */
  hand?: (tick: number, want: number) => number;
  /** With a hand: its fastest steer a tick; how many ticks sooner than the reference it starts for the next piece, and for
   *  the next row of tiles; how near this deck's edge it goes on the way (% of its half width). */
  pace?: number;
  early?: number;
  rows?: number;
  room?: number;
}

/** The piece after `i` on the plan's way, and the shift from one's frame to the other's. */
function ahead(c: VgCourse, i: number, plan: VgRacePlan): { i: number; shift: number } | null {
  const p = c.pieces[i]!;
  if (!p.nx) return null;
  let to = p.nx[0]!;
  if (p.nx.length > 1) {
    const r = (j: number) => c.routes![c.pieces[j]!.route! - 1]!;
    const wide = takesWide(c, r(p.nx[0]!).split, plan);
    to = p.nx.find((j) => (r(j).kind === "wide") === wide)!;
  }
  const at = (j: number) => (c.pieces[j]!.route ? c.routes![c.pieces[j]!.route! - 1]!.c : 0);
  return { i: to, shift: at(to) - at(i) };
}

function takesWide(c: VgCourse, split: number, plan: VgRacePlan): boolean {
  if (plan.wide?.(split)) return true;
  return plan.boost === false && c.routes!.some((r) => r.split === split && r.kind === "high");
}

function pieceLine(c: VgCourse, p: VgPiece, s: number, early = 0): number {
  if (p.kind === VG_GAP || p.kind === VG_MOVER) return 0;
  if (p.kind === VG_TILES) return vgColCentre(p, p.safe[vgRowAt(p, s + (4 + early) * c.rules.v)]!);
  if (p.strip) return Math.trunc((p.strip * p.hw * 80) / 100);
  if (p.turn) return Math.trunc((p.turn * p.hw * 30) / 100);
  return 0;
}

function line(c: VgCourse, s: VgState, plan: VgRacePlan): number {
  const p = c.pieces[s.pi]!;
  const at = s.s + 2 * c.rules.v;
  const nx = ahead(c, s.pi, plan);
  const early = plan.early ?? 0;
  const here = pieceLine(c, p, at, plan.rows);
  if (!nx) return here;
  const q = c.pieces[nx.i]!;
  // On an apron before a split: its route's middle at once.
  if (p.nx!.length > 1) return nx.shift + (q.kind === VG_TILES ? pieceLine(c, q, q.s1) : 0);
  const lead = q.s1 - at;
  if (q.kind === VG_GAP || q.kind === VG_MOVER) return p.kind !== VG_TILES && lead < (14 + early) * c.rules.v ? 0 : here;
  if (s.air > 0 && (p.kind === VG_GAP || p.kind === VG_MOVER)) return pieceLine(c, q, q.s1) + nx.shift;
  if (lead >= ((p.kind === VG_TILES ? 3 : 14) + early) * c.rules.v) return here;
  // Toward the next piece's line, still on this one's deck.
  const room = Math.trunc((p.hw * (plan.room ?? 85)) / 100);
  const mid = p.cx ?? 0;
  return Math.max(mid - room, Math.min(mid + room, pieceLine(c, q, q.s1) + nx.shift));
}

function steer(c: VgCourse, s: VgState, plan: VgRacePlan, now = false): ArcadeInputEvent | null {
  const want = line(c, s, plan) - s.tu;
  if (now && plan.hand) {
    const a = plan.hand(s.tick + 1, want);
    return a ? { t: s.tick + 1, k: VG_INPUT, a, b: 0, c: 0, d: 0 } : null;
  }
  const most = plan.pace ?? VG_STEER_MAX;
  const a = Math.max(-most, Math.min(most, want));
  return Math.abs(a) >= 8 ? { t: s.tick + 1, k: VG_INPUT, a, b: 0, c: 0, d: 0 } : null;
}

/** The next gap or platform on the plan's way. */
function hazard(c: VgCourse, s: VgState, plan: VgRacePlan): number {
  for (let at = ahead(c, s.pi, plan); at; at = ahead(c, at.i, plan)) {
    const p = c.pieces[at.i]!;
    if (p.kind === VG_GAP || p.kind === VG_MOVER) return at.i;
  }
  return -1;
}

/** The hop tick for a hazard: the middle of the take-offs that land the Dart past it, or −1. */
function planHop(c: VgCourse, s0: VgState, hz: number, plan: VgRacePlan): number {
  const p = c.pieces[hz]!;
  const good: number[] = [];
  let base = s0;
  while (base.s < p.s1 && base.phase === VG_RUN && base.air === 0) {
    const ev = steer(c, base, plan);
    let x = vgStep(base, { t: base.tick + 1, k: VG_INPUT, a: ev?.a ?? 0, b: 1, c: 0, d: 0 });
    const falls = x.falls;
    while (x.air > 0 && x.phase === VG_RUN && !x.ended) x = vgStep(x, steer(c, x, plan));
    if (x.falls === falls && x.s > p.s2 && x.phase !== VG_FALL) good.push(base.tick + 1);
    base = vgStep(base, ev);
  }
  return good.length ? good[good.length >> 1]! : -1;
}

/** The reference run on a seed: its input log and the state it ends in. */
export function vgRaceRun(seed: number, level: VgLevel, plan: VgRacePlan = {}): { events: ArcadeInputEvent[]; state: VgState } {
  let s = vgInit(seed, level, VERTIGO_REV_RACE);
  const c = vgDealOf(s);
  const events: ArcadeInputEvent[] = [];
  const hops = new Map<number, number>();
  let falls = 0;
  const highGap = (i: number) => c.pieces[i]!.kind === VG_GAP && !!c.pieces[i]!.route;
  while (!s.ended && s.tick < (plan.until ?? VG_RUN_TICKS)) {
    if (s.falls !== falls) {
      falls = s.falls!;
      hops.clear();
    }
    let ev = steer(c, s, plan, true);
    const t = s.tick + 1;
    if (s.phase === VG_RUN && s.air === 0) {
      const v = vgSpeedAt(c, s.s);
      const hz = hazard(c, s, plan);
      const lead = hz < 0 ? Number.POSITIVE_INFINITY : c.pieces[hz]!.s1 - s.s;
      const act = (b: number, cc: number) => ({ t, k: VG_INPUT, a: ev?.a ?? 0, b, c: cc, d: 0 });
      if (plan.boost !== false && vgCanBoost(s)) {
        // The next high bridge keeps a cell; its own boost starts just before the take-off.
        let need = 0;
        let high = Number.POSITIVE_INFINITY;
        for (let at: { i: number } | null = { i: s.pi }; at; at = ahead(c, at.i, plan)) {
          if (!highGap(at.i)) continue;
          need++;
          high = Math.min(high, c.pieces[at.i]!.s1);
        }
        const reach = s.s + Math.floor((v * 3 * VG_BOOST_TICKS) / 2);
        const highNow = hz >= 0 && highGap(hz);
        if (highNow && lead < 24 * v) ev = act(0, 1);
        else if (s.cells > need && !hops.has(hz) && reach + 30 * v < high) ev = act(0, 1);
      }
      if (!ev?.c && hz >= 0 && lead < 20 * v) {
        if (!hops.has(hz)) hops.set(hz, planHop(c, s, hz, plan));
        if (hops.get(hz) === t) ev = act(1, 0);
      }
    }
    if (ev) events.push(ev);
    s = vgStep(s, ev);
  }
  return { events, state: s };
}

/** The route kinds of a course, for a caption or a check. */
export const vgRouteKind = (c: VgCourse, s: VgState): string => vgRouteOf(c, s)?.kind ?? "shared";
export const VG_RACE_AIR = VG_AIR;
