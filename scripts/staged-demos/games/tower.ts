import { decodeTowerMoves, towerApply, type TowerMove, type TowerPegs } from "../../../src/lib/duel/tower";
import type { Play } from "../lib";

/** Gold is the destination and also a working post. Show both on the Normal deal. */
export default (async (d) => {
  const { start, targetPeg: gold, solution, discs } = d.puzzle;
  const route = decodeTowerMoves(solution);
  const before: TowerPegs[] = [start];
  for (const { from, to } of route) before.push(towerApply(before.at(-1)!, from, to));
  const largest = route.findIndex((m, i) => before[i]![m.from]!.at(-1) === discs && m.to === gold);
  if (route[1]?.to !== gold || route[largest - 1]?.from !== gold) throw new Error("The lesson needs its two temporary moves");
  const at = (peg: number) => `[data-tower-post="${peg}"]`;
  const pair = async ({ from, to }: TowerMove, hold: number, after: number) => {
    await d.tap(at(from), { after: hold });
    await d.tap(at(to), { after });
  };
  const send = async (from: number, after: number) => {
    await d.drag([await d.pt(at(from), 0.5, 0.7), await d.pt(at(from), 0.5, 0.45)], 430, { hold: 180, end: 270, after });
  };
  const advance = async (from: number, to: number) => {
    for (let i = from; i < to; i++) await pair(route[i]!, 55, 130);
    await d.wait(500);
    const { towerMoves } = await d.state<{ towerMoves: TowerMove[] }>();
    if (towerMoves.length !== to) throw new Error(`Expected ${to} transfers, got ${towerMoves.length}`);
  };
  await d.clip("Tap to lift, then tap to drop", async () => {
    await d.wait(650);
    await pair(route[0]!, 1050, 1340);
  });
  await d.clip("Swipe up to send a ring to gold", async () => {
    await d.wait(720);
    await send(route[1]!.from, 1590);
  });
  await d.clip("Smaller rings go on top", async () => {
    const peg = route[0]!.to;
    await d.wait(440);
    await pair({ from: peg, to: route[2]!.from }, 800, 1300);
    await d.tap(at(peg), { after: 780 });
  });
  await advance(2, largest - 1);
  await d.clip("Drag the ring off gold", async () => {
    await d.wait(780);
    await d.drag([at(gold), at(route[largest - 1]!.to)], 980, { end: 200, after: 1090 });
  });
  await d.clip("Make room for the largest ring", async () => {
    await d.wait(340);
    await send(route[largest]!.from, 1580);
  });
  await advance(largest + 1, route.length - 2);
  await d.clip("Match par for all 20 move points", async () => {
    await pair(route.at(-2)!, 400, 750);
    await send(route.at(-1)!.from, 1660);
  });
}) satisfies Play;
