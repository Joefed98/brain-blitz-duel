/**
 * A player for Wavefront wavRev 19, held to human limits, used to prove the deal (scripts/wavefront19-deal.ts):
 *  - it sees an enemy bolt, a dive or a warning only LOOK ticks (250 ms) after it appears;
 *  - its finger moves at most SLIDE px a tick (what the arrow keys give) and it changes its mind at most every THINK
 *    ticks (150 ms);
 *  - a heavy blast is a real gesture: hold a second, lift, and touch again at least 150 ms later.
 * It plays the real sim; every log is then replayed by the server.
 */
import { ARCADE_INPUT_DRAG, type ArcadeInputEvent } from "../src/lib/arcade/engine";
import { wavCheckpoint, wavefrontGameFor, WAV_CHECKPOINT_INTERVAL, type WavState } from "../src/lib/arcade/wavefront";
import { fleetBody, fleetGift, fleetHalf, fleetPartOpen, fleetSaucerX, FLEET_SHIP_Y, LEAD_SHIELD, PART_CORE, WAV_REV_FLEET } from "../src/lib/arcade/wavefrontFleet";
import { FLEET_TUNING as T } from "../src/lib/arcade/wavefrontFleetTuning";
import { encodeWavefrontRun, replayWavefrontRun } from "../src/lib/duel/wavefront";
import type { Level } from "../src/lib/levels/levels";

export const LOOK = 15;
export const THINK = 9;
export const SLIDE = 6;
const FP = 256;
const AHEAD = 78;

export interface FleetRun {
  score: number;
  raw: string;
  state: WavState;
  events: ArcadeInputEvent[];
}
/** What a style changes: how wide a berth it gives, how it weighs targets, whether it goes for the saucer. */
export interface FleetStyle {
  berth: number;
  leader: number;
  saucer: number;
  low: number;
  heavy: number;
}

/** Weaker hands than the proof's (scripts/arcade-difficulty/players/wavefront.ts): how late they see and decide, how fast they slide, how far off they stop. */
export interface FleetHands {
  look: number;
  think: () => number;
  slide: number;
  off: () => number;
  heavy: boolean;
  /** 2 Jan 2027: a person watches a few bolts at a time, judges each one's line roughly, and sees a dive only by the way it moves. */
  watch?: number;
  read?: () => number;
}

export function playFleet(seed: number, level: Level, style: FleetStyle, hands?: FleetHands, rev: number = WAV_REV_FLEET): FleetRun {
  const look = hands?.look ?? LOOK, slide = hands?.slide ?? SLIDE;
  let think = hands?.think() ?? THINK;
  const game = wavefrontGameFor(rev, level);
  let s = game.init(seed);
  const events: ArcadeInputEvent[] = [];
  const checkpoints = [];
  /** When each enemy bolt was first seen: bolts are matched by their own line down the screen. */
  let seen = new Map<string, number>();
  const reads = new Map<string, number>();
  const misread = (key: string): number => {
    if (!hands?.read) return 0;
    if (!reads.has(key)) reads.set(key, hands.read());
    return reads.get(key)!;
  };
  let before = new Map<number, { x: number; y: number }>();
  let hold = 0, lifted = -99, target = 195, thought = -99;
  const body = fleetBody(rev);
  /** Half the ship, and a diver's reach past it. */
  const half = body.shipW / 2, tall = body.shipH / 2, wing = body.diver[0], long = body.diver[1];
  const shipHalf = half + 2 + style.berth;
  while (!game.isOver(s)) {
    const f = s.fleet!;
    const now = s.tick;
    const next = new Map<string, number>();
    const known: { x: number; y: number; v: number; vy: number }[] = [];
    s.reds.forEach((r) => {
      const vy = r.vy ?? f.lv.boltFp;
      const key = `${(r.x - Math.round(((r.v ?? 0) * r.y) / vy)) >> 9}:${(r.y - vy * now) >> 8}:${r.v ?? 0}`;
      const at = seen.get(key) ?? now;
      next.set(key, at);
      if (now - at >= look) known.push({ x: r.x / FP + misread(key), y: r.y / FP, v: (r.v ?? 0) / FP, vy: vy / FP });
    });
    seen = next;
    if (hands?.watch !== undefined) known.sort((a, b) => b.y - a.y).splice(hands.watch);
    const dives = s.divers!.filter((d) => d.t >= look && d.t < T.diveTicks).map((d) => ({ d, x1: d.tx / FP }));
    /** Where a diver seems to be heading, from its last few ticks (the hands see no more than that). */
    const drift = new Map(dives.map(({ d }) => [d.cell, d.t > 6 && before.has(d.cell) ? (d.x / FP - before.get(d.cell)!.x) / (now % 6 || 6) : 0]));
    if (now % 6 === 0) before = new Map(s.divers!.map((d) => [d.cell, { x: d.x / FP, y: d.y / FP }]));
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
        const dx = hands?.watch !== undefined ? d.x / FP + drift.get(d.cell)! * k + misread(`d${d.cell}:${now - d.t}`) : (d.x0 + ((d.tx - d.x0) * t) / T.diveTicks) / FP + d.sway * Math.sin((Math.PI * t) / T.diveTicks);
        const off = Math.abs(dx - x);
        if (off < half + wing + style.berth) bad += off < half + wing + 2 ? 40 : 6;
      }
      // A shown barricade: be near its gap when it comes.
      return s.invuln > k ? 0 : bad;
    };
    const cost = (to: number): number => {
      let x = s.shipX, bad = 0;
      for (let k = 1; k <= AHEAD; k += 2) {
        x += Math.max(-2 * slide, Math.min(2 * slide, to - x));
        bad += threat(x, k);
        if (bad > 400) break;
      }
      return bad;
    };
    /** A boss's left edge k ticks from now (it slides from wall to wall). */
    const bossAt = (k: number): number => {
      let x = s.boss!.x, dir = s.boss!.dir;
      const near = f.stage === 3 ? 12 : body.motherEdge;
      const far = 390 - near - (f.stage === 3 ? 96 : body.motherW);
      for (let t = 1; t <= k; t++) {
        if (f.stage === 3 || (now + t) % T.mothershipStep === 0) x += dir;
        if (x <= near || x >= far) dir = -dir;
      }
      return x;
    };
    if (now - thought >= think) {
      thought = now;
      think = hands?.think() ?? THINK;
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
      const w = f.warn && now - f.warn.from >= look ? f.warn : null;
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
      target = hands ? Math.max(half + 1, Math.min(389 - half, Math.round(best + hands.off()))) : best;
    }
    const x = Math.round(s.shipX + Math.max(-slide, Math.min(slide, target - s.shipX)));
    let c = 0;
    if (!hold && now - lifted >= THINK && hands?.heavy !== false) {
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
    if (s.tick % WAV_CHECKPOINT_INTERVAL === 0) checkpoints.push(wavCheckpoint(s));
  }
  const score = game.score(s);
  return { score, state: s, events, raw: encodeWavefrontRun({ seed, claimedScore: score, events, endTick: s.tick, checkpoints } as never) };
}
export function serverFleet(seed: number, level: Level, raw: string, rev: number = WAV_REV_FLEET) {
  return replayWavefrontRun(seed, raw, rev, level);
}
export const STYLES: readonly FleetStyle[] = [0, 6, 12].flatMap((berth) => [28, 46].flatMap((leader) => [0, 26].flatMap((saucer) => [0, 5].flatMap((low) => [62, 90].map((heavy) => ({ berth, leader, saucer, low, heavy }))))));
