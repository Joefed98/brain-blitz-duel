import { FP_DRAW, FP_FLY, FP_INPUT_RELEASE, FP_READY, FP_SHOW, fpLevelSettings, fpStep, BULLSEYE_REV_TRUE, type FpArrow, type FpState } from "../../../src/lib/arcade/flight10";
import { FP_AIM_GAIN } from "../../../src/lib/arcade/flightLayout";
import type { Driver, Play, Pt } from "../lib";

/** Where the thumb lands: under the face, clear of the dot. */
const FROM: Pt = [195, 560];
/** How fast the thumb drags (px a tick): slow enough that the ring goes on closing. */
const SLOW = 2.5;
const state = (d: Driver) => d.state<FpState>();
type Aim = { x: number; y: number };

/** Where the arrow meets the target if the finger lifts on tick `t` with the aim at `a`. */
function shot(from: FpState, t: number, a: Aim): FpArrow {
  let s = from;
  while (s.tick < t - 1) s = fpStep(s, null);
  s = fpStep(s, { t, k: FP_INPUT_RELEASE, a: s.drawV, b: a.x, c: a.y, d: 0 });
  while (s.phase === FP_FLY) s = fpStep(s, null);
  return s.arrows[s.arrows.length - 1]!;
}
const off = (a: FpArrow) => Math.hypot(a.lx, a.ly);

/** Presses, and once the bow is drawn drags the dot to where an arrow let go about `ahead` ticks from now lands in the middle. */
async function aim(d: Driver, ahead: number): Promise<void> {
  await d.press(FROM);
  await d.wait(450);
  const s = await state(d);
  if (s.phase !== FP_DRAW) throw new Error("the bow is not drawn");
  // The dot's mean place over a few ticks round then: the wobble is not aimed at.
  let [x, y, n] = [0, 0, 0];
  for (let t = ahead - 24; t <= ahead + 24; t += 4, n++) {
    const a = shot(s, s.tick + t, { x: s.aimX, y: s.aimY });
    x += a.lx;
    y += a.ly;
  }
  const [dx, dy] = [-x / n / 64 / FP_AIM_GAIN, y / n / 64 / FP_AIM_GAIN];
  const px = Math.hypot(dx, dy);
  d.log(`drags ${Math.round(dx)},${Math.round(dy)}`);
  await d.glide([FROM[0] + dx, FROM[1] + dy], Math.max(350, (px / SLOW) * (1000 / 60)));
}
/** Lifts on the best tick from `from` to `to` ticks from now. */
async function lift(d: Driver, from: number, to: number, worth: (a: FpArrow) => number): Promise<void> {
  const s = await state(d);
  let best = from;
  let most = -Infinity;
  for (let i = from; i <= to; i++) {
    const v = worth(shot(s, s.tick + i, { x: s.aimX, y: s.aimY }));
    if (v > most) [most, best] = [v, i];
  }
  d.log(`lift in ${best}`, shot(s, s.tick + best, { x: s.aimX, y: s.aimY }));
  await d.step(best - 1);
  await d.release();
  await d.step();
  await d.skipTo((x) => x.phase === FP_SHOW, 120);
}
const ready = (d: Driver) => d.skipTo((s) => s.phase === FP_READY, 120);

/** bullRev 12: a press draws the bow by itself, its drag moves the dot, and the arrow strikes where the dot is at the lift. */
export default (async (d) => {
  const L = fpLevelSettings("normal", BULLSEYE_REV_TRUE);
  // A touch too short to draw the bow: the game's own opening hint goes, and no arrow is spent.
  await d.press(FROM);
  await d.step(2);
  await d.release();
  await d.wait(900);
  await d.clip("Drag to aim, lift to shoot", async () => {
    await d.wait(500);
    await aim(d, 50);
    // In the rings, not the middle.
    await lift(d, 6, 30, (a) => -Math.abs(a.ring - 8));
    await d.wait(550);
  });
  await ready(d);
  await d.wait(250);
  await d.clip("Hold still to steady", async () => {
    await d.wait(500);
    await aim(d, 110);
    await lift(d, 70, 105, (a) => -off(a));
    await d.wait(550);
  });
  await ready(d);
  await d.wait(250);
  await d.clip("Too long and it shakes", async () => {
    await d.wait(400);
    await aim(d, 110);
    // The green is spent, and the ring is wide open again.
    await lift(d, L.breath + 85, L.breath + 110, off);
    await d.wait(550);
  });
  await ready(d);
  await d.wait(250);
  await d.clip("Wind leans the dot: drag it back", async () => {
    await d.wait(700);
    await aim(d, 110);
    await lift(d, 45, 85, (a) => -off(a));
    await d.wait(700);
  });
}) satisfies Play;
