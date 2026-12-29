import {
  downhillGameFor, DH3_TUCK_LEAN, DH_BEAT, DH_BEAT_FIRST, DH_INPUT_ACT, DH_INPUT_LEAN, DH_LEAN_MAX, DH_PUSH, DH_STAND, DH_TUCK, type DownhillState,
} from "../../../src/lib/arcade/downhill";
import { DOWNHILL_DRAG_FULL, DOWNHILL_HOLD_PX, DOWNHILL_HOLD_TICKS, DOWNHILL_SWIPE_PX, DOWNHILL_SWIPE_TICKS } from "../../../src/puzzles/downhill";
import type { Driver, Play, Pt } from "../lib";

const game = downhillGameFor(null, 4);
/** Where the thumb rests (the game's own px). */
const REST: Pt = [195, 621];
type Touch = readonly ["down" | "move" | "up", number, number];

/** The stage's own reading of one finger (src/puzzles/downhill.tsx), so a run can be planned with the thumb itself. */
export class Finger {
  private x0 = 0;
  private lean = 0;
  down = false;
  private trail: { x: number; y: number; t: number }[] = [];
  private hold: { x: number; y: number; since: number; sent: boolean } | null = null;
  private acts: number[] = [];
  private swipe = -99;
  private sent = { lean: 0, act: false, tuckAt: -99 };
  private now = 0;
  private tucked = false;

  touch([kind, x, y]: Touch): void {
    const t = this.now;
    if (kind === "down") {
      Object.assign(this, { x0: x, lean: 0, down: true, trail: [{ x, y, t }], hold: { x, y, since: t, sent: false } });
      return;
    }
    this.lean = Math.max(-DH_LEAN_MAX, Math.min(DH_LEAN_MAX, Math.round(((x - this.x0) * DH_LEAN_MAX) / DOWNHILL_DRAG_FULL)));
    this.trail.push({ x, y, t });
    while (this.trail.length > 1 && t - this.trail[0]!.t > DOWNHILL_SWIPE_TICKS) this.trail.shift();
    const first = this.trail[0]!;
    const dy = y - first.y;
    if (dy >= DOWNHILL_SWIPE_PX && Math.abs(x - first.x) * 2 <= dy && t - this.swipe > DOWNHILL_SWIPE_TICKS) {
      this.swipe = t;
      this.acts.push(DH_PUSH);
      this.trail = [{ x, y, t }];
    }
    if (this.hold && Math.hypot(x - this.hold.x, y - this.hold.y) > DOWNHILL_HOLD_PX) this.hold = { x, y, since: t, sent: false };
    if (kind === "up") {
      this.down = false;
      this.hold = null;
      if (this.tucked) this.acts.push(DH_STAND);
    }
  }
  /** What goes to the sim on the tick after `s`. */
  tick(s: DownhillState): { k: number; a: number } {
    this.now = s.tick;
    this.tucked = s.tuck === 1;
    const lean = this.down ? this.lean : 0;
    const hard = Math.abs(lean);
    const h = this.hold;
    if (h && s.tick - h.since >= DOWNHILL_HOLD_TICKS && !this.tucked && !this.acts.length && hard <= (h.sent ? DH3_TUCK_LEAN - 6 : DH3_TUCK_LEAN) && s.tick - this.sent.tuckAt >= 12) {
      h.sent = true;
      this.sent.tuckAt = s.tick;
      this.acts.push(DH_TUCK);
    }
    const easing = Math.abs(this.sent.lean) > DH3_TUCK_LEAN && hard <= DH3_TUCK_LEAN;
    const a = easing && this.acts[0] === DH_TUCK ? undefined : this.acts.shift();
    if (a !== undefined) {
      this.sent.act = true;
      return { k: DH_INPUT_ACT, a };
    }
    if (this.sent.act || lean !== this.sent.lean) Object.assign(this.sent, { lean, act: false });
    return { k: DH_INPUT_LEAN, a: this.sent.lean };
  }
  copy(): Finger {
    return Object.assign(new Finger(), structuredClone({ ...this }));
  }
}

