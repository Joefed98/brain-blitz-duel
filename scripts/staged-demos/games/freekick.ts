import { FK8_AIM, FK8_FLIGHT, FK8_INPUT_LINE, FK8_OUT_GOAL, FK8_OUT_SAVED, FK8_SETTLE, fk8KickOf, fk8MeetTick, fk8Step, fk10Corner, type Fk8State } from "../../../src/lib/arcade/freekickV8";
import { fk8BallPx, fk8Camera, fk8Px, fk8View } from "../../../src/lib/arcade/freekickV8.view";
import { fk11Read, fk11Tip } from "../../../src/lib/arcade/freekickV11.view";
import type { Driver, Play, Pt } from "../lib";

/** The pitch's box on the recording screen. */
const TOP = 52;
const PITCH_H = 792;
const MS = 1000 / 60;
/** The finger's ticks at rest on the ball, and at the line's end before it lifts. */
const DOWN = 14;
const REST = 16;

/** A drawn shot: where it crosses the goal (mm across and up), how far its middle bows right (px), how many ticks it takes. */
interface Line {
  x: number;
  y: number;
  bow: number;
  ticks: number;
}
const path = (s: Fk8State, f: Line): Pt[] => {
  const ball = fk8BallPx(s);
  const tip = fk11Tip(ball, fk8Px(fk8Camera(s), f.x, f.y, 0));
  const len = Math.hypot(tip.x - ball.x, tip.y - ball.y);
  return Array.from({ length: f.ticks + 1 }, (_, n) => {
    const u = n / f.ticks;
    const b = f.bow * 4 * u * (1 - u);
    return [Math.round(ball.x + (tip.x - ball.x) * u - ((tip.y - ball.y) / len) * b), Math.round(ball.y + (tip.y - ball.y) * u + ((tip.x - ball.x) / len) * b)];
  });
};
/** What a line does when it lifts on tick `lift` (the stage's own reading of the finger), by the sim. */
function shoot(from: Fk8State, f: Line, lift = from.tick + 60): { done: Fk8State; fly: NonNullable<Fk8State["fly"]>; bend: number } | null {
  fk8View.h = PITCH_H;
  let s = from;
  while (s.tick < lift - 1 && s.phase !== FK8_SETTLE) s = fk8Step(s, null);
  const line = fk11Read(s, path(from, f).map(([x, y], n) => ({ x, y, at: n * MS })));
  if (!line) return null;
  s = fk8Step(s, { t: s.tick + 1, k: FK8_INPUT_LINE, ...line });
  let fly = s.fly;
  for (let n = 0; n < 400 && s.phase !== FK8_SETTLE; n++) {
    s = fk8Step(s, null);
    if (s.fly) fly = s.fly;
  }
  return fly ? { done: s, fly, bend: line.c } : null;
}
type Shot = NonNullable<ReturnType<typeof shoot>>;
/** The line the test likes best, if it likes its neighbours (a little left, right, higher, lower) too. */
function choose(s: Fk8State, lines: Line[], worth: (shot: Shot) => number, lift?: number): Line {
  let best: Line | null = null;
  let most = 0;
  const rate = (f: Line) => {
    const shot = shoot(s, f, lift);
    return shot ? worth(shot) : 0;
  };
  for (const f of lines) {
    let v = rate(f);
    if (v <= most) continue;
    for (const [dx, dy] of [[-90, 0], [90, 0], [0, 90], [0, -60]] as const) v = Math.min(v, rate({ ...f, x: f.x + dx, y: Math.max(0, f.y + dy) }));
    if (v > most) [most, best] = [v, f];
  }
  if (!best) throw new Error(`no line for kick ${s.k}`);
  return best;
}
const lines = (xs: number[], ys: number[], bows: number[], ticks = [26]): Line[] => xs.flatMap((x) => ys.flatMap((y) => bows.flatMap((bow) => ticks.map((t) => ({ x, y, bow, ticks: t })))));
const WIDE = [-2900, -2500, -2000, -1400, 1400, 2000, 2500, 2900];
const ACROSS = Array.from({ length: 23 }, (_, i) => -3300 + i * 300);
const goal = ({ fly }: Shot) => fly.out === FK8_OUT_GOAL;
const on = (side: number) => (shot: Shot) => (goal(shot) && shot.fly.cx * side > 900 ? 1 + Math.abs(shot.fly.cx) / 4000 : 0);
const saved = (side: number) => (shot: Shot) => (shot.fly.out === FK8_OUT_SAVED && shot.fly.cx * side > 900 ? 1 + Math.abs(shot.fly.cx) / 4000 : 0);

