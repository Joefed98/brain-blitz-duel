/**
 * Flightpath's round ends by real play: each arrow drawn over 22 ticks, brought on to the aim that scores (flight10-oracle)
 * and loosed. The win puts all twelve in the gold; wide looses every arrow off the aim, the last into the stand; the clock
 * loss stops after seven. Mid-play is a thumb holding the bow full.
 */
import type { ArcadeInputEvent } from "../../../src/lib/arcade/engine";
import { FP_DRAW_MAX, FP_INPUT_HOLD, FP_INPUT_RELEASE, FP_READY, fpInit, fpLevelOf, fpStep, type FpState } from "../../../src/lib/arcade/flight10";
import { fpOracleAim } from "../../flight10-oracle";
import type { AuditInput, DriverCtx, FullPuzzle } from "../driver";
import type { Recipes } from "./recipe";
import { at, scoreShown, stroke } from "./sportsA";

/** `arrows` loosed, each `off` the scoring aim (quarter cm across, up) after `hold` ticks at full draw. */
function log(puzzle: FullPuzzle, arrows: number, off: (i: number) => readonly [number, number], hold = 40): AuditInput {
  const p = puzzle as unknown as { seed: number; level?: string; bullRev: number };
  let s: FpState = fpInit(p.seed, fpLevelOf(p.level), p.bullRev);
  const events: ArcadeInputEvent[] = [];
  const step = (e: { k: number; a: number; b: number; c: number } | null) => {
    const event = e ? { ...e, t: s.tick + 1, d: 0 } : null;
    s = fpStep(s, event);
    if (event) events.push(event);
  };
  while (s.arrowIndex < arrows && !s.ended) {
    if (s.phase !== FP_READY) {
      step(null);
      continue;
    }
    const [ox, oy] = off(s.arrowIndex);
    for (let k = 0; k < 26; k++) step(null);
    for (let k = 1; k <= 22; k++) step({ k: FP_INPUT_HOLD, a: Math.round((FP_DRAW_MAX * k) / 22), b: 0, c: 0 });
    const aim = fpOracleAim(s, s.tick + hold + 10) ?? { b: 0, c: 0 };
    for (let k = 1; k <= 8; k++) step({ k: FP_INPUT_HOLD, a: FP_DRAW_MAX, b: Math.round(((aim.b + ox) * k) / 8), c: Math.round(((aim.c + oy) * k) / 8) });
    for (let k = 0; k < hold; k++) step(null);
    step({ k: FP_INPUT_RELEASE, a: FP_DRAW_MAX, b: aim.b + ox, c: aim.c + oy });
    const shot = s.arrows.length;
    while (s.arrows.length === shot && !s.ended) step(null);
  }
  return { events };
}

/** Two arrows away, the third drawn full and held. */
async function drawn({ page, wait }: DriverCtx): Promise<void> {
  const from = await at(page, 0.5, 0.6);
  const to = await at(page, 0.5, 0.94);
  for (let i = 0; i < 2; i++) {
    const was = await scoreShown(page);
    await stroke(page, from, to, 450, false);
    await wait(1500);
    await page.mouse.up();
    // The arrow is in when the score moves (a 3D view on software GL takes its time over the flight).
    for (let k = 0; k < 40 && (await scoreShown(page)) === was; k++) await wait(250);
    await wait(2200);
  }
  await stroke(page, from, to, 450, false);
  await wait(900);
}

export default {
  easy: { level: "easy", play: drawn },
  expert: { level: "expert", play: drawn },
  win: { audit: (p) => log(p, 12, (i) => (i % 3 === 1 ? [18, 10] : [0, 0])) },
  "loss-clock": { audit: (p) => log(p, 7, () => [60, 30], 60) },
  "loss-wide": { audit: (p) => log(p, 12, (i) => (i === 11 ? [205, -120] : i % 2 ? [70, 40] : [-60, 50])) },
} satisfies Recipes;