/** A place to ski through: `y` down the hill, `x` across it. */
export interface Mark {
  x: number;
  y: number;
}
export interface Plan {
  touches: Map<number, Touch>;
  states: Map<number, DownhillState>;
  finger: Finger;
  at: Pt;
}

/** The lean held from now that crosses `mark` at its place, on the sim itself. */
function leanFor(s0: DownhillState, mark: Mark, most: number): number {
  let best = 0;
  let off = Infinity;
  for (let lean = -most; lean <= most; lean += 2) {
    let s = game.step(s0, lean === s0.lean ? null : { t: s0.tick + 1, k: DH_INPUT_LEAN, a: lean, b: 0, c: 0, d: 0 });
    while (s.py < mark.y * 256 && !s.ended) s = game.step(s, null);
    const by = Math.abs(s.px / 256 - mark.x) + Math.abs(lean) * 0.02;
    if (by < off) [best, off] = [lean, by];
  }
  return best;
}

/**
 * Skis by the thumb from `s0`, where it is, through `marks` to `until` down the hill: the thumb slides to the lean the next mark asks for,
 * at a hand's pace, and looks again every `look` ticks. `script`: what it does on given ticks after a moment instead.
 */
export function ski(s0: DownhillState, from: { finger: Finger; at: Pt }, marks: readonly Mark[], until: number, opts: { look?: number; pace?: number; most?: number; every?: number } = {}): Plan {
  const { look = 14, pace = 5, most = 60, every = 2 } = opts;
  const finger = from.finger.copy();
  let at = from.at;
  let s = s0;
  const plan: Plan = { touches: new Map(), states: new Map([[s.tick, s]]), finger, at };
  let want = 0;
  let rest = finger.down ? at[0] - finger["lean"] * (DOWNHILL_DRAG_FULL / DH_LEAN_MAX) : REST[0];
  for (let n = 0; s.py < until * 256 && !s.ended; n++) {
    const mark = marks.find((m) => m.y > (s.py >> 8) + 8);
    if (n % look === 0) want = mark ? leanFor(s, mark, most) : 0;
    let touch: Touch | null = null;
    if (!finger.down) {
      at = [REST[0], REST[1]];
      rest = REST[0];
      touch = ["down", ...at];
    } else if (n % every === 0) {
      const to = rest + (want * DOWNHILL_DRAG_FULL) / DH_LEAN_MAX;
      const by = Math.max(-pace * every, Math.min(pace * every, to - at[0]));
      if (Math.abs(by) > 0.6) {
        at = [Math.round((at[0] + by) * 10) / 10, at[1]];
        touch = ["move", ...at];
      }
    }
    if (touch) {
      finger.touch(touch);
      plan.touches.set(s.tick + 1, touch);
    }
    s = game.step(s, { t: s.tick + 1, ...finger.tick(s), b: 0, c: 0, d: 0 });
    plan.states.set(s.tick, s);
  }
  plan.at = at;
  return plan;
}

/** The thumb's own script from `s0`: touches by ticks from now, for `ticks`. */
export function hand(s0: DownhillState, from: { finger: Finger; at: Pt }, script: ReadonlyMap<number, Touch>, ticks: number): Plan {
  const finger = from.finger.copy();
  const plan: Plan = { touches: new Map(), states: new Map([[s0.tick, s0]]), finger, at: from.at };
  let s = s0;
  for (let n = 1; n <= ticks; n++) {
    const touch = script.get(n);
    if (touch) {
      finger.touch(touch);
      plan.touches.set(s.tick + 1, touch);
      plan.at = [touch[1], touch[2]];
    }
    s = game.step(s, { t: s.tick + 1, ...finger.tick(s), b: 0, c: 0, d: 0 });
    plan.states.set(s.tick, s);
  }
  return plan;
}
export const last = (p: Plan): DownhillState => [...p.states.values()].at(-1)!;

