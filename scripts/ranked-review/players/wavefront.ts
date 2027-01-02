/** Wavefront (wavRev 19 on; the boxes and the formation's spacing are read from the dealt stamp): the repo's fleet player (scripts/wavefront-fleet-player.ts, its aim and dodge unchanged) given a person's slips, so that three skills can be told apart. */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { ARCADE_INPUT_DRAG, type ArcadeInputEvent } from "../../../src/lib/arcade/engine";
import { wavefrontGameFor, type WavState } from "../../../src/lib/arcade/wavefront";
import { fleetBody, fleetGift, fleetHalf, fleetPartOpen, fleetSaucerX, FLEET_SHIP_Y, LEAD_SHIELD, PART_CORE, WAV_REV_FLEET } from "../../../src/lib/arcade/wavefrontFleet";
import { FLEET_TUNING as T } from "../../../src/lib/arcade/wavefrontFleetTuning";
import type { FleetStyle } from "../../wavefront-fleet-player";
import { arcade, fromEvents, type Level, type Players, type Rng, type Who } from "../lib";

const FP = 256;
/** Ticks to see a bolt, ticks between thoughts, px a tick, px out, share of bolts noticed late, ticks looked ahead, whether it knows hold and lift. */
interface Skill { look: number; think: number; slide: number; miss: number; blind: number; ahead: number; heavy: boolean }
const gauss = (r: Rng) => Math.sqrt(-2 * Math.log(1 - r.next())) * Math.cos(6.2832 * r.next());
function play(seed: number, level: Level, style: FleetStyle, k0: Skill, rng: Rng, rev: number = WAV_REV_FLEET): { events: ArcadeInputEvent[]; state: WavState } {
  const game = wavefrontGameFor(rev, level);
  let s = game.init(seed);
  const events: ArcadeInputEvent[] = [];
    /** When each enemy bolt was first seen: bolts are matched by their own line down the screen. */
  let seen = new Map<string, number>();
  let hold = 0, lifted = -99, target = 195, thought = -99;
  const body = fleetBody(rev), half = body.shipW / 2, tall = body.shipH / 2, wing = body.diver[0], long = body.diver[1];
  const shipHalf = half + 2 + style.berth;
  while (!game.isOver(s)) {
    const f = s.fleet!;
    const now = s.tick;
    const next = new Map<string, number>();
    const known: { x: number; y: number; v: number; vy: number }[] = [];
    s.reds.forEach((r) => {
      const vy = r.vy ?? f.lv.boltFp;
      const key = `${(r.x - Math.round(((r.v ?? 0) * r.y) / vy)) >> 9}:${(r.y - vy * now) >> 8}:${r.v ?? 0}`;
      const at = seen.get(key) ?? (rng.next() < k0.blind ? now + 40 : now);
      next.set(key, at);
      if (now - at >= k0.look) known.push({ x: r.x / FP, y: r.y / FP, v: (r.v ?? 0) / FP, vy: vy / FP });
    });
    seen = next;
    const dives = s.divers!.filter((d) => d.t >= k0.look && d.t < T.diveTicks).map((d) => ({ d, x1: d.tx / FP }));
    /** The danger of standing at x, k ticks from now. */
    const threat = (x: number, k: number): number => {
      let bad = 0;
      for (const r of known) {
        const y = r.y + r.vy * k;
        if (y + 12 < FLEET_SHIP_Y - tall - 6 || y > FLEET_SHIP_Y + tall + 6) continue;
        const off = Math.abs(r.x + r.v * k - x);
        if (off < shipHalf) bad += off < half + 4 ? 40 : 6;
      }
      for (const { d } of dives) {
        const t = d.t + k;
        if (t > T.diveTicks) continue;
        const y = (d.y0 + ((828 * FP - d.y0) * t) / T.diveTicks) / FP;
        if (Math.abs(y - FLEET_SHIP_Y) > tall + long + 4) continue;
        const dx = (d.x0 + ((d.tx - d.x0) * t) / T.diveTicks) / FP + d.sway * Math.sin((Math.PI * t) / T.diveTicks);
        const off = Math.abs(dx - x);
        if (off < half + wing + style.berth) bad += off < half + wing + 2 ? 40 : 6;
      }
      // A shown barricade: be near its gap when it comes.
      return s.invuln > k ? 0 : bad;
    };
    const cost = (to: number): number => {
      let x = s.shipX, bad = 0;
      for (let k = 1; k <= k0.ahead; k += 2) {
        x += Math.max(-2 * k0.slide, Math.min(2 * k0.slide, to - x));
        bad += threat(x, k);
        if (bad > 400) break;
      }
      return bad;
    };
    /** A boss's left edge k ticks from now (it slides from wall to wall). */
    const bossAt = (k: number): number => {
      let x = s.boss!.x, dir = s.boss!.dir;
      const near = f.stage === 3 ? 12 : body.motherEdge, far = 390 - near - (f.stage === 3 ? 96 : body.motherW);
      for (let t = 1; t <= k; t++) {
        if (f.stage === 3 || (now + t) % T.mothershipStep === 0) x += dir;
        if (x <= near || x >= far) dir = -dir;
      }
      return x;
    };
    if (now - thought >= k0.think) {
      thought = now;
      // Where to shoot from: each target's place when a bolt fired now would meet it.
      const wants: { x: number; w: number }[] = [];
      const flight = (y: number) => Math.max(0, (FLEET_SHIP_Y - tall - 6 - y) / (T.boltSpeedFp / FP));
      if (s.boss) {
        f.parts.forEach((p, i) => {
          const eta = flight(180);
          const x = bossAt(Math.round(eta)) + p.x;
          const open = fleetPartOpen(s, i);
          if (open) wants.push({ x, w: p.k === PART_CORE ? 60 : 40 });
          else if (p.hp > 0 && f.stage === 3 && p.k === PART_CORE && (now + eta - f.from) % T.corePeriod < T.coreOpen) wants.push({ x, w: 60 });
        });
      }
      const flying = new Map(s.divers!.map((d) => [d.cell, d]));
      const under = new Map<number, number>();
      s.shapes.forEach((c, i) => {
        if (!c || flying.has(i)) return;
        const at = under.get(f.slots[i]![0]);
        if (at === undefined || f.slots[i]![1] > f.slots[at]![1]) under.set(f.slots[i]![0], i);
      });
      s.shapes.forEach((c, i) => {
        if (!c) return;
        const lead = f.groups.some((g) => g.slot === i);
        const d = flying.get(i);
        if (d) {
          const t = d.t + 24;
          if (d.t > T.diveTicks || t > T.diveTicks - 30) {
            const home = s.fx + f.slots[i]![0] + 14;
            wants.push({ x: home, w: 8 });
          } else wants.push({ x: (d.x0 + ((d.tx - d.x0) * t) / T.diveTicks) / FP + d.sway * Math.sin((Math.PI * t) / T.diveTicks), w: 12 });
          return;
        }
        if (under.get(f.slots[i]![0]) !== i) return;
        const y = s.fy + f.slots[i]![1];
        const steps = Math.trunc(flight(y) / Math.max(6, f.lv.stepTicks));
        const shut = !lead && fleetGift(s, i) === LEAD_SHIELD;
        wants.push({ x: (s.boss ? bossAt(Math.round(flight(y))) + body.escortX : s.fx + s.dir * 8 * steps) + f.slots[i]![0] + 14, w: lead ? style.leader : shut ? 1 : 20 + (style.low * f.slots[i]![1]) / body.pitch });
      });
      if (s.saucerDir && f.flown < T.saucerDeployPx) wants.push({ x: fleetSaucerX(s) + s.saucerDir * T.saucerSpeedPx * flight(62), w: style.saucer });
      for (const p of s.pickups!) if (p.y / FP > 450) wants.push({ x: p.x / FP, w: 14 });
      let best = target, least = Infinity;
      const w = f.warn && now - f.warn.from >= k0.look ? f.warn : null;
      for (let x = half + 1; x <= 389 - half; x += 7) {
        let gain = 0;
        for (const q of wants) {
          const off = Math.abs(q.x - x);
          if (off < 20) gain = Math.max(gain, q.w + (20 - off) / 2);
        }
        const c = cost(x) * 5 + Math.abs(x - s.shipX) / 9 - gain + (w && w.k === 3 ? Math.abs(w.x - x) / 30 : 0);
        if (c < least) {
          least = c;
          best = x;
        }
      }
      target = Math.max(half + 1, Math.min(389 - half, best + gauss(rng) * k0.miss));
    }
    const x = Math.round(s.shipX + Math.max(-k0.slide, Math.min(k0.slide, target - s.shipX)));
    let c = 0;
    if (k0.heavy && !hold && now - lifted >= k0.think) {
      hold = now + 1;
      c = 1;
    } else if (hold && now + 1 - hold >= T.chargeTicks && Math.abs(target - x) < 4) {
      // Let go when a blast will meet something, or a seen bolt is about to land in the pulse.
      const near = known.some((r) => Math.abs(r.x - x) < half + 12 && r.y > 640 && r.y < 712);
      const meets = s.enter === 0 && (s.boss ? true : s.shapes.some((q, i) => q && Math.abs(s.fx + f.slots[i]![0] + 14 - x) < fleetHalf(s, i, false)[0]));
      if (near || (meets && now + 1 - hold >= style.heavy)) {
        c = 2;
        hold = 0;
        lifted = now;
      }
    }
    const ev: ArcadeInputEvent | null = x !== s.aimX || c ? { t: now + 1, k: ARCADE_INPUT_DRAG, a: x, b: 0, c, d: 0 } : null;
    if (ev) events.push(ev);
    s = game.step(s, ev);
  }
  return { events, state: s };
}
const fly = (style: FleetStyle, k: Skill): Who => (p, rng, level) => {
  const r = play(p.seed, level, style, k, rng, p.wavRev), s: any = r.state;
  return { ...fromEvents(p, r.events), facts: { ends: s.tick / 60, lives: s.lives, stage: s.fleet.stage, wave: s.fleet.wave ?? s.wave ?? 0 } };
};
const near = { berth: 6, leader: 46, saucer: 26, low: 5, heavy: 62 };
const goodK: Skill = { look: 14, think: 11, slide: 9, miss: 8, blind: 0.06, ahead: 60, heavy: true };
const drag = (x: (t: number, s: any) => number): Who => arcade(() => (t, s: any) => (t % 2 ? { t, k: ARCADE_INPUT_DRAG, a: Math.round(x(t, s)), b: 0, c: 0, d: 0 } : null));
export default {
  about: "Beginner: sees a bolt 0.38 s late and misses one in five at first, 16 px out, shoots the nearest ships, does not know leaders matter or that holding and lifting fires a heavy blast. Good: 0.23 s, one in sixteen, 8 px out, leaders first, uses the blast. Master: 0.16 s, 3 px out, misses almost nothing.",
  beginner: fly({ berth: 0, leader: 20, saucer: 0, low: 5, heavy: 62 }, { look: 23, think: 20, slide: 7, miss: 16, blind: 0.2, ahead: 36, heavy: false }),
  good: fly(near, goodK),
  master: fly(near, { look: 10, think: 8, slide: 12, miss: 3, blind: 0.01, ahead: 78, heavy: true }),
  rules: {
    "an average player: 0.3 s, one bolt in eight late, 12 px out, no blast, no leaders": fly({ ...near, leader: 20, berth: 0 }, { look: 18, think: 14, slide: 8, miss: 12, blind: 0.12, ahead: 48, heavy: false }),
    "sit still in the middle": drag(() => 195),
    "sweep side to side without looking": drag((t) => 195 + 150 * Math.sin(t / 50)),
    "good hands, never uses the heavy blast": fly(near, { ...goodK, heavy: false }),
    "good hands, ignores the leaders": fly({ ...near, leader: 20 }, goodK),
  },
} satisfies Players;
