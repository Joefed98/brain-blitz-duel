import type { Play } from "../lib";
import { bridgePairs } from "../../../src/lib/duel/bridges";

export default (async (d) => {
  const { islands, size, solution } = d.puzzle as { islands: { cell: number; n: number }[]; size: number; solution: number[] };
  const pairs = bridgePairs(islands, size);
  const isle = (cell: number) => d.pt(`[data-island="${islands.findIndex((i) => i.cell === cell)}"]`);
  const lay = async (a: number, b: number, ms: number, after: number) => d.drag([await isle(a), await isle(b)], ms, { hold: ms > 200 ? 130 : 0, end: ms > 200 ? 80 : 0, after });
  await d.clip("Drag to build, again to double", async () => {
    await d.wait(700);
    await lay(0, 4, 750, 700);
    await lay(0, 4, 750, 1500);
  });
  await d.clip("Each plank counts on the reef", async () => {
    await d.wait(700);
    await lay(14, 18, 650, 600);
    await lay(14, 18, 650, 1500);
  });
  // The rest but the last bridge, which is not on the reef: it stands at 7 of 7.
  const last = [34, 48];
  for (const [i, p] of pairs.entries()) {
    const [a, b] = [islands[p.a]!.cell, islands[p.b]!.cell];
    if (a === 0 && b === 4 || a === 14 && b === 18 || a === last[0] && b === last[1]) continue;
    for (let n = 0; n < solution[i]!; n++) await lay(a, b, 100, 30);
  }
  await lay(last[0]!, last[1]!, 100, 30);
  await d.wait(900);
  await d.clip("Too many planks are refused", async () => {
    await d.wait(900);
    await lay(44, 46, 750, 1900);
  });
  await d.clip("Link them all to win", async () => {
    await d.wait(700);
    await lay(last[0]!, last[1]!, 750, 3300);
  });
}) satisfies Play;
