import {
  slipstreamGameFor, slipstreamSprintNeed, SLIPSTREAM_REV_DEALT, SS_DIST, SS_INPUT_RIDE, SS_INPUT_SWIPE, SS_SWIPE_DOWN, SS_SWIPE_LEFT, SS_SWIPE_RIGHT, SS_SWIPE_UP, type SlipstreamState,
} from "../../../src/lib/arcade/slipstream";
import { slipstreamOpenAttack } from "../../../src/lib/arcade/slipstreamHud.renderer";
import { SLIPSTREAM_HOLD_TICKS, SLIPSTREAM_HOLD_TOP, SLIPSTREAM_SWIPE_PX, SLIPSTREAM_SWIPE_TICKS } from "../../../src/puzzles/slipstream";
import { metresToExit, slipstreamRider, type RidePlan } from "../../slipstream-oracle";
import type { Driver, Play, Pt } from "../lib";

const game = slipstreamGameFor(null, SLIPSTREAM_REV_DEALT);
type Touch = readonly ["down" | "move" | "up", number, number];
/** Where the thumb lands (the game's own px): low and to the right, clear of the riders. */
const REST: Pt = [250, 590];

/** The stage's own reading of one finger (src/puzzles/slipstream.tsx), so a race can be planned with the thumb itself. */
export class Finger {
  private held: { trail: { x: number; y: number; t: number }[]; since: number; low: boolean; swiped: boolean } | null = null;
  private swipes: number[] = [];
  private now = 0;
  private started = false;
  get down(): boolean {
    return this.held !== null;
  }
  touch([kind, x, y]: Touch): void {
    this.started = true;
    const t = this.now;
    if (kind === "down") {
      this.held = { trail: [{ x, y, t }], since: t, low: y >= SLIPSTREAM_HOLD_TOP, swiped: false };
      return;
    }
    const f = this.held;
    if (!f) return;
    f.trail.push({ x, y, t });
    while (f.trail.length > 1 && t - f.trail[0]!.t > SLIPSTREAM_SWIPE_TICKS) f.trail.shift();
    const dx = x - f.trail[0]!.x;
    const dy = y - f.trail[0]!.y;
    const ax = Math.abs(dx);
    const ay = Math.abs(dy);
    if (!f.swiped && Math.max(ax, ay) >= SLIPSTREAM_SWIPE_PX && (ax >= 2 * ay || ay >= 2 * ax)) {
      f.swiped = true;
      this.swipes.push(ax > ay ? (dx > 0 ? SS_SWIPE_RIGHT : SS_SWIPE_LEFT) : dy < 0 ? SS_SWIPE_UP : SS_SWIPE_DOWN);
    }
    if (kind === "up") this.held = null;
  }
  /** What goes to the sim on the tick after `s`. */
  tick(s: SlipstreamState): { k: number; a: number; b: number } | null {
    this.now = s.tick;
    if (!this.started) return null;
    const a = this.swipes.shift();
    if (a !== undefined) return { k: SS_INPUT_SWIPE, a, b: 0 };
    const f = this.held;
    return { k: SS_INPUT_RIDE, a: f && f.low && !f.swiped && this.now - f.since >= SLIPSTREAM_HOLD_TICKS ? 1 : 0, b: s.lane };
  }
  copy(): Finger {
    return Object.assign(new Finger(), structuredClone({ ...this }));
  }
}

interface Plan {
  touches: Map<number, Touch>;
  end: SlipstreamState;
  finger: Finger;
  /** The state as each sprint began. */
  sprints: SlipstreamState[];
  /** A gold ring was open at some moment of it. */
  ring: boolean;
}
const WAY: Record<number, Pt> = { [SS_SWIPE_LEFT]: [-1, 0], [SS_SWIPE_RIGHT]: [1, 0], [SS_SWIPE_UP]: [0, -1], [SS_SWIPE_DOWN]: [0, 1] };

/** A swipe's touches from tick `n`: `ticks` long, over 78 px, the thumb down a moment before and after. */
function swipe(n: number, way: number, ticks = 5, from: Pt = REST): [number, Touch][] {
  const [dx, dy] = WAY[way]!;
  const at = (i: number): Pt => [from[0] + (dx * 78 * i) / ticks, from[1] + (dy * 78 * i) / ticks];
  return [[n, ["down", ...from]], ...Array.from({ length: ticks }, (_, i): [number, Touch] => [n + 2 + i, ["move", ...at(i + 1)]]), [n + ticks + 5, ["up", ...at(ticks)]]];
}

