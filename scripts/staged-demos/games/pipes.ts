import type { Play } from "../lib";

/** The water runs on the round's clock, a layer a second: every pipe is right by the time it comes but the one that spills. */
export default (async (d) => {
  const { tiles, solution } = d.puzzle as { tiles: { sides: number }[]; solution: number[] };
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
  const turn = async (i: number, hold: number, after: number) => {
    const n = need(i);
    for (let k = 0; k < Math.abs(n); k++) {
      await d.press(cell(i), n > 0 ? 0.78 : 0.22);
      await wait(hold);
      await d.release();
      await wait(after);
    }
  };
  const ahead = [37, 38, 39];
  const later = [40, 41, 47, 48];
  const last = 43;
  /** The time since the valve opened, in the waits asked for: the recording is stamped with those. */
  let gone = 0;
  const wait = async (ms: number) => {
    await d.wait(ms);
    gone += ms;
  };
  const since = async (ms: number) => {
    if (ms > gone) await wait(ms - gone);
  };
  const open = async () => {
    await d.press(cell(15));
    await d.wait(90);
    await d.release();
    gone = 0;
  };
  await d.clip("Tap right or left to turn it", async () => {
    await d.wait(700);
    await turn(23, 110, 1200);
    await turn(22, 110, 1400);
  });
  for (let i = 0; i < 49; i++) if (![15, 22, 23, last, ...ahead, ...later].includes(i)) await turn(i, 15, 15);
  await d.wait(600);
  await d.clip("Tap the red valve for water", async () => {
    await d.wait(700);
    await open();
    await since(3300);
  });
  await d.clip("Stay ahead of the water", async () => {
    await since(3700);
    for (const [k, i] of ahead.entries()) {
      await since(3700 + k * 1000);
      await turn(i, 110, 0);
    }
    await since(7700);
  });
  await d.clip("An open end spills it all", async () => {
    await since(13_300);
  });
  for (const i of later) await turn(i, 15, 15);
  await d.wait(400);
  await open();
  await since(8800);
  await d.clip("Fill every pipe to finish", async () => {
    await since(9500);
    await turn(last, 110, 0);
    await since(14_000);
  });
}) satisfies Play;
