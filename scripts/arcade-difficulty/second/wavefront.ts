/**
 * A second pair of hands for Wavefront's fleet (wavRev 19 on), written apart from the deal-proof player: it plays by feel, as a
 * person does. It sees the field late, picks a ship to shoot and stands under it, and steps aside from the bolt or the diver it
 * notices coming, one at a time. It plans no route, reads no seed and never looks at anything that isn't on the screen.
 */
import { ARCADE_INPUT_DRAG, type ArcadeInputEvent } from "../../../src/lib/arcade/engine";
import { wavefrontGameFor, wavDiverCentre, type WavState } from "../../../src/lib/arcade/wavefront";
import { fleetPartOpen, fleetSaucerX, FLEET_SHIP_Y, GIFT_SHIELD, LEAD_SHIELD, PART_CORE } from "../../../src/lib/arcade/wavefrontFleet";
import { FLEET_TUNING as T } from "../../../src/lib/arcade/wavefrontFleetTuning";
import type { Level } from "../../../src/lib/levels/levels";
import { personFor, type Player, type Strength } from "../lib";
import { play } from "../bands";

const FP = 256;
/** px a tick the finger slides; how many threats it watches; how far past the ship's edge it wants to be; how often it knows to break a leader, use the blast, and lead a target. */
const SKILL: Record<Strength, { slide: number; watch: number; room: number; leader: number; blast: number; ahead: number; think: number; spare: number }> = {
  beginner: { slide: 5, watch: 1, room: 2, leader: 0.3, blast: 0.1, ahead: 34, think: 520, spare: 6 },
  good: { slide: 8, watch: 3, room: 6, leader: 0.8, blast: 0.6, ahead: 52, think: 340, spare: 10 },
  master: { slide: 11, watch: 6, room: 8, leader: 1, blast: 0.95, ahead: 70, think: 220, spare: 16 },
};

