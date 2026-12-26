import { FlickMeter } from "../../../src/lib/arcade/flick";
import { FK10_AIM_MAX, FK10_DIR_MAX, FK10_SPEED_MAX, FK10_SPEED_MIN, fk10Pack, type Fk10Fly } from "../../../src/lib/arcade/freekickV10";
import {
  FK8_AIM,
  FK8_FLIGHT,
  FK8_INPUT_FLICK,
  FK8_OUT_GOAL,
  FK8_OUT_SAVED,
  FK8_SETTLE,
  fk10Corner,
  fk10Finish,
  fk8KickOf,
  fk8MeetTick,
  fk8Step,
  type Fk8State,
} from "../../../src/lib/arcade/freekickV8";
import { FK8_W, fk10Direction, fk10Read, fk8BallPx, fk8View } from "../../../src/lib/arcade/freekickV8.view";
import type { Driver, Play, Pt } from "../lib";

/** The pitch's box on the recording screen. */
const TOP = 52;
const PITCH_H = 792;
const MS = 1000 / 60;
/** The finger's ticks from its first move to its lift. */
const TICKS = 11;

/** A flick: how far below the ball's middle it starts (px), its lean (degrees, right is +), its length, how far its middle bows right (px). */
export interface Flick {
  low: number;
  lean: number;
  len: number;
  bow: number;
}
const path = (s: Fk8State, f: Flick): { x: number; y: number }[] => {
  const ball = fk8BallPx(s);
  const a = (f.lean * Math.PI) / 180;
  const [ux, uy] = [Math.sin(a), -Math.cos(a)];
  return Array.from({ length: TICKS + 1 }, (_, n) => {
    const u = n / TICKS;
    const side = f.bow * 4 * u * (1 - u);
    return { x: Math.round(ball.x + ux * f.len * u - uy * side), y: Math.round(ball.y + f.low + uy * f.len * u + ux * side) };
  });
};
/** The shot flick `f` makes when it lifts at `s` (the stage's own reading of a finger, freekickV8Stage.tsx), and where it ends. */
export function kick(s: Fk8State, f: Flick): Fk10Fly | null {
  fk8View.h = PITCH_H;
  const pts = path(s, f);
  const meter = new FlickMeter();
  meter.start(pts[0]!.x, pts[0]!.y, 0);
  pts.slice(1).forEach((p, i) => meter.move(p.x, p.y, (i + 1) * MS));
  const speed = Math.round((meter.lift(TICKS * MS)!.speed / FK8_W) * 1000);
  const read = fk10Read(fk8BallPx(s), pts);
  if (!read || read.dy >= 0 || speed < FK10_SPEED_MIN) return null;
  const a = fk10Direction(s, read.dx, read.dy);
  if (Math.abs(a) > Math.min(FK10_DIR_MAX, FK10_AIM_MAX * 2)) return null;
  const n = fk8Step(s, { t: s.tick + 1, k: FK8_INPUT_FLICK, a, b: Math.min(FK10_SPEED_MAX, speed), c: fk10Pack(read.low, read.side), d: read.curve });
  return n.fly ? fk10Finish(n.fly, fk8KickOf(s), s.level) : null;
}
/** The first flick the test likes whose neighbours (a little left, right, longer, shorter) it likes too, best `worth` first. */
export function choose(s: Fk8State, flicks: Flick[], worth: (f: Fk10Fly) => number): Flick {
  let best: Flick | null = null;
  let most = 0;
  for (const f of flicks) {
    const each = [f, { ...f, lean: f.lean - 1 }, { ...f, lean: f.lean + 1 }, { ...f, len: f.len - 6 }, { ...f, len: f.len + 6 }].map((g) => {
      const fly = kick(s, g);
      return fly ? worth(fly) : 0;
    });
    const v = Math.min(...each);
    if (v > most) [most, best] = [v, f];
  }
  if (!best) throw new Error(`no flick for kick ${s.k}`);
  return best;
}
const range = (a: number, b: number, by: number) => Array.from({ length: Math.floor((b - a) / by) + 1 }, (_, i) => a + i * by);
const flicks = (lows: number[], bows: number[], lens = [190, 230, 270]): Flick[] =>
  lows.flatMap((low) => bows.flatMap((bow) => lens.flatMap((len) => range(-34, 34, 1).map((lean) => ({ low, lean, len, bow })))));
export const LOW = [30, 26, 22, 18, 14];
/** The top of the ball: from its middle the strike still rises into the wall. */
export const TOPS = [-17, -20];
export { flicks };