/** Nothing is drawn while recording (only touches and inputs are kept), so the 3D view's painting is left out. */
const unpainted = (d: Driver) =>
  d.page.evaluate(() => {
    const gl = WebGL2RenderingContext.prototype as unknown as Record<string, unknown>;
    for (const name of ["drawElements", "drawArrays", "drawElementsInstanced", "drawArraysInstanced"]) gl[name] = () => undefined;
  });

/** The gate the first stage opens after. */
const LEAN = 15;

export default (async (d) => {
  await unpainted(d);
  let from = { finger: new Finger(), at: REST };
  const now = () => d.state<DownhillState>();
  const gates = (await now()).plan.gates;
  /** The gates' marks, each a little toward the next gate. */
  const marksOf = (bend: number): Mark[] => gates.map((g, i) => ({ y: g.y, x: g.x + Math.sign((gates[i + 1]?.x ?? g.x) - g.x) * bend }));
  const marks = marksOf(14);
  const half = game.init(0).lv.gateW / 2 - 9;
  /** The least room a plan leaves at a pole (px; below 0 it hits one or misses a gate). */
  const room = (plan: Plan, skip = -1): number => {
    let least = half;
    let was: DownhillState | null = null;
    for (const s of plan.states.values()) {
      if (was && (s.poles > was.poles || (s.missed > was.missed && was.next !== skip))) return -1;
      if (was && s.next > was.next && was.next !== skip) least = Math.min(least, half - Math.abs((s.px >> 8) - gates[was.next]!.x));
      was = s;
    }
    return least;
  };
  const run = async (plan: Plan) => {
    const end = last(plan);
    const by = new Map<number, () => Promise<void>>();
    for (const [t, [kind, x, y]] of plan.touches) {
      // A long step may land a tick or two late, so a press or a lift is walked up to a tick at a time.
      if (kind !== "move") for (let k = 1; k <= 4; k++) if (!plan.touches.has(t - k) && !by.has(t - k)) by.set(t - k, async () => undefined);
      // Once: a step that moved no tick asks for the same tick again.
      let done = false;
      by.set(t, async () => {
        if (done) return;
        done = true;
        if (kind === "up") await d.release();
        else await d[kind === "down" ? "press" : "move"](await d.world(x, y));
      });
    }
    await d.follow(by, end.tick);
    from = plan;
    const s = await now();
    d.log(`tick ${s.tick} (${end.tick}), y ${s.py >> 8} (${end.py >> 8}), x ${s.px >> 8} (${end.px >> 8}), gate ${s.next}, missed ${s.missed}, poles ${s.poles}, tuck ${s.tuck}, pushes ${s.pushes}`);
  };
  const [x, y] = REST;
  const lift: [number, Touch][] = [[1, ["up", x, y]]];
  type Opts = Parameters<typeof ski>[4];
  /** Skis on through the gates' marks (or `list`), the first way of a few that leaves room at every pole; planned again on a long way. */
  const through = async (list: ((bend: number) => readonly Mark[]) | null, until: number, opts: Opts & { enough?: number; skip?: number; coast?: number; then?: (plan: Plan) => number } = {}) => {
    const { enough = 24, skip, coast = 0, then, ...how } = opts;
    for (;;) {
      const s = await now();
      const far = until - (s.py >> 8) > 1500;
      const to = far ? (s.py >> 8) + 1000 : until;
      let best: Plan | null = null;
      /** The room left, with the thumb lifted at the end for `coast` ticks. */
      const left = (plan: Plan) => Math.min(room(plan, skip), then ? then(plan) : coast ? room(hand(last(plan), plan, new Map([lift[0]!]), coast), skip) : half);
      for (const look of [14, 10, 7, 12, 17])
        for (const bend of coast || then ? [14, 0, -14, 26, 38, 50, 7, -7, 20, 32, -28, -42, -56] : [14, 4, 22]) {
          if (best && left(best) >= enough) break;
          const plan = ski(s, from, (list ?? marksOf)(bend), far ? to + 700 : to, { look, ...how });
          if (!best || left(plan) > left(best)) best = plan;
        }
      // Only as far as it goes: what follows is planned again from there.
      if (far) {
        const end = [...best!.states.values()].find((q) => q.py >= to * 256)!.tick;
        best = hand(s, from, new Map([...best!.touches].map(([t, touch]) => [t - s.tick, touch])), end - s.tick);
      }
      d.log(`room ${left(best!)}`);
      await run(best!);
      if (!far) return;
    }
  };
  const by = async (script: readonly (readonly [number, Touch])[], ticks: number) => run(hand(await now(), from, new Map(script), ticks));

  const joined = (a: Plan, b: Plan): Plan => ({ ...b, touches: new Map([...a.touches, ...b.touches]), states: new Map([...a.states, ...b.states]) });
  /** The thumb lifted after `a`, the skis flat, and a swipe down as the rings meet for the `beat`th time; `after` ticks more. */
  const push = (a: { finger: Finger; at: Pt }, s0: DownhillState, beat: number, after: number): Plan => {
    let plan = hand(s0, a, new Map(a.finger.down ? lift : []), 1);
    for (let i = 0; !last(plan).flat && i < 40; i++) plan = joined(plan, hand(last(plan), plan, new Map(), 1));
    const s = last(plan);
    const meet = DH_BEAT_FIRST + DH_BEAT * (beat - 1) - s.flat;
    const swipe = Array.from({ length: 6 }, (_, i): [number, Touch] => [meet - 4 + i, ["move", x, y - 40 + (i + 1) * 13]]);
    return joined(plan, hand(s, plan, new Map<number, Touch>([[Math.max(1, meet - 24), ["down", x, y - 40]], ...swipe, [meet + 12, ["up", x, y + 38]]]), meet + after));
  };

  // Unseen: the round catches up on its start, some ticks a step, so the thumb looks again at every step until it runs even.
  for (let i = 0, even = 0; i < 400; i++) {
    const s = await now();
    if (s.next > 0 && even >= 12) break;
    from.finger.tick(s);
    const plan = ski(s, from, marksOf(0), gates[Math.min(s.next, 1)]!.y + 60, { every: 1 });
    const to = [...plan.touches].filter(([t]) => t <= s.tick + 6).at(-1)?.[1];
    if (to) {
      const touch: Touch = from.finger.down ? ["move", to[1], to[2]] : ["down", ...REST];
      await d[touch[0] === "down" ? "press" : "move"](await d.world(touch[1], touch[2]));
      from.finger.touch(touch);
      from = { finger: from.finger, at: [touch[1], touch[2]] };
    }
    await d.step();
    even = (await d.tick()) === s.tick + 1 ? even + 1 : 0;
  }
  d.log(`even from ${await d.tick()}: gate ${(await now()).next}, missed ${(await now()).missed}`);
  if (from.finger.down) await d.release();
  from = { finger: new Finger(), at: REST };
  await through(null, gates[1]!.y + 40);

  // Unseen: down to the first open stretch, where three gates stand almost in line and the skis run flat past them.
  const flat = (bend: number): Mark[] => [{ y: gates[3]!.y - 170, x: 352 + Math.round(bend / 2) }, { y: gates[3]!.y + 60, x: 338 }];
  await through(null, gates[2]!.y + 40);
  await through(flat, gates[3]!.y + 50, { enough: 14, coast: 124 });
  // The skis run flat a few ticks after the lift; the clip opens there, and the rings' second meeting is the one he pushes on.
  let glide = hand(await now(), from, new Map(lift), 1);
  while (!last(glide).flat) glide = joined(glide, hand(last(glide), glide, new Map(), 1));
  await run(glide);
  const shove = push(from, await now(), 2, 34);
  d.log(`the push: room ${room(shove)}, pushes ${last(shove).pushes}, half ${last(shove).halfPushes}, x ${last(shove).px >> 8}, gate ${last(shove).next}, vx ${last(shove).vx}, ticks ${shove.states.size}`);
  if (room(shove) < 8 || last(shove).pushes !== 1) throw new Error("a slow start left no room to push: record again");
  await d.clip("Swipe down as the rings meet", async () => {
    await run(push(from, await now(), 2, 34));
    await through(null, gates[5]!.y + 60);
  }, { place: 2 });

  /** The next way to a short glide with a push on the rings' first meeting that leaves room at every pole. */
  const pushAhead = (s: DownhillState): { plan: Plan; left: number } | null => {
    let best: { plan: Plan; left: number } | null = null;
    for (let cut = (s.py >> 8) + 60; cut < (s.py >> 8) + 1100; cut += 50)
      for (const look of [14, 10]) {
        const to = ski(s, from, marks, cut, { look });
        const go = push(to, last(to), 1, 16);
        if (last(go).pushes === s.pushes) continue;
        const on = ski(last(go), go, marks, (last(go).py >> 8) + 900);
        const left = Math.min(room(joined(to, go)), room(on));
        if (left >= 14 && (!best || left > best.left + 8)) best = { plan: joined(to, go), left };
      }
    return best;
  };

  // Unseen: two more pushes wherever there is room for one (after three the game's own hint and its drawn finger are gone).
  for (let s = await now(); s.pushes + s.halfPushes < 3 && s.next < 14; s = await now()) {
    const best = pushAhead(s);
    d.log(best ? `pushes with ${best.left}` : "no room to push");
    if (best) await run(best.plan);
    else await through(null, (s.py >> 8) + 700);
  }
  // Then right, left and right again through three gates.
  await through(null, gates[LEAN]!.y + 40);
  await by(lift, 8);
  await d.clip("Drag to lean through gates", async () => {
    await by([], 14);
    await through(null, gates[LEAN + 3]!.y + 160);
  }, { place: 1 });

  // Unseen: down to the second open stretch, on the last pitch.
  const line = (bend: number): Mark[] => [{ y: gates[20]!.y - 110, x: 70 + Math.round(bend / 4) }, { y: gates[20]!.y + 6, x: 84 + Math.round(bend / 4) }, { y: gates[20]!.y + 150, x: 112 + bend }];
  await through(null, gates[19]!.y + 30);
  /** The clip itself, so the way in is one it can be held through: the thumb still, then a gentle lean through two gates more. */
  const still = [[24, ["down", x, y]]] as const;
  const soft: Mark[] = [{ y: gates[21]!.y, x: 118 }, { y: gates[22]!.y, x: 112 }];
  const GENTLE = { most: 24, pace: 2 };
  await through(line, gates[20]!.y + 140, {
    enough: 12,
    then: (plan) => {
      const off = hand(last(plan), plan, new Map(lift), 8);
      const held = hand(last(off), off, new Map(still), 66);
      return Math.min(room(off), room(held), room(ski(last(held), held, soft, gates[22]!.y + 90, GENTLE)));
    },
  });
  const poles = (await now()).poles;
  await by(lift, 8);
  await d.clip("Hold still to go faster", async () => {
    await by(still, 66);
    await through(() => soft, gates[22]!.y + 90, { ...GENTLE, enough: 6 });
  }, { place: 3 });

  await by(lift, 6);
  await d.clip("Miss a gate, lose its points", async () => {
    await by([], 26);
    await through((bend) => marksOf(bend).slice(24), gates[25]!.y + 60, { skip: 23 });
  }, { place: 4 });
  if ((await now()).poles > poles) throw new Error("he hit a pole in a clip: record again");
}) satisfies Play;
