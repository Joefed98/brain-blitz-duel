import { FP_FLY, FP_INPUT_RELEASE, FP_READY, FP_SHOW, fpStep, type FpArrow, type FpState } from "../../../src/lib/arcade/flight10";
import { FP_AIM_GAIN, fpDrawPx } from "../../../src/lib/arcade/flightLayout";
import { fpBarHeight } from "../../../src/lib/arcade/flight10.renderer";
import type { Driver, Play, Pt } from "../lib";

const FROM: Pt = [195, 470];
/** A full draw's pull (px). */
const FULL = fpDrawPx(792 - fpBarHeight(792));
const state = (d: Driver) => d.state<FpState>();

/** Where the arrow meets the target if the finger lifts on tick `t`. */
function shot(from: FpState, t: number, aimX = from.aimX): FpArrow {
  let s = from;
  while (s.tick < t - 1) s = fpStep(s, null);
  s = fpStep(s, { t, k: FP_INPUT_RELEASE, a: s.drawV, b: aimX, c: s.aimY, d: 0 });
  while (s.phase === FP_FLY) s = fpStep(s, null);
  return s.arrows[s.arrows.length - 1]!;
}
/** Lifts on the best tick from `from` to `to` ticks from now. */
async function lift(d: Driver, from: number, to: number, worth: (a: FpArrow) => number): Promise<void> {
  const s = await state(d);
  let best = from;
  let most = -Infinity;
  for (let i = from; i <= to; i++) {
    const v = worth(shot(s, s.tick + i));
    if (v > most) [most, best] = [v, i];
  }
  d.log(`lift in ${best}`, shot(s, s.tick + best));
  await d.step(best - 1);
  await d.release();
  await d.step();
  await d.skipTo((x) => x.phase === FP_SHOW, 120);
}
async function pull(d: Driver, ms = 700): Promise<void> {
  await d.press(FROM);
  await d.wait(180);
  await d.glide([FROM[0], FROM[1] + FULL], ms);
}
const ready = (d: Driver) => d.skipTo((s) => s.phase === FP_READY, 120);
const off = (a: FpArrow) => Math.hypot(a.lx, a.ly);

export default (async (d) => {
  // A touch with no pull: the game's own opening hint goes, and no arrow is spent.
  await d.press(FROM);
  await d.step(2);
  await d.release();
  await d.wait(900);
  await d.clip("Pull down, lift to shoot", async () => {
    await d.wait(500);
    await pull(d);
    // In the rings, not the middle.
    await lift(d, 12, 40, (a) => -Math.abs(a.ring - 8));
    await d.wait(550);
  });
  await ready(d);
  await d.wait(250);
  await d.clip("Hold still to steady", async () => {
    await d.wait(500);
    await pull(d);
    await lift(d, 85, 112, (a) => -off(a));
    await d.wait(550);
  });
  await ready(d);
  await d.wait(250);
  await d.clip("Too long and it shakes", async () => {
    await d.wait(400);
    await pull(d, 550);
    await lift(d, 200, 250, off);
    await d.wait(550);
  });
  await ready(d);
  await d.wait(250);
  await d.clip("Aim off for the wind", async () => {
    await d.wait(800);
    await pull(d, 600);
    await d.wait(450);
    const s = await state(d);
    // As far to the left as the wind will carry it right.
    const drift = shot(s, s.tick + 60).lx - shot({ ...s, setup: { ...s.setup, arrows: s.setup.arrows.map((a) => ({ ...a, wind: 0 })) } }, s.tick + 60).lx;
    await d.glide([FROM[0] - drift / 64 / FP_AIM_GAIN, FROM[1] + FULL], 650);
    await lift(d, 40, 75, (a) => -off(a));
    await d.wait(700);
  });
}) satisfies Play;