/** Rides on from `s0` until `until`, the thumb doing what `next` says each tick (or nothing). */
function ride(s0: SlipstreamState, finger0: Finger, until: (s: SlipstreamState) => boolean, next: (s: SlipstreamState, n: number, f: Finger) => Touch | null): Plan {
  const finger = finger0.copy();
  const plan: Plan = { touches: new Map(), end: s0, finger, sprints: [], ring: false };
  let s = s0;
  for (let n = 1; !until(s) && !s.ended; n++) {
    const touch = next(s, n, finger);
    if (touch) {
      finger.touch(touch);
      plan.touches.set(s.tick + 1, touch);
    }
    const input = finger.tick(s);
    const was = s.sprint;
    s = game.step(s, input ? { t: s.tick + 1, ...input, c: 0, d: 0 } : null);
    if (s.sprint && !was) plan.sprints.push(s);
    if (slipstreamOpenAttack(s)) plan.ring = true;
  }
  plan.end = s;
  return plan;
}

/** The proof's rider (scripts/slipstream-oracle.ts) ridden with a thumb: a swipe a lane, a hold a sprint, quick ones. */
function rider(plan: RidePlan, ticks = 1): (s: SlipstreamState, n: number, f: Finger) => Touch | null {
  const wants = slipstreamRider(plan);
  let queue: [number, Touch][] = [];
  let rest = 0;
  return (s, _, f) => {
    const n = s.tick;
    const want = wants(s);
    if (queue.length) {
      if (queue[0]![0] > n) return null;
      return queue.shift()![1];
    }
    const way = want.swipe ?? (want.lane !== s.lane ? (want.lane ? SS_SWIPE_RIGHT : SS_SWIPE_LEFT) : 0);
    if (way && n >= rest) {
      const from = f.down ? n + 1 : n;
      queue = ticks > 1 ? swipe(from, way, ticks) : [[from, ["down", ...REST]], [from + 1, ["move", REST[0] + WAY[way]![0] * 60, REST[1] + WAY[way]![1] * 60]], [from + 2, ["up", REST[0] + WAY[way]![0] * 60, REST[1] + WAY[way]![1] * 60]]];
      rest = queue.at(-1)![0] + 5;
      return f.down ? ["up", ...REST] : queue.shift()![1];
    }
    if (want.sprint && !f.down) return ["down", ...REST];
    if (!want.sprint && f.down && !way) return ["up", ...REST];
    return null;
  };
}

/** Sprints up the outside until `energy` is left, then rides on as `plan`. */
function burn(plan: RidePlan, energy: number): (s: SlipstreamState, n: number, f: Finger) => Touch | null {
  const on = rider(plan);
  let from = -1;
  let done = energy >= 1000;
  const go = new Map([...swipe(1, SS_SWIPE_RIGHT), [14, ["down", ...REST]] as [number, Touch]]);
  return (s, n, f) => {
    if (from < 0) from = s.tick;
    if (done) return on(s, n, f);
    const next = go.get(s.tick - from + 1);
    if (next) return next;
    if (s.sprint && s.energy < energy) {
      done = true;
      return ["up", ...REST];
    }
    return null;
  };
}

/** On until the round has caught up with its start: a step is a tick, twelve times running. */
async function steady(d: Driver): Promise<void> {
  let now = await d.tick();
  for (let i = 0, even = 0; i < 200 && even < 12; i++) {
    await d.step();
    const next = await d.tick();
    even = next === now + 1 ? even + 1 : 0;
    now = next;
  }
}

/** Nothing is drawn while recording (only touches and inputs are kept), so the 3D view's painting is left out. */
const unpainted = (d: Driver) =>
  d.page.evaluate(() => {
    const gl = WebGL2RenderingContext.prototype as unknown as Record<string, unknown>;
    for (const name of ["drawElements", "drawArrays", "drawElementsInstanced", "drawArraysInstanced"]) gl[name] = () => undefined;
  });

/** Sits on a wheel and stays there. */
const WHEEL: RidePlan = { jumpE: 2000, bridgeE: 100, moveFromM: 0, finalM: 70, bridgeM: 30, holdE: 0, settle: 1, swoop: 0, cover: 1, diveLeadM: 0 };
/** How long the gold ring is seen before the thumb goes (ticks). */
const SEEN = 22;
/** How long before the attack its stage opens (ticks). */
const BEFORE = 55;
const CALM: RidePlan = { jumpE: 150, bridgeE: 100, moveFromM: 0, finalM: 70, bridgeM: 12, holdE: 0, settle: 1, swoop: 0, cover: 1, diveLeadM: 0 };

