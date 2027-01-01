import type { ArcadeInputEvent } from "../../../src/lib/arcade/engine";
import { vertigoRollGameFor, vrCourseOf, VR_EV, VR_GAP, VR_INPUT, VR_U, type VrState } from "../../../src/lib/arcade/vertigoRoll";
import { vrAsked, VrThumbs, vrTake, VR_THUMB } from "../../../src/lib/arcade/vertigoRollThumbs";
import { Planner, PLAYERS } from "../../vertigo-roll-players";
import type { Play } from "../lib";

type Touch = { k: "down" | "move" | "up"; x: number; y: number };
const TICK_MS = 1000 / 60;
/** Where the steering thumb slides and where the swipe down starts, px down the play area; the fastest the thumb goes, px a tick. */
const Y = 655;
const SWIPE_Y = 610;
const PACE = 9;
/** The steering thumb lifts this long before a hop, the tap lands this long before it, the spin's swipe starts this long after it (ticks). */
const LIFT = 26;
const TAP = 5;
const SWIPE = 13;
/** How far the swipe goes a tick, for how many ticks. */
const SWIPE_PX = 13;
const SWIPE_TICKS = 7;
/** How far before the end of the road the hop is made, ticks. */
const EDGE = 7;
/** What a change of push has to be worth, the room left at an edge, how often the plan is looked at again (ticks), how much speed is liked. */
const HOW = { calm: 6, margin: 0.3, look: 6, greed: 8 };
const PUSHES = [-100, -50, 0, 50, 100];

/**
 * One thumb's touches through the example from tick `start` on, read by the stage's own reader (VrThumbs), and the run they
 * make. The computer players' planner (scripts/vertigo-roll-players.ts) says where to push; every gap is hopped with a tap, and
 * the spin that gap is for is swiped in the air.
 */
export function vertigoPlan(seed: number, width: number, start: number, end: number, how: { calm: number; margin: number; look: number; greed: number } = HOW): { touches: Map<number, Touch[]>; trace: VrState[] } {
  const game = vertigoRollGameFor("normal");
  let s = game.init(seed);
  const c = vrCourseOf(s);
  const plan = new Planner(c, { ...PLAYERS["best"]!, calm: how.calm, margin: how.margin, greed: how.greed });
  const touches = new Map<number, Touch[]>();
  const asked = vrAsked();
  const live = new VrThumbs(asked);
  const sent = { push: 0 };
  const trace: VrState[] = [s];
  let [down, x, y, home, id, want, hopAt, spin] = [false, width / 2, Y, width / 2, 0, 0, -1, 0];
  const put = (t: number, k: Touch["k"]) => {
    touches.set(t, [...(touches.get(t) ?? []), { k, x, y }]);
    if (k === "down") live.down(++id, x, y, t * TICK_MS);
    else if (k === "move") live.move(id, x, y, t * TICK_MS);
    else live.up(id, t * TICK_MS);
    down = k !== "up";
  };
  /** The spin a gap is for. */
  const spinFor = (gap: number) => {
    const sec = c.sections[c.pieces[gap]!.sec]!;
    if (sec.kind === "back") return 2;
    if (sec.kind !== "side") return 0;
    for (let i = gap + 1; i < c.pieces.length; i++) if (c.pieces[i]!.k) return c.pieces[i]!.k > 0 ? 4 : 3;
    return 0;
  };
  while (s.tick < end && !s.ended) {
    const t = s.tick + 1;
    const p = c.pieces[s.pi]!;
    const next = c.pieces[p.nx[0]?.to ?? s.pi]!;
    const left = s.v > 0 ? (p.len - s.at) / s.v : 1e9;
    if (hopAt < t && !s.air && s.phase === 1 && p.nx.length === 1 && next.kind === VR_GAP && left < EDGE + LIFT) {
      hopAt = t + Math.max(TAP + 2, Math.round(left) - EDGE);
      spin = spinFor(p.nx[0]!.to);
    }
    const since = t - hopAt;
    if (t < start) {
      // Not taken over yet.
    } else if (hopAt > 0 && since <= (spin ? SWIPE + SWIPE_TICKS + 5 : 20)) {
      if (since < -TAP) {
        if (down) put(t, "up");
      } else if (since === -TAP) {
        if (down) put(t, "up");
        [x, y] = [Math.round(width * 0.5), Y];
        put(t, "down");
      } else if (since === 0) put(t, "up");
      else if (spin && since === SWIPE - 5) {
        [x, y] = [Math.round(width * (spin === 3 ? 0.66 : spin === 4 ? 0.34 : 0.5)), spin === 2 ? SWIPE_Y : Y];
        put(t, "down");
      } else if (spin && since >= SWIPE && since < SWIPE + SWIPE_TICKS) {
        if (spin === 2) y += SWIPE_PX;
        else x += spin === 3 ? -SWIPE_PX : SWIPE_PX;
        put(t, "move");
      } else if (spin && since === SWIPE + SWIPE_TICKS + 5) put(t, "up");
      want = 0;
    } else if (s.air || s.phase !== 1) {
      // The thumb stays still in the air: a slide there would be a spin.
      want = sent.push;
    } else {
      if (t % how.look === 0) {
        const a = plan.best(s)[0] ?? 2;
        want = a < 5 ? PUSHES[a]! : sent.push;
      }
      if (!down) {
        if (want) {
          [x, y, home] = [Math.round(width * 0.5), Y, Math.round(width * 0.5)];
          put(t, "down");
        }
      } else {
        const to = home + Math.sign(want) * (want ? VR_THUMB.dead + (Math.abs(want) / 100) * (VR_THUMB.full - VR_THUMB.dead) : 0);
        const by = Math.max(-PACE, Math.min(PACE, to - x));
        if (by) {
          x += by;
          put(t, "move");
        }
      }
    }
    live.tick(s.phase === 1 && s.air === 1);
    if (!live.steering) asked.push = 0;
    const q = vrTake(asked, sent, s);
    s = game.step(s, q ? ({ t, k: VR_INPUT, ...q, d: 0 } as ArcadeInputEvent) : null);
    trace.push(s);
  }
  return { touches, trace };
}
/** The round's first tick the thumb is planned from, the tick the first clip opens on, and where the plan stops. */
const START = 106;
const OPEN = 94;
const END = 3140;