export const player: Player = (p, strength, level) => {
  const h = personFor("wavefront-feel", p.seed, strength);
  const k = SKILL[strength];
  const game = wavefrontGameFor(p.wavRev, level as Level);
  const half = (p.wavRev >= 20 ? 64 : 52) / 2;
  let s = game.init(p.seed);
  const past: WavState[] = [];
  const events: ArcadeInputEvent[] = [];
  let want = 195, thinkAt = 0, err = 0, dodgeTo: number | null = null, hold = 0, rest = 0, useBlast = true;
  const noticed = new Map<string, number>();
  while (!game.isOver(s)) {
    past.push(s);
    const lag = h.lagTicks();
    const v = past[Math.max(0, past.length - 1 - lag)]!;
    const f = v.fleet!;
    const t = s.tick + 1;
    // What is coming down on the ship: the nearest few, each only after a reaction.
    const coming: { at: number; x: number; reach: number }[] = [];
    for (const r of v.reds) {
      const vy = r.vy ?? v.redSpeed;
      const key = `b${Math.round(r.x / FP - ((r.v ?? 0) / vy) * (r.y / FP))}:${Math.round(r.y / FP - (vy / FP) * v.tick)}`;
      if (!noticed.has(key)) noticed.set(key, v.tick + h.reactTicks() - lag);
      const at = (FLEET_SHIP_Y - 24 - 12) * FP - r.y;
      if (s.tick < noticed.get(key)! || at < -60 * FP) continue;
      const ticks = Math.max(0, at / vy - lag);
      coming.push({ at: ticks, x: (r.x + ((r.v ?? 0) * Math.max(0, at)) / vy) / FP, reach: half + 2 });
    }
    const before = past[Math.max(0, past.length - 7 - lag)]!;
    for (const d of v.divers ?? []) {
      if (d.t > T.diveTicks) continue;
      const key = `d${d.cell}:${v.tick - d.t}`;
      if (!noticed.has(key)) noticed.set(key, v.tick + h.reactTicks() - lag);
      const was = before.divers?.find((q) => q.cell === d.cell && q.t < d.t);
      if (s.tick < noticed.get(key)! || !was) continue;
      const a = wavDiverCentre(was), b = wavDiverCentre(d), n = d.t - was.t;
      const [vx, vy] = [(b.x - a.x) / n, (b.y - a.y) / n];
      const ticks = (FLEET_SHIP_Y - 46 - b.y) / Math.max(0.5, vy);
      if (ticks < -40) continue;
      coming.push({ at: Math.max(0, ticks - lag), x: b.x + vx * Math.max(0, ticks), reach: half + 24 });
    }
    coming.sort((a, b) => a.at - b.at);
    const near = coming.slice(0, k.watch).filter((c) => c.at < k.ahead);
    /** In its way there, with no more time left than it takes to slide clear and a little over. */
    const blocked = (x: number) => near.some((c) => Math.abs(c.x - x) < c.reach + k.room && c.at < (c.reach + k.room - Math.abs(c.x - s.shipX)) / k.slide + k.spare);
    if (t >= thinkAt) {
      thinkAt = t + h.thinkTicks(k.think / h.p.thinkScale);
      err = h.aim(1);
      useBlast = h.chance(k.blast);
      const march = (y: number) => (((FLEET_SHIP_Y - y) / 11) / Math.max(6, f.lv.stepTicks)) * 8 * v.dir;
      const at = (i: number) => ({ x: v.fx + f.slots[i]![0] + 14, y: v.fy + f.slots[i]![1] + 14 });
      const away = new Set((v.divers ?? []).map((d) => d.cell));
      const live = v.shapes.flatMap((c, i) => (c && !away.has(i) ? [i] : []));
      const low = live.filter((i) => !live.some((j) => f.slots[j]![0] === f.slots[i]![0] && f.slots[j]![1] > f.slots[i]![1]));
      const leads = f.groups.filter((g) => v.shapes[g.slot] && low.includes(g.slot));
      const gift = (v.pickups ?? []).find((q) => q.y / FP > 300);
      if (gift && h.chance(k.leader)) want = gift.x / FP;
      else if (v.boss) {
        // A boss slides while the bolts climb: all but a beginner aim ahead of it, and off the wall it turns at.
        const wide = f.stage === 3 ? 96 : p.wavRev >= 20 ? 390 : 334, wall = f.stage === 3 ? 12 : p.wavRev >= 20 ? -8 : 12;
        let bx = v.boss.x, dir = v.boss.dir;
        if (strength !== "beginner")
          for (let q = 0; q < 50 + lag; q += f.stage === 3 ? 1 : T.mothershipStep) {
            bx += dir;
            if (bx <= wall || bx >= 390 - wall - wide) dir = -dir;
          }
        const open = f.parts.flatMap((q, i) => (q.hp > 0 && fleetPartOpen(v, i) ? [bx + q.x] : []));
        const core = bx + (f.parts.find((q) => q.k === PART_CORE)?.x ?? 48);
        const list = open.length && (live.length === 0 || h.chance(0.5)) ? open : low.length ? low.map((i) => at(i).x) : open.length ? open : [core];
        want = list.reduce((a, b) => (Math.abs(b - s.shipX) < Math.abs(a - s.shipX) ? b : a));
      } else if (v.saucerDir && h.chance(k.leader * 0.5)) want = fleetSaucerX(v) + v.saucerDir * 2 * 60;
      else if (leads.length && h.chance(k.leader)) want = at(leads[0]!.slot).x + march(at(leads[0]!.slot).y) * h.p.thinkScale ** 0;
      else if (low.length) {
        // The closest column it can hurt, lower ships first.
        const shut = new Set(f.groups.filter((g) => g.kind === LEAD_SHIELD && v.shapes[g.slot]).flatMap((g) => g.members));
        const score = (i: number) => Math.abs(at(i).x - s.shipX) - at(i).y * 0.4 + (shut.has(i) && h.chance(k.leader) ? 200 : 0);
        const i = low.reduce((a, b) => (score(b) < score(a) ? b : a));
        want = at(i).x + march(at(i).y);
      }
      void GIFT_SHIELD;
    }
    // Stand under it unless something is coming there; then the nearest clear place, decided once and held until it passes.
    const goal = Math.max(half + 1, Math.min(389 - half, want + err));
    if (dodgeTo !== null && !blocked(s.shipX) && !near.length) dodgeTo = null;
    if (blocked(s.shipX) || blocked(goal)) {
      if (dodgeTo === null || blocked(dodgeTo)) {
        let best = s.shipX, least = Infinity;
        for (let x = half + 1; x <= 389 - half; x += 8) {
          const cost = (blocked(x) ? 500 : 0) + Math.abs(x - s.shipX) + Math.abs(x - goal) * 0.15;
          if (cost < least) (least = cost), (best = x);
        }
        dodgeTo = Math.max(half + 1, Math.min(389 - half, best + h.aim(0.5)));
      }
    } else dodgeTo = null;
    let to = dodgeTo ?? goal;
    // Nobody slides into a shot they have seen: wait beside its path until it has gone by.
    for (const c of near) {
      const wide = c.reach + k.room, gap = Math.abs(c.x - s.shipX) - wide;
      if (gap < 0 || (to - s.shipX) * (c.x - s.shipX) <= 0 || Math.abs(to - s.shipX) <= gap) continue;
      if (c.at > gap / k.slide - 3 && c.at < (gap + 2 * wide) / k.slide + k.spare / 2) to = s.shipX + Math.sign(to - s.shipX) * gap;
    }
    const x = Math.round(s.shipX + Math.max(-k.slide, Math.min(k.slide, to - s.shipX)));
    let c = 0;
    if (!hold && useBlast && t - rest > 12) (hold = t), (c = 1);
    else if (hold && t - hold >= T.chargeTicks + 4 && Math.abs(to - x) < 6) (c = 2), (hold = 0), (rest = t);
    const ev: ArcadeInputEvent | null = x !== s.aimX || c ? { t, k: ARCADE_INPUT_DRAG, a: x, b: 0, c, d: 0 } : null;
    if (ev) events.push(ev);
    s = game.step(s, ev);
    if (past.length > 60) past.shift();
  }
  return play(p, { events });
};
