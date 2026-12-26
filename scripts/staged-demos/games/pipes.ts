import type { Play } from "../lib";
import { pipeTree } from "../../pipeline-valve-bank";

/** The water runs on the round's clock, a layer each 1.5 s, and comes on by itself at 35 s (pipesRev 7). */
export default (async (d) => {
  const { tiles, solution, source, cols, rows } = d.puzzle as { tiles: { sides: number }[]; solution: number[]; source: number; cols: number; rows: number };
  const { depth } = pipeTree(solution, source, cols, rows);
  const quarter = (m: number) => ((m << 1) | (m >> 3)) & 15;
  const cell = (i: number) => `[data-pipe-cell="${i}"]`;
  /** Quarter turns to the answer: 1 or 2 right, or -1 for one left. */
  const need = (i: number) => {
    let m = tiles[i]!.sides;
    for (const t of [0, 1, 2, -1]) {
      if (m === (solution[i]! & 15)) return t;
      m = quarter(m);
    }
    return 0;
  };
  const done = new Set<number>();
  /** The time since the valve opened, in the waits asked for: the recording is stamped with those. */
  let gone = 0;
  const wait = async (ms: number) => {
    await d.wait(ms);
    gone += ms;
  };
  const since = async (ms: number) => {
    if (ms > gone) await wait(ms - gone);
  };
  const turn = async (i: number, hold: number, after: number) => {
    const n = done.has(i) ? 0 : need(i);
    done.add(i);
    for (let k = 0; k < Math.abs(n); k++) {
      await d.press(cell(i), n > 0 ? 0.78 : 0.22);
      await wait(hold);
      await d.release();
      await wait(after);
    }
  };
  /** The pipes `from` to `to` layers from the valve, in the order the water comes. */
  const layers = (from: number, to: number) => [...depth].filter(([, k]) => k >= from && k <= to).sort((a, b) => a[1] - b[1] || a[0] - b[0]).map(([i]) => i);
  const roundMs = () => d.page.evaluate(() => Date.now() - (window as unknown as { __sd: { props(): { phaseStartedAt: number } } }).__sd.props().phaseStartedAt);
  const near = layers(1, 5);
  const right = near.find((i) => need(i) === 1)!, left = near.find((i) => need(i) === -1)!;
  await d.clip("Tap right or left to turn it", async () => {
    await d.wait(500);
    await turn(right, 110, 1000);
    await turn(left, 110, 1200);
  });
  for (const i of layers(1, 3)) await turn(i, 15, 15);
  await d.wait(300);
  await d.clip("Tap the red valve for water", async () => {
    await d.wait(500);
    await d.press(cell(source));
    await d.wait(90);
    await d.release();
    gone = 0;
    await since(2500);
  });
  await d.clip("Stay ahead of the water", async () => {
    await since(2700);
    const ahead = layers(4, 5).filter((i) => !done.has(i) && need(i));
    for (const i of ahead) await turn(i, 110, 450);
    await since(7300);
  });
  await d.clip("An open end spills it all", async () => {
    await since(10_700);
  });
  await since(12_300);
  const last = layers(10, 99).at(-1)!;
  for (const i of layers(6, 99)) if (i !== last) await turn(i, 15, 15);
  await d.wait(Math.max(0, 32_400 - (await roundMs())));
  const at = await roundMs();
  await d.clip("It opens by itself at 35 seconds", async () => {
    await d.wait(36_300 - at);
  });
  await d.wait(Math.max(0, 47_000 - (await roundMs())));
  await d.clip("Fill every pipe to finish", async () => {
    await d.wait(700);
    await turn(last, 110, 0);
    await d.wait(4200);
  });
}) satisfies Play;
