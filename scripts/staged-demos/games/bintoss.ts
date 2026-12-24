import { flickAngle, FlickMeter } from "../../../src/lib/arcade/flick";
import { SW_FLY, SW_INPUT_FLICK, SW_READY, SW12_SPEED_MIN, swStep, type SwState, type SwThrow } from "../../../src/lib/arcade/swish10";
import { swLookItemUnder } from "../../../src/lib/arcade/swishLook.renderer";
import type { Driver, Play, Pt } from "../lib";

/** The play area's top on the page, and its size. */
const TOP = 52;
const SIZE = { width: 390, height: 792 };
/** The ball in the hand, on the page. */
const BALL: Pt = [195, 614];
const N = 8;
const TICK = 1000 / 60;

interface Flick {
  lean: number;
  v: number;
  /** Ticks it climbs for. */
  n?: number;
}
const pathOf = ({ lean, v, n = N }: Flick): Pt[] => Array.from({ length: n + 1 }, (_, i) => [Math.round(BALL[0] + Math.sin(lean) * v * i), Math.round(BALL[1] - Math.cos(lean) * v * i)]);
/** What the stage reads off that flick. */
function inputOf(flick: Flick): { a: number; b: number } | null {
  const meter = new FlickMeter();
  const path = pathOf(flick);
  meter.start(path[0]![0], path[0]![1], 0);
  path.slice(1).forEach(([x, y], i) => meter.move(x, y, (i + 1) * TICK));
  const read = meter.lift((path.length - 1) * TICK)!;
  const speed = Math.round((read.speed / SIZE.width) * 1000);
  return speed < SW12_SPEED_MIN ? null : { a: flickAngle(read.vx, read.vy), b: speed };
}
export function throwOf(from: SwState, t: number, input: { a: number; b: number }, call: number): SwThrow {
  let s = from;
  while (s.tick < t - 1) s = swStep(s, null);
  s = swStep(s, { t, k: SW_INPUT_FLICK, ...input, c: call, d: 0 });
  while (s.phase === SW_FLY) s = swStep(s, null);
  return s.throws[s.throws.length - 1]!;
}
/** The surest flick (its neighbours do the same) let go `wait` ticks from now whose throw is what `want` says. */
export function pick(from: SwState, wait: number, call: number, want: (t: SwThrow) => boolean, speeds: number[], from0 = -0.7, to0 = 0.7): Flick | null {
  let best: { flick: Flick; sure: number } | null = null;
  for (const v of speeds)
    for (let lean = from0; lean <= to0; lean += 0.02) {
      const input = inputOf({ lean, v });
      if (!input || !want(throwOf(from, from.tick + wait + 1, input, call))) continue;
      const sure = [[-130, 0], [130, 0], [0, -80], [0, 80], [-260, 0], [260, 0], [0, -160], [0, 160]].filter(([a, b]) => want(throwOf(from, from.tick + wait + 1, { a: input.a + a!, b: input.b + b! }, call))).length;
      if (!best || sure > best.sure) best = { flick: { lean, v }, sure };
    }
  return best && best.sure >= 3 ? best.flick : null;
}
const speeds = (from: number, to: number) => Array.from({ length: (to - from) / 1.5 + 1 }, (_, i) => from + i * 1.5);
const state = (d: Driver) => d.state<SwState>();

/** The middle of what a tap takes as one of the throw's objects, on the page. */
export function objectAt(s: SwState, item: number): Pt {
  const own: Pt[] = [];
  for (let y = 200; y < 560; y += 6) for (let x = 6; x < SIZE.width; x += 6) if (swLookItemUnder(s, SIZE, x, y) === item) own.push([x, y]);
  if (!own.length) throw new Error(`object ${item} is nowhere`);
  const mid = [0, 1].map((k) => own.reduce((t, p) => t + p[k]!, 0) / own.length);
  const near = (p: Pt) => Math.hypot(p[0] - mid[0]!, p[1] - mid[1]!);
  const at = own.sort((a, b) => near(a) - near(b))[0]!;
  return [at[0], at[1] + TOP];
}
async function flick(d: Driver, f: Flick, hold: number): Promise<void> {
  const path = pathOf(f);
  await d.press(path[0]!);
  await d.step(hold);
  for (let i = 1; i < path.length; i++) {
    await d.move(path[i]!);
    if (i < path.length - 1) await d.step();
  }
  await d.release();
  await d.step();
}
const landed = (d: Driver) => d.skipTo((s) => s.phase !== SW_FLY, 260);
const ready = (d: Driver) => d.skipTo((s) => s.phase === SW_READY, 300);