const state = (d: Driver) => d.state<Fk8State>();
const page = ([x, y]: Pt): Pt => [x, y + TOP];
const aiming = (d: Driver) => d.skipTo((s) => s.phase === FK8_AIM && !s.cue, 260);

/** Puts the finger on the ball, draws the line, rests at its end and lifts; then on until the kick is over. */
async function draw(d: Driver, at: Fk8State, f: Line): Promise<void> {
  const pts = path(at, f);
  await d.press(page(pts[0]!));
  await d.step(DOWN);
  for (const p of pts.slice(1)) {
    await d.move(page(p));
    await d.step();
  }
  await d.step(REST);
  await d.release();
  await d.step(2);
  await d.skipTo((s) => s.phase === FK8_SETTLE, 300);
  const s = await state(d);
  d.log(`kick ${s.k}`, f, s.res);
}

/** Nothing is drawn while recording (only touches and inputs are kept), so the 3D view's painting is left out: it is most of the time. */
const unpainted = (d: Driver) =>
  d.page.evaluate(() => {
    const gl = WebGL2RenderingContext.prototype as unknown as Record<string, unknown>;
    for (const name of ["drawElements", "drawArrays", "drawElementsInstanced", "drawArraysInstanced"]) gl[name] = () => undefined;
  });

/** freekickRev 11: the shot is a line drawn from the ball; its end is where the ball goes, its bow the bend, and a lift shoots. */
export default (async (d) => {
  await unpainted(d);
  fk8View.h = PITCH_H;
  // A first kick off the clips: the game's own opening hint goes with it.
  await aiming(d);
  let s = await state(d);
  await draw(d, s, choose(s, lines(WIDE, [1500, 1000, 1900], [0]), (x) => (goal(x) ? 1 : 0)));

  await aiming(d);
  s = await state(d);
  let f = choose(s, lines(WIDE, [1900, 1500, 1100], [0]), (x) => Math.max(on(1)(x), on(-1)(x)));
  await d.clip("Draw from the ball to the goal", async () => {
    await d.step(25);
    await draw(d, s, f);
    await d.step(62);
  });

  await aiming(d);
  s = await state(d);
  f = choose(s, lines(WIDE, [1900, 1600], [-46, -36, 36, 46]), (x) => (goal(x) && fk10Corner(fk8KickOf(s), x.fly) ? 1 + Math.abs(x.bend) / 300 : 0));
  await d.clip("Bow the line to bend it", async () => {
    await d.step(25);
    await draw(d, s, f);
    await d.step(66);
  });

  await aiming(d);
  s = await state(d);
  // Under the one who jumps, or round the end of the wall: a narrow way, so every line along the grass is tried.
  f = choose(s, lines(ACROSS, [60, 200], [0, -20, 20, -40, 40, -60, 60], [14, 20, 26]), (x) => (x.fly.cy < 700 ? Math.max(on(1)(x), on(-1)(x)) : 0));
  await d.clip("End it low: the ball stays low", async () => {
    await d.step(25);
    await draw(d, s, f);
    await d.step(62);
  });
  const side = Math.sign((await state(d)).res!.k1 || 1);

  await aiming(d);
  s = await state(d);
  // He leans to the side the last one went: the same side again is saved.
  f = choose(s, lines(ACROSS, [1500, 1100, 700], [0, -36, 36], [26, 34]), saved(side));
  await d.clip("Same side twice, he saves it", async () => {
    await d.step(25);
    await draw(d, s, f);
    await d.step(62);
  });

  await aiming(d);
  await d.clip("Lift as the gold ring closes", async () => {
    await d.step(20);
    await d.tap('[data-mode="pass"]');
    await d.skipTo((x) => x.mode === 1, 30, 1);
    s = await state(d);
    const meet = fk8MeetTick(s);
    const best = choose(s, lines(WIDE, [1900, 1500, 1100], [0]), (x) => Math.max(on(1)(x), on(-1)(x)), meet);
    await d.step(meet - s.tick - DOWN - best.ticks - REST - 1);
    await draw(d, s, best);
    await d.step(62);
  });
}) satisfies Play;
