import type { Pt } from "../../staged-demos/lib";
import type { GuidePlay } from "../record";

const BEAT = 4000;

/**
 * Every gate is hung on the shortest way out (mazeGates.server.ts withMazeGates), so the gates show where it runs: the marble
 * before the second gate, and the way on from there through both gates left to the flag.
 */
export default (async (d, notes) => {
  const { solution, cols, cells, gates } = d.puzzle as { solution: number[]; cols: number; cells: number[]; gates: { cell: number; offsetMs: number }[] };
  const rows = cells.length / cols;
  const box = (await d.page.locator("[data-maze-board]").boundingBox())!;
  const region = (await d.page.locator("[data-game-region]").last().boundingBox())!;
  const at = (c: number): Pt => [box.x + (((c % cols) + 0.5) / cols) * box.width, box.y + ((Math.floor(c / cols) + 0.5) / rows) * box.height];
  const inRegion = (c: number): Pt => [Math.round((at(c)[0] - region.x) * 10) / 10, Math.round((at(c)[1] - region.y) * 10) / 10];
  const clock = () =>
    d.page.evaluate(() => {
      const p = (window as never as { __sd: { props(): { phaseStartedAt: number } } }).__sd.props();
      return Date.now() - p.phaseStartedAt;
    });
  const headIs = (cell: number, timeout: number) =>
    d.page
      .waitForFunction((c) => document.querySelector("[data-maze-garden]")?.getAttribute("data-maze-head") === String(c), cell, { polling: 16, timeout })
      .then(() => true, () => false);
  const head = async (cell: number) => {
    if (await headIs(cell, 9000)) return;
    throw new Error(`the marble is not on ${cell}, ${await clock()} ms into the round`);
  };
  const phase = async (gate: number, ms: number) => {
    const now = (((await clock()) + gates[gate]!.offsetMs) % BEAT + BEAT) % BEAT;
    await d.wait((ms - now + BEAT) % BEAT);
  };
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
  const way = (from: number, to: number) => solution.slice(solution.indexOf(from), solution.indexOf(to) + 1);
  const go = async (cells: number[]) => {
    await d.press(at(cells[0]!));
    for (const c of cells.slice(1)) {
      const [x, y] = at(c);
      for (let n = 0; ; n++) {
        await d.move([x + (n % 2) * 2, y]);
        if (await headIs(c, 700)) break;
        if (n > 12) await head(c);
      }
    }
    await d.release();
  };
  const [second, third] = [gates[1]!.cell, gates[2]!.cell];
  if (!solution.includes(second) || !solution.includes(third)) throw new Error("a gate is off the shortest way");
  const from = solution[solution.indexOf(second) - 8]!;
  const to = solution[solution.indexOf(second) + 9]!;
  notes.way = way(from, solution.at(-1)!).map(inRegion);
  for (const [name, cell] of [["gate1", gates[0]!.cell], ["gate2", second], ["gate3", third], ["flag", solution.at(-1)!]] as const) {
    const [x, y] = inRegion(cell);
    notes[name] = [x - 20, y - 20, 40, 40];
  }
  d.log({ from, second, third, to });
  await go(way(0, from));
  // It opens as the marble comes to it.
  await phase(1, BEAT - 1300);
  await d.clip("gates", async () => {
    await d.wait(400);
    await d.press(at(from));
    await trace(way(from, to), 6.5);
    await d.wait(400);
    await head(to);
    await d.release();
    await d.wait(700);
  });
}) satisfies GuidePlay;
