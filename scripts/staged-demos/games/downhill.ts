/**
 * Downhill's intro demo on the race (downhillRev 5), recorded with one thumb: pushing off, long bends through the wide gates, the tuck, and
 * what a missed gate costs. The thumb is the stage's own (RaceThumb), so the run is planned with the finger itself: every few ticks the
 * planner tries where the thumb could slide to next, on the skis' own sim, and follows the best.
 */
import { downhillStep, type DownhillState } from "../../../src/lib/arcade/downhill";
import { skiCos, skiSin, skiTick, type DownhillRacePlan, type SkiBody } from "../../../src/lib/arcade/downhillRace";
import { DRAG_FULL, RaceThumb } from "../../../src/lib/arcade/downhillThumb";
import type { Driver, Play, Pt } from "../lib";

type Touch = readonly ["down" | "move" | "up", number, number];
/** Where the thumb rests (the game's own px), how far it slides a tick, and how far down a drop goes. */
const REST: Pt = [195, 590], PACE = 4.5, DROP = 44;
/** The leans the planner tries: a turn is two or three of them, each held `leg` ticks, looking `ahead` ticks. */
const LEANS = [-56, -44, -32, -20, -10, 0, 10, 20, 32, 44, 56] as const;
const xOf = (lean: number) => REST[0] + (lean * DRAG_FULL) / 64;

/** How good it is to be skiing like this: down the hill, inside the gates with room, pointing at the next one. `skip`: a gate to leave out; `tight`: how near the poles he has come (px). */
function worth(p: DownhillRacePlan, q: SkiBody, from: SkiBody, skip: number, tight: number): number {
  const missed = Math.abs(q.missed - from.missed - (skip >= 0 && q.next > skip && from.next <= skip ? 1 : 0));
  let w = q.y / 256 - missed * 4000 - (q.falls - from.falls) * 6000 - tight * 10 - (q.skids - from.skids) * 60 - Math.abs(q.edge) / 400;
  const g = p.gates[q.next];
  if (from.next === skip) {
    // Just past the outside of its nearer pole, where it can be seen going by.
    const s = p.gates[skip]!, left = Math.max(0, s.y - q.y / 256);
    const off = q.next > skip ? q.off : q.x / 256 + (left * skiSin(q.th)) / Math.max(1, skiCos(q.th)) - s.x;
    w -= Math.abs(off - (from.x / 256 < s.x ? -1 : 1) * (s.hw + 24)) * 3;
  } else if (g) {
    const left = g.y - q.y / 256, x = q.x / 256 + (left * skiSin(q.th)) / Math.max(1, skiCos(q.th));
    w -= Math.max(0, Math.abs(x - g.x) - g.hw * 0.5) * 1.1;
  }
  return w;
}

/** One planned stretch: what the thumb does on which tick, and where it and the skis end up. */
interface Leg {
  touches: Map<number, Touch>;
  state: DownhillState;
  thumb: RaceThumb;
  at: Pt;
}
const copyThumb = (t: RaceThumb): RaceThumb => Object.assign(new RaceThumb(), structuredClone({ ...t }));

/** Skis with the thumb down to `until` (px down the hill). `low`: held down, in the tuck. */
function plan(from: Leg, until: number, o: { low?: boolean; skip?: number; leg?: number; ahead?: number } = {}): Leg {
  const thumb = copyThumb(from.thumb), touches = new Map<number, Touch>(), LEG = o.leg ?? 24, AHEAD = o.ahead ?? 150, skip = o.skip ?? -1, low = o.low ? REST[1] + DROP : REST[1];
  let s = from.state, at = from.at, want = 0;
  const race = s.plan.race!;
  for (let n = 0; s.py < until * 256 && !s.ended; n++) {
    if (n % 8 === 0) {
      const start = s.ski!, x0 = at[0], was = want;
      let best = -Infinity;
      let tight = 0;
      const go = (q: SkiBody, x: number, to: number, ticks: number): number => {
        for (let i = 0; i < ticks; i++) {
          x += Math.max(-PACE, Math.min(PACE, xOf(to) - x));
          q.ask = Math.round(((x - REST[0]) * 64) / DRAG_FULL) * 64;
          const taken = q.taken;
          skiTick(race, q, 0);
          // Room at the poles: a demo takes its gates cleanly.
          if (q.taken > taken) tight += Math.max(0, Math.abs(q.off) - race.gates[q.gate]!.hw * 0.62);
        }
        return x;
      };
      for (const a of LEANS) {
        tight = 0;
        const q1 = { ...start }, x1 = go(q1, x0, a, LEG), t1 = tight;
        for (const b of LEANS) {
          tight = t1;
          const q2 = { ...q1 }, x2 = go(q2, x1, b, LEG), t2 = tight;
          for (const c of LEANS) {
            if (Math.abs(c - b) > 60) continue;
            tight = t2;
            const q3 = { ...q2 };
            go(q3, x2, c, AHEAD - 2 * LEG);
            const w = worth(race, q3, start, skip, tight) - Math.abs(a - was) * 0.3;
            if (w > best) (best = w), (want = a);
          }
        }
      }
    }
    let touch: Touch | null = null;
    if (!thumbDown(thumb)) touch = ["down", ...(at = REST)];
    else {
      const dx = Math.max(-PACE, Math.min(PACE, xOf(want) - at[0])), dy = Math.max(-11, Math.min(11, low - at[1]));
      if (Math.abs(dx) > 0.5 || Math.abs(dy) > 0.5) touch = ["move", ...(at = [Math.round((at[0] + (dy ? 0 : dx)) * 10) / 10, Math.round(at[1] + dy)])];
    }
    if (touch) {
      thumb.touch(...touch);
      touches.set(s.tick + 1, touch);
    }
    s = step(s, thumb);
  }
  return { touches, state: s, thumb, at };
}
/** The cleanest of a few rhythms, for a stretch nobody sees. */
function through(from: Leg, until: number): Leg {
  const bad = (l: Leg) => l.state.missed * 2 + l.state.ski!.falls * 5 + l.state.poles / 100;
  return [[24, 150], [18, 120], [14, 100], [18, 90], [12, 76]].map(([leg, ahead]) => plan(from, until, { leg: leg!, ahead: ahead! })).sort((a, b) => bad(a) - bad(b))[0]!;
}
const thumbDown = (t: RaceThumb) => (t as unknown as { finger: unknown }).finger !== null;
function step(s: DownhillState, thumb: RaceThumb): DownhillState {
  const out = thumb.tick(s.tick + 1);
  return downhillStep(s, out && { t: s.tick + 1, ...out, d: 0 });
}
/** The thumb's own script: touches by ticks from now, for `ticks`. */
function script(from: Leg, moves: readonly (readonly [number, Touch])[], ticks: number): Leg {
  const thumb = copyThumb(from.thumb), by = new Map(moves), touches = new Map<number, Touch>();
  let s = from.state, at = from.at;
  for (let i = 1; i <= ticks; i++) {
    const touch = by.get(i);
    if (touch) {
      thumb.touch(...touch);
      touches.set(s.tick + 1, touch);
      at = [touch[1], touch[2]];
    }
    s = step(s, thumb);
  }
  return { touches, state: s, thumb, at };
}
/** Pushes in the skis' own rhythm: down in a flick, lifted as the arms go through, back up for the next. */
function pushes(from: Leg, n: number): Leg {
  const moves: [number, Touch][] = [], [x, y] = REST, top = y - 26;
  for (let k = 0; k < n; k++) {
    const t = 6 + k * 40;
    moves.push([t, ["down", x, top]], ...[1, 2, 3, 4, 5].map((i): [number, Touch] => [t + 8 + i, ["move", x, top + i * 16]]), [t + 22, ["up", x, top + 80]]);
  }
  return script(from, moves, 6 + n * 40);
}

