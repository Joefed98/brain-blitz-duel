import type { SkylineState } from "../../../src/lib/arcade/skyline";
import { THR, throwRoof, throwSits, throwWidth } from "../../../src/lib/arcade/skylineThrow";
import { landings } from "../../skyline-throw-players";
import type { Play, Pt } from "../lib";

const PX = 256;

/** skylineRev 16, the thrown floor. One tap anywhere: the thumb taps low at the right, off the tower and the crane. */
export default (async (d) => {
  const box = (await d.page.locator("[data-game-region] [data-game-arena]").boundingBox())!;
  const thumb: Pt = [box.x + box.width * 0.84, box.y + box.height * 0.8];
  const now = async () => d.state<SkylineState>();
  /** Runs on until the crane has a floor ready, `after` ticks after it came in. */
  const ready = (after: number) => d.skipTo((s: SkylineState) => s.thr!.mode === 0 && s.thr!.hang >= after, 500);
  const tap = async () => {
    await d.press(thumb);
    await d.step(6);
    await d.release();
  };
  /** Lets the floor go so that it stops with `over` px past an edge (+ right, − left), or wholly on the roof (0). */
  const lay = async (over: number) => {
    for (let n = 0; n < 400; n++) {
      const s = await now();
      const t = s.thr!;
      const at = landings(s, 2, { wind: 1, sway: 1 }, true)[0]!.at;
      if (t.mode === 0 && t.hang >= THR.lower && !Number.isNaN(at)) {
        const q = throwSits(t, t.i, Math.round(at - throwWidth(t.plan, t.i) / 2));
        const side = over > 0 ? q.right - q.left : q.left - q.right;
        if (over === 0 ? q.left === 0 && q.right === 0 : Math.abs(side / PX - Math.abs(over)) < 7) return tap();
      }
      await d.step(1);
    }
    throw new Error("no such throw");
  };
  const settled = () => d.skipTo((s: SkylineState) => s.thr!.mode === 0, 200);
  await d.step(4);
  await d.clip("Tap to let the floor go", async () => {
    await d.step(30);
    await lay(0);
    await d.wait(1500);
  });
  await settled();
  await ready(0);
  await d.clip("Hang one over: the tower tips", async () => {
    await ready(24);
    await lay(34);
    await settled();
    await d.wait(500);
  });
  await d.clip("Hang the next the other way", async () => {
    const t = (await now()).thr!;
    // The pull it has to answer, at this floor's own weight.
    const k = t.plan.floors[t.i * 2 + 1]!;
    await lay(-Math.round(Math.abs(t.lean!.pull) / THR.tip[k]!));
    await settled();
    await d.wait(1300);
  });
  await lay(0);
  await settled();
  await ready(0);
  await d.clip("Miss and a lamp goes out", async () => {
    await ready(20);
    await d.skipTo((s: SkylineState) => { const at = landings(s, 2, { wind: 1, sway: 1 }, true)[0]!.at; const r = throwRoof(s.thr!); return at > r.r + 20 * PX || at < r.l - 20 * PX; }, 400);
    await tap();
    await d.wait(4000);
  });
}) satisfies Play;