export default (async (d) => {
  await unpainted(d);
  await steady(d);
  let finger = new Finger();
  const now = async (): Promise<SlipstreamState> => {
    const s = await d.state<SlipstreamState>();
    // The rivals' race is the deal's own; only the rider's part comes from the page.
    return { ...s, rivals: game.init(d.puzzle.seed as number).rivals };
  };
  const run = async (plan: Plan) => {
    const by = new Map<number, () => Promise<void>>();
    for (const [t, [kind, x, y]] of plan.touches) {
      // A long step may land a tick or two late, so a press or a lift is walked up to a tick at a time.
      for (let k = 1; k <= 4; k++) if (!plan.touches.has(t - k) && !by.has(t - k)) by.set(t - k, async () => undefined);
      // Once: a step that moved no tick asks for the same tick again.
      let done = false;
      by.set(t, async () => {
        if (done) return;
        done = true;
        if (kind === "up") await d.release();
        else await d[kind === "down" ? "press" : "move"](await d.world(x, y));
      });
    }
    await d.follow(by, plan.end.tick);
    finger = plan.finger;
    const s = await now();
    d.log(`tick ${s.tick} (${plan.end.tick}), ${(s.pos / 256).toFixed(1)} m (${(plan.end.pos / 256).toFixed(1)}), energy ${s.energy}, lane ${s.lane}, behind ${s.draft}, covers ${s.covers}, swoops ${s.swoops}, passes ${s.passes}`);
  };
  const at = (t: number) => (s: SlipstreamState) => s.tick >= t;
  /** The thumb's own script, by ticks from now. */
  const hand = async (script: readonly (readonly [number, Touch])[], ticks: number) => {
    const map = new Map(script);
    const s = await now();
    await run(ride(s, finger, at(s.tick + ticks), (_, n) => map.get(n) ?? null));
  };

  /** The rider's way there, ending with the thumb off the board. */
  const by = async (plan: RidePlan, until: (s: SlipstreamState) => boolean) => {
    await run(ride(await now(), finger, until, rider(plan)));
    if (finger.down) await hand([[1, ["up", ...REST]]], 3);
  };

  /** Every way the rider may take it, the calm one first. */
  const ways: RidePlan[] = [];
  for (const jumpE of [150, 500, 800, 2000])
    for (const bridgeE of [100, 400]) for (const bridgeM of [12, 6, 30]) for (const cover of [1, 0]) ways.push({ ...CALM, jumpE, bridgeE, bridgeM, cover });
  /** No word of an earlier moment is still over the race. */
  const still = (e: SlipstreamState, draft = 126) => e.pops.every((p) => e.tick - p.t > (p.k === 3 ? draft : 140));
  /** The bell lap's first metres, where the game shows its own hint to sprint. */
  const bell = (e: SlipstreamState) => e.pos > 499 * 256 && e.pos < 541 * 256;
  type Chase = { plan: RidePlan; t: number; way: number };
  /** On to the wheel of a rider who attacks next, wherever a swipe after a good look at his ring keeps that wheel. */
  const chaseFrom = (from: SlipstreamState, f: Finger): Chase | null => {
    for (const a of from.rivals.attacks)
      for (const plan of ways) {
        const t = a.t - BEFORE;
        if (t < from.tick + 4 || t > 1200) continue;
        const to = ride(from, f, at(t), rider(plan));
        const e = to.end;
        if (to.finger.down || e.draft !== a.r || e.lane === a.lane || e.up || e.energy < 500) continue;
        const quiet = ride(e, to.finger, at(t + BEFORE), () => null).end;
        const way = a.lane ? SS_SWIPE_RIGHT : SS_SWIPE_LEFT;
        const go = new Map(swipe(BEFORE + SEEN, way));
        const on = ride(e, to.finger, at(t + 210), (_, n) => go.get(n) ?? null).end;
        if (quiet.draft === a.r && on.covers === e.covers + 1 && on.draft === a.r) return { plan, t, way };
      }
    return null;
  };

  // Behind the wheel he starts on until the round is past its own start: from there the race is the same every time.
  await hand([], Math.max(6, 130 - (await d.tick())));
  // Unseen: on to the wheel of the next to attack.
  const chase = chaseFrom(await now(), finger);
  if (!chase) throw new Error("no attack to go with");
  d.log(`goes with ${JSON.stringify(chase)}`);
  await by(chase.plan, at(chase.t));
  await d.clip("Gold ring: swipe that way", () => hand(swipe(BEFORE + SEEN, chase.way), 210), { place: 3 });

  /** Up the banking in the bend and down at the gold arrows as he leaves it. */
  const swoop = async () => {
    await hand(swipe(26, SS_SWIPE_UP), 60);
    const s = await now();
    const exit = ride(s, finger, (q) => metresToExit(q.pos) > 60, () => null).end.tick - s.tick;
    await hand(swipe(exit - 7, SS_SWIPE_DOWN), exit + 100);
  };
  /** On a wheel to the bend's last 30 metres, from `m` metres on. */
  const bend = async (m: number) => by(WHEEL, (s) => s.pos > m * 256 && metresToExit(s.pos) < 31 && metresToExit(s.pos) > 29);

  // Unseen: a first swoop (after it the game's own hint and its drawn finger are gone from the bends).
  await bend((await now()).pos / 256 + 20);
  await swoop();

  // Unseen: on to a wheel with the energy to go round it, wherever this same thumb gets past.
  const out = [...swipe(26, SS_SWIPE_RIGHT), [46, ["down", ...REST]], [130, ["up", ...REST]]] as const;
  const script = new Map<number, Touch>(out);
  const start = await now();
  let when = 0;
  for (let t = start.tick + 30; t < start.tick + 900 && !when; t += 6) {
    const to = ride(start, finger, at(t), rider(WHEEL));
    const e = to.end;
    if (to.finger.down || e.lane || e.up || e.draft < 0 || e.energy < 800 || !still(e)) continue;
    const on = ride(e, to.finger, at(t + 24), () => null).end;
    const go = ride(e, to.finger, at(t + 210), (_, n) => script.get(n) ?? null);
    const past = go.end;
    if (on.draft === e.draft && past.passes > e.passes && past.energy < on.energy - 230 && past.covers === e.covers && past.swoops === e.swoops && !bell(e) && !bell(past) && !go.ring) when = t;
  }
  if (!when) throw new Error("no wheel to go round");
  await by(WHEEL, at(when));
  await d.clip("Swipe out, hold to sprint", () => hand(out, 210), { place: 2 });

  // Unseen: a long sprint, then in behind a wheel, with an energy bar that has room to fill.
  const first = await now();
  const ups: { plan: RidePlan; left: number; t: number; score: number }[] = [];
  for (const [plan, left] of [WHEEL, ...ways.slice(0, 4)].flatMap((p) => [700, 600, 500, 420, 340, 260].map((e) => [p, e] as const))) {
    let to: Plan = { touches: new Map(), end: first, finger, sprints: [], ring: false };
    const next = burn(plan, left);
    for (let t = first.tick + 60; t <= Math.min(first.tick + 1000, 2300); t += 10) {
      to = ride(to.end, to.finger, at(t), next);
      const e = to.end;
      if (to.finger.down || e.lane || e.draft < 0 || e.energy > 720 || !still(e, 50) || bell(e)) continue;
      const on = ride(e, to.finger, at(t + 220), () => null);
      if (on.end.draft !== e.draft || on.end.passes !== e.passes || on.end.energy < e.energy + 240 || bell(on.end) || on.ring || on.end.pops.some((p) => p.t > t)) continue;
      ups.push({ plan, left, t, score: on.end.energy - e.energy - Math.abs(e.energy - 420) });
    }
  }
  const up = ups.sort((a, b) => b.score - a.score)[0];
  if (!up) throw new Error("no wheel to ride");
  d.log(`refill: ${JSON.stringify({ left: up.left, t: up.t, score: up.score, ...up.plan })}`);
  await run(ride(await now(), finger, at(up.t), burn(up.plan, up.left)));
  await d.clip("Ride close behind to refill", () => hand([], 220), { place: 1 });

  // The last lap's bend, past the game's hint to sprint.
  await bend(590);
  await d.clip("Up to climb, down to dive", swoop, { place: 4 });

  // Unseen: the way there that crosses the line first with the most in hand, its sprint begun past the bar's mark.
  const s = await now();
  let best: { plan: RidePlan; end: number } | null = null;
  for (const jumpE of [150, 500, 900, 2000])
    for (const bridgeE of [100, 600])
      for (const bridgeM of [6, 12, 30])
        for (const swoop of [0, 1])
          for (const finalM of [34, 38, 42, 46, 50, 54, 58, 64]) {
            const plan: RidePlan = { ...CALM, jumpE, bridgeE, bridgeM, swoop, finalM };
            const r = ride(s, finger, () => false, rider(plan, 4));
            const last = r.sprints.at(-1);
            if (r.end.ended !== 1 || !last || last.energy < slipstreamSprintNeed(last) + 10 || (SS_DIST - last.pos) / 256 < 30) continue;
            if (!best || r.end.endTick < best.end) best = { plan, end: r.end.endTick };
          }
  if (!best) throw new Error("no way home");
  d.log(`home on ${best.end}, the fastest rival ${Math.min(...s.rivals.finish)}: ${JSON.stringify(best.plan)}`);
  const home = ride(s, finger, () => false, rider(best.plan, 4));
  const go = home.sprints.at(-1)!.tick;
  // The same ride in two parts: up to just before the last swipe, and the clip.
  const until = ride(s, finger, at(go - 60), rider(best.plan, 4));
  await run(until);
  await d.clip("Past the mark, sprint home", async () => {
    const rest: Plan = { ...home, touches: new Map([...home.touches].filter(([t]) => t > until.end.tick)) };
    await run(rest);
    await d.wait(1700);
  }, { place: 5 });
}) satisfies Play;