export default (async (d) => {
  let at: Leg = { touches: new Map(), state: null as never, thumb: new RaceThumb(), at: REST };
  const sync = async () => (at = { ...at, state: await d.state<DownhillState>() });
  /** Plays a planned stretch on the page, touch by touch. */
  const run = async (leg: Leg) => {
    const by = new Map<number, () => Promise<void>>();
    for (const [t, [kind, x, y]] of leg.touches) {
      let done = false;
      by.set(t, async () => {
        if (done) return;
        done = true;
        if (kind === "up") await d.release();
        else await d[kind === "down" ? "press" : "move"](await d.world(x, y));
      });
    }
    await d.follow(by, leg.state.tick);
    at = leg;
    const s = (await sync()).state;
    d.log(`tick ${s.tick} (${leg.state.tick}), ${(s.py / 5120).toFixed(0)} m, ${(s.ski!.v / 21845).toFixed(1)} m/s, gate ${s.next}, missed ${s.missed}, poles ${s.poles}, falls ${s.ski!.falls}, pushes ${s.pushes}/${s.halfPushes}`);
    if (s.ski!.falls) throw new Error("he fell: record again");
  };
  const lift = async (ticks: number) => run(script(at, thumbDown(at.thumb) ? [[1, ["up", ...at.at]]] : [], ticks));
  const gates = (await d.state<DownhillState>()).plan.race!.gates, m = (metres: number) => metres * 20;

  // Unseen: the round catches up on its start, some ticks a step, until it runs a tick at a time.
  for (let even = 0, was = await d.tick(); even < 12; ) {
    await d.step();
    const now = await d.tick();
    even = now === was + 1 ? even + 1 : 0;
    was = now;
  }
  await sync();
  await d.clip("Swipe down and lift to push", async () => {
    await run(pushes(at, 5));
  }, { place: 1 });
  // The first stands alone, so it pays less; the rhythm starts with it.
  if (at.state.pushes < 4) throw new Error(`${at.state.pushes} of 4 pushes in rhythm paid in full`);

  await run(plan(at, gates[1]!.y + m(8)));
  await d.clip("Drag to lean, hold long bends", async () => {
    await run(plan(at, gates[3]!.y + m(16)));
  }, { place: 2 });

  // Unseen: on to the last of the wide gates, which he lets go by.
  await run(plan(at, gates[5]!.y + 80));
  await d.clip("A missed gate adds 2 seconds", async () => {
    await run(plan(at, gates[6]!.y + m(26), { skip: 6 }));
  }, { place: 4 });
  if (at.state.missed !== 1) throw new Error(`${at.state.missed} gates missed, not one`);

  // Unseen: down the slalom, through the first gate of the rolls. Then down and held over two of them.
  const { lips } = at.state.plan.race!;
  // Planned the whole way, played a few seconds, then planned again from where the page has him: a busy machine can hand a touch over late.
  for (const end = lips[0]!.y - m(20); at.state.py / 256 < end; ) {
    const from = at.state.tick, whole = through(at, end);
    await run(script(at, [...whole.touches].map(([t, touch]) => [t - from, touch] as const), Math.min(180, whole.state.tick - from)));
  }
  await lift(8);
  await d.clip("Drag down and hold to tuck", async () => {
    await run(plan(at, lips[1]!.y + m(16), { low: true }));
  }, { place: 3 });
  if (at.state.missed !== 1) throw new Error("he missed another gate: record again");
}) satisfies Play;
export { plan, pushes, script, type Leg };