export default (async (d) => {
  const { x: left, y: top, width } = (await d.page.locator("[data-vertigo-drag]").first().boundingBox())!;
  // The round first makes up the time its loading took, a dozen ticks a step: the plan starts once that is over.
  for (let even = 0, from = await d.tick(); even < 6; ) {
    await d.step(1);
    const now = await d.tick();
    even = now - from > 2 ? 0 : even + 1;
    from = now;
  }
  if ((await d.tick()) >= OPEN) throw new Error(`the round was already on tick ${await d.tick()}: record it again`);
  const { touches, trace } = vertigoPlan(d.puzzle.seed as number, width, START, END);
  const c = vrCourseOf(trace[0]!);
  const acts = [...touches.keys()].sort((a, b) => a - b);
  let next = 0;
  /** Runs the round to exactly `tick`: the last ticks in half steps, since one long step can land a tick past. */
  const step = async (tick: number) => {
    for (let now = await d.tick(); now < tick; now = await d.tick()) await d.step(tick - now > 3 ? tick - now - 2 : 0.5);
  };
  const to = async (until: number) => {
    for (; next < acts.length && acts[next]! <= until; next++) {
      const t = acts[next]!;
      await step(t - 1);
      for (const { k, x, y } of touches.get(t)!) {
        if (k === "down") await d.press([left + x, top + y]);
        else if (k === "move") await d.move([left + x, top + y]);
        else await d.release();
      }
      await step(t);
    }
    await step(until);
  };
  const check = async (what: string) => {
    const s = await d.state<VrState>();
    const want = trace[s.tick]!;
    d.log(what, `tick ${s.tick} piece ${s.pi} u ${(s.u / VR_U).toFixed(2)} v ${((s.v * 60) / VR_U).toFixed(1)} hops ${s.hops} spins ${s.spins} shots ${s.shots} unders ${s.unders} falls ${s.falls}`);
    if (JSON.stringify(s) !== JSON.stringify(want)) throw new Error(`off the plan: ${what}`);
    if (s.falls) throw new Error(`a fall: ${what}`);
  };
  /** The first tick something happened, from tick `from` on. */
  const when = (ev: number, from: number) => trace.find((s) => s.tick >= from && s.ev === ev && s.evT === s.tick)?.tick ?? -1;
  const into = (test: (i: number) => boolean) => trace.find((s) => test(s.pi))?.tick ?? -1;
  const sectionOf = (kind: string) => c.sections.findIndex((s) => s.kind === kind);

  const firstHop = when(VR_EV.hop, 1);
  const hook = when(VR_EV.hook, when(VR_EV.hook, 1) + 1);
  const over = when(VR_EV.under, hook);
  const fork = into((i) => c.pieces[i]!.nx.length === 3);
  const bite = when(VR_EV.back, fork);
  d.log({ firstHop, hook, over, top: when(VR_EV.over, over), fork, bite, back: into((i) => c.pieces[i]!.sec === sectionOf("back")) });

  await to(OPEN);
  await d.clip("Slide to steer, glance off kerbs", () => to(when(VR_EV.square, 1) - 12), { place: 1 });
  await check("two kerb shots");
  await to(firstHop - 78);
  await d.clip("Tap to hop", () => to(firstHop + 86), { place: 2 });
  await check("over the gap");
  await to(hook - 108);
  await d.clip("Swipe sideways to hook a bend", () => to(hook + 74), { place: 4 });
  await check("hooked");
  await to(over - 84);
  await d.clip("Go over the edge and underneath", () => to(when(VR_EV.over, over) + 40), { place: 6 });
  await check("under the wall");
  await to(fork - 40);
  await d.clip("Low road: short, but no kerbs", () => to(fork + 170), { place: 5 });
  await check("on the low road");
  await to(bite - 104);
  await d.clip("Swipe down in the air to slow", () => to(bite + 150), { place: 3 });
  await check("round the sharp corner");
}) satisfies Play;