/** A throw planned on the round's own sim: `HOLD` ticks on the ball, then the flick. */
const HOLD = 14;
async function throwIt(d: Driver, items: number[], want: (t: SwThrow) => boolean, range: number[]): Promise<void> {
  const s = await state(d);
  const call = items.length ? s.setups[s.throwIndex]!.calls.findIndex((c) => c.join() === items.join()) + 1 : 0;
  for (let later = 0; later < 200; later += 10) {
    const f = pick(s, later + HOLD + N - 1, call, want, range);
    if (!f) continue;
    d.log(`throw ${s.throwIndex + 1}`, f, inputOf(f), "call", call, "after", later);
    await d.step(later);
    await flick(d, f, HOLD);
    await landed(d);
    return;
  }
  throw new Error(`no such throw (${items.join()})`);
}

export default (async (d) => {
  // One throw first: the game's own opening hint goes with it.
  await throwIt(d, [], () => true, [12]);
  await ready(d);
  await d.wait(200);
  await d.clip("Flick to throw", async () => {
    await d.wait(500);
    await throwIt(d, [], (t) => t.in === 1 && t.order.length === 0 && !t.rim, speeds(8, 26));
    await d.wait(650);
  });
  await ready(d);
  await d.wait(200);
  await d.clip("Tap it first, then hit it", async () => {
    const s = await state(d);
    const range = speeds(8, 32);
    const item = s.setups[s.throwIndex]!.calls.filter((c) => c.length === 1).map((c) => c[0]!).find((i) => pick(s, 90, s.setups[s.throwIndex]!.calls.findIndex((c) => c.join() === String(i)) + 1, (t) => t.in === 1 && t.called === 1, range));
    if (item === undefined) throw new Error("no called bounce here");
    await d.wait(550);
    await d.tap(objectAt(await state(d), item), { after: 800 });
    await throwIt(d, [item], (t) => t.in === 1 && t.called === 1 && !t.rim, range);
    await d.wait(700);
  });
  await ready(d);
  await d.wait(200);
  await d.clip("A slow flick falls short", async () => {
    await d.wait(500);
    const s = await state(d);
    // Slowly, straight at the bucket.
    const lean = Math.atan2(s.setups[s.throwIndex]!.bx / 256, 150);
    const slow = pick(s, HOLD + 20, 0, (t) => t.in === 0 && t.order.length === 0, [4.6, 5, 5.5], lean, lean + 0.01);
    if (!slow) throw new Error("no soft throw");
    await flick(d, { ...slow, n: 20 }, HOLD);
    await landed(d);
    await d.wait(500);
    await ready(d);
    await d.wait(350);
  });
  while ((await state(d)).setups[(await state(d)).throwIndex]!.calls.every((c) => c.length < 2)) {
    await throwIt(d, [], () => true, [10]);
    await ready(d);
  }
  await d.wait(200);
  await d.clip("Call two for the most points", async () => {
    const s = await state(d);
    const two = s.setups[s.throwIndex]!.calls.find((c) => c.length === 2)!;
    await d.wait(500);
    await d.tap(objectAt(await state(d), two[0]!), { after: 550 });
    await d.tap(objectAt(await state(d), two[1]!), { after: 700 });
    await throwIt(d, two, (t) => t.in === 1 && t.called === 1, speeds(8, 40));
    await d.wait(1000);
  });
}) satisfies Play;
