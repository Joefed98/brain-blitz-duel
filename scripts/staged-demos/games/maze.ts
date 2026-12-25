import type { Play, Pt } from "../lib";

const BEAT = 4000;
/** The way round the second gate (274), from its mouth to beyond it. */
const ROUND = [293, 294, 313, 332, 333, 314, 295];

/** The finger traces the maze's own route a cell or two ahead of the marble, which walks at its own pace. */
export default (async (d) => {
  const { solution, cols, cells, gates } = d.puzzle as { solution: number[]; cols: number; cells: number[]; gates: { cell: number; offsetMs: number }[] };
  const rows = cells.length / cols;
  const box = (await d.page.locator("[data-maze-board]").boundingBox())!;
  const at = (c: number): Pt => [box.x + (((c % cols) + 0.5) / cols) * box.width, box.y + ((Math.floor(c / cols) + 0.5) / rows) * box.height];
  const clock = () =>
    d.page.evaluate(() => {
      const p = (window as never as { __sd: { props(): { phaseStartedAt: number } } }).__sd.props();
      return Date.now() - p.phaseStartedAt;
    });
  const headIs = (cell: number, timeout: number) =>
    d.page
      .waitForFunction((c) => document.querySelector("[data-maze-garden]")?.getAttribute("data-maze-head") === String(c), cell, { polling: 16, timeout })
      .then(() => true, () => false);
  /** The marble is there, or the script stops and says where it is instead. */
  const head = async (cell: number) => {
    const there = await headIs(cell, 9000);
    const now = await d.page.evaluate(() => document.querySelector("[data-maze-garden]")?.getAttribute("data-maze-head"));
    d.log({ want: cell, head: now, clock: await clock() });
    if (!there) throw new Error(`maze: the marble is on ${now}, not ${cell}, ${await clock()} ms into the round`);
  };
  /** Waits for a moment of a gate's beat: 0 it opens, 2200 it shuts. */
  const phase = async (gate: number, ms: number) => {
    const now = (((await clock()) + gates[gate]!.offsetMs) % BEAT + BEAT) % BEAT;
    await d.wait((ms - now + BEAT) % BEAT);
  };
  /** Moves the finger that is down through the cells at an even pace, on the script's own waits. */
  const trace = async (cells: number[], perSecond: number) => {
    const steps = Math.max(1, Math.round(((cells.length - 1) * 1000) / perSecond / 40));
    for (let n = 1; n <= steps; n++) {
      const f = (n / steps) * (cells.length - 1);
      const i = Math.min(cells.length - 2, Math.floor(f));
      const [a, b] = [at(cells[i]!), at(cells[i + 1]!)];
      await d.move([a[0] + (b[0] - a[0]) * (f - i), a[1] + (b[1] - a[1]) * (f - i)]);
      await d.wait(40);
    }
  };
  /** The route's cells between two of them. */
  const way = (from: number, to: number) => solution.slice(solution.indexOf(from), solution.indexOf(to) + 1);
  /** Off screen: on to a cell, one at a time, each asked for again until the marble is there (a busy machine drops moves). */
  const go = async (cells: number[]) => {
    await d.press(at(cells[0]!));
    for (const c of cells.slice(1)) {
      const [x, y] = at(c);
      for (let n = 0; ; n++) {
        await d.move([x + (n % 2) * 2, y]);
        const there = await headIs(c, 700);
        if (there) break;
        if (n > 12) await head(c);
      }
    }
    await d.release();
  };

  // Touches are stamped with the script's waits, so each lift first waits for the marble itself (a busy machine lags).
  await d.clip("Drag along the path", async () => {
    await d.wait(700);
    await d.press(at(0));
    await d.wait(250);
    await trace(way(0, 66), 6.5);
    await d.wait(450);
    await head(66);
    await d.release();
    await d.wait(500);
  });
  await go(way(66, 69));
  await phase(0, 1300);
  await d.clip("Hold, and it goes when open", async () => {
    await d.wait(500);
    await d.press(at(69));
    await trace(way(69, 122), 6.5);
    await trace([122, 103, 102, 101], 8);
    // The gate opens 2.7 s in.
    await d.wait(1100);
    await trace([101, 120, 119, 118], 5);
    await d.wait(500);
    await head(118);
    await d.release();
    await d.wait(400);
  });
  await go(way(118, 289));
  await phase(1, 1000);
  await d.clip("Just shut? Go round", async () => {
    await d.wait(500);
    await d.press(at(289));
    await trace(way(289, 293), 6);
    await d.wait(800);
    await trace([...ROUND, 276, 277], 6);
    await d.wait(300);
    await head(277);
    await d.release();
    await d.wait(400);
  });
  await go(way(277, 351));
  await d.clip("Reach the flag", async () => {
    await d.wait(500);
    await d.press(at(351));
    await trace(way(351, 436), 6.5);
    await d.wait(400);
    await head(436);
    await d.release();
    await d.wait(1500);
  });
}) satisfies Play;
