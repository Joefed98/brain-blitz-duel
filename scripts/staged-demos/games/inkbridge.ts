import { inkAnchorDeal, inkAnchorLevel } from "../../../src/lib/arcade/inkAnchors";
import { INK_STEP_PX, type InkState } from "../../../src/lib/arcade/inkBridge";
import { bowLayout } from "../../../src/lib/arcade/inkRainbow.renderer";
import { NUDGES, readAnchorWitnesses, why, witnessLevels } from "../../ink-anchor-courses";
import { drop, type Stroke } from "../../ink-flex-courses";
import type { Play, Pt } from "../lib";

/** A line of the demo and how long its finger takes over it, ms. */
export interface DemoLine { line: Stroke; ms: number }
/** The times a line may take, the first choice first: the third is drawn off camera, so it may be quick. */
const DEMO_MS = [[1500, 1400, 1600, 1300, 1700], [1300, 1400, 1200, 1500, 1600], [900, 1000, 1100, 1200, 1300, 1400], [1500, 1400, 1600, 1300, 1700, 1800]] as const;
/**
 * A line as the Driver's finger draws it on a stage drawn at a scale of `k`: eased, a place a tick, sent every 12 px. The
 * page may round its places to whole px, from wherever the stage starts (`off`), or not at all (null). A place near a half
 * may go either way: `tip` leans each one, up to half a px, by a fixed pattern (0: none).
 */
export function driven({ from, to }: Stroke, ms: number, k: number, off: number | null, tip = 0): Stroke {
  let places = tip * 7919;
  const lean = () => (tip === 0 ? 0 : (((Math.imul(++places, 0x9e3779b1) >>> 0) % 1000) / 1000 - 0.5) * 0.98);
  const px = (v: number) => Math.round((off === null ? v : (Math.round(v * k + off) - off) / k) + lean());
  const at = (u: number) => [px(from.x + (to.x - from.x) * u), px(from.y + (to.y - from.y) * u)] as const;
  const n = Math.round((ms * 60) / 1000);
  const via: number[] = [...at(0)];
  for (let j = 1; j <= n; j++) {
    const f = j / n;
    const [x, y] = at(f < 0.5 ? 2 * f * f : 1 - (1 - f) * (1 - f) * 2);
    const far = Math.hypot(x - via.at(-2)!, y - via.at(-1)!);
    if (far >= INK_STEP_PX || (j === n && far > 0)) via.push(x, y);
  }
  return { from, to, via };
}
/**
 * The example's own proved lines for its first four levels (a spring, a stiff ramp, half a spring, one line used twice),
 * each moved a few px, and timed, so that the Driver's finger pots it surely on a stage drawn at a scale of `k`.
 */
export function demoLines(seed: number, k: number): DemoLine[] {
  const deal = inkAnchorDeal(seed);
  return witnessLevels(readAnchorWitnesses().normal[deal >> 1]!, deal & 1).slice(0, 4).map(({ spec, strokes }, i) => {
    const lvl = inkAnchorLevel(spec, "normal", i);
    const [s] = strokes as [Stroke];
    const hands = [k, k - 0.004, k + 0.004].flatMap((size) => [null, 0, 0.25, 0.5, 0.75].map((off) => ({ size, off, tip: 0 }))).concat(Array.from({ length: 16 }, (_, t) => ({ size: k, off: null, tip: t + 1 })));
    // The recording's own stage size first, however it rounds; then the sizes near it and the leaning places.
    const worth = (h: (typeof hands)[number]) => (h.size === k && h.tip === 0 ? 100 : 1);
    const most = hands.reduce((sum, h) => sum + worth(h), 0);
    let best = { line: s, ms: DEMO_MS[i]![0] as number, n: -1 };
    for (const ms of DEMO_MS[i]!)
      for (const [x, a, b] of NUDGES) {
        const line = { from: { x: s.from.x + x, y: s.from.y + a }, to: { x: s.to.x + x, y: s.to.y + b } };
        if (best.n === most || [line.from, line.to].some((p) => p.x < 0 || p.x > 390)) continue;
        // It must pot, and as the level asks, however the page rounds the finger's places.
        const drawn = hands.map((h) => driven(line, ms, h.size, h.off, h.tip));
        const n = drawn.reduce((sum, d, h) => sum + (drop(lvl, [d], 1000).result === 1 && why("normal", i, { spec, strokes: [d] }, 1000, false) === null ? worth(hands[h]!) : 0), 0);
        if (n > best.n) best = { line, ms, n };
      }
    return { line: best.line, ms: best.ms };
  });
}
const DROP = '[aria-label="Release"]';

export default (async (d) => {
  const box = (await d.page.locator("[data-game-region] [data-game-arena]").boundingBox())!;
  const at = bowLayout(box);
  const [spring, ramp, half, twice] = demoLines(d.puzzle.seed as number, at.k) as [DemoLine, DemoLine, DemoLine, DemoLine];
  const pt = ({ x, y }: { x: number; y: number }): Pt => [box.x + at.x + x * at.k, box.y + y * at.k];
  const draw = async ({ line, ms }: DemoLine, after: number) => d.drag([pt(line.from), pt(line.to)], ms, { hold: 150, end: 120, after });
  const potted = async (level: number) => {
    if (!(await d.skipTo((s: InkState) => s.level > level || s.fails > 0, 400)) || (await d.state<InkState>()).fails) throw new Error(`inkbridge: level ${level + 1} was not potted`);
  };
  await d.clip("Draw a long line under the coin", async () => {
    await d.wait(600);
    await draw(spring, 900);
  });
  await d.clip("Tap the gold button: it bounces", async () => {
    await d.wait(400);
    await d.tap(DROP, { hold: 130, after: 100 });
    await potted(0);
    await d.wait(900);
  });
  await d.wait(1200);
  await d.clip("An anchor holds the line stiff", async () => {
    await d.wait(500);
    await draw(ramp, 700);
    await d.tap(DROP, { hold: 130, after: 100 });
    await potted(1);
    await d.wait(700);
  });
  await d.wait(600);
  await draw(half, 200);
  await d.tap(DROP, { after: 100 });
  await potted(2);
  await d.wait(1600);
  await d.clip("One line: bounce, then roll", async () => {
    await d.wait(500);
    await draw(twice, 800);
    await d.tap(DROP, { hold: 130, after: 100 });
    await potted(3);
    await d.wait(800);
  });
}) satisfies Play;
