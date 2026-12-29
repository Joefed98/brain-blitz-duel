import type { HomerunState } from "../../../src/lib/arcade/homerun";
import { homerunInningsPlan, HR5_BALL, HR5_DOUBLE, HR5_HOMER, HR5_OUT_CAUGHT, HR5_SINGLE } from "../../../src/lib/arcade/homerunInnings";
import type { Driver, Play } from "../lib";

/** The bat takes this long to the plate, so a swing that meets the ball starts this much before it (homerunInnings.ts). */
const SWING_TICKS = 6;
/** How far a finger moves before its swipe is a swing (px). */
const START_PX = 18;
const FROM = { x: 215, y: 720 };
const state = (d: Driver) => d.state<HomerunState>();

/**
 * Plays pitch `i` from 0.75 s before it is thrown until `after` ticks past its result. `swing`: a swipe `lean` degrees off
 * straight up (left is +) at `v` px a tick, started `early` ticks before the one that meets the ball.
 */
async function pitch(d: Driver, i: number, after: number, out: number, swing?: { lean: number; v: number; ticks: number; early: number }): Promise<void> {
  const inn = (await state(d)).inn!;
  if (inn.i !== i) throw new Error(`pitch ${inn.i}, not ${i}`);
  const arrive = inn.release + homerunInningsPlan(d.puzzle.seed as number, inn.level).pitches[i]!.flight;
  if (swing) {
    const start = arrive - SWING_TICKS - swing.early;
    const first = Math.ceil(START_PX / swing.v);
    const a = (swing.lean * Math.PI) / 180;
    const at = (n: number): [number, number] => [FROM.x - Math.sin(a) * swing.v * n, FROM.y - Math.cos(a) * swing.v * n];
    await d.step(start - first - 14 - (await d.tick()));
    await d.press(at(0));
    await d.step(14);
    for (let n = 1; n <= swing.ticks; n++) {
      await d.move(at(n));
      if (n < swing.ticks) await d.step();
    }
    await d.release();
  }
  await d.skipTo((s) => s.inn.i > i, 240);
  const hit = (await state(d)).inn!.hits.at(-1)!;
  d.log(`pitch ${i}`, hit);
  if (hit.out !== out) throw new Error(`pitch ${i}: ${hit.out}, not ${out}`);
  await d.step(after);
}
/** On to just before pitch `i`, letting those before it go. */
async function before(d: Driver, i: number): Promise<void> {
  for (;;) {
    const s = await state(d);
    if (s.inn!.i >= i) return void (await d.step(Math.max(0, s.inn!.release - 45 - s.tick)));
    await d.step(8);
  }
}

export default (async (d) => {
  await before(d, 1);
  await d.clip("Swipe as the ball arrives", () => pitch(d, 1, 110, HR5_DOUBLE, { lean: 14, v: 10, ticks: 15, early: 0 }));
  await before(d, 3);
  await d.clip("Leave balls outside the box", () => pitch(d, 3, 70, HR5_BALL));
  await before(d, 5);
  await d.clip("Chase one and it’s an out", () => pitch(d, 5, 100, HR5_OUT_CAUGHT, { lean: 4, v: 10, ticks: 15, early: 0 }));
  await before(d, 7);
  await d.clip("A faster swipe hits further", () => pitch(d, 7, 110, HR5_HOMER, { lean: -25, v: 42, ticks: 8, early: 0 }));
  // The innings' last pitch, its bell, and what the board says between innings.
  await before(d, 8);
  await d.clip("Outs left pay at the bell", () => pitch(d, 8, 145, HR5_SINGLE, { lean: 0, v: 10, ticks: 15, early: 0 }));
}) satisfies Play;