const goal = (f: Fk10Fly) => f.out === FK8_OUT_GOAL;
/** Clear of the keeper and the frame: a goal `side` of the middle. */
export const over = (side: number) => (f: Fk10Fly) => (goal(f) && !f.under && f.cx * side > 900 ? 1 + f.cy / 4000 : 0);
export const bent = (s: Fk8State) => (f: Fk10Fly) => (goal(f) && fk10Corner(fk8KickOf(s), f) ? 1 + Math.abs(f.spin) / 100 : 0);
export const under = (side: number) => (f: Fk10Fly) => (goal(f) && f.under && f.cx * side > 1200 ? 1 : 0);
export const saved = (side: number) => (f: Fk10Fly) => (f.out === FK8_OUT_SAVED && f.cx * side > 1200 ? 1 + Math.abs(f.cx) / 4000 : 0);

const state = (d: Driver) => d.state<Fk8State>();
const page = (p: { x: number; y: number }): Pt => [p.x, p.y + TOP];
const aiming = (d: Driver) => d.skipTo((s) => s.phase === FK8_AIM, 200);

/** Puts the finger down where the flick starts, waits `hold` ticks and flicks. */
async function flick(d: Driver, at: Fk8State, f: Flick, hold = 16): Promise<void> {
  const pts = path(at, f);
  await d.press(page(pts[0]!));
  await d.step(hold);
  for (let n = 1; n <= TICKS; n++) {
    await d.move(page(pts[n]!));
    if (n < TICKS) await d.step();
  }
  await d.release();
  await d.step(2);
  await d.skipTo((s) => s.phase !== FK8_FLIGHT, 240);
  const s = await state(d);
  d.log(`kick ${s.k}`, f, s.res);
}
async function plan(d: Driver, list: Flick[], worth: (s: Fk8State) => (f: Fk10Fly) => number): Promise<{ s: Fk8State; f: Flick }> {
  const s = await state(d);
  return { s, f: choose(s, list, worth(s)) };
}
const sideOf = async (d: Driver) => Math.sign((await state(d)).res!.k1 || 1);

/** Nothing is drawn while recording (only touches and inputs are kept), so the 3D view's painting is left out: it is most of the time. */
const unpainted = (d: Driver) =>
  d.page.evaluate(() => {
    const gl = WebGL2RenderingContext.prototype as unknown as Record<string, unknown>;
    for (const name of ["drawElements", "drawArrays", "drawElementsInstanced", "drawArraysInstanced"]) gl[name] = () => undefined;
  });

export default (async (d) => {
  await unpainted(d);
  fk8View.h = PITCH_H;
  // A first kick off the clips: the game's own opening hint goes with it.
  await aiming(d);
  let p = await plan(d, flicks(LOW, [0]), () => (f) => (goal(f) ? 1 : 0));
  await flick(d, p.s, p.f);

  await aiming(d);
  p = await plan(d, flicks(LOW, [0]), () => (f) => Math.max(over(1)(f), over(-1)(f)));
  await d.clip("Flick through the ball", async () => {
    await d.step(25);
    await flick(d, p.s, p.f, 20);
    await d.step(62);
  });

  await aiming(d);
  p = await plan(d, flicks([30, 22, 14], [-60, -45, -32, 32, 45, 60]), bent);
  await d.clip("Curve the flick to bend it", async () => {
    await d.step(25);
    await flick(d, p.s, p.f, 20);
    await d.step(66);
  });

  await aiming(d);
  p = await plan(d, flicks(TOPS, [0], [150, 170, 190]), () => (f) => Math.max(under(1)(f), under(-1)(f)));
  await d.clip("Start high on it: it stays low", async () => {
    await d.step(25);
    await flick(d, p.s, p.f, 20);
    await d.step(62);
  });
  const side = await sideOf(d);

  await aiming(d);
  p = await plan(d, flicks(LOW, [0, -32, 32]), () => (f) => (goal(f) && f.cx * side > 900 ? 1 + Math.abs(f.cx) / 4000 : 0));
  await d.clip("Same side twice, he saves it", async () => {
    await d.step(15);
    await flick(d, p.s, p.f, 12);
    await aiming(d);
    p = await plan(d, flicks(LOW, [0]), () => saved(side));
    await d.step(8);
    await flick(d, p.s, p.f, 12);
    await d.step(60);
  });

  await aiming(d);
  await d.clip("Flick as the gold ring closes", async () => {
    await d.step(20);
    await d.tap('[data-mode="pass"]');
    await d.skipTo((s) => s.mode === 1, 30, 1);
    let s = await state(d);
    const meet = fk8MeetTick(s);
    const now = s.tick;
    while (s.tick < meet - 1) s = fk8Step(s, null);
    const f = choose(s, flicks(LOW, [0]), (g) => Math.max(over(1)(g), over(-1)(g)));
    await d.step(meet - now - TICKS - 20);
    await flick(d, s, f, 20);
    await d.step(62);
  });
  if ((await state(d)).phase !== FK8_SETTLE) d.log("the last kick ran past its result");
}) satisfies Play;
