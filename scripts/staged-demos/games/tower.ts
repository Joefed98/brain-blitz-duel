import type { Play } from "../lib";

export default (async (d) => {
  const route = (d.puzzle as { solution: string }).solution.split(",").map((m) => m.split(">").map(Number) as [number, number]);
  const at = (i: number) => `[data-tower-post="${i}"]`;
  const shift = async ([from, to]: [number, number], after: number, gap: number) => {
    await d.tap(at(from), { after: gap });
    await d.tap(at(to), { after });
  };
  const gold = 3;
  /** The biggest ring's move, on to the gold post, and the last three. */
  const biggest = 13;
  const last = route.length - 3;
  const quick = async (from: number, to: number) => {
    for (let i = from; i < to; i++) await shift(route[i]!, 120, 60);
    const now = ((await d.state()) as { towerMoves: unknown[] }).towerMoves.length;
    if (now !== to) throw new Error(`${now} moves made, not ${to}`);
  };
  await d.clip("Tap to lift, tap to drop", async () => {
    await d.wait(700);
    await shift(route[0]!, 1700, 1000);
  });
  await d.clip("Never on a smaller ring", async () => {
    await d.wait(500);
    await shift([0, gold], 1500, 800);
    await d.tap(at(0), { after: 1100 });
  });
  await quick(1, biggest);
  await d.wait(900);
  await d.clip("The biggest ring goes home first", async () => {
    await d.wait(900);
    await shift(route[biggest]!, 1800, 1000);
  });
  await quick(biggest + 1, last);
  await d.wait(900);
  await d.clip("Match Par for full move points", async () => {
    await d.wait(700);
    for (const m of route.slice(last, -1)) await shift(m, 450, 400);
    await shift(route.at(-1)!, 3000, 450);
  });
}) satisfies Play;
