import { nsStep, nsTile, NS_INPUT_GO, type NsState } from "../../../src/lib/arcade/nightshift";
import { ns2TileRect } from "../../../src/lib/arcade/nightshift2Look.renderer";
import type { Play, Pt } from "../lib";

/** The example's first floor: up the right-hand side to the gold at (2, 8), then the left way to the exit at (7, 1). */
export default (async (d) => {
  const box = (await d.page.locator("[data-game-region] [data-game-arena]").boundingBox())!;
  const state = () => d.state<NsState>();
  /** Whether a tap `wait` ticks from now gets him to a tile unseen (`stay` ticks more on it too), and the ticks it takes. */
  const trial = (s: NsState, col: number, row: number, wait: number, stay: number): number => {
    const want = nsTile(col, row);
    let n = s;
    let there = -1;
    for (let i = 0; i < wait + 900; i++) {
      n = nsStep(n, i === wait ? { t: n.tick + 1, k: NS_INPUT_GO, a: col, b: row, c: 0, d: 0 } : null);
      if (n.seen > s.seen) return -1;
      if (n.fi !== s.fi) return i;
      if (there < 0 && n.pos === want) there = i;
      if (there >= 0 && i >= there + stay) return there;
    }
    return -1;
  };
  const tap = async (col: number, row: number) => {
    const s = await state();
    const r = ns2TileRect(s, { width: box.width, height: box.height }, nsTile(col, row));
    if (!r.inView) throw new Error(`nightshift: tile ${col},${row} is out of view`);
    const at: Pt = [box.x + r.x + r.w / 2, box.y + r.y + r.h / 2];
    await d.press(at);
    await d.step(7);
    await d.release();
  };
  const at = (col: number, row: number) => (s: NsState) => s.pos === nsTile(col, row);
  /** Waits at least `least` ticks for a clear way, taps the tile, and walks there. */
  const go = async (col: number, row: number, least = 0, stay = 60) => {
    const s = await state();
    let wait = least;
    while (trial(s, col, row, wait, stay) < 0) if (++wait > least + 700) throw new Error(`nightshift: no clear way to ${col},${row}`);
    await d.step(wait);
    await tap(col, row);
    await d.skipTo((n: NsState) => at(col, row)(n) || n.fi !== s.fi, 900);
    // The view follows him on to the tile.
    await d.step(10);
  };
  await go(6, 15);
  await go(8, 15);
  await d.wait(400);
  await d.clip("Tap a tile to walk there", async () => {
    await d.wait(600);
    await go(10, 15);
    await d.wait(700);
    await go(10, 12);
    await d.wait(700);
  });
  // The guard's light has just come round to the way ahead.
  await d.skipTo((s: NsState) => s.fTick % 192 === 150, 200);
  await d.clip("Keep out of the light", async () => {
    await go(10, 7, 90);
    await d.wait(800);
  });
  await go(6, 7);
  await go(4, 7);
  await d.wait(300);
  await d.clip("Step on the gold to take it", async () => {
    await go(2, 8, 40, 0);
    await d.wait(1200);
  });
  await go(2, 6);
  await d.clip("Then get to the exit", async () => {
    await go(2, 4, 20);
    await go(5, 1, 50);
    await go(7, 1, 15);
    await d.wait(700);
  });
  await d.wait(900);
  await d.clip("Seen? Back to the entrance", async () => {
    const s = await state();
    await d.wait(700);
    await tap(8, 15);
    await d.skipTo((n: NsState) => n.seen > s.seen, 400);
    await d.wait(2000);
  });
}) satisfies Play;
